import {
  ATTENDANCE_VALUES,
  DIETARY_VALUES,
  HOTEL_VALUES,
  LIMITS,
  HONEYPOT_FIELD
} from "./constants.js";

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isIntInRange(value, min, max) {
  const n = typeof value === "number" ? value : parseInt(String(value), 10);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/**
 * Valida il corpo della richiesta RSVP rispetto ai campi del modulo attuale.
 * @returns {{ ignored: true } | { ok: false, error: string } | { ok: true, record: object }}
 */
export function validateRsvp(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Richiesta non valida." };
  }

  if (asString(body[HONEYPOT_FIELD])) {
    return { ignored: true };
  }

  const guestName = asString(body.guestName);
  if (!guestName) {
    return { ok: false, error: "Per favore inserite nome e cognome." };
  }
  if (guestName.length > LIMITS.guestName) {
    return { ok: false, error: "Il nome è troppo lungo." };
  }

  const attendance = asString(body.attendance);
  if (!ATTENDANCE_VALUES.includes(attendance)) {
    return { ok: false, error: "Selezionate se parteciperete o meno." };
  }

  const attending = attendance.startsWith("Sì");
  const receivedAt = new Date().toISOString();

  const record = {
    receivedAt,
    guestName,
    attendance,
    adults: "",
    children: "",
    childrenAges: "",
    dietary: "",
    allergies: "",
    hotel: "",
    notes: asString(body.notes)
  };

  if (record.notes.length > LIMITS.notes) {
    return { ok: false, error: "Il messaggio è troppo lungo." };
  }

  if (!attending) {
    return { ok: true, record };
  }

  const adults = isIntInRange(body.adults ?? body.adultsCount, LIMITS.minAdults, LIMITS.maxAdults);
  if (adults == null) {
    return { ok: false, error: "Il numero di adulti non è valido." };
  }

  const children = isIntInRange(body.children ?? body.childrenCount, 0, LIMITS.maxChildren);
  if (children == null) {
    return { ok: false, error: "Il numero di bambini non è valido." };
  }

  const dietary = asString(body.dietary);
  if (!DIETARY_VALUES.includes(dietary)) {
    return { ok: false, error: "La preferenza alimentare non è valida." };
  }

  const allergies = asString(body.allergies) || "Nessuna";
  if (allergies.length > LIMITS.allergies) {
    return { ok: false, error: "Il campo allergie è troppo lungo." };
  }

  const hotel = asString(body.hotel);
  if (!HOTEL_VALUES.includes(hotel)) {
    return { ok: false, error: "La scelta sull'ospitalità non è valida." };
  }

  let ages = [];
  if (Array.isArray(body.childrenAges)) {
    ages = body.childrenAges.map((item) => asString(item)).filter(Boolean);
  } else if (typeof body.childrenAges === "string" && body.childrenAges.trim()) {
    ages = body.childrenAges.split(",").map((item) => item.trim()).filter(Boolean);
  } else {
    for (let i = 1; i <= children; i += 1) {
      const age = asString(body[`childAge_${i}`]);
      if (age) ages.push(age);
    }
  }
  if (ages.some((age) => age.length > LIMITS.childAge)) {
    return { ok: false, error: "Un'età dei bambini è troppo lunga." };
  }

  record.adults = String(adults);
  record.children = String(children);
  record.childrenAges = ages.join(", ");
  record.dietary = dietary;
  record.allergies = allergies;
  record.hotel = hotel;

  return { ok: true, record };
}
