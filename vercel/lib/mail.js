import { Resend } from "resend";

export function publicBaseUrl() {
  const configured = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "";
}

export function exportDownloadUrl() {
  const base = publicBaseUrl();
  const token = process.env.EXPORT_TOKEN || "";
  if (!base || !token) return "";
  return `${base}/api/rsvp-export?token=${encodeURIComponent(token)}`;
}

export async function sendNotification({ record, downloadUrl }) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  const from = process.env.RESEND_FROM || "Matrimonio Imerio e Marilena <onboarding@resend.dev>";
  if (!apiKey || !to) {
    throw new Error("Configurazione email incompleta.");
  }

  const name = record.guestName;
  const subject = `Nuova conferma RSVP: ${name}`;
  const text = [
    "Ciao Imerio,",
    "",
    `${name} ha compilato il modulo RSVP.`,
    `Presenza: ${record.attendance}`,
    "",
    "Puoi scaricare il file Excel con tutte le conferme da questo link protetto:",
    downloadUrl,
    "",
    "Conserva questo messaggio: il link contiene un codice di accesso personale."
  ].join("\n");

  const html = `
    <p>Ciao Imerio,</p>
    <p><strong>${escapeHtml(name)}</strong> ha compilato il modulo RSVP.</p>
    <p>Presenza: ${escapeHtml(record.attendance)}</p>
    <p><a href="${escapeHtml(downloadUrl)}">Scarica il file Excel con tutte le conferme</a></p>
    <p>Conserva questo messaggio: il link contiene un codice di accesso personale.</p>
  `.trim();

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from, to, subject, text, html });
  if (error) {
    throw new Error(error.message || "Invio email non riuscito.");
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
