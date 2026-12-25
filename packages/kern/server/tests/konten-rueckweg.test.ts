// Export und Rückweg (Paket 5b): konten-export, konten-zurueck, konten-import, konten-wiederanwenden.
// Alles auf einer künstlichen Gesamtdatei mit den Tabellen der Fächer. Geprüft wird der ganze Kreis (verknüpfen, Entscheidungen von Menschen,
// Export, Entfernen des Schemas, Einschalten, Import) gegen die Datei selbst: Sie enthält keine Klartexte der Testdaten und keine Konto-IDs,
// ohne richtige Passphrase ist nichts lesbar, ein veralteter Export verhindert das Entfernen, der Import stellt Sperrliste (auch die Sperrmarke
// eines gelöschten Kindes), Sperren, manuelle Verknüpfungen, Klassenlehrkraft und Rechte wieder her und hinterlässt denselben Stand wie vor dem
// Export, und das Löschprotokoll löscht nach einer Wiederherstellung erneut, ohne Treffer nur über Schlüssel anzufassen.
// npx tsx --test packages/kern/server/tests/konten-rueckweg.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { markiereGesamtdatei } from "../fach-db/fach-database.ts";
import { KontoFehler, sperren, zusammenfuehren } from "../konto/operationen.ts";
import { loescheKontoSpuren } from "../konto/loeschkette.ts";
import { personDerFachPerson } from "../konto/personen.ts";
import { liesProtokoll, protokollHash, spurenJeHash, wirksamerStand } from "../konto/loeschprotokoll.ts";
import { schluesselHash, sperrSalz } from "../konto/vorschlaege.ts";
import { AUDIT_SYSTEM, kontoAudit } from "../konto/audit.ts";
import { ensureKontoSchema, kontoSchemaInTransaktion, rueckwegMarke } from "../konto/schema.ts";
import { FachDatabase } from "../fach-db/fach-database.ts";
import { inTransaktion } from "../konto/db.ts";
import { fachHash, kontenVerknuepfen } from "../merge/konten-verknuepfen.ts";
import { berechneStand, kontenExport, ladeExport, liesEntscheidungen } from "../merge/konten-export.ts";
import { entschluessle, pruefePassphrase, verschluessle } from "../merge/konten-export-format.ts";
import { kontenImport } from "../merge/konten-import.ts";
import { kontenRueckwegAufheben, kontenZurueck } from "../merge/konten-zurueck.ts";
import { kontenWiederanwenden } from "../merge/konten-wiederanwenden.ts";
import { liesPassphrase } from "../merge/konten-passphrase.ts";
import { pruefeKonten } from "../merge/konten-pruefen.ts";
import { Readable } from "node:stream";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const TSX = path.join(ROOT, "node_modules/.bin/tsx");
const CLI = path.join(ROOT, "packages/kern/scripts/merici-daten.ts");

const FAECHER4 = ["mathe", "physik", "informatik", "musik"];
const T0 = "2026-12-01T08:00:00.000Z";
const JETZT = "2026-12-14T10:00:00.000Z";
/** Zeit der Entscheidungen: nach dem Lauf von konten-verknuepfen (konten-pruefen wertet spätere Ereignisse anders als Abweichungen) */
const SPAETER = "2026-12-14T12:00:00.000Z";
const PW = "ein-sehr-langer-test-satz-1";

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
  // Manuelle Verknüpfung (Test): zwei Personen mit je eigener sub, ohne iserv_uuid, werden von Hand zusammengeführt
  n({ fach: "mathe", id: "m20", sub: "sm20", account: "gerd.hand", name: "Gerd Hand" });
  n({ fach: "physik", id: "p20", sub: "sp20", account: "gerd.hand", name: "Gerd Hand" });
  extra(db);
  db.close();
  return { ordner, datei };
}


// ---------------------------------------------------------------------------------------------------------------------------------
// Hilfen

const offen = (datei: string, fk = true) => {
  const db = new DatabaseSync(datei);
  db.exec(`PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ${fk ? "ON" : "OFF"}`);
  return db;
};
const lesen = <T>(datei: string, sql: string, ...p: (string | number)[]): T[] => {
  const db = new DatabaseSync(datei, { readOnly: true });
  try { return db.prepare(sql).all(...p) as T[]; } finally { db.close(); }
};
const zahl = (datei: string, sql: string, ...p: (string | number)[]) => Number((lesen<{ n: number }>(datei, sql, ...p)[0]).n);
const hatKonto = (datei: string) => zahl(datei, "SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name LIKE 'konto\\_\\_%' ESCAPE '\\'") > 0;
const fehlerCode = async (fn: () => unknown): Promise<string> => {
  try { await fn(); } catch (e) { if (e instanceof KontoFehler) return e.code; throw e; }
  return "KEIN FEHLER";
};
const personVon = (datei: string, fach: string, user: string): string | null => {
  const db = offen(datei);
  try { return personDerFachPerson(db, fach, user); } finally { db.close(); }
};
const fachHashVon = (datei: string) => { const db = offen(datei); try { return fachHash(db); } finally { db.close(); } };
const exportDateien = (ordner: string) => fs.readdirSync(ordner).filter((n) => n.startsWith("konten-export-") && n.endsWith(".enc"));
/** Sperrliste als Menge ungeordneter Hash-Paare mit Status */
const sperrliste = (datei: string): string[] =>
  lesen<{ hash_a: string; hash_b: string; status: string }>(datei, "SELECT hash_a, hash_b, status FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt')")
    .map((r) => [r.hash_a, r.hash_b].sort().join("|") + ":" + r.status).sort();
const stichtagSetzen = (datei: string, fach: string, wert: string) => {
  const db = offen(datei);
  db.prepare("INSERT OR REPLACE INTO konto__meta (key, value) VALUES (?, ?)").run(`einschaltstichtag:${fach}`, wert);
  db.close();
};

/**
 * Verknüpfen und dann Entscheidungen von Menschen: Ben (m2/p2) gesperrt mit Sitzung, Gerd (m20+p20) von Hand zusammengeführt, ein abgelehntes Paar
 * (m10/p10), Klassenlehrkraft und Einzelkind-Recht für Lena (t1), ein Recht, und ein gelöschtes Kind (Annas Physik p1) mit seiner Sperrmarke.
 */
async function bereite(): Promise<{ ordner: string; datei: string }> {
  const { ordner, datei } = fixture((db) => {
    db.prepare("INSERT INTO mathe__sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES ('h-ben', 'm2', ?, '2027-01-01T00:00:00.000Z', ?)").run(T0, T0);
    db.prepare("INSERT INTO physik__sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES ('h-ben-p', 'p2', ?, '2027-01-01T00:00:00.000Z', ?)").run(T0, T0);
  });
  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: JETZT, ohneSicherung: true });
  const db = offen(datei);
  const p = (fach: string, id: string) => personDerFachPerson(db, fach, id)!;
  const lena = p("mathe", "t1");
  sperren(db, p("mathe", "m2"), { jetzt: SPAETER });
  zusammenfuehren(db, p("mathe", "m20"), p("physik", "p20"), { jetzt: SPAETER });
  db.prepare("UPDATE konto__verknuepfung_vorschlag SET status = 'abgelehnt', entschieden_von = ?, entschieden_am = ? WHERE (user_a = 'm10' AND user_b = 'p10') OR (user_a = 'p10' AND user_b = 'm10')").run(lena, SPAETER);
  db.prepare("INSERT INTO konto__klassenlehrkraft (id, gruppen_key, person_id, schuljahr, status, quelle, gesetzt_am, bestaetigt_von, bestaetigt_am, klasse_name) VALUES ('kl1', 'gk-7a', ?, 2026, 'aktiv', 'admin', ?, ?, ?, 'Klasse 7a')").run(lena, SPAETER, lena, SPAETER);
  db.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, begruendung, gesetzt_am, bestaetigt_von, kind_name) VALUES ('kk1', ?, ?, 2026, 'aktiv', 'Nachhilfe', ?, ?, 'Carla Schmidt')").run(lena, p("mathe", "m3"), SPAETER, lena);
  db.prepare("INSERT INTO konto__recht (person_id, recht, vergeben_von, vergeben_am) VALUES (?, 'schulzahlen', ?, ?)").run(lena, lena, SPAETER);
  // gelöschtes Kind: Sperrmarken gegen m1, i1, s1; die Fach-Zeile ist danach weg
  loescheKontoSpuren(db, "physik", "p1", { jetzt: SPAETER, ordner, protokollArt: "kind-geloescht" }).schreibeProtokoll();
  db.prepare("DELETE FROM physik__users WHERE id = 'p1'").run();
  db.close();
  return { ordner, datei };
}

