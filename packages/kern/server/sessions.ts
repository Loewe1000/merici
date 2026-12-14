// Sitzungen: zufällige 32-Byte-ID im HttpOnly-Cookie, in der Datenbank nur als SHA-256-Hash.
// Gleitender Ablauf (Standard 30 Tage), damit Schüler:innen auf Schul-iPads angemeldet bleiben. Ausnahme: feste
// Sitzungen (sliding = 0) nach Anmeldung per Code laufen ohne Verlängerung ab.
// Gemeinsam für alle Apps; `toApiUser` (Felder der Oberfläche, je App verschieden) liegt in `server/sessions.ts` der App.

import crypto from "node:crypto";
import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { get, run, nowIso, type Db, type UserRow } from "@app/server/db.ts";
import { extraAdminCheck } from "./admin-checks.ts";
import { SSO_ADMIN_SQL } from "./sso-admins.ts";
import { serverProfil } from "./profil.ts";

/** feste Kennung der Demo-Lehrkraft (Demo-Modus); die Demo-Daten jeder App (server/demo.ts) benutzen dieselbe */
export const DEMO_TEACHER_ID = "demo-teacher";

export const SESSION_COOKIE = serverProfil.cookies.session;
const DAY = 24 * 60 * 60 * 1000;

export interface SessionOptions {
  days: number;
  secure: boolean;
  /** feste Sitzung ohne Verlängerung (Anmeldung per Code, kern/server/login-codes.ts) */
  fixed?: boolean;
}

function hashId(id: string): string {
  return crypto.createHash("sha256").update(id).digest("hex");
}

function writeCookie(c: Context, id: string, options: SessionOptions) {
  setCookie(c, SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "Lax",
    secure: options.secure,
    path: "/",
    maxAge: Math.round(options.days * DAY / 1000),
  });
}

export function createSession(db: Db, c: Context, userId: string, options: SessionOptions) {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date();
  run(
    db,
    "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at, sliding) VALUES (?, ?, ?, ?, ?, ?)",
    hashId(id), userId, now.toISOString(), new Date(now.getTime() + options.days * DAY).toISOString(), now.toISOString(), options.fixed ? 0 : 1,
  );
  writeCookie(c, id, options);
}

/** Liest die Sitzung aus dem Cookie; verlängert sie höchstens einmal pro Stunde. */
export function loadSession(db: Db, c: Context, options: SessionOptions): UserRow | null {
  const id = getCookie(c, SESSION_COOKIE);
  if (!id || id.length > 200) return null;
  const idHash = hashId(id);
  const row = get<UserRow & { expires_at: string; renewed_at: string; sliding: number }>(
    db,
    `SELECT u.*, s.expires_at, s.renewed_at, s.sliding, ${ADMIN_ROLE_SQL} AS admin_role, ${SSO_ADMIN_SQL} AS sso_admin
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?`,
    idHash,
  );
  if (!row) return null;
  const now = Date.now();
  if (Date.parse(row.expires_at) <= now) {
    run(db, "DELETE FROM sessions WHERE id_hash = ?", idHash);
    deleteCookie(c, SESSION_COOKIE, { path: "/", secure: options.secure });
    return null;
  }
  if (row.sliding !== 0 && now - Date.parse(row.renewed_at) > 60 * 60 * 1000) {
    run(db, "UPDATE sessions SET expires_at = ?, renewed_at = ? WHERE id_hash = ?", new Date(now + options.days * DAY).toISOString(), nowIso(), idHash);
    writeCookie(c, id, options);
  }
  const { expires_at: _e, renewed_at: _r, sliding: _s, ...user } = row;
  return user;
}

export function destroySession(db: Db, c: Context, options: SessionOptions) {
  const id = getCookie(c, SESSION_COOKIE);
  if (!id) return;
  run(db, "DELETE FROM sessions WHERE id_hash = ?", hashId(id));
  deleteCookie(c, SESSION_COOKIE, { path: "/", secure: options.secure });
}

export function cleanupExpired(db: Db) {
  run(db, "DELETE FROM sessions WHERE expires_at <= ?", nowIso());
  run(db, "DELETE FROM oidc_flows WHERE created_at <= ?", new Date(Date.now() - 10 * 60 * 1000).toISOString());
}

export interface AdminOptions {
  /** IServ-Accountnamen (klein geschrieben), siehe ADMIN_ACCOUNTS */
  adminAccounts: readonly string[];
  demoMode: boolean;
}

/** SQL-Ausdruck für UserRow.admin_role (Tabelle users als „u“): Rolle „admin“ in user_roles (lokales Admin-Konto) */
export const ADMIN_ROLE_SQL = "EXISTS (SELECT 1 FROM user_roles ar WHERE ar.user_id = u.id AND ar.role = 'admin')";

/**
 * Admin = Lehrkraft mit Accountname aus ADMIN_ACCOUNTS, im Demo-Modus die Demo-Lehrkraft, mit Rolle „admin“ in user_roles
 * (user.admin_role, gesetzt beim Laden der Sitzung bzw. des MCP-Schlüssels; kern/server/local-admin.ts) oder laut einer
 * registrierten Quelle (Einhängepunkt für Admin-Gruppen eines Anmeldeanbieters: registerAdminCheck in kern/server/admin-checks.ts).
 */
export function isAdmin(user: UserRow | null, options: AdminOptions): boolean {
  if (!user || user.role !== "teacher") return false;
  if (options.demoMode && user.id === DEMO_TEACHER_ID && user.origin === "demo") return true;
  if (user.account && options.adminAccounts.includes(user.account.toLowerCase())) return true;
  if (user.admin_role) return true;
  return extraAdminCheck(user, options);
}
