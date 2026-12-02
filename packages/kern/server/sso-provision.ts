// Provisionierung für Anbieter aus der Datenbank: Claims vorbereiten (Claim-Pfade für Gruppen/Rollen, Lehrkraft per E-Mail),
// Optionen je Anbieter aus der Zuordnung (mapping_json) bauen, nach der Anmeldung user_identities pflegen. Die eigentliche
// Anlage von Personen, Klassen und Mitgliedschaften bleibt provisionUser der App (server/provisioning.ts).
//
// users.sub: übernommene IServ-Anbieter (legacy) behalten das Subject unverändert (bestehende Konten bleiben verbunden),
// alle anderen bekommen „sso:<Anbieter-ID>:<sub>“ (Subjects verschiedener Anbieter können sich nie überschneiden).
// Lehrkraft per E-Mail-Domain oder Liste: eine Merkrolle (TEACHER_MARK) wird an die Rollen gehängt und zählt als Lehrkraft-Rolle.

import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, run, nowIso, type Db } from "@app/server/db.ts";
import { isTeacher, parseClaims, selectClassGroups, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { ensureSsoSchema } from "./sso-schema.ts";
import type { RuntimeProvider } from "./sso-providers.ts";
import type { SsoMapping, SsoTestGroup, SsoTestResult } from "../src/shared/sso-types.ts";

type Claims = Record<string, unknown>;

export const TEACHER_MARK = "merici-lehrkraft-per-email";

/** Wert an einem Claim-Pfad: erst der ganze Name (z. B. „iserv:groups“, URLs), sonst Punkte als Ebenen („realm_access.roles“) */
export function claimAt(claims: Claims, path: string): unknown {
  if (!path) return undefined;
  if (path in claims) return claims[path];
  let value: unknown = claims;
  for (const part of path.split(".")) {
    if (!value || typeof value !== "object") return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

function asList(value: unknown): unknown[] {
  if (Array.isArray(value)) return [...value];
  if (value && typeof value === "object") return Object.values(value);
  if (typeof value === "string" && value.trim()) return value.split(/[,\s]+/).filter(Boolean);
  return [];
}

export function teacherByEmail(email: unknown, mapping: SsoMapping): boolean {
  if (typeof email !== "string" || !email.includes("@")) return false;
  const address = email.trim().toLowerCase();
  const domain = address.slice(address.lastIndexOf("@") + 1);
  return mapping.teacherEmails.includes(address) || mapping.teacherEmailDomains.includes(domain);
}

/** Claims für provisionUser: Subject je Anbieter, Gruppen und Rollen an den Standardstellen, Merkrolle für Lehrkräfte per E-Mail */
export function prepareClaims(provider: RuntimeProvider, claims: Claims): Claims {
  if (provider.source === "env" || !provider.mapping) return claims;
  const out: Claims = { ...claims };
  const sub = typeof claims.sub === "string" ? claims.sub : null;
  if (sub && !provider.legacy) out.sub = `sso:${provider.id}:${sub}`;
  if (provider.kind !== "iserv") {
    // globale IServ-UUID nur bei IServ-Anbietern (sonst könnten fremde „uuid“-Claims Konten verknüpfen)
    delete out["iserv:uuid"];
    delete out.uuid;
  }
  const groups = claimAt(claims, provider.groupsClaim);
  delete out["iserv:groups"];
  if (groups === undefined || groups === null) delete out.groups;
  // Keycloak u. a. liefern Gruppenpfade („/Schule/Klasse 6b“): zählt der letzte Teil
  else out.groups = Array.isArray(groups) ? groups.map((g) => typeof g === "string" && g.startsWith("/") ? g.split("/").filter(Boolean).pop() ?? g : g) : groups;
  const roles = claimAt(claims, provider.rolesClaim);
  delete out["iserv:roles"];
  if (provider.kind === "iserv" && provider.groupsClaim === "groups" && groups === undefined && claims["iserv:groups"] !== undefined) out.groups = claims["iserv:groups"];
  let roleList: unknown[] | null = roles === undefined || roles === null ? null : asList(roles);
  if (provider.kind === "iserv" && provider.rolesClaim === "roles" && roleList === null && claims["iserv:roles"] !== undefined) roleList = asList(claims["iserv:roles"]);
  if (teacherByEmail(claims.email, provider.mapping)) roleList = [...(roleList ?? []), TEACHER_MARK];
  if (roleList === null) delete out.roles;
  else out.roles = roleList;
  return out;
}

function classPatternOf(mapping: SsoMapping): RegExp | null {
  if (mapping.classSource !== "groups") return null;
  if (mapping.classPattern === null) return new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i");
  if (!mapping.classPattern.trim()) return null;
  try { return new RegExp(mapping.classPattern.trim(), "i"); } catch { return null; }
}

/** Optionen für provisionUser aus der Zuordnung eines Anbieters (.env-Anbieter: die Optionen der App unverändert) */
export function provisioningFor(provider: RuntimeProvider, base: ProvisioningOptions): ProvisioningOptions {
  const mapping = provider.mapping;
  if (!mapping) return base;
  return {
    teacherRoles: [...mapping.teacherRoles, TEACHER_MARK].map(normalizeName),
    teacherGroups: mapping.teacherGroups.map(normalizeName),
    classPattern: classPatternOf(mapping),
    classAllowlist: mapping.classSource === "groups" ? mapping.classAllowlist.map(normalizeName) : [],
    secret: base.secret,
  };
}

function inGroups(groups: { name: string; act: string | null; key: string }[] | null, wanted: string[]): boolean {
  if (!groups || !wanted.length) return false;
  const set = new Set(wanted.map(normalizeName));
  return groups.some((group) => [group.name, group.act, group.key.replace(/^[a-z]+:/, "")].some((text) => !!text && set.has(normalizeName(text))));
}

/** Nach provisionUser: Verbindung Anbieter + Subject → Person merken, Admin aus Admin-Gruppen */
export function rememberIdentity(db: Db, provider: RuntimeProvider, rawSub: string, userId: string, preparedClaims: Claims) {
  if (provider.source === "env" || !provider.mapping) return;
  ensureSsoSchema(db);
  const parsed = parseClaims(preparedClaims);
  const admin = inGroups(parsed.groups, provider.mapping.adminGroups) ? 1 : 0;
  const now = nowIso();
  if (get(db, "SELECT 1 FROM user_identities WHERE provider_id = ? AND sub = ?", provider.id, rawSub)) {
    run(db, "UPDATE user_identities SET user_id = ?, is_admin = ?, last_login_at = ? WHERE provider_id = ? AND sub = ?", userId, admin, now, provider.id, rawSub);
  } else {
    run(db, "INSERT INTO user_identities (provider_id, sub, user_id, is_admin, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)", provider.id, rawSub, userId, admin, now, now);
  }
}

/** Testanmeldung: was würde mit diesen Claims passieren? Legt nichts an. */
export function previewLogin(provider: RuntimeProvider, claims: Claims, base: ProvisioningOptions): SsoTestResult["preview"] & { groups: SsoTestGroup[] | null; roles: string[] | null } {
  const prepared = prepareClaims(provider, claims);
  const options = provisioningFor(provider, base);
  const parsed = parseClaims(prepared);
  const warnings: string[] = [];
  if (parsed.groups === null) warnings.push("Kein Gruppen-Claim erhalten. Klassen werden nicht aus Gruppen abgeglichen.");
  if (parsed.roles === null && parsed.groups === null) warnings.push("Weder Rollen noch Gruppen erhalten. Ohne Zuordnung per E-Mail gilt die Person als Schüler:in.");
  const role = isTeacher(parsed, options) ? "teacher" : "student";
  const classes = parsed.groups ? selectClassGroups(parsed.groups, options) : [];
  const classKeys = new Set(classes.map((klass) => klass.key));
  const mapping = provider.mapping;
  const adminGroups = mapping?.adminGroups ?? [];
  const groups: SsoTestGroup[] | null = parsed.groups?.map((group) => ({
    key: group.key,
    name: group.name,
    act: group.act,
    value: group.act ?? group.name,
    teacher: options.teacherGroups.includes(normalizeName(group.name)) || (!!group.act && options.teacherGroups.includes(normalizeName(group.act))),
    klass: classKeys.has(group.key),
    admin: inGroups([group], adminGroups),
  })) ?? null;
  if (parsed.groups && parsed.groups.length > 0 && classes.length === 0 && mapping?.classSource !== "manual") warnings.push("Keine Gruppe passt zum Klassenmuster oder zur Liste der Klassen.");
  return {
    role,
    classes: classes.map((klass) => klass.name),
    admin: inGroups(parsed.groups, adminGroups),
    name: parsed.name,
    warnings,
    groups,
    roles: parsed.roles?.filter((r) => r !== TEACHER_MARK) ?? null,
  };
}

/** Ergebnis der Testanmeldung (Claims, Gruppen, Rollen, Vorschau) mit der aktuellen Zuordnung des Anbieters */
export function testResultFor(provider: RuntimeProvider, claims: Claims, base: ProvisioningOptions, adminAccounts: readonly string[]): Pick<SsoTestResult, "claims" | "groups" | "roles" | "preview"> {
  const { groups, roles, ...preview } = previewLogin(provider, claims, base);
  if (provider.source === "env") {
    // .env-Anbieter: Admins kommen aus ADMIN_ACCOUNTS
    const account = parseClaims(claims).account;
    preview.admin = !!account && adminAccounts.includes(account);
  }
  return { claims, groups, roles, preview };
}
