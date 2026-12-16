// Einrichtung und lokaler Admin-Zugang (alle Apps). Damit geht ein Server ohne .env-Kenntnisse in Betrieb und bleibt
// erreichbar, wenn die Anmeldung über IServ o. Ä. ausfällt.
//
// Einrichtungsassistent (/einrichtung, Client: kern/src/ui/Setup.tsx):
// - offen nur, solange es keinen Admin gibt: kein ADMIN_ACCOUNTS, keine Rolle „admin“ in user_roles, keine registrierte
//   Admin-Quelle (kern/server/admin-checks.ts, z. B. Admin-Gruppe eines Anmeldeanbieters) und noch nie eingerichtet.
// - Schutz: Einmal-Token, beim Serverstart ins Log geschrieben („Einrichtung: …/einrichtung#token=…“; im Fragment, damit
//   es nie in Proxy-Logs landet), wird per POST im JSON-Körper geschickt. Nach der Einrichtung ist der Assistent dauerhaft
//   aus (app_settings „local-admin:setup-done“), auch wenn später alle Admins wieder weg sind: dann hilft die CLI.
// - legt ein lokales Admin-Konto an (users.origin = 'local', Lehrkraft mit Rolle „admin“) und den Schulnamen.
//
// Lokaler Admin-Zugang (/verwaltung/anmelden, Client: kern/src/ui/AdminLogin.tsx):
// - Anmeldename und Passwort; nur Konten mit Rolle „admin“ und lokalem Passwort.
// - gedrosselt je Adresse und insgesamt (nur Fehlversuche zählen, wie bei den Anmeldecodes); höchstens zwei
//   Passwortprüfungen gleichzeitig (scrypt braucht je Prüfung 128 MB).
// - feste Sitzung von 8 Stunden ohne Verlängerung (sessions.sliding = 0).
// - in der Verwaltung abschaltbar (app_settings „local-admin:enabled“); LOCAL_ADMIN=force in der .env schaltet ihn wieder ein.
// Passwörter: scrypt (N = 2^17, r = 8, p = 1, eigenes Salz je Konto), mindestens 12 Zeichen.
// Protokoll (auth_audit): Einrichtung, Anmeldungen (auch Fehlversuche, ohne eingegebene Werte), Passwortänderungen, Schalter.
// CLI für den Server: packages/kern/scripts/admin-reset-password.ts (npm run admin:reset-password in jeder App).

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { createSession, destroySession, isAdmin, type SessionOptions } from "./sessions.ts";
import { HttpError, readJson } from "./errors.ts";
import { weigereBeiCookieDuplikat } from "./konto/cookie-waechter.ts";
import { geraetAus } from "./konto/leerlauf.ts";
import { entzieheKontoSitzungen, merkeFachAnmeldung, weigereGesperrte } from "./konto/sitzung.ts";
import { clientIp } from "./reports.ts";
import { adminConfiguredByChecks } from "./admin-checks.ts";
import { liesSchulEinstellung, schulEinstellungGlobal, schulnameAusEinrichtung } from "./konto/schul-einstellung.ts";
import { ADMIN_ROLE, LOCAL_ORIGIN } from "./local-admin-schema.ts";
import { LOCAL_ADMIN_MIN_PASSWORD, type AdminLoginStatus, type AuthAuditEntry, type LocalAdminSettings, type SetupStatus } from "../src/shared/local-admin-types.ts";

/** Sitzung nach lokaler Admin-Anmeldung (Stunden, fest) */
export const LOCAL_ADMIN_SESSION_HOURS = 8;
export const MIN_PASSWORD_LENGTH = LOCAL_ADMIN_MIN_PASSWORD;
const MAX_PASSWORD_LENGTH = 256;
/** Drosselung: Fehlversuche je Adresse bzw. insgesamt im Zeitfenster */
export const ADMIN_FAILS_PER_IP = 10;
export const ADMIN_FAILS_TOTAL = 100;
const WINDOW_MS = 15 * 60 * 1000;
/** gleichzeitige scrypt-Rechnungen */
const MAX_HASHING = 2;

export const SETTING_ENABLED = "local-admin:enabled";
export const SETTING_SETUP_DONE = "local-admin:setup-done";
export const SETTING_SCHOOL_NAME = "school-name";

export interface LocalAdminConfig {
  adminAccounts: readonly string[];
  demoMode: boolean;
  publicUrl: string;
  trustProxyHops?: number;
}

