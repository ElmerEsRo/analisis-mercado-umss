export const campos = {
  T: [
    ["egreso", "Año de egreso", [1950, new Date().getFullYear()]],
    ["vida", "Vida profesional en años", [0, 90]],
    ["desempleo", "Desempleo acumulado en años", [0, 90]],
    ["genero", "Género", ["Mujer", "Hombre", "Otro", "Prefiero no indicar"]],
    [
      "ocupacion",
      "Ocupación",
      ["Organización", "Emprendimiento", "Sin trabajo"],
    ],
    ["sector", "Sector", ["PÚBLICO", "PRIVADO"], "ocupacion", "Organización"],
    [
      "desarrollo",
      "Área laboral",
      ["Desarrollo", "Otras áreas"],
      "ocupacion",
      "Organización",
    ],
    [
      "producto",
      "Entregable",
      ["Producto", "Servicio", "Ambos"],
      "ocupacion",
      "Emprendimiento",
    ],
    ["previo", "¿Trabajó antes?", ["Sí", "No"], "ocupacion", "Sin trabajo"],
    ["interes", "¿Le interesa un posgrado?", ["Sí", "No"]],
    [
      "nivelFuturo",
      "Nivel deseado",
      ["Diplomado", "Especialidad", "Maestría", "Doctorado"],
      "interes",
      "Sí",
    ],
    [
      "area",
      "Área prioritaria",
      [
        "IA",
        "Ingenieria de Software",
        "Redes de Datos y Seguridad",
        "Base de Datos",
        "Robótica",
        "Otra",
      ],
      "interes",
      "Sí",
    ],
    [
      "fuenteFutura",
      "Financiación prevista",
      ["Propios", "Beca parcial", "Beca total", "Crédito", "Empresa"],
      "interes",
      "Sí",
    ],
    ...["Técnica", "Transversal"].flatMap((n, i) =>
      ["adquirida", "exigida"].map((x, j) => [
        "nota" + i + j,
        n + " · " + x,
        [1, 5],
        "ocupacion",
        ["Organización", "Emprendimiento"],
      ]),
    ),
  ],
  E: [
    ["sector", "Sector", ["Público", "Privado"]],
    [
      "tamano",
      "Tamaño",
      [
        "Micro (hasta 10 funcionarios)",
        "Pequeña (entre 11 a 30 funcionarios)",
        "Mediana (entre 31 a 99 funcionarios)",
        "Grande (100 funcionarios o más)",
      ],
    ],
    [
      "rubro",
      "Rubro",
      [
        "Desarrollo de software",
        "Educación e investigación",
        "Servicios de tecnologías de información (TI)",
        "Otros",
      ],
    ],
    [
      "contrato",
      "¿Contrató titulados en los últimos cinco años?",
      ["Sí", "No"],
    ],
    [
      "plan",
      "Previsión de contratación",
      ["Alta", "Condicionada", "Sin previsión"],
    ],
    [
      "requisito",
      "Nivel requerido",
      ["Licenciatura", "Diplomado", "Especialidad", "Maestría", "Doctorado"],
    ],
    [
      "cargo",
      "Cargo principal",
      ["Técnico", "Analista", "Especialista", "Jefatura", "Otro"],
    ],
  ],
};
export const visible = (f, r) => !f[3] || [f[4]].flat().includes(r[f[3]]);
export function validar(t, b) {
  const r = { manual: true };
  if (!b?.consentimiento || b.consentimiento !== true)
    throw Error("Registre el consentimiento.");
  for (let f of campos[t]) {
    if (!visible(f, r)) continue;
    let [k, label, op] = f,
      val = b[k];
    if (typeof op[0] === "number") {
      if (!/^\d+(?:[.,]\d+)?$/.test(String(val)))
        throw Error(label + " requiere un número.");
      val = Number(String(val).replace(",", "."));
      if (
        val < op[0] ||
        val > op[1] ||
        (!["vida", "desempleo"].includes(k) && !Number.isInteger(val))
      )
        throw Error("Revise el rango de " + label);
    } else if (!op.includes(val)) throw Error("Revise " + label);
    r[k] = val;
  }
  if (t === "T" && r.desempleo > r.vida)
    throw Error("El desempleo no puede exceder la vida profesional.");
  r.consentimiento = true;
  r.fecha = new Date().toISOString();
  return r;
}
