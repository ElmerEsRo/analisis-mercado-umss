import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import Excel from "exceljs";
import { plantilla } from "../lib/plantillas.mjs";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tss22-")),
  password = randomBytes(18).toString("hex");
const port = 33000 + Math.floor(Math.random() * 10000),
  url = "http://127.0.0.1:" + port + "/api";
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  {
    env: {
      ...process.env,
      ADMIN_PASSWORD: password,
      DATABASE_URL: "",
      TSS_LOCAL_DIR: tmp,
      VERCEL: "",
    },
    stdio: "inherit",
  },
);
let cookie = "";
const post = (q, data = {}) =>
  fetch(url + "?accion=" + q, {
    method: "POST",
    headers: { "x-tss": "1", cookie, origin: new URL(url).origin },
    body: data instanceof FormData ? data : JSON.stringify(data),
  });
const file = (bytes) => {
  let f = new FormData();
  f.append("archivo", new Blob([bytes]), "encuesta.xlsx");
  return post("cargar&tipo=T", f);
};
try {
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(url);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  assert.equal((await fetch(url)).status, 401);
  assert.equal(
    (await post("detalle&tipo=T", { format: "csv", fuente: "Excel" })).status,
    401,
  );
  assert.equal(
    (await post("ingresar", { usuario: "admin", password: "incorrecta" }))
      .status,
    401,
  );
  let r = await post("ingresar", { usuario: "admin", password });
  assert.ok(r.ok);
  cookie = r.headers.get("set-cookie").split(";")[0];
  const w = new Excel.Workbook();
  await w.xlsx.load(await plantilla("T"));
  for (let i = 0; i < 3; i++) {
    let row = w.worksheets[0].getRow(i + 2);
    for (let [k, v] of Object.entries({
      0: "T" + i,
      8: "35 años o más",
      11: "Mujer",
      14: "NO",
      29: "NO",
      43: "5",
      46: "0",
      49: "Actualmente NO trabajo",
    }))
      row.getCell(+k + 1).value = v;
  }
  let buf = await w.xlsx.writeBuffer();
  assert.equal((await (await file(buf)).json()).T.rows.length, 3);
  assert.equal((await file(buf)).status, 400);
  assert.equal((await file(new Uint8Array([1]))).status, 400);
  const manual = {
    codigo: "TEST01",
    egreso: 2020,
    vida: 3,
    desempleo: 0,
    genero: "Mujer",
    ocupacion: "Sin trabajo",
    previo: "Sí",
    interes: "No",
    consentimiento: true,
  };
  assert.equal(
    (await post("registrar&tipo=T", { ...manual, vida: "2 años" })).status,
    400,
  );
  assert.equal((await post("registrar&tipo=T", manual)).status, 200);
  assert.equal((await post("registrar&tipo=T", manual)).status, 400);
  w.worksheets[0].getCell("AR2").value = 4;
  assert.equal(
    (await (await file(await w.xlsx.writeBuffer())).json()).T.rows.length,
    4,
  );
  const csv = await (
    await post("detalle&tipo=T", { format: "csv", fuente: "Excel" })
  ).text();
  assert.equal(csv.split("\n").length, 4);
  assert.ok(!/warning|deprecated|e-mail/i.test(csv));
  const book = new Excel.Workbook();
  await book.xlsx.load(
    Buffer.from(
      await (
        await post("detalle&tipo=T", { format: "xlsx", fuente: "Combinado" })
      ).arrayBuffer(),
    ),
  );
  assert.equal(book.worksheets[0].rowCount, 5);
  assert.ok((await post("salir")).ok);
  assert.equal((await fetch(url, { headers: { cookie } })).status, 401);
  console.log(
    "Integración aprobada. Acceso, importación, reemplazo, validación, duplicados, formularios, descargas y cierre.",
  );
} finally {
  server.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
}
