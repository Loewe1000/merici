// Anmeldeanbieter (Verwaltung → „Anmeldung“): Typen für Server und Oberfläche, Vorlagen. Beschreibung: packages/kern/docs/ANMELDUNG.md
//
//   GET    /api/admin/sso                         → SsoAdminState
//   POST   /api/admin/sso/providers  SsoProviderInput → SsoProviderView     (201)
//   PUT    /api/admin/sso/providers/:id  Partial<SsoProviderInput> → SsoProviderView
//   DELETE /api/admin/sso/providers/:id           → { ok: true }
//   POST   /api/admin/sso/adopt-env               → SsoProviderView     (.env-Anbieter in die Datenbank übernehmen)
//   POST   /api/admin/sso/check  { issuer, kind } → SsoCheckResult      (Discovery + JWKS)
//   GET    /api/admin/sso/test-result             → SsoTestResult | null (eigene letzte Testanmeldung, nur im Speicher)
//   DELETE /api/admin/sso/test-result             → { ok: true }
//   GET    /api/admin/sso/audit                   → SsoAuditEntry[]
//   GET    /auth/sso/:id/login | /callback | /test  (Anmeldung, Rücksprung, Testanmeldung; .env-Anbieter: /auth/iserv/…)
// Alles nur für Admins; Schreibrouten mit CSRF-Prüfung.

export type SsoKind = "iserv" | "oidc";
export type SsoTemplate = "iserv" | "moodle" | "entra" | "google" | "keycloak" | "oidc";

export interface SsoMapping {
  /** Rollen, die als Lehrkraft gelten (Vergleich ohne Groß-/Kleinschreibung, Umlaute, Leer- und Trennzeichen) */
  teacherRoles: string[];
  /** Gruppen (Name, Accountname oder ID), die als Lehrkraft gelten */
  teacherGroups: string[];
  /** E-Mail-Domains, deren Konten als Lehrkraft gelten (z. B. „lehrer.schule.de“), ohne @ */
  teacherEmailDomains: string[];
  /** einzelne E-Mail-Adressen von Lehrkräften */
  teacherEmails: string[];
  /** Klassen aus Gruppen des Anbieters („groups“) oder von Hand in der App („manual“, z. B. Google ohne Gruppen) */
  classSource: "groups" | "manual";
  /** Muster für Klassengruppen (RegExp-Quelltext, benannte Gruppe „grade“); null = Standardmuster der App, "" = keins */
  classPattern: string | null;
  /** Gruppen, die immer als Klasse/Kurs gelten */
  classAllowlist: string[];
  /** Gruppen, deren Mitglieder Admins sind */
  adminGroups: string[];
}

export interface SsoProviderInput {
  template: SsoTemplate;
  kind: SsoKind;
  label: string;
  issuer: string;
  clientId: string;
  /** nur zum Setzen: leer oder fehlend = unverändert lassen */
  clientSecret?: string;
  scopes: string;
  pkce: boolean;
  /** Pfad des Gruppen-Claims (Punkte trennen Ebenen, z. B. „groups“); leer = Standard „groups“ */
  groupsClaim: string;
  /** Pfad des Rollen-Claims (z. B. „roles“ oder „realm_access.roles“); leer = Standard „roles“ */
  rolesClaim: string;
  mapping: SsoMapping;
  enabled: boolean;
  sort: number;
}

export interface SsoProviderView extends Omit<SsoProviderInput, "clientSecret"> {
  id: string;
  /** Geheimnis hinterlegt (der Wert verlässt den Server nie) */
  secretSet: boolean;
  /** Geheimnis lässt sich nicht mehr entschlüsseln (Server-Geheimnis geändert): neu eintragen */
  secretBroken?: boolean;
  /** aus der .env übernommen, läuft unter /auth/iserv */
  legacy: boolean;
  loginUrl: string;
  redirectUri: string;
  updatedAt: string;
}

/** Anbieter aus der .env (schreibgeschützt) */
export interface SsoEnvView {
  label: string;
  issuer: string;
  clientId: string;
  scopes: string;
  pkce: boolean;
  redirectUri: string;
  loginUrl: string;
  mapping: SsoMapping;
  /** schon in die Datenbank übernommen */
  adopted: boolean;
}

export interface SsoAdminState {
  env: SsoEnvView | null;
  providers: SsoProviderView[];
  /** Redirect-URI eines neuen Anbieters: redirectBase + "/<id>/callback" */
  redirectBase: string;
  /** Produktion: nur https-Issuer */
  httpsOnly: boolean;
  /** Standardmuster der App für Klassengruppen */
  defaultClassPattern: string;
}

export interface SsoCheckResult {
  ok: boolean;
  /** einzelne Schritte mit Ergebnis */
  steps: { label: string; ok: boolean; detail: string }[];
}

export interface SsoTestGroup {
  key: string;
  name: string;
  act: string | null;
  /** Wert, der in die Zuordnung übernommen wird (Accountname, sonst Name) */
  value: string;
  teacher: boolean;
  klass: boolean;
  admin: boolean;
}

export interface SsoTestResult {
  providerId: string;
  providerLabel: string;
  at: string;
  /** Testanmeldung gescheitert: Grund (dann sind Claims, Gruppen und Vorschau leer) */
  error?: string;
  /** erhaltene Claims (ID-Token und UserInfo, ohne Token); nur im Speicher, nicht gespeichert */
  claims: Record<string, unknown>;
  groups: SsoTestGroup[] | null;
  roles: string[] | null;
  preview: { role: "teacher" | "student"; classes: string[]; admin: boolean; name: string; warnings: string[] };
}

