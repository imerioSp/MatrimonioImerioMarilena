import { RATE_LIMIT, ADMIN_RATE_LIMIT } from "./constants.js";

const hits = new Map();

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown";
}

/**
 * Rate limit in memoria del processo: semplice, sufficiente per un modulo
 * di nozze a basso traffico (su Hobby ogni istanza ha la propria mappa).
 */
export function checkRateLimit(req, options = {}) {
  const bucket = options.bucket || "rsvp";
  const max = options.max || (bucket === "admin" ? ADMIN_RATE_LIMIT.max : RATE_LIMIT.max);
  const windowMs =
    options.windowMs || (bucket === "admin" ? ADMIN_RATE_LIMIT.windowMs : RATE_LIMIT.windowMs);
  const key = `${clientIp(req)}:${bucket}`;
  const now = Date.now();
  const windowStart = now - windowMs;
  const recent = (hits.get(key) || []).filter((ts) => ts > windowStart);
  if (recent.length >= max) {
    const retryMs = recent[0] + windowMs - now;
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil(retryMs / 1000)) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true };
}
