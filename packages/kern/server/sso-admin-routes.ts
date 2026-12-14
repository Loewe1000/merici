// Verwaltung → „Anmeldung“ (nur Admins): Anmeldeanbieter anlegen, ändern, löschen, .env-Anbieter übernehmen, Verbindung
// prüfen, Ergebnis der Testanmeldung lesen, Protokoll. Eingehängt unter /api/admin/sso (CSRF-Prüfung durch csrfGuard der App).
// Client-Geheimnisse gehen nur hinein (verschlüsselt gespeichert), nie hinaus: Antworten nennen nur secretSet.
// Jede Änderung landet in auth_audit (wer, was, wann, welche Felder; ohne Werte).

import { Hono, type Context } from "hono";
import type { Config } from "@app/server/config.ts";
import { DEFAULT_CLASS_GROUP_PATTERN } from "@app/server/config.ts";
import { all, get, newId, nowIso, run, transaction, type Db } from "@app/server/db.ts";
import { isAdmin } from "./sessions.ts";
import type { AppEnv } from "@app/server/api.ts";
import { HttpError, readJson } from "./errors.ts";
import { ensureSsoSchema } from "./sso-schema.ts";
import {
  ENV_PROVIDER_ID, ISERV_BASE, audit, basePathOf, envProvider, listProviderRows, parseMapping, providerRow, redirectBasisFuer, redirectUriFuer, runtimeFromRow, secretBoxFor,
  type ProviderRow,
} from "./sso-providers.ts";
import { testResultFor } from "./sso-provision.ts";
import type { ProvisioningOptions } from "./provisioning.ts";
import { clearDiscovery, clearTestResult, readTestResult } from "./oidc.ts";
import { kontoSchichtAn } from "./konto/schalter.ts";
import {
  SSO_TEMPLATES, type SsoAdminState, type SsoAuditEntry, type SsoCheckResult, type SsoEnvView, type SsoKind, type SsoMapping,
  type SsoProviderInput, type SsoProviderView, type SsoTemplate, type SsoTestResult,
} from "../src/shared/sso-types.ts";

const TIMEOUT_MS = 10_000;
const TEMPLATE_IDS = new Set<string>(SSO_TEMPLATES.map((t) => t.id));

function requireSsoAdmin(c: Context<AppEnv>, config: Config) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher" || !isAdmin(user, config)) throw new HttpError(403, "Die Anmeldung können nur Admins einrichten.");
  return user;
}

function viewOf(row: ProviderRow, config: Config, serverSecret: string): SsoProviderView {
  const basePath = basePathOf(row);
  const secretSet = !!row.secret_enc;
  const secretBroken = secretSet && secretBoxFor(serverSecret).open(row.secret_enc!) === null;
  return {
    id: row.id,
    template: (TEMPLATE_IDS.has(row.template) ? row.template : "oidc") as SsoTemplate,
    kind: row.kind,
    label: row.label,
    issuer: row.issuer,
    clientId: row.client_id,
    scopes: row.scopes,
    pkce: !!row.pkce,
    groupsClaim: row.groups_claim ?? "",
    rolesClaim: row.roles_claim ?? "",
    mapping: parseMapping(row.mapping_json),
    enabled: !!row.enabled,
    sort: row.sort,
    secretSet,
    ...(secretBroken ? { secretBroken: true } : {}),
    legacy: !!row.legacy,
    loginUrl: `${basePath}/login`,
    redirectUri: redirectUriFuer(config, basePath),
    updatedAt: row.updated_at,
  };
}

function envMapping(config: Config): SsoMapping {
  const source = config.classPattern?.source ?? "";
  return {
    teacherRoles: [...config.teacherRoles],
    teacherGroups: [...config.teacherGroups],
    teacherEmailDomains: [],
    teacherEmails: [],
    classSource: "groups",
    classPattern: config.classPattern === null ? "" : source === new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i").source ? null : source,
    classAllowlist: [...config.classAllowlist],
    adminGroups: [],
  };
}

function envView(db: Db, config: Config): SsoEnvView | null {
  const sso = config.sso;
  if (!sso.enabled || !sso.issuer || !sso.clientId) return null;
  return {
    label: sso.label,
    issuer: sso.issuer,
    clientId: sso.clientId,
    scopes: sso.scopes,
    pkce: sso.pkce,
    redirectUri: redirectUriFuer(config, ISERV_BASE, sso.redirectUri),
    loginUrl: `${ISERV_BASE}/login`,
    mapping: envMapping(config),
    adopted: listProviderRows(db).some((row) => row.legacy),
  };
}

// --- Prüfen der Eingaben ---

