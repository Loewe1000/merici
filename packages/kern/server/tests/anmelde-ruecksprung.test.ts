// Ziel nach der Anmeldung über IServ aus der Verwaltung (Paket 17.1 Nr. 2, konto/anmelde-ruecksprung.ts): nur Werte aus der festen Liste, nur mit
// KONTO_VERWALTUNG, nur mit den Spalten der Konto-Schicht, nie für stille Flow-Zeilen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { anmeldeRuecksprung, merkeAnmeldeRuecksprung } from "../konto/anmelde-ruecksprung.ts";

const AN = { KONTO_VERWALTUNG: "an" };

function flows(mitSpalten = true) {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE oidc_flows (id TEXT PRIMARY KEY, state TEXT${mitSpalten ? ", stille INTEGER, ruecksprung_fach TEXT, ruecksprung_pfad TEXT, erwartete_person TEXT" : ""})`);
  db.exec("INSERT INTO oidc_flows (id, state) VALUES ('f1', 's1')");
  const zeile = () => db.prepare("SELECT * FROM oidc_flows WHERE id = 'f1'").get() as { stille?: number | null; ruecksprung_pfad?: string | null };
  return { db, zeile };
}

test("Anmeldung mit Rückkehr in die Verwaltung: feste Liste, Schalter, Spalten, stille Zeilen ausgenommen", () => {
  const a = flows();
  merkeAnmeldeRuecksprung(a.db, "f1", "verwaltung", AN);
  assert.equal(a.zeile().ruecksprung_pfad, "/verwaltung/");
  assert.equal(anmeldeRuecksprung(a.zeile(), AN), "/verwaltung/");
  assert.equal(anmeldeRuecksprung(a.zeile(), {}), null, "Schalter aus: wie vorher ins Fach");

  for (const wert of ["https://fremd.example/", "/verwaltung/", "toString", "__proto__", ""]) {
    const b = flows();
    merkeAnmeldeRuecksprung(b.db, "f1", wert, AN);
    assert.equal(b.zeile().ruecksprung_pfad ?? null, null, `unbekannter Wert ${wert}`);
  }
  const c = flows();
  merkeAnmeldeRuecksprung(c.db, "f1", "verwaltung", {});
  assert.equal(c.zeile().ruecksprung_pfad ?? null, null, "ohne Schalter nichts gemerkt");

  const ohne = flows(false);
  assert.doesNotThrow(() => merkeAnmeldeRuecksprung(ohne.db, "f1", "verwaltung", AN), "ohne Spalten der Konto-Schicht: nichts");

  assert.equal(anmeldeRuecksprung({ stille: 1, ruecksprung_pfad: "/" }, AN), null, "stille Anmeldung hat ihren eigenen Rücksprung");
  assert.equal(anmeldeRuecksprung({ stille: null, ruecksprung_pfad: "/anderes/" }, AN), null, "nur Pfade aus der Liste");
  assert.equal(anmeldeRuecksprung(undefined, AN), null);
});
