// Konto-Schema (server/konto/schema.ts, Plan einheitliche Anmeldung, 2.2): idempotent, genau ein Satz Tabellen für alle Fächer, nur mit
// eingeschalteter Schicht und mindestens zwei Fächern, nie im Register, Fach-Tabellen unberührt, Fehlerverhalten (fail-closed bei
// vorhandenem Schema, Schicht bleibt aus beim ersten Anlegen).
// npx tsx --test packages/kern/server/tests/konto-schema.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { TABELLEN_REGISTER } from "../fach-db/register.ts";
import { GERAET_FLOW_SPALTE, KONTO_SCHEMA_VERSION, KONTO_TABELLEN, STILLE_FLOW_SPALTEN, ensureKontoSchema, kontoSchemaBereit, stilleFlowSpaltenDa } from "../konto/schema.ts";
import { kontoSchichtAktiv, kontoSchichtAn, faecherListe } from "../konto/schalter.ts";
import { ALLE_FAECHER, KONTO_AN, fachMitKonto, fachVerbindung, neueGesamtdatei } from "./konto-hilfe.ts";

const kontoTabellen = (datei: string) => {
  const db = new DatabaseSync(datei, { readOnly: true });
  const namen = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'konto\\_\\_%' ESCAPE '\\' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
  db.close();
  return namen;
};

/** Fingerabdruck aller Fach-Tabellen eines Fachs (Struktur und Inhalt) */
function fachHash(datei: string, fach: string): string {
  const db = new DatabaseSync(datei, { readOnly: true });
  const h = crypto.createHash("sha256");
  const tabs = db.prepare("SELECT name, sql FROM sqlite_master WHERE name LIKE ? ESCAPE '\\' ORDER BY name").all(`${fach}\\_\\_%`) as { name: string; sql: string | null }[];
  for (const t of tabs) {
    h.update(t.name + "\0" + (t.sql ?? ""));
    if (t.sql && /^CREATE TABLE/i.test(t.sql)) for (const z of db.prepare(`SELECT * FROM "${t.name}" ORDER BY 1`).all()) h.update(JSON.stringify(z));
  }
  db.close();
  return h.digest("hex");
}

test("Schalter: Standard aus, nur klare Ja-Werte schalten ein, Fächerliste wird bereinigt", () => {
  assert.equal(kontoSchichtAn({}), false);
  assert.equal(kontoSchichtAn({ KONTO_SCHICHT: "aus" }), false);
  assert.equal(kontoSchichtAn({ KONTO_SCHICHT: "vielleicht" }), false, "ein Tippfehler gilt als aus");
  for (const v of ["an", "AN", " ja ", "true", "1", "ein"]) assert.equal(kontoSchichtAn({ KONTO_SCHICHT: v }), true, v);
  assert.deepEqual(faecherListe({ FAECHER: " Mathe, physik ,mathe,," }), ["mathe", "physik"]);
  assert.deepEqual(faecherListe({}), []);
  assert.equal(kontoSchichtAktiv("mathe", { KONTO_SCHICHT: "an" }), false, "ohne FAECHER nie");
  assert.equal(kontoSchichtAktiv("mathe", { KONTO_SCHICHT: "an", FAECHER: "mathe" }), false, "ein Fach allein schaltet nie ein");
  assert.equal(kontoSchichtAktiv("mathe", { KONTO_SCHICHT: "an", FAECHER: "physik,musik" }), false, "das eigene Fach gehört dazu");
  assert.equal(kontoSchichtAktiv("mathe", { FAECHER: ALLE_FAECHER }), false, "die Zahl der Fächer allein schaltet nie ein");
  assert.equal(kontoSchichtAktiv("mathe", KONTO_AN), true);
});

