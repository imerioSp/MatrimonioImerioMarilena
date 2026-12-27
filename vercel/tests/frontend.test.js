/**
 * Test front-end (jsdom) dei moduli js/calendar.js e js/rsvp.js.
 *
 * Carica la pagina reale (index.html) e gli script del sito dalla radice del
 * repository, li esegue in un DOM simulato e verifica i comportamenti
 * accessibili del modulo RSVP e il link Google Calendar.
 *
 * Ogni test parte da un DOM nuovo (withPage) e lo chiude a fine test: nessuno
 * stato, listener o dato modificato passa da un test all'altro.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPTS = ["js/ics.js", "js/events-config.js", "js/calendar.js", "js/rsvp.js", "js/main.js"];
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(condition, label, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (condition()) return;
    await tick(5);
  }
  assert.fail(`timeout in attesa di: ${label}`);
}

/* --- Query semantiche (ruolo e nome accessibile), senza dipendenze extra --- */

function accessibleName(el) {
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) {
    const doc = el.ownerDocument;
    return labelledby
      .split(/\s+/)
      .map((id) => doc.getElementById(id)?.textContent || "")
      .join(" ")
      .trim();
  }
  const ariaLabel = el.getAttribute("aria-label");
  if (ariaLabel) return ariaLabel.trim();
  if (el.labels && el.labels.length) {
    return Array.from(el.labels)
      .map((label) => label.textContent)
      .join(" ")
      .trim();
  }
  const wrappingLabel = el.closest("label");
  if (wrappingLabel) return wrappingLabel.textContent.trim();
  return (el.textContent || "").trim();
}

function roleOf(el) {
  if (!el.tagName) return null;
  const explicit = el.getAttribute("role");
  if (explicit) return explicit.split(/\s+/)[0];
  const tag = el.tagName.toLowerCase();
  if (tag === "a" && el.hasAttribute("href")) return "link";
  if (tag === "button") return "button";
  if (tag === "select") return "combobox";
  if (tag === "textarea") return "textbox";
  if (/^h[1-6]$/.test(tag)) return "heading";
  if (tag === "ul" || tag === "ol") return "list";
  if (tag === "li") return "listitem";
  if (tag === "fieldset") return "group";
  if (tag === "input") {
    const type = (el.getAttribute("type") || "text").toLowerCase();
    if (type === "radio") return "radio";
    if (type === "checkbox") return "checkbox";
    if (["submit", "button", "reset"].includes(type)) return "button";
    if (["text", "search", "tel", "url", "email", "password"].includes(type)) return "textbox";
  }
  return null;
}

function matchesName(actual, expected) {
  if (expected === undefined) return true;
  if (expected instanceof RegExp) return expected.test(actual);
  return actual === expected;
}

function getAllByRole(container, role, { name } = {}) {
  return Array.from(container.querySelectorAll("*")).filter(
    (el) => roleOf(el) === role && matchesName(accessibleName(el), name)
  );
}

/**
 * getByRole: fallisce con un messaggio leggibile se il ruolo non esiste, così
 * un cambio di markup rompe il test con un errore chiaro e non con un null.
 */
function getByRole(container, role, options = {}) {
  const found = getAllByRole(container, role, options);
  if (!found.length) {
    throw new Error(
      `Nessun elemento con ruolo "${role}"${options.name ? ` e nome ${options.name}` : ""}`
    );
  }
  return found[0];
}

function getByLabelText(container, text) {
  const label = Array.from(container.querySelectorAll("label")).find((el) =>
    el.textContent.trim().includes(text)
  );
  if (!label) throw new Error(`Nessuna label che contiene: ${text}`);
  const control = label.control || label.querySelector("input, select, textarea, button");
  if (!control) throw new Error(`La label "${text}" non è collegata a un controllo`);
  return control;
}

/* --- Orologio finto per countdown e timer del sito --- */

/**
 * Sostituisce Date, setTimeout/setInterval della window con un orologio
 * controllabile: niente attese reali e risultati identici su ogni macchina.
 */
