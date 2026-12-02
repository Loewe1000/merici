// Einrichtung und lokaler Admin-Zugang (kern/server/local-admin.ts): Assistent nur einmal und nur mit Token, Drosselung,
// feste Sitzung von 8 Stunden, nur Rolle admin, LOCAL_ADMIN=force, Migration alter Datenbanken (users-Umbau), CLI,
// Einhängepunkt registerAdminCheck.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/local-admin.test.ts   (in einer App; läuft in allen dreien)

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config as appConfig } from "@app/server/config.ts";
import { all, get, newId, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { isAdmin, loadSession, SESSION_COOKIE } from "@app/server/sessions.ts";
import { HttpError } from "../../errors.ts";
import {
  ADMIN_FAILS_PER_IP, LOCAL_ADMIN_SESSION_HOURS, hashPassword, localAdminRoutes, resetLocalAdmin, resetLocalAdminThrottle, setupNeeded, setupTokenFor,
  SETTING_SCHOOL_NAME, schoolNameOf, verifyLocalAdmin, verifyPassword,
} from "../../local-admin.ts";
import { registerAdminCheck, unregisterAdminCheck } from "../../admin-checks.ts";

const PASSWORD = "richtig-langes-passwort";
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

/** Kleine App wie createApp: Sitzung laden, dann die Routen des lokalen Admins; /api/wer zeigt, wer angemeldet ist */
function world(adminAccounts: string[] = []) {
  const db = openDatabase(":memory:");
  const config = { ...appConfig, demoMode: false, logRequests: false, adminAccounts };
  const session = { days: 30, secure: false };
  const app = new Hono<AppEnv>();
  app.onError((error, c) => {
    if (error instanceof HttpError) return c.json({ error: error.message }, error.status);
    console.error(error);
    return c.json({ error: "Fehler" }, 500);
  });
  app.use("/api/*", async (c, next) => {
    const user = loadSession(db, c, session);
    if (user && isAdmin(user, config)) user.admin = true;
    c.set("user", user);
    await next();
  });
  app.route("/api", localAdminRoutes({ db, config, session }));
  app.get("/api/wer", (c) => { const user = c.get("user"); return c.json(user ? { id: user.id, admin: isAdmin(user, config) } : null); });
  const json = (method: string, url: string, body?: unknown, headers: Record<string, string> = {}) =>
    app.request(url, { method, headers: { "Content-Type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { db, app, config, json };
}

const cookieOf = (res: Response) => {
  const sid = new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec(res.headers.get("set-cookie") ?? "")?.[1];
  assert.ok(sid, "kein Sitzungs-Cookie");
  return `${SESSION_COOKIE}=${sid}`;
};

function teacher(db: Db, name: string, account: string | null = null): string {
  const id = newId();
  run(db, "INSERT INTO users (id, account, name, role, origin, created_at) VALUES (?, ?, ?, 'teacher', 'iserv', ?)", id, account, name, nowIso());
  return id;
}

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = nowIso();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

beforeEach(() => resetLocalAdminThrottle());
afterEach(() => { delete process.env.LOCAL_ADMIN; });

test("Passwort-Hash: scrypt mit N = 2^17 und eigenem Salz; Prüfung in beide Richtungen", async () => {
  const a = await hashPassword(PASSWORD);
  const b = await hashPassword(PASSWORD);
  assert.match(a, /^scrypt\$17\$8\$1\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{86}$/);
  assert.notEqual(a, b, "gleiches Salz");
  assert.equal(await verifyPassword(PASSWORD, a), true);
  assert.equal(await verifyPassword(PASSWORD + "x", a), false);
  assert.equal(await verifyPassword(PASSWORD, "kaputt"), false);
});

test("Einrichtung: nur mit Token, nur einmal; legt Admin und Schulnamen an, feste Sitzung", async () => {
  const w = world();
  assert.deepEqual(await (await w.app.request("/api/setup")).json(), { needed: true });
  const token = setupTokenFor(w.db);
  assert.ok(token);
  const form = { name: "Erika Admin", login: " Erika@Schule.de ", password: PASSWORD, schoolName: "Musterschule" };

  assert.equal((await w.json("POST", "/api/setup", form)).status, 403, "ohne Token");
  assert.equal((await w.json("POST", "/api/setup", { ...form, token: token + "x" })).status, 403, "falsches Token");
  assert.equal((await w.json("POST", "/api/setup", { ...form, token, password: "zu kurz" })).status, 400, "Passwort zu kurz");
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM users")!.n, 0);

  const ok = await w.json("POST", "/api/setup", { ...form, token });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("set-cookie") ?? "", new RegExp(`Max-Age=${LOCAL_ADMIN_SESSION_HOURS * 3600}`));
  const me = await (await w.app.request("/api/wer", { headers: { Cookie: cookieOf(ok) } })).json() as { id: string; admin: boolean };
  assert.equal(me.admin, true);
  const user = get<{ name: string; role: string; origin: string }>(w.db, "SELECT name, role, origin FROM users WHERE id = ?", me.id)!;
  assert.deepEqual({ ...user }, { name: "Erika Admin", role: "teacher", origin: "local" });
  assert.equal(get<{ login: string }>(w.db, "SELECT login FROM local_logins WHERE user_id = ?", me.id)!.login, "erika@schule.de");
  assert.ok(get(w.db, "SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'admin'", me.id));
  assert.equal(schoolNameOf(w.db, "Merici"), process.env.SCHOOL_NAME?.trim() || "Musterschule");
  assert.equal(get<{ value: string }>(w.db, "SELECT value FROM app_settings WHERE key = ?", SETTING_SCHOOL_NAME)!.value, "Musterschule");
  // nichts Geheimes in der Datenbank oder im Protokoll
  const dump = JSON.stringify([all(w.db, "SELECT * FROM local_logins"), all(w.db, "SELECT * FROM auth_audit")]);
  assert.ok(!dump.includes(PASSWORD) && !dump.includes(token), "Passwort oder Token gespeichert");
  assert.deepEqual(all<{ action: string }>(w.db, "SELECT action FROM auth_audit").map((r) => r.action), ["setup"]);

  // danach dauerhaft aus: auch mit dem alten Token und auch, wenn das Konto wieder weg ist
  assert.deepEqual(await (await w.app.request("/api/setup")).json(), { needed: false });
  assert.equal((await w.json("POST", "/api/setup", { ...form, login: "zweiter", token })).status, 409);
  run(w.db, "DELETE FROM users WHERE id = ?", me.id);
  assert.equal(setupNeeded(w.db, w.config), false);
  assert.equal((await w.json("POST", "/api/setup", { ...form, login: "dritter", token })).status, 409);
});

test("Einrichtung erscheint nicht, wenn es schon einen Admin gibt (ADMIN_ACCOUNTS)", async () => {
  const w = world(["chef"]);
  assert.deepEqual(await (await w.app.request("/api/setup")).json(), { needed: false });
  assert.equal(setupTokenFor(w.db), null);
  assert.equal((await w.json("POST", "/api/setup", { token: "x", name: "A", login: "abc", password: PASSWORD })).status, 409);
});

test("Lokale Anmeldung: feste Sitzung von 8 Stunden ohne Verlängerung", async () => {
  const w = world();
  await resetLocalAdmin(w.db, { login: "admin", password: PASSWORD, name: "Erika Admin" });
  assert.equal((await w.json("POST", "/api/admin-login", { login: "admin", password: PASSWORD + "x" })).status, 400);
  const ok = await w.json("POST", "/api/admin-login", { login: " ADMIN ", password: PASSWORD });
  assert.equal(ok.status, 200);
  const cookie = cookieOf(ok);
  assert.match(ok.headers.get("set-cookie") ?? "", /Max-Age=28800/);
  const row = get<{ created_at: string; expires_at: string; sliding: number }>(w.db, "SELECT created_at, expires_at, sliding FROM sessions")!;
  assert.equal(row.sliding, 0);
  assert.equal(Date.parse(row.expires_at) - Date.parse(row.created_at), 8 * 60 * 60 * 1000);

  // zwei Stunden später: keine Verlängerung (gleitende Sitzungen würden hier verlängert)
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  run(w.db, "UPDATE sessions SET renewed_at = ?", twoHoursAgo);
  const later = await w.app.request("/api/wer", { headers: { Cookie: cookie } });
  assert.equal(((await later.json()) as { admin: boolean }).admin, true);
  assert.equal(later.headers.get("set-cookie"), null);
  assert.equal(get<{ expires_at: string }>(w.db, "SELECT expires_at FROM sessions")!.expires_at, row.expires_at);

  // nach 8 Stunden abgelaufen
  run(w.db, "UPDATE sessions SET expires_at = ?", new Date(Date.now() - 1000).toISOString());
  assert.equal(await (await w.app.request("/api/wer", { headers: { Cookie: cookie } })).json(), null);
  assert.deepEqual(all<{ action: string }>(w.db, "SELECT action FROM auth_audit ORDER BY id").map((r) => r.action), ["admin-created-cli", "local-login-failed", "local-login"]);
});

test("Lokale Anmeldung: Drosselung je Adresse und nur für Fehlversuche", async () => {
  const w = world();
  await resetLocalAdmin(w.db, { login: "admin", password: PASSWORD });
  const attempt = (password: string, ip: string) => w.json("POST", "/api/admin-login", { login: "admin", password }, { "X-Forwarded-For": ip });
  for (let i = 0; i < ADMIN_FAILS_PER_IP; i++) assert.equal((await attempt("falsch-falsch-falsch", "10.0.0.1")).status, 400);
  const blocked = await attempt(PASSWORD, "10.0.0.1");
  assert.equal(blocked.status, 429, "richtiges Passwort trotz Sperre angenommen");
  assert.match(((await blocked.json()) as { error: string }).error, /warte/);
  assert.equal((await attempt(PASSWORD, "10.0.0.2")).status, 200, "andere Adresse gesperrt");
  // unbekannter Name und kaputte Eingaben zählen auch als Fehlversuch, mit derselben Meldung
  const unknown = await w.json("POST", "/api/admin-login", { login: "gibtsnicht", password: PASSWORD }, { "X-Forwarded-For": "10.0.0.3" });
  assert.equal(unknown.status, 400);
  assert.equal(((await unknown.json()) as { error: string }).error, "Anmeldename oder Passwort stimmen nicht.");
});

test("Lokale Anmeldung nur für Konten mit Rolle admin; Verwaltung nur für Admins", async () => {
  const w = world();
  const { userId } = await resetLocalAdmin(w.db, { login: "admin", password: PASSWORD });
  run(w.db, "DELETE FROM user_roles WHERE user_id = ? AND role = 'admin'", userId);
  assert.equal(await verifyLocalAdmin(w.db, "admin", PASSWORD), null);
  assert.equal((await w.json("POST", "/api/admin-login", { login: "admin", password: PASSWORD })).status, 400);
  // gewöhnliche Lehrkraft: keine Einstellungen, kein Admin
  const t = teacher(w.db, "Lena Lehrer", "lena");
  const cookie = sessionFor(w.db, t);
  assert.equal((await w.app.request("/api/local-admin", { headers: { Cookie: cookie } })).status, 403);
  assert.equal((await w.json("PUT", "/api/local-admin", { enabled: false }, { Cookie: cookie })).status, 403);
  assert.equal((await w.app.request("/api/local-admin")).status, 401);
  assert.equal(((await (await w.app.request("/api/wer", { headers: { Cookie: cookie } })).json()) as { admin: boolean }).admin, false);
});

test("In der Verwaltung abschaltbar; LOCAL_ADMIN=force schaltet wieder ein; Passwort ändern", async () => {
  const w = world();
  await resetLocalAdmin(w.db, { login: "admin", password: PASSWORD });
  const cookie = cookieOf(await w.json("POST", "/api/admin-login", { login: "admin", password: PASSWORD }));
  const settings = async () => (await (await w.app.request("/api/local-admin", { headers: { Cookie: cookie } })).json()) as { enabled: boolean; forced: boolean; login: string | null; accounts: unknown[] };
  assert.deepEqual(await settings().then((s) => [s.enabled, s.forced, s.login, s.accounts.length]), [true, false, "admin", 1]);

  assert.equal((await w.json("PUT", "/api/local-admin", { enabled: false }, { Cookie: cookie })).status, 200);
  assert.deepEqual(await (await w.app.request("/api/admin-login")).json(), { enabled: false });
  assert.equal((await w.json("POST", "/api/admin-login", { login: "admin", password: PASSWORD })).status, 403);

  process.env.LOCAL_ADMIN = "force";
  assert.deepEqual(await (await w.app.request("/api/admin-login")).json(), { enabled: true });
  assert.equal((await w.json("POST", "/api/admin-login", { login: "admin", password: PASSWORD })).status, 200);
  assert.equal((await w.json("PUT", "/api/local-admin", { enabled: false }, { Cookie: cookie })).status, 409, "force lässt sich nicht ausschalten");
  assert.equal((await settings()).forced, true);
  delete process.env.LOCAL_ADMIN;
  assert.equal((await w.json("POST", "/api/admin-login", { login: "admin", password: PASSWORD })).status, 403);

  // Passwort ändern: bisheriges nötig, neues mindestens 12 Zeichen
  const change = (current: string, password: string) => w.json("POST", "/api/local-admin/password", { current, password }, { Cookie: cookie });
  assert.equal((await change("falsch-falsch-falsch", "ganz-neues-passwort")).status, 400);
  assert.equal((await change(PASSWORD, "kurz")).status, 400);
  assert.equal((await change(PASSWORD, "ganz-neues-passwort")).status, 200);
  assert.equal(await verifyLocalAdmin(w.db, "admin", PASSWORD), null);
  assert.ok(await verifyLocalAdmin(w.db, "admin", "ganz-neues-passwort"));
  const actions = all<{ action: string; detail: string | null }>(w.db, "SELECT action, detail FROM auth_audit ORDER BY id");
  assert.ok(actions.some((a) => a.action === "local-login-disabled"));
  assert.ok(actions.some((a) => a.action === "password-change"));
  assert.ok(!JSON.stringify(actions).includes("ganz-neues-passwort"));
});

test("Rolle admin wirkt in der echten App (/api/me) und in der Rollenübersicht", async () => {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...appConfig, demoMode: false, logRequests: false, adminAccounts: [] }, secret: "geheim", catalog });
  const { userId } = await resetLocalAdmin(db, { login: "admin", password: PASSWORD, name: "Erika Admin" });
  const me = await (await app.request("/api/me", { headers: { Cookie: sessionFor(db, userId) } })).json() as { id: string; isAdmin?: boolean };
  assert.equal(me.id, userId);
  assert.equal(me.isAdmin, true);
  const roles = await (await app.request("/api/admin/roles", { headers: { Cookie: sessionFor(db, userId) } })).json() as { teacherId: string; admin: boolean }[];
  assert.equal(roles.find((r) => r.teacherId === userId)?.admin, true);
});

