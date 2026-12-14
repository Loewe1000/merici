// Anmeldecodes (kern/server/login-codes.ts): Erzeugen, Einlösen, Ablauf, Einmaligkeit, fremde Klasse, Zurückziehen,
// Drosselung, feste kurze Sitzung ohne Lehrkraft-Rechte.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/login-codes.test.ts   (in einer App; läuft in allen dreien)

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { CODE_ALPHABET, FAILS_PER_IP, MAX_VALID_DAYS, codeExpiry, longCodeExpiry, normalizeCode, redeemLoginCode, resetLoginCodeThrottle } from "../../login-codes.ts";
import type { CodeIpState, LoginCodeClass, LoginCodeCreated, LoginCodeShown } from "../../../src/shared/login-code-types.ts";
import { isTrustedIp } from "../../code-throttle.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

/** Lehrkraft t betreut 5a, t2 betreut 6a; Kinder kid, kid2 (5a) und kid6 (6a) */
function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["admin"] }, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6a = { "2": { id: 2, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lena Lehrer", true, g5a), t2: mk("t2", "Tom Zweit", true, g6a),
    kid: mk("kid", "Anna Eins", false, g5a), kid2: mk("kid2", "Ben Zwei", false, g5a), kid6: mk("kid6", "Cem Drei", false, g6a),
  };
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", `Klasse ${name}`)!.id;
  const k = { a: cls("5a"), c: cls("6a") };
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k.a);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t2, k.c);
  const cookie = { t: sessionFor(db, ids.t), t2: sessionFor(db, ids.t2), kid: sessionFor(db, ids.kid) };
  const json = (method: string, path: string, body: unknown, headers: Record<string, string> = {}) =>
    app.request(path, { method, headers: { "Content-Type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const create = (who: string, classId: string, studentIds: string[], until?: string) => json("POST", `/api/login-codes/classes/${classId}`, { studentIds, until }, { Cookie: who });
  const redeem = (code: string, ip = "10.0.0.1") => json("POST", "/api/login-code", { code }, { "X-Forwarded-For": ip });
  return { db, app, ids, k, cookie, json, create, redeem };
}

beforeEach(() => resetLoginCodeThrottle());

test("Lehrkraft erzeugt Codes, in der Datenbank steht nur ein Hash", async () => {
  const w = world();
  const res = await w.create(w.cookie.t, w.k.a, [w.ids.kid, w.ids.kid2]);
  assert.equal(res.status, 201);
  const body = await res.json() as LoginCodeCreated;
  assert.equal(body.codes.length, 2);
  assert.deepEqual(body.codes.map((c) => c.name).sort(), ["Anna Eins", "Ben Zwei"]);
  for (const { code } of body.codes) {
    assert.match(code, new RegExp(`^[${CODE_ALPHABET}]{4}-[${CODE_ALPHABET}]{4}$`));
    assert.doesNotMatch(code, /[01258OQILZSBGUV]/);
    const plain = code.replace("-", "");
    const rows = w.db.prepare("SELECT * FROM login_codes").all() as Record<string, unknown>[];
    assert.ok(rows.every((row) => !Object.values(row).some((v) => typeof v === "string" && (v.includes(plain) || v.includes(code)))), "Code im Klartext gespeichert");
  }
  const list = await (await w.app.request(`/api/login-codes/classes/${w.k.a}`, { headers: { Cookie: w.cookie.t } })).json() as LoginCodeClass;
  assert.deepEqual(list.students.map((s) => s.name), ["Anna Eins", "Ben Zwei"]);
  assert.equal(list.open.length, 2);
  assert.ok(!JSON.stringify(list).includes(body.codes[0]!.code), "Liste verrät den Code");
});

test("Einlösen: feste Sitzung von 12 Stunden, Kinderkonto, keine Lehrkraft-Rechte; nur einmal", async () => {
  const w = world();
  const { codes } = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated;
  const typed = ` ${codes[0]!.code.toLowerCase().replace("-", " ")} `; // klein und mit Leerzeichen getippt
  const ok = await w.redeem(typed);
  assert.equal(ok.status, 200);
  const setCookie = ok.headers.get("set-cookie") ?? "";
  const sid = new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec(setCookie)?.[1];
  assert.ok(sid, "kein Sitzungs-Cookie");
  assert.match(setCookie, /Max-Age=43200/);
  assert.match(setCookie, /HttpOnly/i);
  const me = await (await w.app.request("/api/me", { headers: { Cookie: `${SESSION_COOKIE}=${sid}` } })).json() as { id: string; role: string; isAdmin?: boolean };
  assert.equal(me.id, w.ids.kid);
  assert.equal(me.role, "student");
  assert.equal(me.isAdmin, undefined);
  const row = get<{ sliding: number; created_at: string; expires_at: string }>(w.db, "SELECT sliding, created_at, expires_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", w.ids.kid)!;
  assert.equal(row.sliding, 0);
  assert.equal(Date.parse(row.expires_at) - Date.parse(row.created_at), 12 * 60 * 60 * 1000);
  // Lehrkraft-Routen bleiben zu
  assert.equal((await w.create(`${SESSION_COOKIE}=${sid}`, w.k.a, [w.ids.kid2])).status, 403);
  // zweites Mal: geht nicht
  assert.equal((await w.redeem(codes[0]!.code)).status, 400);
});

test("feste Sitzung wird nicht verlängert", async () => {
  const w = world();
  const { codes } = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated;
  const sid = new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec((await w.redeem(codes[0]!.code)).headers.get("set-cookie") ?? "")![1];
  const before = get<{ expires_at: string }>(w.db, "SELECT expires_at FROM sessions WHERE sliding = 0")!.expires_at;
  run(w.db, "UPDATE sessions SET renewed_at = ? WHERE sliding = 0", new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString());
  const res = await w.app.request("/api/me", { headers: { Cookie: `${SESSION_COOKIE}=${sid}` } });
  assert.equal(res.status, 200);
  assert.equal(get<{ expires_at: string }>(w.db, "SELECT expires_at FROM sessions WHERE sliding = 0")!.expires_at, before);
});

test("abgelaufene und zurückgezogene Codes gelten nicht; neuer Code ersetzt den alten", async () => {
  const w = world();
  const first = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated).codes[0]!.code;
  const second = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated).codes[0]!.code;
  assert.equal((await w.redeem(first)).status, 400, "alter Code gilt noch");
  // Ablauf
  const later = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  assert.equal(redeemLoginCode(w.db, "geheim", normalizeCode(second)!, later), null);
  // Zurückziehen
  const open = (await (await w.app.request(`/api/login-codes/classes/${w.k.a}`, { headers: { Cookie: w.cookie.t } })).json() as LoginCodeClass).open;
  assert.equal(open.length, 1);
  const rv = await w.json("POST", `/api/login-codes/classes/${w.k.a}/revoke`, { ids: [open[0]!.id] }, { Cookie: w.cookie.t });
  assert.deepEqual(await rv.json(), { revoked: 1 });
  assert.equal((await w.redeem(second)).status, 400);
  // abgelaufen über die Datenbank
  const third = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid2])).json() as LoginCodeCreated).codes[0]!.code;
  run(w.db, "UPDATE login_codes SET expires_at = ? WHERE used_at IS NULL AND revoked_at IS NULL", new Date(Date.now() - 1000).toISOString());
  assert.equal((await w.redeem(third)).status, 400);
});

