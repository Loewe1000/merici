// Namensraum je Fach (fach-db/praefix.ts, fach-database.ts): Umschreiben von SQL und Verhalten der Verbindung.
// npx tsx --test packages/kern/server/tests/fach-praefix.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { tokenize, umschreiber, MEHRDEUTIG } from "../fach-db/praefix.ts";
import { FachDatabase, istGesamtdatei, markiereGesamtdatei, openFachConnection } from "../fach-db/fach-database.ts";
import { TABELLEN_REGISTER } from "../fach-db/register.ts";

const u = () => umschreiber("mathe", ["users", "classes", "sessions", "results", "meta", "memberships", "results_user", "block_states"]);

test("Tokenizer: Zeichenketten, quotierte Namen, Kommentare und Parameter bleiben ganz", () => {
  const sql = `SELECT 'it''s users' AS x, "users"."id", [classes], \`meta\` -- users\n/* classes */ FROM users WHERE a = :users AND b = ?2 AND c = $x`;
  assert.equal(tokenize(sql).map((t) => t.v).join(""), sql);
  const strs = tokenize(sql).filter((t) => t.t === "str");
  assert.deepEqual(strs.map((t) => t.name), ["it's users"]);
  assert.deepEqual(tokenize(sql).filter((t) => t.t === "param").map((t) => t.v), [":users", "?2", "$x"]);
});

test("Tabellennamen bekommen das Präfix, Spalten, Aliase, Zeichenketten und Parameter nicht", () => {
  const r = u().rewrite("SELECT u.id, users.name, 'users' AS t FROM users u JOIN memberships m ON m.user_id = u.id WHERE u.name = :users -- users");
  assert.equal(r, "SELECT u.id, mathe__users.name, 'users' AS t FROM mathe__users u JOIN mathe__memberships m ON m.user_id = u.id WHERE u.name = :users -- users");
  assert.equal(u().rewrite(`INSERT INTO "users" (id) VALUES (?)`), `INSERT INTO "mathe__users" (id) VALUES (?)`);
  assert.equal(u().rewrite("SELECT count(*) AS results FROM results"), "SELECT count(*) AS results FROM mathe__results");
  assert.equal(u().rewrite("UPDATE classes SET name = ? WHERE id = ?"), "UPDATE mathe__classes SET name = ? WHERE id = ?");
});

test("sessions: Tabelle nur in Tabellenstellung, sonst Spalte", () => {
  const w = u();
  assert.equal(w.rewrite("DELETE FROM sessions WHERE id_hash = ?"), "DELETE FROM mathe__sessions WHERE id_hash = ?");
  assert.equal(w.rewrite("SELECT sessions FROM block_states WHERE sessions > 0"), "SELECT sessions FROM mathe__block_states WHERE sessions > 0");
  assert.equal(w.rewrite("INSERT INTO block_states (user_id, sessions) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET sessions = excluded.sessions"),
    "INSERT INTO mathe__block_states (user_id, sessions) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET sessions = excluded.sessions");
  assert.equal(w.rewrite("CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)"), "CREATE INDEX IF NOT EXISTS mathe__sessions_user ON mathe__sessions(user_id)");
  assert.equal(w.rewrite("SELECT sessions.user_id FROM sessions"), "SELECT mathe__sessions.user_id FROM mathe__sessions");
  assert.equal(w.rewrite("CREATE TABLE IF NOT EXISTS sessions (id TEXT)"), "CREATE TABLE IF NOT EXISTS mathe__sessions (id TEXT)");
});

test("Wächter: nur sessions ist Tabellen- und Spaltenname zugleich", () => {
  assert.deepEqual([...MEHRDEUTIG], ["sessions"]);
});