function installFakeClock(window, startMs) {
  const RealDate = window.Date;
  const originals = {
    setTimeout: window.setTimeout,
    clearTimeout: window.clearTimeout,
    setInterval: window.setInterval,
    clearInterval: window.clearInterval
  };
  let now = startMs;
  let nextId = 1;
  const timers = new Map();

  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(now);
      else super(...args);
    }
    static now() {
      return now;
    }
  }
  window.Date = FakeDate;

  function add(fn, delay, args, repeat) {
    const id = nextId++;
    const wait = Math.max(0, Number(delay) || 0);
    timers.set(id, { id, fn, args, time: now + wait, repeat: repeat ? Math.max(1, wait) : null });
    return id;
  }

  window.setTimeout = (fn, delay = 0, ...args) => add(fn, delay, args, false);
  window.clearTimeout = (id) => timers.delete(id);
  window.setInterval = (fn, delay = 0, ...args) => add(fn, delay, args, true);
  window.clearInterval = (id) => timers.delete(id);

  function advance(ms) {
    const target = now + ms;
    let guard = 0;
    for (;;) {
      if (++guard > 10000) throw new Error("Troppi timer: possibile loop nel test");
      let next = null;
      for (const timer of timers.values()) {
        if (timer.time > target) continue;
        if (!next || timer.time < next.time || (timer.time === next.time && timer.id < next.id)) {
          next = timer;
        }
      }
      if (!next) break;
      now = next.time;
      if (next.repeat) next.time = now + next.repeat;
      else timers.delete(next.id);
      next.fn(...next.args);
    }
    now = target;
  }

  function restore() {
    window.Date = RealDate;
    window.setTimeout = originals.setTimeout;
    window.clearTimeout = originals.clearTimeout;
    window.setInterval = originals.setInterval;
    window.clearInterval = originals.clearInterval;
    timers.clear();
  }

  return { advance, restore };
}

/* --- Pagina di prova --- */

/**
 * Prepara un DOM nuovo con la pagina e gli script reali, poi lo chiude a fine
 * test. clockStart attiva l'orologio finto; afterEval permette di cambiare i
 * dati (es. WEDDING_EVENTS) dopo gli script ma prima dell'init su DOMContentLoaded.
 */
async function withPage(options, run) {
  const { reduceMotion = false, fetchImpl, clockStart, afterEval } = options;
  const dom = new JSDOM(HTML, { url: "http://localhost/", runScripts: "outside-only" });
  const { window } = dom;
  const fetchCalls = [];
  let clock = null;

  window.matchMedia = (query) => ({
    matches: reduceMotion && /prefers-reduced-motion/.test(query),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    }
  });
  window.Element.prototype.scrollIntoView = function scrollIntoView(opts) {
    window.__scrollBehavior = opts && opts.behavior ? opts.behavior : "auto";
  };
  window.fetch = (url, init) => {
    fetchCalls.push({ url, init });
    if (!fetchImpl) return Promise.reject(new Error("fetch non attesa: " + url));
    return fetchImpl(window, url, init);
  };

  if (typeof clockStart === "number") clock = installFakeClock(window, clockStart);

  // Un solo eval, come script classici: main.js e rsvp.js condividono lo scope.
  window.eval(SCRIPTS.map((file) => fs.readFileSync(path.join(ROOT, file), "utf8")).join("\n;\n"));

  // afterEval: i dati si possono cambiare dopo gli script ma prima dell'init,
  // che main.js esegue su DOMContentLoaded.
  if (afterEval) afterEval(window);

  await new Promise((resolve) => {
    if (window.document.readyState === "complete") resolve();
    else window.document.addEventListener("DOMContentLoaded", resolve, { once: true });
  });

  try {
    await run({ dom, window, document: window.document, fetchCalls, clock });
  } finally {
    if (clock) clock.restore();
    window.close();
  }
}

function submitForm(window, form) {
  form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
}

/** Lo status del modulo RSVP: in pagina c'è anche quello del calendario. */
function rsvpStatus(document) {
  return getByRole(document.getElementById("rsvpForm"), "status");
}

/** Attende che il titolo del riepilogo abbia il testo atteso e restituisce l'elemento. */
async function waitForResultTitle(document, pattern) {
  await waitFor(
    () => getAllByRole(document, "heading", { name: pattern }).length > 0,
    `titolo del riepilogo ${pattern}`
  );
  return getByRole(document, "heading", { name: pattern });
}

function fillValidForm(window, document) {
  getByLabelText(document, "Nome e cognome").value = "Mario Rossi";
  const yes = getByLabelText(document, "Sì, ci sarò");
  yes.checked = true;
  yes.dispatchEvent(new window.Event("change", { bubbles: true }));
  getByLabelText(document, "Numero adulti").value = "2";
}

