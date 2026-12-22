import test from "node:test";
import assert from "node:assert/strict";
import { importar, years } from "../lib/importar.mjs";
import { plantilla } from "../lib/plantillas.mjs";
import { validar } from "../lib/form.mjs";
import Excel from "exceljs";
import fs from "node:fs";
import path from "node:path";
import { resumen } from "../lib/estadistica.mjs";
async function ejemplo(t = "T", repetida = false) {
  const w = new Excel.Workbook();
  await w.xlsx.load(await plantilla(t));
  const fila = w.worksheets[0].getRow(2);
  const datos =
    t === "T"
      ? {
          0: "X001",
          8: "35 años o más",
          11: "Hombre",
          14: "NO",
          29: "NO",
          43: "Dos años",
          46: "6 meses",
          49: "Actualmente NO trabajo",
        }
      : {
          0: "2026-12-01 11:20",
          2: "Prueba",
          3: "Público",
          6: "SI",
          7: "Sí dependiendo del crecimiento",
        };
  for (let [i, v] of Object.entries(datos)) fila.getCell(+i + 1).value = v;
  if (repetida) w.worksheets[0].getRow(3).values = fila.values;
  return w.xlsx.writeBuffer();
}
test("unidades y textos aproximados", () => {
  assert.equal(years("Dos años"), 2);
  assert.equal(years("Más de 10 años"), null);
  assert.equal(years("6 meses", true), 0.5);
  assert.equal(years("-5"), null);
  assert.equal(years("n/a"), null);
});
test("tipos de encuesta y detección de duplicados", async () => {
  const b = await ejemplo("T", true),
    v = await importar(b, "T");
  assert.equal(v.rows.length, 1);
  assert.equal(v.rows[0].vida, 2);
  assert.equal(v.rows[0].desempleo, 0.5);
  assert.equal(v.leidas, 2);
  await assert.rejects(() => importar(b, "E"));
  await assert.rejects(() => importar(Buffer.from("xx"), "T"));
  assert.equal(
    (await importar(await ejemplo("E"), "E")).rows[0].plan,
    "Condicionada",
  );
});
test("registro condicional, consentimiento y rangos", () => {
  let b = {
    egreso: 2020,
    vida: "2",
    desempleo: "1",
    consentimiento: true,
    genero: "Mujer",
    ocupacion: "Sin trabajo",
    previo: "Sí",
    interes: "No",
    area: "IA",
  };
  assert.equal(validar("T", b).area, undefined);
  for (let bad of [
    { vida: "2 años" },
    { desempleo: "3" },
    { consentimiento: false },
    { egreso: 3000 },
    { interes: "Sí" },
    { vida: "-1" },
  ])
    assert.throws(() => validar("T", { ...b, ...bad }));
});
test(
  "control del corte privado",
  { skip: !process.env.CARPETA_ENCUESTAS },
  async () => {
    let dir = process.env.CARPETA_ENCUESTAS;
    const load = async (tipo, pre) =>
      importar(
        fs.readFileSync(
          path.join(
            dir,
            fs
              .readdirSync(dir)
              .find((x) => x.startsWith(pre) && x.endsWith(".xlsx")),
          ),
        ),
        tipo,
      );
    let t = (await load("T", "ENCUESTA DE OPINI")).rows,
      e = (await load("E", "ENCUESTA EMPLEADORES")).rows;
    assert.equal(t.length, 184);
    assert.equal(e.length, 80);
    assert.equal(t.filter((x) => x.ocupacion !== "Sin trabajo").length, 156);
    assert.equal(t.filter((x) => x.interes === "Sí").length, 155);
    const v = resumen(t.map((x) => x.vida)),
      d = resumen(t.map((x) => x.desempleo));
    assert.equal(v.n, 180);
    assert.equal(v.mediana, 6);
    assert.equal(v.media, 1625.5 / 180);
    assert.equal(d.n, 179);
    assert.equal(t.filter((x) => x.desarrollo === "Desarrollo").length, 95);
    assert.equal(
      t.filter((x) => x.area && x.fuente && x.vida !== null).length,
      103,
    );
    assert.equal(
      e.filter((x) => x.temas.flat().includes("IA o automatización")).length,
      62,
    );
    assert.equal(e.flatMap((x) => x.cargos).length, 205);
    assert.equal(e.filter((x) => x.plan === "Alta").length, 23);
    assert.equal(e.filter((x) => x.plan === "Condicionada").length, 45);
  },
);
import { detalle } from "../lib/detalle.mjs";
test("detalle conserva cohorte, escalas y cargo sin identificadores", async () => {
  for (const tipo of ["T", "E"]) {
    const manual =
      tipo === "T"
        ? { egreso: 2022, nota00: 2, nota01: 4, nota10: 3, nota11: 5 }
        : { cargo: "Analista", rubro: "Educación" };
    const data = {
      rows: [],
      manual: [
        { ...manual, manual: true, clave: "no-exportar", fecha: "2026" },
      ],
    };
    const csv = await (await detalle(data, tipo, "Formularios", "csv")).text();
    assert.ok(!csv.includes("no-exportar"));
    const w = new Excel.Workbook();
    await w.xlsx.load(
      Buffer.from(
        await (await detalle(data, tipo, "Formularios", "xlsx")).arrayBuffer(),
      ),
    );
    const sheet = w.worksheets[0];
    for (const v of Object.values(manual)) {
      assert.ok(sheet.getRow(2).values.includes(v));
      assert.ok(csv.includes('"' + v + '"'));
    }
  }
});
