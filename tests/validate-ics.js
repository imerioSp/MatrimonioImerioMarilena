#!/usr/bin/env node
/**
 * Genera i file ICS dal modulo JavaScript della pagina e li valida
 * (regole RFC 5545 +, se disponibile, il pacchetto Python icalendar).
 */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const outDir = path.join(__dirname, "output");

function loadScript(file, context) {
  const code = fs.readFileSync(path.join(root, file), "utf8");
  vm.runInNewContext(code, context, { filename: file });
}

const errors = [];
function fail(msg) {
  errors.push(msg);
}

const context = {
  module: { exports: {} },
  exports: {},
  console,
  Buffer,
  TextEncoder,
  TextDecoder,
  URLSearchParams,
};
context.globalThis = context;
loadScript("js/ics.js", context);
loadScript("js/events-config.js", context);

const WeddingIcs = context.WeddingIcs || context.module.exports;
const WEDDING_EVENTS = context.WEDDING_EVENTS;
if (!WeddingIcs || !WEDDING_EVENTS || WEDDING_EVENTS.length !== 1) {
  fail("Moduli non caricati o atteso un solo evento.");
  console.error("Validazione ICS (JS) fallita:\n- " + errors.join("\n- "));
  process.exit(1);
}
function assert(cond, msg) {
  if (!cond) fail(msg);
}

// Escape e piegatura
assert(WeddingIcs.escapeText("A;B,C\\D\nE") === "A\\;B\\,C\\\\D\\nE", "escape dei caratteri TEXT non corretto");
const long = "DESCRIPTION:" + "à".repeat(80);
const folded = WeddingIcs.foldLine(long);
assert(folded.includes("\r\n "), "la piegatura deve usare CRLF e uno spazio");
folded.split("\r\n").forEach((line, i) => {
  const bytes = Buffer.from(line, "utf8");
  assert(bytes.length <= 75, `riga piegata ${i} lunga ${bytes.length} ottetti`);
});

const reminders = [{ trigger: "-P7D" }, { trigger: "-P1D" }];
fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(outDir)) {
  if (name.endsWith(".ics")) fs.unlinkSync(path.join(outDir, name));
}