test("RSVP: errori per campo, focus sul primo errore e sommario role=alert", async () => {
  await withPage({}, async ({ window, document, fetchCalls }) => {
    const summary = getByRole(document, "alert");
    assert.equal(summary.textContent.trim(), "");

    submitForm(window, document.getElementById("rsvpForm"));
    await tick();

    const nameInput = getByLabelText(document, "Nome e cognome");
    const attendanceGroup = getByRole(document, "group", { name: /Parteciperete/ });
    const attendanceRadios = getAllByRole(attendanceGroup, "radio");
    const nameError = document.getElementById("guestNameError");
    const attendanceError = document.getElementById("attendanceError");

    assert.equal(nameError.hidden, false);
    assert.match(nameError.textContent, /nome/i);
    assert.equal(attendanceError.hidden, false);
    assert.match(attendanceError.textContent, /partecip/i);

    // Stato reale, non solo classi: aria-invalid e focus sul primo campo errato.
    assert.equal(nameInput.getAttribute("aria-invalid"), "true");
    attendanceRadios.forEach((radio) => assert.equal(radio.getAttribute("aria-invalid"), "true"));
    assert.equal(document.activeElement, nameInput);
    assert.equal(summary.hidden, false);
    assert.equal(summary.querySelectorAll("li").length, 2);
    assert.equal(fetchCalls.length, 0);

    // Corretto il nome, il primo campo ancora errato è la presenza: focus lì.
    nameInput.value = "Mario Rossi";
    nameInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    submitForm(window, document.getElementById("rsvpForm"));
    await tick();

    assert.equal(document.activeElement, attendanceRadios[0]);
    assert.equal(summary.querySelectorAll("li").length, 1);
    assert.equal(fetchCalls.length, 0);
  });
});

test("RSVP: blocco del doppio invio e riepilogo con focus", async () => {
  let resolveFetch;
  await withPage(
    {
      fetchImpl: () => new Promise((resolve) => {
        resolveFetch = resolve;
      })
    },
    async ({ window, document, fetchCalls }) => {
      const form = document.getElementById("rsvpForm");
      const button = getByRole(document, "button", { name: "Invia la conferma" });
      fillValidForm(window, document);

      submitForm(window, form);
      await tick();

      // Stato reale del blocco: bottone disabilitato, form busy, testo di invio.
      assert.equal(button.disabled, true);
      assert.equal(button.textContent, "Invio in corso…");
      assert.equal(form.getAttribute("aria-busy"), "true");

      submitForm(window, form);
      submitForm(window, form);
      await tick();
      assert.equal(fetchCalls.length, 1);

      resolveFetch({ ok: true, json: async () => ({ ok: true }) });
      const resultTitle = await waitForResultTitle(document, /Grazie, abbiamo ricevuto/);
      assert.equal(document.activeElement, resultTitle);
      assert.equal(rsvpStatus(document).textContent, "Grazie, la vostra conferma è stata registrata.");
      assert.equal(window.__scrollBehavior, "smooth");

      // Dopo l'invio riuscito un altro submit non deve richiamare l'API.
      submitForm(window, form);
      await tick();
      assert.equal(fetchCalls.length, 1);
      assert.equal(button.disabled, true);
      assert.equal(button.textContent, "Conferma inviata");
    }
  );
});

test("RSVP: riepilogo mostrato anche quando l'invio fallisce", async () => {
  await withPage(
    { fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }) },
    async ({ window, document }) => {
      const form = document.getElementById("rsvpForm");
      fillValidForm(window, document);
      submitForm(window, form);

      const resultTitle = await waitForResultTitle(document, /Non siete riusciti a inviare/);
      assert.equal(document.activeElement, resultTitle);

      assert.match(rsvpStatus(document).textContent, /Non siamo riusciti/);
      assert.match(document.getElementById("summaryPreview").textContent, /Ospite\/i: Mario Rossi/);

      const button = getByRole(document, "button", { name: "Riprova a inviare la conferma" });
      assert.equal(button.disabled, false);
      assert.equal(form.hasAttribute("aria-busy"), false);
    }
  );
});