test("Schema idempotent, Version und Salz einmal, genau ein Satz Tabellen nach Anlegen aus zwei Fächern", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  const physik = fachVerbindung(datei, "physik");
  assert.equal(ensureKontoSchema(mathe, KONTO_AN), true);
  assert.equal(ensureKontoSchema(physik, KONTO_AN), true);
  assert.equal(ensureKontoSchema(mathe, KONTO_AN), true, "zweites Öffnen ohne Fehler");
  assert.deepEqual(kontoTabellen(datei), [...KONTO_TABELLEN].sort(), "genau die Konto-Tabellen, je einmal, ohne Fach-Präfix davor");
  const db = new DatabaseSync(datei, { readOnly: true });
  assert.equal((db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE '%\\_\\_konto\\_\\_%' ESCAPE '\\'").get() as { n: number }).n, 0, "keine mathe__konto__* oder physik__konto__*");
  const meta = Object.fromEntries((db.prepare("SELECT key, value FROM konto__meta").all() as { key: string; value: string }[]).map((r) => [r.key, r.value]));
  assert.equal(meta.schema_version, String(KONTO_SCHEMA_VERSION));
  assert.match(meta.sperr_salz, /^[0-9a-f]{64}$/);
  db.close();
  // das Salz ändert sich bei erneutem Öffnen nie (sonst ließen sich Sperrmarken nicht mehr abbilden)
  ensureKontoSchema(physik, KONTO_AN);
  const db2 = new DatabaseSync(datei, { readOnly: true });
  assert.equal((db2.prepare("SELECT value FROM konto__meta WHERE key = 'sperr_salz'").get() as { value: string }).value, meta.sperr_salz);
  db2.close();
  assert.equal(kontoSchemaBereit(mathe), true);
  mathe.close();
  physik.close();
});

test("konto__* steht nie im Register, der Umschreiber macht keine Fach-Tabelle daraus", () => {
  assert.ok(!TABELLEN_REGISTER.some((n) => n.startsWith("konto")), "kein konto__ im Register");
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  assert.equal(mathe.umschreiber.rewrite("SELECT * FROM users"), "SELECT * FROM mathe__users");
  assert.equal(mathe.umschreiber.rewrite("SELECT * FROM konto__person"), "SELECT * FROM konto__person", "unberührt");
  mathe.close();
});

test("ohne Schalter, mit nur einem Fach, ohne Gesamtdatei oder für ein fremdes Fach entsteht nichts", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  assert.equal(ensureKontoSchema(mathe, {}), false);
  assert.equal(ensureKontoSchema(mathe, { FAECHER: ALLE_FAECHER }), false, "Fächer allein reichen nicht");
  assert.equal(ensureKontoSchema(mathe, { KONTO_SCHICHT: "an" }), false, "Schalter ohne Fächerliste reicht nicht");
  assert.equal(ensureKontoSchema(mathe, { KONTO_SCHICHT: "an", FAECHER: "mathe" }), false, "ein Fach allein");
  assert.equal(ensureKontoSchema(mathe, { KONTO_SCHICHT: "aus", FAECHER: ALLE_FAECHER }), false);
  assert.equal(ensureKontoSchema(mathe, { KONTO_SCHICHT: "an", FAECHER: "physik,musik" }), false, "eigenes Fach nicht in der Liste");
  assert.deepEqual(kontoTabellen(datei), []);
  // Einzeldatei (keine FachDatabase): kein Konto, auch bei eingeschaltetem Schalter
  const einzel = new DatabaseSync(":memory:");
  assert.equal(ensureKontoSchema(einzel, KONTO_AN), false);
  assert.equal(einzel.prepare("SELECT count(*) AS n FROM sqlite_master").get()?.n, 0);
  assert.equal(kontoSchemaBereit(einzel), false);
  mathe.close();
});