const ids = new Set();
const starts = new Set();
WEDDING_EVENTS.forEach((event) => {
  assert(event.timezone === "Europe/Rome", `${event.id}: timezone deve essere Europe/Rome`);
  assert(event.start, `${event.id}: manca start`);
  assert(event.title, `${event.id}: manca title`);
  assert(event.location, `${event.id}: manca location`);
  assert(!ids.has(event.id), `id evento duplicato: ${event.id}`);
  ids.add(event.id);
  const key = event.start + "|" + event.location;
  assert(!starts.has(key), `eventi non distinti: ${event.id}`);
  starts.add(key);

  const ics = WeddingIcs.buildCalendar(event, {
    reminders,
    dtstamp: "20261204T140000Z"
  });
  const file = path.join(outDir, event.id + ".ics");
  fs.writeFileSync(file, ics, "utf8");
  const unfolded = ics.replace(/\r\n /g, "");

  assert(ics.endsWith("\r\n"), `${event.id}: il file deve terminare con CRLF`);
  assert(!ics.includes("\n") || ics.indexOf("\r\n") !== -1, `${event.id}: servono CRLF`);
  const nakedLf = ics.replace(/\r\n/g, "").includes("\n");
  assert(!nakedLf, `${event.id}: presenti LF nudi`);

  ics.split("\r\n").forEach((line, i) => {
    if (line === "" && i === ics.split("\r\n").length - 1) return;
    const bytes = Buffer.from(line, "utf8");
    assert(bytes.length <= 75, `${event.id}: riga ${i + 1} di ${bytes.length} ottetti: ${line.slice(0, 40)}`);
  });

  assert(ics.includes("BEGIN:VCALENDAR"), `${event.id}: manca BEGIN:VCALENDAR`);
  assert(ics.includes("VERSION:2.0"), `${event.id}: manca VERSION`);
  assert(ics.includes("BEGIN:VTIMEZONE"), `${event.id}: manca VTIMEZONE`);
  assert(ics.includes("TZID:Europe/Rome"), `${event.id}: manca TZID Europe/Rome`);
  assert(ics.includes("BEGIN:DAYLIGHT") && ics.includes("BEGIN:STANDARD"), `${event.id}: VTIMEZONE incompleto`);
  assert(ics.includes("UID:"), `${event.id}: manca UID`);
  assert(ics.includes("DTSTAMP:"), `${event.id}: manca DTSTAMP`);
  assert(ics.includes("DTSTART;TZID=Europe/Rome:"), `${event.id}: manca DTSTART con TZID`);
  assert(ics.includes("LOCATION:"), `${event.id}: manca LOCATION`);
  assert(ics.includes("DESCRIPTION:"), `${event.id}: manca DESCRIPTION`);
  assert(ics.includes("BEGIN:VALARM"), `${event.id}: manca VALARM`);
  assert(ics.includes("TRIGGER:-P7D"), `${event.id}: manca promemoria 1 settimana`);
  assert(ics.includes("TRIGGER:-P1D"), `${event.id}: manca promemoria 1 giorno`);
  const alarmCount = (ics.match(/BEGIN:VALARM/g) || []).length;
  assert(alarmCount === 2, `${event.id}: attesi 2 VALARM, trovati ${alarmCount}`);

  assert(event.end, `${event.id}: manca l'orario di fine`);
  assert(ics.includes("DTEND;TZID=Europe/Rome:"), `${event.id}: manca DTEND con TZID`);
  assert(ics.includes("DTSTART;TZID=Europe/Rome:20271009T145000"), `${event.id}: DTSTART deve essere le 14:50`);
  assert(ics.includes("DTEND;TZID=Europe/Rome:20271009T161500"), `${event.id}: DTEND deve essere le 16:15`);
  assert(event.title === "Matrimonio di Imerio e Marilena", `${event.id}: titolo inatteso`);
  const expectedDescription = [
    "Cerimonia nuziale di Imerio e Marilena.",
    "Vi chiediamo di prendere posto entro le 14:50.",
    "Chiesa di San Francesco d'Assisi al Vomero, Via Luca Giordano, 2, 80127 Napoli.",
    "Ricevimento a Palazzo Belvedere, Via Aniello Falcone, 122, 80127 Napoli.",
    "Dimora storica con terrazze panoramiche sul Golfo di Napoli."
  ].join("\n");
  assert(event.description === expectedDescription, `${event.id}: descrizione non corrisponde`);
  assert(unfolded.includes(WeddingIcs.escapeText(expectedDescription)), `${event.id}: descrizione assente o diversa nel file ICS`);
  assert(!unfolded.includes("ORARIO DI FINE RICEVIMENTO"), `${event.id}: il segnaposto di fine non deve comparire`);
  assert(typeof WeddingIcs.outlookTemplateUrl === "undefined", "outlookTemplateUrl non deve essere esportato");

  const g = WeddingIcs.googleTemplateUrl(event);
  assert(g.startsWith("https://calendar.google.com/calendar/render?"), `${event.id}: URL Google non valido`);
  assert(g.includes("ctz=Europe%2FRome") || g.includes("ctz=Europe/Rome"), `${event.id}: manca ctz Google`);
  assert(g.includes("20271009T145000") && g.includes("20271009T161500"), `${event.id}: date Google non corrette`);
});

assert(WEDDING_EVENTS.length === 1, "atteso un solo evento");

if (errors.length) {
  console.error("Validazione ICS (JS) fallita:\n- " + errors.join("\n- "));
  process.exit(1);
}

const py = spawnSync("python3", [path.join(__dirname, "validate_ics.py"), outDir], {
  encoding: "utf8"
});
if (py.status !== 0) {
  console.error(py.stdout || "");
  console.error(py.stderr || "");
  process.exit(py.status || 1);
}

console.log("OK: " + WEDDING_EVENTS.length + " eventi ICS validi (JS + icalendar).");
console.log(py.stdout.trim());