/** Nur Zahlen und Namen aus der Ausgabe eines Werkzeugs: keine Zeichenketten der Testdaten */
const GEHEIM = ["U1", "U2", "U3", "U8", "U9", "U10", "U11", "SX", "S4", "sm1", "sp1", "Anna", "Müller", "Mueller", "Meier", "anna.mueller", "Carla", "Schmidt", "Fischer", "Gerd", "gerd.hand", "Lena", "Nachhilfe", "Klasse 7a", "gk-7a"];
/** Der Pfad des Temp-Ordners zählt nicht mit: Sein zufälliger Name kann selbst „U9“ oder „S4“ enthalten (er steht z. B. im Importbericht unter „sicherung“) */
const ohneGeheimnisse = (text: string, was: string, ordner: string) => { const t = text.replaceAll(ordner, ""); for (const g of GEHEIM) assert.ok(!t.includes(g), `${was} enthält „${g}“`); };

// ---------------------------------------------------------------------------------------------------------------------------------
// Dateiformat

test("Format: Rundlauf, falsche und kurze Passphrase, veränderte Datei, fremde Datei, Parameter in der Kopfzeile", () => {
  const klar = Buffer.from("{\"a\":1}");
  const enc = verschluessle(klar, PW);
  assert.ok(!enc.includes(klar), "Klartext steht nicht in der Datei");
  assert.deepEqual(entschluessle(enc, PW), klar);
  assert.notDeepEqual(verschluessle(klar, PW), enc, "frisches Salz und frische IV je Datei");
  assert.throws(() => pruefePassphrase("kurz"), (e) => e instanceof KontoFehler && e.code === "passphrase");
  assert.throws(() => entschluessle(enc, PW + "x"), (e) => e instanceof KontoFehler && e.code === "passphrase");
  const kaputt = Buffer.from(enc); kaputt[kaputt.length - 20] ^= 1;
  assert.throws(() => entschluessle(kaputt, PW), (e) => e instanceof KontoFehler && e.code === "passphrase", "veränderter Inhalt wird erkannt");
  const kopf = Buffer.from(enc); kopf[22] ^= 1; // Parameter (log2N) im Kopf: AAD und Parameterprüfung
  assert.throws(() => entschluessle(kopf, PW), (e) => e instanceof KontoFehler);
  assert.throws(() => entschluessle(Buffer.from("irgendwas"), PW), (e) => e instanceof KontoFehler && e.code === "export");
});