test("alle offenen Codes der Klasse zurückziehen", async () => {
  const w = world();
  const { codes } = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid, w.ids.kid2])).json() as LoginCodeCreated;
  const rv = await w.json("POST", `/api/login-codes/classes/${w.k.a}/revoke`, {}, { Cookie: w.cookie.t });
  assert.deepEqual(await rv.json(), { revoked: 2 });
  for (const { code } of codes) assert.equal((await w.redeem(code)).status, 400);
});

test("fremde Klasse, fremde Kinder, Lehrkräfte und nur Einsicht: keine Codes", async () => {
  const w = world();
  // Klasse einer anderen Lehrkraft
  assert.equal((await w.create(w.cookie.t, w.k.c, [w.ids.kid6])).status, 404);
  assert.equal((await w.app.request(`/api/login-codes/classes/${w.k.c}`, { headers: { Cookie: w.cookie.t } })).status, 404);
  // Kind einer anderen Klasse in der eigenen Klasse anfragen
  assert.equal((await w.create(w.cookie.t, w.k.a, [w.ids.kid6])).status, 400);
  // Lehrkraft-Konto als „Kind“
  assert.equal((await w.create(w.cookie.t, w.k.a, [w.ids.t])).status, 400);
  // geteilt nur zur Einsicht: nein; mit Bearbeiten: ja
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, ?)", w.k.a, w.ids.t2, w.ids.t, new Date().toISOString());
  assert.equal((await w.create(w.cookie.t2, w.k.a, [w.ids.kid])).status, 403);
  run(w.db, "UPDATE class_shares SET access = 'edit' WHERE class_id = ? AND teacher_id = ?", w.k.a, w.ids.t2);
  assert.equal((await w.create(w.cookie.t2, w.k.a, [w.ids.kid])).status, 201);
  // Kind darf keine Codes erzeugen, ohne Anmeldung auch nicht
  assert.equal((await w.create(w.cookie.kid, w.k.a, [w.ids.kid2])).status, 403);
  assert.equal((await w.json("POST", `/api/login-codes/classes/${w.k.a}`, { studentIds: [w.ids.kid] })).status, 401);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM login_codes")!.n, 1);
});