test("Fach-Tabellen bleiben beim Anlegen unberührt (Fingerabdruck vorher und nachher gleich)", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  const physik = fachVerbindung(datei, "physik");
  mathe.prepare("INSERT INTO users (id, name) VALUES ('m1', 'Anna')").run();
  physik.prepare("INSERT INTO users (id, name) VALUES ('p1', 'Anna')").run();
  const vorher = { mathe: fachHash(datei, "mathe"), physik: fachHash(datei, "physik") };
  ensureKontoSchema(mathe, KONTO_AN);
  ensureKontoSchema(physik, KONTO_AN);
  assert.deepEqual({ mathe: fachHash(datei, "mathe"), physik: fachHash(datei, "physik") }, vorher);
  assert.ok(kontoTabellen(datei).length === KONTO_TABELLEN.length);
  mathe.close();
  physik.close();
});

test("Fehler beim ersten Anlegen: Schicht bleibt aus, Fehlerzeile, nichts halb angelegt", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  // eine fremde Tabelle gleichen Namens mit anderem Aufbau lässt das Anlegen eines Index scheitern
  mathe.roh().exec("CREATE TABLE konto__verknuepfung_vorschlag (id TEXT)");
  const zeilen: string[] = [];
  assert.equal(ensureKontoSchema(mathe, KONTO_AN, (z) => zeilen.push(z)), false);
  assert.equal(zeilen.length, 1);
  assert.match(zeilen[0], /Konto-Schicht bleibt aus/);
  assert.deepEqual(kontoTabellen(datei), ["konto__verknuepfung_vorschlag"], "alles andere zurückgerollt, auch konto__meta");
  assert.equal(kontoSchemaBereit(mathe), false);
  mathe.close();
});

test("Fehler bei vorhandenem Konto-Schema ist fatal (fail-closed: lieber ganz aus als ohne Sperren)", () => {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  mathe.roh().exec("DROP INDEX konto__vorschlag_hash; DROP TABLE konto__verknuepfung_vorschlag; CREATE TABLE konto__verknuepfung_vorschlag (id TEXT)");
  assert.throws(() => ensureKontoSchema(mathe, KONTO_AN, () => assert.fail("kein stilles Weiterlaufen")), /no such column/);
  mathe.close();
});

test("ein neueres Konto-Schema als dieser Code kennt wird nicht stillschweigend benutzt", () => {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  mathe.roh().exec(`UPDATE konto__meta SET value = '${KONTO_SCHEMA_VERSION + 1}' WHERE key = 'schema_version'`);
  assert.throws(() => ensureKontoSchema(mathe, KONTO_AN), /Version/);
  mathe.close();
});