const str = (value: unknown, field: string, max: number, required = true): string => {
  if (value === undefined || value === null) {
    if (required) throw new HttpError(400, `${field} fehlt.`);
    return "";
  }
  if (typeof value !== "string") throw new HttpError(400, `${field} ist ungültig.`);
  const text = value.trim();
  if (required && !text) throw new HttpError(400, `${field} fehlt.`);
  if (text.length > max) throw new HttpError(400, `${field} ist zu lang.`);
  return text;
};

const strList = (value: unknown, field: string): string[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 500) throw new HttpError(400, `${field} ist ungültig.`);
  const out = value.map((item) => str(item, field, 200, false)).filter(Boolean);
  return [...new Set(out)];
};

export function checkIssuer(issuer: string, httpsOnly: boolean): URL {
  let url: URL;
  try { url = new URL(issuer); } catch { throw new HttpError(400, "Der Issuer ist keine gültige Adresse (z. B. https://meine-schule.de)."); }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new HttpError(400, "Der Issuer muss mit https:// beginnen.");
  if (httpsOnly && url.protocol !== "https:") throw new HttpError(400, "Der Issuer muss mit https:// beginnen (auf dem Schulserver ist nur https erlaubt).");
  if (url.search || url.hash || url.username || url.password) throw new HttpError(400, "Der Issuer darf keine Parameter, Anker oder Zugangsdaten enthalten.");
  return url;
}

function parseMappingInput(value: unknown): SsoMapping {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new HttpError(400, "Die Zuordnung ist ungültig.");
  const m = value as Record<string, unknown>;
  const classPattern = m.classPattern === null || m.classPattern === undefined ? null : str(m.classPattern, "Klassenmuster", 500, false);
  if (classPattern) {
    try { new RegExp(classPattern, "i"); } catch { throw new HttpError(400, "Das Klassenmuster ist kein gültiger regulärer Ausdruck."); }
  }
  return parseMapping(JSON.stringify({
    teacherRoles: strList(m.teacherRoles, "Lehrkraft-Rollen"),
    teacherGroups: strList(m.teacherGroups, "Lehrkraft-Gruppen"),
    teacherEmailDomains: strList(m.teacherEmailDomains, "E-Mail-Domains"),
    teacherEmails: strList(m.teacherEmails, "E-Mail-Adressen"),
    classSource: m.classSource === "groups" ? "groups" : "manual",
    classPattern,
    classAllowlist: strList(m.classAllowlist, "Klassen-Liste"),
    adminGroups: strList(m.adminGroups, "Admin-Gruppen"),
  }));
}

type Columns = {
  template: string; kind: SsoKind; label: string; issuer: string; client_id: string; scopes: string; pkce: number;
  groups_claim: string; roles_claim: string; mapping_json: string; enabled: number; sort: number;
};

const FIELD_OF: Record<keyof Columns, string> = {
  template: "template", kind: "kind", label: "label", issuer: "issuer", client_id: "clientId", scopes: "scopes", pkce: "pkce",
  groups_claim: "groupsClaim", roles_claim: "rolesClaim", mapping_json: "mapping", enabled: "enabled", sort: "sort",
};

/** Eingabe → Spalten; bei Änderungen nur die mitgeschickten Felder (übrige aus der Zeile) */
function columnsFrom(body: Record<string, unknown>, existing: ProviderRow | undefined, httpsOnly: boolean): Columns {
  const has = (key: keyof SsoProviderInput) => !existing || key in body;
  const template = has("template") ? str(body.template, "Vorlage", 20) : existing!.template;
  if (!TEMPLATE_IDS.has(template)) throw new HttpError(400, "Unbekannte Vorlage.");
  const kind = has("kind") ? body.kind : existing!.kind;
  if (kind !== "iserv" && kind !== "oidc") throw new HttpError(400, "Unbekannte Art des Anbieters.");
  const issuer = has("issuer") ? checkIssuer(str(body.issuer, "Issuer", 500), httpsOnly).href.replace(/\/+$/, "") : existing!.issuer;
  const scopes = has("scopes") ? str(body.scopes, "Scopes", 500).split(/\s+/).filter(Boolean).join(" ") : existing!.scopes;
  if (!scopes.split(" ").includes("openid")) throw new HttpError(400, "Die Scopes müssen „openid“ enthalten.");
  if (has("pkce") && body.pkce !== undefined && typeof body.pkce !== "boolean") throw new HttpError(400, "PKCE ist ungültig.");
  if (has("enabled") && body.enabled !== undefined && typeof body.enabled !== "boolean") throw new HttpError(400, "„Eingeschaltet“ ist ungültig.");
  const sort = has("sort") && body.sort !== undefined ? Number(body.sort) : existing?.sort ?? 0;
  if (!Number.isInteger(sort) || sort < 0 || sort > 1000) throw new HttpError(400, "Die Reihenfolge ist ungültig.");
  return {
    template,
    kind,
    label: has("label") ? str(body.label, "Beschriftung", 80) : existing!.label,
    issuer,
    client_id: has("clientId") ? str(body.clientId, "Client-ID", 300) : existing!.client_id,
    scopes,
    pkce: has("pkce") ? (body.pkce === false ? 0 : 1) : existing!.pkce,
    groups_claim: has("groupsClaim") ? str(body.groupsClaim, "Gruppen-Claim", 200, false) : existing!.groups_claim ?? "",
    roles_claim: has("rolesClaim") ? str(body.rolesClaim, "Rollen-Claim", 200, false) : existing!.roles_claim ?? "",
    mapping_json: has("mapping") ? JSON.stringify(parseMappingInput(body.mapping)) : existing!.mapping_json,
    enabled: has("enabled") ? (body.enabled === true ? 1 : 0) : existing!.enabled,
    sort,
  };
}

