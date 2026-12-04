// E-Mail-Benachrichtigungen (Kern, alle Apps): Tabellen. Rein additiv und idempotent, läuft bei jedem Öffnen der Datenbank
// (wie ensureDuelFreezeColumns), unabhängig von der Schema-Version der App.
//
// - mail_addresses: Adresse aus dem IServ-Login (Claim „email“). Lehrkräfte immer; Schüler:innen nur, solange sie selbst
//   eine Benachrichtigung eingeschaltet haben (Datensparsamkeit). Fällt beim Löschen des Kontos weg.
// - mail_prefs: Einstellung je Person und Art; fehlt die Zeile, gilt die Vorgabe (prefs.ts).
// - mail_queue: Warteschlange mit Wiederholung; überlebt einen Neustart. Erledigte Zeilen werden nach 30 Tagen gelöscht.
// - mail_times: selbst gewählte Uhrzeit (volle Stunde, Berlin) je Person und täglicher Art; fehlt die Zeile, gilt die Vorgabe.
// - mail_clock: frei gewählte Uhrzeit (Minuten nach Mitternacht, Berlin), z. B. für die Erinnerung zum Üben.
// - mail_rhythm: Rhythmus einer Übersicht je Person (jeden Tag, nur Schultage, freitags); fehlt die Zeile, gilt die Vorgabe.
// - mail_digest: Zeitpunkt der letzten Übersicht je Person und Art (die nächste nennt nur, was danach kam).
// - mail_keys: Merker „schon verschickt“ (z. B. „Einladung zu Duell X an Lehrkraft Y“), damit nichts doppelt kommt.

import type { DatabaseSync } from "node:sqlite";
import { ensurePushSchema } from "../push/schema.ts";

export function ensureMailSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mail_addresses (
      user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      email      TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS mail_prefs (
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind       TEXT NOT NULL,
      enabled    INTEGER NOT NULL CHECK (enabled IN (0, 1)),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, kind)
    );
    CREATE TABLE IF NOT EXISTS mail_times (
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind       TEXT NOT NULL,
      hour       INTEGER NOT NULL CHECK (hour BETWEEN 0 AND 23),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, kind)
    );
    CREATE TABLE IF NOT EXISTS mail_clock (
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind       TEXT NOT NULL,
      minutes    INTEGER NOT NULL CHECK (minutes BETWEEN 0 AND 1439),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, kind)
    );
    CREATE TABLE IF NOT EXISTS mail_rhythm (
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind       TEXT NOT NULL,
      rhythm     TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, kind)
    );
    CREATE TABLE IF NOT EXISTS mail_digest (
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind       TEXT NOT NULL,
      last_at    TEXT NOT NULL,
      PRIMARY KEY (user_id, kind)
    );
    CREATE TABLE IF NOT EXISTS mail_queue (
      id          TEXT PRIMARY KEY,
      user_id     TEXT REFERENCES users(id) ON DELETE CASCADE,
      kind        TEXT NOT NULL,
      to_addr     TEXT NOT NULL,
      subject     TEXT NOT NULL,
      body_text   TEXT NOT NULL,
      body_html   TEXT NOT NULL,
      headers_json TEXT,
      state       TEXT NOT NULL DEFAULT 'wartet' CHECK (state IN ('wartet', 'gesendet', 'probelauf', 'fehler', 'uebersprungen')),
      attempts    INTEGER NOT NULL DEFAULT 0,
      last_error  TEXT,
      created_at  TEXT NOT NULL,
      next_try_at TEXT NOT NULL,
      done_at     TEXT
    );
    CREATE INDEX IF NOT EXISTS mail_queue_due ON mail_queue(state, next_try_at);
    CREATE INDEX IF NOT EXISTS mail_queue_done ON mail_queue(done_at);
    CREATE TABLE IF NOT EXISTS mail_keys (
      key        TEXT PRIMARY KEY,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS mail_keys_created ON mail_keys(created_at);
  `);
  // Mitteilungen (Web-Push): Geräte, Schalter, Warteschlange (push/store.ts)
  ensurePushSchema(db);
}
