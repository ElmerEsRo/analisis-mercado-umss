import Excel from "exceljs";
import headers from "./headers.json" with { type: "json" };
export async function plantilla(t) {
  const b = new Excel.Workbook(),
    s = b.addWorksheet("Respuestas");
  s.addRow(headers[t]);
  s.views = [{ state: "frozen", ySplit: 1 }];
  const opciones =
    t === "T"
      ? {
          11: ["Hombre", "Mujer", "Otro"],
          14: ["SI", "NO"],
          17: ["DIPLOMADO", "ESPECIALIDAD", "MAESTRIA", "DOCTORADO"],
          23: [
            "FINANCIADO CON RECURSOS PROPIOS",
            "FINANCIADO PARCIALMENTE POR MEDIO DE UNA BECA",
            "TOTAL FINANCIAMIENTO POR MEDIO DE UNA BECA",
          ],
          29: ["SI", "NO"],
          32: [
            "IA",
            "Ingenieria de Software",
            "Redes de Datos y Seguridad",
            "Base de Datos",
            "Robótica",
          ],
          49: [
            "Actualmente me encuentro trabajando en una organización",
            "Actualmente dedico mi tiempo COMPLETO a un emprendimiento propio",
            "Actualmente NO trabajo",
          ],
          61: ["PÚBLICO", "PRIVADO"],
          155: ["SI", "NO"],
        }
      : {
          3: ["Público", "Privado"],
          6: ["SI", "No"],
          7: [
            "Sí existe una alta probabilidad de contratación",
            "Sí dependiendo del crecimiento",
            "No se tiene prevista la contratación actualmente",
          ],
        };
  const omit = t === "T" ? [1, 2, 3, 4, 5, 6, 7, 52, 90, 158, 161, 164] : [1];
  s.columns.forEach((c, i) => {
    c.width = 28;
    c.hidden = omit.includes(i) || /^(Puntos|Comentarios)/.test(headers[t][i]);
    const f = c.letter + "2:" + c.letter + "501";
    if (opciones[i])
      s.dataValidations.add(f, {
        type: "list",
        allowBlank: true,
        formulae: ['"' + opciones[i].join(",") + '"'],
        showErrorMessage: true,
        error: "Seleccione una opción válida.",
      });
    if (t === "T" && [43, 46].includes(i))
      s.dataValidations.add(f, {
        type: "decimal",
        operator: "between",
        formulae: [0, 100],
        showErrorMessage: true,
        error: "Indique los años entre 0 y 100.",
      });
  });
  const h = s.getRow(1);
  h.height = 125;
  h.alignment = { wrapText: true, vertical: "middle" };
  h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF173C67" } };
  const ayuda = b.addWorksheet("Instrucciones");
  ayuda.getColumn(1).width = 115;
  for (let linea of [
    "Respete los encabezados y la posición de cada columna. Las auxiliares y las de contacto están ocultas.",
    t === "T"
      ? "Obligatorios: Id anónimo único, edad, género, formación, interés y situación laboral. Duraciones en años."
      : "Obligatorios: marca temporal única, empresa, sector, contratación anterior y previsión.",
    "Separe opciones de asignaturas y áreas con punto y coma. No consigne nombres personales ni datos de contacto.",
    "Identifique el lote con la fecha. Al importar se sustituye el Excel anterior del mismo tipo.",
  ])
    ayuda.addRow([linea]);
  return b.xlsx.writeBuffer();
}
