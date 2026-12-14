// Messungen (merici-daten sub-messung, klassen-messung, verknuepfbarkeit, kurs-anteil, zeilen-messung) auf einer künstlichen Gesamtdatei:
// erwartete Zahlen, die Datei bleibt byte-gleich (Hauptdatei und -wal), die Ausgabe enthält keine Zeichenkette der Testdaten.
// npx tsx --test packages/kern/server/tests/messung.test.ts

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { dateiStand } from "../merge/dateien.ts";
import { klassenMessung, kursAnteil, mitKopie, subMessung, verknuepfbarkeit, zeilenMessung } from "../merge/messung.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const TSX = path.join(ROOT, "node_modules/.bin/tsx");
const CLI = path.join(ROOT, "packages/kern/scripts/merici-daten.ts");

let ordner = "";
let gesamt = "";
let db: DatabaseSync;
const JETZT = new Date("2026-12-14T12:00:00Z");

/** Zeichenketten der Testdaten, die in keiner Ausgabe vorkommen dürfen */
const GEHEIM = ["U1", "U2", "U6", "U4", "S1", "S2", "S3", "S6", "S9", "X2", "m1", "m3", "p1", "i1", "K1", "Meier", "7b", "8a", "Kurs Q1", "Phy-11", "uuid:K1", "name:8a", "act:A"];

before(() => {
  ordner = fs.mkdtempSync(path.join(os.tmpdir(), "merici-messung-"));
  gesamt = path.join(ordner, "merici.sqlite");
  db = new DatabaseSync(gesamt);
  // WAL mit bleibendem -wal, damit auch dieser Teil der Datei auf Unverändertheit geprüft wird
  db.exec("PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0");
  const fach = (f: string) => {
    db.exec(`
      CREATE TABLE ${f}__users (id TEXT PRIMARY KEY, sub TEXT, iserv_uuid TEXT, role TEXT, name TEXT, last_login_at TEXT);
      CREATE TABLE ${f}__classes (id TEXT PRIMARY KEY, name TEXT, grade INTEGER, source TEXT, iserv_key TEXT);
      CREATE TABLE ${f}__memberships (class_id TEXT, user_id TEXT, role TEXT);
      CREATE TABLE ${f}__results (id INTEGER PRIMARY KEY, user_id TEXT, total INTEGER, created_at TEXT, items_json TEXT);`);
  };
  for (const f of ["mathe", "physik", "informatik"]) fach(f);
  db.exec("CREATE TABLE physik__course_attempts (id TEXT PRIMARY KEY, user_id TEXT)");
  db.exec("CREATE TABLE physik__game_results (id TEXT PRIMARY KEY, user_id TEXT)");
  const user = (f: string, id: string, sub: string | null, uuid: string | null, rolle: string, login: string | null, name = "Meier") =>
    db.prepare(`INSERT INTO ${f}__users VALUES (?, ?, ?, ?, ?, ?)`).run(id, sub, uuid, rolle, name, login);
  user("mathe", "m1", "S1", "U1", "student", "2026-11-01T08:00:00Z");
  user("mathe", "m2", "S2", "U2", "student", "2026-11-01T08:00:00Z");
  user("mathe", "m3", "S3", null, "student", "2026-11-05T08:00:00Z");
  user("mathe", "m4", null, null, "student", null);
  user("mathe", "m5", "S9", null, "teacher", "2026-11-05T08:00:00Z");
  user("mathe", "m6", "S6", "U6", "student", "2026-12-10T08:00:00Z");
  user("physik", "p1", "S1", "U1", "student", "2026-11-02T08:00:00Z");
  user("physik", "p2", "X2", "U2", "student", "2026-11-02T08:00:00Z");
  user("physik", "p3", "S6", "U6", "student", "2026-12-11T08:00:00Z");
  user("physik", "p4", "S4", "U4", "student", "2026-11-02T08:00:00Z");
  user("informatik", "i1", "S1", "U1", "student", "2026-11-03T08:00:00Z");
  const klasse = (f: string, id: string, name: string, grade: number, source: string, key: string | null) =>
    db.prepare(`INSERT INTO ${f}__classes VALUES (?, ?, ?, ?, ?)`).run(id, name, grade, source, key);
  klasse("mathe", "c1", "7b", 7, "iserv", "uuid:K1");
  klasse("mathe", "c2", "8a", 8, "iserv", "name:8a");
  klasse("mathe", "c3", "Kurs Q1", 12, "manual", null);
  klasse("physik", "c1", "7b", 7, "iserv", "uuid:K1");
  klasse("physik", "c2", "Phy-11", 11, "csv", "act:A");
  klasse("informatik", "c1", "7b", 7, "iserv", "uuid:K1");
  const mitglied = (f: string, c: string, u: string) => db.prepare(`INSERT INTO ${f}__memberships VALUES (?, ?, 'student')`).run(c, u);
  for (const u of ["m1", "m2", "m3", "m4"]) mitglied("mathe", "c1", u);
  mitglied("mathe", "c2", "m1"); // m1 in zwei Klassen
  for (const u of ["p1", "p2", "p4"]) mitglied("physik", "c1", u);
  mitglied("informatik", "c1", "i1");
  const ergebnis = (f: string, id: number, u: string, total: number, items: string) =>
    db.prepare(`INSERT INTO ${f}__results VALUES (?, ?, ?, ?, ?)`).run(id, u, total, "2026-11-10T10:00:00Z", items);
  ergebnis("mathe", 1, "m1", 5, "x".repeat(100));
  ergebnis("mathe", 2, "m2", 3, "y".repeat(50));
  for (let i = 1; i <= 3; i++) ergebnis("physik", i, "p1", 2, "z");
  db.prepare("INSERT INTO physik__course_attempts VALUES ('a1', 'p1')").run();
  db.prepare("INSERT INTO physik__game_results VALUES ('g1', 'p4')").run(); // p4 nutzt nur Spiele
  db.prepare("INSERT INTO physik__game_results VALUES ('g2', 'p1')").run();
  assert.ok(fs.existsSync(gesamt + "-wal") && fs.statSync(gesamt + "-wal").size > 0, "Testdaten sollen im -wal liegen");
});
after(() => {
  db.close();
  fs.rmSync(ordner, { recursive: true, force: true });
});

