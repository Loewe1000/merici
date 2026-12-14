// Anmeldeanbieter zur Laufzeit: der feste Anbieter aus der .env („env“, unter /auth/iserv) und die Anbieter aus der Datenbank
// (Verwaltung → „Anmeldung“, unter /auth/sso/:id). authState(db, config) sagt, welche Knöpfe die Anmeldeseite zeigt, ob die
// Demo-Anmeldung gilt und ob Klassen von Hand angelegt werden dürfen. Beschreibung: packages/kern/docs/ANMELDUNG.md
//
// Vorrang: Ist OIDC_*/ISERV_URL gesetzt, bleibt der .env-Anbieter unverändert unter /auth/iserv (gleiche Redirect-URI, gleiche
// users.sub, ADMIN_ACCOUNTS gilt). Ein in die Datenbank übernommener IServ-Anbieter (legacy = 1) übernimmt /auth/iserv erst,
// wenn die .env-Werte entfernt sind.

import type { Config } from "@app/server/config.ts";
import { all, get, run, type Db } from "@app/server/db.ts";
import { ensureSsoSchema } from "./sso-schema.ts";
import { secretBox } from "./secret-box.ts";
import { gemeinsamerCallback } from "./oidc-callback.mjs";
import { EMPTY_MAPPING, type SsoKind, type SsoLoginButton, type SsoMapping, type SsoTemplate } from "../src/shared/sso-types.ts";

export const ENV_PROVIDER_ID = "env";
export const ISERV_BASE = "/auth/iserv";
export const SSO_BASE = "/auth/sso";
/** Platzhalter-Seite für die Einrichtung des ersten Admins (baut ein anderes Paket) */
export const SETUP_URL = "/einrichtung";

export interface ProviderRow {
  id: string;
  kind: SsoKind;
  template: string;
  label: string;
  issuer: string;
  client_id: string;
  secret_enc: string | null;
  scopes: string;
  pkce: number;
  groups_claim: string | null;
  roles_claim: string | null;
  mapping_json: string;
  legacy: number;
  enabled: number;
  sort: number;
  created_at: string;
  updated_at: string;
}

/** Ein Anbieter, wie ihn der Anmeldeablauf braucht */
export interface RuntimeProvider {
  id: string;
  source: "env" | "db";
  kind: SsoKind;
  label: string;
  issuer: string;
  /** nur .env: ISERV_URL für die bekannten IServ-Pfade, falls Discovery scheitert */
  iservUrl?: string;
  clientId: string;
  clientSecret: string | null;
  scopes: string;
  pkce: boolean;
  groupsClaim: string;
  rolesClaim: string;
  /** null = .env-Anbieter: Provisionierung wie bisher mit den Werten aus der .env */
  mapping: SsoMapping | null;
  legacy: boolean;
  enabled: boolean;
  /** /auth/iserv oder /auth/sso/<id> */
  basePath: string;
  redirectUri: string;
  /** Schlüssel des Discovery-Zwischenspeichers: ändert sich mit jeder Speicherung */
  cacheKey: string;
}

/**
 * Redirect-URI eines Anbieters unter `basePath` (/auth/iserv oder /auth/sso/<id>). Mit OIDC_GEMEINSAMER_CALLBACK=an (Paket 1C, nur unter dem
 * Verteiler) liegt sie am Wurzelpfad ohne Fach (<Wurzel>/auth/iserv/callback), und der state trägt das Fach; sonst wie bisher (`bisher`).
 */
export function redirectUriFuer(config: Pick<Config, "publicUrl">, basePath: string, bisher: string = `${config.publicUrl}${basePath}/callback`): string {
  const gemeinsam = gemeinsamerCallback(config.publicUrl);
  return gemeinsam ? `${gemeinsam.wurzel}${basePath}/callback` : bisher;
}

/** Vorderteil der Redirect-URIs der Anbieter aus der Verwaltung (<Vorderteil>/<id>/callback), mit gemeinsamer Redirect-URI ohne Fach */
export function redirectBasisFuer(config: Pick<Config, "publicUrl">): string {
  const gemeinsam = gemeinsamerCallback(config.publicUrl);
  return `${gemeinsam ? gemeinsam.wurzel : config.publicUrl}${SSO_BASE}`;
}

