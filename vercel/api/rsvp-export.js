import { tokenMatches } from "../lib/token.js";
import { loadWorkbookBuffer } from "../lib/storage.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Metodo non consentito.");
    return;
  }

  const url = new URL(req.url, "http://localhost");
  const provided = url.searchParams.get("token") || "";
  const expected = process.env.EXPORT_TOKEN || "";

  if (!expected || !tokenMatches(provided, expected)) {
    res.statusCode = 401;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end("Accesso non autorizzato.");
    return;
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Servizio temporaneamente non disponibile.");
    return;
  }

  let file;
  try {
    file = await loadWorkbookBuffer();
  } catch (err) {
    console.error("rsvp export failed", err && err.name);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Non è stato possibile scaricare il file. Riprovate tra poco.");
    return;
  }

  if (!file) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Nessuna conferma disponibile al momento.");
    return;
  }

  res.statusCode = 200;
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", 'attachment; filename="rsvp-matrimonio.xlsx"');
  res.setHeader("Cache-Control", "no-store");
  res.end(file);
}
