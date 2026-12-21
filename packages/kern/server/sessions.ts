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
import { istCookieDuplikat } from "./konto/cookie-waechter.ts";
import { entscheideZugang, kontoKontext, kontoPruefung, loescheKontoSitzungDesBrowsers } from "./konto/sitzung.ts";
import { verknuepfeFachSitzung } from "./konto/leerlauf.ts";
import { merkeCodeFachSitzung } from "./konto/codes.ts";
import { kontoAufraeumen } from "./konto/aufraeumen.ts";
import { fachSitzungGedeckelt } from "./konto/deckel.ts";

/** feste Kennung der Demo-Lehrkraft (Demo-Modus); die Demo-Daten jeder App (server/demo.ts) benutzen dieselbe */
export const DEMO_TEACHER_ID = "demo-teacher";

export const SESSION_COOKIE = serverProfil.cookies.session;
const DAY = 24 * 60 * 60 * 1000;

export interface SessionOptions {
  days: number;
  secure: boolean;
  /** feste Sitzung ohne Verlängerung (Anmeldung per Code, kern/server/login-codes.ts) */
  fixed?: boolean;
  /** spätestes Ende (Zeitpunkt in ms), z. B. Ablauf des Codes: genau, unabhängig davon, wie viel Zeit seit der Rechnung vergangen ist */
  bis?: number;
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

/** Legt eine Fach-Sitzung an und setzt das Cookie; liefert den Hash der Sitzungs-ID (Schlüssel in sessions) */
export function createSession(db: Db, c: Context, userId: string, options: SessionOptions): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date();
  const ende = Math.min(now.getTime() + options.days * DAY, options.bis ?? Infinity);
  const idHash = hashId(id);
  run(
    db,
    "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at, sliding) VALUES (?, ?, ?, ?, ?, ?)",
    idHash, userId, now.toISOString(), new Date(ende).toISOString(), now.toISOString(), options.fixed ? 0 : 1,
  );
  writeCookie(c, id, options.bis === undefined ? options : { ...options, days: Math.max(0, ende - now.getTime()) / DAY });
  return idHash;
}

const USER_SELECT = () => `u.*, ${ADMIN_ROLE_SQL} AS admin_role, ${SSO_ADMIN_SQL} AS sso_admin`;

/** Fach-Person mit den Admin-Feldern (admin_role, sso_admin) wie beim Laden der Sitzung, für isAdmin außerhalb einer Anfrage (Verwaltung, Paket 17) */
export function userMitAdminFeldern(db: Db, userId: string): UserRow | null {
  return get<UserRow>(db, `SELECT ${USER_SELECT()} FROM users u WHERE u.id = ?`, userId) ?? null;
}
type FachZeile = UserRow & { expires_at: string; renewed_at: string; sliding: number; session_created_at: string };

/**
 * Liest die Sitzung; verlängert sie höchstens einmal pro Stunde. Ohne Konto-Schicht (Standard) allein über das Fach-Cookie, wie immer.
 * Mit laufender Konto-Schicht zusätzlich: Sperre und Abmelde-Marke der Person; mit KONTO_SITZUNG=an im Fach außerdem Konto-Sitzung gegen
 * Fach-Cookie nach Tabelle 2.3 Nr. 1a (konto/sitzung.ts), das Ende mit der Konto-Sitzung und nach Leerlauf (konto/leerlauf.ts) und der Deckel alter Fach-Sitzungen ohne Zuordnung (konto/deckel.ts). Eine Anfrage mit doppeltem Fach-Cookie (Cookie-Wächter) gilt als abgemeldet.
 */
