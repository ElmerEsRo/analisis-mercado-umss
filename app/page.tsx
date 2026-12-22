"use client";
import { Distribucion, Espera, Descargar, Mapa } from "./graficos";
import React, { useState as state, useEffect, useMemo } from "react";
import {
  Home,
  Database,
  GraduationCap,
  Building2,
  ChartNoAxesCombined,
  Target,
  ShieldCheck,
  SlidersHorizontal,
  FileBarChart,
  ClipboardPen,
  LogOut,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Download,
  Printer,
} from "lucide-react";
import { campos, visible } from "../lib/form.mjs";
import {
  resumen,
  pearson,
  exacta43,
  simular,
  posgrado,
} from "../lib/estadistica.mjs";
import { agrupar, menciones, seguimiento, umbral } from "../lib/informe.mjs";
import { padron } from "../lib/corte.mjs";
import headers from "../lib/headers.json";
import jstat from "jstat";
type Row = Record<string, any>;
type Tipo = "T" | "E";
type Data = { T: Row; E: Row; log: Row[] };
const names = [
  "Inicio",
  "Datos",
  "Titulados",
  "Empleadores",
  "Cruces",
  "Competencias",
  "Calidad y validación",
  "Simulación",
  "Reportes",
  "Encuestas",
];
const icons = [
  Home,
  Database,
  GraduationCap,
  Building2,
  ChartNoAxesCombined,
  Target,
  ShieldCheck,
  SlidersHorizontal,
  FileBarChart,
  ClipboardPen,
];
const desc = [
  "Resumen del análisis de mercado",
  "Importación y control de versiones",
  "Empleabilidad, trayectoria y formación continua",
  "Contratación, perfiles y demanda laboral",
  "Relación entre variables de la misma encuesta",
  "Pertinencia curricular y necesidades profesionales",
  "Distribuciones, datos omitidos y alertas",
  "Experimentos de contratación e interés en posgrado",
  "Resultados agregados del estudio de mercado",
  "Registro asistido por el administrador",
];
const label = { T: "Titulados", E: "Empleadores" };
const fmt = (n: number, d = 2) =>
  Number.isFinite(n)
    ? n.toLocaleString("es-BO", {
        maximumFractionDigits: d,
        minimumFractionDigits: d,
      })
    : "—";
const pct = (n: number, d: number) => (d ? fmt((100 * n) / d, 1) + " %" : "—");
const date = (s: string) =>
  s
    ? new Date(s).toLocaleString("es-BO", { timeZone: "America/La_Paz" })
    : "Sin carga";
const count = (rows: Row[], k: string, v?: string) =>
  rows.filter((r) => (v ? r[k] === v : !!r[k])).length;
