// Liest die Konfiguration aus Umgebungsvariablen (siehe .env.example).

import path from "node:path";
import { fileURLToPath } from "node:url";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { serverProfil } from "@schule/kern/server/profil.ts";

function str(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function bool(name: string, fallback: boolean): boolean {
  const value = str(name)?.toLowerCase();
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "ja", "on"].includes(value);
}

function list(name: string, fallback: string[]): string[] {
  const value = process.env[name];
  if (value === undefined) return fallback;
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/** Vergleichsform für Rollen-/Gruppennamen: klein, Umlaute ausgeschrieben, ohne Leer-/Trennzeichen. */
export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[\s._-]+/g, "");
}

/**
 * Standard-Muster für Klassen-/Kursgruppen (der Wert steht im Server-Profil, server/profil.app.ts). Trifft z. B. „Klasse 5a“,
 * „klasse.5a“, „klasse-05a“, „5a“, „10b“ und je nach Fach Kürzel wie „MA-5a“ – aber nicht „Schüler“, „Kollegium“,
 * „Eltern 5a“, „Abitur2025“. Wird gegen den Anzeigenamen UND den Accountnamen der IServ-Gruppe geprüft (ohne Beachtung
 * der Groß-/Kleinschreibung). Die benannte Gruppe „grade“ liefert den Jahrgang.
 */
export const DEFAULT_CLASS_GROUP_PATTERN = serverProfil.klassenMuster;

const isProduction = process.env.NODE_ENV === "production";
const port = Number(str("PORT") ?? 8787);

const iservUrl = str("ISERV_URL") ? stripTrailingSlash(str("ISERV_URL")!) : undefined;
const explicitIssuer = str("OIDC_ISSUER") ? stripTrailingSlash(str("OIDC_ISSUER")!) : undefined;
// Laut Discovery-Dokumenten echter IServ-Instanzen ist der Issuer die Basis-URL des Servers
// (z. B. "https://meine-schule.de"), das Discovery-Dokument liegt unter /.well-known/openid-configuration.
const issuer = explicitIssuer ?? (iservUrl ? new URL(iservUrl).origin : undefined);
const clientId = str("OIDC_CLIENT_ID");
const clientSecret = str("OIDC_CLIENT_SECRET");
const ssoEnabled = Boolean(issuer && clientId && clientSecret);

// Im Entwicklungsmodus läuft die Oberfläche über Vite (Port 5173), das /auth an den Server weiterreicht.
const publicUrl = stripTrailingSlash(str("PUBLIC_URL") ?? (isProduction ? `http://localhost:${port}` : "http://localhost:5173"));

let classPattern: RegExp | null = null;
const rawPattern = process.env.CLASS_GROUP_PATTERN;
if (rawPattern === undefined) {
  classPattern = new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i");
} else if (rawPattern.trim() !== "") {
  try {
    classPattern = new RegExp(rawPattern.trim(), "i");
  } catch (error) {
    console.error(`[config] CLASS_GROUP_PATTERN ist kein gültiger regulärer Ausdruck: ${(error as Error).message}`);
    process.exit(1);
  }
}

