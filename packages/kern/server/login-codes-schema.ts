// Anmeldecodes (kern/server/login-codes.ts): Tabelle und Spalte sessions.sliding. Rein additiv und idempotent, läuft bei
// jedem Öffnen der Datenbank (wie ensureMailSchema), unabhängig von der Schema-Version der App.
// sessions.sliding = 0: feste Sitzung ohne Verlängerung (Anmeldung per Code).
// login_codes.reusable = 1: Dauercode (mehrfach gültig bis zum Ablaufdatum), last_used_at = letzte Anmeldung damit.
// login_codes.code_enc: der Code verschlüsselt (AES-256-GCM, Schlüssel aus dem Server-Geheimnis), damit die Lehrkraft ihn
// erneut anzeigen und drucken kann; ältere Codes haben nur den Hash (NULL).

import type { DatabaseSync } from "node:sqlite";

export function ensureLoginCodeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS login_codes (
      id          TEXT PRIMARY KEY,
      code_hash   TEXT NOT NULL UNIQUE,
      student_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at  TEXT NOT NULL,
      expires_at  TEXT NOT NULL,
      used_at     TEXT,
      revoked_at  TEXT
    );
    CREATE INDEX IF NOT EXISTS login_codes_class ON login_codes(class_id);
    CREATE INDEX IF NOT EXISTS login_codes_student ON login_codes(student_id);
  `);
  const codeCols = db.prepare("PRAGMA table_info(login_codes)").all() as { name: string }[];
  if (!codeCols.some((col) => col.name === "reusable")) db.exec("ALTER TABLE login_codes ADD COLUMN reusable INTEGER NOT NULL DEFAULT 0");
  if (!codeCols.some((col) => col.name === "last_used_at")) db.exec("ALTER TABLE login_codes ADD COLUMN last_used_at TEXT");
  if (!codeCols.some((col) => col.name === "code_enc")) db.exec("ALTER TABLE login_codes ADD COLUMN code_enc TEXT");
  const cols = db.prepare("PRAGMA table_info(sessions)").all() as { name: string }[];
  if (cols.length && !cols.some((col) => col.name === "sliding")) {
    db.exec("ALTER TABLE sessions ADD COLUMN sliding INTEGER NOT NULL DEFAULT 1");
  }
}