test("Kind nicht mehr in der Klasse: Code gilt nicht", async () => {
  const w = world();
  const { codes } = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated;
  run(w.db, "DELETE FROM memberships WHERE class_id = ? AND user_id = ?", w.k.a, w.ids.kid);
  assert.equal((await w.redeem(codes[0]!.code)).status, 400);
});

test("Drosselung: nach zu vielen Fehlversuchen von einer Adresse ist erst mal Schluss", async () => {
  const w = world();
  const { codes } = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated;
  for (let i = 0; i < FAILS_PER_IP; i++) {
    const res = await w.redeem("XXXX-XXXX", "10.0.0.9");
    assert.equal(res.status, 400);
  }
  // jetzt auch der richtige Code nicht mehr (von dieser Adresse)
  const blocked = await w.redeem(codes[0]!.code, "10.0.0.9");
  assert.equal(blocked.status, 429);
  assert.match((await blocked.json() as { error: string }).error, /warte/);
  // andere Adresse: geht; der Code war also nicht verbraucht
  assert.equal((await w.redeem(codes[0]!.code, "10.0.0.10")).status, 200);
  // Unsinn zählt auch als Fehlversuch, richtige Codes nicht
  resetLoginCodeThrottle();
  for (let i = 0; i < FAILS_PER_IP - 1; i++) await w.redeem("x", "10.0.0.11");
  const again = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid2])).json() as LoginCodeCreated).codes[0]!.code;
  assert.equal((await w.redeem(again, "10.0.0.11")).status, 200);
});

test("Code nicht in der URL: GET und Query werden nicht eingelöst", async () => {
  const w = world();
  const { codes } = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated;
  const res = await w.app.request(`/api/login-code?code=${codes[0]!.code}`);
  assert.notEqual(res.status, 200);
  assert.equal((await w.redeem(codes[0]!.code)).status, 200);
});

test("Ablauf: heute 23:59 Uhr Berlin, mindestens zwei Stunden", () => {
  // Winterzeit (UTC+1)
  assert.equal(codeExpiry(new Date("2026-11-12T08:00:00.000Z")).toISOString(), "2026-11-12T22:59:59.000Z");
  // Sommerzeit (UTC+2)
  assert.equal(codeExpiry(new Date("2026-07-01T08:00:00.000Z")).toISOString(), "2026-07-01T21:59:59.000Z");
  // spät am Abend: zwei Stunden
  assert.equal(codeExpiry(new Date("2026-11-12T22:30:00.000Z")).toISOString(), "2026-11-13T00:30:00.000Z");
  // kurz nach Mitternacht Berlin (noch voriger Tag in UTC)
  assert.equal(codeExpiry(new Date("2026-11-12T23:30:00.000Z")).toISOString(), "2026-11-13T22:59:59.000Z");
});

test("normalizeCode: nur gültige Zeichen und Länge", () => {
  assert.equal(normalizeCode("acde-fh34"), "ACDEFH34");
  assert.equal(normalizeCode("AC DE FH 34"), "ACDEFH34");
  assert.equal(normalizeCode("ACDE-FH3"), null);
  assert.equal(normalizeCode("ACDE-FH30"), null);
  assert.equal(normalizeCode("ACDE-FH3S"), null);
  assert.equal(normalizeCode(12345678), null);
});

/** Datum „JJJJ-MM-TT“ in n Tagen (Berlin) */
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

