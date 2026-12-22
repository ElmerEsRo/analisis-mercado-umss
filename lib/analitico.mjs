import headers from "./headers.json" with { type: "json" };
import Excel from "exceljs";
import { corte } from "./corte.mjs";
import { agrupar } from "./informe.mjs";
const campos = {
  T: "edad genero ocupacion sector desarrollo areas interes nivel institucion fuente area preferida vida desempleo demora empleos inicio experienciaPrevia satisfaccion concordancia satisf ajuste pertinencia origen producto apoyo negocio red utiles menos mejoras egreso previo nivelFuturo fuenteFutura nota00 nota01 nota10 nota11",
  E: "codigoGrupo sector tamano rubro contrato plan requisito canal cargos cargo",
};
export async function analitico(db, fuente) {
  const libro = new Excel.Workbook();
  const hoja = (nombre, cols, datos) => {
    const s = libro.addWorksheet(nombre);
    s.views = [{ state: "frozen", xSplit: 1, ySplit: 1 }];
    s.addRow(cols);
    s.addRows(datos);
    s.columns.forEach(
      (c, i) =>
        (c.width = Math.min(
          65,
          Math.max(
            16,
            ...datos.map((r) => Math.min(65, String(r[i] ?? "").length + 3)),
            cols[i].length + 3,
          ),
        )),
    );
    s.eachRow((r, i) => {
      r.alignment = { vertical: "middle", wrapText: true };
      r.height = Math.min(
        390,
        Math.max(
          30,
          ...r.values
            .filter(Boolean)
            .map((x) => 16 * Math.ceil(String(x).length / 48)),
        ),
      );
      if (i === 1) {
        r.font = { bold: true, color: { argb: "FFFFFFFF" } };
        r.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF17385E" },
        };
      } else if (i % 2 === 0)
        r.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFEFF6FC" },
        };
    });
    s.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: cols.length },
    };
  };
  const ficha = [],
    avisos = [],
    excluidas = [];
  for (const k of ["T", "E"]) {
    const d = db[k],
      nombre = k === "T" ? "Titulados" : "Empleadores";
    const excel = fuente !== "Formularios",
      rows = [
        ...(excel ? d.rows : []),
        ...(fuente === "Excel" ? [] : d.manual || []),
      ];
    ficha.push([
      nombre,
      fuente,
      rows.length,
      excel ? corte(k, d.hash) : "Sin Excel",
      excel ? d.hash || "" : "",
      excel ? d.fecha || "" : "",
    ]);
    if (excel) for (const aviso of d.issues) avisos.push([nombre, ...aviso]);
    const keys = campos[k].split(" ");
    if (k === "E") for (let i = 14; i <= 31; i++) keys.push("esc" + i);
    const extra =
      k === "T" ? [] : ["Tendencias", "Herramientas", "Habilidades"];
    const data = rows.map((r, i) => {
      const a = k === "T" ? agrupar(r) : r;
      const id = r.manual ? "Formulario " + (i + 1) : "Fila " + r.fila;
      if (k === "T")
        for (const [campo, ok, razon] of [
          ["Experiencia", a.vida != null, "Sin duración exacta válida"],
          [
            "Desempleo",
            a.desempleo != null,
            "Duración ausente, imprecisa o incoherente",
          ],
          [
            "Área laboral",
            a.desarrollo,
            a.ocupacion === "Organización"
              ? "Sin área declarada"
              : "No trabaja en una organización",
          ],
          [
            "Formación y pago",
            a.nivel && a.fuente,
            "Sin programa previo o sin dato completo",
          ],
          [
            "Satisfacción y concordancia",
            a.ajuste && a.satisf,
            "Sin ambas valoraciones válidas",
          ],
          ["Primer empleo", a.inicio, "Pregunta omitida o no aplicable"],
        ])
          if (!ok) excluidas.push([id, campo, razon]);
      return [
        id,
        r.manual ? "Formulario" : "Excel",
        ...keys.map((l) =>
          Array.isArray(a[l]) ? a[l].join(" | ") : (a[l] ?? ""),
        ),
        ...extra.map((_, j) => a.temas?.[j]?.join(" | ") ?? ""),
      ];
    });
    hoja(nombre, ["Caso", "Origen", ...keys, ...extra], data);
  }
  hoja(
    "Corte",
    [
      "Encuesta",
      "Fuente",
      "Registros",
      "Periodo de referencia",
      "SHA-256 del Excel",
      "Carga UTC",
    ],
    ficha,
  );
  hoja(
    "Exclusiones",
    ["Caso titulado", "Análisis", "Criterio de exclusión"],
    excluidas,
  );
  hoja("Validación", ["Encuesta", "Fila", "Celda", "Aviso"], avisos);
  hoja(
    "Diccionario",
    ["Variable", "Pregunta o definición"],
    [
      ...headers.E.slice(14, 32).map((x, i) => ["esc" + (14 + i), x]),
      ["satisf", "Satisfacción agrupada en favorable y desfavorable"],
      ["ajuste", "Concordancia agrupada en favorable y desfavorable"],
      ["inicio", "Acceso al trabajo en relación con la titulación"],
      ["nota00 / nota01", "Competencia técnica adquirida / exigida, 1 a 5"],
      ["nota10 / nota11", "Competencia transversal adquirida / exigida, 1 a 5"],
      [
        "codigoGrupo",
        "Coincidencia de nombre en el padrón. No prueba contacto.",
      ],
      [
        "Vacío",
        "Sin dato válido o pregunta no aplicable. No se reemplaza por cero.",
      ],
    ],
  );
  return new Response(await libro.xlsx.writeBuffer(), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'attachment; filename="Analisis_G22.xlsx"',
    },
  });
}
