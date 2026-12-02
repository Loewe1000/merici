// Lokales Admin-Konto (kern/server/local-admin.ts): Schema.
//
// 1. migrateUsersForLocalAdmin: einmaliger Umbau (Schema-Stufe der Apps: Mathe 48, Physik 47, Informatik 7). SQLite kann
//    CHECK-Bedingungen nicht ändern, deshalb werden users (origin bekommt „local“) und user_roles (role bekommt „admin“)
//    neu angelegt: CREATE-Anweisung aus sqlite_master (später per ALTER ergänzte Spalten bleiben), Zeilen kopieren,
//    Indizes neu. Auf users verweisen fast alle Tabellen mit ON DELETE CASCADE: Fremdschlüssel dafür ausschalten, sonst
//    würde DROP TABLE alles mitlöschen. Danach PRAGMA foreign_key_check und Zeilenzahl vergleichen; bei Fehlern bleibt
//    alles, wie es war. Muss außerhalb einer Transaktion laufen (PRAGMA foreign_keys wirkt dort nicht).
// 2. ensureLocalAdminSchema: rein additiv und idempotent bei jedem Öffnen (wie ensureLoginCodeSchema):
//    - local_logins: Anmeldename und Passwort-Hash (scrypt) je lokalem Konto
//    - auth_audit: Protokoll der Anmeldungen und Änderungen am Zugang, ohne Geheimnisse (gleiche Tabelle für alle
//      Anmeldewege, kern/server/auth-audit-schema.ts)

import type { DatabaseSync } from "node:sqlite";
import { ensureAuthAuditTable } from "./auth-audit-schema.ts";

export const LOCAL_ORIGIN = "local";
export const ADMIN_ROLE = "admin";

type Db = DatabaseSync;

const count = (db: Db, table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
const tableSql = (db: Db, table: string) =>
  (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table) as { sql: string } | undefined)?.sql;

/** CHECK (col IN (…)) um einen Wert erweitern; null, wenn er schon drin ist */
function widenCheck(sql: string, column: string, value: string, label: string): string | null {
  const pattern = new RegExp(`CHECK\\s*\\(\\s*${column}\\s+IN\\s*\\(([^)]*)\\)\\s*\\)`);
  const match = pattern.exec(sql);
  if (!match) throw new Error(`${label}: CHECK für ${column} nicht gefunden. Abgebrochen, nichts geändert.`);
  const values = match[1]!.split(",").map((part) => part.trim());
  if (values.includes(`'${value}'`)) return null;
  return sql.replace(pattern, `CHECK (${column} IN (${[...values, `'${value}'`].join(", ")}))`);
}

function rebuild(db: Db, table: string, sql: string, label: string) {
  const create = sql.replace(new RegExp(`^CREATE TABLE\\s+(?:"${table}"|${table}\\b)`), `CREATE TABLE ${table}_new`);
  if (!create.startsWith(`CREATE TABLE ${table}_new`)) throw new Error(`${label}: CREATE-Anweisung von ${table} nicht erkannt.`);
  const extras = db.prepare("SELECT sql FROM sqlite_master WHERE tbl_name = ? AND type IN ('index', 'trigger') AND sql IS NOT NULL").all(table) as { sql: string }[];
  const before = count(db, table);
  db.exec(create);
  db.exec(`INSERT INTO ${table}_new SELECT * FROM ${table}`);
  db.exec(`DROP TABLE ${table}`);
  db.exec(`ALTER TABLE ${table}_new RENAME TO ${table}`);
  for (const extra of extras) db.exec(extra.sql);
  const after = count(db, table);
  if (after !== before) throw new Error(`${label}: ${before} Zeilen in ${table} vor, ${after} nach dem Kopieren. Abgebrochen.`);
}

/** users.origin += 'local', user_roles.role += 'admin' (idempotent; außerhalb einer Transaktion aufrufen) */
export function migrateUsersForLocalAdmin(db: Db, label = "Migration lokaler Admin"): void {
  const users = tableSql(db, "users");
  const roles = tableSql(db, "user_roles");
  if (!users) throw new Error(`${label}: Tabelle users fehlt.`);
  const newUsers = widenCheck(users, "origin", LOCAL_ORIGIN, label);
  const newRoles = roles ? widenCheck(roles, "role", ADMIN_ROLE, label) : null;
  if (!newUsers && !newRoles) return;
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    db.exec("BEGIN IMMEDIATE");
    try {
      if (newUsers) rebuild(db, "users", newUsers, label);
      if (newRoles) rebuild(db, "user_roles", newRoles, label);
      const broken = db.prepare("PRAGMA foreign_key_check").all();
      if (broken.length) throw new Error(`${label}: ${broken.length} verletzte Fremdschlüssel. Abgebrochen, nichts geändert.`);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
}

export function ensureLocalAdminSchema(db: Db): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS local_logins (
      user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      -- Anmeldename oder E-Mail, klein geschrieben
      login          TEXT NOT NULL UNIQUE,
      -- scrypt$<log2 N>$<r>$<p>$<Salz base64url>$<Hash base64url>
      password_hash  TEXT NOT NULL,
      created_at     TEXT NOT NULL,
      updated_at     TEXT NOT NULL
    );
  `);
  ensureAuthAuditTable(db);
}
