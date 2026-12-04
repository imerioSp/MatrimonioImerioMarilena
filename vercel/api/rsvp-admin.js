import { checkRateLimit } from "../lib/rate-limit.js";
import { bearerToken, exportTokenValid, isAdminSameOrigin } from "../lib/auth.js";
import { deleteSubmission, listSubmissions } from "../lib/storage.js";

function noStore(res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
}

function json(res, status, payload) {
  noStore(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function unauthorized(res) {
  json(res, 401, { error: "Accesso non autorizzato." });
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "DELETE") {
    res.setHeader("Allow", "GET, DELETE");
    json(res, 405, { error: "Metodo non consentito." });
    return;
  }

  if (!isAdminSameOrigin(req)) {
    json(res, 403, { error: "Origine non consentita." });
    return;
  }

  const limited = checkRateLimit(req, { bucket: "admin" });
  if (!limited.ok) {
    res.setHeader("Retry-After", String(limited.retryAfterSec));
    json(res, 429, { error: "Troppe richieste. Riprovate tra qualche minuto." });
    return;
  }

  const provided = bearerToken(req);
  if (!exportTokenValid(provided)) {
    unauthorized(res);
    return;
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    json(res, 503, { error: "Servizio temporaneamente non disponibile." });
    return;
  }

  if (req.method === "GET") {
    try {
      const records = await listSubmissions({ persistIds: true });
      json(res, 200, { ok: true, records });
    } catch (err) {
      console.error("rsvp admin list failed", err && err.name);
      json(res, 500, { error: "Non è stato possibile caricare le conferme. Riprovate tra poco." });
    }
    return;
  }

  const url = new URL(req.url, "http://localhost");
  const id = url.searchParams.get("id") || "";
  if (!id.trim()) {
    json(res, 400, { error: "Manca l'identificativo della conferma." });
    return;
  }

  try {
    const result = await deleteSubmission(id);
    if (!result.ok) {
      json(res, 404, { error: "Conferma non trovata." });
      return;
    }
    json(res, 200, { ok: true, message: "Conferma eliminata.", records: result.records });
  } catch (err) {
    console.error("rsvp admin delete failed", err && err.name);
    json(res, 500, { error: "Non è stato possibile eliminare la conferma. Riprovate tra poco." });
  }
}
