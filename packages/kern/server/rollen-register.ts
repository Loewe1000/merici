// Einhängepunkt für die Rollen eines Fachs (Plan einheitliche Anmeldung, Paket 17.2 Nr. 2): Die Konto-Schicht (packages/kern/server/konto) importiert
// kein @app, braucht aber die Rollen des Fachs für die fachunabhängige Verwaltung. Jedes Fach ruft beim Start (apps/merici-*/server/api.ts)
// registriereRollen(db, config) aus kern/server/rights.ts auf, das hier registerRollen mit serverProfil.teacherRights, listRoleOverview und setRole
// einträgt. Erneutes Registrieren ersetzt (wie registerAdminCheck).
//
// Quelle der Wahrheit bleibt das Fach (teacher_rights, user_roles); hier liegt nur die Schnittstelle, kein zweites Rollenmodell.

/** Fachrechte dieses Fachs (Schlüssel aus teacher_rights, etwa review, author); „mcp“ und „admin“ kommen immer dazu */
export type RechtKatalog = readonly string[];

/** Woher das Admin-Recht kommt: Zeile in user_roles (entziehbar) oder Betreibereinstellung (ADMIN_ACCOUNTS, Admin-Gruppe, Demo; nicht entziehbar) */
export type AdminQuelle = "datenbank" | "betrieb";

/** Eine Lehrkraft dieses Fachs mit ihren Rollen, ohne Namen */
export interface RollenZeile {
  /** users.id im Fach */
  userId: string;
  admin: boolean;
  /** null ohne Admin-Recht; „betrieb“ hat Vorrang, wenn beides zutrifft */
  adminQuelle: AdminQuelle | null;
  /** ausdrücklich vergebene Fachrechte (teacher_rights), nur Schlüssel aus dem Katalog */
  rechte: string[];
  mcp: boolean;
}

export interface RollenQuelle {
  katalog: () => RechtKatalog;
  /** alle Lehrkräfte des Fachs */
  uebersicht: () => RollenZeile[];
  /**
   * Vergibt oder entzieht eine Rolle (Fachrecht, „mcp“ oder „admin“) mit denselben Nebenwirkungen wie im Fach (Entzug von „mcp“ widerruft alle
   * Schlüssel). `durch` ist die Fach-Person der vergebenden Person oder null, wenn sie in diesem Fach keine hat (Plattform-Admin).
   */
  setzen: (userId: string, rolle: string, vergeben: boolean, durch: string | null) => void;
}

let quelle: RollenQuelle | null = null;

export function registerRollen(q: RollenQuelle): void {
  quelle = q;
}

export function unregisterRollen(): void {
  quelle = null;
}

/** Die registrierte Quelle dieses Fachs oder null (Fach hat noch nichts registriert) */
export const registrierteRollen = (): RollenQuelle | null => quelle;

/** Alle setzbaren Rollen eines Fachs: Fachrechte, „mcp“, „admin“ */
export const setzbareRollen = (katalog: RechtKatalog): string[] => [...katalog, "mcp", "admin"];

/** Rollen einer Zeile als Liste (admin zuerst, dann Fachrechte in Katalog-Reihenfolge, mcp zuletzt) */
export const rollenDerZeile = (z: RollenZeile, katalog: RechtKatalog): string[] =>
  [...(z.admin ? ["admin"] : []), ...katalog.filter((r) => z.rechte.includes(r)), ...(z.mcp ? ["mcp"] : [])];