test("Dauercode: 12 Zeichen, gilt immer wieder bis zum Ablaufdatum", async () => {
  const w = world();
  const res = await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(7));
  assert.equal(res.status, 201);
  const body = await res.json() as LoginCodeCreated;
  assert.equal(body.reusable, true);
  const code = body.codes[0]!.code;
  assert.match(code, new RegExp(`^[${CODE_ALPHABET}]{4}-[${CODE_ALPHABET}]{4}-[${CODE_ALPHABET}]{4}$`));
  for (let i = 0; i < 3; i++) assert.equal((await w.redeem(code)).status, 200, `Anmeldung ${i + 1}`);
  const open = (await (await w.app.request(`/api/login-codes/classes/${w.k.a}`, { headers: { Cookie: w.cookie.t } })).json() as LoginCodeClass).open;
  assert.equal(open.length, 1);
  assert.equal(open[0]!.reusable, true);
  assert.ok(open[0]!.lastUsedAt, "letzte Benutzung fehlt");
  // Sitzung bleibt kurz und fest
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM sessions WHERE user_id = ? AND sliding = 0", w.ids.kid)!.n >= 1, true);
  // nach dem Ablaufdatum nicht mehr
  assert.equal(redeemLoginCode(w.db, "geheim", normalizeCode(code)!, new Date(Date.now() + 9 * 86_400_000)), null);
});

test("Dauercode verloren: neuer Code ersetzt ihn; ein Tagescode lässt ihn stehen", async () => {
  const w = world();
  const long1 = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(30))).json() as LoginCodeCreated).codes[0]!.code;
  // Karte vergessen: Tagescode, Dauercode gilt weiter
  const day = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated).codes[0]!.code;
  assert.equal((await w.redeem(day)).status, 200);
  assert.equal((await w.redeem(long1)).status, 200);
  // Karte verloren: neuer Dauercode, der alte gilt nicht mehr
  const long2 = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(30))).json() as LoginCodeCreated).codes[0]!.code;
  assert.equal((await w.redeem(long1)).status, 400);
  assert.equal((await w.redeem(long2)).status, 200);
  // Zurückziehen wirkt auch auf Dauercodes; Kind raus aus der Klasse ebenso
  const long3 = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid2], inDays(30))).json() as LoginCodeCreated).codes[0]!.code;
  const rv = await w.json("POST", `/api/login-codes/classes/${w.k.a}/revoke`, {}, { Cookie: w.cookie.t });
  assert.deepEqual(await rv.json(), { revoked: 2 });
  assert.equal((await w.redeem(long2)).status, 400);
  assert.equal((await w.redeem(long3)).status, 400);
  const long4 = (await (await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(30))).json() as LoginCodeCreated).codes[0]!.code;
  run(w.db, "DELETE FROM memberships WHERE class_id = ? AND user_id = ?", w.k.a, w.ids.kid);
  assert.equal((await w.redeem(long4)).status, 400);
});

test("Dauercode: Ablaufdatum frühestens morgen, höchstens MAX_VALID_DAYS Tage, sonst Fehler", async () => {
  const w = world();
  assert.equal((await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(0))).status, 400);
  assert.equal((await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(MAX_VALID_DAYS + 2))).status, 400);
  assert.equal((await w.create(w.cookie.t, w.k.a, [w.ids.kid], "2027-02-30")).status, 400);
  assert.equal((await w.create(w.cookie.t, w.k.a, [w.ids.kid], "morgen")).status, 400);
  assert.equal((await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(1))).status, 201);
  // Tagesende in Berlin, Sommer- und Winterzeit
  const now = new Date("2026-11-23T10:00:00.000Z");
  assert.equal(longCodeExpiry("2027-07-31", now).toISOString(), "2027-07-31T21:59:59.000Z");
  assert.equal(longCodeExpiry("2026-12-01", now).toISOString(), "2026-12-01T22:59:59.000Z");
  assert.throws(() => longCodeExpiry("2026-11-23", now), /nach heute/);
});

test("normalizeCode: Dauercode mit 12 Zeichen", () => {
  assert.equal(normalizeCode("acde-fh34-kmnp"), "ACDEFH34KMNP");
  assert.equal(normalizeCode("ACDE-FH34-KMN"), null);
});

