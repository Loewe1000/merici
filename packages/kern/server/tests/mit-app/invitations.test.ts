// Einladungen (kern/server/invitations.ts): Erzeugen (nur Admins, nur Hash in der Datenbank), erstes Einlösen legt das
// Konto an (Name abgefragt oder aus der Einladung), Wiederanmelden ins selbe Konto, Ablauf, Zurückziehen, Drosselung,
// keine Routen ohne EINLADUNGEN, Kind nur in der gewählten Klasse, nie Admin-Rechte, Beispielklasse für Lehrkräfte.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/invitations.test.ts   (in einer App; läuft in allen dreien)

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { CODE_ALPHABET, CODE_SESSION_HOURS, FAILS_PER_IP, normalizeCode, resetLoginCodeThrottle } from "../../login-codes.ts";
import { createInvitations, redeemInvitation, type InvitedTeacherSeeder } from "../../invitations.ts";
import type { InvitationCreated, InvitationList, InvitationRedeemed } from "../../../src/shared/invitation-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const ADMIN = { adminAccounts: ["admin"], demoMode: false };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

const dayIn = (days: number) => {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Admin (Accountname „admin“), Lehrkraft t mit 5a, Klasse 6a; EINLADUNGEN an oder aus */
function world(invitations = true) {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["admin"], invitations }, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6a = { "2": { id: 2, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { admin: mk("admin", "Ada Admin", true, {}), t: mk("t", "Lena Lehrer", true, { ...g5a, ...g6a }) };
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", `Klasse ${name}`)!.id;
  const k = { a: cls("5a"), c: cls("6a") };
  const cookie = { admin: sessionFor(db, ids.admin), t: sessionFor(db, ids.t) };
  const json = (method: string, path: string, body: unknown, headers: Record<string, string> = {}) =>
    app.request(path, { method, headers: { "Content-Type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const create = (body: Record<string, unknown>, who = cookie.admin) => json("POST", "/api/invitations", { until: dayIn(30), label: "Fachgruppe Mathe", ...body }, { Cookie: who });
  const codesOf = async (body: Record<string, unknown>) => {
    const res = await create(body);
    assert.equal(res.status, 201);
    return (await res.json() as InvitationCreated).codes;
  };
  const redeem = (code: string, name?: string, ip = "10.0.0.1") => json("POST", "/api/invitation", name === undefined ? { code } : { code, name }, { "X-Forwarded-For": ip });
  const sid = (res: Response) => new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec(res.headers.get("set-cookie") ?? "")?.[1];
  const me = async (sessionId: string) => (await app.request("/api/me", { headers: { Cookie: `${SESSION_COOKIE}=${sessionId}` } })).json() as Promise<{ id: string; name: string; role: string; isAdmin?: boolean; classIds: string[] }>;
  const list = async () => (await (await app.request("/api/invitations", { headers: { Cookie: cookie.admin } })).json()) as InvitationList;
  return { db, app, ids, k, cookie, json, create, codesOf, redeem, sid, me, list };
}

beforeEach(() => resetLoginCodeThrottle());

test("Admin erzeugt Einladungen: 12 Zeichen, in der Datenbank nur ein Hash; andere dürfen nicht", async () => {
  const w = world();
  const codes = await w.codesOf({ role: "teacher", count: 3 });
  assert.equal(codes.length, 3);
  for (const { code } of codes) {
    assert.match(code, new RegExp(`^[${CODE_ALPHABET}]{4}-[${CODE_ALPHABET}]{4}-[${CODE_ALPHABET}]{4}$`));
    const plain = code.replace(/-/g, "");
    const rows = w.db.prepare("SELECT * FROM invitations").all() as Record<string, unknown>[];
    assert.ok(rows.every((row) => !Object.values(row).some((v) => typeof v === "string" && (v.includes(plain) || v.includes(code)))), "Code im Klartext gespeichert");
  }
  const list = await w.list();
  assert.equal(list.invitations.length, 3);
  assert.ok(list.invitations.every((entry) => entry.status === "offen" && entry.role === "teacher" && entry.label === "Fachgruppe Mathe"));
  assert.ok(!JSON.stringify(list).includes(codes[0]!.code), "Liste verrät den Code");
  assert.deepEqual(list.classes.map((c) => c.name), ["Klasse 5a", "Klasse 6a"]);
  // Lehrkraft ohne Admin-Rechte, ohne Anmeldung: nein
  assert.equal((await w.create({ role: "teacher" }, w.cookie.t)).status, 403);
  assert.equal((await w.app.request("/api/invitations", { headers: { Cookie: w.cookie.t } })).status, 403);
  assert.equal((await w.json("POST", "/api/invitations", { role: "teacher", label: "x", until: dayIn(3) })).status, 401);
  // Eingaben
  assert.equal((await w.create({ role: "admin" })).status, 400);
  assert.equal((await w.create({ role: "teacher", label: " " })).status, 400);
  assert.equal((await w.create({ role: "teacher", until: dayIn(0) })).status, 400);
  assert.equal((await w.create({ role: "teacher", count: 61 })).status, 400);
  assert.equal((await w.create({ role: "student" })).status, 400, "Kind ohne Klasse");
  assert.equal((await w.create({ role: "student", classId: "gibt-es-nicht" })).status, 400);
});

test("Lehrkraft: erstes Einlösen fragt den Namen, legt das Konto an; danach wieder dasselbe Konto, nie Admin", async () => {
  const w = world();
  const [{ code }] = await w.codesOf({ role: "teacher" });
  const ask = await w.redeem(code);
  assert.equal(ask.status, 200);
  assert.deepEqual(await ask.json(), { needName: true, role: "teacher" } satisfies InvitationRedeemed);
  assert.equal(w.sid(ask), undefined, "ohne Namen keine Sitzung");
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM users")!.n, 2, "ohne Namen kein Konto");

  const first = await w.redeem(` ${code.toLowerCase().replace(/-/g, " ")} `, "  Frau   Muster ");
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { ok: true, created: true });
  const sid1 = w.sid(first)!;
  const me = await w.me(sid1);
  assert.equal(me.role, "teacher");
  assert.equal(me.name, "Frau Muster");
  assert.equal(me.isAdmin, undefined);
  const user = get<{ origin: string }>(w.db, "SELECT origin FROM users WHERE id = ?", me.id)!;
  assert.equal(user.origin, "local");
  assert.equal(get(w.db, "SELECT 1 FROM user_roles WHERE user_id = ?", me.id), undefined, "Konto ohne Rollen");
  // Sitzung fest, nie länger als der Code gilt
  const session = get<{ sliding: number; expires_at: string }>(w.db, "SELECT sliding, expires_at FROM sessions WHERE user_id = ?", me.id)!;
  assert.equal(session.sliding, 0);
  assert.ok(Date.parse(session.expires_at) <= Date.parse((await w.list()).invitations[0]!.expiresAt));
  // Admin-Routen bleiben zu
  assert.equal((await w.create({ role: "teacher" }, `${SESSION_COOKIE}=${sid1}`)).status, 403);

  // wieder einlösen: dasselbe Konto, Name wird nicht mehr gefragt und nicht geändert
  const again = await w.redeem(code, "Anderer Name");
  assert.deepEqual(await again.json(), { ok: true, created: false });
  assert.equal((await w.me(w.sid(again)!)).id, me.id);
  assert.equal((await w.me(w.sid(again)!)).name, "Frau Muster");
  const entry = (await w.list()).invitations[0]!;
  assert.equal(entry.status, "eingeloest");
  assert.equal(entry.userName, "Frau Muster");

  // Admin-Rechte nachträglich vergeben: der Code meldet dieses Konto nicht mehr an
  run(w.db, "INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES (?, 'admin', NULL, ?)", me.id, new Date().toISOString());
  assert.equal((await w.redeem(code)).status, 400);
});

test("Sitzung endet genau mit dem Code, auch wenn beim Einlösen Zeit vergeht", async (t) => {
  const w = world();
  const [{ code }] = await w.codesOf({ role: "teacher", until: dayIn(2) }); // kürzer als jede Sitzung einer Lehrkraft
  // jeder Blick auf die Uhr ist 5 ms später: Früher galt die Sitzung dadurch länger als der Code (nur nachts zwischen 0 und 1 Uhr zu sehen)
  const start = Date.now();
  let blick = 0;
  const Echt = Date;
  class Uhr extends Echt {
    constructor(...args: unknown[]) { super(...((args.length ? args : [Uhr.now()]) as [number])); }
    static now() { return start + 5 * blick++; }
  }
  globalThis.Date = Uhr as DateConstructor;
  t.after(() => { globalThis.Date = Echt; });
  const res = await w.redeem(code, "Frau Muster");
  globalThis.Date = Echt;
  assert.equal(res.status, 200);
  const me = await w.me(w.sid(res)!);
  const session = get<{ expires_at: string }>(w.db, "SELECT expires_at FROM sessions WHERE user_id = ?", me.id)!;
  assert.equal(session.expires_at, (await w.list()).invitations[0]!.expiresAt);
});

test("Lehrkraft bekommt ihre Beispielklasse (App-Weiche); Kinder nur dort, nichts vom Demo-Modus", async () => {
  const w = world();
  const [{ code }] = await w.codesOf({ role: "teacher" });
  const res = await w.redeem(code, "Herr Beispiel");
  const me = await w.me(w.sid(res)!);
  const owned = all<{ id: string; source: string }>(w.db, "SELECT id, source FROM classes WHERE owner_id = ?", me.id);
  const demo = await import("@app/server/demo.ts") as Record<string, unknown>;
  if ("createInvitedTeacherSeeder" in demo) {
    assert.equal(owned.length, 1, "Beispielklasse fehlt");
    assert.equal(owned[0]!.source, "manual");
    const kids = all<{ id: string; origin: string }>(w.db, "SELECT u.id, u.origin FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student'", owned[0]!.id);
    assert.equal(kids.length, 10);
    assert.ok(kids.every((kid) => kid.origin === "local"));
    assert.ok(get<{ n: number }>(w.db, `SELECT COUNT(*) AS n FROM results WHERE user_id IN (${kids.map(() => "?").join(",")})`, ...kids.map((kid) => kid.id))!.n > 0, "keine Übungsrunden");
    assert.deepEqual(me.classIds, [owned[0]!.id]);
    // eine zweite Lehrkraft bekommt eine eigene Klasse mit eigenen Kindern
    const [{ code: other }] = await w.codesOf({ role: "teacher" });
    const me2 = await w.me(w.sid(await w.redeem(other, "Frau Zwei"))!);
    const owned2 = all<{ id: string }>(w.db, "SELECT id FROM classes WHERE owner_id = ?", me2.id);
    assert.equal(owned2.length, 1);
    assert.notEqual(owned2[0]!.id, owned[0]!.id);
  } else {
    assert.equal(owned.length, 0, "diese App legt keine Beispielklasse an");
  }
  assert.equal(get(w.db, "SELECT 1 FROM users WHERE origin = 'demo'"), undefined);
});

test("Seeder läuft nur beim ersten Einlösen einer Lehrkraft, in derselben Transaktion", () => {
  const w = world();
  const calls: string[] = [];
  const seed: InvitedTeacherSeeder = (db, teacher) => { calls.push(teacher.name); assert.ok(get(db, "SELECT 1 FROM users WHERE id = ?", teacher.id)); };
  const created = createInvitations(w.db, "geheim", w.ids.admin, { role: "teacher", label: "x", until: dayIn(5), count: 1 });
  const code = normalizeCode(created.codes[0]!.code)!;
  assert.equal(redeemInvitation(w.db, "geheim", code, "Frau Eins", ADMIN, seed)?.kind, "ok");
  assert.equal(redeemInvitation(w.db, "geheim", code, undefined, ADMIN, seed)?.kind, "ok");
  assert.deepEqual(calls, ["Frau Eins"]);
  // Fehler im Seeder: nichts angelegt, Code bleibt offen
  const other = normalizeCode(createInvitations(w.db, "geheim", w.ids.admin, { role: "teacher", label: "y", until: dayIn(5) }).codes[0]!.code)!;
  assert.throws(() => redeemInvitation(w.db, "geheim", other, "Frau Zwei", ADMIN, () => { throw new Error("kaputt"); }));
  assert.equal(get(w.db, "SELECT 1 FROM users WHERE name = 'Frau Zwei'"), undefined);
  assert.equal(redeemInvitation(w.db, "geheim", other, "Frau Zwei", ADMIN)?.kind, "ok");
  // Kinder-Einladungen rufen den Seeder nie
  const kid = normalizeCode(createInvitations(w.db, "geheim", w.ids.admin, { role: "student", label: "z", until: dayIn(5), classId: w.k.a, names: ["Kim"] }).codes[0]!.code)!;
  assert.equal(redeemInvitation(w.db, "geheim", kid, undefined, ADMIN, seed)?.kind, "ok");
  assert.deepEqual(calls, ["Frau Eins"]);
});

test("Kind: Name aus der Einladung, nur in der gewählten Klasse, Sitzung 12 Stunden", async () => {
  const w = world();
  const codes = await w.codesOf({ role: "student", classId: w.k.a, names: ["Kim Kurz", "  ", "Lou"] });
  assert.deepEqual(codes.map((c) => c.name), ["Kim Kurz", "Lou"]);
  const res = await w.redeem(codes[0]!.code);
  assert.deepEqual(await res.json(), { ok: true, created: true });
  assert.match(res.headers.get("set-cookie") ?? "", new RegExp(`Max-Age=${CODE_SESSION_HOURS * 3600}`));
  const me = await w.me(w.sid(res)!);
  assert.equal(me.role, "student");
  assert.equal(me.name, "Kim Kurz");
  assert.deepEqual(me.classIds, [w.k.a]);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM memberships WHERE user_id = ?", me.id)!.n, 1);
  // Kinder-Routen ja, Lehrkraft-Routen nein
  assert.equal((await w.app.request(`/api/login-codes/classes/${w.k.a}`, { headers: { Cookie: `${SESSION_COOKIE}=${w.sid(res)}` } })).status, 403);
  const entry = (await w.list()).invitations.find((e) => e.presetName === "Kim Kurz")!;
  assert.equal(entry.className, "Klasse 5a");
  assert.equal(entry.status, "eingeloest");
  // nicht mehr in der Klasse: Code gilt nicht mehr
  run(w.db, "DELETE FROM memberships WHERE user_id = ?", me.id);
  assert.equal((await w.redeem(codes[0]!.code)).status, 400);
});

test("Kind ohne Namen: Name wird beim ersten Einlösen abgefragt", async () => {
  const w = world();
  const [{ code, name }] = await w.codesOf({ role: "student", classId: w.k.c, count: 1 });
  assert.equal(name, null);
  assert.deepEqual(await (await w.redeem(code)).json(), { needName: true, role: "student" });
  assert.equal((await w.redeem(code, "x".repeat(81))).status, 400);
  const res = await w.redeem(code, "Mo");
  const me = await w.me(w.sid(res)!);
  assert.equal(me.name, "Mo");
  assert.deepEqual(me.classIds, [w.k.c]);
});

test("Ablauf und Zurückziehen: Code gilt nicht mehr, Zurückziehen meldet das Konto ab", async () => {
  const w = world();
  const [a, b, c] = await w.codesOf({ role: "teacher", count: 3 });
  // Ablauf (Zeitpunkt nach dem Ablaufdatum)
  const later = new Date(Date.now() + 40 * 86_400_000);
  assert.equal(redeemInvitation(w.db, "geheim", normalizeCode(a!.code)!, "Frau A", ADMIN, undefined, later), null);
  run(w.db, "UPDATE invitations SET expires_at = ?", new Date(Date.now() - 1000).toISOString());
  assert.equal((await w.redeem(a!.code, "Frau A")).status, 400);
  assert.ok((await w.list()).invitations.every((entry) => entry.status === "abgelaufen"));
  run(w.db, "UPDATE invitations SET expires_at = ?", new Date(Date.now() + 86_400_000).toISOString());

  // eingelöst, dann zurückgezogen: Sitzung weg, Code gilt nicht
  const sid = w.sid(await w.redeem(b!.code, "Frau B"))!;
  assert.equal((await w.app.request("/api/me", { headers: { Cookie: `${SESSION_COOKIE}=${sid}` } })).status, 200);
  const entries = (await w.list()).invitations;
  const ids = [b!.id, c!.id];
  assert.ok(ids.every((id) => entries.some((entry) => entry.id === id)));
  const rv = await w.json("POST", "/api/invitations/revoke", { ids }, { Cookie: w.cookie.admin });
  assert.deepEqual(await rv.json(), { revoked: 2 });
  assert.equal((await w.app.request("/api/me", { headers: { Cookie: `${SESSION_COOKIE}=${sid}` } })).status, 401);
  assert.equal((await w.redeem(b!.code)).status, 400);
  assert.equal((await w.redeem(c!.code, "Frau C")).status, 400);
  const after = (await w.list()).invitations.find((entry) => entry.id === b!.id)!;
  assert.equal(after.status, "zurueckgezogen");
  assert.equal(after.userName, "Frau B");
  // nur Admins
  assert.equal((await w.json("POST", "/api/invitations/revoke", { ids: [a!.id] }, { Cookie: w.cookie.t })).status, 403);
  // Konto gelöscht: Code gilt nicht (kein neues Konto)
  const [d] = await w.codesOf({ role: "teacher" });
  const meD = await w.me(w.sid(await w.redeem(d!.code, "Frau D"))!);
  run(w.db, "DELETE FROM users WHERE id = ?", meD.id);
  assert.equal((await w.redeem(d!.code, "Frau D")).status, 400);
});

test("Drosselung: zu viele Fehlversuche von einer Adresse, gemeinsam mit den Anmeldecodes", async () => {
  const w = world();
  const [{ code }] = await w.codesOf({ role: "teacher" });
  for (let i = 0; i < FAILS_PER_IP - 1; i++) assert.equal((await w.redeem("XXXX-XXXX-XXXX", undefined, "10.0.0.9")).status, 400);
  // ein Fehlversuch mit Anmeldecode zählt mit
  assert.equal((await w.json("POST", "/api/login-code", { code: "XXXX-XXXX" }, { "X-Forwarded-For": "10.0.0.9" })).status, 400);
  const blocked = await w.redeem(code, "Frau Muster", "10.0.0.9");
  assert.equal(blocked.status, 429);
  assert.match((await blocked.json() as { error: string }).error, /warte/);
  // andere Adresse geht; der Code war nicht verbraucht
  assert.equal((await w.redeem(code, "Frau Muster", "10.0.0.10")).status, 200);
  // Anmeldecode (8 Zeichen) ist kein Einladungscode
  assert.equal((await w.redeem("ACDE-FH34", undefined, "10.0.0.11")).status, 400);
});

test("ohne EINLADUNGEN: keine Routen, kein Einlösen, kein Hinweis in der Konfiguration", async () => {
  const on = world(true);
  assert.equal(((await (await on.app.request("/api/config")).json()) as { invitations?: boolean }).invitations, true);
  const w = world(false);
  assert.equal(((await (await w.app.request("/api/config")).json()) as { invitations?: boolean }).invitations, undefined);
  // Einladung liegt (z. B. von früher) in der Datenbank, gilt aber nicht
  const [{ code }] = createInvitations(w.db, "geheim", w.ids.admin, { role: "teacher", label: "x", until: dayIn(5) }).codes;
  const redeem = await w.redeem(code, "Frau Muster");
  assert.notEqual(redeem.status, 200);
  assert.equal(w.sid(redeem), undefined);
  assert.equal(get(w.db, "SELECT 1 FROM users WHERE name = 'Frau Muster'"), undefined);
  assert.notEqual((await w.app.request("/api/invitations", { headers: { Cookie: w.cookie.admin } })).status, 200);
  assert.notEqual((await w.create({ role: "teacher" })).status, 201);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM invitations")!.n, 1);
});

test("Code nicht in der URL: GET wird nicht eingelöst", async () => {
  const w = world();
  const [{ code }] = await w.codesOf({ role: "teacher" });
  assert.notEqual((await w.app.request(`/api/invitation?code=${code}&name=X`)).status, 200);
  assert.equal(get(w.db, "SELECT 1 FROM invitations WHERE redeemed_at IS NOT NULL"), undefined);
});