const laufend = (name: string) => fs.readdirSync(ordner).filter((n) => n.startsWith(name));

test("sub-messung: Paare, Risikozahl, aktive Personen mit uuid", () => {
  const m = mitKopie(gesamt, ordner, (k) => subMessung(k, { vor: "2026-12-08", jetzt: JETZT }));
  assert.deepEqual(m.risiko, [
    { fach: "mathe", rolle: "student", anzahl: 1 },
    { fach: "mathe", rolle: "teacher", anzahl: 1 },
  ]);
  assert.deepEqual(m.aktiv, [
    { fach: "mathe", aktive: 5, mitUuid: 3 },
    { fach: "physik", aktive: 4, mitUuid: 4 },
    { fach: "informatik", aktive: 1, mitUuid: 1 },
  ]);
  const paar = (a: string, b: string) => m.paare.find((p) => p.a === a && p.b === b)!;
  assert.deepEqual(paar("mathe", "physik"), { a: "mathe", b: "physik", gleicheUuid: 3, vergleichspersonen: 2, gleicheSub: 1, verschiedeneSub: 1 });
  assert.deepEqual(paar("mathe", "informatik"), { a: "mathe", b: "informatik", gleicheUuid: 1, vergleichspersonen: 1, gleicheSub: 1, verschiedeneSub: 0 });
  assert.deepEqual(paar("physik", "informatik"), { a: "physik", b: "informatik", gleicheUuid: 1, vergleichspersonen: 1, gleicheSub: 1, verschiedeneSub: 0 });
});

test("klassen-messung: Schlüsselarten, Schlüssel in mehreren Fächern, nackte Namen, Kurse", () => {
  const m = mitKopie(gesamt, ordner, (k) => klassenMessung(k));
  assert.deepEqual(m.schluessel.filter((s) => s.fach === "mathe"), [
    { fach: "mathe", art: "name", anzahl: 1 },
    { fach: "mathe", art: "ohne", anzahl: 1 },
    { fach: "mathe", art: "uuid", anzahl: 1 },
  ]);
  assert.equal(m.keysInMindestensZweiFaechern, 1);
  assert.equal(m.keysNurInEinemFach, 2);
  assert.deepEqual(m.nackteNamen, [{ fach: "mathe", anzahl: 2 }, { fach: "physik", anzahl: 1 }, { fach: "informatik", anzahl: 1 }]);
  assert.deepEqual(m.kurseAbJahrgang11, [{ fach: "mathe", anzahl: 1 }, { fach: "physik", anzahl: 1 }, { fach: "informatik", anzahl: 0 }]);
  assert.deepEqual(m.quellen.filter((s) => s.fach === "mathe"), [{ fach: "mathe", quelle: "iserv", anzahl: 2 }, { fach: "mathe", quelle: "manual", anzahl: 1 }]);
});

