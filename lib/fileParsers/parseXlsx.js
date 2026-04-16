import XLSX from "xlsx";

export async function parseXlsx(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const textParts = [];

  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    textParts.push(`Sheet: ${sheetName}`);

    rows.forEach((row, rowIndex) => {
      const cleanRow = row
        .map((cell, cellIndex) => `Column ${cellIndex + 1}: ${String(cell ?? "").trim()}`)
        .filter(Boolean)
        .join(" | ");

      if (cleanRow.trim()) {
        textParts.push(`Row ${rowIndex + 1}: ${cleanRow}`);
      }
    });
  });

  return {
    text: textParts.join("\n"),
    metadata: {
      sourceType: "xlsx",
      sheetNames: workbook.SheetNames
    }
  };
}