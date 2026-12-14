// Herkunftsprüfung (CSRF, MCP) und Schutzkopf für Antworten ohne HTML – npx tsx --test server/tests/sicherheit.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { herkunftErlaubt, herkunftsPruefer, nichtHtmlSicherheit, NICHT_HTML_CSP } from "../sicherheit.ts";

const eigen = "https://merici.example";

test("Herkunft: Origin der eigenen Seite ja, fremder Origin nein", () => {
  assert.equal(herkunftErlaubt(eigen, { origin: eigen }), true);
  assert.equal(herkunftErlaubt(eigen, { origin: "https://boese.example" }), false);
  assert.equal(herkunftErlaubt(eigen, { origin: "null" }), false);
  assert.equal(herkunftErlaubt(eigen, { origin: "kaputt" }), false);
  // Host-Abgleich (Proxy mit anderer öffentlicher Adresse)
  assert.equal(herkunftErlaubt(eigen, { origin: "http://localhost:5173", host: "localhost:5173" }), true);
  assert.equal(herkunftErlaubt(eigen, { origin: "http://boese.example", host: "localhost:5173" }), false);
});

test("Herkunft: Sec-Fetch-Site cross-site und same-site lehnen ab, auch mit passendem Origin", () => {
  assert.equal(herkunftErlaubt(eigen, { secFetchSite: "cross-site" }), false);
  assert.equal(herkunftErlaubt(eigen, { secFetchSite: "same-site" }), false);
  assert.equal(herkunftErlaubt(eigen, { secFetchSite: "cross-site", origin: eigen }), false);
  assert.equal(herkunftErlaubt(eigen, { secFetchSite: "same-origin" }), true);
  assert.equal(herkunftErlaubt(eigen, { secFetchSite: "none" }), true);
});

test("Herkunft: ohne Origin und ohne Sec-Fetch-Site entscheidet der Referer (nur sein Origin)", () => {
  assert.equal(herkunftErlaubt(eigen, { referer: `${eigen}/mathe/#/start` }), true);
  assert.equal(herkunftErlaubt(eigen, { referer: "https://boese.example/seite" }), false);
  assert.equal(herkunftErlaubt(eigen, { referer: "https://merici.example.boese.example/" }), false);
  assert.equal(herkunftErlaubt(eigen, { referer: "kaputt" }), false);
});

test("Herkunft: fehlen alle Angaben (Skripte, MCP-Clients), bleibt die Anfrage erlaubt", () => {
  assert.equal(herkunftErlaubt(eigen, {}), true);
});

test("Herkunft: Origin hat Vorrang vor dem Referer", () => {
  assert.equal(herkunftErlaubt(eigen, { origin: eigen, referer: "https://boese.example/" }), true);
  assert.equal(herkunftErlaubt(eigen, { origin: "https://boese.example", referer: `${eigen}/` }), false);
});

test("herkunftsPruefer: streng ignoriert den Host-Kopf (DNS-Rebinding am MCP)", () => {
  const header = (h: Record<string, string>) => (name: string) => h[name];
  const normal = herkunftsPruefer(eigen);
  const streng = herkunftsPruefer(eigen, { streng: true });
  const rebinding = header({ origin: "http://boese.example", host: "boese.example" });
  assert.equal(normal(rebinding), true, "CSRF-Wächter gleicht mit dem Host ab (Entwicklung hinter Proxy)");
  assert.equal(streng(rebinding), false, "MCP gleicht nur mit der öffentlichen Adresse ab");
  assert.equal(streng(header({ origin: eigen })), true);
  assert.equal(streng(header({})), true);
  assert.equal(streng(header({ "sec-fetch-site": "cross-site" })), false);
  assert.equal(streng(header({ referer: "https://boese.example/" })), false);
});

function app() {
  const a = new Hono();
  a.use("*", nichtHtmlSicherheit());
  a.get("/seite", (c) => c.html("<p>hi</p>"));
  a.get("/api", (c) => c.json({ ok: true }));
  a.get("/bild.svg", (c) => c.body("<svg/>", 200, { "Content-Type": "image/svg+xml" }));
  a.get("/daten.xml", (c) => c.body("<a/>", 200, { "Content-Type": "application/xml" }));
  a.get("/doc.pdf", (c) => c.body("%PDF-1.7", 200, { "Content-Type": "application/pdf" }));
  a.get("/sw.js", (c) => c.body("//", 200, { "Content-Type": "text/javascript; charset=utf-8" }));
  a.get("/assets/worker.js", (c) => c.body("//", 200, { "Content-Type": "application/javascript" }));
  a.get("/weiter", (c) => c.redirect("/seite", 302));
  a.get("/leer", (c) => c.body(null, 304));
  a.get("/eigen", (c) => c.body("x", 200, { "Content-Type": "image/png", "Content-Security-Policy": "default-src 'none'; sandbox" }));
  a.get("/fehler", (c) => c.json({ error: "x" }, 500));
  return a;
}

test("Schutzkopf: JSON, SVG, XML und Fehlerantworten bekommen CSP mit sandbox und nosniff", async () => {
  for (const path of ["/api", "/bild.svg", "/daten.xml", "/fehler"]) {
    const res = await app().request(path);
    assert.equal(res.headers.get("Content-Security-Policy"), NICHT_HTML_CSP, path);
    assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff", path);
  }
  assert.match(NICHT_HTML_CSP, /sandbox/);
  assert.match(NICHT_HTML_CSP, /default-src 'none'/);
});

test("Schutzkopf: PDF ohne sandbox (Chrome-Betrachter), aber mit default-src 'none'", async () => {
  const csp = (await app().request("/doc.pdf")).headers.get("Content-Security-Policy") ?? "";
  assert.match(csp, /default-src 'none'/);
  assert.doesNotMatch(csp, /sandbox/);
});

test("Schutzkopf: kein Kopf auf HTML, JavaScript (Service-Worker, Worker), Weiterleitungen und 304", async () => {
  for (const path of ["/seite", "/sw.js", "/assets/worker.js", "/weiter", "/leer"]) {
    const res = await app().request(path);
    assert.equal(res.headers.get("Content-Security-Policy"), null, path);
  }
});

test("Schutzkopf: ein schon gesetzter eigener CSP-Kopf bleibt", async () => {
  assert.equal((await app().request("/eigen")).headers.get("Content-Security-Policy"), "default-src 'none'; sandbox");
});
