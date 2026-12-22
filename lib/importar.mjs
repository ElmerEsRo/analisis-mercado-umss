import { codigoOrganizacion } from "./corte.mjs";
import { opciones } from "./informe.mjs";
import Excel from "exceljs";
import yauzl from "yauzl";
import { createHash } from "node:crypto";
import headers from "./headers.json" with { type: "json" };
export const hash = (x) => createHash("sha256").update(x).digest("hex");
export class Aviso extends Error {}
const norm = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
export function years(x, u = false) {
  let s = norm(x).replace(/(\d),(\d)/, "$1.$2");
  if (s === "dos anos") return 2;
  if (
    u &&
    ["ninguno, siempre estuve con trabajo", "nada", "ninguna"].includes(s)
  )
    return 0;
  if (u && s === "medio ano") return 0.5;
  if (u && /^\d+ meses( - voluntad propia)?$/.test(s)) return parseInt(s) / 12;
  return /^\d+(\.\d+)?(\s*a(n|ni)os?)?$/.test(s) && parseFloat(s) <= 100
    ? parseFloat(s)
    : null;
}
function limits(buf) {
  return new Promise((ok, fail) =>
    yauzl.fromBuffer(buf, { lazyEntries: true }, (err, z) => {
      if (err) return fail(err);
      let bytes = 0;
      const stop = () => {
        z.close();
        fail(new Aviso("Libro demasiado grande o cifrado."));
      };
      if (z.entryCount > 500) return stop();
      z.on("entry", (f) => {
        bytes += f.uncompressedSize;
        if (bytes > 20000000 || f.isEncrypted()) return stop();
        z.readEntry();
      });
      z.on("end", ok);
      z.on("error", fail);
      z.readEntry();
    }),
  );
}
const list = (s) => [
  ...new Set(
    s
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];
export async function importar(buffer, tipo) {
  if (!["T", "E"].includes(tipo) || buffer.length > 3500000)
    throw new Aviso("Seleccione un Excel de hasta 3,5 MB.");
  await limits(buffer);
  const book = new Excel.Workbook();
  await book.xlsx.load(buffer);
  const sheet = book.worksheets[0];
  if (!sheet || sheet.rowCount < 2 || sheet.rowCount > 1501)
    throw new Aviso(
      "Se requieren entre 1 y 1500 respuestas en la primera hoja.",
    );
  const target = headers[tipo],
    indices = target.map((h, i) => i + 1);
  const strict =
    tipo === "T"
      ? [
          0, 8, 11, 14, 17, 20, 23, 29, 32, 35, 43, 46, 49, 55, 61, 67, 73, 81,
          93, 96, 99, 104, 112, 118, 121, 124, 129, 134, 140, 143, 149, 155,
        ]
      : Array.from({ length: 32 }, (_, j) => j).filter((j) => j !== 1);
  for (const j of strict)
    if (norm(sheet.getRow(1).getCell(j + 1).text) !== norm(target[j]))
      throw new Aviso(
        "Encabezado incompatible en la columna " +
          (j + 1) +
          ". Use el Excel original del tipo seleccionado.",
      );
  const rows = [],
    issues = [],
    seen = new Map(),
    org = new Map();
  for (let i = 2; i <= sheet.rowCount; i++) {
    const row = sheet.getRow(i);
    if (!row.actualCellCount) continue;
    const get = (j) => {
      let c = row.getCell(indices[j]);
      if (c.formula || c.type === Excel.ValueType.Error)
        throw new Aviso("Fórmula o error en " + c.address + ". Use valores.");
      return c.text.trim().replace(/\s+/g, " ");
    };
    const req = (j) => {
      const s = get(j);
      if (!s)
        throw new Aviso(
          "Falta un campo obligatorio en " + row.getCell(j + 1).address,
        );
      return s;
    };
    const warn = (j, msg) => issues.push([i, row.getCell(j + 1).address, msg]);
    const id = tipo === "T" ? req(0) : req(0) + "|" + norm(get(1));
    const signature = hash(JSON.stringify(strict.map(get)));
    if (seen.has(id)) {
      if (seen.get(id) !== signature)
        throw new Aviso(
          "Identificador repetido con datos distintos en fila " + i,
        );
      warn(0, "Respuesta repetida omitida");
      continue;
    }
    seen.set(id, signature);
    let r = { fila: i };
    if (tipo === "T") {
      const s = norm(req(49));
      r.ocupacion = s.includes("organizacion")
        ? "Organización"
        : s.includes("emprendimiento")
          ? "Emprendimiento"
          : s.includes("no trabajo")
            ? "Sin trabajo"
            : null;
      if (
        !r.ocupacion ||
        !["si", "no"].includes(norm(req(29))) ||
        !["si", "no"].includes(norm(req(14)))
      )
        throw new Aviso(
          "Ocupación o respuesta sí/no no reconocida en fila " + i,
        );
      Object.assign(r, {
        edad: req(8),
        genero: req(11),
        vida: years(get(43)),
        desempleo: years(get(46), true),
        interes: norm(get(29)) === "si" ? "Sí" : "No",
        red: get(155),
        satisfaccion: get(129),
        mejoras: opciones(get(140)),
        experienciaPrevia:
          norm(get(118)) === "no" ? "No" : norm(get(118)) === "si" ? "Sí" : "",
        concordancia: get(134),
        demora: get(121),
        empleos: get(124),
        utiles: list(get(143)),
        menos: list(get(149)),
      });
      if (r.vida === null)
        warn(43, "Sin experiencia exacta. Se omite esta medida.");
      if (r.desempleo === null || (r.vida !== null && r.desempleo > r.vida)) {
        r.desempleo = null;
        warn(46, "Desempleo inválido o impreciso. Se omite esta medida.");
      }
      if (
        !r.demora &&
        (r.ocupacion !== "Sin trabajo" || norm(get(118)) === "si")
      )
        warn(121, "Revisar salto de primer empleo.");
      if (r.menos.length !== 5)
        warn(
          149,
          "Selecciones de materias de menor utilidad: " + r.menos.length,
        );
      if (norm(get(14)) === "si") {
        r.nivel = get(17);
        r.institucion = get(20);
        let f = norm(get(23));
        r.fuente = f.includes("propios")
          ? "Propios"
          : f.includes("parcial")
            ? "Beca parcial"
            : f.includes("total")
              ? "Beca total"
              : "";
        if (!r.nivel || !r.fuente)
          warn(23, "Formación o financiación anterior incompleta.");
      }
      if (r.interes === "Sí") {
        r.area = get(32);
        r.preferida = get(35);
        if (!r.area) warn(32, "Falta área de interés.");
      }
      if (r.ocupacion === "Organización") {
        let ar = get(67);
        let areas = ar.startsWith("[") ? JSON.parse(ar) : list(ar);
        if (!Array.isArray(areas) || !areas.every((x) => typeof x === "string"))
          throw new Aviso("Área inválida en fila " + i);
        Object.assign(r, {
          sector: get(61),
          cargo: get(73),
          rubro: get(55),
          pertinencia: get(81),
          areas: [
            ...new Set(
              areas
                .map(
                  (x) =>
                    ({
                      desarrollo: "Desarrollo",
                      computo: "Cómputo",
                      administracion: "Administración",
                      contabilidad: "Contabilidad",
                    })[norm(x)] || x.trim(),
                )
                .filter(Boolean),
            ),
          ],
        });
        if (r.areas.length)
          r.desarrollo = areas.some((x) => norm(x) === "desarrollo")
            ? "Desarrollo"
            : "Otras áreas";
        else warn(67, "Falta área laboral.");
      } else if (r.ocupacion === "Emprendimiento")
        Object.assign(r, {
          origen: get(93),
          producto: get(96),
          apoyo: get(99),
          negocio: get(104),
        });
    } else {
      let name = norm(req(2)).replace(/[^a-z0-9]/g, "");
      r.codigoGrupo = codigoOrganizacion(name);
      if (org.has(name))
        warn(
          2,
          "Nombre empresarial similar al de la fila " +
            org.get(name) +
            ". Se conservan ambas respuestas.",
        );
      else org.set(name, i);
      let p = norm(req(7));
      r.plan = p.includes("alta probabilidad")
        ? "Alta"
        : p.includes("dependiendo")
          ? "Condicionada"
          : p.startsWith("no")
            ? "Sin previsión"
            : "";
      if (!r.plan || !["si", "no"].includes(norm(req(6))))
        throw new Aviso("Contratación desconocida en fila " + i);
      Object.assign(r, {
        sector: req(3),
        tamano: get(4),
        rubro: get(5),
        contrato: norm(get(6)) === "si" ? "Sí" : "No",
        requisito: get(8),
        canal: get(9),
        cargos: [
          ...new Set(
            get(10)
              .split(/,\s*(?![^()]*\))/)
              .map((x) => x.trim())
              .filter(Boolean),
          ),
        ],
      });
      r.temas = [11, 12, 13].map((j) => {
        let x = norm(get(j));
        if (x.length < 2) {
          warn(j, "Texto vacío o de una letra.");
          return null;
        }
        return [
          "IA o automatización",
          "Ciberseguridad",
          "Trabajo en equipo",
          "Ética",
          "Desarrollo de software",
          "Nube o DevOps",
        ].filter((_, k) =>
          [
            /\bia\b|inteligencia artificial|machine learning|automatizacion/,
            /ciberseguridad|seguridad informatica|seguridad de sistemas/,
            /trabajo en equipo/,
            /\betica\b/,
            /desarrollo de software|ingenieria de software|programacion/,
            /\bcloud\b|nube|devops/,
          ][k].test(x),
        );
      });
      for (let j = 14; j <= 31; j++) r["esc" + j] = get(j);
    }
    rows.push(r);
  }
  if (!rows.length) throw new Aviso("No hay respuestas utilizables.");
  return {
    rows,
    issues,
    hash: hash(buffer),
    fecha: new Date().toISOString(),
    leidas:
      seen.size +
      issues.filter((x) => x[2].includes("repetida omitida")).length,
  };
}
