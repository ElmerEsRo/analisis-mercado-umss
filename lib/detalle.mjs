import Excel from "exceljs";
export async function detalle(data, t, fuente, format) {
  const fields =
    t === "T"
      ? [
          "egreso",
          "edad",
          "genero",
          "sector",
          "producto",
          "previo",
          "nota00",
          "nota01",
          "nota10",
          "nota11",
          "ocupacion",
          "vida",
          "desempleo",
          "interes",
          "area",
          "nivel",
          "fuente",
          "desarrollo",
          "nivelFuturo",
          "fuenteFutura",
          "satisfaccion",
          "concordancia",
        ]
      : [
          "sector",
          "rubro",
          "cargo",
          "tamano",
          "contrato",
          "plan",
          "requisito",
          "canal",
          "cargos",
        ];
  const labels = {
    egreso: "Año de egreso",
    nota00: "Técnica adquirida",
    nota01: "Técnica exigida",
    nota10: "Transversal adquirida",
    nota11: "Transversal exigida",
    previo: "Trabajó antes",
    cargo: "Cargo principal",
    cargos: "Cargos solicitados",
  };
  const rows = [
    ["Origen", "Versión", "Caso", ...fields.map((f) => labels[f] || f)],
  ];
  const list = [
    ...(fuente === "Formularios" ? [] : data.rows),
    ...(fuente === "Excel" ? [] : data.manual || []),
  ];
  list.forEach((r, i) =>
    rows.push([
      r.manual ? "Formulario" : "Excel",
      r.manual ? r.fecha : data.hash.slice(0, 12),
      i + 1,
      ...fields.map((f) =>
        Array.isArray(r[f]) ? r[f].join(" | ") : (r[f] ?? ""),
      ),
    ]),
  );
  let body, mime;
  if (format === "csv") {
    body =
      "\uFEFF" +
      rows
        .map((row) =>
          row
            .map(
              (x) =>
                '"' +
                String(x)
                  .replace(/^\s*[=+@-]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(";"),
        )
        .join("\r\n");
    mime = "text/csv; charset=utf-8";
  } else {
    const book = new Excel.Workbook(),
      s = book.addWorksheet("Respuestas");
    s.addRows(rows);
    s.columns.forEach((c) => (c.width = 25));
    s.getRow(1).font = { bold: true };
    s.views = [{ state: "frozen", ySplit: 1 }];
    s.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: rows[0].length },
    };
    body = await book.xlsx.writeBuffer();
    mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  return new Response(body, {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "no-store",
      "Content-Disposition":
        'attachment; filename="Detalle_' + t + "." + format + '"',
    },
  });
}
