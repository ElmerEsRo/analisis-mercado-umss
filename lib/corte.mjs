const referencia = {
  T: [
    "ff1c4ad9687b49fb9041cdb0389fca8a2e486292b6c2159e2cb8979172517314",
    "29/04/2026 – 21/10/2026",
  ],
  E: [
    "e1758603e661672791f3a455fb056ef44d454545de6926bc9f510030811dd071",
    "11/09/2026 – 26/10/2026",
  ],
};
export function corte(tipo, hash) {
  if (!hash) return "Sin Excel";
  return hash === referencia[tipo][0]
    ? "Corte 2026 · " + referencia[tipo][1]
    : "Otro lote de encuestas";
}
export const padron = [
  ["G22-01", "HABILWEB", "Jefe"],
  ["G22-02", "Síntesis S.A.", "Gerente general"],
  ["G22-03", "Kplian Ltda.", "Desarrollo de software"],
  ["G22-04", "Xulur S.R.L.", "CEO"],
  ["G22-05", "INTEGGRE S.R.L.", "Desarrollo de software"],
];
export const codigoOrganizacion = (nombre) =>
  padron.find(
    ([, n]) =>
      n
        .normalize("NFD")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") === nombre,
  )?.[0] ?? "";