test("PRAGMA-Formen, sqlite_master und foreign_key_check", () => {
  const w = u();
  assert.equal(w.rewrite("PRAGMA table_info(users)"), "PRAGMA table_info(mathe__users)");
  assert.equal(w.rewrite("PRAGMA table_info('users')"), "PRAGMA table_info('mathe__users')");
  assert.equal(w.rewrite("PRAGMA table_info(sessions)"), "PRAGMA table_info(mathe__sessions)");
  assert.equal(w.rewrite("SELECT 1 AS x FROM pragma_table_info('classes') WHERE name = 'owner_id'"), "SELECT 1 AS x FROM pragma_table_info('mathe__classes') WHERE name = 'owner_id'");
  assert.equal(w.rewrite("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'results'"), "SELECT sql FROM merici_master WHERE type = 'table' AND name = 'results'");
  assert.equal(w.rewrite("SELECT name FROM main.sqlite_master"), "SELECT name FROM merici_master");
  assert.match(w.rewrite("PRAGMA foreign_key_check"), /^SELECT merici_unname\("table"\) AS "table".*pragma_foreign_key_check\(\) WHERE substr\("table", 1, 7\) = 'mathe__'$/);
  assert.equal(w.rewrite("PRAGMA journal_mode = WAL; PRAGMA optimize"), "PRAGMA journal_mode = WAL; PRAGMA optimize");
});

test("Neue Namen werden aus CREATE und RENAME gelernt", () => {
  const w = umschreiber("physik", []);
  assert.equal(w.rewrite("CREATE TABLE reports_new (id TEXT); INSERT INTO reports_new SELECT * FROM reports; ALTER TABLE reports_new RENAME TO reports"),
    "CREATE TABLE physik__reports_new (id TEXT); INSERT INTO physik__reports_new SELECT * FROM physik__reports; ALTER TABLE physik__reports_new RENAME TO physik__reports");
  assert.equal(w.rewrite("SELECT * FROM reports"), "SELECT * FROM physik__reports");
  // RENAME COLUMN lernt keine Tabelle
  const v = umschreiber("physik", ["t"]);
  v.rewrite("ALTER TABLE t RENAME COLUMN a TO b");
  assert.equal(v.namen.has("b"), false);
});

test("unsql und unname entfernen das Präfix", () => {
  const w = u();
  assert.equal(w.unsql('CREATE TABLE "mathe__users" (id TEXT REFERENCES mathe__classes(id))'), 'CREATE TABLE "users" (id TEXT REFERENCES classes(id))');
  assert.equal(w.unname("mathe__users"), "users");
  assert.equal(w.unname("sqlite_autoindex_mathe__users_1"), "sqlite_autoindex_users_1");
  assert.equal(w.unname("physik__users"), "physik__users");
});

test("Register: jeder Name klein, ohne Präfix, merici_meta nicht enthalten", () => {
  for (const n of TABELLEN_REGISTER) assert.match(n, /^[a-z_][a-z0-9_]*$/);
  assert.equal(TABELLEN_REGISTER.includes("merici_meta"), false);
  assert.equal(new Set(TABELLEN_REGISTER).size, TABELLEN_REGISTER.length);
});

function tmp() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), "fach-db-")), "merici.sqlite");
}

