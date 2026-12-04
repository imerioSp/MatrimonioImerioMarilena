import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateRsvp } from "../lib/validate.js";
import { LIMITS, HONEYPOT_FIELD } from "../lib/constants.js";

const attending = {
  guestName: "Marco Rossi",
  attendance: "Sì, ci sarò",
  adults: 2,
  children: 1,
  childAge_1: "4 anni",
  dietary: "Vegetariano",
  allergies: "lattosio",
  hotel: "No, non occorre l'hotel",
  notes: "Arriviamo venerdì"
};

describe("validateRsvp", () => {
  it("accetta una conferma di presenza completa", () => {
    const result = validateRsvp(attending);
    assert.equal(result.ok, true);
    assert.equal(result.record.guestName, "Marco Rossi");
    assert.equal(result.record.adults, "2");
    assert.equal(result.record.children, "1");
    assert.equal(result.record.childrenAges, "4 anni");
    assert.equal(result.record.dietary, "Vegetariano");
    assert.equal(result.record.allergies, "lattosio");
    assert.ok(result.record.receivedAt);
  });

  it("accetta una assenza senza i campi del ricevimento", () => {
    const result = validateRsvp({
      guestName: "Anna Bianchi",
      attendance: "No, purtroppo non potrò",
      notes: "Un abbraccio"
    });
    assert.equal(result.ok, true);
    assert.equal(result.record.adults, "");
    assert.equal(result.record.dietary, "");
    assert.equal(result.record.notes, "Un abbraccio");
  });

  it("accetta adultsCount e childrenCount come nel modulo", () => {
    const result = validateRsvp({
      ...attending,
      adults: undefined,
      children: undefined,
      adultsCount: "3",
      childrenCount: "0"
    });
    assert.equal(result.ok, true);
    assert.equal(result.record.adults, "3");
    assert.equal(result.record.children, "0");
    assert.equal(result.record.childrenAges, "");
  });

  it("ignora le richieste con honeypot compilato", () => {
    const result = validateRsvp({ ...attending, [HONEYPOT_FIELD]: "http://spam.test" });
    assert.equal(result.ignored, true);
    assert.equal(result.ok, undefined);
  });

  it("rifiuta un corpo vuoto o non oggetto", () => {
    assert.equal(validateRsvp(null).ok, false);
    assert.equal(validateRsvp("no").ok, false);
    assert.equal(validateRsvp([]).ok, false);
  });

  it("richiede il nome e ne limita la lunghezza", () => {
    assert.match(validateRsvp({ ...attending, guestName: "  " }).error, /nome/i);
    assert.match(
      validateRsvp({ ...attending, guestName: "A".repeat(LIMITS.guestName + 1) }).error,
      /lungo/i
    );
  });

  it("accetta un nome lungo esattamente al limite", () => {
    const result = validateRsvp({ ...attending, guestName: "A".repeat(LIMITS.guestName) });
    assert.equal(result.ok, true);
  });

  it("rifiuta una presenza non prevista", () => {
    assert.match(validateRsvp({ ...attending, attendance: "Forse" }).error, /parteciperete/i);
  });

  it("rifiuta adulti e bambini fuori intervallo", () => {
    assert.match(validateRsvp({ ...attending, adults: 0 }).error, /adulti/i);
    assert.match(validateRsvp({ ...attending, adults: 7 }).error, /adulti/i);
    assert.match(validateRsvp({ ...attending, children: -1 }).error, /bambini/i);
    assert.match(validateRsvp({ ...attending, children: 5 }).error, /bambini/i);
  });

  it("rifiuta menu, hotel, allergie e note non validi", () => {
    assert.match(validateRsvp({ ...attending, dietary: "Sushi" }).error, /alimentare/i);
    assert.match(validateRsvp({ ...attending, hotel: "Albergo a caso" }).error, /ospitalità/i);
    assert.match(
      validateRsvp({ ...attending, allergies: "x".repeat(LIMITS.allergies + 1) }).error,
      /allergie/i
    );
    assert.match(
      validateRsvp({ ...attending, notes: "n".repeat(LIMITS.notes + 1) }).error,
      /messaggio/i
    );
  });

  it("rifiuta un'età dei bambini troppo lunga", () => {
    const result = validateRsvp({
      ...attending,
      childAge_1: "x".repeat(LIMITS.childAge + 1)
    });
    assert.match(result.error, /età/i);
  });

  it("imposta Nessuna se le allergie sono vuote", () => {
    const result = validateRsvp({ ...attending, allergies: "  " });
    assert.equal(result.ok, true);
    assert.equal(result.record.allergies, "Nessuna");
  });
});
