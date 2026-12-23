// Messen und Verknüpfen (Paket 5a): konten-inventar, konten-verknuepfen (Trockenlauf auf Kopie, Echtlauf nur im Stillstand mit Sicherung,
// Checkpoint, einer Transaktion und Fach-Hash vorher/nachher) und konten-pruefen, dazu der Aufruf über merici-daten.
// Alles auf einer künstlichen Gesamtdatei mit den Tabellen der Fächer (users mit allen Kennungen). Geprüft wird auch, was NICHT passieren
// darf: Der Trockenlauf lässt die Datei byte-gleich, der Echtlauf läuft nicht, solange irgendeine Verbindung offen ist, Fach-Tabellen
// bleiben hash-gleich, ein Abbruch mitten im Lauf nimmt alles zurück, und keine Ausgabe enthält Zeichenketten der Testdaten.
// npx tsx --test packages/kern/server/tests/konten-verknuepfen.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { markiereGesamtdatei } from "../fach-db/fach-database.ts";
import { KontoFehler } from "../konto/operationen.ts";
import { kontoAudit } from "../konto/audit.ts";
import { schuljahrStand } from "../konto/schuljahr.ts";
import { kontoSchemaInTransaktion } from "../konto/schema.ts";
import { sperrmarkeSetzen } from "../konto/vorschlaege.ts";
import { dateiStand } from "../merge/dateien.ts";
import { gegenpruefung } from "../merge/konten-gegenpruefung.ts";
import { fehlendeFaecher, kontenInventar } from "../merge/konten-inventar.ts";
import { liesFachPersonen, normalisierterNachname, plane } from "../merge/konten-personen.ts";
import { EXPORT_ENDUNG, EXPORT_PRAEFIX, pruefeKonten } from "../merge/konten-pruefen.ts";
import { fachHash, kontenVerknuepfen, oeffneImStillstand } from "../merge/konten-verknuepfen.ts";
import { mitOnlineKopie } from "../merge/sichern.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const TSX = path.join(ROOT, "node_modules/.bin/tsx");
const CLI = path.join(ROOT, "packages/kern/scripts/merici-daten.ts");

const FAECHER4 = ["mathe", "physik", "informatik", "musik"];
const T0 = "2026-12-01T08:00:00.000Z";
const JETZT = "2026-12-14T10:00:00.000Z";

/** Zeichenketten der Testdaten, die in keiner Ausgabe vorkommen dürfen */
const GEHEIM = ["U1", "U2", "U3", "U8", "U9", "U10", "U11", "U12", "SX", "S4", "sm1", "sp1", "Anna", "Müller", "Mueller", "Meier", "anna.mueller", "Carla", "Schmidt", "Fischer", "demo-teacher", "lokal1", "m1", "p1", "i1", "s1"];
/** Ausgabe ohne den Pfad des Temp-Ordners: Sein zufälliger Name kann selbst „U8“ oder „s1“ enthalten */
const ohnePfad = (text: string, ordner: string) => text.replaceAll(ordner, "");

interface Nutzer { fach: string; id: string; sub?: string | null; uuid?: string | null; account?: string | null; name?: string; rolle?: "teacher" | "student"; origin?: string; login?: string | null }

function schema(db: DatabaseSync, f: string, uuidUnique = true) {
  db.exec(`
    CREATE TABLE ${f}__users (id TEXT PRIMARY KEY, sub TEXT UNIQUE, iserv_uuid TEXT${uuidUnique ? " UNIQUE" : ""}, account TEXT, email_hash TEXT, name TEXT NOT NULL, role TEXT NOT NULL,
      origin TEXT NOT NULL, has_logged_in INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, last_login_at TEXT);
    CREATE TABLE ${f}__sessions (id_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES ${f}__users(id) ON DELETE CASCADE, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, renewed_at TEXT NOT NULL);
    CREATE TABLE ${f}__results (id INTEGER PRIMARY KEY, user_id TEXT, total INTEGER, items_json TEXT, created_at TEXT);
    CREATE TABLE ${f}__user_identities (provider_id TEXT NOT NULL, sub TEXT NOT NULL, user_id TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, last_login_at TEXT, PRIMARY KEY (provider_id, sub));
    CREATE TABLE ${f}__sso_providers (id TEXT PRIMARY KEY, kind TEXT, label TEXT, issuer TEXT, client_id TEXT, legacy INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE ${f}__auth_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, action TEXT NOT NULL, provider_id TEXT);
    CREATE TABLE ${f}__login_codes (id TEXT PRIMARY KEY, student_id TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE ${f}__classes (id TEXT PRIMARY KEY, name TEXT, grade INTEGER, iserv_key TEXT);
    CREATE TABLE ${f}__memberships (class_id TEXT, user_id TEXT, role TEXT, source TEXT);`);
}

