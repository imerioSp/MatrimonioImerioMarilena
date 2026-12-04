import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { adminPageHtml } from "../lib/admin-page.js";

describe("adminPageHtml", () => {
  const html = adminPageHtml();

  it("è una pagina italiana con noindex e i comandi previsti", () => {
    assert.match(html, /lang="it"/);
    assert.match(html, /noindex/);
    assert.match(html, /Codice di accesso/);
    assert.match(html, /Elimina/);
    assert.match(html, /Scarica Excel/);
    assert.match(html, /aria-live="polite"/);
    assert.match(html, /<dialog/);
  });

  it("conserva il codice in sessionStorage e non lo mette nell'URL", () => {
    assert.match(html, /sessionStorage/);
    assert.match(html, /Authorization: "Bearer /);
    assert.doesNotMatch(html, /rsvp-export\?token=/);
    assert.doesNotMatch(html, /console\.log\([^)]*token/i);
  });
});
