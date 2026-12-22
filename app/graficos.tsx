"use client";
import { useState } from "react";
import { resumen } from "../lib/estadistica.mjs";
export function Descargar({ nombre }: { nombre: string }) {
  return (
    <button
      className="grafico"
      type="button"
      onClick={(ev) => {
        const svg = ev.currentTarget.previousElementSibling!.cloneNode(
          true,
        ) as SVGElement;
        svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        const url = URL.createObjectURL(
          new Blob([new XMLSerializer().serializeToString(svg)], {
            type: "image/svg+xml",
          }),
        );
        const a = document.createElement("a");
        a.download = nombre + ".svg";
        a.href = url;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
      }}
    >
      Descargar gráfico SVG
    </button>
  );
}
export function Distribucion({ v, nombre }: { v: number[]; nombre: string }) {
  const [tipo, set] = useState("Histograma");
  const s: any = resumen(v);
  const max = Math.max(1, ...v),
    n = v.length,
    k = Math.min(12, Math.ceil(1 + Math.log2(n))),
    ancho = Math.max(1, Math.ceil(max / k));
  const barras = Array.from(
    { length: k },
    (_, i) =>
      v.filter((x) => x >= i * ancho && (x < (i + 1) * ancho || i === k - 1))
        .length,
  );
  const peak = Math.max(...barras);
  const X = (i: number) => 50 + (500 * i) / k;
  const Y = (x: number) => 206 - (156 * x) / peak;
  const H = (x: number) => 50 + (x * 500) / max;
  const acum = tipo === "Ojiva";
  const big = acum ? n : peak;
  return (
    <article>
      <h3>Distribución de {nombre.toLowerCase()}</h3>
      <label>
        Gráfico
        <select value={tipo} onChange={(e) => set(e.target.value)}>
          {[
            "Histograma",
            "Polígono de frecuencias",
            "Ojiva",
            "Diagrama de caja",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <svg
        viewBox="0 0 600 260"
        style={{ maxWidth: 850, width: "100%" }}
        role="img"
        aria-label={tipo}
      >
        <rect width={600} height={260} fill="white" />
        <g fontFamily="Arial" fontSize={12} fill="#173c67">
          <text x="300" y="20" textAnchor="middle">
            {nombre} · {tipo} · n = {n}
          </text>
          {tipo === "Diagrama de caja" ? (
            <>
              {[0, 0.25, 0.5, 0.75, 1].map((p) => (
                <text key={p} x={H(p * max)} y={221} textAnchor="middle">
                  {+(max * p).toFixed(2)}
                </text>
              ))}
              <line
                x1={H(v[0])}
                x2={H(max)}
                y1={130}
                y2={130}
                stroke="#173c67"
              />
              <rect
                x={H(s.q1)}
                width={H(s.q3) - H(s.q1)}
                y={95}
                height={70}
                fill="#bfdbfe"
                stroke="#2563eb"
              />
              {[v[0], s.mediana, max].map((x, i) => (
                <line
                  key={i}
                  x1={H(x)}
                  x2={H(x)}
                  y1={95}
                  y2={165}
                  stroke="#0d2746"
                  strokeWidth={2}
                />
              ))}
              <text x={300} y={60} textAnchor="middle">
                Mínimo, cuartiles y máximo · Mediana {s.mediana}
              </text>
            </>
          ) : (
            <>
              {[0, 0.25, 0.5, 0.75, 1].map((p) => (
                <g key={p}>
                  <line
                    x1={50}
                    x2={550}
                    y1={206 - 156 * p}
                    y2={206 - 156 * p}
                    stroke="#dce5f0"
                  />
                  <text x={40} y={210 - 156 * p} textAnchor="end">
                    {Math.round(big * p)}
                  </text>
                </g>
              ))}
              {barras.map((f, i) => (
                <g key={i}>
                  {tipo === "Histograma" && (
                    <rect
                      x={X(i)}
                      width={500 / k - 1}
                      y={Y(f)}
                      height={206 - Y(f)}
                      fill="#2669c9"
                    >
                      <title>{f} respuestas</title>
                    </rect>
                  )}
                  <text x={X(i)} y={223} textAnchor="middle">
                    {i * ancho}
                  </text>
                </g>
              ))}
              <text x={550} y={223} textAnchor="middle">
                {k * ancho}
              </text>
              {tipo !== "Histograma" && (
                <polyline
                  fill="none"
                  stroke="#087c72"
                  strokeWidth="3"
                  points={
                    (acum ? "50,206 " : "") +
                    barras
                      .map((f, i) =>
                        acum
                          ? X(i + 1) +
                            "," +
                            (206 -
                              (156 *
                                barras
                                  .slice(0, i + 1)
                                  .reduce((a, b) => a + b, 0)) /
                                n)
                          : X(i + 0.5) + "," + Y(f),
                      )
                      .join(" ")
                  }
                />
              )}
            </>
          )}
          <text x={300} y={250} textAnchor="middle">
            Años ·{" "}
            {acum
              ? "Frecuencia acumulada"
              : tipo === "Diagrama de caja"
                ? "Extremos observados"
                : "Número de respuestas"}
          </text>
        </g>
      </svg>
      <Descargar nombre={nombre + "_" + tipo} />
    </article>
  );
}
export function Espera() {
  const [input, set] = useState(""),
    [error, E] = useState(""),
    [out, O] = useState<any>();
  return (
    <article>
      <h3>Ejercicio de validación de tiempos</h3>
      <p>
        Práctica independiente del estudio de mercado. Ingrese minutos de 0 a 60
        separados por comas. Use punto decimal.
      </p>
      <label>
        Muestra en minutos
        <input
          value={input}
          onChange={(e) => {
            set(e.target.value);
            O(null);
            E("");
          }}
        />
      </label>
      <div className="flex">
        <button
          onClick={() => {
            const a = input.split(/[,;]/).map((v) => v.trim());
            if (a.some((v) => !/^\d+(\.\d+)?$/.test(v) || +v > 60)) {
              E("Ingrese solo números de 0 a 60. No se realizó el cálculo.");
              O(null);
              return;
            }
            E("");
            O(resumen(a.map(Number)));
          }}
        >
          Analizar muestra
        </button>
        <button
          onClick={() => {
            set("4,5,5,7,8,10,12,12,15,18,20,22,5,10,8");
            O(null);
            E("");
          }}
        >
          Cargar ejemplo
        </button>
      </div>
      {error && (
        <p role="alert" className="aviso">
          {error}
        </p>
      )}
      {out && (
        <p>
          Muestra de {out.n} · Media {out.media.toFixed(2)} min · Mediana{" "}
          {out.mediana} min · Desviación muestral{" "}
          {out.sd?.toFixed(2) ?? "no definida"}
        </p>
      )}
    </article>
  );
}
export function Mapa({
  xs,
  ys,
  m,
}: {
  xs: string[];
  ys: string[];
  m: number[][];
}) {
  const w = 210 + ys.length * 140,
    h = 110 + xs.length * 38;
  const max = Math.max(1, ...m.flat());
  return (
    <details>
      <summary>Mapa de calor descargable</summary>
      <div className="scroll">
        <svg
          viewBox={"0 0 " + w + " " + h}
          width={w}
          height={h}
          role="img"
          aria-label="Mapa de calor de frecuencias"
        >
          <rect width={w} height={h} fill="white" />
          <g fontFamily="Arial" fontSize="12" fill="#173c67">
            {ys.map((x, i) => (
              <text key={i} textAnchor="middle" x={275 + i * 140} y={42}>
                {x.slice(0, 20)}
                <title>{x}</title>
              </text>
            ))}
            {xs.map((x, i) => (
              <g key={i}>
                <text x={8} y={79 + i * 38}>
                  {x.slice(0, 28)}
                  <title>{x}</title>
                </text>
                {m[i].map((n, j) => (
                  <g key={j}>
                    <rect
                      fill="#2563eb"
                      fillOpacity={0.05 + (0.53 * n) / max}
                      x={205 + j * 140}
                      y={56 + i * 38}
                      width={138}
                      height={36}
                    />
                    <text x={275 + j * 140} y={79 + i * 38} textAnchor="middle">
                      {n}
                    </text>
                  </g>
                ))}
              </g>
            ))}
          </g>
        </svg>
        <Descargar nombre="Cruce" />
      </div>
    </details>
  );
}
