// Sitzungen: zufällige 32-Byte-ID im HttpOnly-Cookie, in der Datenbank nur als SHA-256-Hash.
// Gleitender Ablauf (Standard 30 Tage), damit Schüler:innen auf Schul-iPads angemeldet bleiben. Ausnahme: feste
// Sitzungen (sliding = 0) nach Anmeldung per Code laufen ohne Verlängerung ab.

import crypto from "node:crypto";
import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { all, get, run, nowIso, type Db, type UserRow } from "./db.ts";
import type { FormulaNotation, MathFont, PadLayout, TeacherRight, TextFont, TourState, User } from "../src/shared/api-types.ts";
import { cleanMethodPrefs, type CalcMethodPrefs } from "@schule/luecken/src/content/methods.ts";
import { DEMO_TEACHER_ID } from "./demo.ts";
import { extraAdminCheck } from "@schule/kern/server/admin-checks.ts";
import { SSO_ADMIN_SQL } from "@schule/kern/server/sso-admins.ts";
import { nameGuardForClasses } from "@schule/kern/server/name-guard.ts";
import { personNiveau } from "./access.ts";
import { freiRegelFuerUser, knobelFreiFuerUser } from "@schule/kern/server/class-free-practice.ts";
import { serverProfil } from "@schule/kern/server/profil.ts";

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

/** user_prefs.calc_methods (JSON) → gültige Wahl; kaputte/fremde Werte fallen weg */
export function parseCalcMethods(raw: string | null | undefined): CalcMethodPrefs {
  if (!raw) return {};
  try { return cleanMethodPrefs(JSON.parse(raw)); } catch { return {}; }
}

export function toApiUser(db: Db, user: UserRow, admin?: AdminOptions): User {
  const classIds = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? ORDER BY created_at", user.id).map((r) => r.class_id);
  const grades = all<{ grade: number }>(db, "SELECT DISTINCT COALESCE(c.grade_override, c.grade) AS grade FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND COALESCE(c.grade_override, c.grade) IS NOT NULL ORDER BY 1", user.id).map((r) => Number(r.grade));
  const mcp = user.role === "teacher" && Boolean(get(db, "SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'mcp'", user.id));
  // Namenssperre für Aufgaben: nur die gesperrten fiktiven Namen, keine echten (server/name-guard.ts)
  const nameGuard = user.role === "student" ? nameGuardForClasses(db, classIds) : [];
  // Einstieg (Tour): Schüler:innen und Lehrkräfte; ohne Zeile = noch nie angeboten
  const tour = get<{ state: TourState }>(db, "SELECT state FROM onboarding_tour WHERE user_id = ?", user.id)?.state ?? null;
  // Tastenfeld-Anordnung: nur wenn gewählt (sonst gilt der Standard im Client)
  const padLayout = get<{ pad_layout: PadLayout | null }>(db, "SELECT pad_layout FROM user_prefs WHERE user_id = ?", user.id)?.pad_layout ?? null;
  // Formelschrift: nur wenn gewählt (sonst Standard im Client)
  const textFont = get<{ text_font: TextFont | null }>(db, "SELECT text_font FROM user_prefs WHERE user_id = ?", user.id)?.text_font ?? null;
  const mathFont = get<{ math_font: MathFont | null }>(db, "SELECT math_font FROM user_prefs WHERE user_id = ?", user.id)?.math_font ?? null;
  const formulaNotation = user.role === "teacher" ? get<{ formula_notation: FormulaNotation | null }>(db, "SELECT formula_notation FROM user_prefs WHERE user_id = ?", user.id)?.formula_notation ?? null : null;
  const seenRaw = get<{ tours_seen: string | null }>(db, "SELECT tours_seen FROM user_prefs WHERE user_id = ?", user.id)?.tours_seen;
  let toursSeen: string[] = [];
  try { const v = seenRaw ? JSON.parse(seenRaw) : []; if (Array.isArray(v)) toursSeen = v.filter((x): x is string => typeof x === "string"); } catch { /* leer */ }
  const rights = user.role === "teacher" ? all<{ right_key: TeacherRight }>(db, "SELECT right_key FROM teacher_rights WHERE user_id = ? ORDER BY right_key", user.id).map((r) => r.right_key) : [];
  const niveau = user.role === "student" ? personNiveau(db, user.id) : null;
  // „Frei üben“ je Klasse: nur wenn eingeschränkt (sonst alles frei)
  const freiUeben = freiRegelFuerUser(db, user);
  const knobelFrei = knobelFreiFuerUser(db, user);
  // Rechenverfahren: nur Schüler:innen, nur gewählte Rechenarten (fehlend = noch nicht gefragt → Standard im Client)
  const calcMethods = user.role === "student" ? parseCalcMethods(get<{ calc_methods: string | null }>(db, "SELECT calc_methods FROM user_prefs WHERE user_id = ?", user.id)?.calc_methods) : {};
  return { id: user.id, name: user.name, role: user.role, classIds, grades, ...(niveau ? { niveau } : {}), ...(freiUeben ? { freiUeben } : {}), ...(knobelFrei ? { knobelFrei } : {}), ...(padLayout ? { padLayout } : {}), ...(mathFont ? { mathFont } : {}), ...(textFont && textFont !== "standard" ? { textFont } : {}), ...(formulaNotation ? { formulaNotation } : {}), ...(toursSeen.length ? { toursSeen } : {}), tour, ...(admin && isAdmin(user, admin) ? { isAdmin: true } : {}), ...(rights.length ? { rights } : {}), ...(mcp ? { mcp: true } : {}), ...(nameGuard.length ? { nameGuard } : {}), ...(Object.keys(calcMethods).length ? { calcMethods } : {}) };
}