test("Fremdschlüssel: Person löschen nimmt Zuordnung, Identität, Sitzung und Marke mit, das Audit behält die Zeile ohne Person", () => {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  const roh = mathe.roh();
  roh.exec("PRAGMA foreign_keys = ON");
  roh.exec(`INSERT INTO konto__person (id, created_at) VALUES ('p', 'x');
    INSERT INTO konto__zuordnung (fach, user_id, person_id, rolle, stand, created_at) VALUES ('mathe', 'u', 'p', 'student', 'x', 'x');
    INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES ('p', 'mathe', 'u', 'iserv', 's', 'uu', 'x');
    INSERT INTO konto__sitzung (id_hash, person_id, created_at, expires_at, renewed_at) VALUES ('h', 'p', 'x', 'x', 'x');
    INSERT INTO konto__abmeldung (person_id, zeit) VALUES ('p', 'x');
    INSERT INTO konto__audit (zeit, art, person_id) VALUES ('x', 'getrennt', 'p')`);
  roh.exec("DELETE FROM konto__person WHERE id = 'p'");
  const n = (t: string) => (roh.prepare(`SELECT count(*) AS n FROM ${t}`).get() as { n: number }).n;
  assert.deepEqual([n("konto__zuordnung"), n("konto__identitaet"), n("konto__sitzung"), n("konto__abmeldung"), n("konto__audit")], [0, 0, 0, 0, 1]);
  assert.equal((roh.prepare("SELECT person_id FROM konto__audit").get() as { person_id: string | null }).person_id, null);
  // UNIQUE (person_id, fach): höchstens eine Zuordnung je Fach und Person
  roh.exec("INSERT INTO konto__person (id, created_at) VALUES ('q', 'x'); INSERT INTO konto__zuordnung (fach, user_id, person_id, rolle, stand, created_at) VALUES ('mathe', 'a', 'q', 'student', 'x', 'x')");
  assert.throws(() => roh.exec("INSERT INTO konto__zuordnung (fach, user_id, person_id, rolle, stand, created_at) VALUES ('mathe', 'b', 'q', 'student', 'x', 'x')"), /UNIQUE/);
  mathe.close();
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Spalten der stillen Anmeldung in oidc_flows (Plan 2.4): nur mit eingeschalteter Schicht, idempotent, ohne Tabelle kein Fehler.

const OIDC_FLOWS = "CREATE TABLE IF NOT EXISTS oidc_flows (id TEXT PRIMARY KEY, state TEXT NOT NULL, nonce TEXT NOT NULL, code_verifier TEXT, created_at TEXT NOT NULL)";
/** Spaltennamen der Fach-Tabelle oidc_flows, so wie die Datei sie ablegt (mathe__oidc_flows) */
const flowSpalten = (datei: string, fach: string) => {
  const db = new DatabaseSync(datei, { readOnly: true });
  const namen = (db.prepare(`PRAGMA table_info(${fach}__oidc_flows)`).all() as { name: string }[]).map((s) => s.name);
  db.close();
  return namen;
};
const BASIS_SPALTEN = ["id", "state", "nonce", "code_verifier", "created_at"];

test("oidc_flows: ohne eingeschaltete Schicht entstehen die vier Spalten nicht (verhaltensgleich)", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  mathe.exec(OIDC_FLOWS);
  for (const env of [{}, { FAECHER: ALLE_FAECHER }, { KONTO_SCHICHT: "aus", FAECHER: ALLE_FAECHER }, { KONTO_SCHICHT: "an", FAECHER: "mathe" }]) {
    assert.equal(ensureKontoSchema(mathe, env), false);
  }
  assert.deepEqual(flowSpalten(datei, "mathe"), BASIS_SPALTEN);
  assert.equal(stilleFlowSpaltenDa(mathe), false);
  mathe.close();
});

test("oidc_flows: mit eingeschalteter Schicht entstehen die Spalten der stillen Anmeldung und die des Geräts mit den richtigen Typen, die alten bleiben", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  mathe.exec(OIDC_FLOWS);
  mathe.prepare("INSERT INTO oidc_flows (id, state, nonce, created_at) VALUES ('f1', 's', 'n', 'x')").run();
  assert.equal(ensureKontoSchema(mathe, KONTO_AN), true);
  assert.deepEqual(flowSpalten(datei, "mathe"), [...BASIS_SPALTEN, ...STILLE_FLOW_SPALTEN, GERAET_FLOW_SPALTE]);
  const db = new DatabaseSync(datei, { readOnly: true });
  const typen = Object.fromEntries((db.prepare("PRAGMA table_info(mathe__oidc_flows)").all() as { name: string; type: string }[]).map((s) => [s.name, s.type]));
  assert.deepEqual([typen.stille, typen.ruecksprung_fach, typen.ruecksprung_pfad, typen.erwartete_person], ["INTEGER", "TEXT", "TEXT", "TEXT"]);
  const zeile = db.prepare("SELECT id, stille, erwartete_person FROM mathe__oidc_flows").get() as { id: string; stille: number | null; erwartete_person: string | null };
  assert.deepEqual([zeile.id, zeile.stille, zeile.erwartete_person], ["f1", null, null], "bestehende Zeilen bleiben, neue Spalten leer");
  db.close();
  assert.equal(stilleFlowSpaltenDa(mathe), true);
  mathe.close();
});

