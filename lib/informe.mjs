const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
export const mejoras = [
  "Actualizar el plan de estudios",
  "Prácticas en empresas",
  "Integrar teoría y práctica",
  "Más especializaciones",
  "Actividades extracurriculares",
  "Cambios de horario",
];
export const opciones = (texto) => {
  const s = norm(texto);
  return [
    "actualizacion constante",
    "mayor relacionamiento",
    "mayor integracion",
    "ofrecimiento de mas opciones",
    "incremento de actividades",
    "distribucion de horarios",
  ].flatMap((v, i) => (s.includes(v) ? [mejoras[i]] : []));
};
function valor(s) {
  const k = norm(s);
  if (["totalmente de acuerdo", "de acuerdo"].includes(k)) return "Favorable";
  if (
    [
      "totalmente en desacuerdo",
      "en desacuerdo",
      "totalmente desacuerdo",
    ].includes(k)
  )
    return "Desfavorable";
  return "";
}
export function agrupar(r) {
  return {
    ...r,
    satisf: valor(r.satisfaccion),
    ajuste: valor(r.concordancia),
    inicio: !r.demora
      ? ""
      : norm(r.demora).startsWith("ya trabajaba")
        ? "Antes del título"
        : "Después del título",
  };
}
const temas = [
  "IA o automatización",
  "Ciberseguridad",
  "Desarrollo de software",
  "Nube o DevOps",
  "Trabajo en equipo",
  "Ética",
];
export function menciones(e) {
  const validas = e.filter((r) => r.temas?.some(Array.isArray));
  return {
    bases: [0, 1, 2].map(
      (i) => validas.filter((r) => Array.isArray(r.temas[i])).length,
    ),
    n: validas.length,
    rows: validas.length
      ? temas.map((k) => [
          k,
          ...[0, 1, 2].map(
            (i) => validas.filter((r) => r.temas[i]?.includes(k)).length,
          ),
          validas.filter((r) => r.temas.flat().includes(k)).length,
        ])
      : [],
  };
}
const fcyt = (r) => /\bfcyt\b/.test(norm(r.preferida));
const activa = (r) => ["Organización", "Emprendimiento"].includes(r.ocupacion);
const area = (r) =>
  ["ia", "inteligencia artificial"].includes(norm(r.area))
    ? "Inteligencia artificial"
    : r.area;
export function seguimiento(t, e) {
  const a = t.map(agrupar),
    dest = a.filter((r) => r.interes === "Sí" && r.preferida && r.area),
    ia = dest.filter((r) => area(r) === "Inteligencia artificial"),
    opiniones = e.filter((r) =>
      [
        "totalmente desacuerdo",
        "totalmente de acuerdo",
        "parcialmente de acuerdo",
      ].includes(norm(r.esc31)),
    ),
    trabajo = a.filter((r) => activa(r) || r.ocupacion === "Sin trabajo"),
    conc = a.filter((r) => r.ajuste),
    org = a.filter((r) => r.ocupacion === "Organización" && r.desarrollo),
    interes = trabajo.filter((r) => r.interes === "Sí"),
    previo = a.filter((r) => r.inicio),
    medir = (l, b, fn) => [l, b.filter(fn).length, b.length];
  const areas = [...new Set(dest.map(area))]
    .map((k) =>
      medir(
        k,
        dest.filter((r) => area(r) === k),
        fcyt,
      ),
    )
    .sort((a, b) => b[2] - a[2]);
  const propuestas = a.filter((r) => r.mejoras?.length);
  const satisfechos = propuestas.filter(
    (r) => r.satisf === "Favorable" && r.ajuste,
  );
  const grupos = ["Favorable", "Desfavorable"].map((k) =>
    satisfechos.filter((r) => r.ajuste === k),
  );
  const practicas = propuestas.filter(
    (r) => r.inicio || r.experienciaPrevia || r.ocupacion !== "Sin trabajo",
  );
  const porInicio = [
    "Antes del título",
    "Después del título",
    "Sin respuesta",
    "Sin experiencia laboral",
  ].map((k) =>
    medir(
      k,
      practicas.filter(
        (r) =>
          (r.inicio ||
            (r.experienciaPrevia === "No"
              ? "Sin experiencia laboral"
              : "Sin respuesta")) === k,
      ),
      (r) => r.mejoras.includes(mejoras[1]),
    ),
  );
  return {
    indicadores: [
      medir("Actividad laboral", trabajo, activa),
      medir(
        "Concordancia con el puesto",
        conc,
        (r) => r.ajuste === "Favorable",
      ),
      medir("Preferencia por la FCyT en inteligencia artificial", ia, fcyt),
      medir(
        "Consulta en la autoevaluación · acuerdo total",
        opiniones,
        (r) => norm(r.esc31) === "totalmente de acuerdo",
      ),
    ],
    trayectoria: [
      medir(
        "Desarrollo dentro de organizaciones",
        org,
        (r) => r.desarrollo === "Desarrollo",
      ),
      medir(
        "Primer empleo antes de titularse",
        previo,
        (r) => r.inicio === "Antes del título",
      ),
      medir("Con empleo entre quienes desean un posgrado", interes, activa),
    ],
    areas,
    porInicio: practicas.length
      ? [
          ...porInicio,
          medir("Total", practicas, (r) => r.mejoras.includes(mejoras[1])),
        ]
      : [],
    bases: grupos.map((g) => g.length),
    opciones: satisfechos.length
      ? mejoras
          .slice(0, 4)
          .map((k) => [
            k,
            ...grupos.map((g) => g.filter((r) => r.mejoras.includes(k)).length),
          ])
      : [],
  };
}
export function umbral(a, b, q, meta) {
  if (
    ![a, b, meta].every((x) => Number.isSafeInteger(x) && x >= 0) ||
    !(q >= 0 && q <= 1)
  )
    throw RangeError("Escenario inválido");
  if (meta <= a) return 1;
  if (meta > a + b || q === 0) return 0;
  if (q === 1) return 1;
  const m = Math.floor((b + 1) * q);
  let total = 1,
    cola = m >= meta - a ? 1 : 0,
    w = 1;
  for (let k = m; k > 0; k--) {
    w *= (k * (1 - q)) / ((b - k + 1) * q);
    total += w;
    if (k - 1 >= meta - a) cola += w;
  }
  w = 1;
  for (let k = m; k < b; k++) {
    w *= ((b - k) * q) / ((k + 1) * (1 - q));
    total += w;
    if (k + 1 >= meta - a) cola += w;
  }
  return cola / total;
}
