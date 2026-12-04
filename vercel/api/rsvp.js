import { LIMITS } from "../lib/constants.js";
import { applyCors, isAllowedOrigin } from "../lib/cors.js";
import { readJsonBody } from "../lib/body.js";
import { validateRsvp } from "../lib/validate.js";
import { checkRateLimit } from "../lib/rate-limit.js";
import { appendSubmission } from "../lib/storage.js";
import { exportDownloadUrl, sendNotification } from "../lib/mail.js";

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function envReady() {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN &&
      process.env.RESEND_API_KEY &&
      process.env.EXPORT_TOKEN &&
      process.env.NOTIFY_EMAIL
  );
}

export default async function handler(req, res) {
  applyCors(req, res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    json(res, 405, { error: "Metodo non consentito." });
    return;
  }

  if (!isAllowedOrigin(req)) {
    json(res, 403, { error: "Origine non consentita." });
    return;
  }

  const limited = checkRateLimit(req);
  if (!limited.ok) {
    res.setHeader("Retry-After", String(limited.retryAfterSec));
    json(res, 429, { error: "Troppe richieste. Riprovate tra qualche minuto." });
    return;
  }

  if (!envReady()) {
    json(res, 503, { error: "Servizio temporaneamente non disponibile." });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, LIMITS.maxBodyBytes);
  } catch (err) {
    const tooLarge = err && err.code === "PAYLOAD_TOO_LARGE";
    json(res, tooLarge ? 413 : 400, {
      error: tooLarge ? "Richiesta troppo grande." : "Richiesta non valida."
    });
    return;
  }

  const result = validateRsvp(body);
  if (result.ignored) {
    json(res, 200, { ok: true, message: "Grazie, la vostra conferma è stata registrata." });
    return;
  }
  if (!result.ok) {
    json(res, 400, { ok: false, error: result.error });
    return;
  }

  try {
    await appendSubmission(result.record);
  } catch (err) {
    console.error("rsvp save failed", err && err.name);
    json(res, 500, { error: "Non è stato possibile salvare la conferma. Riprovate tra poco." });
    return;
  }

  try {
    const downloadUrl = exportDownloadUrl();
    if (!downloadUrl) {
      throw new Error("missing public url");
    }
    await sendNotification({ record: result.record, downloadUrl });
  } catch (err) {
    console.error("rsvp mail failed", err && (err.name || "Error"));
  }

  json(res, 200, { ok: true, message: "Grazie, la vostra conferma è stata registrata." });
}