test("Passphrase-Eingabe: aus der Standardeingabe die erste Zeile, ohne Terminal und ohne Schalter ein Fehler", async () => {
  assert.equal(await liesPassphrase({ ausStdin: true, bestaetigen: false, eingabe: Readable.from(["abc def\nzweite\n"]) }), "abc def");
  await assert.rejects(() => liesPassphrase({ ausStdin: true, bestaetigen: false, eingabe: Readable.from([""]) }), /keine Passphrase/);
  await assert.rejects(() => liesPassphrase({ ausStdin: false, bestaetigen: false, istTty: false }), /Keine Passphrase/);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Export

test("Export: Datei mit Rechten 600, ohne Klartext und Konto-IDs, mit Schlüsseln, Stand und Zahlen; nie überschrieben; kurze Passphrase schreibt nichts", async () => {
  const { ordner, datei } = await bereite();
  assert.throws(() => kontenExport(ordner, { passphrase: "kurz" }), (e) => e instanceof KontoFehler && e.code === "passphrase");
  assert.deepEqual(exportDateien(ordner), []);
  const b = kontenExport(ordner, { passphrase: PW, datei: "konten-export-test.enc", jetzt: JETZT });
  const pfad = path.join(ordner, b.datei);
  assert.equal(fs.statSync(pfad).mode & 0o777, 0o600);
  const roh = fs.readFileSync(pfad);
  for (const g of ["anna.mueller", "gerd.hand", "Klasse 7a", "Nachhilfe", "werkzeug", "schulzahlen", "sperr_salz"]) assert.ok(!roh.includes(g), `Datei enthält „${g}“ im Klartext`);
  assert.equal(b.zahlen.gesperrt, 1);
  assert.equal(b.zahlen.manuelleGruppen, 1, "Gerd: m20 und p20 ohne gemeinsame iserv_uuid");
  assert.equal(b.zahlen.klassenlehrkraft, 1);
  assert.equal(b.zahlen.klassenlehrkraftKind, 1);
  assert.equal(b.zahlen.rechte, 1);
  assert.equal(b.zahlen.vorschlaege.abgelehnt, 1);
  assert.ok(b.zahlen.sperrmarkenGeloeschterKinder >= 3, "Sperrmarken von p1 gegen m1, i1, s1");
  // Inhalt: Schlüssel statt IDs
  const d = ladeExport(pfad, PW);
  const text = JSON.stringify(d);
  const konto = lesen<{ id: string }>(datei, "SELECT id FROM konto__person");
  for (const k of konto) assert.ok(!text.includes(k.id), "keine Konto-Person-ID in der Datei");
  const gerd = d.personen.find((p) => p.mitglieder.some((m) => m.user === "m20"))!;
  assert.deepEqual(gerd.mitglieder.map((m) => m.fach + ":" + m.user), ["mathe:m20", "physik:p20"]);
  assert.deepEqual(gerd.mitglieder[0].schluessel, ["s:iserv:sm20"]);
  const lena = d.personen.find((p) => p.mitglieder.some((m) => m.user === "t1"))!;
  assert.ok(lena.mitglieder[0].schluessel.includes("u:U8"));
  assert.equal(d.klassenlehrkraft[0].person, lena.ref);
  assert.equal(d.klassenlehrkraft[0].bestaetigt_von, "u:U8", "entscheidende Person als Schlüssel");
  assert.equal(d.personen.find((p) => p.zustand === "gesperrt")!.mitglieder.length, 2);
  assert.ok(d.meta.sperrSalz.length >= 32);
  // Stand gleich dem frisch berechneten
  const db = offen(datei);
  db.exec("BEGIN");
  const frisch = berechneStand(liesEntscheidungen(db).inhalt);
  db.exec("ROLLBACK"); db.close();
  assert.equal(frisch.gesamt, d.stand.gesamt);
  // nie überschrieben, Name nur im Datenordner
  assert.throws(() => kontenExport(ordner, { passphrase: PW, datei: "konten-export-test.enc" }), /gibt es schon/);
  assert.throws(() => kontenExport(ordner, { passphrase: PW, datei: "../x/konten-export-a.enc" }), /Dateiname/);
  assert.throws(() => kontenExport(ordner, { passphrase: PW, datei: "anderer-name.enc" }), /Dateiname/);
  assert.deepEqual(exportDateien(ordner), ["konten-export-test.enc"], "keine Reste");
  assert.deepEqual(fs.readdirSync(ordner).filter((n) => n.endsWith(".entsteht")), []);
  ohneGeheimnisse(JSON.stringify(b), "Exportbericht", ordner);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Rückweg und Import

test("Kreis: zurueck (Trockenlauf, Echtlauf, veralteter Export), dann Import: Sperrliste, Sperre, Gerd, Klassenlehrkraft, Rechte, Stand gleich, Datei weg", async () => {
  const { ordner, datei } = await bereite();
  stichtagSetzen(datei, "mathe", "2026-12-10T00:00:00.000Z");
  const b = kontenExport(ordner, { passphrase: PW, datei: "konten-export-a.enc", jetzt: JETZT });
  const vorExport = sperrliste(datei);
  assert.ok(vorExport.length >= 5);
  const fachVorher = fachHashVon(datei);
  const antworten = ladeExport(path.join(ordner, b.datei), PW).stand;

  // Trockenlauf: Datei unverändert, Konto bleibt, nichts geschrieben
  const t = await kontenZurueck(ordner, { passphrase: PW, exportDatei: "konten-export-a.enc" });
  assert.equal(t.trocken, true);
  assert.ok(t.tabellen >= 10 && t.zeilen > 0);
  assert.equal(t.export.stand.gesamt, antworten.gesamt);
  assert.ok(hatKonto(datei));
  assert.equal(await fehlerCode(() => kontenZurueck(ordner, { passphrase: PW + "x", exportDatei: "konten-export-a.enc" })), "passphrase");

  // Echtlauf mit offener Verbindung: Stillstand fehlt
  const offenDb = offen(datei);
  offenDb.prepare("SELECT count(*) FROM sqlite_master").get();
  assert.equal(await fehlerCode(() => kontenZurueck(ordner, { passphrase: PW, exportDatei: "konten-export-a.enc", ausfuehren: true, wartenMs: 150 })), "laeuft");
  offenDb.close();
  assert.ok(hatKonto(datei));

  // veralteter Export: eine Entscheidung nach dem Export (ein weiteres Recht) verhindert das Entfernen
  { const db = offen(datei); db.prepare("INSERT INTO konto__recht (person_id, recht, vergeben_von, vergeben_am) VALUES (?, 'ansicht-admin', 'werkzeug', ?)").run(personVon(datei, "mathe", "t1")!, JETZT); db.close(); }
  assert.equal(await fehlerCode(() => kontenZurueck(ordner, { passphrase: PW, exportDatei: "konten-export-a.enc", ausfuehren: true, ohneSicherung: true })), "export-alt");
  assert.ok(hatKonto(datei), "nichts entfernt");
  { const db = offen(datei); db.prepare("DELETE FROM konto__recht WHERE recht = 'ansicht-admin'").run(); db.close(); }

  // Echtlauf: Sitzungen gesperrter Personen weg, Schema weg, Fach-Tabellen gleich (und eine Sicherung angelegt), Export und Protokoll bleiben
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__sessions WHERE user_id = 'm2'"), 1);
  const z = await kontenZurueck(ordner, { passphrase: PW, exportDatei: "konten-export-a.enc", ausfuehren: true });
  assert.equal(z.trocken, false);
  assert.ok(z.sicherung && fs.existsSync(z.sicherung));
  assert.equal(hatKonto(datei), false);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__sessions WHERE user_id = 'm2'"), 0);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM physik__sessions WHERE user_id = 'p2'"), 0);
  assert.ok(exportDateien(ordner).includes("konten-export-a.enc"));
  assert.ok(liesProtokoll(ordner), "Löschprotokoll bleibt");
  const fachNachher = fachHashVon(datei);
  // einzige erlaubte Änderung der Fach-Tabellen: die gelöschten Sitzungen von Ben
  assert.equal(fachNachher.tabellen, fachVorher.tabellen);
  assert.equal(fachNachher.zeilen, fachVorher.zeilen - 2);
  await assert.rejects(() => kontenZurueck(ordner, { passphrase: PW, ausfuehren: true }), /kein Konto-Schema/, "ohne Schema: keine Aktion");

  // Import: trocken, dann echt
  const tr = await kontenImport(ordner, { datei: "konten-export-a.enc", passphrase: PW, trocken: true });
  assert.equal(tr.trocken, true);
  assert.equal(tr.standGleich, true);
  assert.equal(hatKonto(datei), false, "Trockenlauf legt kein Schema an");
  assert.ok(exportDateien(ordner).includes("konten-export-a.enc"));
  assert.equal(await fehlerCode(() => kontenImport(ordner, { datei: "konten-export-a.enc", passphrase: "falsch-falsch-falsch-x" })), "passphrase");

  const im = await kontenImport(ordner, { datei: "konten-export-a.enc", passphrase: PW, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(im.trocken, false);
  assert.equal(im.salz, "ersetzt", "neues Schema, neues Salz");
  assert.equal(im.standGleich, true, `Abweichungen: ${im.abweichendeAbschnitte.join(",")}`);
  assert.equal(im.dateiGeloescht, true);
  assert.deepEqual(exportDateien(ordner), []);
  assert.equal(im.personen.nichtGefunden, 0);
  assert.deepEqual(sperrliste(datei), vorExport, "Sperrliste mit den Sperrmarken des gelöschten Kindes wiederhergestellt");
  assert.equal(im.einschaltstichtage, 1);
  assert.equal(lesen<{ value: string }>(datei, "SELECT value FROM konto__meta WHERE key = 'einschaltstichtag:mathe'")[0].value, "2026-12-10T00:00:00.000Z");
  assert.equal(lesen<{ state: string }>(datei, "SELECT state FROM konto__person WHERE id = ?", personVon(datei, "mathe", "m2")!)[0].state, "gesperrt");
  assert.equal(personVon(datei, "mathe", "m2"), personVon(datei, "physik", "p2"));
  assert.equal(personVon(datei, "mathe", "m20"), personVon(datei, "physik", "p20"), "manuelle Verknüpfung");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__klassenlehrkraft WHERE id = 'kl1' AND person_id = ?", personVon(datei, "mathe", "t1")!), 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__klassenlehrkraft_kind WHERE id = 'kk1' AND kind_person_id = ?", personVon(datei, "mathe", "m3")!), 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__recht WHERE recht = 'schulzahlen'"), 1);
  assert.ok(zahl(datei, "SELECT count(*) AS n FROM konto__abmeldung") >= 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__audit WHERE art LIKE 'fach-person-geloescht'"), 0, "Audit wird nicht zurückgespielt");
  const pr = (() => { const db = offen(datei); try { return pruefeKonten(db, { ordner }); } finally { db.close(); } })();
  assert.equal(pr.ok, true, JSON.stringify(pr.fehler));
  ohneGeheimnisse(JSON.stringify(im), "Importbericht", ordner);
  ohneGeheimnisse(JSON.stringify(z), "Zurueck-Bericht", ordner);
});

test("Rückweg ohne vorhandenen Export: schreibt ihn im selben Lauf, liest ihn zurück; Import nach konten-verknuepfen führt Gerd zusammen und ersetzt das Salz", async () => {
  const { ordner, datei } = await bereite();
  const vorExport = sperrliste(datei);
  const salzVorher = lesen<{ value: string }>(datei, "SELECT value FROM konto__meta WHERE key = 'sperr_salz'")[0].value;
  // ohne Export und ohne --ausfuehren: Trockenlauf, schreibt keine Exportdatei
  const t = await kontenZurueck(ordner, { passphrase: PW });
  assert.equal(t.trocken, true);
  assert.deepEqual(exportDateien(ordner), []);
  const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  assert.equal(z.export.neuGeschrieben, true);
  const name = exportDateien(ordner);
  assert.equal(name.length, 1);
  assert.equal(name[0], z.export.datei);
  assert.equal(ladeExport(path.join(ordner, name[0]), PW).stand.gesamt, z.export.stand.gesamt);
  assert.equal(hatKonto(datei), false);

  // Wiedereinschalten in der Reihenfolge „erst verknüpfen“: Gerd hängt dann an zwei Personen, Ben ist wieder aktiv
  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: "2026-12-15T09:00:00.000Z", ohneSicherung: true });
  assert.notEqual(personVon(datei, "mathe", "m20"), personVon(datei, "physik", "p20"));
  assert.equal(lesen<{ state: string }>(datei, "SELECT state FROM konto__person WHERE id = ?", personVon(datei, "mathe", "m2")!)[0].state, "aktiv");
  const im = await kontenImport(ordner, { datei: name[0], passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(im.salz, "ersetzt");
  assert.ok(im.personen.zusammengefuehrt >= 1);
  assert.equal(im.personen.neuAngelegt, 0);
  assert.equal(im.standGleich, true, `Abweichungen: ${im.abweichendeAbschnitte.join(",")}`);
  assert.equal(personVon(datei, "mathe", "m20"), personVon(datei, "physik", "p20"));
  assert.equal(lesen<{ state: string }>(datei, "SELECT state FROM konto__person WHERE id = ?", personVon(datei, "mathe", "m2")!)[0].state, "gesperrt");
  // Sperrliste: gleiche Paare wie vor dem Export (Hashes mit dem alten Salz neu gerechnet)
  assert.deepEqual(sperrliste(datei), vorExport);
  const db = offen(datei);
  assert.equal(sperrSalz(db), salzVorher);
  // jede Zeile mit Klartext hat einen Hash, der zum Salz passt
  for (const r of db.prepare("SELECT fach_a, schluessel_a, hash_a FROM konto__verknuepfung_vorschlag WHERE schluessel_a IS NOT NULL").all() as { fach_a: string; schluessel_a: string; hash_a: string }[])
    assert.equal(r.hash_a, schluesselHash(salzVorher, r.fach_a, r.schluessel_a));
  db.close();
});

/** Start eines Fach-Workers mit eingeschalteter Schicht: legt er das Konto-Schema an? */
function startMitSchicht(datei: string): { angelegt: boolean; zeilen: string[] } {
  const db = new FachDatabase(datei, "mathe");
  const zeilen: string[] = [];
  try {
    return { angelegt: ensureKontoSchema(db, { KONTO_SCHICHT: "an", FAECHER: FAECHER4.join(",") }, (z) => zeilen.push(z)), zeilen };
  } finally {
    db.close();
  }
}

test("Rückweg-Sperre: Echtlauf mit KONTO_SCHICHT=an verweigert; danach legt ein Start mit Schicht kein leeres Schema an, bis der Import es tut", async () => {
  const { ordner, datei } = await bereite();
  const salzVorher = lesen<{ value: string }>(datei, "SELECT value FROM konto__meta WHERE key = 'sperr_salz'")[0].value;
  assert.equal(await fehlerCode(() => kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, env: { KONTO_SCHICHT: " AN " } })), "schicht-an");
  assert.equal(hatKonto(datei), true, "nichts entfernt");
  const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT, env: { KONTO_SCHICHT: "aus" } });
  assert.equal(hatKonto(datei), false);
  { const db = offen(datei); assert.equal(rueckwegMarke(db), JETZT); db.close(); }
  // Neustart mit eingeschalteter Schicht (Fehler in der .env): kein leeres Schema, kein neues Salz, eine Zeile im Protokoll
  const start = startMitSchicht(datei);
  assert.equal(start.angelegt, false);
  assert.equal(hatKonto(datei), false);
  assert.match(start.zeilen.join(" "), /Rückweg/);
  // der Import legt das Schema an und hebt die Sperre in derselben Transaktion auf
  const im = await kontenImport(ordner, { datei: z.export.datei!, passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(im.personen.konflikte, 0);
  assert.equal(hatKonto(datei), true);
  { const db = offen(datei); assert.equal(sperrSalz(db), salzVorher, "das Salz aus der Datei"); db.close(); }
  { const db = offen(datei); assert.equal(rueckwegMarke(db), null); db.close(); }
  assert.equal(startMitSchicht(datei).angelegt, true);
});

test("Rückweg-Sperre: ein gescheiterter Import lässt sie stehen; konten-rueckweg-aufheben ist der bewusste Neubeginn", async () => {
  const { ordner, datei } = await bereite();
  await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT, env: {} });
  await assert.rejects(() => kontenImport(ordner, { datei: "gibt-es-nicht.enc", passphrase: PW, ohneSicherung: true }));
  { const db = offen(datei); assert.equal(rueckwegMarke(db), JETZT); db.close(); }
  assert.equal(kontenRueckwegAufheben(ordner), JETZT);
  assert.equal(kontenRueckwegAufheben(ordner), null, "zweiter Aufruf: nichts mehr da");
  assert.equal(startMitSchicht(datei).angelegt, true, "danach ein leeres Konto");
});