// --- Verbindung prüfen (Discovery + JWKS), ohne Geheimnis ---

async function fetchJson(url: string): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "follow", headers: { Accept: "application/json" } });
  let body: unknown = null;
  try { body = await response.json(); } catch { body = null; }
  return { status: response.status, body };
}

export async function checkConnection(issuerText: string, kind: SsoKind, httpsOnly: boolean): Promise<SsoCheckResult> {
  const steps: SsoCheckResult["steps"] = [];
  let issuer: URL;
  try {
    issuer = checkIssuer(issuerText, httpsOnly);
    steps.push({ label: "Adresse", ok: true, detail: issuer.href });
  } catch (error) {
    steps.push({ label: "Adresse", ok: false, detail: (error as Error).message });
    return { ok: false, steps };
  }
  const base = issuer.href.replace(/\/+$/, "");
  const discoveryUrl = `${base}/.well-known/openid-configuration`;
  let jwksUri: string | null = null;
  try {
    const { status, body } = await fetchJson(discoveryUrl);
    const doc = body as Record<string, unknown> | null;
    if (status !== 200 || !doc || typeof doc !== "object") throw new Error(`Antwort ${status} ohne Discovery-Dokument`);
    const missing = ["authorization_endpoint", "token_endpoint", "jwks_uri"].filter((key) => typeof doc[key] !== "string");
    if (missing.length) throw new Error(`es fehlt: ${missing.join(", ")}`);
    const reported = String(doc.issuer ?? "").replace(/\/+$/, "");
    if (reported !== base) {
      steps.push({ label: "Discovery", ok: false, detail: `Der Anbieter nennt sich „${reported}“. Diesen Wert als Issuer eintragen.` });
    } else {
      steps.push({ label: "Discovery", ok: true, detail: discoveryUrl });
    }
    jwksUri = String(doc.jwks_uri);
  } catch (error) {
    const message = (error as Error).name === "TimeoutError" ? "keine Antwort innerhalb von 10 Sekunden" : (error as Error).message;
    if (kind === "iserv") {
      steps.push({ label: "Discovery", ok: false, detail: `${message}. Für IServ werden dann die bekannten Pfade verwendet.` });
      jwksUri = `${issuer.origin}/iserv/auth/public/jwk`;
    } else {
      steps.push({ label: "Discovery", ok: false, detail: `${discoveryUrl}: ${message}` });
      return { ok: false, steps };
    }
  }
  try {
    const { status, body } = await fetchJson(jwksUri);
    const keys = (body as { keys?: unknown[] } | null)?.keys;
    if (status !== 200 || !Array.isArray(keys) || keys.length === 0) throw new Error(`Antwort ${status} ohne Schlüssel`);
    steps.push({ label: "Schlüssel (JWKS)", ok: true, detail: `${keys.length} Schlüssel` });
  } catch (error) {
    steps.push({ label: "Schlüssel (JWKS)", ok: false, detail: (error as Error).message });
  }
  return { ok: steps.every((step) => step.ok), steps };
}

// --- Routen ---

