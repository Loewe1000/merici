// Zugang über MCP: Rolle „MCP“ (vergibt der Admin), Schlüssel je Lehrkraft (nur als SHA-256-Hash gespeichert, einmal
// angezeigt), Prüfung eines Bearer-Schlüssels, Ratenbegrenzung je Schlüssel und Protokoll der Werkzeugaufrufe.
//
// Ein Schlüssel gilt nur, solange er nicht widerrufen ist, die Person Lehrkraft ist UND die Rolle „MCP“ hat. Rolle
// entziehen widerruft zusätzlich alle Schlüssel (sie bleiben auch nach erneuter Vergabe ungültig).

import crypto from "node:crypto";
import { MCP_SCOPES, type McpScope, type McpTokenInfo } from "@app/src/shared/api-types.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError } from "../errors.ts";
export { RateLimiter, REQUESTS_PER_MINUTE } from "./rate.ts";
import { SSO_ADMIN_SQL } from "../sso-admins.ts";
import { fachPersonGesperrt, kontoKontext, kontoPruefung } from "../konto/sitzung.ts";
import { kontoFach, kontoRoh } from "../konto/db.ts";
import { fachZeileDerPerson, liesMcpBeleg, nimmFachAusMcpSchluesseln } from "../konto/mcp-schluessel.ts";
import { kontoVerwaltungAn } from "../konto/schalter.ts";
import { istInternerAufruf } from "../kennzahlen/intern.ts";
import { mcpAblaufAktiv, mcpSchluesselAbgelaufen, widerrufeAbgelaufeneSchluessel } from "../konto/mcp-ablauf.ts";

export const MCP_ROLE = "mcp";
/** Präfix der Schlüssel (erkennbar in Konfigurationsdateien) */
const TOKEN_PREFIX = "mmk_";
export const MAX_TOKENS_PER_USER = 10;
/** Rückgängig-Codes und Protokoll so lange aufbewahren */
const UNDO_DAYS = 14;
const AUDIT_DAYS = 180;

const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

export function hasMcpRole(db: Db, userId: string): boolean {
  return Boolean(get(db, "SELECT 1 FROM user_roles WHERE user_id = ? AND role = ?", userId, MCP_ROLE));
}

/** Rolle vergeben (nur Lehrkräfte); schon vorhanden → unverändert */
export function grantMcpRole(db: Db, target: UserRow, grantedBy: Pick<UserRow, "id"> | null) {
  if (target.role !== "teacher") throw new HttpError(400, "Die Rolle „MCP“ gibt es nur für Lehrkräfte.");
  run(db, "INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, role) DO NOTHING", target.id, MCP_ROLE, grantedBy?.id ?? null, nowIso());
}

/** Rolle entziehen: alle Schlüssel werden sofort ungültig, und dieses Fach fällt aus den Schlüsseln für alle Fächer (Konto-Schicht) */
export function revokeMcpRole(db: Db, userId: string) {
  transaction(db, () => {
    run(db, "DELETE FROM user_roles WHERE user_id = ? AND role = ?", userId, MCP_ROLE);
    run(db, "UPDATE mcp_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL", nowIso(), userId);
    const roh = kontoRoh(db);
    const fach = kontoFach(db);
    if (roh && fach) nimmFachAusMcpSchluesseln(roh, fach, userId);
  });
}

