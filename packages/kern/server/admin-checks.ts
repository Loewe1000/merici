// Einhängepunkt für weitere Admin-Quellen (alle Apps). isAdmin in apps/*/server/sessions.ts fragt der Reihe nach:
//   1. ADMIN_ACCOUNTS (.env), 2. Demo-Lehrkraft im Demo-Modus, 3. Rolle „admin“ in user_roles (lokales Admin-Konto,
//   kern/server/local-admin.ts), 4. alle hier registrierten Prüfungen.
// Genutzt für Admin-Gruppen eines Anmeldeanbieters (kern/server/sso-admins.ts): createApp ruft registerSsoAdminCheck()
// auf, das registerAdminCheck({ name: "sso-admins", isAdmin, configured }) aufruft. Erneutes Registrieren mit gleichem Namen ersetzt.
// Die Prüfungen bekommen keine Datenbank: was sie brauchen, steht am Nutzer (beim Laden der Sitzung gesetzt) oder wird
// beim Registrieren mitgegeben.

import type { Db, UserRow } from "@app/server/db.ts";

export interface AdminCheckOptions {
  adminAccounts: readonly string[];
  demoMode: boolean;
}

export interface AdminCheck {
  /** eindeutiger Name der Quelle, z. B. „sso-admins“ */
  name: string;
  /** Ist die Lehrkraft laut dieser Quelle Admin? (user.role ist schon als „teacher“ geprüft) */
  isAdmin: (user: UserRow, options: AdminCheckOptions) => boolean;
  /** Gibt es über diese Quelle überhaupt Admins (z. B. Admin-Gruppe eingerichtet)? Dann bleibt der Einrichtungsassistent aus. */
  configured?: (db: Db) => boolean;
}

const checks = new Map<string, AdminCheck>();

export function registerAdminCheck(check: AdminCheck): void {
  checks.set(check.name, check);
}

export function unregisterAdminCheck(name: string): void {
  checks.delete(name);
}

/** Schritt 4 von isAdmin: eine der registrierten Quellen sagt ja */
export function extraAdminCheck(user: UserRow, options: AdminCheckOptions): boolean {
  for (const check of checks.values()) {
    try { if (check.isAdmin(user, options)) return true; } catch (error) { console.error(`[admin] Prüfung „${check.name}“ fehlgeschlagen:`, error); }
  }
  return false;
}

/** Hat eine registrierte Quelle Admins eingerichtet? (Einrichtungsassistent) */
export function adminConfiguredByChecks(db: Db): boolean {
  for (const check of checks.values()) {
    try { if (check.configured?.(db)) return true; } catch (error) { console.error(`[admin] Prüfung „${check.name}“ fehlgeschlagen:`, error); }
  }
  return false;
}