export function ssoAdminRoutes({ db, config, secret }: { db: Db; config: Config; secret: string }) {
  ensureSsoSchema(db);
  const app = new Hono<AppEnv>();
  const httpsOnly = config.isProduction;
  const box = secretBoxFor(secret);

  const state = (): SsoAdminState => ({
    env: envView(db, config),
    providers: listProviderRows(db).map((row) => viewOf(row, config, secret)),
    redirectBase: redirectBasisFuer(config),
    httpsOnly,
    defaultClassPattern: DEFAULT_CLASS_GROUP_PATTERN,
  });

  app.get("/", (c) => {
    requireSsoAdmin(c, config);
    return c.json(state());
  });

  app.post("/providers", async (c) => {
    const user = requireSsoAdmin(c, config);
    const body = await readJson(c);
    const cols = columnsFrom(body, undefined, httpsOnly);
    const clientSecret = str(body.clientSecret, "Client-Geheimnis", 2000, false);
    if (cols.enabled && !clientSecret) throw new HttpError(400, "Zum Einschalten fehlt das Client-Geheimnis.");
    const id = newId();
    const now = nowIso();
    const sort = "sort" in body ? cols.sort : (get<{ n: number | null }>(db, "SELECT MAX(sort) AS n FROM sso_providers")?.n ?? -1) + 1;
    run(
      db,
      `INSERT INTO sso_providers (id, kind, template, label, issuer, client_id, secret_enc, scopes, pkce, groups_claim, roles_claim, mapping_json, legacy, enabled, sort, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
      id, cols.kind, cols.template, cols.label, cols.issuer, cols.client_id, clientSecret ? box.seal(clientSecret) : null, cols.scopes, cols.pkce,
      cols.groups_claim, cols.roles_claim, cols.mapping_json, cols.enabled, sort, now, now,
    );
    audit(db, user.id, "provider.create", id, [...Object.values(FIELD_OF), ...(clientSecret ? ["clientSecret"] : [])]);
    return c.json(viewOf(providerRow(db, id)!, config, secret), 201);
  });

  app.put("/providers/:id", async (c) => {
    const user = requireSsoAdmin(c, config);
    const existing = providerRow(db, c.req.param("id"));
    if (!existing) throw new HttpError(404, "Diesen Anbieter gibt es nicht.");
    const body = await readJson(c);
    const cols = columnsFrom(body, existing, httpsOnly);
    const clientSecret = str(body.clientSecret, "Client-Geheimnis", 2000, false);
    const secretEnc = clientSecret ? box.seal(clientSecret) : existing.secret_enc;
    if (cols.enabled && (!secretEnc || box.open(secretEnc) === null)) throw new HttpError(400, "Zum Einschalten fehlt das Client-Geheimnis.");
    const changed = (Object.keys(FIELD_OF) as (keyof Columns)[]).filter((key) => String(cols[key]) !== String(existing[key] ?? "")).map((key) => FIELD_OF[key]);
    if (clientSecret) changed.push("clientSecret");
    if (!changed.length) return c.json(viewOf(existing, config, secret));
    // updated_at ändert sich immer: neuer Schlüssel im Discovery-Zwischenspeicher
    const now = nowIso();
    const updatedAt = now > existing.updated_at ? now : new Date(Date.parse(existing.updated_at) + 1).toISOString();
    run(
      db,
      `UPDATE sso_providers SET kind = ?, template = ?, label = ?, issuer = ?, client_id = ?, secret_enc = ?, scopes = ?, pkce = ?, groups_claim = ?,
         roles_claim = ?, mapping_json = ?, enabled = ?, sort = ?, updated_at = ? WHERE id = ?`,
      cols.kind, cols.template, cols.label, cols.issuer, cols.client_id, secretEnc, cols.scopes, cols.pkce, cols.groups_claim,
      cols.roles_claim, cols.mapping_json, cols.enabled, cols.sort, updatedAt, existing.id,
    );
    clearDiscovery(existing.id);
    audit(db, user.id, "provider.update", existing.id, changed);
    return c.json(viewOf(providerRow(db, existing.id)!, config, secret));
  });

  app.delete("/providers/:id", (c) => {
    const user = requireSsoAdmin(c, config);
    const existing = providerRow(db, c.req.param("id"));
    if (!existing) throw new HttpError(404, "Diesen Anbieter gibt es nicht.");
    transaction(db, () => {
      // Mit dem gemeinsamen Konto (KONTO_SCHICHT=an) bleibt ein Anbieter mit Anmeldungen bestehen: Seine user_identities-Zeilen sind die
      // einzige Spur, welche Personen über einen Fremd- oder Legacy-Aussteller angemeldet waren und deshalb nie automatisch verknüpft
      // werden dürfen (Plan 2.5a). Ein Fach-Admin könnte sie sonst tilgen. Deaktivieren (enabled = false) bleibt möglich.
      if (kontoSchichtAn() && get(db, "SELECT 1 AS x FROM user_identities WHERE provider_id = ? LIMIT 1", existing.id)) {
        throw new HttpError(409, "Dieser Anbieter hat Anmeldungen und kann nicht gelöscht werden, solange das gemeinsame Konto eingeschaltet ist. Schalte ihn stattdessen aus.", { code: "provider-in-use" });
      }
      run(db, "DELETE FROM user_identities WHERE provider_id = ?", existing.id);
      run(db, "DELETE FROM sso_providers WHERE id = ?", existing.id);
    });
    clearDiscovery(existing.id);
    audit(db, user.id, "provider.delete", existing.id);
    return c.json({ ok: true as const });
  });

  // .env-Anbieter in die Datenbank übernehmen: läuft weiter unter /auth/iserv (gleiche Redirect-URI, gleiche users.sub);
  // solange die .env-Werte gesetzt sind, haben sie Vorrang
  app.post("/adopt-env", (c) => {
    const user = requireSsoAdmin(c, config);
    const sso = config.sso;
    if (!sso.enabled || !sso.issuer || !sso.clientId || !sso.clientSecret) throw new HttpError(404, "In der .env ist keine Anmeldung eingerichtet.");
    if (listProviderRows(db).some((row) => row.legacy)) throw new HttpError(409, "Die Anmeldung aus der .env ist schon übernommen.");
    const id = newId();
    const now = nowIso();
    const sort = (get<{ n: number | null }>(db, "SELECT MIN(sort) AS n FROM sso_providers")?.n ?? 1) - 1;
    run(
      db,
      `INSERT INTO sso_providers (id, kind, template, label, issuer, client_id, secret_enc, scopes, pkce, groups_claim, roles_claim, mapping_json, legacy, enabled, sort, created_at, updated_at)
       VALUES (?, 'iserv', 'iserv', ?, ?, ?, ?, ?, ?, 'groups', 'roles', ?, 1, 1, ?, ?, ?)`,
      id, sso.label, sso.issuer, sso.clientId, box.seal(sso.clientSecret), sso.scopes, sso.pkce ? 1 : 0, JSON.stringify(envMapping(config)), Math.max(0, sort), now, now,
    );
    audit(db, user.id, "provider.adopt-env", id);
    return c.json(viewOf(providerRow(db, id)!, config, secret), 201);
  });

  app.post("/check", async (c) => {
    const user = requireSsoAdmin(c, config);
    const body = await readJson(c);
    const issuer = str(body.issuer, "Issuer", 500);
    const kind: SsoKind = body.kind === "iserv" ? "iserv" : "oidc";
    const result = await checkConnection(issuer, kind, httpsOnly);
    audit(db, user.id, "provider.check", typeof body.providerId === "string" ? body.providerId.slice(0, 64) : null);
    return c.json(result);
  });

  // Ergebnis der eigenen letzten Testanmeldung (nur im Speicher); die Vorschau folgt der aktuellen Zuordnung des Anbieters
  app.get("/test-result", (c) => {
    const user = requireSsoAdmin(c, config);
    const result = readTestResult(user.id);
    if (!result || result.error) return c.json(result);
    const provider = result.providerId === ENV_PROVIDER_ID ? envProvider(config) : (() => {
      const row = providerRow(db, result.providerId);
      return row ? runtimeFromRow(row, config, secret) : null;
    })();
    if (!provider) return c.json(result);
    const base: ProvisioningOptions = { teacherRoles: config.teacherRoles, teacherGroups: config.teacherGroups, classPattern: config.classPattern, classAllowlist: config.classAllowlist, secret };
    const fresh: SsoTestResult = { ...result, ...testResultFor(provider, result.claims, base, config.adminAccounts) };
    return c.json(fresh);
  });

  app.delete("/test-result", (c) => {
    const user = requireSsoAdmin(c, config);
    clearTestResult(user.id);
    return c.json({ ok: true as const });
  });

  app.get("/audit", (c) => {
    requireSsoAdmin(c, config);
    const rows = all<{ at: string; actor: string | null; action: string; provider_id: string | null; fields: string | null }>(
      db,
      // nur Einträge zu Anbietern; die des lokalen Admin-Zugangs zeigt der Reiter „Notfallzugang“ (gleiche Tabelle)
      "SELECT a.at, u.name AS actor, a.action, a.provider_id, a.fields FROM auth_audit a LEFT JOIN users u ON u.id = a.actor_id WHERE a.action LIKE 'provider.%' ORDER BY a.id DESC LIMIT 50",
    );
    const entries: SsoAuditEntry[] = rows.map((row) => ({ at: row.at, actor: row.actor, action: row.action, providerId: row.provider_id, fields: row.fields ? row.fields.split(",") : [] }));
    return c.json(entries);
  });

  return app;
}