interface TokenRow {
  id: string;
  user_id: string;
  label: string;
  token_hash: string;
  scopes: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export const parseScopes = (text: string): McpScope[] => text.split(",").filter((s): s is McpScope => (MCP_SCOPES as readonly string[]).includes(s));

const toInfo = (row: TokenRow): McpTokenInfo => ({
  id: row.id,
  label: row.label,
  scopes: parseScopes(row.scopes),
  createdAt: row.created_at,
  lastUsedAt: row.last_used_at,
});

/** gültige (nicht widerrufene) Schlüssel der Lehrkraft, neueste zuerst */
export function listTokens(db: Db, userId: string): McpTokenInfo[] {
  widerrufeAbgelaufeneSchluessel(db, { userId });   // nur mit KONTO_MCP_ABLAUF=an (Plan 2.3)
  return all<TokenRow>(db, "SELECT * FROM mcp_tokens WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC", userId).map(toInfo);
}

/** Neuer Schlüssel; der Klartext wird nur hier zurückgegeben. */
export function createToken(db: Db, user: UserRow, rawLabel: unknown, rawScopes: unknown): { token: string; info: McpTokenInfo } {
  widerrufeAbgelaufeneSchluessel(db, { userId: user.id });   // abgelaufene zählen nicht gegen die Höchstzahl (nur mit KONTO_MCP_ABLAUF=an)
  if (!hasMcpRole(db, user.id)) throw new HttpError(403, "Für MCP-Schlüssel brauchst du die Rolle „MCP“ (vergibt der Admin).");
  const label = typeof rawLabel === "string" ? rawLabel.replace(/\s+/g, " ").trim() : "";
  if (label.length < 1 || label.length > 60) throw new HttpError(400, "Bezeichnung: bitte 1–60 Zeichen.");
  if (!Array.isArray(rawScopes) || rawScopes.length === 0 || !rawScopes.every((s) => typeof s === "string" && (MCP_SCOPES as readonly string[]).includes(s))) {
    throw new HttpError(400, `Bitte mindestens einen Bereich wählen (${MCP_SCOPES.join(", ")}).`);
  }
  const scopes = MCP_SCOPES.filter((s) => rawScopes.includes(s));
  const active = Number(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM mcp_tokens WHERE user_id = ? AND revoked_at IS NULL", user.id)!.n);
  if (active >= MAX_TOKENS_PER_USER) throw new HttpError(409, `Höchstens ${MAX_TOKENS_PER_USER} Schlüssel. Bitte erst einen alten widerrufen.`);
  const token = TOKEN_PREFIX + crypto.randomBytes(32).toString("base64url");
  const row: TokenRow = { id: newId(), user_id: user.id, label, token_hash: sha256(token), scopes: scopes.join(","), created_at: nowIso(), last_used_at: null, revoked_at: null };
  run(db, "INSERT INTO mcp_tokens (id, user_id, label, token_hash, scopes, created_at) VALUES (?, ?, ?, ?, ?, ?)", row.id, row.user_id, row.label, row.token_hash, row.scopes, row.created_at);
  return { token, info: toInfo(row) };
}

export function revokeToken(db: Db, userId: string, tokenId: string) {
  const result = run(db, "UPDATE mcp_tokens SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL", nowIso(), tokenId, userId);
  if (Number(result.changes) === 0) throw new HttpError(404, "Diesen Schlüssel gibt es nicht (mehr).");
}

export interface McpAuth {
  user: UserRow;
  tokenId: string;
  scopes: McpScope[];
}

/** Person mit admin_role (Rolle „admin“, lokales Admin-Konto) und sso_admin (Admin-Gruppe eines Anbieters), für isAdmin wie beim Laden der Sitzung */
const ladeMcpPerson = (db: Db, userId: string) =>
  get<UserRow>(db, `SELECT u.*, EXISTS (SELECT 1 FROM user_roles ar WHERE ar.user_id = u.id AND ar.role = 'admin') AS admin_role, ${SSO_ADMIN_SQL} AS sso_admin FROM users u WHERE u.id = ?`, userId);

/**
 * Prüft „Authorization: Bearer …“: Hash bekannt, nicht widerrufen, Lehrkraft mit Rolle „MCP“. Sonst null.
 * „zuletzt benutzt“ wird höchstens einmal pro Minute geschrieben. Mit KONTO_MCP_ABLAUF=an (Standard aus) läuft ein Schlüssel 90 Tage nach
 * der letzten Benutzung (nie benutzt: nach der Erzeugung) ab und wird dabei widerrufen (konto/mcp-ablauf.ts, Plan 2.3).
 */
export function authenticate(db: Db, header: string | undefined, opt: { env?: Record<string, string | undefined>; jetzt?: number } = {}): McpAuth | null {
  const match = /^Bearer\s+(\S+)$/i.exec(header?.trim() ?? "");
  if (!match || match[1].length > 200 || !match[1].startsWith(TOKEN_PREFIX)) return null;
  const hash = sha256(match[1]);
  const row = get<TokenRow & { role: string }>(
    db,
    `SELECT t.*, u.role FROM mcp_tokens t JOIN users u ON u.id = t.user_id
     JOIN user_roles r ON r.user_id = t.user_id AND r.role = ?
     WHERE t.token_hash = ? AND t.revoked_at IS NULL`,
    MCP_ROLE, hash,
  );
  // Vergleich in konstanter Zeit (die Suche lief über den Hash, das hier ist nur die zweite Absicherung)
  if (!row || row.role !== "teacher" || !crypto.timingSafeEqual(Buffer.from(row.token_hash), Buffer.from(hash))) return null;
  if (mcpAblaufAktiv(opt.env) && mcpSchluesselAbgelaufen(row, opt.jetzt ?? Date.now())) {
    widerrufeAbgelaufeneSchluessel(db, opt);
    return null;
  }
  // Sperre der Konto-Person (Plan 2.3): nur über die Zuordnung (fach, users.id), nie über account; ohne Konto-Schicht oder Zuordnung ohne Wirkung.
  // Fail-closed: Scheitert die Prüfung, wirft sie einen HttpError 503 (der MCP-Handler antwortet damit).
  if (fachPersonGesperrt(db, row.user_id, opt.env)) return null;
  const user = ladeMcpPerson(db, row.user_id);
  if (!user) return null;
  const now = opt.jetzt ?? Date.now();
  if (!row.last_used_at || now - Date.parse(row.last_used_at) > 60_000) run(db, "UPDATE mcp_tokens SET last_used_at = ? WHERE id = ?", new Date(now).toISOString(), row.id);
  return { user, tokenId: row.id, scopes: parseScopes(row.scopes) };
}

export type InternesUrteil = { art: "kein-beleg" | "ungueltig" | "verboten" } | { art: "ok"; auth: McpAuth };

/**
 * Zweiter Anmeldeweg (Paket 17.6): Aufruf des gemeinsamen MCP-Servers (mcp/gesamt.ts) mit x-konto-intern und signiertem Beleg (Person, Schlüssel-id,
 * Bereiche, dieses Fach, 60 Sekunden). Nur mit KONTO_VERWALTUNG und laufender Konto-Schicht; ohne Beleg oder Schalter „kein-beleg“, dann gilt wie immer
 * der Schlüssel des Fachs. Das Fach entscheidet selbst: Fach-Person über die Zuordnung des Kontos, Lehrkraft, Rolle „MCP“, nicht gesperrt. Bereiche sind der
 * Schnitt aus Beleg und MCP_SCOPES. Im Protokoll steht der Schlüssel als `konto:<id>`.
 */
export function authenticateIntern(db: Db, kopf: { intern: string | undefined; beleg: string | undefined }, opt: { env?: Record<string, string | undefined>; jetzt?: number } = {}): InternesUrteil {
  if (!kopf.beleg || !kontoVerwaltungAn(opt.env)) return { art: "kein-beleg" };
  if (!istInternerAufruf(kopf.intern, opt.env)) return { art: "ungueltig" };
  return kontoPruefung((): InternesUrteil => {
    const k = kontoKontext(db, true, opt.env);
    const beleg = k ? liesMcpBeleg(kopf.beleg, k.fach, opt.env, opt.jetzt) : null;
    if (!k || !beleg) return { art: "ungueltig" };
    const z = fachZeileDerPerson(k.roh, beleg.person, k.fach);
    const user = z ? ladeMcpPerson(db, z.user_id) : undefined;
    const scopes = MCP_SCOPES.filter((s) => (beleg.bereiche as readonly string[]).includes(s));
    if (!user || user.role !== "teacher" || !hasMcpRole(db, user.id) || fachPersonGesperrt(db, user.id, opt.env) || scopes.length === 0) return { art: "verboten" };
    return { art: "ok", auth: { user, tokenId: `konto:${beleg.schluessel}`, scopes } };
  });
}

// ---------------------------------------------------------------------------
// Protokoll (ohne Inhalte) und Rückgängig-Codes

const ID_LIKE = /^[\w:.-]{1,100}$/;

/** Nur ID-artige Werte aus den Argumenten (keine Texte wie Titel oder Hinweise) */
export function idsOf(args: unknown): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  const keys = ["klasse", "klassen", "id", "serie", "plan", "uebung", "uebungen", "was", "code"];
  const walk = (value: unknown, prefix: string) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return;
    for (const [key, raw] of Object.entries(value)) {
      if (!keys.includes(key)) continue;
      const name = prefix + key;
      if (typeof raw === "string" && ID_LIKE.test(raw)) out[name] = raw;
      else if (Array.isArray(raw)) {
        const ids = raw.filter((v): v is string => typeof v === "string" && ID_LIKE.test(v)).slice(0, 50);
        if (ids.length) out[name] = ids;
      } else if (raw && typeof raw === "object") walk(raw, name + ".");
    }
  };
  walk(args, "");
  return out;
}