test("Import: Widerspruch zur Sperrliste bricht ab (nichts geändert), mit --widersprueche-hinnehmen läuft er und zählt; fremdes Salz mit Sperrmarken ohne Klartext bricht ab", async () => {
  const { ordner, datei } = await bereite();
  // ein abgelehntes Paar (t2 und p9: Rollenunterschied), dessen Personen danach doch zusammengeführt werden (trotz Sperrliste)
  {
    const db = offen(datei);
    const n = Number(db.prepare("UPDATE konto__verknuepfung_vorschlag SET status = 'abgelehnt', entschieden_von = 'werkzeug', entschieden_am = ? WHERE (user_a = 't2' AND user_b = 'p9') OR (user_a = 'p9' AND user_b = 't2')").run(JETZT).changes);
    assert.equal(n, 1);
    db.close();
  }
  kontenExport(ordner, { passphrase: PW, datei: "konten-export-w.enc", jetzt: JETZT });
  {
    const db = offen(datei);
    zusammenfuehren(db, personVon(datei, "mathe", "t2")!, personVon(datei, "physik", "p9")!, { jetzt: SPAETER, trotzSperrliste: true, rollenAusnahme: true });
    db.close();
  }
  const vorher = zahl(datei, "SELECT count(*) AS n FROM konto__person");
  assert.equal(await fehlerCode(() => kontenImport(ordner, { datei: "konten-export-w.enc", passphrase: PW, ohneSicherung: true })), "widerspruch");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__person"), vorher);
  assert.ok(exportDateien(ordner).includes("konten-export-w.enc"), "Datei bleibt bei Abbruch");
  const b = await kontenImport(ordner, { datei: "konten-export-w.enc", passphrase: PW, ohneSicherung: true, widerspruecheHinnehmen: true, behalten: true });
  assert.equal(b.vorschlaege.widersprueche, 1);
  assert.equal(b.dateiGeloescht, false);
  assert.ok(exportDateien(ordner).includes("konten-export-w.enc"));

  // Salz: Schema neu (neues Salz), eine Sperrmarke ohne Klartext mit dem neuen Salz: die Hashes der Datei ließen sich nicht mehr vergleichen
  await kontenZurueck(ordner, { passphrase: PW, exportDatei: "konten-export-w.enc", ausfuehren: true, ohneSicherung: true }).catch((e) => { assert.ok(e instanceof KontoFehler); });
  if (hatKonto(datei)) { // der Export war nach dem Hinnehmen nicht mehr aktuell: neuen schreiben und entfernen
    await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true });
  }
  assert.equal(hatKonto(datei), false);
  {
    const db = offen(datei);
    inTransaktion(db, () => kontoSchemaInTransaktion(db));
    db.prepare("INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, user_a, schluessel_a, fach_b, user_b, schluessel_b, grund, status, entschieden_von, entschieden_am, hash_a, hash_b, verfaellt_am) VALUES ('x1', ?, 'physik', NULL, NULL, 'mathe', 'm1', 'u:U1', 'getrennt', 'getrennt', 'loeschkette', ?, 'aa', 'bb', '2027-06-01T00:00:00.000Z')").run(JETZT, JETZT);
    db.close();
  }
  assert.equal(await fehlerCode(() => kontenImport(ordner, { datei: "konten-export-w.enc", passphrase: PW, ohneSicherung: true, behalten: true })), "salz");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__person"), 0, "nichts geändert");
  // die Meldung nennt den Ausweg; ausdrücklich verworfen läuft der Import, die Zahl steht im Bericht
  await assert.rejects(() => kontenImport(ordner, { datei: "konten-export-w.enc", passphrase: PW, ohneSicherung: true, trocken: true }), /--sperrmarken-verlieren/);
  const tr = await kontenImport(ordner, { datei: "konten-export-w.enc", passphrase: PW, trocken: true, sperrmarkenVerlieren: true });
  assert.equal(tr.vorschlaege.sperrmarkenVerloren, 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE id = 'x1'"), 1, "Trockenlauf ändert nichts");
  const ok = await kontenImport(ordner, { datei: "konten-export-w.enc", passphrase: PW, ohneSicherung: true, sperrmarkenVerlieren: true, behalten: true });
  assert.equal(ok.salz, "ersetzt");
  assert.equal(ok.vorschlaege.sperrmarkenVerloren, 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE id = 'x1'"), 0, "die Marke ohne Klartext ist weg");
  ohneGeheimnisse(JSON.stringify(ok), "Importbericht", ordner);
});

test("Import: Dateien nur im Datenordner, falsche Datei, Schema-Version aus der Zukunft", async () => {
  const { ordner } = await bereite();
  await assert.rejects(() => kontenImport(ordner, { datei: "../außerhalb.enc", passphrase: PW, trocken: true }), /Datenordner/);
  fs.writeFileSync(path.join(ordner, "konten-export-leer.enc"), "nix");
  assert.equal(await fehlerCode(() => kontenImport(ordner, { datei: "konten-export-leer.enc", passphrase: PW, trocken: true })), "export");
  // Dokument mit zu neuem Schema: gültig verschlüsselt, aber nicht lesbar für diesen Code
  const b = kontenExport(ordner, { passphrase: PW, datei: "konten-export-neu.enc", jetzt: JETZT });
  const d = ladeExport(path.join(ordner, b.datei), PW);
  d.meta.schemaVersion = 99;
  fs.writeFileSync(path.join(ordner, "konten-export-zukunft.enc"), verschluessle(Buffer.from(JSON.stringify(d)), PW));
  assert.equal(await fehlerCode(() => kontenImport(ordner, { datei: "konten-export-zukunft.enc", passphrase: PW, trocken: true })), "export");
});