export const secretBoxFor = (serverSecret: string) => secretBox(serverSecret, "sso-client-secret");

export function parseMapping(raw: string | null | undefined): SsoMapping {
  let value: Partial<SsoMapping> = {};
  try { value = raw ? JSON.parse(raw) as Partial<SsoMapping> : {}; } catch { value = {}; }
  const list = (items: unknown) => Array.isArray(items) ? items.filter((item): item is string => typeof item === "string" && item.trim() !== "").map((item) => item.trim()) : [];
  return {
    teacherRoles: list(value.teacherRoles),
    teacherGroups: list(value.teacherGroups),
    teacherEmailDomains: list(value.teacherEmailDomains).map((d) => d.toLowerCase().replace(/^@/, "")),
    teacherEmails: list(value.teacherEmails).map((e) => e.toLowerCase()),
    classSource: value.classSource === "groups" ? "groups" : EMPTY_MAPPING.classSource,
    classPattern: typeof value.classPattern === "string" ? value.classPattern : null,
    classAllowlist: list(value.classAllowlist),
    adminGroups: list(value.adminGroups),
  };
}

export function listProviderRows(db: Db): ProviderRow[] {
  ensureSsoSchema(db);
  return all<ProviderRow>(db, "SELECT * FROM sso_providers ORDER BY sort, label, created_at");
}

export function providerRow(db: Db, id: string): ProviderRow | undefined {
  ensureSsoSchema(db);
  return get<ProviderRow>(db, "SELECT * FROM sso_providers WHERE id = ?", id);
}

export function basePathOf(row: Pick<ProviderRow, "id" | "legacy">): string {
  return row.legacy ? ISERV_BASE : `${SSO_BASE}/${encodeURIComponent(row.id)}`;
}

export function envProvider(config: Config): RuntimeProvider | null {
  const sso = config.sso;
  if (!sso.enabled || !sso.issuer || !sso.clientId) return null;
  return {
    id: ENV_PROVIDER_ID,
    source: "env",
    kind: "iserv",
    label: sso.label,
    issuer: sso.issuer,
    iservUrl: sso.iservUrl,
    clientId: sso.clientId,
    clientSecret: sso.clientSecret ?? null,
    scopes: sso.scopes,
    pkce: sso.pkce,
    groupsClaim: "groups",
    rolesClaim: "roles",
    mapping: null,
    legacy: false,
    enabled: true,
    basePath: ISERV_BASE,
    redirectUri: redirectUriFuer(config, ISERV_BASE, sso.redirectUri),
    cacheKey: `${ENV_PROVIDER_ID}|static`,
  };
}

export function runtimeFromRow(row: ProviderRow, config: Config, serverSecret: string): RuntimeProvider {
  const basePath = basePathOf(row);
  return {
    id: row.id,
    source: "db",
    kind: row.kind,
    label: row.label,
    issuer: row.issuer,
    clientId: row.client_id,
    clientSecret: row.secret_enc ? secretBoxFor(serverSecret).open(row.secret_enc) : null,
    scopes: row.scopes,
    pkce: !!row.pkce,
    groupsClaim: row.groups_claim?.trim() || "groups",
    rolesClaim: row.roles_claim?.trim() || "roles",
    mapping: parseMapping(row.mapping_json),
    legacy: !!row.legacy,
    enabled: !!row.enabled,
    basePath,
    redirectUri: redirectUriFuer(config, basePath),
    cacheKey: `${row.id}|${row.updated_at}`,
  };
}

/** Wer antwortet unter /auth/iserv? Die .env, sonst ein übernommener IServ-Anbieter (auch ausgeschaltet, für die Testanmeldung) */
export function iservRouteProvider(db: Db, config: Config, serverSecret: string): RuntimeProvider | null {
  const env = envProvider(config);
  if (env) return env;
  const legacy = listProviderRows(db).find((row) => row.legacy);
  return legacy ? runtimeFromRow(legacy, config, serverSecret) : null;
}

