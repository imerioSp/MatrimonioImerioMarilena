import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { bearerToken, exportTokenValid, isAdminSameOrigin, requestExportToken } from "../lib/auth.js";

describe("bearerToken e requestExportToken", () => {
  it("legge il token da Authorization Bearer", () => {
    const req = { headers: { authorization: "Bearer secret-token" }, url: "/api/rsvp-admin" };
    assert.equal(bearerToken(req), "secret-token");
    assert.equal(requestExportToken(req), "secret-token");
  });

  it("non accetta uno schema diverso da Bearer", () => {
    const req = { headers: { authorization: "Basic abc" }, url: "/api/rsvp-admin" };
    assert.equal(bearerToken(req), "");
  });

  it("in assenza di Bearer usa il parametro token (link email)", () => {
    const req = { headers: {}, url: "/api/rsvp-export?token=from-query" };
    assert.equal(requestExportToken(req), "from-query");
  });
});

describe("exportTokenValid", () => {
  const previous = process.env.EXPORT_TOKEN;

  before(() => {
    process.env.EXPORT_TOKEN = "token-atteso-1234567890";
  });

  after(() => {
    if (previous === undefined) delete process.env.EXPORT_TOKEN;
    else process.env.EXPORT_TOKEN = previous;
  });

  it("accetta solo il token atteso", () => {
    assert.equal(exportTokenValid("token-atteso-1234567890"), true);
    assert.equal(exportTokenValid("token-sbagliato-1234567890"), false);
    assert.equal(exportTokenValid(""), false);
  });
});

describe("isAdminSameOrigin", () => {
  const previous = process.env.PUBLIC_BASE_URL;

  before(() => {
    process.env.PUBLIC_BASE_URL = "https://matrimonio-rsvp.vercel.app";
  });

  after(() => {
    if (previous === undefined) delete process.env.PUBLIC_BASE_URL;
    else process.env.PUBLIC_BASE_URL = previous;
  });

  it("consente le richieste senza Origin o dalla stessa origine", () => {
    assert.equal(isAdminSameOrigin({ headers: {} }), true);
    assert.equal(
      isAdminSameOrigin({ headers: { origin: "https://matrimonio-rsvp.vercel.app" } }),
      true
    );
  });

  it("rifiuta un'origine diversa", () => {
    assert.equal(isAdminSameOrigin({ headers: { origin: "https://imeriosp.github.io" } }), false);
    assert.equal(isAdminSameOrigin({ headers: { origin: "https://evil.example" } }), false);
  });
});