const hasTypst = (() => { try { execFileSync(process.env.TYPST_BIN || "typst", ["--version"], { stdio: "ignore" }); return true; } catch { return false; } })();
const card = (code: string) => ({ name: "Anna Eins", zeile: "Klasse 5a", hinweis: "QR-Code scannen.", code, gueltig: "Gilt einmal.", url: `https://mathe.example.de/#code=${code}` });

test("Karten als PDF: nur Lehrkräfte, Eingaben geprüft", async () => {
  const w = world();
  const pdf = (body: unknown, who?: string) => w.json("POST", "/api/login-codes/cards.pdf", body, who ? { Cookie: who } : {});
  assert.equal((await pdf({ cards: [card("ACDE-FH34")] })).status, 401);
  assert.equal((await pdf({ cards: [card("ACDE-FH34")] }, w.cookie.kid)).status, 403);
  assert.equal((await pdf({ cards: [] }, w.cookie.t)).status, 400);
  assert.equal((await pdf({ cards: [{ ...card("ACDE-FH34"), url: "javascript:alert(1)" }] }, w.cookie.t)).status, 400);
  assert.equal((await pdf({ cards: [card("#import")] }, w.cookie.t)).status, 400);
  assert.equal((await pdf({ cards: Array.from({ length: 61 }, () => card("ACDE-FH34")) }, w.cookie.t)).status, 400);
});

test("Karten als PDF: 11 Karten ergeben zwei A4-Seiten", { skip: hasTypst ? false : "typst nicht installiert" }, async () => {
  const w = world();
  const res = await w.json("POST", "/api/login-codes/cards.pdf", { cards: Array.from({ length: 11 }, () => ({ ...card("ACDE-FH34-KMNP"), name: "#set page(width: 1cm) [x]" })) }, { Cookie: w.cookie.t });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/pdf");
  const text = Buffer.from(await res.arrayBuffer()).toString("latin1");
  assert.equal((text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length, 2);
  assert.match(text, /\/MediaBox\s*\[\s*0 0 595\.27/);
});

test("Code neu ausstellen: alter gilt nicht mehr, neuer schon, gleiche Gültigkeit; fremde Klasse und verbrauchte Codes nicht", async () => {
  const w = world();
  const openList = async () => (await (await w.app.request(`/api/login-codes/classes/${w.k.a}`, { headers: { Cookie: w.cookie.t } })).json() as LoginCodeClass).open;
  const reissue = (id: string, who = w.cookie.t, classId = w.k.a) => w.json("POST", `/api/login-codes/classes/${classId}/reissue`, { id }, { Cookie: who });
  // Dauercode: neuer Code bis zum selben Tag
  const first = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid], inDays(30))).json() as LoginCodeCreated;
  const [open1] = await openList();
  const res = await reissue(open1!.id);
  assert.equal(res.status, 201);
  const second = await res.json() as LoginCodeCreated;
  assert.equal(second.reusable, true);
  assert.equal(second.expiresAt, first.expiresAt);
  assert.equal(second.codes[0]!.studentId, w.ids.kid);
  assert.notEqual(second.codes[0]!.code, first.codes[0]!.code);
  assert.equal((await w.redeem(first.codes[0]!.code)).status, 400);
  assert.equal((await w.redeem(second.codes[0]!.code)).status, 200);
  // der alte Eintrag ist weg, nur ein offener Code bleibt
  const open2 = await openList();
  assert.equal(open2.length, 1);
  assert.equal((await reissue(open1!.id)).status, 404);
  // fremde Lehrkraft und fremde Klasse
  assert.equal((await reissue(open2[0]!.id, w.cookie.t2)).status, 404);
  assert.equal((await reissue(open2[0]!.id, w.cookie.t2, w.k.c)).status, 404);
  assert.equal((await reissue(open2[0]!.id, w.cookie.kid)).status, 403);
  // Tagescode: neuer Tagescode; eingelöster Code lässt sich nicht neu ausstellen
  const day = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid2])).json() as LoginCodeCreated;
  const dayOpen = (await openList()).find((o) => o.studentId === w.ids.kid2)!;
  const dayNew = await (await reissue(dayOpen.id)).json() as LoginCodeCreated;
  assert.equal(dayNew.reusable, false);
  assert.equal((await w.redeem(day.codes[0]!.code)).status, 400);
  const dayNewOpen = (await openList()).find((o) => o.studentId === w.ids.kid2)!;
  assert.equal((await w.redeem(dayNew.codes[0]!.code)).status, 200);
  assert.equal((await reissue(dayNewOpen.id)).status, 404);
  assert.equal((await w.json("POST", `/api/login-codes/classes/${w.k.a}/reissue`, {}, { Cookie: w.cookie.t })).status, 400);
});