/** Export, Rückweg ohne Schema, dann (wie nach dem Wiedereinschalten) konten-verknuepfen: Gerd hängt wieder an zwei Personen */
async function rueckwegBisVerknuepfen(): Promise<{ ordner: string; datei: string; name: string }> {
  const { ordner, datei } = await bereite();
  const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  const name = z.export.datei!;
  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: "2026-12-15T09:00:00.000Z", ohneSicherung: true });
  assert.notEqual(personVon(datei, "mathe", "m20"), personVon(datei, "physik", "p20"));
  return { ordner, datei, name };
}

test("Import: ein Konflikt (fremdes Einzelkind-Recht) hält die Datei fest und wird ohne Bestätigung nicht zusammengeführt; nach der Korrektur klappt der zweite Versuch und die Datei geht", async () => {
  const { ordner, datei, name } = await rueckwegBisVerknuepfen();
  // nach dem Wiedereinschalten ist ein Einzelkind-Recht für Gerds Physik-Person entstanden, das NICHT aus der Datei stammt
  const lena = personVon(datei, "mathe", "t1")!;
  const gerdP = personVon(datei, "physik", "p20")!;
  { const db = offen(datei); db.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, begruendung, gesetzt_am, bestaetigt_von, kind_name) VALUES ('neu-kk', ?, ?, 2026, 'aktiv', 'Nachhilfe', ?, ?, NULL)").run(lena, gerdP, "2026-12-15T09:30:00.000Z", lena); db.close(); }

  const t = await kontenImport(ordner, { datei: name, passphrase: PW, trocken: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.ok(t.behaltenGruende.some((g) => /Konflikt/.test(g)), "der Trockenlauf sagt voraus, dass die Datei bleibt");
  const b = await kontenImport(ordner, { datei: name, passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(b.personen.konflikte, 1);
  assert.equal(b.personen.konfliktCodes.kinderrechte, 1, JSON.stringify(b.personen.konfliktCodes));
  assert.notEqual(personVon(datei, "mathe", "m20"), personVon(datei, "physik", "p20"), "ohne Bestätigung nicht zusammengeführt");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__klassenlehrkraft_kind WHERE id = 'neu-kk' AND kind_person_id = ?", gerdP), 1, "das Recht bleibt bei seiner Person");
  assert.equal(b.dateiGeloescht, false);
  assert.ok(b.behaltenGruende.some((g) => /1 Konflikt\(e\).*kinderrechte: 1/.test(g)), b.behaltenGruende.join(" | "));
  assert.deepEqual(exportDateien(ordner), [name], "die Datei bleibt liegen");
  ohneGeheimnisse(JSON.stringify(b), "Importbericht", ordner);

  // zweiter Versuch nach der Korrektur (das fremde Recht entfernt): alles zurückgespielt, die Datei geht
  { const db = offen(datei); db.prepare("DELETE FROM konto__klassenlehrkraft_kind WHERE id = 'neu-kk'").run(); db.close(); }
  const b2 = await kontenImport(ordner, { datei: name, passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T11:00:00.000Z" });
  assert.equal(b2.personen.konflikte, 0);
  assert.equal(personVon(datei, "mathe", "m20"), personVon(datei, "physik", "p20"));
  assert.equal(b2.standGleich, true, `Abweichungen: ${b2.abweichendeAbschnitte.join(",")}`);
  assert.deepEqual(b2.behaltenGruende, []);
  assert.equal(b2.dateiGeloescht, true);
  assert.deepEqual(exportDateien(ordner), []);
});

test("Import: Rechte, die aus der Datei stammen, hindern das Zusammenführen nicht; verworfene Zeilen und ein abweichender Stand halten die Datei fest", async () => {
  // Rechte aus der Datei: Gerd bekommt ein Einzelkind-Recht, es steht im Export; beim Import hängt es schon an der alten Person
  {
    const { ordner, datei, name } = await rueckwegBisVerknuepfen();
    // die Zeile des Rechts liegt vor dem Import schon im Konto (zweiter Versuch nach einem teilweisen ersten Lauf), mit der id aus der Datei
    const d = ladeExport(path.join(ordner, name), PW);
    const lena = personVon(datei, "mathe", "t1")!;
    const gerdP = personVon(datei, "physik", "p20")!;
    const idKk = d.klassenlehrkraftKind[0].id; // das Recht kk1 aus bereite(): gehört Carla, steht aber in der Datei
    { const db = offen(datei); db.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, begruendung, gesetzt_am, bestaetigt_von, kind_name) VALUES (?, ?, ?, 2026, 'aktiv', 'Nachhilfe', ?, ?, NULL)").run(idKk, lena, gerdP, "2026-12-15T09:30:00.000Z", lena); db.close(); }
    const b = await kontenImport(ordner, { datei: name, passphrase: PW, ohneSicherung: true, behalten: true, jetzt: "2026-12-15T10:00:00.000Z" });
    assert.equal(b.personen.konflikte, 0, JSON.stringify(b.personen.konfliktCodes));
    assert.equal(personVon(datei, "mathe", "m20"), personVon(datei, "physik", "p20"), "ein Recht aus der Datei zählt nicht als fremd");
  }
  // verworfene Zeilen: die Fach-Personen der Klassenlehrkraft sind nach der Wiederherstellung weg
  {
    const { ordner, datei } = await bereite();
    const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
    { const db = offen(datei); db.prepare("DELETE FROM mathe__users WHERE id = 't1'").run(); db.prepare("DELETE FROM physik__users WHERE id = 'pt1'").run(); db.close(); }
    const b = await kontenImport(ordner, { datei: z.export.datei!, passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
    assert.ok(b.klassenlehrkraft.verworfen >= 1, JSON.stringify(b.klassenlehrkraft));
    assert.equal(b.dateiGeloescht, false);
    assert.ok(b.behaltenGruende.some((g) => /nicht übernommen/.test(g)), b.behaltenGruende.join(" | "));
    assert.ok(b.behaltenGruende.some((g) => /Stand weicht von der Datei ab/.test(g)));
    assert.deepEqual(exportDateien(ordner), [z.export.datei]);
    ohneGeheimnisse(JSON.stringify(b), "Importbericht", ordner);
  }
  // --behalten ohne Rest: Datei bleibt, keine Gründe
  {
    const { ordner } = await bereite();
    const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
    const b = await kontenImport(ordner, { datei: z.export.datei!, passphrase: PW, ohneSicherung: true, behalten: true, jetzt: "2026-12-15T10:00:00.000Z" });
    assert.deepEqual(b.behaltenGruende, []);
    assert.equal(b.dateiGeloescht, false);
  }
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Löschprotokoll wieder anwenden

test("Wiederanwenden: nach der Wiederherstellung wird erneut gelöscht und gesperrt; Treffer nur über Schlüssel bleiben, wiederholbar", async () => {
  const { ordner, datei } = fixture();
  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: JETZT, ohneSicherung: true });
  // Stand der Wiederherstellung: Gesamtdatei vor den Ereignissen
  { const db = offen(datei); db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); db.close(); }
  const vor = path.join(ordner, "vor.sqlite");
  fs.copyFileSync(datei, vor);
  // Ereignisse: m5 (CSV-Kind, nur Griff) und m3 (mit Schlüssel) gelöscht, Ben gesperrt
  const db = offen(datei);
  for (const id of ["m5", "m3"]) {
    loescheKontoSpuren(db, "mathe", id, { jetzt: JETZT, ordner, protokollArt: "kind-geloescht" }).schreibeProtokoll();
    db.prepare("DELETE FROM mathe__users WHERE id = ?").run(id);
  }
  db.close();
  const { kontenSperren } = await import("../merge/konten-betrieb.ts");
  kontenSperren(ordner, "mathe:m2", { jetzt: "2026-12-14T11:00:00.000Z" });
  { const d2 = offen(datei); d2.exec("PRAGMA wal_checkpoint(TRUNCATE)"); d2.close(); }
  const protokoll = liesProtokoll(ordner)!;
  assert.equal(protokoll.eintraege.length >= 3, true);
  ohneGeheimnisse(fs.readFileSync(path.join(ordner, ".konten-loeschprotokoll"), "utf8"), "Löschprotokoll", ordner);

  // Wiederherstellung: Datei zurück; m3 hat sich inzwischen mit neuer users.id angemeldet (gleiche iserv_uuid)
  fs.rmSync(`${datei}-wal`, { force: true }); fs.rmSync(`${datei}-shm`, { force: true });
  fs.copyFileSync(vor, datei);
  { const d3 = offen(datei, false); d3.prepare("UPDATE mathe__users SET id = 'm3neu' WHERE id = 'm3'").run(); d3.close(); }
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__users WHERE id IN ('m5', 'm3neu')"), 2);

  const t = await kontenWiederanwenden(ordner, { jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(t.trocken, true);
  assert.equal(t.geloescht.gesamt, 1, "m5 (Griff); m3neu nur über den Schlüssel");
  assert.equal(t.nurSchluesselNichtGeloescht, 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__users WHERE id = 'm5'"), 1, "Trockenlauf ändert nichts");
  assert.equal(lesen<{ state: string }>(datei, "SELECT state FROM konto__person WHERE id = ?", personVon(datei, "mathe", "m2")!)[0].state, "aktiv");

  const b = await kontenWiederanwenden(ordner, { ausfuehren: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(b.trocken, false);
  assert.ok(b.sicherung && fs.existsSync(b.sicherung));
  assert.equal(b.geloescht.gesamt, 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__users WHERE id = 'm5'"), 0);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__users WHERE id = 'm3neu'"), 1, "Treffer nur über den Schlüssel bleibt");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__zuordnung WHERE user_id = 'm5'"), 0, "Konto-Spuren mit gelöscht");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__results WHERE user_id = 'm5'"), 1, "Ergebnisse ohne Fremdschlüssel bleiben (wie deleteStudent in diesem Fixture)");
  assert.equal(b.gesperrt.personen, 1);
  assert.equal(lesen<{ state: string }>(datei, "SELECT state FROM konto__person WHERE id = ?", personVon(datei, "mathe", "m2")!)[0].state, "gesperrt");
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM konto__abmeldung"), 1);
  // das Protokoll bleibt, wie es war
  assert.equal(liesProtokoll(ordner)!.eintraege.length, protokoll.eintraege.length);
  // wiederholbar: nichts mehr zu tun
  const w = await kontenWiederanwenden(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: "2026-12-15T10:05:00.000Z" });
  assert.equal(w.geloescht.gesamt, 0);
  assert.equal(w.gesperrt.personen, 0);
  // ausdrücklich über den Schlüssel
  const s = await kontenWiederanwenden(ordner, { ausfuehren: true, auchSchluessel: true, ohneSicherung: true, jetzt: "2026-12-15T10:10:00.000Z" });
  assert.equal(s.geloescht.gesamt, 1);
  assert.equal(s.geloescht.ueberSchluessel, 1);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__users WHERE id = 'm3neu'"), 0);
  // Hashes im Protokoll beziehen sich auf (Fach, users.id): ein anderes Kind mit anderer id bleibt unberührt
  assert.ok(zahl(datei, "SELECT count(*) AS n FROM mathe__users WHERE id = 'm1'") === 1);
  void protokollHash;
});

test("Wiederanwenden: entsperrt nach gesperrt gilt, gesperrt in einem Fach sperrt die Person; ohne Protokoll nichts zu tun", async () => {
  const { ordner, datei } = fixture();
  const leer = await kontenWiederanwenden(ordner, {});
  assert.equal(leer.protokoll.vorhanden, false);
  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: JETZT, ohneSicherung: true });
  const { kontenSperren, kontenEntsperren } = await import("../merge/konten-betrieb.ts");
  kontenSperren(ordner, "mathe:m2", { jetzt: "2026-12-14T11:00:00.000Z" });
  kontenEntsperren(ordner, "mathe:m2", { jetzt: "2026-12-14T12:00:00.000Z" });
  kontenSperren(ordner, "mathe:t1", { jetzt: "2026-12-14T11:00:00.000Z" });
  // Wiederherstellung auf den Stand vor Sperren: Konto ohne Sperre, Marken weg
  { const db = offen(datei); db.exec("UPDATE konto__person SET state = 'aktiv'; DELETE FROM konto__abmeldung"); db.close(); }
  const b = await kontenWiederanwenden(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(b.gesperrt.personen, 1, "Lena (t1) bleibt gesperrt, Ben ist zuletzt entsperrt");
  assert.equal(lesen<{ state: string }>(datei, "SELECT state FROM konto__person WHERE id = ?", personVon(datei, "physik", "pt1")!)[0].state, "gesperrt");
  assert.equal(lesen<{ state: string }>(datei, "SELECT state FROM konto__person WHERE id = ?", personVon(datei, "mathe", "m2")!)[0].state, "aktiv");
  assert.ok(zahl(datei, "SELECT count(*) AS n FROM konto__abmeldung WHERE person_id = ?", personVon(datei, "mathe", "m2")!) === 1, "Abmelde-Marke von Ben bleibt (Sitzungen vor der Sperre gelten nicht mehr)");
});

/** Ben (m2 und p2, eine Person) wird in Mathe gelöscht; die Wiederherstellung bringt ihn zurück, er hat sich mit neuer users.id angemeldet (gleiche Schlüssel) */
async function benNachWiederherstellung(art: "kind-geloescht" | "person-geloescht") {
  const { ordner, datei } = fixture();
  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: JETZT, ohneSicherung: true });
  { const db = offen(datei); db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); db.close(); }
  const vor = path.join(ordner, "vor.sqlite");
  fs.copyFileSync(datei, vor);
  const db = offen(datei);
  loescheKontoSpuren(db, "mathe", "m2", { jetzt: JETZT, ordner, protokollArt: art, ohneSperrmarken: art === "person-geloescht" }).schreibeProtokoll();
  db.prepare("DELETE FROM mathe__users WHERE id = 'm2'").run();
  db.close();
  { const d = offen(datei); d.exec("PRAGMA wal_checkpoint(TRUNCATE)"); d.close(); }
  fs.rmSync(`${datei}-wal`, { force: true }); fs.rmSync(`${datei}-shm`, { force: true });
  fs.copyFileSync(vor, datei);
  { // neue users.id, das Konto kennt sie schon (die Anmeldung hat die Zuordnung auf die neue id gelegt)
    const d = offen(datei, false);
    d.prepare("UPDATE mathe__users SET id = 'm2neu' WHERE id = 'm2'").run();
    d.prepare("UPDATE konto__zuordnung SET user_id = 'm2neu' WHERE fach = 'mathe' AND user_id = 'm2'").run();
    d.prepare("UPDATE konto__identitaet SET user_id = 'm2neu' WHERE fach = 'mathe' AND user_id = 'm2'").run();
    d.close();
  }
  return { ordner, datei };
}

test("Wiederanwenden: Treffer nur über Schlüssel behält die Art der Löschung: person-geloescht legt keine Sperrmarken an, kind-geloescht schon", async () => {
  const marken = (datei: string) => zahl(datei, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status = 'getrennt'");
  for (const art of ["person-geloescht", "kind-geloescht"] as const) {
    const { ordner, datei } = await benNachWiederherstellung(art);
    const vorher = marken(datei);
    const nur = await kontenWiederanwenden(ordner, { ausfuehren: true, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
    assert.equal(nur.geloescht.gesamt, 0, `${art}: ohne --auch-schluessel bleibt der Treffer nur über den Schlüssel`);
    assert.equal(nur.nurSchluesselNichtGeloescht, 1);
    const b = await kontenWiederanwenden(ordner, { ausfuehren: true, auchSchluessel: true, ohneSicherung: true, jetzt: "2026-12-15T10:05:00.000Z" });
    assert.equal(b.geloescht.gesamt, 1, art);
    assert.equal(b.geloescht.ueberSchluessel, 1);
    assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__users WHERE id = 'm2neu'"), 0);
    if (art === "person-geloescht") assert.equal(marken(datei), vorher, "ganz gelöscht: keine Sperrmarke gegen Bens Physik-Person");
    else assert.ok(marken(datei) > vorher, "ein gelöschtes Kind: Sperrmarke gegen die anderen Fach-Personen");
  }
});

test("Löschprotokoll: wirksamerStand ist aus derselben Auswertung abgeleitet wie das Wiederanwenden (spurenJeHash), auch bei Abmeldung nach Freigabe", () => {
  const eintraege = [
    { zeit: "2026-12-01T10:00:00.000Z", art: "gesperrt" as const, hashes: ["a", "b"] },
    { zeit: "2026-12-02T10:00:00.000Z", art: "entsperrt" as const, hashes: ["a"] },
    { zeit: "2026-12-03T10:00:00.000Z", art: "abmeldung" as const, hashes: ["a", "b", "c"] },
    { zeit: "2026-12-04T10:00:00.000Z", art: "person-geloescht" as const, hashes: ["d"] },
    { zeit: "2026-12-05T10:00:00.000Z", art: "gesperrt" as const, hashes: ["d"] },
  ];
  const p = { salz: "s".repeat(32), eintraege };
  const spuren = spurenJeHash(p);
  assert.equal(spuren.get("a")!.sperre!.art, "entsperrt", "die Abmeldung verdeckt die Freigabe nicht");
  assert.equal(spuren.get("a")!.marke, "2026-12-03T10:00:00.000Z");
  assert.equal(spuren.get("d")!.geloescht!.art, "person-geloescht");
  const stand = wirksamerStand(p);
  assert.equal(stand.get("a")!.art, "entsperrt");
  assert.deepEqual(stand.get("b"), { art: "gesperrt", zeit: "2026-12-03T10:00:00.000Z" });
  assert.deepEqual(stand.get("c"), { art: "abmeldung", zeit: "2026-12-03T10:00:00.000Z" });
  assert.deepEqual(stand.get("d"), { art: "person-geloescht", zeit: "2026-12-04T10:00:00.000Z" });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Aufruf über merici-daten

const cli = (ordner: string, args: string[], eingabe?: string) =>
  spawnSync(TSX, [CLI, ...args, "--ordner", ordner], { encoding: "utf8", input: eingabe, env: { ...process.env, NODE_NO_WARNINGS: "1" } });

test("CLI: konten-export, -zurueck, -import mit --passphrase-stdin; ohne Passphrase Fehler; Ausgabe ohne Testdaten; Passphrase nie in der Ausgabe", async () => {
  const { ordner, datei } = await bereite();
  const ohne = cli(ordner, ["konten-export"]);
  assert.notEqual(ohne.status, 0);
  assert.match(ohne.stderr, /Keine Passphrase/);
  const kurz = cli(ordner, ["konten-export", "--passphrase-stdin"], "kurz\n");
  assert.equal(kurz.status, 3, kurz.stderr);
  const e = cli(ordner, ["konten-export", "--passphrase-stdin", "--datei", "konten-export-cli.enc"], `${PW}\n`);
  assert.equal(e.status, 0, e.stderr);
  assert.match(e.stdout, /Export geschrieben: konten-export-cli.enc/);
  ohneGeheimnisse(e.stdout + e.stderr, "Ausgabe von konten-export", ordner);
  assert.ok(!(e.stdout + e.stderr).includes(PW));

  const t = cli(ordner, ["konten-zurueck", "--export", "konten-export-cli.enc", "--passphrase-stdin"], `${PW}\n`);
  assert.equal(t.status, 0, t.stderr);
  assert.match(t.stdout, /Trockenlauf/);
  assert.ok(hatKonto(datei));
  const falsch = cli(ordner, ["konten-zurueck", "--export", "konten-export-cli.enc", "--passphrase-stdin"], "falsche-passphrase-123\n");
  assert.equal(falsch.status, 3);
  const z = cli(ordner, ["konten-zurueck", "--export", "konten-export-cli.enc", "--ausfuehren", "--ohne-sicherung", "--passphrase-stdin"], `${PW}\n`);
  assert.equal(z.status, 0, z.stderr);
  assert.match(z.stdout, /Konto-Schema entfernt/);
  assert.equal(hatKonto(datei), false);
  ohneGeheimnisse(z.stdout + z.stderr, "Ausgabe von konten-zurueck", ordner);

  const tr = cli(ordner, ["konten-import", "--datei", "konten-export-cli.enc", "--trocken", "--passphrase-stdin"], `${PW}\n`);
  assert.equal(tr.status, 0, tr.stderr);
  const i = cli(ordner, ["konten-import", "--datei", "konten-export-cli.enc", "--ohne-sicherung", "--passphrase-stdin"], `${PW}\n`);
  assert.equal(i.status, 0, i.stderr);
  assert.match(i.stdout, /Exportdatei gelöscht/);
  assert.deepEqual(exportDateien(ordner), []);
  ohneGeheimnisse(i.stdout + i.stderr, "Ausgabe von konten-import", ordner);
  const f = cli(ordner, ["konten-import", "--passphrase-stdin"], `${PW}\n`);
  assert.notEqual(f.status, 0);
  const w = cli(ordner, ["konten-wiederanwenden"]);
  assert.equal(w.status, 0, w.stderr);
  assert.match(w.stdout, /Trockenlauf/);
  ohneGeheimnisse(w.stdout + w.stderr, "Ausgabe von konten-wiederanwenden", ordner);
});

test("Schuleinstellungen (Paket 17.3): im Export mit Schlüssel statt Konto-ID, Rückweg lässt Schulname und Ferien der Fächer stehen, Import bringt sie zurück", async () => {
  const { ordner, datei } = await bereite();
  const db = offen(datei);
  db.exec(`CREATE TABLE mathe__app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE mathe__school_holidays (id TEXT PRIMARY KEY, state TEXT NOT NULL, from_date TEXT NOT NULL, to_date TEXT NOT NULL, name TEXT NOT NULL, source TEXT NOT NULL, updated_at TEXT NOT NULL)`);
  db.prepare("INSERT INTO mathe__app_settings (key, value, updated_at) VALUES ('school-name', 'Fach-Schule', ?)").run(T0);
  db.prepare("INSERT INTO mathe__school_holidays (id, state, from_date, to_date, name, source, updated_at) VALUES ('h1', 'NI', '2026-12-23', '2027-01-05', 'Weihnachtsferien', 'builtin', ?)").run(T0);
  const lena = personDerFachPerson(db, "mathe", "t1")!;
  const zeile = db.prepare("INSERT INTO konto__schul_einstellung (schluessel, fach, wert, updated_at, updated_by_person) VALUES (?, ?, ?, ?, ?)");
  zeile.run("schulname", "", JSON.stringify("Schule für alle"), SPAETER, lena);
  zeile.run("mitteilungen-standard", "physik", JSON.stringify({ "neue-aufgabe": false, hausaufgaben: true }), SPAETER, null);
  zeile.run("mitteilungen-standard", "", JSON.stringify({ uebung: true }), SPAETER, null); // nur Kinder-Arten (gelten nicht mehr): nicht im Export
  db.close();

  const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  assert.equal(z.export.zahlen.schulEinstellungen, 2);
  const ex = ladeExport(path.join(ordner, z.export.datei!), PW);
  assert.equal(ex.schulEinstellungen?.length, 2);
  const name = ex.schulEinstellungen!.find((e) => e.schluessel === "schulname")!;
  assert.notEqual(name.updated_by, lena, "nie die Konto-ID");
  assert.match(name.updated_by ?? "", /^[us]:/, "Schlüssel der Person");
  assert.equal(hatKonto(datei), false);
  // Fach-Werte unverändert da: nach dem Rückweg gelten sie wieder
  assert.deepEqual(lesen<{ value: string }>(datei, "SELECT value FROM mathe__app_settings WHERE key = 'school-name'").map((r) => r.value), ["Fach-Schule"]);
  assert.equal(zahl(datei, "SELECT count(*) AS n FROM mathe__school_holidays"), 1);

  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: "2026-12-15T09:00:00.000Z", ohneSicherung: true });
  const im = await kontenImport(ordner, { datei: z.export.datei!, passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(im.schulEinstellungen.geschrieben, 2);
  assert.equal(im.standGleich, true, `Abweichungen: ${im.abweichendeAbschnitte.join(",")}`);
  const zurueck = lesen<{ schluessel: string; fach: string; wert: string; updated_by_person: string | null }>(datei, "SELECT schluessel, fach, wert, updated_by_person FROM konto__schul_einstellung ORDER BY schluessel");
  assert.deepEqual(zurueck.map((r) => [r.schluessel, r.fach, r.wert]), [["mitteilungen-standard", "physik", '{"neue-aufgabe":false}'], ["schulname", "", '"Schule für alle"']]);
  assert.equal(zurueck[1]!.updated_by_person, personVon(datei, "mathe", "t1"), "Person über den Schlüssel wiedergefunden");
});

test("Export ohne Schuleinstellungen: leerer und fehlender Abschnitt ergeben denselben Stand (ältere Exporte bleiben aktuell)", async () => {
  const { ordner } = await bereite();
  const b = kontenExport(ordner, { passphrase: PW, datei: "konten-export-alt.enc", jetzt: JETZT });
  const ex = ladeExport(path.join(ordner, "konten-export-alt.enc"), PW);
  assert.deepEqual(ex.schulEinstellungen, []);
  const ohne = { ...ex };
  delete ohne.schulEinstellungen;
  assert.equal(berechneStand(ohne).gesamt, b.stand.gesamt);
  assert.equal("schulEinstellungen" in b.stand.abschnitte, false);
});

test("Handelnde Person im Protokoll (Paket 18.6): im Export als Schlüssel, „system“ bleibt; eine ältere Datei ohne das Feld hat denselben Stand und lässt sich einspielen", async () => {
  const { ordner, datei } = await bereite();
  const db = offen(datei);
  const lena = personDerFachPerson(db, "mathe", "t1")!;
  kontoAudit(db, "entsperrt", null, { zeit: SPAETER, von: lena });
  kontoAudit(db, "bereinigt", null, { zeit: SPAETER, von: AUDIT_SYSTEM });
  kontoAudit(db, "getrennt", null, { zeit: SPAETER });
  db.close();
  const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  const pfad = path.join(ordner, z.export.datei!);
  const ex = ladeExport(pfad, PW);
  assert.deepEqual(ex.audit.slice(-3).map((a) => [a.art, a.von]), [["entsperrt", "u:U8"], ["bereinigt", "system"], ["getrennt", null]]);
  assert.ok(!JSON.stringify(ex).includes(lena), "nie die Konto-ID");
  // so sah die Datei vor dieser Fassung aus
  const alt = { ...ex, audit: ex.audit.map(({ von: _von, ...rest }) => rest) };
  assert.equal(berechneStand(alt).gesamt, berechneStand(ex).gesamt);
  fs.writeFileSync(path.join(ordner, "konten-export-alt.enc"), verschluessle(Buffer.from(JSON.stringify(alt)), PW), { mode: 0o600 });
  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: "2026-12-15T09:00:00.000Z", ohneSicherung: true });
  const im = await kontenImport(ordner, { datei: "konten-export-alt.enc", passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(im.standGleich, true, `Abweichungen: ${im.abweichendeAbschnitte.join(",")}`);
  const arten = lesen<{ art: string; von_person_id: string | null }>(datei, "SELECT art, von_person_id FROM konto__audit WHERE art = 'konten-import'");
  assert.deepEqual(arten.map((a) => a.von_person_id), ["system"], "der Import selbst läuft automatisch");
});

test("Einstellungen der Personen (Paket 17.5): im Export mit Personen-Bezug statt Konto-ID, ohne Merkzeile; Import bringt sie zurück", async () => {
  const { ordner, datei } = await bereite();
  const db = offen(datei);
  const lena = personDerFachPerson(db, "mathe", "t1")!;
  const zeile = db.prepare("INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, ?, ?, ?)");
  zeile.run(lena, "pad_layout", "", "float", SPAETER);
  zeile.run(lena, "text_font", "physik", "lexend", SPAETER);
  zeile.run(lena, "tours_seen", "", JSON.stringify(["willkommen"]), SPAETER);
  zeile.run(lena, "erstbefuellt", "", SPAETER, SPAETER);
  db.close();

  const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  assert.equal(z.export.zahlen.personEinstellungen, 3);
  const ex = ladeExport(path.join(ordner, z.export.datei!), PW);
  assert.equal(ex.personEinstellungen?.length, 3);
  assert.ok(ex.personEinstellungen!.every((e) => e.person !== lena), "nie die Konto-ID");
  assert.ok(!ex.personEinstellungen!.some((e) => e.schluessel === "erstbefuellt"), "ohne Merkzeile");
  assert.equal(hatKonto(datei), false);

  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: "2026-12-15T09:00:00.000Z", ohneSicherung: true });
  const im = await kontenImport(ordner, { datei: z.export.datei!, passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.equal(im.personEinstellungen.geschrieben, 3);
  assert.equal(im.standGleich, true, `Abweichungen: ${im.abweichendeAbschnitte.join(",")}`);
  const neu = personVon(datei, "mathe", "t1");
  const zurueck = lesen<{ person_id: string; schluessel: string; fach: string; wert: string }>(datei, "SELECT person_id, schluessel, fach, wert FROM konto__person_einstellung WHERE schluessel <> 'nach-import' ORDER BY schluessel");
  assert.deepEqual(zurueck.map((r) => [r.schluessel, r.fach, r.wert]), [["pad_layout", "", "float"], ["text_font", "physik", "lexend"], ["tours_seen", "", '["willkommen"]']]);
  // Merkzeile „nach-import“: die nächste Erstbefüllung vergleicht die Zeilen mit dem jüngeren user_prefs der Fächer (person-einstellung.ts)
  assert.deepEqual(lesen<{ person_id: string; fach: string }>(datei, "SELECT person_id, fach FROM konto__person_einstellung WHERE schluessel = 'nach-import'").map((r) => [r.person_id, r.fach]), [[neu, ""]]);
  assert.ok(zurueck.every((r) => r.person_id === neu), "Person über den Schlüssel wiedergefunden");
});

test("MCP-Schlüssel für alle Fächer (Paket 17.6): nur gültige im Export, die letzte Benutzung zählt nicht zum Stand; Import nur für Fächer mit Rolle", async () => {
  const { ordner, datei } = await bereite();
  const db = offen(datei);
  const lena = personDerFachPerson(db, "mathe", "t1")!;
  db.exec("CREATE TABLE IF NOT EXISTS mathe__user_roles (user_id TEXT NOT NULL, role TEXT NOT NULL, granted_by TEXT, granted_at TEXT NOT NULL, PRIMARY KEY (user_id, role))");
  db.prepare("INSERT OR IGNORE INTO mathe__user_roles (user_id, role, granted_at) VALUES ('t1', 'mcp', ?)").run(SPAETER);
  const zeile = db.prepare("INSERT INTO konto__mcp_schluessel (id, person_id, hash, scopes, faecher, name, created_at, last_used_at, revoked_at) VALUES (?, ?, ?, 'lesen', ?, 'Laptop', ?, ?, ?)");
  const ids = [1, 2, 3].map((n) => `0000000${n}-0000-4000-8000-000000000000`);
  zeile.run(ids[0]!, lena, "a".repeat(64), "mathe", SPAETER, SPAETER, null);
  zeile.run(ids[1]!, lena, "b".repeat(64), "musik", SPAETER, null, null);
  zeile.run(ids[2]!, lena, "c".repeat(64), "mathe", SPAETER, null, SPAETER);
  db.close();

  const z = await kontenZurueck(ordner, { passphrase: PW, ausfuehren: true, ohneSicherung: true, jetzt: JETZT });
  assert.equal(z.export.zahlen.mcpSchluessel, 2, "ohne den widerrufenen");
  const ex = ladeExport(path.join(ordner, z.export.datei!), PW);
  assert.ok(ex.mcpSchluessel!.every((e) => e.person !== lena), "nie die Konto-ID");
  assert.equal(berechneStand({ ...ex, mcpSchluessel: ex.mcpSchluessel!.map((e) => ({ ...e, last_used_at: JETZT })) }).gesamt, ex.stand.gesamt);
  assert.equal(hatKonto(datei), false);

  await kontenVerknuepfen(ordner, { ausfuehren: true, jetzt: "2026-12-15T09:00:00.000Z", ohneSicherung: true });
  const im = await kontenImport(ordner, { datei: z.export.datei!, passphrase: PW, ohneSicherung: true, jetzt: "2026-12-15T10:00:00.000Z" });
  assert.deepEqual([im.mcpSchluessel.geschrieben, im.mcpSchluessel.verworfen], [1, 1], "ohne Rolle „MCP“ im Fach kommt der Schlüssel nicht zurück");
  const da = lesen<{ id: string; person_id: string; faecher: string; last_used_at: string }>(datei, "SELECT id, person_id, faecher, last_used_at FROM konto__mcp_schluessel");
  assert.deepEqual(da.map((r) => [r.id, r.person_id, r.faecher, r.last_used_at]), [[ids[0], personVon(datei, "mathe", "t1"), "mathe", SPAETER]]);
});
