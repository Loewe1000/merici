// Hilfen für die Konto-Tests: eine temporäre Gesamtdatei mit zwei (oder mehr) Fach-Verbindungen und kleinen Fach-Tabellen
// (users, classes, memberships), so wie die Fächer sie für die Konto-Schicht bereitstellen. Keine :memory:-Datei, weil die je Verbindung
// getrennt ist und zwei Fächer dieselbe Datei sehen müssen.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { FachDatabase, markiereGesamtdatei } from "../fach-db/fach-database.ts";
import { ensureKontoSchema } from "../konto/schema.ts";
import type { KontoRoh } from "../konto/db.ts";

export const ALLE_FAECHER = "mathe,physik,informatik,musik";
export const KONTO_AN = { KONTO_SCHICHT: "an", FAECHER: ALLE_FAECHER };

export function tempDatei(name = "konto"): string {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), `merici-${name}-`)), "merici.sqlite");
}

/** Leere Gesamtdatei mit Marke */
export function neueGesamtdatei(name = "konto"): string {
  const datei = tempDatei(name);
  const db = new DatabaseSync(datei);
  markiereGesamtdatei(db);
  db.close();
  return datei;
}

/** Fach-Verbindung mit den kleinen Fach-Tabellen, die der Login-Schritt liest */
export function fachVerbindung(datei: string, fach: string): FachDatabase {
  const db = new FachDatabase(datei, fach);
  // busy_timeout zuerst: schon journal_mode = WAL braucht eine Sperre, und mehrere Prozesse öffnen dieselbe Datei gleichzeitig
  db.exec("PRAGMA busy_timeout = 10000");
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL");
  db.exec(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, last_login_at TEXT, role TEXT NOT NULL DEFAULT 'student', sub TEXT);
    CREATE TABLE IF NOT EXISTS sessions (id_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, renewed_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS mcp_tokens (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, label TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, scopes TEXT NOT NULL, created_at TEXT NOT NULL, last_used_at TEXT, revoked_at TEXT);
    CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, name TEXT NOT NULL, grade INTEGER, iserv_key TEXT, owner_id TEXT REFERENCES users(id) ON DELETE SET NULL);
    CREATE TABLE IF NOT EXISTS push_subscriptions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL DEFAULT 'p', auth TEXT NOT NULL DEFAULT 'a', device TEXT, created_at TEXT NOT NULL, last_ok_at TEXT);
    CREATE TABLE IF NOT EXISTS practice_sheets (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS memberships (class_id TEXT NOT NULL, user_id TEXT NOT NULL, role TEXT NOT NULL, source TEXT NOT NULL, PRIMARY KEY (class_id, user_id))`);
  return db;
}

/** Fach-Verbindung mit angelegtem Konto-Schema (Schalter an) */
export function fachMitKonto(datei: string, fach: string): FachDatabase {
  const db = fachVerbindung(datei, fach);
  assertTrue(ensureKontoSchema(db, KONTO_AN), "Konto-Schema angelegt");
  return db;
}

function assertTrue(wert: boolean, text: string) {
  if (!wert) throw new Error(text);
}

export const rohVon = (db: FachDatabase): KontoRoh => db.roh();

export const legeFachPersonAn = (db: FachDatabase, id: string, name = "Name", rolle: "teacher" | "student" = "student") => {
  db.prepare("INSERT INTO users (id, name, role) VALUES (?, ?, ?)").run(id, name, rolle);
};

/** Zeilen als einfache Objekte (node:sqlite liefert Objekte ohne Prototyp, die deepStrictEqual nicht mit Literalen gleichsetzt) */
export const einfach = <T>(wert: T): T => JSON.parse(JSON.stringify(wert));
export const zeilen = (roh: KontoRoh, sql: string, ...p: (string | number | null)[]) => einfach(roh.prepare(sql).all(...p) as Record<string, unknown>[]);
export const zahl = (roh: KontoRoh, tabelle: string): number => (roh.prepare(`SELECT count(*) AS n FROM ${tabelle}`).get() as { n: number }).n;