test("Karten als PDF: Layout und Kopf werden geprüft", async () => {
  const w = world();
  const pdf = (body: unknown) => w.json("POST", "/api/login-codes/cards.pdf", body, { Cookie: w.cookie.t });
  assert.equal((await pdf({ layout: "a3", cards: [card("ACDE-FH34")] })).status, 400);
  assert.equal((await pdf({ layout: "uebersicht", kopf: { titel: "Klasse 5a" }, cards: [card("ACDE-FH34")] })).status, 400);
  assert.equal((await pdf({ layout: "a5", adresse: "x".repeat(121), cards: [card("ACDE-FH34")] })).status, 400);
});

for (const layout of ["uebersicht", "a5", "a6", "karten10"] as const) {
  test(`Karten als PDF: Layout ${layout}`, { skip: hasTypst ? false : "typst nicht installiert" }, async () => {
    const w = world();
    const res = await w.json("POST", "/api/login-codes/cards.pdf", {
      layout, adresse: "mathe.example.de", kopf: { titel: "Klasse 5a", datum: "14.12.2026", gueltig: "Gilt einmal." },
      cards: Array.from({ length: 5 }, (_, i) => ({ ...card(i % 2 ? "ACDE-FH34-KMNP" : "ACDE-FH34"), name: `Kind ${i} #strong[x]` })),
    }, { Cookie: w.cookie.t });
    assert.equal(res.status, 200);
    const text = Buffer.from(await res.arrayBuffer()).toString("latin1");
    const pages = (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
    assert.equal(pages, { uebersicht: 1, a5: 3, a6: 2, karten10: 1 }[layout]);
  });
}

test("offene Codes erneut anzeigen: verschlüsselt gespeichert, nur offene, nur mit Bearbeiten-Recht", async () => {
  const w = world();
  const list = async () => (await (await w.app.request(`/api/login-codes/classes/${w.k.a}`, { headers: { Cookie: w.cookie.t } })).json() as LoginCodeClass).open;
  const show = (body: unknown, who = w.cookie.t, classId = w.k.a) => w.json("POST", `/api/login-codes/classes/${classId}/show`, body, { Cookie: who });
  const day = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated;
  const long = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid2], inDays(30))).json() as LoginCodeCreated;
  // nicht im Klartext, aber verschlüsselt da
  const rows = w.db.prepare("SELECT code_enc FROM login_codes").all() as { code_enc: string }[];
  assert.ok(rows.every((r) => r.code_enc.startsWith("v1:") && !r.code_enc.includes(day.codes[0]!.code.replace("-", ""))));
  const open = await list();
  assert.ok(open.every((o) => o.viewable));
  // alle offenen
  const all = await (await show({})).json() as LoginCodeShown;
  assert.deepEqual(all.codes.map((c) => [c.name, c.code, c.reusable]), [["Anna Eins", day.codes[0]!.code, false], ["Ben Zwei", long.codes[0]!.code, true]]);
  assert.equal(all.codes[1]!.expiresAt, long.expiresAt);
  assert.equal(all.missing, 0);
  // einzeln
  const one = await (await show({ ids: [open.find((o) => o.studentId === w.ids.kid2)!.id] })).json() as LoginCodeShown;
  assert.deepEqual(one.codes.map((c) => c.code), [long.codes[0]!.code]);
  // fremde Lehrkraft, Kind, fremde Klasse
  assert.equal((await show({}, w.cookie.t2)).status, 404);
  assert.equal((await show({}, w.cookie.kid)).status, 403);
  assert.deepEqual(((await (await show({ ids: [open[0]!.id] }, w.cookie.t2, w.k.c)).json()) as LoginCodeShown).codes, []);
  // eingelöster Tagescode und zurückgezogener Code erscheinen nicht mehr; Dauercode nach Benutzung schon
  assert.equal((await w.redeem(day.codes[0]!.code)).status, 200);
  assert.equal((await w.redeem(long.codes[0]!.code)).status, 200);
  assert.deepEqual(((await (await show({})).json()) as LoginCodeShown).codes.map((c) => c.name), ["Ben Zwei"]);
  await w.json("POST", `/api/login-codes/classes/${w.k.a}/revoke`, {}, { Cookie: w.cookie.t });
  assert.deepEqual(((await (await show({})).json()) as LoginCodeShown).codes, []);
  // ältere Codes nur mit Hash: nicht anzeigbar, gezählt; manipulierter Text wird nicht entschlüsselt
  const again = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid, w.ids.kid2], inDays(30))).json() as LoginCodeCreated;
  run(w.db, "UPDATE login_codes SET code_enc = NULL WHERE student_id = ? AND revoked_at IS NULL", w.ids.kid);
  const kid2Row = get<{ code_enc: string }>(w.db, "SELECT code_enc FROM login_codes WHERE student_id = ? AND revoked_at IS NULL", w.ids.kid2)!;
  const partial = await (await show({})).json() as LoginCodeShown;
  assert.deepEqual(partial.codes.map((c) => c.code), [again.codes.find((c) => c.studentId === w.ids.kid2)!.code]);
  assert.equal(partial.missing, 1);
  assert.equal((await list()).find((o) => o.studentId === w.ids.kid)!.viewable, false);
  run(w.db, "UPDATE login_codes SET code_enc = ? WHERE student_id = ? AND revoked_at IS NULL", kid2Row.code_enc.slice(0, -2) + "AA", w.ids.kid2);
  assert.equal(((await (await show({})).json()) as LoginCodeShown).missing, 2);
});