function nutzer(db: DatabaseSync, n: Nutzer) {
  db.prepare(`INSERT INTO ${n.fach}__users (id, sub, iserv_uuid, account, name, role, origin, has_logged_in, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(n.id, n.sub ?? null, n.uuid ?? null, n.account ?? null, n.name ?? "Test Person", n.rolle ?? "student", n.origin ?? "iserv", n.sub ? 1 : 0, T0, n.login ?? (n.sub ? "2026-11-20T08:00:00.000Z" : null));
  db.prepare(`INSERT INTO ${n.fach}__results (user_id, total, items_json, created_at) VALUES (?, ?, ?, ?)`).run(n.id, 3, `{"a":"${n.id}"}`, T0);
}

/** Die Gesamtdatei wie im Beispiel des Kopfes von konten-personen.ts (Erwartungen siehe unten) */
function fixture(extra: (db: DatabaseSync) => void = () => {}, opt: { uuidUnique?: boolean } = {}): { ordner: string; datei: string } {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), "merici-verknuepfen-"));
  const datei = path.join(ordner, "merici.sqlite");
  const db = new DatabaseSync(datei);
  db.exec("PRAGMA journal_mode = WAL");
  markiereGesamtdatei(db);
  for (const f of FAECHER4) schema(db, f, opt.uuidUnique ?? true);
  const n = (x: Nutzer) => nutzer(db, x);
  // Anna: vier Fächer, je Fach verschiedene sub, gleiche iserv_uuid
  n({ fach: "mathe", id: "m1", sub: "sm1", uuid: "U1", account: "anna.mueller", name: "Anna Müller" });
  n({ fach: "physik", id: "p1", sub: "sp1", uuid: "U1", account: "anna.mueller", name: "Anna Mueller" });
  n({ fach: "informatik", id: "i1", sub: "si1", uuid: "U1", account: "anna.mueller", name: "Anna Müller" });
  n({ fach: "musik", id: "s1", sub: "ss1", uuid: "U1", account: "anna.mueller", name: "Anna Müller" });
  // Ben: zwei Fächer
  n({ fach: "mathe", id: "m2", sub: "sm2", uuid: "U2", account: "ben.meier", name: "Ben Meier" });
  n({ fach: "physik", id: "p2", sub: "sp2", uuid: "U2", account: "ben.meier", name: "Ben Meier" });
  // Carla: nur Mathe (Einzel-Fach-Person); eine CSV-Person gleichen Namens ohne Kennung (Namensdublette, Code-Kind)
  n({ fach: "mathe", id: "m3", sub: "sm3", uuid: "U3", account: "carla.schmidt", name: "Carla Schmidt" });
  n({ fach: "mathe", id: "m5", origin: "csv", name: "Carla Schmidt", account: "carla.schmidt2" });
  // gleiche sub in zwei Fächern, keine iserv_uuid: Kandidat für Rang 2, wird nicht verknüpft
  n({ fach: "mathe", id: "m4", sub: "S4", account: "dora.vogel", name: "Dora Vogel" });
  n({ fach: "physik", id: "p4", sub: "S4", account: "dora.vogel", name: "Dora Vogel" });
  // Demo, lokal, Verwaltungs-Anbieter (sub mit Präfix, Zeile in user_identities)
  n({ fach: "mathe", id: "demo-teacher", sub: "demo-sub", origin: "demo", rolle: "teacher", name: "Demo Lehrkraft" });
  n({ fach: "mathe", id: "lokal1", origin: "local", name: "Lokal Eins", rolle: "teacher" });
  n({ fach: "physik", id: "lokal2", origin: "local", name: "Lokal Zwei", rolle: "teacher" });
  n({ fach: "mathe", id: "m6", sub: "sso:abc:123", uuid: "U6", name: "Verwaltung Eins" });
  n({ fach: "physik", id: "p6", sub: "sso:abc:555", uuid: "U6", name: "Verwaltung Eins" });
  n({ fach: "mathe", id: "m7", sub: "sleg7", uuid: "U7", name: "Legacy Sieben" });
  n({ fach: "physik", id: "p7", sub: "sp7", uuid: "U7", name: "Legacy Sieben", account: "legacy.sieben" });
  db.prepare("INSERT INTO mathe__user_identities (provider_id, sub, user_id, created_at) VALUES ('prov1', 'x', 'm7', ?)").run(T0);
  db.prepare("INSERT INTO mathe__sso_providers (id, kind, label, issuer, client_id, legacy, created_at, updated_at) VALUES ('prov1', 'iserv', 'x', 'i', 'c', 1, ?, ?)").run(T0, "2026-12-02T00:00:00.000Z");
  db.prepare("INSERT INTO mathe__auth_audit (at, action, provider_id) VALUES (?, 'provider.create', 'prov1')").run(T0);
  db.prepare("INSERT INTO mathe__login_codes (id, student_id, created_at) VALUES ('lc1', 'm3', ?), ('lc2', 'm5', ?)").run(T0, T0);
  // Lehrkraft in zwei Fächern
  n({ fach: "mathe", id: "t1", sub: "st1", uuid: "U8", rolle: "teacher", account: "lena.fischer", name: "Lena Fischer" });
  n({ fach: "physik", id: "pt1", sub: "spt1", uuid: "U8", rolle: "teacher", account: "lena.fischer", name: "Lena Fischer" });
  // Rollenunterschied: Zweifelsfall
  n({ fach: "mathe", id: "t2", sub: "st2", uuid: "U9", rolle: "teacher", name: "Rolf Rolle" });
  n({ fach: "physik", id: "p9", sub: "sp9", uuid: "U9", rolle: "student", name: "Rolf Rolle" });
  // gleiche sub, verschiedene iserv_uuid: Widerspruch, Zweifelsfall
  n({ fach: "mathe", id: "m10", sub: "SX", uuid: "U10", name: "Wida Spruch" });
  n({ fach: "physik", id: "p10", sub: "SX", uuid: "U11", name: "Wida Spruch" });
  extra(db);
  db.close();
  return { ordner, datei };
}

/** Hash über Struktur und Inhalt der Tabellen mit Präfix (ohne die Konto-Tabellen), unabhängig vom Werkzeug berechnet */
function hashFach(datei: string): string {
  const db = new DatabaseSync(datei, { readOnly: true });
  const h = crypto.createHash("sha256");
  const tabs = (db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string; sql: string }[]).filter((t) => FAECHER4.some((f) => t.name.startsWith(`${f}__`)));
  for (const t of tabs) {
    h.update(t.name + "\0" + t.sql);
    for (const z of (db.prepare(`SELECT rowid AS rid, * FROM "${t.name}"`).all() as object[]).map((r) => JSON.stringify(r)).sort()) h.update(z);
  }
  db.close();
  return h.digest("hex");
}

const lesen = <T>(datei: string, sql: string, ...p: (string | number)[]): T[] => {
  const db = new DatabaseSync(datei, { readOnly: true });
  try { return db.prepare(sql).all(...p) as T[]; } finally { db.close(); }
};
const zahl = (datei: string, sql: string, ...p: (string | number)[]) => Number((lesen<{ n: number }>(datei, sql, ...p)[0]).n);
const kontoTabellen = (datei: string) => zahl(datei, "SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name LIKE 'konto\\_\\_%' ESCAPE '\\'");
const hatKonto = (datei: string) => kontoTabellen(datei) > 0;
const fehlerCode = async (fn: () => Promise<unknown>): Promise<string> => {
  try { await fn(); } catch (e) { if (e instanceof KontoFehler) return e.code; throw e; }
  return "KEIN FEHLER";
};
const alleDateien = (ordner: string) => fs.readdirSync(ordner).sort();
/** Stand der Dateibytes; ein leeres -wal (entsteht beim bloßen Öffnen einer WAL-Datei, auch lesend) zählt wie keins */
const stand = (datei: string) => { const s = dateiStand(datei); return s.walGroesse === 0 ? { ...s, wal: null } : s; };

// ---------------------------------------------------------------------------------------------------------------------------------
// Personen, Gruppen, Inventar

test("Gruppen: nur Rang 1, Einzel-Fach-Personen bekommen eine Person, Demo, lokal, Verwaltung und ohne Kennung nicht, Zweifel bleiben getrennt", async () => {
  const { ordner, datei } = fixture();
  const plan = await mitOnlineKopie(datei, ordner, (db) => plane(liesFachPersonen(db)));
  assert.deepEqual(plan.ausgenommen, { demo: 1, lokal: 2, verwaltung: 3, ohneKennung: 1 }, "m6 und p6 (sso:), m7 (Zeile in user_identities); p7 bleibt");
  const gruppen = plan.gruppen.map((g) => g.mitglieder.map((m) => m.id).join("+") + (g.zweifel.length ? `[${g.zweifel}]` : ""));
  assert.deepEqual(gruppen.sort(), ["m1+p1+i1+s1", "m10[kennung-konflikt]", "m2+p2", "m3", "m4", "p10[kennung-konflikt]", "p4", "p7", "t1+pt1", "t2+p9[rolle]"].sort());
  assert.deepEqual(plan.paare.map((p) => `${p.a.id}-${p.b.id}:${p.grund}`).sort(), ["m10-p10:kennung-konflikt", "t2-p9:rolle"]);
  assert.equal(plan.rang2Paare, 1, "m4 und p4: gleiche sub ohne iserv_uuid, nur ein Kandidat");
  const k = plan.gruppen.find((g) => g.mitglieder[0].id === "m1")!;
  assert.deepEqual(k.mitglieder.map((m) => m.fach), ["mathe", "physik", "informatik", "musik"], "Reihenfolge der Fächer");
});

test("normalisierterNachname: Umlaute, Akzente, ß, letztes Wort", () => {
  assert.equal(normalisierterNachname("Anna Müller"), "muller");
  assert.equal(normalisierterNachname("Anna Mueller"), "muller");
  assert.equal(normalisierterNachname("Jean-Luc Frère"), "frere");
  assert.equal(normalisierterNachname("Maria Groß"), "gross");
  assert.equal(normalisierterNachname("  "), "");
  assert.notEqual(normalisierterNachname("Tom Braun"), normalisierterNachname("Tom Schwarz"));
});

test("konten-inventar: erwartete Zahlen, schreibt nichts, Ausgabe ohne Testdaten", async () => {
  const { ordner, datei } = fixture();
  const vorher = stand(datei);
  const inv = await mitOnlineKopie(datei, ordner, (db) => kontenInventar(db, { jetzt: new Date("2026-12-14T00:00:00Z") }));
  const m = inv.faecher.find((f) => f.fach === "mathe")!;
  assert.equal(m.personen, 12);
  assert.equal(m.mitUuid, 8);
  assert.deepEqual(m.nachArt, { umgebung: 7, verwaltung: 2, demo: 1, lokal: 1, ohneKennung: 1 });
  assert.deepEqual(m.risiko, { lehrkraefte: 1, kinder: 1 }, "m4 und die Demo-Lehrkraft: sub, aber keine iserv_uuid (roh gezählt, ohne Ausschluss)");
  assert.deepEqual(m.namensdubletten, { namen: 1, personen: 2 });
  assert.deepEqual(m.codeKinder, { gesamt: 2, mitUuid: 1, nachOrigin: { iserv: 1, csv: 1 } });
  assert.equal(m.mitIdentitaetenZeile, 1);
  assert.deepEqual(m.anbieter, { gesamt: 1, legacy: 1, legacyGeaendert: 1, personenLegacy: 1, auditAngelegt: 1, auditGeloescht: 0 });
  const mp = inv.paare.find((p) => p.a === "mathe" && p.b === "physik")!;
  assert.deepEqual(mp, { a: "mathe", b: "physik", gleicheUuid: 4, gleicheSub: 0, verschiedeneSub: 4, gleicheSubOhneUuid: 1 }, "U1, U2, U8, U9; die sub ist je Fach verschieden; S4 ist ein Kandidat für Rang 2");
  assert.equal(inv.quer.kandidaten, 16);
  assert.equal(inv.quer.verknuepfbar, 8);
  assert.deepEqual(inv.quer.gruppenNachFaecherzahl, { "2": 2, "4": 1 });
  assert.deepEqual(inv.quer.zweifelNachGrund, { rolle: 1, "kennung-konflikt": 1 });
  assert.equal(inv.quer.zweifelsfaelle, 2);
  assert.equal(inv.quer.personenSoll, 11);
  assert.equal(inv.quer.komponentenAbgebrochen, 1);
  assert.equal(inv.quer.gruppenMitRollenunterschied, 1);
  assert.equal(inv.quer.gruppenMitVerschiedenerSub, 4, "Anna, Ben, Lena und Rolf haben je Fach eine andere sub");
  assert.equal(inv.quer.rang2Paare, 1);
  assert.deepEqual(stand(datei), vorher, "Hauptdatei und -wal bleiben byte-gleich");
  const text = ohnePfad(JSON.stringify(inv), ordner);
  for (const g of GEHEIM) assert.ok(!text.includes(g), `Ausgabe enthält „${g}“`);
});

test("fehlendeFaecher: Fächer im Aufbau erst, wenn FAECHER sie nennt", () => {
  const db = new DatabaseSync(":memory:");
  schema(db, "mathe");
  assert.deepEqual(fehlendeFaecher(db, {}), ["physik", "informatik", "musik"]);
  assert.deepEqual(fehlendeFaecher(db, { FAECHER: "mathe, Latein" }), ["physik", "informatik", "musik", "latein"]);
  db.close();
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Trockenlauf

test("Trockenlauf: dieselbe Rechnung wie der Echtlauf auf einer Kopie, die Datei bleibt byte-gleich und bekommt kein Konto", async () => {
  const { ordner, datei } = fixture();
  const vorher = stand(datei);
  const fach = hashFach(datei);
  const b = await kontenVerknuepfen(ordner, { jetzt: JETZT });
  assert.equal(b.trocken, true);
  assert.equal(b.sicherung, null);
  assert.deepEqual(stand(datei), vorher, "Hauptdatei und -wal bleiben byte-gleich");
  assert.equal(hashFach(datei), fach);
  assert.ok(!hatKonto(datei), "kein konto__* in der Datei");
  assert.ok(!alleDateien(ordner).some((n) => n.startsWith(".konten-")), "die Arbeitskopie ist gelöscht");
  assert.equal(b.zahlen.kandidaten, 16);
  assert.equal(b.zahlen.verknuepfbareFachPersonen, 8);
  assert.deepEqual(b.zahlen.verknuepfbarJeFach, { mathe: 3, physik: 3, informatik: 1, musik: 1 });
  assert.equal(b.zahlen.personenSoll, 11);
  assert.equal(b.zahlen.komponentenAbgebrochen, 1);
  assert.equal(b.zahlen.abweichungen.personen, 0);
  assert.equal(b.freigabeNoetig, false);
  assert.deepEqual({ ...b.geschrieben }, { personen: 11, zuordnungen: 16, identitaeten: 16, identitaetenUebersprungen: 0, vorschlaege: 2, schonZugeordnet: 0, durchSperrliste: 0, beimAnhaengenAbgelehnt: 0 });
  assert.equal(b.fachTabellen.vorherGleichNachher, true);
  assert.equal(b.kontoVorherLeer, true);
  assert.equal(b.schemaNeuAngelegt, true);
  assert.deepEqual({ v: b.gegenpruefung.verknuepft, g: b.gegenpruefung.getrennt, t: b.gegenpruefung.teilweise, o: b.gegenpruefung.ohneZuordnung, s: b.gegenpruefung.sollGruppen, z: b.gegenpruefung.zweifelGruppen }, { v: 3, g: 0, t: 0, o: 0, s: 3, z: 1 });
  const text = ohnePfad(JSON.stringify(b), ordner);
  for (const g of GEHEIM) assert.ok(!text.includes(g), `Bericht enthält „${g}“`);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Echtlauf

test("Echtlauf: läuft nicht, solange irgendeine Verbindung offen ist, und ändert dann nichts (keine Sicherung, kein Schema)", async () => {
  const { ordner, datei } = fixture();
  const fach = hashFach(datei);
  const offen = new DatabaseSync(datei);
  offen.exec("PRAGMA busy_timeout = 100");
  offen.prepare("SELECT count(*) AS n FROM sqlite_master").get();
  try {
    assert.equal(await fehlerCode(() => kontenVerknuepfen(ordner, { ausfuehren: true, wartenMs: 150 })), "laeuft");
    assert.equal(await fehlerCode(() => Promise.resolve().then(() => oeffneImStillstand(datei, 100))), "laeuft");
  } finally {
    offen.close();
  }
  assert.ok(!hatKonto(datei));
  assert.ok(!fs.existsSync(path.join(ordner, "backups")), "vor der Sperre keine Sicherung");
  assert.equal(hashFach(datei), fach);
  // sobald nichts mehr offen ist, geht es, und die Sperre hält andere Verbindungen fern, bis sie geschlossen wird
  const gesperrt = oeffneImStillstand(datei, 100);
  try {
    const anderer = new DatabaseSync(datei, { readOnly: true });
    anderer.exec("PRAGMA busy_timeout = 100");
    assert.throws(() => anderer.prepare("SELECT count(*) AS n FROM sqlite_master").get(), /locked/, "während des Laufs kann kein Fach-Worker die Datei öffnen");
    anderer.close();
  } finally {
    gesperrt.close();
  }
});

test("Echtlauf im Stillstand: Personen, Zuordnungen, Identitäten, Nachweise, Sicherung; Fach-Tabellen hash-gleich", async () => {
  const { ordner, datei } = fixture();
  const fach = hashFach(datei);
  const b = await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: JETZT });
  assert.equal(b.trocken, false);
  assert.equal(hashFach(datei), fach, "Fach-Tabellen vor und nach hash-gleich (von außen berechnet)");
  assert.equal(b.fachTabellen.vorherGleichNachher, true);

  // Sicherung: vorhanden, geprüft, ohne Konto, mit denselben Fach-Tabellen
  assert.ok(b.sicherung && fs.existsSync(b.sicherung) && b.sicherung.startsWith(path.join(ordner, "backups")));
  assert.ok(!hatKonto(b.sicherung!), "die Sicherung stammt von vor dem Schreiben");
  assert.equal(hashFach(b.sicherung!), fach);
  assert.equal(lesen<{ integrity_check: string }>(b.sicherung!, "PRAGMA integrity_check")[0].integrity_check, "ok");

  // Checkpoint am Ende: kein -wal mit Inhalt
  assert.equal(stand(datei).walGroesse, 0);

  // Personen und Zuordnungen
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__person WHERE merged_into IS NULL"), 11);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__zuordnung"), 16);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__identitaet"), 16);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status = 'offen'"), 2);
  const person = (f: string, id: string) => lesen<{ person_id: string }>(datei, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", f, id)[0]?.person_id;
  const gleich = (a: [string, string], ...rest: [string, string][]) => rest.every((r) => person(...r) === person(...a));
  assert.ok(gleich(["mathe", "m1"], ["physik", "p1"], ["informatik", "i1"], ["musik", "s1"]), "Anna: eine Person über vier Fächer, trotz verschiedener sub");
  assert.ok(gleich(["mathe", "m2"], ["physik", "p2"]));
  assert.ok(gleich(["mathe", "t1"], ["physik", "pt1"]));
  assert.notEqual(person("mathe", "t2"), person("physik", "p9"), "Rollenunterschied: nicht verknüpft");
  assert.notEqual(person("mathe", "m10"), person("physik", "p10"), "gleiche sub bei verschiedener iserv_uuid: nicht verknüpft");
  assert.notEqual(person("mathe", "m4"), person("physik", "p4"), "gleiche sub ohne iserv_uuid: Rang 2, nicht verknüpft");
  for (const [f, id] of [["mathe", "m3"], ["physik", "p7"], ["mathe", "m4"], ["physik", "p4"]] as const) assert.ok(person(f, id), `Einzel-Fach-Person ${id} hat eine Person`);
  for (const [f, id] of [["mathe", "demo-teacher"], ["mathe", "lokal1"], ["physik", "lokal2"], ["mathe", "m5"], ["mathe", "m6"], ["physik", "p6"], ["mathe", "m7"]] as const)
    assert.equal(person(f, id), undefined, `${id}: keine Konto-Person (Demo, lokal, Verwaltungs-Anbieter, ohne Kennung)`);
  const z = lesen<{ quelle: string; created_by: string; claims_stand: string | null; rolle: string; created_at: string }>(datei, "SELECT quelle, created_by, claims_stand, rolle, created_at FROM konto__zuordnung");
  assert.ok(z.every((r) => r.quelle === "auto" && r.created_by === "migration" && r.claims_stand === null && r.created_at === JETZT), "auto, Marke der Migration, kein frischer Claim-Stand");
  assert.equal(z.filter((r) => r.rolle === "teacher").length, 3, "t1, pt1 und t2");
  const i = lesen<{ aussteller: string; sub: string; iserv_uuid: string | null }>(datei, "SELECT aussteller, sub, iserv_uuid FROM konto__identitaet WHERE fach = 'mathe' AND user_id = 'm1'")[0];
  assert.deepEqual({ ...i }, { aussteller: "iserv", sub: "sm1", iserv_uuid: "U1" });
  assert.equal(lesen<{ iserv_uuid: string | null }>(datei, "SELECT iserv_uuid FROM konto__identitaet WHERE fach = 'mathe' AND user_id = 'm4'")[0].iserv_uuid, null, "ohne iserv_uuid bleibt sie leer");
  assert.ok(lesen(datei, "SELECT 1 FROM konto__meta WHERE key = 'sperr_salz'").length === 1);

  // Nachweise in konto__migration
  const m = lesen<{ fach: string | null; probelauf: number; soll_personen: number | null; zuordnungen: number; verknuepft: number; vorschlaege: number; tripel_hash: string }>(datei, "SELECT fach, probelauf, soll_personen, zuordnungen, verknuepft, vorschlaege, tripel_hash FROM konto__migration ORDER BY fach IS NOT NULL, fach");
  assert.equal(m.length, 5);
  assert.ok(m.every((r) => r.probelauf === 0 && /^[0-9a-f]{64}$/.test(r.tripel_hash)));
  assert.deepEqual(m.map((r) => [r.fach, r.soll_personen, r.zuordnungen, r.verknuepft, r.vorschlaege]), [[null, 11, 16, 3, 2], ["informatik", 1, 1, 1, 0], ["mathe", 3, 7, 3, 2], ["musik", 1, 1, 1, 0], ["physik", 3, 7, 3, 2]]);
  assert.ok(m.every((r) => r.tripel_hash !== undefined));
  const text = ohnePfad(JSON.stringify(b), ordner);
  for (const g of GEHEIM) assert.ok(!text.includes(g), `Bericht enthält „${g}“`);
});

test("Trockenlauf und Echtlauf liefern dieselben Zahlen (Vergleich über den Bericht des Trockenlaufs)", async () => {
  const { ordner } = fixture();
  const trocken = await kontenVerknuepfen(ordner, { jetzt: JETZT });
  const echt = await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT, vergleichMit: trocken.zahlen });
  assert.deepEqual(echt.zahlen, trocken.zahlen);
  assert.deepEqual({ ...echt.geschrieben }, { ...trocken.geschrieben });
  assert.deepEqual(echt.nachweis.map((n) => [n.fach, n.zuordnungen, n.verknuepft, n.vorschlaege]), trocken.nachweis.map((n) => [n.fach, n.zuordnungen, n.verknuepft, n.vorschlaege]));
});

test("Echtlauf bricht ab, wenn die Zahlen vom Trockenlauf abweichen (nichts geändert)", async () => {
  const { ordner, datei } = fixture();
  const trocken = await kontenVerknuepfen(ordner, { jetzt: JETZT });
  const db = new DatabaseSync(datei);
  nutzer(db, { fach: "musik", id: "s9", sub: "ss9", uuid: "U2", account: "ben.meier", name: "Ben Meier" });
  db.close();
  assert.equal(await fehlerCode(() => kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, vergleichMit: trocken.zahlen })), "vergleich");
  assert.ok(!hatKonto(datei));
});

test("Abweichung bei account oder Nachname: Echtlauf nur mit bewusster Freigabe der Zahl, Trockenlauf meldet sie", async () => {
  const { ordner, datei } = fixture((db) => {
    nutzer(db, { fach: "mathe", id: "m20", sub: "sm20", uuid: "U20", account: "eva.alt", name: "Eva Alt" });
    nutzer(db, { fach: "physik", id: "p20", sub: "sp20", uuid: "U20", account: "eva.neu", name: "Eva Neu" });
  });
  const trocken = await kontenVerknuepfen(ordner, { jetzt: JETZT });
  assert.deepEqual(trocken.zahlen.abweichungen, { personen: 1, ungleichesAccount: 1, ungleicherNachname: 1 });
  assert.equal(trocken.freigabeNoetig, true);
  assert.equal(trocken.warnungen.find((w) => w.code === "abweichung-account-oder-name")?.anzahl, 1);
  assert.equal(await fehlerCode(() => kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true })), "abweichung");
  assert.equal(await fehlerCode(() => kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, abweichungenFreigabe: 0 })), "abweichung");
  assert.ok(!hatKonto(datei));
  const echt = await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, abweichungenFreigabe: 1 });
  assert.equal(echt.geschrieben.zuordnungen, 18);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__person"), 12);
});

test("Eine Transaktion: scheitert etwas mitten im Lauf, ist nichts geschrieben (auch nicht Schema oder Nachweise), die Fach-Tabellen bleiben", async () => {
  const { ordner, datei } = fixture((db) => {
    kontoSchemaInTransaktion(db);
    db.exec("CREATE TRIGGER wirf BEFORE INSERT ON konto__identitaet WHEN NEW.fach = 'musik' BEGIN SELECT RAISE(ABORT, 'Testabbruch'); END");
  });
  const fach = hashFach(datei);
  await assert.rejects(() => kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true }), /Testabbruch/);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__person"), 0);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__zuordnung"), 0);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__identitaet"), 0);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__migration"), 0);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag"), 0);
  assert.equal(hashFach(datei), fach);
  // und die Sperre ist freigegeben: ein neuer Anlauf kommt ans Schreiben
  assert.doesNotThrow(() => oeffneImStillstand(datei, 100).close());
});

test("Eine Transaktion: scheitert ein Lauf, nachdem das Schema angelegt wurde, ist auch das Schema zurückgenommen (kein konto__*)", async () => {
  // Ein Index mit dem Namen einer späten Konto-Tabelle lässt das Anlegen des Schemas mitten drin scheitern: die frühen Tabellen sind dann
  // schon angelegt, aber noch nicht committet
  const { ordner, datei } = fixture((db) => db.exec("CREATE TABLE zzz_hilfe (x TEXT); CREATE INDEX konto__migration ON zzz_hilfe(x);"));
  assert.equal(kontoTabellen(datei), 0, "Ausgangslage ohne Konto-Tabellen");
  const fach = hashFach(datei);
  await assert.rejects(() => kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true }), /already an index named konto__migration/);
  assert.equal(kontoTabellen(datei), 0, "kein konto__*, auch keine Tabelle der ersten Hälfte des Schemas");
  assert.equal(hashFach(datei), fach);
  assert.doesNotThrow(() => oeffneImStillstand(datei, 100).close());
  // der Trockenlauf scheitert ebenso, und die Datei bleibt, wie sie war
  await assert.rejects(() => kontenVerknuepfen(ordner, { jetzt: JETZT }), /already an index named konto__migration/);
  assert.equal(kontoTabellen(datei), 0);
});

test("doppelt im Fach (iserv_uuid ohne UNIQUE): kein Verknüpfen, Zweifelsfälle mit dem Grund, Fach-Tabellen gleich", async () => {
  const { ordner, datei } = fixture((db) => {
    nutzer(db, { fach: "mathe", id: "d1", sub: "sd1", uuid: "U20", account: "dopp.elt", name: "Dopp Elt" });
    nutzer(db, { fach: "mathe", id: "d2", sub: "sd2", uuid: "U20", account: "dopp.elt", name: "Dopp Elt" });
    nutzer(db, { fach: "physik", id: "d3", sub: "sd3", uuid: "U20", account: "dopp.elt", name: "Dopp Elt" });
  }, { uuidUnique: false });
  const fach = hashFach(datei);
  const t = await kontenVerknuepfen(ordner, { jetzt: JETZT });
  assert.ok(t.zahlen.zweifelNachGrund["doppelt-im-fach"] >= 1, "der Trockenlauf meldet den Grund");
  const b = await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  assert.equal(hashFach(datei), fach);
  const person = (f: string, u: string) => lesen<{ person_id: string }>(datei, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", f, u)[0]?.person_id;
  assert.ok(person("mathe", "d1") && person("mathe", "d2") && person("physik", "d3"), "jede bekommt eine eigene Person");
  assert.equal(new Set([person("mathe", "d1"), person("mathe", "d2"), person("physik", "d3")]).size, 3, "nichts davon ist verknüpft");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE grund = 'doppelt-im-fach' AND status = 'offen'"), 1);
  assert.equal(b.geschrieben.identitaetenUebersprungen, 1, "die zweite Zeile mit gleicher iserv_uuid im Fach bekommt keine Identitätszeile");
  const p = await mitOnlineKopie(datei, ordner, (db) => pruefeKonten(db, { ordner }));
  assert.deepEqual(p.fehler, []);
});

test("Wiederholbar: ein zweiter Lauf ändert nichts, was schon da ist, und die Prüfung bleibt grün", async () => {
  const { ordner, datei } = fixture();
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  const vorher = lesen(datei, "SELECT * FROM konto__zuordnung ORDER BY fach, user_id");
  const personen = lesen(datei, "SELECT id FROM konto__person ORDER BY id");
  const zwei = await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.deepEqual({ ...zwei.geschrieben }, { personen: 0, zuordnungen: 0, identitaeten: 0, identitaetenUebersprungen: 0, vorschlaege: 0, schonZugeordnet: 16, durchSperrliste: 0, beimAnhaengenAbgelehnt: 0 });
  assert.equal(zwei.kontoVorherLeer, false);
  assert.deepEqual(lesen(datei, "SELECT * FROM konto__zuordnung ORDER BY fach, user_id"), vorher);
  assert.deepEqual(lesen(datei, "SELECT id FROM konto__person ORDER BY id"), personen);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag"), 2);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__migration"), 10, "je Lauf ein Nachweis je Fach und einer gesamt");
  assert.ok(zwei.nachweis.every((n) => n.sollPersonen === null), "Soll und Ist nur auf leerem Konto vergleichbar");
  const db = new DatabaseSync(datei, { readOnly: true });
  assert.equal(pruefeKonten(db).ok, true);
  db.close();
});

test("Seite „Schuljahr“ nach dem Lauf: Seine Zuordnungen gelten nicht als Anmeldung, wer zuletzt im alten Schuljahr da war, zählt als „ohne Anmeldung“", async () => {
  const { ordner, datei } = fixture((db) => { for (const f of FAECHER4) db.exec(`UPDATE ${f}__users SET last_login_at = '2026-03-01T08:00:00.000Z'`); });
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  const punkt = () => {
    const db = new DatabaseSync(datei, { readOnly: true });
    try { return schuljahrStand(db, { jetztMs: Date.parse("2026-12-15T08:00:00.000Z") }).punkte.find((x) => x.schluessel === "ohne-anmeldung")!; } finally { db.close(); }
  };
  const alle = zahl(datei, "SELECT count(*) AS n FROM konto__person");
  assert.ok(alle > 0);
  assert.deepEqual([punkt().stand, punkt().zahl], ["offen", alle]);
  const db = new DatabaseSync(datei);
  db.exec("UPDATE physik__users SET last_login_at = '2026-11-20T08:00:00.000Z' WHERE id = 'p1'");
  db.close();
  assert.equal(punkt().zahl, alle - 1, "eine Anmeldung in einem Fach genügt");
});

test("Sperrliste: ein getrenntes Paar wird nicht verknüpft und nicht erneut vorgeschlagen", async () => {
  const { ordner, datei } = fixture((db) => {
    kontoSchemaInTransaktion(db);
    sperrmarkeSetzen(db, { fach: "mathe", schluessel: "u:U2" }, { fach: "physik", schluessel: "u:U2" }, "getrennt");
    sperrmarkeSetzen(db, { fach: "mathe", schluessel: "u:U9" }, { fach: "physik", schluessel: "u:U9" }, "abgelehnt");
  });
  const b = await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true });
  assert.equal(b.geschrieben.durchSperrliste, 1);
  assert.equal(b.geschrieben.vorschlaege, 1, "nur kennung-konflikt; der Rollen-Vorschlag steht auf der Sperrliste");
  const person = (f: string, id: string) => lesen<{ person_id: string }>(datei, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", f, id)[0].person_id;
  assert.notEqual(person("mathe", "m2"), person("physik", "p2"));
  assert.equal(person("mathe", "m1"), person("physik", "p1"));
  assert.ok(b.nachweis.every((n) => n.sollPersonen === null));
});

test("Rolle der Person gegen eine bestehende Person: bestehende Zuordnung bleibt, Rest wird sauber angehängt", async () => {
  const { ordner, datei } = fixture();
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  // nach dem Lauf kommt im Fach Musik eine weitere Fach-Person mit der iserv_uuid von Ben dazu
  const db = new DatabaseSync(datei);
  nutzer(db, { fach: "musik", id: "s2", sub: "ss2", uuid: "U2", account: "ben.meier", name: "Ben Meier" });
  db.close();
  const b = await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: "2026-12-16T10:00:00.000Z" });
  assert.equal(b.geschrieben.zuordnungen, 1);
  assert.equal(b.geschrieben.personen, 0);
  const person = (f: string, id: string) => lesen<{ person_id: string }>(datei, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", f, id)[0].person_id;
  assert.equal(person("musik", "s2"), person("mathe", "m2"));
});

// ---------------------------------------------------------------------------------------------------------------------------------
// konten-pruefen

test("konten-pruefen: ohne Konto nichts zu prüfen; nach dem Lauf grün; Nachweise neu berechnet", async () => {
  const { ordner, datei } = fixture();
  const leer = await mitOnlineKopie(datei, ordner, (db) => pruefeKonten(db, { ordner }));
  assert.equal(leer.ok, true);
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  const g = await mitOnlineKopie(datei, ordner, (db) => pruefeKonten(db, { ordner, jetzt: new Date(JETZT) }));
  assert.deepEqual(g.fehler, []);
  assert.equal(g.ok, true);
  assert.equal(g.zahlen.personen, 11);
  assert.equal(g.zahlen.zuordnungen, 16);
  assert.equal(g.zahlen.personenMitMehrerenFaechern, 3);
  assert.equal(g.zahlen.offeneVorschlaege, 2);
  assert.ok(g.nachweis && g.nachweis.vergleiche.length === 5 && g.nachweis.vergleiche.every((v) => v.gleich && v.hashGleich));
  assert.deepEqual({ v: g.gegenpruefung.verknuepft, g: g.gegenpruefung.getrennt, t: g.gegenpruefung.teilweise, o: g.gegenpruefung.ohneZuordnung }, { v: 3, g: 0, t: 0, o: 0 });
  assert.equal(g.gegenpruefung.sollFachPersonen, 8);
  const text = ohnePfad(JSON.stringify(g), ordner);
  for (const x of GEHEIM) assert.ok(!text.includes(x), `Prüfbericht enthält „${x}“`);
});

test("konten-pruefen: findet verletzte Invarianten und verändertes Nachweis-Tripel", async () => {
  const { ordner, datei } = fixture();
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  const codes = async (aendern: (db: DatabaseSync) => void) => {
    // auf einer schreibbaren Online-Kopie ändern, die Datei selbst bleibt unberührt
    return mitOnlineKopie(datei, ordner, (db) => { aendern(db); return pruefeKonten(db).fehler.map((f) => f.code).sort(); }, { schreibbar: true });
  };
  assert.ok((await codes((db) => db.exec("DELETE FROM mathe__users WHERE id = 'm2'"))).includes("zuordnung-ohne-fach-person"));
  assert.ok((await codes((db) => db.exec("UPDATE konto__zuordnung SET person_id = (SELECT person_id FROM konto__zuordnung WHERE user_id = 'm3') WHERE user_id = 'p2'"))).length > 0);
  assert.ok((await codes((db) => db.exec("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by) SELECT 'mathe', 'demo-teacher', person_id, 'auto', 'teacher', 'x', 'x', 'migration' FROM konto__zuordnung WHERE user_id = 'p7'"))).includes("demo-zugeordnet"));
  assert.ok((await codes((db) => db.exec("UPDATE konto__zuordnung SET rolle = 'teacher' WHERE user_id = 'p1'"))).includes("rollen-gemischt"));
  assert.ok((await codes((db) => db.exec("DELETE FROM konto__zuordnung WHERE user_id = 'p2'"))).includes("nachweis-abweichend"), "ein fehlendes Tripel gegenüber dem Nachweis ist ein Fehler");
  assert.deepEqual(await codes(() => {}), []);
});

test("konten-pruefen bleibt grün, wenn die Verwaltung nach dem Lauf einen Zweifelsfall ablehnt", async () => {
  const { ordner, datei } = fixture();
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  const vorher = await mitOnlineKopie(datei, ordner, (db) => pruefeKonten(db, { ordner }));
  assert.equal(vorher.ok, true);
  assert.ok(vorher.zahlen.offeneVorschlaege >= 1);
  // wie konto/admin-routes.ts (Plattform-Admin lehnt ab): Status und entschieden_von setzen, Audit-Zeile schreiben
  const db = new DatabaseSync(datei);
  try {
    const v = db.prepare("SELECT id, fach_a, user_a FROM konto__verknuepfung_vorschlag WHERE status = 'offen' ORDER BY id LIMIT 1").get() as { id: string; fach_a: string; user_a: string };
    const admin = (db.prepare("SELECT id FROM konto__person LIMIT 1").get() as { id: string }).id;
    db.prepare("UPDATE konto__verknuepfung_vorschlag SET status = 'abgelehnt', entschieden_von = ?, entschieden_am = ? WHERE id = ? AND status = 'offen'").run(admin, "2026-12-15T09:00:00.000Z", v.id);
    kontoAudit(db, "vorschlag-abgelehnt", admin, { fach: v.fach_a, zahl: 1, zeit: "2026-12-15T09:00:00.000Z" });
  } finally {
    db.close();
  }
  const nachher = await mitOnlineKopie(datei, ordner, (d) => pruefeKonten(d, { ordner }));
  assert.deepEqual(nachher.fehler, []);
  assert.equal(nachher.ok, true);
  assert.ok(nachher.nachweis!.vergleiche.every((x) => x.gleich), "die Zahl der Vorschläge des Laufs zählt alle Stati");
  assert.equal(nachher.zahlen.offeneVorschlaege, vorher.zahlen.offeneVorschlaege - 1);
});

test("konten-pruefen bleibt grün, wenn der Login nach dem Lauf eine Fach-Person an eine migrierte Person hängt", async () => {
  const { ordner, datei } = fixture();
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  // Carla steht nur in Mathe (Einzel-Fach-Person). Später meldet sie sich in Physik an: Der Login legt Fach-Person, Zuordnung (created_by NULL,
  // ohne Audit-Zeile) und Identität an, wie konto/personen.ts
  const db = new DatabaseSync(datei);
  try {
    nutzer(db, { fach: "physik", id: "p3", sub: "sp3", uuid: "U3", account: "carla.schmidt", name: "Carla Schmidt" });
    const person = (db.prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'mathe' AND user_id = 'm3'").get() as { person_id: string }).person_id;
    const jetzt = "2026-12-16T07:30:00.000Z";
    db.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by, claims_stand) VALUES ('physik', 'p3', ?, 'auto', 'student', ?, ?, NULL, ?)").run(person, jetzt, jetzt, jetzt);
    db.prepare("INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES (?, 'physik', 'p3', 'iserv', 'sp3', 'U3', ?)").run(person, jetzt);
  } finally {
    db.close();
  }
  const b = await mitOnlineKopie(datei, ordner, (d) => pruefeKonten(d, { ordner }));
  assert.deepEqual(b.fehler, []);
  assert.equal(b.ok, true);
  assert.ok(b.nachweis!.vergleiche.every((x) => x.gleich && x.hashGleich), "der Nachweis des Laufs bleibt nachrechenbar");
  assert.equal(b.zahlen.personenMitMehrerenFaechern, 4, "die Person steht jetzt in zwei Fächern (3 aus dem Lauf, dazu Carla)");
});

test("konten-pruefen: Exportdatei älter als 30 Tage wird gemeldet", async () => {
  const { ordner, datei } = fixture();
  const alt = path.join(ordner, `${EXPORT_PRAEFIX}2026-10-01${EXPORT_ENDUNG}`);
  fs.writeFileSync(alt, "x");
  const vor = new Date(Date.now() - 40 * 86_400_000);
  fs.utimesSync(alt, vor, vor);
  fs.writeFileSync(path.join(ordner, `${EXPORT_PRAEFIX}neu${EXPORT_ENDUNG}`), "x");
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true });
  const b = await mitOnlineKopie(datei, ordner, (db) => pruefeKonten(db, { ordner }));
  assert.equal(b.warnungen.find((w) => w.code === "export-zu-alt")?.anzahl, 1);
  assert.equal(b.ok, true);
});

test("Gegenprüfen und Plan sind unabhängig: gegenpruefung() rechnet nur in SQL", async () => {
  const { ordner, datei } = fixture();
  const g = await mitOnlineKopie(datei, ordner, (db) => gegenpruefung(db));
  assert.equal(g.kandidaten, 16);
  assert.equal(g.sollGruppen, 3);
  assert.equal(g.zweifelGruppen, 1);
  assert.equal(g.sollFachPersonen, 8);
  assert.equal(g.verknuepft, 0, "ohne Konto ist noch nichts verknüpft");
});

test("fachHash: stabil, ändert sich bei jeder Änderung einer Fach-Tabelle, nicht bei Konto-Tabellen", async () => {
  const { ordner, datei } = fixture();
  const a = await mitOnlineKopie(datei, ordner, (db) => fachHash(db));
  await kontenVerknuepfen(ordner, { ausfuehren: true, ohneSicherung: true });
  const b = await mitOnlineKopie(datei, ordner, (db) => fachHash(db));
  assert.deepEqual(a, b);
  const db = new DatabaseSync(datei);
  db.exec("UPDATE physik__results SET total = total + 1 WHERE id = 1");
  db.close();
  const c = await mitOnlineKopie(datei, ordner, (db2) => fachHash(db2));
  assert.notEqual(c.sha256, a.sha256);
  assert.equal(c.zeilen, a.zeilen);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Aufruf über merici-daten

const cli = (ordner: string, ...args: string[]) => spawnSync(TSX, [CLI, ...args, "--ordner", ordner], { encoding: "utf8", timeout: 60_000 });

test("merici-daten: konten-inventar, konten-verknuepfen (Trocken- und Echtlauf), konten-pruefen, Ausgänge", async () => {
  const { ordner, datei } = fixture();
  const vorher = stand(datei);
  const inv = cli(ordner, "konten-inventar");
  assert.equal(inv.status, 0, inv.stderr);
  assert.equal(JSON.parse(inv.stdout).quer.kandidaten, 16);
  const inventar = ohnePfad(inv.stdout, ordner);
  for (const g of GEHEIM) assert.ok(!inventar.includes(g), `Inventar enthält „${g}“`);

  const bericht = path.join(ordner, "trocken.json");
  const t = cli(ordner, "konten-verknuepfen", "--bericht", bericht);
  assert.equal(t.status, 0, t.stderr);
  assert.match(t.stdout, /Trockenlauf auf einer Kopie/);
  assert.deepEqual(stand(datei), vorher);
  assert.equal(fs.statSync(bericht).mode & 0o777, 0o600);
  assert.equal(JSON.parse(fs.readFileSync(bericht, "utf8")).trocken, true);

  // läuft noch eine Verbindung: Ausgang 3, nichts geändert
  const offen = new DatabaseSync(datei);
  offen.prepare("SELECT count(*) AS n FROM sqlite_master").get();
  const nein = cli(ordner, "konten-verknuepfen", "--ausfuehren", "--ohne-sicherung");
  offen.close();
  assert.equal(nein.status, 3, nein.stderr + nein.stdout);
  assert.ok(!hatKonto(datei));

  const abw = cli(ordner, "konten-verknuepfen", "--ausfuehren", "--abweichungen-freigeben", "x");
  assert.notEqual(abw.status, 0);

  const echt = cli(ordner, "konten-verknuepfen", "--ausfuehren", "--vergleiche-mit", bericht);
  assert.equal(echt.status, 0, echt.stderr);
  assert.match(echt.stdout, /Echtlauf abgeschlossen: 11 Person/);
  assert.ok(fs.readdirSync(path.join(ordner, "backups")).some((n) => n.startsWith("merici-vor-verknuepfen")));
  const ohneOrdner = ohnePfad(echt.stdout, ordner);
  for (const g of GEHEIM) assert.ok(!ohneOrdner.includes(g), `Bericht enthält „${g}“`);

  const p = cli(ordner, "konten-pruefen");
  assert.equal(p.status, 0, p.stderr);
  assert.match(p.stdout, /Prüfung in Ordnung/);

  const db = new DatabaseSync(datei);
  db.exec("DELETE FROM mathe__users WHERE id = 'm2'");
  db.close();
  const rot = cli(ordner, "konten-pruefen");
  assert.equal(rot.status, 1);
  assert.match(rot.stdout, /Prüfung ROT/);
});

test("merici-daten: --bericht auf eine vorhandene Datei bricht VOR dem Echtlauf ab; ein fehlender Wert ist ein Fehler", async () => {
  const { ordner, datei } = fixture();
  const vorhanden = path.join(ordner, "alt.json");
  fs.writeFileSync(vorhanden, "{}");
  const a = cli(ordner, "konten-verknuepfen", "--ausfuehren", "--ohne-sicherung", "--bericht", vorhanden);
  assert.equal(a.status, 1, a.stdout);
  assert.match(a.stderr, /gibt es schon/);
  assert.ok(!hatKonto(datei), "nichts geschrieben");
  assert.equal(fs.readFileSync(vorhanden, "utf8"), "{}");
  // Wert fehlt: am Ende der Zeile oder gleich die nächste Option
  for (const args of [["--bericht"], ["--bericht", "--ausfuehren"], ["--vergleiche-mit"], ["--abweichungen-freigeben"]]) {
    const r = cli(ordner, "konten-verknuepfen", ...args);
    assert.equal(r.status, 1, `${args.join(" ")}: ${r.stdout}`);
    assert.match(r.stderr, /braucht einen Wert/);
    assert.ok(!hatKonto(datei));
  }
  // ohne --ausfuehren bleibt es ein Trockenlauf, auch mit --bericht auf einen neuen Namen
  const neu = path.join(ordner, "neu.json");
  const t = cli(ordner, "konten-verknuepfen", "--bericht", neu);
  assert.equal(t.status, 0, t.stderr);
  assert.ok(!hatKonto(datei));
  assert.ok(fs.existsSync(neu));
});

test("Kopien eines harten Abbruchs: alte .konten-kopie-* werden beim nächsten Lauf gelöscht, frische bleiben", async () => {
  const { ordner, datei } = fixture();
  const alt = path.join(ordner, ".konten-kopie-ALT");
  const frisch = path.join(ordner, ".konten-kopie-FRISCH");
  for (const d of [alt, frisch]) { fs.mkdirSync(d, { mode: 0o700 }); fs.writeFileSync(path.join(d, "kopie.sqlite"), "x"); }
  const vor = new Date(Date.now() - 3 * 3_600_000);
  fs.utimesSync(alt, vor, vor);
  await mitOnlineKopie(datei, ordner, () => null);
  assert.ok(!fs.existsSync(alt), "alte Kopie weg");
  assert.ok(fs.existsSync(frisch), "frische Kopie (ein anderer Lauf läuft vielleicht noch) bleibt");
  assert.deepEqual(alleDateien(ordner).filter((n) => n.startsWith(".konten-kopie-")), [".konten-kopie-FRISCH"], "die eigene Kopie ist nach dem Lauf weg");
});