export interface SsoAuditEntry {
  at: string;
  actor: string | null;
  action: string;
  providerId: string | null;
  fields: string[];
}

/** Knopf auf der Anmeldeseite */
export interface SsoLoginButton {
  id: string;
  label: string;
  href: string;
}

export const EMPTY_MAPPING: SsoMapping = {
  teacherRoles: [], teacherGroups: [], teacherEmailDomains: [], teacherEmails: [],
  classSource: "manual", classPattern: null, classAllowlist: [], adminGroups: [],
};

export interface SsoTemplateInfo {
  id: SsoTemplate;
  name: string;
  hint: string;
  /** Platzhalter für den Issuer */
  issuerPlaceholder: string;
  /** Microsoft: Issuer aus der Tenant-ID */
  tenant?: boolean;
  defaults: Omit<SsoProviderInput, "clientId" | "clientSecret" | "issuer" | "enabled" | "sort">;
  issuer: string;
}

const ISERV_TEACHER_ROLES = ["Lehrer", "Lehrerin", "Lehrkraft", "Lehrkräfte", "ROLE_TEACHER", "teacher"];
const ISERV_TEACHER_GROUPS = ["lehrer", "lehrerinnen", "lehrkraefte", "lehrkräfte"];

export const SSO_TEMPLATES: SsoTemplateInfo[] = [
  {
    id: "iserv", name: "IServ", issuer: "",
    hint: "In IServ unter Verwaltung → System → Single-Sign-On einen vertraulichen Client anlegen. Issuer ist die Adresse des IServ, z. B. https://meine-schule.de.",
    issuerPlaceholder: "https://meine-schule.de",
    defaults: {
      template: "iserv", kind: "iserv", label: "Mit IServ anmelden", scopes: "openid profile email iserv:groups iserv:roles iserv:uuid", pkce: true,
      groupsClaim: "groups", rolesClaim: "roles",
      mapping: { ...EMPTY_MAPPING, teacherRoles: ISERV_TEACHER_ROLES, teacherGroups: ISERV_TEACHER_GROUPS, classSource: "groups" },
    },
  },
  {
    id: "moodle", name: "Moodle", issuer: "",
    hint: "Moodle braucht dafür ein Plugin, das Moodle zum OpenID-Connect-Anbieter macht. Gruppen liefert es meist nicht: Klassen dann von Hand anlegen.",
    issuerPlaceholder: "https://moodle.meine-schule.de",
    defaults: {
      template: "moodle", kind: "oidc", label: "Mit Moodle anmelden", scopes: "openid profile email", pkce: true,
      groupsClaim: "", rolesClaim: "", mapping: { ...EMPTY_MAPPING },
    },
  },
  {
    id: "entra", name: "Microsoft Entra ID", issuer: "", tenant: true,
    hint: "In Entra ID eine App-Registrierung anlegen (Web, Redirect-URI unten). Gruppen kommen als IDs, wenn im Token „groups“ eingeschaltet ist. Auftragsverarbeitung mit Microsoft prüfen.",
    issuerPlaceholder: "https://login.microsoftonline.com/<Tenant-ID>/v2.0",
    defaults: {
      template: "entra", kind: "oidc", label: "Mit Microsoft anmelden", scopes: "openid profile email", pkce: true,
      groupsClaim: "groups", rolesClaim: "roles", mapping: { ...EMPTY_MAPPING },
    },
  },
  {
    id: "google", name: "Google Workspace", issuer: "https://accounts.google.com",
    hint: "In der Google Cloud Console einen OAuth-Client (Webanwendung) anlegen. Google liefert keine Gruppen: Lehrkräfte über E-Mail-Domain oder Liste, Klassen von Hand. Auftragsverarbeitung mit Google prüfen.",
    issuerPlaceholder: "https://accounts.google.com",
    defaults: {
      template: "google", kind: "oidc", label: "Mit Google anmelden", scopes: "openid profile email", pkce: true,
      groupsClaim: "", rolesClaim: "", mapping: { ...EMPTY_MAPPING },
    },
  },
  {
    id: "keycloak", name: "Keycloak", issuer: "",
    hint: "Im Realm einen vertraulichen Client anlegen. Für Gruppen einen Mapper „Group Membership“ (Claim „groups“) hinzufügen; Realm-Rollen stehen unter realm_access.roles.",
    issuerPlaceholder: "https://keycloak.meine-schule.de/realms/schule",
    defaults: {
      template: "keycloak", kind: "oidc", label: "Mit Schulkonto anmelden", scopes: "openid profile email", pkce: true,
      groupsClaim: "groups", rolesClaim: "realm_access.roles", mapping: { ...EMPTY_MAPPING, classSource: "groups" },
    },
  },
  {
    id: "oidc", name: "Allgemein (OpenID Connect)", issuer: "",
    hint: "Jeder Anbieter mit OpenID Connect (Discovery unter /.well-known/openid-configuration) und vertraulichem Client.",
    issuerPlaceholder: "https://anmeldung.meine-schule.de",
    defaults: {
      template: "oidc", kind: "oidc", label: "Mit Schulkonto anmelden", scopes: "openid profile email", pkce: true,
      groupsClaim: "groups", rolesClaim: "roles", mapping: { ...EMPTY_MAPPING },
    },
  },
];

/** Microsoft Entra: Issuer aus Tenant-ID oder Domain */
export function entraIssuer(tenant: string): string {
  return `https://login.microsoftonline.com/${encodeURIComponent(tenant.trim())}/v2.0`;
}