test("Einhängepunkt registerAdminCheck: weitere Admin-Quelle (z. B. Admin-Gruppe eines Anmeldeanbieters)", async () => {
  const w = world();
  const t = teacher(w.db, "Sso Admin", "sso");
  try {
    registerAdminCheck({ name: "test-quelle", isAdmin: (user) => user.account === "sso", configured: () => true });
    assert.equal(((await (await w.app.request("/api/wer", { headers: { Cookie: sessionFor(w.db, t) } })).json()) as { admin: boolean }).admin, true);
    assert.equal(setupNeeded(w.db, w.config), false, "Einrichtung trotz eingerichteter Admin-Quelle");
  } finally {
    unregisterAdminCheck("test-quelle");
  }
  assert.equal(((await (await w.app.request("/api/wer", { headers: { Cookie: sessionFor(w.db, t) } })).json()) as { admin: boolean }).admin, false);
  assert.equal(setupNeeded(w.db, w.config), true);
});

test("Migration einer alten Datenbank: users und user_roles umgebaut, Daten und Fremdschlüssel intakt", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-admin-"));
  try {
    const latest = Number(get<{ value: string }>(openDatabase(":memory:"), "SELECT value FROM meta WHERE key = 'schema_version'")!.value);
    // Stufe vor dem Umbau (danach kamen weitere Stufen dazu, z. B. Einladungen)
    const withLocal = (version: number) => get<{ sql: string }>(openDatabase(":memory:", { targetVersion: version }), "SELECT sql FROM sqlite_master WHERE name = 'users'")!.sql.includes("'local'");
    let previous = latest - 1;
    while (withLocal(previous)) previous--;
    const file = path.join(dir, "alt.sqlite");
    const old = openDatabase(file, { targetVersion: previous });
    assert.equal(get<{ value: string }>(old, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, String(previous));
    assert.ok(!get<{ sql: string }>(old, "SELECT sql FROM sqlite_master WHERE name = 'users'")!.sql.includes("'local'"));
    const t = teacher(old, "Lena Lehrer", "lena");
    const kid = newId();
    run(old, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES (?, 'sub-kid', 'Anna Eins', 'student', 'csv', ?)", kid, nowIso());
    const cls = newId();
    run(old, "INSERT INTO classes (id, name, grade, source, created_at) VALUES (?, 'Klasse 5a', 5, 'manual', ?)", cls, nowIso());
    run(old, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", cls, kid, nowIso());
    run(old, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'teacher', 'manual', ?)", cls, t, nowIso());
    run(old, "INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES (?, 'mcp', NULL, ?)", t, nowIso());
    sessionFor(old, kid);
    const tables = all<{ name: string }>(old, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map((r) => r.name);
    const counts = (db: Db) => Object.fromEntries(tables.map((name) => [name, get<{ n: number }>(db, `SELECT COUNT(*) AS n FROM "${name}"`)!.n]));
    const before = { counts: counts(old), users: all(old, "SELECT * FROM users ORDER BY id"), indexes: all(old, "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name IN ('users', 'user_roles') ORDER BY name") };
    old.close();

    const db = openDatabase(file);
    assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, String(latest));
    assert.match(get<{ sql: string }>(db, "SELECT sql FROM sqlite_master WHERE name = 'users'")!.sql, /'local'/);
    assert.match(get<{ sql: string }>(db, "SELECT sql FROM sqlite_master WHERE name = 'user_roles'")!.sql, /'admin'/);
    assert.deepEqual(counts(db), before.counts, "Zeilenzahlen verändert");
    assert.deepEqual(all(db, "SELECT * FROM users ORDER BY id"), before.users, "Personen verändert");
    assert.deepEqual(all(db, "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name IN ('users', 'user_roles') ORDER BY name"), before.indexes, "Indizes fehlen");
    assert.deepEqual(all(db, "PRAGMA foreign_key_check"), []);
    assert.equal(get<{ foreign_keys: number }>(db, "PRAGMA foreign_keys")!.foreign_keys, 1);
    // Fremdschlüssel greifen weiter: Löschen der Person löscht Mitgliedschaft, Sitzung und Rolle mit
    run(db, "DELETE FROM users WHERE id = ?", kid);
    assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM memberships WHERE user_id = ?", kid)!.n, 0);
    assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?", kid)!.n, 0);
    run(db, "DELETE FROM users WHERE id = ?", t);
    assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM user_roles")!.n, 0);
    assert.throws(() => run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, 'gibtsnicht', 'student', 'manual', ?)", cls, nowIso()));
    // neue Werte erlaubt, andere weiter nicht
    run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('l1', 'Lokal', 'teacher', 'local', ?)", nowIso());
    run(db, "INSERT INTO user_roles (user_id, role, granted_at) VALUES ('l1', 'admin', ?)", nowIso());
    assert.throws(() => run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('l2', 'X', 'teacher', 'fremd', ?)", nowIso()));
    db.close();
    // erneutes Öffnen ändert nichts
    const again = openDatabase(file);
    assert.equal(get<{ n: number }>(again, "SELECT COUNT(*) AS n FROM users WHERE origin = 'local'")!.n, 1);
    again.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI admin:reset-password: legt an, setzt zurück, beendet Sitzungen, schaltet den Zugang wieder ein", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-admin-cli-"));
  try {
    const file = path.join(dir, "app.sqlite");
    const script = path.resolve(import.meta.dirname, "../../../scripts/admin-reset-password.ts");
    const cli = (args: string[], input?: string) => spawnSync(process.execPath, ["--import", "tsx", script, ...args], {
      cwd: process.cwd(), input, encoding: "utf8", env: { ...process.env, DATABASE_PATH: file, NODE_ENV: "development", LOCAL_ADMIN: "" },
    });
    const first = cli(["Notfall", "--name", "Erika Admin"]);
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /angelegt/);
    const shown = /Passwort \(wird nicht noch einmal angezeigt\): (\S+)/.exec(first.stdout)?.[1];
    assert.ok(shown && shown.length >= 12, "kein Passwort angezeigt");

    let db = openDatabase(file);
    const user = await verifyLocalAdmin(db, "notfall", shown);
    assert.ok(user, "erzeugtes Passwort passt nicht");
    assert.equal(user.name, "Erika Admin");
    assert.equal(setupNeeded(db, { adminAccounts: [] }), false);
    sessionFor(db, user.id);
    run(db, "INSERT INTO app_settings (key, value, updated_at) VALUES ('local-admin:enabled', '0', ?) ON CONFLICT(key) DO UPDATE SET value = '0'", nowIso());
    db.close();

    const second = cli(["notfall", "--stdin"], "aus-dem-passwortmanager\n");
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /neu gesetzt/);
    assert.match(second.stdout, /wieder eingeschaltet/);
    assert.ok(!second.stdout.includes("aus-dem-passwortmanager"), "Passwort aus der Eingabe angezeigt");
    db = openDatabase(file);
    assert.ok(await verifyLocalAdmin(db, "notfall", "aus-dem-passwortmanager"));
    assert.equal(await verifyLocalAdmin(db, "notfall", shown), null);
    assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM sessions")!.n, 0, "alte Sitzungen laufen weiter");
    assert.equal(get<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = 'local-admin:enabled'")!.value, "1");
    assert.deepEqual(all<{ action: string }>(db, "SELECT action FROM auth_audit ORDER BY id").map((r) => r.action), ["admin-created-cli", "password-reset-cli", "local-login-enabled-cli"]);
    db.close();

    const short = cli(["notfall", "--stdin"], "kurz\n");
    assert.equal(short.status, 2);
    assert.match(short.stderr, /mindestens 12 Zeichen/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
