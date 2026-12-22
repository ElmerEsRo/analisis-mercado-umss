function entero(x) {
  if (!Number.isSafeInteger(x) || x < 0) throw RangeError("Cantidad inválida");
  return x;
}
function proporcion(x) {
  if (!Number.isFinite(x) || x < 0 || x > 1)
    throw RangeError("Probabilidad fuera de rango");
  return x;
}
export function resumen(datos) {
  const v = datos.filter((x) => x !== null).sort((a, b) => a - b),
    n = v.length;
  if (v.some((x) => !Number.isFinite(x) || x < 0))
    throw RangeError("Duración inválida");
  if (!n) return { n, omitidos: datos.length };
  const q = (p) => {
    let a = (n - 1) * p,
      b = Math.floor(a);
    return v[b] + (a - b) * (v[Math.ceil(a)] - v[b]);
  };
  const media = v.reduce((s, x) => s + x, 0) / n,
    sd =
      n > 1
        ? Math.sqrt(v.reduce((s, x) => s + (x - media) ** 2, 0) / (n - 1))
        : null;
  const q1 = q(0.25),
    q3 = q(0.75),
    d = 1.5 * (q3 - q1);
  return {
    n,
    omitidos: datos.length - n,
    media,
    sd,
    q1,
    mediana: q(0.5),
    q3,
    p90: q(0.9),
    alertas: v.filter((x) => x < q1 - d || x > q3 + d).length,
  };
}
export function posgrado(n, interes, porcentaje) {
  entero(n);
  entero(interes);
  if (
    !n ||
    interes > n ||
    !Number.isInteger(porcentaje) ||
    Math.abs(porcentaje) > 100
  )
    throw RangeError("Escenario inválido");
  const casos = Math.min(
    n,
    Math.floor((interes * (100 + porcentaje) + 50) / 100),
  );
  return { casos, tasa: casos / n, puntos: (100 * (casos - interes)) / n };
}
export function contratacion(altas, condicionales, negativas, q) {
  [altas, condicionales, negativas].forEach(entero);
  proporcion(q);
  const n = altas + condicionales + negativas;
  if (!n) throw RangeError("Falta la base");
  const media = altas + condicionales * q;
  return { media, tasa: media / n, sd: Math.sqrt(condicionales * q * (1 - q)) };
}
export function simular(a, b, c, q, repeticiones = 10000, semilla = 22) {
  let teorico = contratacion(a, b, c, q);
  entero(repeticiones);
  entero(semilla);
  if (!repeticiones || repeticiones > 100000 || b * repeticiones > 20000000)
    throw RangeError("Tamaño de corrida inválido");
  let estado = semilla >>> 0;
  const uniforme = () => {
    estado = (Math.imul(1664525, estado) + 1013904223) >>> 0;
    return estado / 4294967296;
  };
  const serie = Array.from({ length: repeticiones }, () => {
    let y = a;
    for (let i = 0; i < b; i++) if (uniforme() < q) y++;
    return y;
  }).sort((x, y) => x - y);
  return {
    q,
    semilla,
    repeticiones,
    ...teorico,
    simulada: serie.reduce((s, v) => s + v, 0) / repeticiones,
    intervalo: [0.025, 0.975].map(
      (p) => serie[Math.ceil(p * repeticiones) - 1],
    ),
  };
}
export function pearson(m) {
  if (
    m.length < 2 ||
    m[0].length < 2 ||
    m.some((r) => r.length !== m[0].length)
  )
    throw RangeError("Matriz inválida");
  const filas = m.map((r) => r.reduce((s, v) => s + entero(v), 0)),
    n = filas.reduce((a, b) => a + b);
  const columnas = m[0].map((_, j) => m.reduce((s, r) => s + r[j], 0));
  if ([...filas, ...columnas].includes(0))
    throw RangeError("Hay un margen vacío");
  let chi = 0,
    bajas = 0;
  const esperadas = m.map((r, i) =>
    r.map((x, j) => {
      const e = (filas[i] * columnas[j]) / n;
      chi += (x - e) ** 2 / e;
      bajas += Number(e < 5);
      return e;
    }),
  );
  return {
    n,
    chi,
    bajas,
    esperadas,
    gl: (filas.length - 1) * (columnas.length - 1),
    v: Math.sqrt(chi / (n * Math.min(filas.length - 1, columnas.length - 1))),
  };
}
export function exacta43(m) {
  if (m.length !== 4 || m.some((r) => r.length !== 3))
    throw RangeError("Se requiere una tabla 4 por 3");
  const ref = pearson(m),
    r = m.map((x) => x[0] + x[1] + x[2]),
    [b, c] = [1, 2].map((j) => m.reduce((s, x) => s + x[j], 0));
  if (b + c > 12 || ref.n > 500)
    throw RangeError("Usar otro procedimiento para márgenes mayores");
  function comb(n, k) {
    let y = 1;
    for (let i = 1; i <= k; i++) y = (y * (n - i + 1)) / i;
    return y;
  }
  let total = 0,
    cola = 0,
    tablas = 0;
  function visita(i, u, v, peso, x) {
    if (i === 4) {
      if (u || v) return;
      total += peso;
      tablas++;
      if (x >= ref.chi - 1e-10) cola += peso;
      return;
    }
    for (let j = 0; j <= Math.min(u, r[i]); j++)
      for (let k = 0; k <= Math.min(v, r[i] - j); k++) {
        const obs = [r[i] - j - k, j, k],
          s = ref.esperadas[i].reduce(
            (a, e, h) => a + (obs[h] - e) ** 2 / e,
            0,
          );
        visita(
          i + 1,
          u - j,
          v - k,
          peso * comb(r[i], j) * comb(r[i] - j, k),
          x + s,
        );
      }
  }
  visita(0, b, c, 1, 0);
  return { tablas, p: cola / total };
}
