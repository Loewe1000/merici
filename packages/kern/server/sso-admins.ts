// Admins aus Admin-Gruppen eines Anmeldeanbieters (Verwaltung → „Anmeldung“, Zuordnung „Admin-Gruppen“). Bei jeder Anmeldung
// über einen Anbieter aus der Datenbank merkt sich user_identities.is_admin, ob die Person in einer Admin-Gruppe war
// (kern/server/sso-provision.ts). Zählt nur, solange der Anbieter eingeschaltet ist und die Person Lehrkraft ist.
//
// Einhängen in isAdmin (apps/*/server/sessions.ts) über den Einhängepunkt registerAdminCheck (kern/server/admin-checks.ts):
// - Die Prüfungen dort bekommen keine Datenbank. Deshalb setzt das Laden der Sitzung bzw. des MCP-Schlüssels (und die
//   Rollenlisten) user.sso_admin per SSO_ADMIN_SQL; die registrierte Prüfung liest nur dieses Feld. So hängt nichts an
//   einer bestimmten Datenbank oder App-Instanz (Tests bauen mehrere Apps nebeneinander).
// - configured(db): ein eingeschalteter Anbieter mit Admin-Gruppen; dann bleibt der Einrichtungsassistent aus.
// registerSsoAdminCheck() ruft createApp auf; erneutes Registrieren ersetzt (gleicher Name).

import { all, get, type Db, type UserRow } from "@app/server/db.ts";
import { registerAdminCheck } from "./admin-checks.ts";
import { ensureSsoSchema } from "./sso-schema.ts";
import { parseMapping } from "./sso-providers.ts";

/** SQL-Ausdruck für UserRow.sso_admin (Tabelle users als „u“); setzt ensureSsoSchema voraus */
export const SSO_ADMIN_SQL =
  "EXISTS (SELECT 1 FROM user_identities si JOIN sso_providers sp ON sp.id = si.provider_id WHERE si.user_id = u.id AND si.is_admin = 1 AND sp.enabled = 1)";

export function isSsoGroupAdmin(db: Db, user: Pick<UserRow, "id" | "role"> | null): boolean {
  if (!user || user.role !== "teacher") return false;
  ensureSsoSchema(db);
  return !!get(db, `SELECT 1 AS x FROM users u WHERE u.id = ? AND ${SSO_ADMIN_SQL}`, user.id);
}

/** Gibt es einen eingeschalteten Anbieter mit Admin-Gruppen? */
export function ssoAdminsConfigured(db: Db): boolean {
  ensureSsoSchema(db);
  return all<{ mapping_json: string }>(db, "SELECT mapping_json FROM sso_providers WHERE enabled = 1")
    .some((row) => parseMapping(row.mapping_json).adminGroups.length > 0);
}

export function registerSsoAdminCheck(): void {
  registerAdminCheck({
    name: "sso-admins",
    isAdmin: (user) => Boolean(user.sso_admin),
    configured: ssoAdminsConfigured,
  });
}
