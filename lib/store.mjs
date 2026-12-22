import { base } from "./base.mjs";
import fs from "node:fs";
import pg from "pg";
let pool;
const initial = () => ({
  sesiones: {},
  fallos: [],
  T: { rows: [], issues: [] },
  E: { rows: [], issues: [] },
  log: [],
});
function cargar(data) {
  if (data.inicialG22) return;
  for (const tipo of ["T", "E"]) {
    const anterior = data[tipo];
    if (anterior.hash || anterior.rows.length) continue;
    const fecha = new Date().toISOString();
    const lote = structuredClone(base[tipo]);
    const manual = anterior.manual || [];
    data[tipo] = { ...lote, fecha, manual };
    data.log.unshift({
      tipo,
      fecha,
      accion: "Carga inicial",
      antes: 0,
      actual: lote.rows.length,
      capturas: manual.length,
      version: lote.hash.slice(0, 12),
    });
  }
  data.inicialG22 = true;
}
export async function edit(fn) {
  if (!process.env.DATABASE_URL) {
    if (process.env.VERCEL) throw Error("DATABASE_URL");
    const dir = process.env.TSS_LOCAL_DIR || ".local",
      file = dir + "/estado.json";
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const data = fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : initial();
    cargar(data);
    const result = fn(data);
    fs.writeFileSync(file + ".tmp", JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(file + ".tmp", file);
    return result;
  }
  pool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    connectionTimeoutMillis: 8000,
  });
  const c = await pool.connect();
  try {
    await c.query(
      "CREATE TABLE IF NOT EXISTS tss22 (id integer primary key, estado jsonb not null)",
    );
    await c.query("INSERT INTO tss22 VALUES(1,$1) ON CONFLICT DO NOTHING", [
      initial(),
    ]);
    await c.query("BEGIN");
    const data = (
      await c.query("SELECT estado FROM tss22 WHERE id=1 FOR UPDATE")
    ).rows[0].estado;
    cargar(data);
    const result = fn(data);
    await c.query("UPDATE tss22 SET estado=$1 WHERE id=1", [data]);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
