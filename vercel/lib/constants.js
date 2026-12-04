export const ALLOWED_ORIGIN_DEFAULT = "https://imeriosp.github.io";

export const ATTENDANCE_VALUES = ["Sì, ci sarò", "No, purtroppo non potrò"];

export const DIETARY_VALUES = [
  "Menu classico (nessuna esigenza particolare)",
  "Vegetariano",
  "Vegano",
  "Senza glutine (celiachia)",
  "Misto nel gruppo (specifico nelle note)"
];

export const HOTEL_VALUES = [
  "No, non occorre l'hotel",
  "Sì, desidero soggiornare al Chiostro (8–10 Ottobre)",
  "Sì, solo una notte (specifico nelle note)"
];

export const LIMITS = {
  guestName: 200,
  allergies: 300,
  notes: 2000,
  childAge: 50,
  maxAdults: 6,
  minAdults: 1,
  maxChildren: 4,
  maxBodyBytes: 20_000
};

export const HONEYPOT_FIELD = "website";

export const RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  max: 5
};

export const ADMIN_RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  max: 40
};

export const BLOB_JSON_PATH = "rsvp/submissions.json";
export const BLOB_XLSX_PATH = "rsvp/rsvp-matrimonio.xlsx";