test("RSVP: priorità del messaggio d'errore (error, poi message, poi fallback)", async () => {
  const cases = [
    { payload: { error: "Errore dal server." }, expected: "Errore dal server." },
    { payload: { message: "Messaggio dal server." }, expected: "Messaggio dal server." },
    { payload: { error: "", message: "Messaggio secondario." }, expected: "Messaggio secondario." },
    {
      payload: {},
      expected:
        "Non siamo riusciti a registrare la conferma. Riprovate tra poco: se continua a non funzionare, copiate il riepilogo e inviatelo con i pulsanti qui sotto."
    }
  ];

  for (const { payload, expected } of cases) {
    await withPage(
      { fetchImpl: async () => ({ ok: false, status: 400, json: async () => payload }) },
      async ({ window, document }) => {
        fillValidForm(window, document);
        submitForm(window, document.getElementById("rsvpForm"));
        const status = rsvpStatus(document);
        await waitFor(() => status.textContent === expected, JSON.stringify(payload));
        assert.equal(status.textContent, expected);
      }
    );
  }
});

test("Calendario: senza JS l'href statico resta un fallback valido", () => {
  const dom = new JSDOM(HTML, { url: "http://localhost/" });
  try {
    const link = getByRole(dom.window.document, "link", { name: /Google Calendar/ });
    const url = new URL(link.href);
    assert.equal(url.searchParams.get("dates"), "20271009T145000/20271009T161500");
    assert.equal(url.searchParams.get("ctz"), "Europe/Rome");
  } finally {
    dom.window.close();
  }
});

test("Calendario: href Google Calendar riallineato ai dati all'init, senza dipendere dal fuso", async () => {
  await withPage(
    {
      afterEval: (window) => {
        // Dati diversi da quelli statici: l'href deve venire da WEDDING_EVENTS,
        // non dall'HTML, e i valori attesi sono letterali (niente Date locali).
        window.WEDDING_EVENTS[0].start = "2027-10-09T17:30:00";
        window.WEDDING_EVENTS[0].end = "2027-10-09T19:00:00";
      }
    },
    async ({ document }) => {
      const link = getByRole(document, "link", { name: /Google Calendar/ });
      const url = new URL(link.href);
      assert.equal(url.searchParams.get("dates"), "20271009T173000/20271009T190000");
      assert.equal(url.searchParams.get("ctz"), "Europe/Rome");
      assert.equal(url.searchParams.get("text"), "Matrimonio di Imerio e Marilena");
    }
  );
});

test("Countdown: valori esatti con orologio finto e testo accessibile", async () => {
  const start = new Date("2027-10-09T13:00:00+02:00").getTime(); // 2 ore all'evento
  await withPage({ clockStart: start }, async ({ document, clock }) => {
    const days = document.getElementById("cdDays");
    const hours = document.getElementById("cdHours");
    const minutes = document.getElementById("cdMinutes");

    assert.equal(days.textContent, "0");
    assert.equal(hours.textContent, "02");
    assert.equal(minutes.textContent, "00");
    assert.match(document.getElementById("countdownText").textContent, /9 ottobre 2027/);

    clock.advance(90 * 60 * 1000); // 30 minuti all'evento
    assert.equal(hours.textContent, "00");
    assert.equal(minutes.textContent, "30");

    clock.advance(30 * 60 * 1000); // evento raggiunto
    assert.equal(days.textContent, "0");
    assert.equal(hours.textContent, "00");
    assert.equal(minutes.textContent, "00");
  });
});

test("Trasporti: schede accessibili con frecce da tastiera", async () => {
  await withPage({}, async ({ window, document }) => {
    const trains = getByRole(document, "tab", { name: "In treno" });
    const flights = getByRole(document, "tab", { name: "In aereo" });
    assert.ok(getAllByRole(document, "tab").length >= 2);
    assert.ok(getAllByRole(document, "tabpanel").length >= 2);

    trains.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.equal(trains.getAttribute("aria-selected"), "true");
    assert.equal(trains.tabIndex, 0);

    trains.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    assert.equal(document.activeElement, flights);
    assert.equal(flights.getAttribute("aria-selected"), "true");
    assert.equal(flights.tabIndex, 0);
    assert.equal(trains.getAttribute("aria-selected"), "false");
    assert.equal(trains.tabIndex, -1);
    assert.ok(document.getElementById("travel-aereo").classList.contains("active"));
  });
});

test("prefers-reduced-motion: scroll del risultato senza animazione", async () => {
  await withPage(
    { reduceMotion: true, fetchImpl: async () => ({ ok: true, json: async () => ({ ok: true }) }) },
    async ({ window, document }) => {
      fillValidForm(window, document);
      submitForm(window, document.getElementById("rsvpForm"));
      const resultTitle = await waitForResultTitle(document, /Grazie, abbiamo ricevuto/);
      assert.equal(document.activeElement, resultTitle);
      assert.equal(window.__scrollBehavior, "auto");
    }
  );
});
