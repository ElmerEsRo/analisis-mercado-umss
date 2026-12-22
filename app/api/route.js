import { analitico } from "../../lib/analitico.mjs";
import { corte } from "../../lib/corte.mjs";
import { detalle } from "../../lib/detalle.mjs";
import { plantilla } from "../../lib/plantillas.mjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { edit } from "../../lib/store.mjs";
import { hash, importar, Aviso } from "../../lib/importar.mjs";
import { validar } from "../../lib/form.mjs";
import Excel from "exceljs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (data, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const error = (error, status = 400) => json({ error }, status);
const session = async () =>
  hash(
    ((await cookies()).get("tss22")?.value || "") +
      "|" +
      process.env.ADMIN_PASSWORD,
  );
const autorizado = (d, key) => d.sesiones[key] > Date.now();
function estado(d) {
  const view = (t) => {
    const { rows, issues, fecha, hash, leidas } = d[t];
    return {
      rows: [...rows, ...(d[t].manual || [])].map(({ clave, ...r }) => r),
      issues,
      fecha,
      version: hash?.slice(0, 12),
      corte: corte(t, hash),
      leidas,
    };
  };
  return { T: view("T"), E: view("E"), log: d.log };
}
function aviso(e) {
  return e instanceof Aviso
    ? error(e.message)
    : error(
        "No se pudo acceder al sistema. Revise la configuración y la conexión a la base de datos.",
        503,
      );
}
export async function GET(req) {
  try {
    const key = await session();
    return await edit((d) =>
      autorizado(d, key)
        ? json(new URL(req.url).searchParams.has("ping") ? {} : estado(d))
        : error("Inicie sesión.", 401),
    );
  } catch (e) {
    return aviso(e);
  }
}
export async function POST(req) {
  try {
    if (
      req.headers.get("x-tss") !== "1" ||
      (req.headers.get("origin") &&
        new URL(req.headers.get("origin")).host !== req.headers.get("host"))
    )
      return error("Origen inválido.", 403);
    const action = new URL(req.url).searchParams.get("accion");
    const secret = process.env.ADMIN_PASSWORD;
    if (!secret || (secret !== "admin" && secret.length < 16))
      return error("Defina ADMIN_PASSWORD de al menos 16 caracteres.", 503);
    const key = await session();
    if (action === "ingresar") {
      const b = await req.json();
      return await edit((d) => {
        const now = Date.now();
        d.fallos = d.fallos.filter((x) => now - x < 300000);
        for (let k in d.sesiones)
          if (d.sesiones[k] <= now) delete d.sesiones[k];
        if (d.fallos.length >= 10)
          return error("Espere cinco minutos antes de volver a intentar.", 429);
        if (
          b.usuario !== "admin" ||
          typeof b.password !== "string" ||
          !timingSafeEqual(
            Buffer.from(hash(b.password)),
            Buffer.from(hash(secret)),
          )
        ) {
          d.fallos.push(now);
          return error("Usuario o contraseña incorrectos.", 401);
        }
        d.fallos = [];
        const token = randomBytes(32).toString("hex");
        d.sesiones[hash(token + "|" + secret)] = now + 4 * 3600000;
        const res = json(estado(d));
        res.cookies.set("tss22", token, {
          httpOnly: true,
          sameSite: "strict",
          secure:
            !!process.env.VERCEL || new URL(req.url).protocol === "https:",
          path: "/",
          maxAge: 14400,
        });
        return res;
      });
    }
    if (!(await edit((d) => autorizado(d, key))))
      return error("Sesión vencida.", 401);
    if (action === "salir")
      return await edit((d) => {
        delete d.sesiones[key];
        let r = json({});
        r.cookies.delete("tss22");
        return r;
      });
    if (action === "analitico") {
      const { fuente } = await req.json();
      if (!["Excel", "Formularios", "Combinado"].includes(fuente))
        return error("Fuente inválida.");
      const datos = await edit((d) =>
        autorizado(d, key) ? { T: d.T, E: d.E } : null,
      );
      if (!datos) return error("Sesión vencida.", 401);
      return await analitico(datos, fuente);
    }
    if (action === "excel") {
      let data = await req.json();
      if (
        !Array.isArray(data) ||
        data.length > 5000 ||
        data.some(
          (r) =>
            !Array.isArray(r) ||
            r.length > 80 ||
            r.some((v) => typeof v !== "number" && typeof v !== "string"),
        )
      )
        return error("Reporte inválido.");
      const b = new Excel.Workbook(),
        s = b.addWorksheet("Resultado");
      s.addRows(data);
      s.columns.forEach((x) => (x.width = 29));
      s.eachRow((r) => {
        r.alignment = { wrapText: true, vertical: "middle" };
        r.height = alturaFila(r);
      });
      function alturaFila(r) {
        return (
          18 *
          Math.max(
            ...r.values
              .filter(Boolean)
              .map((x) => Math.ceil(String(x).length / 22)),
            2,
          )
        );
      }
      s.getRow(1).font = { bold: true, color: { argb: "FF126760" } };
      return new Response(await b.xlsx.writeBuffer(), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Cache-Control": "no-store",
          "Content-Disposition": 'attachment; filename="Reporte.xlsx"',
        },
      });
    }
    const t = new URL(req.url).searchParams.get("tipo");
    if (!["T", "E"].includes(t)) return error("Encuesta inválida.");
    if (action === "detalle") {
      const { fuente, format } = await req.json();
      if (
        !["csv", "xlsx"].includes(format) ||
        !["Excel", "Formularios", "Combinado"].includes(fuente)
      )
        return error("Formato inválido.");
      const base = await edit((d) => (autorizado(d, key) ? d[t] : null));
      if (!base) return error("Sesión vencida.", 401);
      return await detalle(base, t, fuente, format);
    }
    if (action === "plantilla")
      return new Response(await plantilla(t), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Cache-Control": "no-store",
        },
      });
    let lote, manual, referencia;
    if (action === "cargar") {
      let f = (await req.formData()).get("archivo");
      if (!f?.name?.toLowerCase().endsWith(".xlsx"))
        return error("Seleccione un archivo XLSX.");
      try {
        lote = await importar(Buffer.from(await f.arrayBuffer()), t);
      } catch (e) {
        return error(
          e instanceof Aviso
            ? e.message
            : "Libro inválido. Revise el formato XLSX y las respuestas múltiples.",
        );
      }
    } else if (action === "registrar") {
      let b = await req.json();
      if (
        typeof b.codigo !== "string" ||
        !/^[A-Za-z0-9_-]{4,32}$/.test(b.codigo || "")
      )
        return error("Indique un código anónimo de 4 a 32 caracteres.");
      try {
        manual = validar(t, b);
      } catch (e) {
        return error(e.message);
      }
      manual.clave = hash(b.codigo.toUpperCase());
      referencia = manual.clave.slice(0, 12);
    } else return error("Operación desconocida.");
    return await edit((d) => {
      if (!autorizado(d, key)) return error("Sesión vencida.", 401);
      const anterior = d[t].rows.length;
      if (lote) {
        if (
          d[t].hash === lote.hash &&
          !d[t].rows.some((r) =>
            t === "T" ? !Array.isArray(r.mejoras) : r.codigoGrupo === undefined,
          )
        )
          return error(
            "Este archivo ya está activo. Se conservan los registros.",
          );
        d[t] = { ...lote, manual: d[t].manual || [] };
      } else {
        const lista = (d[t].manual ??= []);
        if (lista.some((x) => x.clave === manual.clave))
          return error("Ya existe ese código de encuesta.");
        lista.push(manual);
      }
      d.log.unshift({
        tipo: t,
        fecha: new Date().toISOString(),
        accion: lote ? "Reemplazo Excel" : "Formulario",
        antes: anterior,
        actual: d[t].rows.length,
        capturas: d[t].manual.length,
        version: lote?.hash.slice(0, 12) || referencia,
      });
      return json(estado(d));
    });
  } catch (e) {
    return aviso(e);
  }
}
