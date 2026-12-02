// Anmeldeanbieter aus der Verwaltung (kern/server/sso-providers.ts): Tabellen sso_providers, user_identities, auth_audit und
// zusätzliche Spalten in oidc_flows. Rein additiv und idempotent (Muster wie login-codes-schema.ts), unabhängig von der
// Schema-Version der App. Läuft beim Bau der App (createApp) und vor jedem Zugriff (ensureSsoSchema merkt sich die Datenbank).
//
// sso_providers   ein Anbieter je Zeile; secret_enc mit secret-box.ts verschlüsselt (nie im Klartext, nie in API-Antworten);
//                 mapping_json: Zuordnung (Lehrkraft-Rollen/-Gruppen/-E-Mails, Klassen, Admin-Gruppen, siehe SsoMapping);
//                 legacy = 1: aus der .env übernommener IServ-Anbieter, läuft unter /auth/iserv weiter (gleiche Redirect-URI,
//                 gleiche users.sub), höchstens einer.
// user_identities wer sich über welchen Anbieter mit welchem Subject anmeldet; is_admin = zuletzt in einer Admin-Gruppe.
// auth_audit      wer hat wann was an der Anmeldung geändert oder getestet (ohne Werte, ohne Geheimnisse).

import type { DatabaseSync } from "node:sqlite";
import { ensureAuthAuditTable } from "./auth-audit-schema.ts";

const done = new WeakSet<DatabaseSync>();

export function ensureSsoSchema(db: DatabaseSync): void {
  if (done.has(db)) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS sso_providers (
      id            TEXT PRIMARY KEY,
      kind          TEXT NOT NULL CHECK (kind IN ('iserv', 'oidc')),
      template      TEXT NOT NULL DEFAULT 'oidc',
      label         TEXT NOT NULL,
      issuer        TEXT NOT NULL,
      client_id     TEXT NOT NULL,
      secret_enc    TEXT,
      scopes        TEXT NOT NULL,
      pkce          INTEGER NOT NULL DEFAULT 1,
      groups_claim  TEXT,
      roles_claim   TEXT,
      mapping_json  TEXT NOT NULL DEFAULT '{}',
      legacy        INTEGER NOT NULL DEFAULT 0,
      enabled       INTEGER NOT NULL DEFAULT 0,
      sort          INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_identities (
      provider_id   TEXT NOT NULL,
      sub           TEXT NOT NULL,
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      is_admin      INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL,
      last_login_at TEXT,
      PRIMARY KEY (provider_id, sub)
    );
    CREATE INDEX IF NOT EXISTS user_identities_user ON user_identities(user_id);
  `);
  ensureAuthAuditTable(db);
  const flowCols = db.prepare("PRAGMA table_info(oidc_flows)").all() as { name: string }[];
  if (flowCols.length) {
    if (!flowCols.some((col) => col.name === "provider_id")) db.exec("ALTER TABLE oidc_flows ADD COLUMN provider_id TEXT");
    if (!flowCols.some((col) => col.name === "purpose")) db.exec("ALTER TABLE oidc_flows ADD COLUMN purpose TEXT");
    if (!flowCols.some((col) => col.name === "actor_id")) db.exec("ALTER TABLE oidc_flows ADD COLUMN actor_id TEXT");
  }
  done.add(db);
}