test("oidc_flows: ein zweiter Aufruf ändert nichts, jedes Fach bekommt nur seine eigene Tabelle erweitert", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  const physik = fachVerbindung(datei, "physik");
  mathe.exec(OIDC_FLOWS);
  physik.exec(OIDC_FLOWS);
  assert.equal(ensureKontoSchema(mathe, KONTO_AN), true);
  const nachErstem = flowSpalten(datei, "mathe");
  assert.equal(ensureKontoSchema(mathe, KONTO_AN), true);
  assert.deepEqual(flowSpalten(datei, "mathe"), nachErstem, "zweiter Aufruf, gleiche Spalten");
  assert.equal(nachErstem.length, BASIS_SPALTEN.length + STILLE_FLOW_SPALTEN.length + 1, "keine doppelten Spalten");
  assert.deepEqual(flowSpalten(datei, "physik"), BASIS_SPALTEN, "Physik noch unberührt, solange sein Worker nicht öffnete");
  assert.equal(stilleFlowSpaltenDa(physik), false);
  assert.equal(ensureKontoSchema(physik, KONTO_AN), true);
  assert.deepEqual(flowSpalten(datei, "physik"), [...BASIS_SPALTEN, ...STILLE_FLOW_SPALTEN, GERAET_FLOW_SPALTE]);
  mathe.close();
  physik.close();
});

test("oidc_flows: teilweise vorhandene Spalten (anderer Worker war schneller) werden ergänzt, nicht verdoppelt", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  mathe.exec(OIDC_FLOWS);
  mathe.exec("ALTER TABLE oidc_flows ADD COLUMN ruecksprung_fach TEXT");
  assert.equal(stilleFlowSpaltenDa(mathe), false, "eine von vier reicht nicht");
  assert.equal(ensureKontoSchema(mathe, KONTO_AN), true);
  assert.equal(stilleFlowSpaltenDa(mathe), true);
  assert.equal(flowSpalten(datei, "mathe").filter((n) => n === "ruecksprung_fach").length, 1);
  mathe.close();
});

test("oidc_flows: ohne die Tabelle bricht nichts ab und es wird keine angelegt", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  assert.equal(ensureKontoSchema(mathe, KONTO_AN, () => assert.fail("keine Fehlerzeile erwartet")), true);
  assert.equal(kontoSchemaBereit(mathe), true);
  const db = new DatabaseSync(datei, { readOnly: true });
  assert.equal((db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE '%oidc_flows'").get() as { n: number }).n, 0);
  db.close();
  assert.equal(stilleFlowSpaltenDa(mathe), false, "ohne Tabelle sind die Spalten nicht da");
  mathe.close();
});

test("oidc_flows: scheitern die Spalten, läuft die Schicht weiter, mit eigener Protokollzeile (auch bei vorhandenem Konto-Schema)", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  mathe.exec(OIDC_FLOWS);
  // eine Sicht statt Tabelle: ALTER TABLE scheitert
  mathe.exec("DROP TABLE oidc_flows; CREATE VIEW oidc_flows AS SELECT 'a' AS id, 'b' AS state, 'c' AS nonce, 'd' AS code_verifier, 'e' AS created_at");
  for (const [vorher, name] of [[false, "erstes Anlegen"], [true, "Konto-Schema vorhanden"]] as const) {
    const zeilen: string[] = [];
    assert.equal(ensureKontoSchema(mathe, KONTO_AN, (z) => zeilen.push(z)), true, name);
    assert.equal(kontoSchemaBereit(mathe), true, name);
    assert.equal(zeilen.length, 1, name);
    assert.match(zeilen[0], /stille Anmeldung bleibt aus/, name);
    assert.doesNotMatch(zeilen[0], /Konto-Schicht bleibt aus/, "nicht das alte, falsche Urteil über die ganze Schicht");
    void vorher;
  }
  mathe.close();
});
