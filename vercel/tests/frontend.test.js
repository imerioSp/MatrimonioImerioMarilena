/**
 * Test front-end (jsdom) dei moduli js/calendar.js e js/rsvp.js.
 *
 * Carica la pagina reale (index.html) e gli script del sito dalla radice del
 * repository, li esegue in un DOM simulato e verifica i comportamenti
 * accessibili del modulo RSVP e il link Google Calendar.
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

/** Prepara un DOM nuovo con la pagina e gli script reali, poi lo chiude a fine test. */
async function withPage(options, run) {
  const { reduceMotion = false, fetchImpl } = options;
  const dom = new JSDOM(HTML, { url: "http://localhost/", runScripts: "outside-only" });
  const { window } = dom;
  const fetchCalls = [];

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

  // Un solo eval, come script classici: main.js e rsvp.js condividono lo scope.
  window.eval(SCRIPTS.map((file) => fs.readFileSync(path.join(ROOT, file), "utf8")).join("\n;\n"));

  await new Promise((resolve) => {
    if (window.document.readyState === "complete") resolve();
    else window.document.addEventListener("DOMContentLoaded", resolve, { once: true });
  });

  try {
    await run({ dom, window, document: window.document, fetchCalls });
  } finally {
    window.close();
  }
}

function fillValidForm(window, document) {
  document.getElementById("guestName").value = "Mario Rossi";
  const radio = document.querySelector('input[name="attendance"][value^="Sì"]');
  radio.checked = true;
  radio.dispatchEvent(new window.Event("change", { bubbles: true }));
  document.getElementById("adultsCount").value = "2";
}

function submit(window, document) {
  document
    .getElementById("rsvpForm")
    .dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
}

test("RSVP: errori per campo, focus sul primo errore e sommario role=alert", async () => {
  await withPage({}, async ({ window, document, fetchCalls }) => {
    const summary = document.getElementById("formErrors");
    assert.equal(summary.getAttribute("role"), "alert");

    submit(window, document);
    await tick();

    const nameError = document.getElementById("guestNameError");
    const attendanceError = document.getElementById("attendanceError");
    assert.equal(nameError.hidden, false);
    assert.match(nameError.textContent, /nome/i);
    assert.equal(attendanceError.hidden, false);
    assert.match(attendanceError.textContent, /partecip/i);

    assert.equal(document.getElementById("guestName").getAttribute("aria-invalid"), "true");
    assert.equal(document.activeElement, document.getElementById("guestName"));
    assert.equal(summary.hidden, false);
    assert.equal(summary.querySelectorAll("li").length, 2);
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
      fillValidForm(window, document);
      submit(window, document);
      await tick();

      const button = document.querySelector('#rsvpForm button[type="submit"]');
      assert.equal(button.disabled, true);
      assert.equal(document.getElementById("rsvpForm").getAttribute("aria-busy"), "true");

      submit(window, document);
      await tick();
      assert.equal(fetchCalls.length, 1);

      resolveFetch({ ok: true, json: async () => ({ ok: true }) });
      await waitFor(() => !document.getElementById("rsvpResult").classList.contains("hidden"), "pannello risultato");
      assert.equal(document.activeElement, document.getElementById("rsvpResultTitle"));
    }
  );
});

test("RSVP: riepilogo mostrato anche quando l'invio fallisce", async () => {
  await withPage(
    { fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }) },
    async ({ window, document }) => {
      fillValidForm(window, document);
      submit(window, document);
      const result = document.getElementById("rsvpResult");
      await waitFor(() => !result.classList.contains("hidden"), "pannello risultato");

      assert.equal(result.classList.contains("hidden"), false);
      assert.match(document.getElementById("formStatus").textContent, /Non siamo riusciti/);
      const button = document.querySelector('#rsvpForm button[type="submit"]');
      assert.equal(button.disabled, false);
      assert.equal(button.textContent, "Riprova a inviare la conferma");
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
        submit(window, document);
        await waitFor(() => document.getElementById("formStatus").textContent === expected, JSON.stringify(payload));
        assert.equal(document.getElementById("formStatus").textContent, expected);
      }
    );
  }
});

test("Calendario: href Google Calendar riallineato all'init e dopo un cambio data", async () => {
  await withPage({}, async ({ window, document }) => {
    const link = document.querySelector('[data-calendar-action="google"]');
    assert.equal(link.getAttribute("href"), window.WeddingIcs.googleTemplateUrl(window.WEDDING_EVENTS[0]));

    window.WEDDING_EVENTS[0].start = "2027-10-09T17:30:00";
    window.initCalendarSection();
    assert.equal(link.getAttribute("href"), window.WeddingIcs.googleTemplateUrl(window.WEDDING_EVENTS[0]));
    assert.match(link.getAttribute("href"), /20271009T173000/);
  });
});

test("Countdown: valori aggiornati e testo accessibile", async () => {
  await withPage({}, async ({ document }) => {
    assert.match(document.getElementById("cdDays").textContent, /^\d+$/);
    assert.match(document.getElementById("cdHours").textContent, /^\d{2}$/);
    assert.match(document.getElementById("cdMinutes").textContent, /^\d{2}$/);
    assert.match(document.getElementById("countdownText").textContent, /9 ottobre 2027/);
  });
});

test("Trasporti: schede accessibili con frecce da tastiera", async () => {
  await withPage({}, async ({ window, document }) => {
    const tabs = Array.from(document.querySelectorAll(".travel-tab"));
    assert.ok(tabs.length >= 2);

    tabs[0].dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.equal(tabs[0].getAttribute("role"), "tab");
    assert.equal(tabs[0].getAttribute("aria-selected"), "true");

    tabs[0].dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    assert.equal(document.activeElement, tabs[1]);
    assert.equal(tabs[1].getAttribute("aria-selected"), "true");
    assert.ok(document.querySelector('[role="tabpanel"]'));
  });
});

test("prefers-reduced-motion: scroll del risultato senza animazione", async () => {
  await withPage(
    { reduceMotion: true, fetchImpl: async () => ({ ok: true, json: async () => ({ ok: true }) }) },
    async ({ window, document }) => {
      fillValidForm(window, document);
      submit(window, document);
      await waitFor(() => !document.getElementById("rsvpResult").classList.contains("hidden"), "pannello risultato");
      assert.equal(window.__scrollBehavior, "auto");
    }
  );
});
