import { ALLOWED_ORIGIN_DEFAULT } from "./constants.js";

export function allowedOrigin() {
  return process.env.ALLOWED_ORIGIN || ALLOWED_ORIGIN_DEFAULT;
}

export function applyCors(req, res) {
  const origin = allowedOrigin();
  const requestOrigin = req.headers.origin;
  if (requestOrigin === origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");
}

export function isAllowedOrigin(req) {
  const requestOrigin = req.headers.origin;
  if (!requestOrigin) return true;
  return requestOrigin === allowedOrigin();
}