function frecuencias(a: Row[], k: string) {
  const map = new Map<string, number>();
  let n = 0;
  for (let r of a) {
    let opts = [...new Set([r[k]].flat().filter(Boolean))];
    if (opts.length) n++;
    for (let v of opts) map.set(v, 1 + (map.get(v) || 0));
  }
  return { n, list: [...map].sort((a, b) => b[1] - a[1]) };
}
function save(blob: Blob, name: string) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function Tabla({
  cols,
  rows,
  heat = false,
}: {
  cols: string[];
  rows: any[][];
  heat?: boolean;
}) {
  const high = heat ? Math.max(1, ...rows.flatMap((r) => r.slice(1, -1))) : 1;
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((x, j) => (
                <td
                  key={j}
                  style={
                    heat && j > 0 && j < r.length - 1
                      ? {
                          background:
                            "rgba(37,99,235," + (0.04 + (0.4 * x) / high) + ")",
                        }
                      : {}
                  }
                >
                  {x ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>Sin observaciones para esta selección.</p>}
    </div>
  );
}
function KP({ vals }: { vals: any[][] }) {
  return (
    <div className="metrics">
      {vals.map(([l, v]) => (
        <div key={l}>
          <small>{l}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
function Barras({
  a,
  k,
  title,
  multi = false,
}: {
  a: Row[];
  k: string;
  title: string;
  multi?: boolean;
}) {
  const { n, list } = frecuencias(a, k);
  return (
    <article>
      <h3>{title}</h3>
      <p>
        Base válida {n} de {a.length}
        {a.length > n
          ? " · " + (a.length - n) + " sin dato o fuera de la pregunta"
          : ""}
        {multi ? " · Selección múltiple" : ""}
      </p>
      <Tabla
        cols={["Opción", "Casos", "Porcentaje"]}
        rows={list.map(([x, y]) => [
          <div key={x}>
            {x}
            <div className="linea" style={{ width: (100 * y) / n + "%" }} />
          </div>,
          y,
          pct(y, n),
        ])}
      />
    </article>
  );
}
function Select({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: string;
  options: string[];
  onChange: (s: string) => void;
}) {
  return (
    <label>
      {name}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((x, i) => (
          <option key={i} value={x}>
            {x}
          </option>
        ))}
      </select>
    </label>
  );
}
function Informe({ t, e }: { t: Row[]; e: Row[] }) {
  const r = seguimiento(t, e);
  function tasas(rows: any[][]) {
    return rows.map(([l, x, n]) => [l, n ? x : "—", n, pct(x, n)]);
  }
  return (
    <>
      <article className="estrategia">
        <span className="serie">Ingeniería de Sistemas · UMSS</span>
        <h3>Seguimiento académico · ARCU-SUR</h3>
        <Tabla
          cols={["Indicador", "Casos", "Base válida", "Porcentaje"]}
          rows={tasas(r.indicadores)}
        />
        <p>
          El acuerdo total excluye «No sabe». La preferencia por la FCyT se
          calcula entre quienes eligieron inteligencia artificial e indicaron
          una institución. El guion indica que no hay base válida.
        </p>
      </article>
      <article>
        <h3>Trayectoria e interés en posgrado</h3>
        <Tabla
          cols={["Indicador", "Casos", "Base válida", "Porcentaje"]}
          rows={tasas(r.trayectoria)}
        />
      </article>
      <article>
        <h3>Preferencia por la FCyT según el área</h3>
        <Tabla
          cols={[
            "Área",
            "Eligieron la FCyT",
            "Con institución declarada",
            "Proporción",
          ]}
          rows={tasas(r.areas)}
        />
        <p>Las preferencias no equivalen a inscripciones efectivas.</p>
      </article>
      {t.some((x) => !x.manual && !Array.isArray(x.mejoras)) && (
        <article>
          <p className="aviso">
            Para incorporar las preguntas de mejora, vuelva a cargar el Excel
            original de titulados en Datos. Se conservan los formularios.
          </p>
        </article>
      )}
      {!!r.opciones.length && (
        <article>
          <h3>Propuestas de quienes valoran favorablemente su formación</h3>
          <p>
            Comparación por concordancia entre la formación y las exigencias del
            puesto. Se admite más de una sugerencia.
          </p>
          <Tabla
            cols={[
              "Propuesta",
              "Coincide · " + r.bases[0],
              "No coincide · " + r.bases[1],
            ]}
            rows={r.opciones.map(([l, x, y]: any[]) => [
              l,
              ...[x, y].map((n, i) =>
                r.bases[i] ? n + " (" + pct(n, r.bases[i]) + ")" : "—",
              ),
            ])}
          />
        </article>
      )}
      {!!r.porInicio.length && (
        <article>
          <h3>Prácticas en empresas y primer empleo</h3>
          <Tabla
            cols={["Primer empleo", "Pidieron prácticas", "Base", "Porcentaje"]}
            rows={tasas(r.porInicio)}
          />
        </article>
      )}
    </>
  );
}
function Resumen({ t, e }: { t: Row[]; e: Row[] }) {
  const altas = count(e, "plan", "Alta"),
    cond = count(e, "plan", "Condicionada");
  return (
    <>
      <KP
        vals={[
          [label.T, t.length],
          [
            "Actividad laboral",
            pct(t.length - count(t, "ocupacion", "Sin trabajo"), t.length),
          ],
          ["Interés en posgrado", pct(count(t, "interes", "Sí"), t.length)],
          [label.E, e.length],
        ]}
      />
      <article>
        <h3>Indicadores generales</h3>
        <Tabla
          cols={["Indicador", "Casos", "Base", "Porcentaje"]}
          rows={[
            [
              "Actividad laboral",
              t.length - count(t, "ocupacion", "Sin trabajo"),
              t.length,
            ],
            ["Interés en posgrado", count(t, "interes", "Sí"), t.length],
            [
              "Recursos propios",
              count(t, "fuente", "Propios"),
              count(t, "fuente"),
            ],
            ["Contrataron en cinco años", count(e, "contrato", "Sí"), e.length],
            ["Alta probabilidad", altas, e.length],
            ["Condicionada al crecimiento", cond, e.length],
            ["Alta o condicionada", altas + cond, e.length],
          ].map(([l, x, n]) => [l, x, n, pct(+x, +n)])}
        />
        <p>
          Las previsiones expresan intenciones. Cada porcentaje usa las
          respuestas disponibles de esa pregunta.
        </p>
      </article>
    </>
  );
}
function Cruces({ t, e }: { t: Row[]; e: Row[] }) {
  const variables: Record<string, string> = {
    nivel: "Nivel cursado",
    fuente: "Financiación previa",
    genero: "Género",
    desarrollo: "Desarrollo u otras áreas",
    sector: "Sector",
    area: "Área de interés",
    interes: "Interés",
    ocupacion: "Ocupación",
    nivelFuturo: "Nivel deseado",
    fuenteFutura: "Financiación prevista",
    egreso: "Año de egreso",
    edad: "Edad",
    institucion: "Institución cursada",
    satisf: "Satisfacción con la formación",
    ajuste: "Concordancia con el puesto",
    preferida: "Institución preferida",
    inicio: "Inicio laboral",
    empleos: "Número de empleos",
    plan: "Previsión",
    requisito: "Nivel requerido",
    tamano: "Tamaño",
    contrato: "Contratación previa",
  };
  const [tipo, set] = state("Titulados"),
    [x, X] = state("nivel"),
    [y, Y] = state("fuente"),
    [z, Z] = state("Ninguna");
  const tit = tipo === "Titulados",
    a: Row[] = tit ? t.map(agrupar) : e,
    keys = tit
      ? Object.keys(variables).filter(
          (k) => !["plan", "requisito", "tamano", "contrato"].includes(k),
        )
      : ["sector", "plan", "requisito", "tamano", "contrato"];
  function picker(n: string, v: string, f: (s: string) => void) {
    return (
      <label>
        {n}
        <select value={v} onChange={(ev) => f(ev.target.value)}>
          {keys.map((k) => (
            <option key={k} value={k}>
              {variables[k]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const v = a.filter(
      (r) =>
        r[x] &&
        r[y] &&
        (z === "Ninguna" || (z === "Experiencia" ? r.vida != null : r.sector)),
    ),
    xs = frecuencias(v, x).list.map((r) => r[0]),
    ys = frecuencias(v, y).list.map((r) => r[0]);
  const m = xs.map((i) =>
      ys.map((j) => v.filter((r) => r[x] === i && r[y] === j).length),
    ),
    p = xs.length > 1 && ys.length > 1 && x !== y ? pearson(m) : null;
  let exact = null;
  if (p && m.length === 4 && ys.length === 3)
    try {
      exact = exacta43(m);
    } catch {}
  const prob = p ? 1 - jstat.chisquare.cdf(p.chi, p.gl) : 1;
  const cohorts =
    z === "Sector" ? [...new Set(v.map((r) => r.sector))] : ["Total"];
  return (
    <>
      <article>
        <div className="flex">
          <Select
            name="Encuesta"
            options={Object.values(label)}
            value={tipo}
            onChange={(s) => {
              set(s);
              X(s === "Titulados" ? "nivel" : "plan");
              Y(s === "Titulados" ? "fuente" : "sector");
              Z("Ninguna");
            }}
          />
          {picker("Filas", x, X)}
          {picker("Columnas", y, Y)}
          {tit && (
            <Select
              name="Tercera variable"
              options={["Ninguna", "Experiencia", "Sector"]}
              value={z}
              onChange={Z}
            />
          )}
        </div>
        {tit && (
          <div className="flex">
            <button
              onClick={() => {
                X("genero");
                Y("desarrollo");
                Z("Sector");
              }}
            >
              Género y sector
            </button>
            <button
              onClick={() => {
                X("area");
                Y("fuente");
                Z("Experiencia");
              }}
            >
              Área y financiación
            </button>
            {[
              ["satisf", "ajuste", "Satisfacción y concordancia"],
              ["nivel", "institucion", "Nivel e institución"],
              ["ocupacion", "interes", "Ocupación y posgrado"],
              ["area", "preferida", "Área e institución"],
              ["inicio", "empleos", "Primer empleo y movilidad"],
              ["nivel", "fuente", "Formación y financiamiento"],
            ].map(([i, j, l]) => (
              <button
                key={i}
                onClick={() => {
                  X(i);
                  Y(j);
                  Z("Ninguna");
                }}
              >
                {l}
              </button>
            ))}
          </div>
        )}
      </article>
      {x === y || (z === "Sector" && [x, y].includes("sector")) ? (
        <article>Elija variables diferentes.</article>
      ) : (
        <>
          <article>
            <h3>
              {variables[x]} × {variables[y]}
            </h3>
            <p>
              {v.length} casos completos de {a.length}. Se excluyen{" "}
              {a.length - v.length} por omisión o porque no corresponde la
              pregunta.
            </p>
            <Tabla
              heat
              cols={[variables[x], ...ys, "Total"]}
              rows={m.map((r, i) => [
                xs[i],
                ...r,
                r.reduce((a, b) => a + b, 0),
              ])}
            />
            {x === "satisf" && y === "ajuste" && (
              <p>
                Favorable agrupa «De acuerdo» y «Totalmente de acuerdo».
                Desfavorable reúne los dos grados de desacuerdo.
              </p>
            )}
            {v.length > 0 && (
              <details>
                <summary>Porcentajes por fila y totales por columna</summary>
                <Tabla
                  cols={[variables[x], ...ys, "Base"]}
                  rows={m.map((r, i) => [
                    xs[i],
                    ...r.map((c) =>
                      pct(
                        c,
                        r.reduce((a, b) => a + b, 0),
                      ),
                    ),
                    r.reduce((a, b) => a + b, 0),
                  ])}
                />
                <Tabla
                  cols={["Margen", ...ys, "Total"]}
                  rows={[
                    [
                      "Casos",
                      ...ys.map((_, j) => m.reduce((s, r) => s + r[j], 0)),
                      v.length,
                    ],
                  ]}
                />
              </details>
            )}
            {p && <Mapa xs={xs} ys={ys} m={m} />}
            {p ? (
              <>
                <Tabla
                  cols={[
                    "χ² de Pearson",
                    "gl",
                    "p aproximado",
                    "V de Cramér",
                    "Esperadas < 5",
                  ]}
                  rows={[
                    [
                      fmt(p.chi, 4),
                      p.gl,
                      prob < 0.0001 ? "< 0,0001" : fmt(prob, 4),
                      fmt(p.v, 4),
                      p.bajas + " de " + xs.length * ys.length,
                    ],
                  ]}
                />
                <p>
                  Con α = 0,05,{" "}
                  {p.bajas && !exact
                    ? "la aproximación requiere cautela por las frecuencias pequeñas."
                    : (exact?.p ?? prob) < 0.05
                      ? "hay evidencia de asociación en esta muestra."
                      : "no se encontró evidencia suficiente de asociación."}{" "}
                  {exact ? "Para la decisión se usa el contraste exacto." : ""}
                </p>
                {p.bajas > 0 && (
                  <p className="aviso">
                    Hay frecuencias esperadas bajas. Interprete el cruce con
                    cautela.
                  </p>
                )}
                {exact && (
                  <p>
                    Contraste exacto con márgenes fijos · {exact.tablas} tablas
                    · p = {fmt(exact.p, 4)}
                  </p>
                )}
                <details>
                  <summary>
                    Frecuencias esperadas y aportes al chi-cuadrado
                  </summary>
                  <p>Esperada = total de fila × total de columna / {p.n}.</p>
                  <Tabla
                    cols={["Fila", ...ys]}
                    rows={p.esperadas.map((r: number[], i: number) => [
                      xs[i],
                      ...r.map((j) => fmt(j, 4)),
                    ])}
                  />
                  <p>
                    Aporte por celda = (observada − esperada)² / esperada. La
                    suma usa valores sin redondear.
                  </p>
                  <Tabla
                    cols={["Aporte", ...ys]}
                    rows={p.esperadas.map((row: number[], i: number) => [
                      xs[i],
                      ...row.map((v, j) => fmt((m[i][j] - v) ** 2 / v, 4)),
                    ])}
                  />
                </details>
              </>
            ) : (
              <p>
                Se necesitan dos categorías por eje para calcular la asociación.
              </p>
            )}
          </article>
          {z !== "Ninguna" && (
            <article>
              <h3>Análisis multivariable · {z}</h3>
              <Tabla
                cols={[
                  "Grupo",
                  variables[x],
                  variables[y],
                  "Casos",
                  z === "Experiencia" ? "Media en años" : "% de fila",
                ]}
                rows={cohorts
                  .flatMap((g) =>
                    xs.flatMap((i) =>
                      ys.map((j) => {
                        const base = v.filter(
                            (r) =>
                              r[x] === i && (z !== "Sector" || r.sector === g),
                          ),
                          b = base.filter((r) => r[y] === j);
                        return [
                          g,
                          i,
                          j,
                          b.length,
                          z === "Experiencia"
                            ? fmt(b.reduce((s, r) => s + r.vida, 0) / b.length)
                            : pct(b.length, base.length),
                        ];
                      }),
                    ),
                  )
                  .filter((r) => r[3])}
              />
            </article>
          )}
        </>
      )}
    </>
  );
}
function Calidad({ t }: { t: Row[] }) {
  const [sel, set] = state("Experiencia"),
    k = sel === "Experiencia" ? "vida" : "desempleo",
    s: any = resumen(t.map((r) => r[k] ?? null));
  let values = t
    .map((r) => r[k])
    .filter((x) => x != null)
    .sort((a, b) => a - b);
  const R = s.q3 - s.q1,
    lo = s.q1 - 1.5 * R,
    hi = s.q3 + 1.5 * R,
    frequencies = new Map<number, number>();
  values.forEach((x) => frequencies.set(x, (frequencies.get(x) || 0) + 1));
  let cum = 0;
  const freq = [...frequencies],
    max = Math.max(...freq.map((r) => r[1])),
    bins = [0, 1, 2, 5, 10, 15, 20, 30, Infinity];
  return (
    <>
      <article>
        <Select
          name="Duración en años"
          options={["Experiencia", "Desempleo"]}
          value={sel}
          onChange={set}
        />
        <h3>
          {sel} · {s.n} válidos de {t.length}
        </h3>
        {s.n > 0 ? (
          <>
            <Tabla
              cols={["Medida", "Resultado"]}
              rows={[
                ["Media", fmt(s.media)],
                ["Mediana", fmt(s.mediana)],
                [
                  "Moda",
                  freq
                    .filter((x) => x[1] === max)
                    .map((x) => fmt(x[0]))
                    .join(", "),
                ],
                ["Varianza muestral", fmt(s.sd == null ? NaN : s.sd ** 2)],
                ["Desviación muestral", fmt(s.sd)],
                [
                  "Coeficiente de variación",
                  s.sd != null && s.media
                    ? fmt((s.sd / s.media) * 100) + " %"
                    : "—",
                ],
                [
                  "Mínimo y máximo",
                  fmt(values[0]) + " a " + fmt(values.at(-1)),
                ],
                [
                  "Q1 · Q3 · P90",
                  [s.q1, s.q3, s.p90].map((v) => fmt(v)).join(" · "),
                ],
                ["Alertas de Tukey", s.alertas],
              ]}
            />
            <p>
              Se mantienen los casos extremos. Límites de revisión de {fmt(lo)}{" "}
              a {fmt(hi)} años. Se omiten {s.omitidos} valores sin duración
              válida.
            </p>
          </>
        ) : (
          <p>Faltan duraciones válidas.</p>
        )}
      </article>
      {s.n > 0 && <Distribucion v={values} nombre={sel} />}
      <Espera />
      {s.n > 0 && (
        <div className="panels">
          <article>
            <h3>Frecuencias por intervalo</h3>
            {bins.slice(1).map((u, i) => {
              let n = values.filter((x) => x >= bins[i] && x < u).length;
              return (
                <p key={i}>
                  {bins[i]} {u === Infinity ? "o más" : "a menos de " + u} · {n}
                  <span className="linea" style={{ width: pctCSS(n, s.n) }} />
                </p>
              );
            })}
          </article>
          <article>
            <h3>Frecuencias exactas</h3>
            <Tabla
              cols={["Años", "fi", "hi", "Fi"]}
              rows={freq.map(([x, f]) => [fmt(x), f, pct(f, s.n), (cum += f)])}
            />
          </article>
        </div>
      )}
    </>
  );
}
function pctCSS(n: number, d: number) {
  return (100 * n) / d + "%";
}
function Simulacion({ t, e }: { t: Row[]; e: Row[] }) {
  const [q, Q] = state(50),
    [d, D] = state(0);
  const a = count(e, "plan", "Alta"),
    b = count(e, "plan", "Condicionada"),
    c = e.length - a - b;
  const vals = useMemo(
    () =>
      e.length
        ? [...new Set([0, 25, 50, 75, 100, q])]
            .sort((x, y) => x - y)
            .map((x) => simular(a, b, c, x / 100, 10000, 22))
        : [],
    [a, b, c, q],
  );
  return (
    <>
      <article>
        <h3>Previsión de contratación</h3>
        <p>
          Se mantienen {a} respuestas de probabilidad alta y {c} negativas. Cada
          una de las {b} respuestas condicionadas se activa de manera
          independiente con probabilidad q. Se simulan intenciones, no vacantes.
        </p>
        <label>
          Probabilidad supuesta · {q} %
          <input
            type="range"
            value={q}
            onChange={(ev) => Q(+ev.target.value)}
          />
        </label>
        <Tabla
          cols={[
            "q",
            "Media teórica",
            "Media simulada",
            "P2,5 a P97,5",
            "Tasa teórica",
          ]}
          rows={vals.map((v) => [
            fmt(100 * v.q, 0) + " %",
            fmt(v.media),
            fmt(v.simulada, 4),
            v.intervalo.join(" a "),
            fmt(v.tasa * 100) + " %",
          ])}
        />
        <p>
          10.000 corridas por escenario · Semilla 22 · El intervalo muestra
          variación del modelo.
        </p>
      </article>
      <article>
        <h3>Probabilidad de alcanzar un mínimo</h3>
        <p>
          Modelo binomial con {a} casos iniciales y {b} condicionados. Cada
          columna expresa la probabilidad de alcanzar o superar la cantidad
          indicada.
        </p>
        <Tabla
          cols={["q", "40 favorables", "45 favorables", "50 favorables"]}
          rows={vals.map((v) => [
            fmt(v.q * 100, 0) + " %",
            ...[40, 45, 50].map(
              (k) => fmt(100 * umbral(a, b, v.q, k), 3) + " %",
            ),
          ])}
        />
        {vals
          .filter((v) => v.q === q / 100)
          .map((v) => (
            <div key={q}>
              <p>
                Para q = {q} %, la media teórica es {a} + {b} × {fmt(v.q)} ={" "}
                {fmt(v.media)}.
              </p>
              <Tabla
                cols={[
                  "Desviación teórica",
                  "Error estándar",
                  "Diferencia absoluta",
                ]}
                rows={[
                  [
                    fmt(v.sd, 4),
                    fmt(v.sd / Math.sqrt(v.repeticiones), 5),
                    fmt(Math.abs(v.media - v.simulada), 4),
                  ],
                ]}
              />
            </div>
          ))}
      </article>
      <article>
        <h3>Interés en posgrado</h3>
        <label>
          Variación relativa · {d} %
          <input
            type="range"
            min="-100"
            max="100"
            value={d}
            onChange={(ev) => D(+ev.target.value)}
          />
        </label>
        <Tabla
          cols={["Variación", "Interesados", "Porcentaje", "Puntos de cambio"]}
          rows={
            t.length
              ? [...new Set([-10, 0, 10, d])]
                  .sort((x, y) => x - y)
                  .map((v) => {
                    let r = posgrado(t.length, count(t, "interes", "Sí"), v);
                    return [
                      v + " %",
                      r.casos,
                      fmt(r.tasa * 100) + " %",
                      fmt(r.puntos),
                    ];
                  })
              : []
          }
        />
        <p>
          Escenarios relativos a {count(t, "interes", "Sí")} respuestas
          afirmativas de {t.length}. La intención de estudiar no acredita
          matrícula.
        </p>
      </article>
    </>
  );
}
function Competencias({ t, e }: { t: Row[]; e: Row[] }) {
  const [j, set] = state("Tendencias"),
    qs = ["Tendencias", "Herramientas", "Habilidades", "Todas"],
    pos = qs.indexOf(j);
  const data = e
    .filter(
      (r) => r.temas && (pos === 3 ? r.temas.some(Boolean) : r.temas[pos]),
    )
    .map((r) => ({ ...r, marcas: pos === 3 ? r.temas.flat() : r.temas[pos] }));
  const escala = Array.from({ length: 18 }, (_, i) => {
    let k = "esc" + (i + 14);
    let a = e.filter((r) => r[k]);
    return [
      headers.E[i + 14],
      ...[
        "Totalmente desacuerdo",
        "Parcialmente de acuerdo",
        "Totalmente de acuerdo",
        "No sabe",
      ].map((x) => count(a, k, x)),
      a.length,
    ];
  });
  const temas = menciones(e);
  const radar = escala.slice(0, 5).map((x) => +x[3] / (+x[5] - +x[4]));
  const pts = (arr: number[]) =>
    arr
      .map((v, i) =>
        [
          130 + 92 * v * Math.sin((i * 2 * Math.PI) / 5),
          115 - 92 * v * Math.cos((i * 2 * Math.PI) / 5),
        ].join(","),
      )
      .join(" ");
  return (
    <>
      <article>
        <h3>Temas de respuestas abiertas</h3>
        <Select name="Pregunta" value={j} options={qs} onChange={set} />
        <p>
          Clasificación por palabras clave. Cada tema se cuenta una vez por
          respuesta.
        </p>
        <Tabla
          cols={["Tema", "Respuestas", "Base", "Porcentaje"]}
          rows={frecuencias(data, "marcas").list.map(([x, y]) => [
            x,
            y,
            data.length,
            pct(y, data.length),
          ])}
        />
      </article>
      <article>
        <h3>Temas por pregunta</h3>
        <Tabla
          cols={[
            "Tema",
            "Tendencias",
            "Herramientas",
            "Habilidades",
            "Registros únicos",
          ]}
          rows={temas.rows}
        />
        <p>
          Textos válidos por pregunta: {temas.bases.join(" / ")}. En la última
          columna cada registro cuenta una vez por tema, aunque lo mencione en
          varias preguntas.
        </p>
      </article>
      <article>
        <h3>Opinión empresarial</h3>
        {radar.every(Number.isFinite) && (
          <>
            <svg
              className="radar"
              viewBox="0 0 260 230"
              role="img"
              aria-label="Acuerdo total en los primeros cinco ítems"
            >
              {[0.25, 0.5, 0.75, 1].map((d) => (
                <polygon
                  key={d}
                  points={pts(radar.map(() => d))}
                  fill="none"
                  stroke="#b8c7d9"
                />
              ))}
              <polygon
                points={pts(radar)}
                fill="#2563eb33"
                stroke="#2563eb"
                strokeWidth="2"
              />
              {["Confianza", "Título", "Consulta", "Perfil", "Coherencia"].map(
                (x, i) => (
                  <text
                    key={x}
                    x={130 + 104 * Math.sin((i * 2 * Math.PI) / 5)}
                    y={118 - 104 * Math.cos((i * 2 * Math.PI) / 5)}
                    textAnchor="middle"
                    fontSize="9"
                  >
                    {x}
                  </text>
                ),
              )}
            </svg>
            <Descargar nombre="Radar" />
            <p>
              Acuerdo total entre quienes opinaron en los primeros cinco ítems.
              Cada anillo representa 25 puntos porcentuales.
            </p>
          </>
        )}
        <Tabla
          cols={[
            "Enunciado",
            "Desacuerdo total",
            "Acuerdo parcial",
            "Acuerdo total",
            "No sabe",
            "Base",
            "Opinan",
            "Acuerdo total / opiniones",
          ]}
          rows={escala.map((row) => [
            ...row,
            +row[5] - +row[4],
            pct(+row[3], +row[5] - +row[4]),
          ])}
        />
      </article>
      <article>
        <h3>Valoración de competencias · Formularios</h3>
        <p>Frecuencia por nivel, de 1 (mínimo) a 5 (máximo).</p>
        <Tabla
          cols={["Dimensión", "1", "2", "3", "4", "5", "Base"]}
          rows={[
            "Técnica adquirida",
            "Técnica exigida",
            "Transversal adquirida",
            "Transversal exigida",
          ].map((l, i) => {
            const k = ["nota00", "nota01", "nota10", "nota11"][i];
            const v = t.filter((r) => Number.isInteger(r[k]));
            return [
              l,
              ...[1, 2, 3, 4, 5].map((n) =>
                v.length ? v.filter((r) => r[k] === n).length : "—",
              ),
              v.length,
            ];
          })}
        />
        <h3>Brecha media por competencia</h3>
        <p>
          Exigencia menos formación adquirida en escala de 1 a 5. Un valor
          positivo indica mayor exigencia que preparación percibida.
        </p>
        <Tabla
          cols={["Competencia", "Pares completos", "Brecha media"]}
          rows={["Técnica", "Transversal"].map((n, i) => {
            const a = t.filter(
              (r) => r["nota" + i + "1"] && r["nota" + i + "0"],
            );
            return [
              n,
              a.length,
              fmt(
                a.reduce(
                  (s, r) => s + r["nota" + i + "1"] - r["nota" + i + "0"],
                  0,
                ) / a.length,
              ),
            ];
          })}
        />
      </article>
      <div className="panels">
        <Barras a={t} k="satisfaccion" title="Satisfacción con la formación" />
        <Barras
          a={t}
          k="concordancia"
          title="Concordancia con los requerimientos"
        />
      </div>
    </>
  );
}
function Encuestas({
  send,
  busy,
}: {
  send: (s: string, data: any) => Promise<boolean>;
  busy: boolean;
}) {
  const [tipo, set] = state<Tipo>("T"),
    [r, R] = state<Row>({});
  return (
    <article>
      <Select
        name="Cuestionario"
        value={label[tipo]}
        options={Object.values(label)}
        onChange={(x) => {
          set(x === "Titulados" ? "T" : "E");
          R({});
        }}
      />
      <h3>Encuesta breve de {label[tipo].toLowerCase()}</h3>
      <p>
        Uso académico para el estudio de mercado de Sistemas. Participación
        voluntaria. Las respuestas son confidenciales. Los resultados se
        presentan de forma agregada. No registre nombres, carnets ni teléfonos.
        Use un código distinto por respuesta.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await send("registrar&tipo=" + tipo, r)) R({});
        }}
      >
        <div className="panels">
          <label>
            Código anónimo
            <input
              required
              pattern="[A-Za-z0-9_]{4,32}"
              placeholder="Ej. G22_001"
              value={r.codigo || ""}
              onChange={(e) => R({ ...r, codigo: e.target.value })}
            />
          </label>
          {campos[tipo]
            .filter((f) => visible(f, r))
            .map((f: any[]) => {
              const [k, n, op] = f,
                props = {
                  value: r[k] ?? "",
                  onChange: (e: any) => R({ ...r, [k]: e.target.value }),
                  required: true,
                };
              return (
                <label key={k}>
                  {n}
                  {typeof op[0] === "number" ? (
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder={op.join(" a ")}
                      {...props}
                    />
                  ) : (
                    <select {...props}>
                      <option value="">Elegir…</option>
                      {op.map((x: string) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  )}
                </label>
              );
            })}
        </div>
        {tipo === "T" && (
          <p>
            Las competencias se valoran de 1 (muy baja) a 5 (muy alta), según
            formación adquirida y exigencia del puesto.
          </p>
        )}
        <label className="check">
          <input
            type="checkbox"
            required
            checked={!!r.consentimiento}
            onChange={(e) => R({ ...r, consentimiento: e.target.checked })}
          />
          La persona acepta el uso académico de sus respuestas.
        </label>
        <button disabled={busy}>Guardar respuesta</button>
      </form>
    </article>
  );
}
const titulos: Record<string, string> = {
  ocupacion: "Situación laboral",
  edad: "Edad",
  genero: "Género",
  sector: "Sector",
  interes: "Interés en posgrado",
  area: "Área de interés",
  nivel: "Formación cursada",
  fuente: "Financiación previa",
  institucion: "Institución cursada",
  preferida: "Institución preferida",
  red: "Red de egresados",
  areas: "Áreas laborales",
  cargo: "Cargo",
  demora: "Tiempo al primer empleo",
  empleos: "Número de empleos",
  origen: "Origen del negocio",
  producto: "Entregable",
  apoyo: "Financiamiento del negocio",
  negocio: "Satisfacción del emprendimiento",
  pertinencia: "Pertinencia laboral",
  nivelFuturo: "Nivel deseado",
  fuenteFutura: "Financiación prevista",
  tamano: "Tamaño",
  rubro: "Rubro",
  contrato: "Contratación en cinco años",
  plan: "Contratación futura",
  requisito: "Nivel requerido",
  canal: "Medio de convocatoria",
  cargos: "Cargos solicitados",
  mejoras: "Mejoras propuestas",
  satisfaccion: "Satisfacción con la formación",
  concordancia: "Concordancia laboral",
  utiles: "Asignaturas útiles",
  menos: "Menor utilidad",
};
function Cohortes({ a }: { a: Row[] }) {
  const year = new Date().getFullYear();
  const valid = a.filter((r) => Number.isInteger(r.egreso) && r.egreso <= year);
  const stats = resumen(valid.map((r) => year - r.egreso));
  return (
    <article>
      <h3>Actividad laboral por año de egreso</h3>
      <p>
        {valid.length} de {a.length} respuestas con año de egreso. El Excel
        original solo informa la duración profesional. El año se registra en
        Encuestas.
      </p>
      {valid.length > 0 && (
        <>
          <Tabla
            cols={[
              "Egreso",
              "Casos",
              "Organización",
              "Emprendimiento",
              "Sin trabajo",
              "Con actividad",
            ]}
            rows={Array.from(new Set(valid.map((r) => r.egreso)))
              .sort((a, b) => b - a)
              .map((y) => {
                const g = valid.filter((r) => r.egreso === y);
                const work = count(g, "ocupacion", "Organización"),
                  business = count(g, "ocupacion", "Emprendimiento");
                return [
                  y,
                  g.length,
                  work,
                  business,
                  count(g, "ocupacion", "Sin trabajo"),
                  pct(work + business, g.length),
                ];
              })}
          />
          <p>
            Años desde el egreso a {year} · Media {fmt(stats.media ?? NaN)} ·
            Mediana {fmt(stats.mediana ?? NaN)} · Desviación muestral{" "}
            {fmt(stats.sd ?? NaN)}. Se usa la diferencia entre años calendario.
          </p>
        </>
      )}
    </article>
  );
}
function Perfil({ a, tit }: { a: Row[]; tit: boolean }) {
  const [f, F] = state("Todos");
  const key = tit ? "ocupacion" : "sector",
    b = a.filter((x) => f === "Todos" || x[key] === f);
  const keys = tit
    ? [
        "ocupacion",
        "edad",
        "genero",
        "sector",
        "interes",
        "area",
        "nivel",
        "fuente",
        "institucion",
        "preferida",
        "areas",
        "cargo",
        "demora",
        "empleos",
        "origen",
        "producto",
        "apoyo",
        "negocio",
        "pertinencia",
        "red",
        "nivelFuturo",
        "fuenteFutura",
        "mejoras",
        "satisfaccion",
        "concordancia",
        "utiles",
      ]
    : [
        "sector",
        "tamano",
        "rubro",
        "contrato",
        "plan",
        "requisito",
        "canal",
        "cargos",
        "cargo",
      ];
  return (
    <>
      <article>
        <Select
          name={tit ? "Situación laboral" : "Sector"}
          options={["Todos", ...frecuencias(a, key).list.map((x) => x[0])]}
          value={f}
          onChange={F}
        />
        <p>
          Filtro aplicado · {f} · {b.length} de {a.length} respuestas.
        </p>
      </article>
      {tit && <Cohortes a={b} />}
      <div className="panels">
        {keys
          .filter((k) => b.some((r) => r[k]?.length))
          .map((k) => (
            <Barras
              key={k}
              a={b}
              k={k}
              title={titulos[k]}
              multi={["areas", "cargos", "utiles", "mejoras"].includes(k)}
            />
          ))}
        {tit &&
          [2, 5].map((n) => (
            <Barras
              key={n}
              a={b.filter((r) => r.menos?.length === n)}
              k="menos"
              title={"Menor utilidad · " + n + " elecciones"}
              multi
            />
          ))}
      </div>
    </>
  );
}
export default function Page() {
  const [db, B] = state<Data | null>(null),
    [page, P] = state(0),
    [msg, M] = state(""),
    [busy, W] = state(false),
    [show, V] = state(false),
    [origin, O] = state("Excel"),
    [loading, L] = state(true);
  useEffect(() => {
    fetch("/api", { cache: "no-store" })
      .then(async (r) => {
        if (r.ok) B(await r.json());
        else if (r.status !== 401) M((await r.json()).error);
      })
      .catch(() => M("No se pudo conectar."))
      .finally(() => L(false));
  }, []);
  useEffect(() => {
    if (!db) return;
    const id = setInterval(
      () =>
        fetch("/api?ping=1", { cache: "no-store" })
          .then((r) => {
            if (r.status === 401) {
              B(null);
              M("Sesión vencida.");
            }
          })
          .catch(() => {}),
      60000,
    );
    return () => clearInterval(id);
  }, [!!db]);
  function go(i: number) {
    P(i);
    M("");
    window.scrollTo(0, 0);
  }
  async function send(action: string, body: any) {
    W(true);
    M("");
    try {
      const file = body instanceof FormData;
      const res = await fetch("/api?accion=" + action, {
        method: "POST",
        headers: file
          ? { "x-tss": "1" }
          : { "x-tss": "1", "Content-Type": "application/json" },
        body: file ? body : JSON.stringify(body),
      });
      if (res.status === 401) B(null);
      if (!res.ok) throw Error((await res.json()).error);
      if (action.startsWith("detalle"))
        save(
          await res.blob(),
          "Detalle_" + action.slice(-1) + "." + body.format,
        );
      else if (action.startsWith("plantilla"))
        save(await res.blob(), "Plantilla_" + action.slice(-1) + ".xlsx");
      else if (action === "analitico")
        save(await res.blob(), "Analisis_G22.xlsx");
      else if (action === "excel") save(await res.blob(), "Reporte_G22.xlsx");
      else if (action === "salir") {
        B(null);
        go(0);
        O("Excel");
      } else {
        B(await res.json());
        if (action.startsWith("registrar")) {
          O("Combinado");
          M("Respuesta guardada. Se activó la vista combinada.");
        } else if (file) {
          O("Excel");
          M("Importación completada. Revise el detalle de validación.");
        } else go(0);
      }
      return true;
    } catch (e: any) {
      M(e.message || "No se pudo completar la operación.");
      return false;
    } finally {
      W(false);
      window.scrollTo(0, 0);
    }
  }
  if (loading) return <main className="login">Comprobando acceso…</main>;
  if (!db)
    return (
      <main className="login">
        <section>
          <div className="mast">
            <img src="/umss.png" alt="UMSS" />
            <div>
              <strong>Ingeniería en Sistemas</strong>
              <small>Universidad Mayor de San Simón</small>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(
                "ingresar",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            <h1>Análisis de mercado</h1>
            <p>Acceso de administrador</p>
            <label>
              Usuario
              <input
                required
                name="usuario"
                autoComplete="username"
                placeholder="Usuario"
              />
            </label>
            <label>
              Contraseña
              <span className="clave">
                <input
                  required
                  type={show ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  aria-label="Mostrar u ocultar contraseña"
                  onClick={() => V(!show)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            {msg && (
              <p role="alert" className="aviso">
                {msg}
              </p>
            )}
            <button disabled={busy}>
              <LockKeyhole size={16} />{" "}
              {busy ? "Ingresando…" : "Iniciar sesión"}
            </button>
          </form>
        </section>
      </main>
    );
  const base = (k: Tipo): Row[] =>
    db[k].rows.filter(
      (r: Row) =>
        origin === "Combinado" || (origin === "Formularios") === !!r.manual,
    );
  const t = base("T"),
    e = base("E");
  const corte = (["T", "E"] as Tipo[])
    .map(
      (k) =>
        label[k] +
        " · " +
        base(k).length +
        " · " +
        (origin === "Formularios"
          ? "Registro manual"
          : db[k].version || "sin Excel") +
        " · " +
        (origin === "Formularios" ? "" : date(db[k].fecha)) +
        (origin === "Excel"
          ? ""
          : " · Capturas " + db[k].rows.filter((r: Row) => r.manual).length),
    )
    .join("   |   ");
  function exportar(format: string) {
    let out: string[][] = [
      ["Sistemas UMSS", names[page], origin],
      [corte],
      ["Generado", date(new Date().toISOString())],
    ];
    document
      .querySelectorAll(
        "#contenido h3,#contenido p,#contenido tr,#contenido label select",
      )
      .forEach((el) => {
        if (el.closest(".privado")) return;
        if (el.tagName === "TR")
          out.push(Array.from(el.children).map((td) => td.textContent || ""));
        else if (el instanceof HTMLSelectElement)
          out.push([el.selectedOptions[0].text]);
        else out.push([el.textContent || ""]);
      });
    if (format === "xlsx") send("excel", out);
    else
      save(
        new Blob(
          [
            "\uFEFF" +
              out
                .map((row) =>
                  row
                    .map(
                      (s) =>
                        '"' +
                        s.replace(/^[=+@-]/, "'$&").replaceAll('"', '""') +
                        '"',
                    )
                    .join(";"),
                )
                .join("\r\n"),
          ],
          { type: "text/csv;charset=utf-8" },
        ),
        "Reporte_G22.csv",
      );
  }
  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <img src="/umss.png" alt="UMSS" />
          <div>
            <strong>Ingeniería en Sistemas</strong>
            <small>Análisis de mercado</small>
          </div>
        </div>
        <nav>
          {names.map((n, i) => {
            let Icon = icons[i];
            return (
              <button
                key={n}
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon size={17} />
                {n}
              </button>
            );
          })}
        </nav>
        <button className="salir" onClick={() => send("salir", {})}>
          <LogOut size={16} />
          Cerrar sesión
        </button>
      </aside>
      <main className="main">
        <header>
          <div>
            <h1>{names[page]}</h1>
            <p>{desc[page]}</p>
          </div>
          <div className="flex">
            {page !== 1 && page !== 9 && (
              <Select
                name="Fuente"
                options={["Excel", "Formularios", "Combinado"]}
                value={origin}
                onChange={O}
              />
            )}
            {page >= 2 && page <= 8 && (
              <>
                <button onClick={() => exportar("csv")}>CSV</button>
                <button onClick={() => exportar("xlsx")}>
                  <Download size={15} />
                  Excel
                </button>
                <button
                  aria-label="Imprimir o guardar PDF"
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                </button>
              </>
            )}
          </div>
        </header>
        {msg && (
          <p className="aviso" role="status">
            {msg}
          </p>
        )}
        {page !== 1 && page !== 9 && (
          <p className="corte">
            {origin} · {corte}
          </p>
        )}
        <section id="contenido" key={page + origin}>
          {page === 0 && (
            <>
              <div className="module-home-grid">
                {[2, 3, 4, 5, 6, 7, 8, 1].map((i, k) => {
                  const Icon = icons[i];
                  return (
                    <button
                      key={i}
                      className={
                        "home-module-card " +
                        ["blue", "green", "purple", "amber"][k % 4]
                      }
                      onClick={() => go(i)}
                    >
                      <span className="home-module-icon">
                        <Icon size={45} />
                      </span>
                      <h2>{names[i]}</h2>
                      <p>{desc[i]}</p>
                      <span className="home-module-meta">
                        {i === 2
                          ? t.length + " respuestas"
                          : i === 3
                            ? e.length + " respuestas"
                            : [
                                "",
                                "",
                                "",
                                "",
                                "Tablas y χ²",
                                "Escalas y brechas",
                                "Estadística descriptiva",
                                "Dos escenarios",
                                "CSV y Excel",
                              ][i] || "Importar XLSX"}
                      </span>
                      <span className="home-module-btn">
                        Abrir <ArrowRight size={16} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {page === 1 && (
            <>
              <div className="panels">
                {(["T", "E"] as Tipo[]).map((k) => (
                  <article key={k}>
                    <h3>{label[k]}</h3>
                    <p>
                      {db[k].rows.filter((x: Row) => !x.manual).length} filas
                      Excel · {db[k].rows.filter((x: Row) => x.manual).length}{" "}
                      de formulario
                    </p>
                    <p>
                      {date(db[k].fecha)} · {db[k].version || "Sin versión"}
                      <br />
                      {db[k].corte}
                    </p>
                    <form
                      onSubmit={async (ev) => {
                        ev.preventDefault();
                        const form = ev.currentTarget;
                        if (await send("cargar&tipo=" + k, new FormData(form)))
                          form.reset();
                      }}
                    >
                      <label>
                        Excel original (.xlsx)
                        <input
                          required
                          type="file"
                          accept=".xlsx"
                          name="archivo"
                        />
                      </label>
                      <p>
                        Reemplaza únicamente el Excel de{" "}
                        {label[k].toLowerCase()} después de validar. Se
                        conservan los formularios.
                      </p>
                      <button disabled={busy}>Validar y reemplazar</button>
                    </form>
                    <button
                      className="grafico"
                      onClick={() => send("plantilla&tipo=" + k, {})}
                    >
                      Descargar plantilla XLSX
                    </button>
                    <details>
                      <summary>
                        Revisión de la carga · {db[k].issues.length} avisos
                      </summary>
                      <Tabla
                        cols={["Fila", "Celda", "Motivo"]}
                        rows={db[k].issues}
                      />
                    </details>
                  </article>
                ))}
              </div>
              <article>
                <h3>Padrón empresarial · Grupo 22</h3>
                <p>
                  Coincidencias por nombre en el Excel de empleadores. Una
                  coincidencia no acredita quién realizó el contacto.
                </p>
                {db.E.rows.some(
                  (r: Row) => !r.manual && r.codigoGrupo === undefined,
                ) ? (
                  <p className="aviso">
                    Vuelva a cargar el Excel de empleadores para comparar los
                    nombres.
                  </p>
                ) : (
                  <Tabla
                    cols={[
                      "Código",
                      "Empresa",
                      "Área o cargo",
                      "Filas coincidentes",
                      "Sector declarado",
                      "Tamaño declarado",
                    ]}
                    rows={padron.map(([k, n, r]) => {
                      const matches = db.E.rows.filter(
                        (x: Row) => x.codigoGrupo === k,
                      );
                      return [
                        k,
                        n,
                        r,
                        db.E.version ? matches.length : "—",
                        matches.map((x: Row) => x.sector).join(" / ") || "—",
                        matches.map((x: Row) => x.tamano).join(" / ") || "—",
                      ];
                    })}
                  />
                )}
              </article>
              <article>
                <h3>Historial de operaciones</h3>
                <Tabla
                  cols={[
                    "Fecha Bolivia",
                    "Tipo",
                    "Operación",
                    "Excel previo",
                    "Excel activo",
                    "Formularios",
                    "Referencia",
                  ]}
                  rows={db.log.map((x) => [
                    date(x.fecha),
                    label[x.tipo as Tipo],
                    x.accion,
                    x.antes,
                    x.actual,
                    x.capturas,
                    x.version,
                  ])}
                />
              </article>
            </>
          )}
          {page === 9 && <Encuestas send={send} busy={busy} />}
          {page === 6 && !t.length && <Espera />}
          {page >= 2 &&
            page <= 8 &&
            (t.length + e.length === 0 ||
            (page === 2 && !t.length) ||
            (page === 3 && !e.length) ||
            (page === 6 && !t.length) ? (
              <article>
                <h3>Faltan respuestas en esta fuente</h3>
                <p>
                  Elija otra fuente o incorpore datos desde su archivo o
                  formulario.
                </p>
                <button onClick={() => go(origin === "Excel" ? 1 : 9)}>
                  Agregar respuestas
                </button>
              </article>
            ) : (
              <>
                {page === 2 && <Perfil a={t} tit />}
                {page === 3 && <Perfil a={e} tit={false} />}
                {page === 4 && <Cruces t={t} e={e} />}
                {page === 5 && <Competencias t={t} e={e} />}
                {page === 6 && <Calidad t={t} />}
                {page === 7 && <Simulacion t={t} e={e} />}
                {page === 8 && (
                  <>
                    <Informe t={t} e={e} />
                    <Resumen t={t} e={e} />
                    <article className="privado">
                      <h3>Descargas para uso interno</h3>
                      <button
                        disabled={busy}
                        onClick={() => send("analitico", { fuente: origin })}
                      >
                        Excel ampliado
                      </button>
                      <p>
                        Incluye las dos encuestas, la versión del lote, los
                        criterios de exclusión, los avisos de validación y el
                        diccionario de variables.
                      </p>
                      <p>
                        Columnas seleccionadas por respuesta, sin contactos ni
                        nombre de la empresa. No publique estos archivos.
                      </p>
                      {(["T", "E"] as Tipo[]).map((k) => (
                        <div key={k} className="flex">
                          <b>
                            {label[k]} · {base(k).length}
                          </b>
                          {["csv", "xlsx"].map((format) => (
                            <button
                              key={format}
                              disabled={!base(k).length || busy}
                              onClick={() =>
                                send("detalle&tipo=" + k, {
                                  fuente: origin,
                                  format,
                                })
                              }
                            >
                              {label[k]} {format.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      ))}
                    </article>
                  </>
                )}
              </>
            ))}
        </section>
      </main>
    </>
  );
}
