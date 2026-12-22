import assert from "node:assert/strict";
import {
  resumen,
  simular,
  contratacion,
  posgrado,
  pearson,
  exacta43,
} from "../lib/estadistica.mjs";
const cerca = (x, y) => assert.ok(Math.abs(x - y) < 1e-9);
assert.equal(resumen([null]).n, 0);
assert.equal(resumen([2]).sd, null);
assert.throws(() => resumen([-1]));
assert.throws(() => resumen(["2 años"]));
assert.equal(resumen([1, 2, 4, 9]).mediana, 3);
assert.throws(() => posgrado(0, 0, 0));
assert.throws(() => contratacion(0, 0, 1, 2));
assert.throws(() =>
  pearson([
    [0, 1],
    [0, 3],
  ]),
);
assert.deepEqual(
  [-100, -10, 0, 10, 100].map((v) => posgrado(184, 155, v).casos),
  [0, 140, 155, 171, 184],
);
const tabla = [
  [77, 2, 1],
  [27, 3, 2],
  [4, 0, 0],
  [3, 0, 0],
];
cerca(pearson(tabla).chi, 5.719504504504503);
cerca(
  pearson([
    [75, 37],
    [20, 7],
  ]).chi,
  0.5083158495987441,
);
assert.equal(pearson(tabla).bajas, 10);
let ex = exacta43(tabla);
assert.equal(ex.tablas, 841);
cerca(ex.p, 0.39729426676581375);
for (let q of [0, 0.25, 0.5, 0.75, 1]) {
  const z = simular(23, 45, 12, q);
  assert.deepEqual(z, simular(23, 45, 12, q));
  assert.ok(Math.abs(z.media - z.simulada) < 0.15);
  console.log(q, z.simulada, z.intervalo);
}
console.log("Pruebas superadas");
