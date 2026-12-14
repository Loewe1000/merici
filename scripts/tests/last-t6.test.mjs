// Tests von scripts/last-t6.mjs (Lastskript T6) OHNE Netz: geprüft wird nur, dass das Skript alles außerhalb eines Testsystems ablehnt (Ausgang 2,
// bevor irgendetwas gesendet wird), ohne bestätigte Limits und ohne Cookie nicht startet und den Cookie nie ausgibt.
// node --test scripts/tests/last-t6.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../last-t6.mjs");
const lauf = (env, args = []) => spawnSync(process.execPath, [SKRIPT, ...args], { env: { PATH: process.env.PATH, ...env }, encoding: "utf8", timeout: 10_000 });
const GUT = { T6_URL: "http://127.0.0.1:9", T6_LIMITS_OK: "1", T6_COOKIE: "geheim-cookie-wert" };

test("T6: ohne Adresse, mit Produktions-artiger Adresse, ohne Limits-Bestätigung und ohne Cookie wird abgelehnt (Ausgang 2, nichts gesendet)", () => {
  for (const env of [
    {}, { ...GUT, T6_URL: "nicht-eine-adresse" }, { ...GUT, T6_URL: "ftp://127.0.0.1" },
    { ...GUT, T6_URL: "https://beispiel.example" }, { ...GUT, T6_URL: "https://latest.example" },
    { ...GUT, T6_LIMITS_OK: undefined }, { ...GUT, T6_LIMITS_OK: "0" }, { ...GUT, T6_COOKIE: undefined },
  ]) {
    const r = lauf(Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined)));
    assert.equal(r.status, 2, JSON.stringify({ ...env, T6_COOKIE: env.T6_COOKIE ? "…" : undefined }) + r.stderr);
    assert.match(r.stderr, /^T6 abgelehnt:/);
    assert.ok(!r.stdout.includes("geheim-cookie-wert") && !r.stderr.includes("geheim-cookie-wert"));
  }
});

test("T6: ein Testsystem (localhost, Name mit test, staging, dev) ist erlaubt; trocken sendet nichts und gibt den Cookie nicht aus", () => {
  for (const url of ["http://127.0.0.1:9", "http://localhost:3000", "https://merici-test.example.org", "https://test.example.org", "https://staging.example.org"]) {
    const r = lauf({ ...GUT, T6_URL: url }, ["--trocken"]);
    assert.equal(r.status, 0, `${url}: ${r.stderr}`);
    assert.match(r.stdout, /trocken/);
    assert.ok(!r.stdout.includes("geheim-cookie-wert"));
  }
});

test("T6: Störer-Datei mit ungültigem Pfad oder fehlender Cookie-Variable wird abgelehnt", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "t6-"));
  try {
    for (const inhalt of [[{ methode: "POST", pfad: "../x" }], [{ methode: "TRACE", pfad: "/x" }], [{ methode: "GET", pfad: "/x", cookieEnv: "GIBT_ES_NICHT" }], { nicht: "eine Liste" }]) {
      const datei = path.join(dir, "s.json");
      fs.writeFileSync(datei, JSON.stringify(inhalt));
      assert.equal(lauf({ ...GUT, T6_STOERER: datei }, ["--trocken"]).status, 2, JSON.stringify(inhalt));
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("T6: fertig() verlangt, dass weder Stufe 1 noch Stufe 2 irgendeines Fachs noch `wird-gerechnet` meldet", async () => {
  const { fertig } = await import("../last-t6-fertig.mjs");
  const f = (status, stufe2) => ({ fach: "x", status, stufe2 });
  assert.equal(fertig(null), false);
  assert.equal(fertig({}), false);
  assert.equal(fertig({ faecher: [f("ok", "ok"), f("ok", "keine-berechtigung")] }), true);
  // Stufe 1 noch in Arbeit: früher fälschlich „fertig“
  assert.equal(fertig({ faecher: [f("wird-gerechnet", "ok")] }), false);
  assert.equal(fertig({ faecher: [f("wird-gerechnet", "nicht-erreichbar")] }), false);
  assert.equal(fertig({ faecher: [f("ok", "ok"), f("wird-gerechnet", "keine-berechtigung")] }), false);
  // Stufe 2 noch in Arbeit
  assert.equal(fertig({ faecher: [f("ok", "wird-gerechnet")] }), false);
  assert.equal(fertig({ faecher: [f("ok", "ok"), f("ok", "wird-gerechnet")] }), false);
  // ein Fach, das nichts mehr rechnet, hält die Messung nicht auf
  assert.equal(fertig({ faecher: [f("nicht-erreichbar", "nicht-erreichbar"), f("ok", "ok")] }), true);
});