export function audit(db: Db, auth: McpAuth, tool: string, args: unknown, ok: boolean) {
  const ids = idsOf(args);
  run(
    db,
    "INSERT INTO mcp_audit (user_id, token_id, tool, ids_json, ok, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    auth.user.id, auth.tokenId, tool, Object.keys(ids).length ? JSON.stringify(ids) : null, ok ? 1 : 0, nowIso(),
  );
}

const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Kurzer Code für ein AssignUndo (gilt 14 Tage, nur für dieselbe Lehrkraft) */
export function storeUndo(db: Db, userId: string, undo: object): string {
  for (let attempt = 0; attempt < 5; attempt++) {
    const bytes = crypto.randomBytes(6);
    const code = "R-" + [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
    const result = run(db, "INSERT INTO mcp_undo (code, user_id, undo_json, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(code) DO NOTHING", code, userId, JSON.stringify(undo), nowIso());
    if (Number(result.changes) === 1) return code;
  }
  throw new HttpError(500, "Rückgängig-Code konnte nicht angelegt werden.");
}

/** Code einlösen (einmalig); unbekannt, fremd oder abgelaufen → 404 */
export function takeUndo(db: Db, userId: string, code: string): Record<string, unknown> {
  const cutoff = new Date(Date.now() - UNDO_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const row = get<{ undo_json: string }>(db, "SELECT undo_json FROM mcp_undo WHERE code = ? AND user_id = ? AND created_at > ?", code.trim().toUpperCase(), userId, cutoff);
  if (!row) throw new HttpError(404, "Diesen Rückgängig-Code gibt es nicht (mehr). Er ist schon benutzt oder älter als 14 Tage.");
  return JSON.parse(row.undo_json) as Record<string, unknown>;
}

export function forgetUndo(db: Db, code: string) {
  run(db, "DELETE FROM mcp_undo WHERE code = ?", code.trim().toUpperCase());
}

/** Aufräumen (stündlich aus index.ts): alte Rückgängig-Codes und Protokollzeilen */
export function cleanupMcp(db: Db) {
  widerrufeAbgelaufeneSchluessel(db);   // nur mit KONTO_MCP_ABLAUF=an
  const day = 24 * 60 * 60 * 1000;
  run(db, "DELETE FROM mcp_undo WHERE created_at <= ?", new Date(Date.now() - UNDO_DAYS * day).toISOString());
  run(db, "DELETE FROM mcp_audit WHERE created_at <= ?", new Date(Date.now() - AUDIT_DAYS * day).toISOString());
}
