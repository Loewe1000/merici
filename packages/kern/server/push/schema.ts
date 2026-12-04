// Tabellen der Mitteilungen (Web-Push), additiv und idempotent; läuft mit ensureMailSchema bei jedem Öffnen der Datenbank.
// Bedeutung der Tabellen: push/store.ts

import type { DatabaseSync } from "node:sqlite";

export function ensurePushSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id           TEXT PRIMARY KEY,
      user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      endpoint     TEXT NOT NULL UNIQUE,
      p256dh       TEXT NOT NULL,
      auth         TEXT NOT NULL,
      device       TEXT,
      created_at   TEXT NOT NULL,
      last_ok_at   TEXT
    );
    CREATE INDEX IF NOT EXISTS push_subscriptions_user ON push_subscriptions(user_id);
    CREATE TABLE IF NOT EXISTS push_prefs (
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind       TEXT NOT NULL,
      enabled    INTEGER NOT NULL CHECK (enabled IN (0, 1)),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, kind)
    );
    CREATE TABLE IF NOT EXISTS push_queue (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind        TEXT NOT NULL,
      message_json TEXT NOT NULL,
      state       TEXT NOT NULL DEFAULT 'wartet' CHECK (state IN ('wartet', 'gesendet', 'fehler', 'uebersprungen')),
      attempts    INTEGER NOT NULL DEFAULT 0,
      last_error  TEXT,
      created_at  TEXT NOT NULL,
      next_try_at TEXT NOT NULL,
      done_at     TEXT
    );
    CREATE INDEX IF NOT EXISTS push_queue_due ON push_queue(state, next_try_at);
  `);
}
