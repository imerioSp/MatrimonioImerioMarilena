import ExcelJS from "exceljs";

export const COLUMNS = [
  { header: "Data e ora (UTC)", key: "receivedAt", width: 24 },
  { header: "Nome", key: "guestName", width: 32 },
  { header: "Presenza", key: "attendance", width: 28 },
  { header: "Adulti", key: "adults", width: 10 },
  { header: "Bambini", key: "children", width: 10 },
  { header: "Età bambini", key: "childrenAges", width: 28 },
  { header: "Menu", key: "dietary", width: 40 },
  { header: "Allergie/Intolleranze", key: "allergies", width: 32 },
  { header: "Hotel Chiostro", key: "hotel", width: 48 },
  { header: "Note", key: "notes", width: 40 }
];

/**
 * Genera un file .xlsx con tutte le conferme RSVP.
 * @param {object[]} records
 * @returns {Promise<Buffer>}
 */
export async function buildWorkbook(records) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "RSVP Matrimonio Imerio e Marilena";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Conferme RSVP", {
    views: [{ state: "frozen", ySplit: 1 }]
  });
  sheet.columns = COLUMNS;

  const header = sheet.getRow(1);
  header.font = { bold: true };
  header.alignment = { vertical: "middle" };

  for (const record of records) {
    sheet.addRow({
      receivedAt: record.receivedAt || "",
      guestName: record.guestName || "",
      attendance: record.attendance || "",
      adults: record.adults || "",
      children: record.children || "",
      childrenAges: record.childrenAges || "",
      dietary: record.dietary || "",
      allergies: record.allergies || "",
      hotel: record.hotel || "",
      notes: record.notes || ""
    });
  }

  sheet.eachRow((row, index) => {
    if (index === 1) return;
    row.alignment = { vertical: "top", wrapText: true };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
