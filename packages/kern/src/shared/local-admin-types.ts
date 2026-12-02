// Einrichtung und lokaler Admin-Zugang (Server: packages/kern/server/local-admin.ts)

/** Mindestlänge des Passworts eines lokalen Admin-Kontos */
export const LOCAL_ADMIN_MIN_PASSWORD = 12;

/** GET /api/setup */
export interface SetupStatus {
  /** true: es gibt noch keinen Admin, der Assistent ist offen (Einmal-Token aus dem Server-Log nötig) */
  needed: boolean;
}

/** GET /api/admin-login */
export interface AdminLoginStatus {
  enabled: boolean;
}

export interface AuthAuditEntry {
  at: string;
  action: string;
  actorName: string | null;
  detail: string | null;
}

/** GET /api/local-admin (nur Admins) */
export interface LocalAdminSettings {
  /** Zugang über /verwaltung/anmelden möglich */
  enabled: boolean;
  /** LOCAL_ADMIN=force in der .env: lässt sich hier nicht ausschalten */
  forced: boolean;
  /** Anmeldename des eigenen lokalen Kontos (null: angemeldet über IServ o. Ä., kein Passwort hier) */
  login: string | null;
  /** lokale Admin-Konten (Anmeldename und Name) */
  accounts: { login: string; name: string }[];
  /** letzte Einträge im Anmeldeprotokoll */
  audit: AuthAuditEntry[];
}
