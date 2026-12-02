// Tabelle auth_audit: gemeinsames Protokoll aller Anmeldewege (lokaler Admin-Zugang in kern/server/local-admin.ts,
// Anmeldeanbieter in kern/server/sso-providers.ts). Beide legen sie an, wer zuerst kommt, legt sie an; fehlende Spalten
// werden ergänzt, damit es nicht darauf ankommt, welches Schema zuerst lief.
//   detail       Freitext des lokalen Admin-Zugangs (ohne Passwörter, Token oder eingegebene Werte)
//   provider_id  betroffener Anmeldeanbieter, fields: geänderte Felder (ohne Werte)

import type { DatabaseSync } from "node:sqlite";

export function ensureAuthAuditTable(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_audit (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      at           TEXT NOT NULL,
      actor_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
      action       TEXT NOT NULL,
      detail       TEXT,
      provider_id  TEXT,
      fields       TEXT
    );
    CREATE INDEX IF NOT EXISTS auth_audit_at ON auth_audit(at);
  `);
  const cols = db.prepare("PRAGMA table_info(auth_audit)").all() as { name: string }[];
  for (const col of ["detail", "provider_id", "fields"]) {
    if (!cols.some((c) => c.name === col)) db.exec(`ALTER TABLE auth_audit ADD COLUMN ${col} TEXT`);
  }
}