/** Anbieter unter /auth/sso/:id (übernommene IServ-Anbieter laufen unter /auth/iserv) */
export function ssoRouteProvider(db: Db, config: Config, serverSecret: string, id: string): RuntimeProvider | null {
  const row = providerRow(db, id);
  if (!row || row.legacy) return null;
  return runtimeFromRow(row, config, serverSecret);
}

/** Kann sich jemand über diese Zeile anmelden? (eingeschaltet, mit Geheimnis; übernommene nur ohne .env) */
function usable(row: ProviderRow, envActive: boolean): boolean {
  return !!row.enabled && !!row.secret_enc && !(row.legacy && envActive);
}

export interface AuthState {
  /** mindestens ein Anmeldeknopf */
  enabled: boolean;
  buttons: SsoLoginButton[];
  /** Knöpfe kommen (auch) aus der Datenbank */
  fromDb: boolean;
  demo: boolean;
  manualClasses: boolean;
  /** weder Anbieter noch Demo: Anmeldeseite zeigt den Hinweis mit Link zur Einrichtung */
  setupNeeded: boolean;
}

/**
 * Laufzeit-Zustand der Anmeldung (ersetzt die statische Auswertung von config.sso.enabled):
 * - Knöpfe: .env-Anbieter (bzw. übernommener IServ-Anbieter) unter /auth/iserv/login, dann die übrigen eingeschalteten Anbieter
 * - Demo: DEMO_MODE ausdrücklich gesetzt, sonst nur in der Entwicklung und nur ohne jeden Anbieter
 * - Klassen von Hand: nur, wenn kein eingeschalteter Anbieter Klassen aus Gruppen liefert
 */
export function authState(db: Db, config: Config): AuthState {
  const envActive = config.sso.enabled;
  const rows = listProviderRows(db).filter((row) => usable(row, envActive));
  const buttons: SsoLoginButton[] = [];
  if (envActive) buttons.push({ id: ENV_PROVIDER_ID, label: config.sso.label, href: `${ISERV_BASE}/login` });
  for (const row of rows) buttons.push({ id: row.id, label: row.label, href: `${basePathOf(row)}/login` });
  const fromDb = rows.length > 0;
  const classesFromGroups = envActive || rows.some((row) => parseMapping(row.mapping_json).classSource === "groups");
  const demo = config.demoMode && (config.demoModeExplicit || !fromDb);
  return {
    enabled: buttons.length > 0,
    buttons,
    fromDb,
    demo,
    manualClasses: !classesFromGroups,
    setupNeeded: buttons.length === 0 && !demo,
  };
}

/** Eintrag ins Protokoll der Anmelde-Einstellungen: nur Namen der geänderten Felder, nie Werte */
export function audit(db: Db, actorId: string | null, action: string, providerId: string | null, fields: string[] = []) {
  ensureSsoSchema(db);
  run(db, "INSERT INTO auth_audit (at, actor_id, action, provider_id, fields) VALUES (?, ?, ?, ?, ?)", new Date().toISOString(), actorId, action, providerId, fields.length ? fields.join(",") : null);
}

export type { SsoTemplate };

/** Anmelde-Teil von GET /api/config. Nur mit .env-Anbieter genau wie bisher ({ enabled, label }); Knöpfe aus der Datenbank
 *  erscheinen zusätzlich als sso.providers, der Hinweis auf die Einrichtung als setupUrl. */
export function authConfig(db: Db, config: Config): {
  sso: { enabled: boolean; label: string; providers?: SsoLoginButton[] };
  demo: boolean;
  manualClasses: boolean;
  setupUrl?: string;
} {
  const state = authState(db, config);
  return {
    sso: {
      enabled: state.enabled,
      label: state.buttons[0]?.label ?? config.sso.label,
      ...(state.fromDb ? { providers: state.buttons } : {}),
    },
    demo: state.demo,
    manualClasses: state.manualClasses,
    ...(state.setupNeeded ? { setupUrl: SETUP_URL } : {}),
  };
}