test("Zwei Fächer in einer Datei: gleiche Tabellennamen, getrennte Daten, sqlite_master je Fach", () => {
  const file = tmp();
  const prev = process.env.MERICI_LAYOUT;
  process.env.MERICI_LAYOUT = "2";
  try {
    const m = openFachConnection(file, "mathe");
    const p = openFachConnection(file, "physik");
    assert.ok(m instanceof FachDatabase && p instanceof FachDatabase);
    for (const db of [m, p]) db.exec("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT); CREATE INDEX IF NOT EXISTS users_name ON users(name)");
    m.prepare("INSERT INTO users VALUES (?, ?)").run("1", "Mathe-Kind");
    p.prepare("INSERT INTO users VALUES (?, ?)").run("1", "Physik-Kind");
    assert.deepEqual(m.prepare("SELECT name FROM users").all().map((r: any) => r.name), ["Mathe-Kind"]);
    assert.deepEqual(p.prepare("SELECT name FROM users").all().map((r: any) => r.name), ["Physik-Kind"]);
    const master = m.prepare("SELECT type, name, sql FROM sqlite_master ORDER BY name").all() as { type: string; name: string; sql: string }[];
    assert.deepEqual(master.map((r) => r.name), ["sqlite_autoindex_users_1", "users", "users_name"]);
    assert.equal(master[1].sql, "CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT)");
    m.close(); p.close();
    assert.equal(istGesamtdatei(file), true);
    const roh = new DatabaseSync(file, { readOnly: true });
    const tabellen = (roh.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
    roh.close();
    assert.deepEqual(tabellen, ["mathe__users", "merici_meta", "physik__users"]);
    // schreibgeschützte Verbindung (Klassen-Worker): Sicht und Funktionen gehen auch ohne Schreibrecht
    const ro = openFachConnection(file, "physik", { readOnly: true });
    assert.deepEqual(ro.prepare("SELECT name FROM users").all().map((r: any) => r.name), ["Physik-Kind"]);
    assert.equal((ro.prepare("SELECT count(*) AS n FROM sqlite_master").get() as { n: number }).n, 3);
    ro.close();
  } finally {
    if (prev === undefined) delete process.env.MERICI_LAYOUT;
    else process.env.MERICI_LAYOUT = prev;
  }
});

test("Öffnen wartet auf eine gesperrte Datei, statt mit „database is locked“ abzubrechen", async () => {
  const file = tmp();
  const neu = new DatabaseSync(file);
  markiereGesamtdatei(neu);
  neu.close();
  // Ein anderer Prozess hält die Datei gesperrt, meldet sich und gibt sie erst nach 400 ms frei
  const skript = `const { DatabaseSync } = require("node:sqlite"); const d = new DatabaseSync(process.argv[1]);
    d.exec("BEGIN EXCLUSIVE"); console.log("gesperrt"); setTimeout(() => { d.exec("COMMIT"); d.close(); }, 400)`;
  const wege: [string, () => void][] = [
    ["istGesamtdatei", () => assert.equal(istGesamtdatei(file), true)],
    ["FachDatabase", () => new FachDatabase(file, "mathe").close()],
    ["openFachConnection", () => openFachConnection(file, "mathe").close()],
  ];
  for (const [name, oeffnen] of wege) {
    const sperre = spawn(process.execPath, ["-e", skript, file], { stdio: ["ignore", "pipe", "inherit"] });
    const ende = once(sperre, "close");
    await once(sperre.stdout, "data");
    try {
      assert.doesNotThrow(oeffnen, name);
    } finally {
      await ende;
    }
  }
});

test("Alte Datei ohne Marke bleibt beim alten Verhalten (keine Umschreibung)", () => {
  const file = tmp();
  const alt = new DatabaseSync(file);
  alt.exec("CREATE TABLE users (id TEXT)");
  alt.close();
  const db = openFachConnection(file, "mathe");
  assert.equal(db instanceof FachDatabase, false);
  assert.deepEqual(db.prepare("SELECT name FROM sqlite_master").all().map((r: any) => r.name), ["users"]);
  db.close();
});

test("Gesamtdatei mit Tabellen ohne Präfix wird nicht geöffnet", () => {
  const file = tmp();
  const db = new DatabaseSync(file);
  markiereGesamtdatei(db);
  db.exec("CREATE TABLE users (id TEXT)");
  db.close();
  assert.throws(() => openFachConnection(file, "mathe"), /ohne Fach-Präfix/);
});

test("foreign_key_check sieht nur das eigene Fach", () => {
  const file = tmp();
  const prev = process.env.MERICI_LAYOUT;
  process.env.MERICI_LAYOUT = "2";
  try {
    const m = openFachConnection(file, "mathe");
    const p = openFachConnection(file, "physik");
    for (const db of [m, p]) db.exec("PRAGMA foreign_keys = OFF; CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY); CREATE TABLE IF NOT EXISTS memberships (class_id TEXT REFERENCES classes(id))");
    p.prepare("INSERT INTO memberships VALUES ('fehlt')").run();
    assert.deepEqual(m.prepare("PRAGMA foreign_key_check").all(), []);
    const broken = p.prepare("PRAGMA foreign_key_check").all() as { table: string; parent: string }[];
    assert.equal(broken.length, 1);
    assert.equal(broken[0].table, "memberships");
    assert.equal(broken[0].parent, "classes");
    m.close(); p.close();
  } finally {
    if (prev === undefined) delete process.env.MERICI_LAYOUT;
    else process.env.MERICI_LAYOUT = prev;
  }
});