// ---------------------------------------------------------------------------
// Passwort (scrypt)

const SCRYPT = { logN: 17, r: 8, p: 1, keylen: 64 };
const SCRYPT_MAXMEM = 256 * 1024 * 1024;

function scrypt(password: string, salt: Buffer, logN: number, r: number, p: number, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password.normalize("NFC"), salt, keylen, { N: 2 ** logN, r, p, maxmem: SCRYPT_MAXMEM }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

let hashing = 0;
/** begrenzt gleichzeitige Rechnungen; null = gerade zu viele */
async function limited<T>(fn: () => Promise<T>): Promise<T | null> {
  if (hashing >= MAX_HASHING) return null;
  hashing++;
  try { return await fn(); } finally { hashing--; }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT.logN, SCRYPT.r, SCRYPT.p, SCRYPT.keylen);
  return ["scrypt", SCRYPT.logN, SCRYPT.r, SCRYPT.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [logN, r, p] = parts.slice(1, 4).map(Number);
  if (![logN, r, p].every((n) => Number.isInteger(n) && n > 0) || logN! > 22) return false;
  const expected = Buffer.from(parts[5]!, "base64url");
  const key = await scrypt(password, Buffer.from(parts[4]!, "base64url"), logN!, r!, p!, expected.length || 64);
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

/** Vergleichs-Hash für unbekannte Anmeldenamen (gleiche Rechenzeit, verrät nicht, ob es das Konto gibt) */
let dummyHash: Promise<string> | null = null;
const dummy = () => (dummyHash ??= hashPassword(crypto.randomBytes(16).toString("hex")));

// ---------------------------------------------------------------------------
// Eingaben

/** Anmeldename oder E-Mail: klein, ohne Leerzeichen am Rand */
export function normalizeLogin(input: unknown): string {
  if (typeof input !== "string") throw new HttpError(400, "Bitte einen Anmeldenamen eingeben.");
  const login = input.trim().toLowerCase();
  if (login.length < 3) throw new HttpError(400, "Der Anmeldename braucht mindestens 3 Zeichen.");
  if (login.length > 120) throw new HttpError(400, "Der Anmeldename ist zu lang.");
  if (!/^[a-z0-9._@+-]+$/.test(login)) throw new HttpError(400, "Der Anmeldename darf nur Buchstaben ohne Umlaute, Ziffern und . _ - + @ enthalten.");
  return login;
}

export function checkNewPassword(input: unknown): string {
  if (typeof input !== "string" || input.length < MIN_PASSWORD_LENGTH) throw new HttpError(400, `Das Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`);
  if (input.length > MAX_PASSWORD_LENGTH) throw new HttpError(400, "Das Passwort ist zu lang.");
  return input;
}

/** Name o. Ä. aus einer Eingabe: Leerzeichen zusammengefasst; what z. B. „einen Namen“ für die Fehlermeldung */
export function cleanName(input: unknown, what: string, max: number, required: boolean): string {
  const value = typeof input === "string" ? input.trim().replace(/\s+/g, " ") : "";
  if (required && !value) throw new HttpError(400, `Bitte ${what} eingeben.`);
  if (value.length > max) throw new HttpError(400, `${what[0]!.toUpperCase()}${what.slice(1)} ist zu lang.`);
  return value;
}

// ---------------------------------------------------------------------------
// Einstellungen, Protokoll

export function getSetting(db: Db, key: string): string | null {
  return get<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = ?", key)?.value ?? null;
}

export function setSetting(db: Db, key: string, value: string, by: string | null) {
  run(
    db,
    "INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at",
    key, value, by, nowIso(),
  );
}

/** Ein Eintrag in auth_audit (detail ohne Passwörter, Token oder eingegebene Werte) */
export function audit(db: Db, actorId: string | null, action: string, detail: string | null = null) {
  run(db, "INSERT INTO auth_audit (at, actor_id, action, detail) VALUES (?, ?, ?, ?)", nowIso(), actorId, action, detail);
}

export function listAudit(db: Db, limit = 30): AuthAuditEntry[] {
  return all<{ at: string; action: string; name: string | null; detail: string | null }>(
    db, // ohne Einträge zu Anmeldeanbietern (provider.*, Reiter „Anmeldung“); gleiche Tabelle, kern/server/auth-audit-schema.ts
    "SELECT a.at, a.action, u.name, a.detail FROM auth_audit a LEFT JOIN users u ON u.id = a.actor_id WHERE a.action NOT LIKE 'provider.%' ORDER BY a.id DESC LIMIT ?", limit,
  ).map((row) => ({ at: row.at, action: row.action, actorName: row.name, detail: row.detail }));
}

/** Schulname: SCHOOL_NAME aus der .env vor dem Wert für alle Fächer (gemeinsamer Container mit Konto-Schicht und KONTO_VERWALTUNG, Paket 17.3), dann
 *  dem Wert aus der Einrichtung im Fach, sonst der Standard der App. Für GET /api/config: schoolName: schoolNameOf(db, config.schoolName) */
export function schoolNameOf(db: Db, fallback: string): string {
  return liesSchulEinstellung(db, "schulname", () => getSetting(db, SETTING_SCHOOL_NAME) || fallback).wert;
}

/** LOCAL_ADMIN=force in der .env */
export const localAdminForced = (env: NodeJS.ProcessEnv = process.env) => env.LOCAL_ADMIN?.trim().toLowerCase() === "force";

export function localLoginEnabled(db: Db): boolean {
  return localAdminForced() || getSetting(db, SETTING_ENABLED) !== "0";
}

// ---------------------------------------------------------------------------
// Admins, Konten

export function hasAdminRole(db: Db, userId: string): boolean {
  return Boolean(get(db, "SELECT 1 FROM user_roles WHERE user_id = ? AND role = ?", userId, ADMIN_ROLE));
}

/** Gibt es irgendeinen Admin (ADMIN_ACCOUNTS, Rolle admin, registrierte Quelle)? Die Demo-Lehrkraft zählt nicht. */
export function hasAnyAdmin(db: Db, config: Pick<LocalAdminConfig, "adminAccounts">): boolean {
  if (config.adminAccounts.length > 0) return true;
  if (get(db, "SELECT 1 FROM user_roles WHERE role = ? LIMIT 1", ADMIN_ROLE)) return true;
  return adminConfiguredByChecks(db);
}

export function setupNeeded(db: Db, config: Pick<LocalAdminConfig, "adminAccounts">): boolean {
  return getSetting(db, SETTING_SETUP_DONE) === null && !hasAnyAdmin(db, config);
}

/** Link im Hinweis „Noch keine Anmeldung eingerichtet“ (GET /api/config → setupUrl, nur ohne Anbieter und ohne Demo):
 *  solange es keinen Admin gibt die Einrichtung, danach der lokale Admin-Zugang (dort richtet der Admin einen Anbieter ein). */
export function setupLinkOf(db: Db, config: Pick<LocalAdminConfig, "adminAccounts">): string | undefined {
  if (setupNeeded(db, config)) return "/einrichtung";
  return localLoginEnabled(db) ? "/verwaltung/anmelden" : undefined;
}

/** Neues lokales Admin-Konto (Lehrkraft, origin 'local', Rolle admin); in einer Transaktion aufrufen */
function insertLocalAdmin(db: Db, name: string, login: string, passwordHash: string, grantedBy: string | null): string {
  if (get(db, "SELECT 1 FROM local_logins WHERE login = ?", login)) throw new HttpError(409, "Diesen Anmeldenamen gibt es schon.");
  const id = newId();
  const now = nowIso();
  run(db, "INSERT INTO users (id, name, role, origin, has_logged_in, created_at) VALUES (?, ?, 'teacher', ?, 0, ?)", id, name, LOCAL_ORIGIN, now);
  run(db, "INSERT INTO local_logins (user_id, login, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)", id, login, passwordHash, now, now);
  run(db, "INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES (?, ?, ?, ?)", id, ADMIN_ROLE, grantedBy, now);
  return id;
}

interface LoginRow { user_id: string; login: string; password_hash: string }

/** Anmeldename und Passwort prüfen: Lehrkraft mit Rolle admin oder null. Rechnet auch bei unbekanntem Namen ein scrypt. */
export async function verifyLocalAdmin(db: Db, login: string, password: string): Promise<UserRow | null> {
  const row = get<LoginRow>(db, "SELECT user_id, login, password_hash FROM local_logins WHERE login = ?", login);
  const ok = await verifyPassword(password, row?.password_hash ?? await dummy());
  if (!row || !ok) return null;
  const user = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", row.user_id);
  if (!user || user.role !== "teacher" || !hasAdminRole(db, user.id)) return null;
  return user;
}

/** Einrichtung: erstes Admin-Konto und Schulname; danach ist der Assistent dauerhaft aus */
export async function completeSetup(db: Db, config: Pick<LocalAdminConfig, "adminAccounts">, input: { name: unknown; login: unknown; password: unknown; schoolName?: unknown }): Promise<string> {
  const name = cleanName(input.name, "einen Namen", 100, true);
  const login = normalizeLogin(input.login);
  const password = checkNewPassword(input.password);
  const school = cleanName(input.schoolName, "den Schulnamen", 120, false);
  const hash = await hashPassword(password);
  // mit dem Schulnamen für alle Fächer (Paket 17.3) schreibt das Fach ihn nicht mehr selbst; er wird der Wert für alle Fächer, wenn es noch keinen gibt
  const global = schulEinstellungGlobal(db);
  const id = transaction(db, () => {
    if (!setupNeeded(db, config)) throw new HttpError(409, "Dieser Server ist schon eingerichtet.");
    const id = insertLocalAdmin(db, name, login, hash, null);
    if (school && !global) setSetting(db, SETTING_SCHOOL_NAME, school, id);
    setSetting(db, SETTING_SETUP_DONE, nowIso(), id);
    audit(db, id, "setup", `Anmeldename ${login}${school ? ", Schulname gesetzt" : ""}`);
    return id;
  });
  if (school && global) schulnameAusEinrichtung(db, school);
  return id;
}

/** Passwort des eigenen lokalen Kontos ändern (aktuelles Passwort nötig) */
export async function changeLocalPassword(db: Db, userId: string, current: unknown, next: unknown): Promise<void> {
  const row = get<LoginRow>(db, "SELECT user_id, login, password_hash FROM local_logins WHERE user_id = ?", userId);
  if (!row) throw new HttpError(400, "Dein Konto hat kein Passwort hier. Du meldest dich über einen anderen Weg an.");
  const password = checkNewPassword(next);
  if (typeof current !== "string" || !(await verifyPassword(current, row.password_hash))) throw new HttpError(400, "Das bisherige Passwort stimmt nicht.");
  if (current === password) throw new HttpError(400, "Das neue Passwort muss sich vom bisherigen unterscheiden.");
  const hash = await hashPassword(password);
  run(db, "UPDATE local_logins SET password_hash = ?, updated_at = ? WHERE user_id = ?", hash, nowIso(), userId);
  audit(db, userId, "password-change", `Anmeldename ${row.login}`);
}

/**
 * CLI (packages/kern/scripts/admin-reset-password.ts): Passwort eines lokalen Admins neu setzen oder das Konto anlegen.
 * Gibt dem Konto die Rolle admin (falls entzogen), beendet seine Sitzungen, schaltet den lokalen Zugang ein und den
 * Einrichtungsassistenten aus.
 */
export async function resetLocalAdmin(db: Db, input: { login: unknown; password: unknown; name?: unknown }): Promise<{ created: boolean; userId: string; reenabled: boolean }> {
  const login = normalizeLogin(input.login);
  const password = checkNewPassword(input.password);
  const hash = await hashPassword(password);
  return transaction(db, () => {
    const now = nowIso();
    const row = get<{ user_id: string }>(db, "SELECT user_id FROM local_logins WHERE login = ?", login);
    let userId: string;
    if (row) {
      userId = row.user_id;
      run(db, "UPDATE local_logins SET password_hash = ?, updated_at = ? WHERE user_id = ?", hash, now, userId);
      run(db, "INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES (?, ?, NULL, ?) ON CONFLICT(user_id, role) DO NOTHING", userId, ADMIN_ROLE, now);
      run(db, "DELETE FROM sessions WHERE user_id = ?", userId);
      entzieheKontoSitzungen(db, userId);
      audit(db, userId, "password-reset-cli", `Anmeldename ${login}`);
    } else {
      const name = cleanName(input.name, "einen Namen", 100, false) || "Admin";
      userId = insertLocalAdmin(db, name, login, hash, null);
      audit(db, userId, "admin-created-cli", `Anmeldename ${login}`);
    }
    const reenabled = getSetting(db, SETTING_ENABLED) === "0";
    if (reenabled) {
      setSetting(db, SETTING_ENABLED, "1", null);
      audit(db, userId, "local-login-enabled-cli");
    }
    if (getSetting(db, SETTING_SETUP_DONE) === null) setSetting(db, SETTING_SETUP_DONE, now, null);
    return { created: !row, userId, reenabled };
  });
}

// ---------------------------------------------------------------------------
// Drosselung (nur im Speicher; Adressen werden nie gespeichert)

const fails = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  const list = (fails.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (list.length) fails.set(key, list); else fails.delete(key);
  return list;
}

function throttled(ip: string, now: number): boolean {
  return recent("ip:" + ip, now).length >= ADMIN_FAILS_PER_IP || recent("alle", now).length >= ADMIN_FAILS_TOTAL;
}

function noteFail(ip: string, now: number) {
  for (const key of ["ip:" + ip, "alle"]) fails.set(key, [...recent(key, now), now]);
  if (fails.size > 5000) for (const key of [...fails.keys()]) recent(key, now);
}

/** Für Tests */
export function resetLocalAdminThrottle() {
  fails.clear();
}

// ---------------------------------------------------------------------------
// Einmal-Token der Einrichtung (je Datenbank, nur im Speicher)

const setupTokens = new WeakMap<Db, string>();

/** Token erzeugen (falls der Assistent offen ist) und ins Log schreiben; beim Serverstart über localAdminRoutes */
export function announceSetup(db: Db, config: LocalAdminConfig): string | null {
  if (!setupNeeded(db, config)) { setupTokens.delete(db); return null; }
  let token = setupTokens.get(db);
  if (!token) {
    token = crypto.randomBytes(24).toString("base64url");
    setupTokens.set(db, token);
  }
  // in Tests (node --test) nicht ins Log
  if (!process.env.NODE_TEST_CONTEXT) {
    console.log(`[einrichtung] Noch kein Admin. Einrichtung: ${config.publicUrl.replace(/\/+$/, "")}/einrichtung#token=${token}`);
  }
  return token;
}

/** Für Tests */
export const setupTokenFor = (db: Db): string | null => setupTokens.get(db) ?? null;

function tokenMatches(db: Db, given: unknown): boolean {
  const token = setupTokens.get(db);
  if (!token || typeof given !== "string" || given.length > 200) return false;
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(token).digest();
  return crypto.timingSafeEqual(a, b);
}

// ---------------------------------------------------------------------------
// Routen

const WRONG = "Anmeldename oder Passwort stimmen nicht.";
const SLOW = "Zu viele falsche Versuche. Bitte warte ein paar Minuten.";
const BUSY = "Gerade laufen zu viele Anmeldungen. Bitte versuch es gleich nochmal.";
const OFF = "Der lokale Admin-Zugang ist ausgeschaltet.";

/**
 * /api/setup, /api/admin-login, /api/local-admin. Einhängen in apps/<app>/server/app.ts vor apiRoutes (dort fängt
 * ein „*“ alles Übrige ab), z. B. direkt nach loginCodeRoutes:
 *   app.route("/api", localAdminRoutes({ db, config, session }));
 * Erzeugt beim Aufruf das Einmal-Token der Einrichtung und schreibt es ins Log, wenn es noch keinen Admin gibt.
 */
export function localAdminRoutes({ db, config, session }: { db: Db; config: LocalAdminConfig; session: SessionOptions }) {
  const app = new Hono<AppEnv>();
  announceSetup(db, config);

  const startSession = (c: Context<AppEnv>, userId: string, geraet: unknown) => {
    weigereGesperrte(db, userId); // Sperre der Konto-Person (lokale Admins haben meist keine Zuordnung, dann ohne Wirkung)
    destroySession(db, c, session);
    run(db, "UPDATE users SET has_logged_in = 1, last_login_at = ? WHERE id = ?", nowIso(), userId);
    merkeFachAnmeldung(db, createSession(db, c, userId, { days: LOCAL_ADMIN_SESSION_HOURS / 24, secure: session.secure, fixed: true }), geraetAus(geraet));
  };

  const requireAdmin = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!isAdmin(user, config)) throw new HttpError(403, "Das dürfen nur Admins.");
    return user;
  };

  app.get("/setup", (c) => c.json({ needed: setupNeeded(db, config) } satisfies SetupStatus));

  app.post("/setup", async (c) => {
    weigereBeiCookieDuplikat(c);
    const ip = clientIp(c, config.trustProxyHops ?? 1);
    const now = Date.now();
    if (throttled(ip, now)) throw new HttpError(429, SLOW);
    if (!setupNeeded(db, config)) throw new HttpError(409, "Dieser Server ist schon eingerichtet.");
    const body = await readJson(c);
    if (!tokenMatches(db, body.token)) {
      noteFail(ip, now);
      throw new HttpError(403, "Der Einrichtungslink ist ungültig. Bitte den Link aus dem aktuellen Server-Log verwenden.");
    }
    const userId = await completeSetup(db, config, { name: body.name, login: body.login, password: body.password, schoolName: body.schoolName });
    setupTokens.delete(db);
    startSession(c, userId, body.geraet);
    console.log(`[einrichtung] Server eingerichtet, lokales Admin-Konto ${userId.slice(0, 8)}…`);
    return c.json({ ok: true as const });
  });

  app.get("/admin-login", (c) => c.json({ enabled: localLoginEnabled(db) } satisfies AdminLoginStatus));

  app.post("/admin-login", async (c) => {
    weigereBeiCookieDuplikat(c);
    if (!localLoginEnabled(db)) throw new HttpError(403, OFF);
    const ip = clientIp(c, config.trustProxyHops ?? 1);
    const now = Date.now();
    if (throttled(ip, now)) throw new HttpError(429, SLOW);
    const body = await readJson(c);
    let login: string | null = null;
    try { login = normalizeLogin(body.login); } catch { /* zählt als Fehlversuch */ }
    const password = typeof body.password === "string" && body.password.length <= MAX_PASSWORD_LENGTH ? body.password : null;
    let user: UserRow | null = null;
    if (login && password) {
      const result = await limited(async () => ({ user: await verifyLocalAdmin(db, login!, password) }));
      if (result === null) throw new HttpError(429, BUSY);
      user = result.user;
    }
    if (!user) {
      noteFail(ip, now);
      audit(db, null, "local-login-failed");
      throw new HttpError(400, WRONG);
    }
    startSession(c, user.id, body.geraet);
    audit(db, user.id, "local-login", `Anmeldename ${login}`);
    console.log(`[admin] Lokale Admin-Anmeldung: ${user.id.slice(0, 8)}…`);
    return c.json({ ok: true as const });
  });

  app.get("/local-admin", (c) => {
    const user = requireAdmin(c);
    const own = get<{ login: string }>(db, "SELECT login FROM local_logins WHERE user_id = ?", user.id);
    const accounts = all<{ login: string; name: string }>(
      db,
      "SELECT l.login, u.name FROM local_logins l JOIN users u ON u.id = l.user_id JOIN user_roles r ON r.user_id = l.user_id AND r.role = ? ORDER BY l.login",
      ADMIN_ROLE,
    );
    return c.json({
      enabled: localLoginEnabled(db), forced: localAdminForced(), login: own?.login ?? null, accounts, audit: listAudit(db),
    } satisfies LocalAdminSettings);
  });

  app.put("/local-admin", async (c) => {
    const user = requireAdmin(c);
    const body = await readJson(c);
    if (typeof body.enabled !== "boolean") throw new HttpError(400, "enabled muss true oder false sein.");
    if (!body.enabled && localAdminForced()) throw new HttpError(409, "LOCAL_ADMIN=force steht in der .env. Dort entfernen, um den Zugang auszuschalten.");
    setSetting(db, SETTING_ENABLED, body.enabled ? "1" : "0", user.id);
    audit(db, user.id, body.enabled ? "local-login-enabled" : "local-login-disabled");
    return c.json({ ok: true as const });
  });

  app.post("/local-admin/password", async (c) => {
    const user = requireAdmin(c);
    const ip = clientIp(c, config.trustProxyHops ?? 1);
    const now = Date.now();
    if (throttled(ip, now)) throw new HttpError(429, SLOW);
    const body = await readJson(c);
    try {
      const done = await limited(() => changeLocalPassword(db, user.id, body.current, body.password));
      if (done === null) throw new HttpError(429, BUSY);
    } catch (error) {
      if (error instanceof HttpError && error.message === "Das bisherige Passwort stimmt nicht.") noteFail(ip, now);
      throw error;
    }
    return c.json({ ok: true as const });
  });

  return app;
}