export const config = {
  isProduction,
  port,
  publicUrl,
  schoolName: str("SCHOOL_NAME") ?? profil.name,
  databasePath: path.resolve(str("DATABASE_PATH") ?? `./data/${profil.key}.sqlite`),
  /** gebaute Oberfläche (nur Produktion); Standard: dist/ im Projektordner */
  staticDir: path.resolve(str("STATIC_DIR") ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist")),
  /** Kann fehlen – dann wird ein zufälliges Geheimnis erzeugt und in der Datenbank abgelegt. */
  sessionSecret: str("SESSION_SECRET"),
  sessionDays: Number(str("SESSION_DAYS") ?? 30),
  cookieSecure: bool("COOKIE_SECURE", publicUrl.startsWith("https://")),
  /**
   * Demo-Anmeldung: DEMO_MODE=true/false gilt immer. Ohne DEMO_MODE nur in der Entwicklung und nur ohne Anmeldeanbieter (.env oder
   * Verwaltung, siehe authState in kern/server/sso-providers.ts); in Produktion nie ohne ausdrückliches DEMO_MODE=true.
   */
  demoMode: bool("DEMO_MODE", !isProduction && !ssoEnabled),
  /** DEMO_MODE ausdrücklich gesetzt (sonst schaltet ein Anbieter aus der Verwaltung die Demo-Anmeldung ab) */
  demoModeExplicit: str("DEMO_MODE") !== undefined,
  /** Kurse: Standard „zu“ – Kinder sehen nur, was ihre Lehrkraft freigegeben hat (course_releases). „An“ öffnet alles (nur die Pflichtfolge gilt); überschreibbar in app_settings („courses_open_by_default“). */
  coursesOpenByDefault: bool("COURSES_OPEN_BY_DEFAULT", false),
  sso: {
    enabled: ssoEnabled,
    iservUrl,
    issuer,
    clientId,
    clientSecret,
    scopes: str("OIDC_SCOPES") ?? "openid profile email iserv:groups iserv:roles iserv:uuid",
    pkce: bool("OIDC_PKCE", true),
    redirectUri: `${publicUrl}/auth/iserv/callback`,
    label: str("SSO_LABEL") ?? "Mit IServ anmelden",
  },
  teacherRoles: list("TEACHER_ROLES", ["Lehrer", "Lehrerin", "Lehrkraft", "Lehrkräfte", "ROLE_TEACHER", "teacher"]).map(normalizeName),
  teacherGroups: list("TEACHER_GROUPS", ["lehrer", "lehrerinnen", "lehrkraefte", "lehrkräfte"]).map(normalizeName),
  classPattern,
  classAllowlist: list("CLASS_GROUP_ALLOWLIST", []).map(normalizeName),
  /** IServ-Accountnamen (users.account, klein geschrieben) mit Admin-Rechten: lesen die Rückmeldungen „Ergibt keinen Sinn?“ */
  adminAccounts: list("ADMIN_ACCOUNTS", []).map((account) => account.toLowerCase()) as readonly string[],
  /** Zahl der Reverse-Proxys vor der App (X-Forwarded-For: der n-te Eintrag von hinten ist das Gerät); zum Drosseln anonymer Meldungen */
  trustProxyHops: Math.max(1, Math.min(5, Math.floor(Number(str("TRUST_PROXY_HOPS") ?? 1)) || 1)),
  logRequests: bool("LOG_REQUESTS", !isProduction),
  /** Kurzer Zwischenspeicher für teure Auswertungen (packages/kern/server/cache.ts): in Produktion an, sonst aus (RESPONSE_CACHE=1/0 überschreibt) */
  responseCache: bool("RESPONSE_CACHE", isProduction),
  /** Klassen-Auswertungen in einem Worker-Thread rechnen (kern/server/class-compute.ts); nur mit Zwischenspeicher. CLASS_WORKER=0 rechnet im Haupt-Thread */
  classWorker: bool("CLASS_WORKER", true),
  /** Lösungsprotokolle (jede Eingabe) so viele Tage aufbewahren; 0 = gar nicht speichern */
  attemptLogDays: Math.max(0, Number(str("ATTEMPT_LOG_DAYS") ?? 365) || 0),
  /** MCP-Server unter /mcp (Claude Code u. a.; Zugang nur mit Rolle „MCP“ und Schlüssel, siehe docs/MCP.md) */
  mcpEnabled: bool("MCP_ENABLED", false),
  /** Einladungen (packages/kern/server/invitations.ts): Admin vergibt persönliche Einladungscodes für Lehrkräfte und Kinder */
  invitations: bool("EINLADUNGEN", false),
  /** Banner „Testsystem“ (nur Testinstallationen, packages/kern/src/ui/TestsystemHinweis.tsx): Text; leer = kein Banner */
  testsystemHinweis: (str("TESTSYSTEM_HINWEIS") ?? "").trim().slice(0, 300),
} as const;

/**
 * KI-Anbieter dürfen sonst nicht auf private/Loopback-Adressen zeigen (SSRF-Schutz). AI_ALLOW_PRIVATE_URLS=1 erlaubt das für
 * lokale Modelle und Tests. Wird bei jedem Aufruf gelesen, damit Tests es zur Laufzeit setzen können.
 */
export const aiAllowPrivateUrls = (): boolean => bool("AI_ALLOW_PRIVATE_URLS", false);

export type Config = typeof config;
