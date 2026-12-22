import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { agrupar, seguimiento, menciones, umbral } from "../lib/informe.mjs";
import { pearson, simular } from "../lib/estadistica.mjs";
import { importar } from "../lib/importar.mjs";
test("El cálculo binomial cubre límites y reproduce la tabla 44", () => {
  for (const [m, v] of [
    [40, 0.9637728699187],
    [45, 0.6170040878776],
    [50, 0.116346595954],
  ])
    assert.ok(Math.abs(umbral(23, 45, 0.5, m) - v) < 0.00001);
  assert.equal(umbral(23, 45, 0, 23), 1);
  assert.equal(umbral(23, 45, 1, 69), 0);
  assert.equal(umbral(0, 10, 1, 10), 1);
  assert.equal(umbral(0, 10, 0, 1), 0);
  assert.equal(simular(23, 45, 12, 0.5).simulada, 45.4965);
});
test("Los campos omitidos no se interpretan como respuestas negativas", () => {
  const a = seguimiento(
    [{ ocupacion: "Sin trabajo", area: "IA", interes: "Sí" }],
    [{ esc31: "No sabe" }],
  );
  assert.deepEqual(
    a.indicadores.map((r) => r.slice(1)),
    [
      [0, 1],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
  );
  assert.equal(agrupar({ concordancia: "No sabe" }).ajuste, "");
  assert.equal(menciones([]).rows.length, 0);
  assert.equal(seguimiento([], []).porInicio.length, 0);
});
test(
  "Corte G22 · indicadores, preguntas abiertas, prácticas y Pearson",
  { skip: !process.env.CARPETA_ENCUESTAS },
  async () => {
    const dir = process.env.CARPETA_ENCUESTAS;
    const [t, e] = await Promise.all(
      ["T", "E"].map(async (tipo) => {
        const f = fs
          .readdirSync(dir)
          .find(
            (x) =>
              x.startsWith(
                tipo === "T" ? "ENCUESTA DE OPINI" : "ENCUESTA EMPLE",
              ) && x.endsWith(".xlsx"),
          );
        return (await importar(fs.readFileSync(path.join(dir, f)), tipo)).rows;
      }),
    );
    const a = seguimiento(t, e);
    const datos = (x) => x.map((r) => r.slice(1));
    assert.deepEqual(datos(a.indicadores), [
      [156, 184],
      [111, 183],
      [20, 70],
      [7, 67],
    ]);
    assert.deepEqual(datos(a.trayectoria), [
      [95, 139],
      [69, 134],
      [129, 155],
    ]);
    assert.deepEqual(datos(a.areas), [
      [20, 70],
      [12, 37],
      [8, 32],
      [6, 11],
      [2, 5],
    ]);
    assert.deepEqual(datos(a.opciones), [
      [72, 28],
      [63, 20],
      [57, 20],
      [51, 22],
    ]);
    assert.deepEqual(datos(a.porInicio), [
      [44, 69],
      [45, 65],
      [23, 39],
      [6, 11],
      [118, 184],
    ]);
    assert.deepEqual(datos(menciones(e).rows), [
      [52, 34, 10, 62],
      [18, 7, 5, 22],
      [8, 5, 3, 15],
      [10, 11, 2, 15],
      [0, 0, 18, 18],
      [0, 0, 1, 1],
    ]);
    const k = ["Favorable", "Desfavorable"],
      r = t.map(agrupar);
    const m = k.map((i) =>
      k.map((j) => r.filter((x) => x.satisf === i && x.ajuste === j).length),
    );
    assert.deepEqual(m, [
      [102, 35],
      [9, 36],
    ]);
    assert.equal(pearson(m).chi.toFixed(4), "42.2143");
  },
);