test("verknuepfbarkeit: Kinder nach Verknüpfung, Klassen nach Anteil", () => {
  const m = mitKopie(gesamt, ordner, (k) => verknuepfbarkeit(k));
  assert.equal(m.kinder, 10);
  assert.equal(m.inMindestensZweiFaechern, 7);
  assert.equal(m.mitUuidNurEinFach, 1);
  assert.equal(m.ohneUuidMitSub, 1);
  assert.equal(m.ohneUuidOhneSub, 1);
  const eimer = Object.fromEntries(m.klassenNachAnteil.map((e) => [e.eimer, e.klassen]));
  // mathe c1: 2 von 4 (50 Prozent), mathe c2: m1 allein (100), physik c1: 2 von 3, informatik c1: 1 von 1
  assert.deepEqual(eimer, { "0 Prozent": 0, "bis 25": 0, "bis 50": 1, "bis 75": 1, "unter 100": 0, "100 Prozent": 2 });
});

test("kurs-anteil und zeilen-messung", () => {
  const k = mitKopie(gesamt, ordner, (d) => kursAnteil(d));
  assert.deepEqual(k.faecher.find((f) => f.fach === "physik"), { fach: "physik", ergebnisse: 3, kursVersuche: 1, anteilKurs: 25 });
  assert.deepEqual(k.faecher.find((f) => f.fach === "mathe"), { fach: "mathe", ergebnisse: 2, kursVersuche: null, anteilKurs: null });
  const z = mitKopie(gesamt, ordner, (d, groesse) => zeilenMessung(d, groesse));
  const mathe = z.faecher.find((f) => f.fach === "mathe")!;
  assert.equal(mathe.zeilenResults, 2);
  assert.equal(mathe.aggregatGruppen, 2);
  assert.equal(mathe.kinderInMehrerenKlassen, 1);
  assert.equal(mathe.nurSpiele, null);
  assert.ok(mathe.anteilItemsJson >= 0 && mathe.anteilItemsJson < 100, String(mathe.anteilItemsJson));
  assert.equal(z.faecher.find((f) => f.fach === "physik")!.nurSpiele, 1);
});

test("Befehle: Datei byte-gleich, Ausgabe ohne Zeichenketten der Testdaten, Arbeitskopie weg", () => {
  const vorher = dateiStand(gesamt);
  for (const befehl of ["sub-messung", "klassen-messung", "verknuepfbarkeit", "kurs-anteil", "zeilen-messung"]) {
    const r = spawnSync(TSX, [CLI, befehl, "--ordner", ordner], { encoding: "utf8" });
    assert.equal(r.status, 0, `${befehl}: ${r.stderr}`);
    assert.ok(JSON.parse(r.stdout), `${befehl}: Ausgabe ist JSON`);
    for (const wort of GEHEIM) assert.ok(!r.stdout.includes(wort) && !r.stderr.includes(wort), `${befehl}: Ausgabe enthält „${wort}“`);
  }
  assert.deepEqual(dateiStand(gesamt), vorher, "Hauptdatei und -wal byte-gleich");
  assert.deepEqual(laufend(".messung-"), [], "Arbeitskopie aufgeräumt");
});

test("Messungen wirken auch ohne Fächer ohne Tabellen (leere Datei)", () => {
  const leer = fs.mkdtempSync(path.join(os.tmpdir(), "merici-messung-leer-"));
  const datei = path.join(leer, "merici.sqlite");
  new DatabaseSync(datei).close();
  mitKopie(datei, leer, (d, g) => {
    assert.deepEqual(subMessung(d).paare, []);
    assert.equal(klassenMessung(d).keysNurInEinemFach, 0);
    assert.equal(verknuepfbarkeit(d).kinder, 0);
    assert.deepEqual(kursAnteil(d).faecher, []);
    assert.deepEqual(zeilenMessung(d, g).faecher, []);
  });
  fs.rmSync(leer, { recursive: true, force: true });
});
