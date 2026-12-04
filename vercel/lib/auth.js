import { tokenMatches } from "./token.js";

export function bearerToken(req) {
  const header = req.headers.authorization || req.headers.Authorization || "";
  const match = String(header).match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : "";
}

export function requestExportToken(req) {
  const fromHeader = bearerToken(req);
  if (fromHeader) return fromHeader;
  const url = new URL(req.url, "http://localhost");
  return url.searchParams.get("token") || "";
}

export function exportTokenValid(provided) {
  const expected = process.env.EXPORT_TOKEN || "";
  return tokenMatches(provided, expected);
}

export function allowedAdminOrigins() {
  const list = new Set();
  const base = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  if (base) list.add(base);
  if (process.env.VERCEL_URL) {
    const host = String(process.env.VERCEL_URL).replace(/^https?:\/\//, "");
    list.add(`https://${host}`);
  }
  return list;
}

/**
 * La pagina admin e le API si chiamano dalla stessa origine: nessun CORS aperto.
 * Se c'è un header Origin, deve coincidere con l'origine del progetto.
 */
export function isAdminSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return allowedAdminOrigins().has(String(origin).replace(/\/$/, ""));
}