test("freigeschaltete Schul-Adressen: nur Admins, Eingaben geprüft, mehr Fehlversuche, zählen nicht zur Gesamtgrenze", async () => {
  const w = world();
  const adminId = provisionUser(w.db, { sub: "admin", name: "Ada Admin", preferred_username: "admin", roles: ["Lehrer"], groups: {} }, options).user.id;
  const admin = sessionFor(w.db, adminId);
  const put = (ips: unknown, who = admin) => w.json("PUT", "/api/admin/code-ips", { ips }, { Cookie: who, "X-Forwarded-For": "10.1.2.3" });
  assert.equal((await w.app.request("/api/admin/code-ips", { headers: { Cookie: w.cookie.t } })).status, 403);
  assert.equal((await put(["10.1.0.0/16"], w.cookie.t)).status, 403);
  for (const bad of [["0.0.0.0/0"], ["10.0.0.0/8"], ["2001:db8::/32"], ["abc"], ["1.2.3.4/33"], Array.from({ length: 51 }, (_, i) => `10.9.0.${i}`)]) {
    assert.equal((await put(bad)).status, 400, JSON.stringify(bad).slice(0, 40));
  }
  const saved = await (await put([" 10.1.0.0/16 ", "10.1.0.0/16", "::ffff:192.0.2.7", "2001:db8:1::/48", ""])).json() as CodeIpState;
  assert.deepEqual(saved.ips, ["10.1.0.0/16", "192.0.2.7", "2001:db8:1::/48"]);
  assert.equal(saved.yourIp, "10.1.2.3");
  assert.equal(saved.yourIpTrusted, true);
  assert.equal(saved.yourIpLooksLikeProxy, false);
  const proxy = await (await w.app.request("/api/admin/code-ips", { headers: { Cookie: admin, "X-Forwarded-For": "172.18.0.1" } })).json() as CodeIpState;
  assert.equal(proxy.yourIpLooksLikeProxy, true);
  assert.ok(isTrustedIp(w.db, "::ffff:10.1.200.4") && isTrustedIp(w.db, "2001:db8:1:5::9") && !isTrustedIp(w.db, "10.2.0.1"));
  // die Schule darf mehr als FAILS_PER_IP Fehlversuche, ohne andere auszusperren
  const { codes } = await (await w.create(w.cookie.t, w.k.a, [w.ids.kid])).json() as LoginCodeCreated;
  for (let i = 0; i < FAILS_PER_IP + 5; i++) await w.redeem("XXXX-XXXX", "10.1.2.3");
  assert.equal((await w.redeem(codes[0]!.code, "10.1.2.3")).status, 200);
  for (let i = 0; i < FAILS_PER_IP; i++) await w.redeem("XXXX-XXXX", "10.2.0.1");
  assert.equal((await w.redeem("XXXX-XXXX", "10.2.0.1")).status, 429);
});