export function loadSession(db: Db, c: Context, options: SessionOptions): UserRow | null {
  if (istCookieDuplikat(c)) return null;
  const id = getCookie(c, SESSION_COOKIE);
  const idHash = id && id.length <= 200 ? hashId(id) : null;
  let row: FachZeile | null = null;
  if (idHash) {
    row = get<FachZeile>(
      db,
      `SELECT ${USER_SELECT()}, s.expires_at, s.renewed_at, s.sliding, s.created_at AS session_created_at
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?`,
      idHash,
    ) ?? null;
    if (row && Date.parse(row.expires_at) <= Date.now()) {
      run(db, "DELETE FROM sessions WHERE id_hash = ?", idHash);
      deleteCookie(c, SESSION_COOKIE, { path: "/", secure: options.secure });
      row = null;
    }
  }
  const k = kontoPruefung(() => kontoKontext(db, options.secure));
  if (k) {
    // Deckel alter Fach-Sitzungen (Plan 2.3 Nr. 4, konto/deckel.ts): nur mit KONTO_SITZUNG=an im Fach, nur ohne Zuordnung
    if (row && idHash) {
      const r = row;
      if (kontoPruefung(() => fachSitzungGedeckelt(k, { userId: r.id, angelegt: r.session_created_at, sliding: r.sliding, user: r as unknown as Record<string, unknown> }))) {
        run(db, "DELETE FROM sessions WHERE id_hash = ?", idHash);
        deleteCookie(c, SESSION_COOKIE, { path: "/", secure: options.secure });
        row = null;
      }
    }
    const zugang = kontoPruefung(() => entscheideZugang(k, c, row && idHash ? { userId: row.id, angelegt: row.session_created_at, idHash } : null));
    if (zugang.verwende !== "fach" && zugang.verwirfFach && idHash) {
      run(db, "DELETE FROM sessions WHERE id_hash = ?", idHash);
      deleteCookie(c, SESSION_COOKIE, { path: "/", secure: options.secure });
      row = null;
    }
    if (zugang.verwende === "keinen") return null;
    if (zugang.verwende === "konto") {
      // Weg 2 (Plan 2.3 Nr. 3): Konto-Sitzung gültig, Zuordnung frisch, kein Fach-Cookie: das Fach stellt ausdrücklich eine Fach-Sitzung
      // aus (gleitend wie bei IServ), damit Abmelde-Marke, Rückweg und Push-Prüfung an einer Fach-Zeile hängen
      const user = get<UserRow>(db, `SELECT ${USER_SELECT()} FROM users u WHERE u.id = ?`, zugang.userId);
      if (!user) return null;
      const code = zugang.code;
      if (code) {
        // Code-Sitzung (Paket 15): fest, endet spätestens mit der Konto-Sitzung; zum Code vermerkt, damit sie mit seinem Zurückziehen endet
        const rest = (Date.parse(code.bis) - Date.now()) / DAY;
        if (!(rest > 0)) return null;
        const fachHash = createSession(db, c, user.id, { ...options, days: rest, fixed: true });
        kontoPruefung(() => merkeCodeFachSitzung(k, fachHash, code.codeId, code.bis, code.fachCode));
        kontoPruefung(() => verknuepfeFachSitzung(k, fachHash, zugang.sitzung));
        // wie die Anmeldung mit einem Code je Fach: „zuletzt angemeldet“ für die Lehrkräfte dieses Fachs
        run(db, "UPDATE users SET has_logged_in = 1, last_login_at = ? WHERE id = ?", nowIso(), user.id);
        return user;
      }
      const fachHash = createSession(db, c, user.id, options);
      kontoPruefung(() => verknuepfeFachSitzung(k, fachHash, zugang.sitzung));
      return user;
    }
  }
  if (!row || !idHash) return null;
  const now = Date.now();
  if (row.sliding !== 0 && now - Date.parse(row.renewed_at) > 60 * 60 * 1000) {
    run(db, "UPDATE sessions SET expires_at = ?, renewed_at = ? WHERE id_hash = ?", new Date(now + options.days * DAY).toISOString(), nowIso(), idHash);
    writeCookie(c, id!, options);
  }
  const { expires_at: _e, renewed_at: _r, sliding: _s, session_created_at: _c, ...user } = row;
  return user;
}

/**
 * Beendet die Sitzung dieses Browsers: Fach-Zeile und Cookie, bei laufender Konto-Schicht auch die Konto-Sitzung (Zeile und Cookie).
 * Alle Anmeldeformen rufen das vor dem Ausstellen einer neuen Sitzung (Wechsel der Person am gemeinsamen Gerät), Abmelden ebenso.
 */
export function destroySession(db: Db, c: Context, options: SessionOptions) {
  kontoPruefung(() => loescheKontoSitzungDesBrowsers(db, c, options.secure));
  destroyFachSession(db, c, options);
}

/** Nur die Fach-Zeile und das Fach-Cookie dieses Browsers (die Konto-Sitzung bleibt): für die stille Anmeldung, die dieselbe Person im Fach anmeldet */
export function destroyFachSession(db: Db, c: Context, options: SessionOptions) {
  if (istCookieDuplikat(c)) return;
  const id = getCookie(c, SESSION_COOKIE);
  if (!id) return;
  run(db, "DELETE FROM sessions WHERE id_hash = ?", hashId(id));
  deleteCookie(c, SESSION_COOKIE, { path: "/", secure: options.secure });
}

export function cleanupExpired(db: Db) {
  run(db, "DELETE FROM sessions WHERE expires_at <= ?", nowIso());
  run(db, "DELETE FROM oidc_flows WHERE created_at <= ?", new Date(Date.now() - 10 * 60 * 1000).toISOString());
  // Konto-Schicht (Plan 5.1 „Löschfristen“): abgelaufene Konto-Sitzungen stündlich, Fristen und Aufbewahrung alle 20 Stunden; ohne Schicht nichts
  kontoAufraeumen(db);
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
