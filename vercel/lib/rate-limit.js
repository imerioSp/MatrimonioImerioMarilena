import { RATE_LIMIT } from "./constants.js";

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
export function checkRateLimit(req) {
  const ip = clientIp(req);
  const now = Date.now();
  const windowStart = now - RATE_LIMIT.windowMs;
  const recent = (hits.get(ip) || []).filter((ts) => ts > windowStart);
  if (recent.length >= RATE_LIMIT.max) {
    const retryMs = recent[0] + RATE_LIMIT.windowMs - now;
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil(retryMs / 1000)) };
  }
  recent.push(now);
  hits.set(ip, recent);
  return { ok: true };
}
