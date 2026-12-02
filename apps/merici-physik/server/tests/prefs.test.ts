// Tests: persönliche Einstellungen (Tastenfeld-Anordnung) – Schema 25, User.padLayout, GET/PUT /api/me/prefs – npx tsx --test server/tests/prefs.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { User } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ chapters: [] }, () => undefined);
const g5a = { "20001": { id: 20001, uuid: "uuid-5a", act: "klasse.5a", name: "Klasse 5a" } };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { teacher: mk("t", "Frau Lehrer", true), s1: mk("s1", "Kind Eins", false), s2: mk("s2", "Kind Zwei", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { db, ids, req };
}

test("Prefs: Migration auf Schema 25 legt die Tabelle an und erhält vorhandene Daten", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v24-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 24 });
  const uid = provisionUser(db, { sub: "x", name: "Kind", groups: g5a }, options).user.id;
  assert.equal(get(db, "SELECT name FROM sqlite_master WHERE name = 'user_prefs'"), undefined);
  db.close();
  db = openDatabase(file);
  assert.ok(Number(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value) >= 25);
  assert.equal(get<{ name: string }>(db, "SELECT name FROM users WHERE id = ?", uid)!.name, "Kind");
  run(db, "INSERT INTO user_prefs (user_id, pad_layout, updated_at) VALUES (?, 'float', 'now')", uid);
  assert.throws(() => run(db, "UPDATE user_prefs SET pad_layout = 'x'"), /CHECK/);
  db.close();
});

test("Prefs: Standard ist block; Wahl wird je Person gespeichert (Kind und Lehrkraft)", async () => {
  const { req, db, ids } = world();
  for (const who of ["s1", "teacher"] as const) {
    assert.equal(((await (await req(who, "GET", "/api/me/prefs")).json()) as { padLayout: string }).padLayout, "block");
    assert.equal(((await (await req(who, "GET", "/api/me")).json()) as User).padLayout, undefined);
  }
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { padLayout: "layers" })).status, 200);
  assert.equal((await req("teacher", "PUT", "/api/me/prefs", { padLayout: "float" })).status, 200);
  assert.equal(((await (await req("s1", "GET", "/api/me/prefs")).json()) as { padLayout: string }).padLayout, "layers");
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as User).padLayout, "layers");
  assert.equal(((await (await req("teacher", "GET", "/api/me")).json()) as User).padLayout, "float");
  // andere Kinder unberührt, nur eine Zeile je Person
  assert.equal(((await (await req("s2", "GET", "/api/me/prefs")).json()) as { padLayout: string }).padLayout, "block");
  await req("s1", "PUT", "/api/me/prefs", { padLayout: "block" });
  assert.equal(all(db, "SELECT * FROM user_prefs WHERE user_id = ?", ids.s1).length, 1);
});

test("Prefs: ungültiger Wert und fehlende Anmeldung werden abgewiesen; Zeile verschwindet mit der Person", async () => {
  const { req, db, ids } = world();
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { padLayout: "groß" })).status, 400);
  assert.equal((await req("s1", "PUT", "/api/me/prefs", {})).status, 400);
  assert.equal((await req(null, "PUT", "/api/me/prefs", { padLayout: "float" })).status, 401);
  assert.equal((await req(null, "GET", "/api/me/prefs")).status, 401);
  await req("s1", "PUT", "/api/me/prefs", { padLayout: "float" });
  run(db, "DELETE FROM users WHERE id = ?", ids.s1);
  assert.equal(all(db, "SELECT * FROM user_prefs").length, 0);
});

test("Prefs: Formelschrift – Standard fira, Wahl ncm je Person, unabhängig vom Tastenfeld; ungültig → 400", async () => {
  const { req } = world();
  type P = { padLayout: string; mathFont: string };
  assert.equal(((await (await req("s1", "GET", "/api/me/prefs")).json()) as P).mathFont, "fira");
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { padLayout: "layers" })).status, 200);
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { mathFont: "ncm" })).status, 200);
  const both = (await (await req("s1", "GET", "/api/me/prefs")).json()) as P;
  assert.deepEqual([both.padLayout, both.mathFont], ["layers", "ncm"]);
  assert.equal(((await (await req("teacher", "GET", "/api/me/prefs")).json()) as P).mathFont, "fira");
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { mathFont: "comic" })).status, 400);
  const me = (await (await req("s1", "GET", "/api/me")).json()) as { mathFont?: string };
  assert.equal(me.mathFont, "ncm");
});

test("Prefs: Textschrift – Standard, Wahl dyslexic je Person, unabhängig von Formelschrift; ungültig → 400", async () => {
  const { req } = world();
  type P = { mathFont: string; textFont: string };
  assert.equal(((await (await req("s1", "GET", "/api/me/prefs")).json()) as P).textFont, "standard");
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "dyslexic" })).status, 200);
  const both = (await (await req("s1", "GET", "/api/me/prefs")).json()) as P;
  assert.deepEqual([both.mathFont, both.textFont], ["fira", "dyslexic"]);
  assert.equal(((await (await req("teacher", "GET", "/api/me/prefs")).json()) as P).textFont, "standard");
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "comic" })).status, 400);
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as { textFont?: string }).textFont, "dyslexic");
  // dritte Schrift: Lexend
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "lexend" })).status, 200);
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as { textFont?: string }).textFont, "lexend");
});

test("Prefs: Rechenverfahren – nur Schüler:innen, nur mitgeschickte Rechenarten, null setzt zurück, ungültig → 400", async () => {
  const { req, db, ids } = world();
  type P = { padLayout: string; calcMethods?: Record<string, string> };
  const prefs = async (who: "s1" | "s2" | "teacher") => (await (await req(who, "GET", "/api/me/prefs")).json()) as P;
  const me = async (who: "s1" | "s2" | "teacher") => (await (await req(who, "GET", "/api/me")).json()) as User;
  // noch nicht gefragt: leer bei Kindern, fehlt bei Lehrkräften und in /api/me
  assert.deepEqual((await prefs("s1")).calcMethods, {});
  assert.equal((await prefs("teacher")).calcMethods, undefined);
  assert.equal((await me("s1")).calcMethods, undefined);
  // Wahl je Rechenart, schrittweise
  let res = await req("s1", "PUT", "/api/me/prefs", { calcMethods: { sub: "ee" } });
  assert.equal(res.status, 200);
  assert.deepEqual(((await res.json()) as P).calcMethods, { sub: "ee" });
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { calcMethods: { mul: "gitter", div: "kurz" } })).status, 200);
  assert.deepEqual((await prefs("s1")).calcMethods, { sub: "ee", mul: "gitter", div: "kurz" });
  assert.deepEqual((await me("s1")).calcMethods, { sub: "ee", mul: "gitter", div: "kurz" });
  // „Weiß ich nicht“ speichert den Standard (Schlüssel vorhanden = gefragt)
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { calcMethods: { add: "unten" } })).status, 200);
  assert.equal((await prefs("s1")).calcMethods!.add, "unten");
  // andere Felder lassen die Wahl stehen
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { padLayout: "float" })).status, 200);
  assert.deepEqual((await prefs("s1")).calcMethods, { add: "unten", sub: "ee", mul: "gitter", div: "kurz" });
  // null = zurücksetzen (wieder „noch nicht gefragt“)
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { calcMethods: { mul: null, add: null } })).status, 200);
  assert.deepEqual((await prefs("s1")).calcMethods, { sub: "ee", div: "kurz" });
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { calcMethods: { sub: null, div: null } })).status, 200);
  assert.equal(get<{ calc_methods: string | null }>(db, "SELECT calc_methods FROM user_prefs WHERE user_id = ?", ids.s1)!.calc_methods, null);
  assert.equal((await me("s1")).calcMethods, undefined);
  // ungültig: unbekannte Rechenart oder unbekanntes Verfahren, falscher Typ – nichts wird geändert
  await req("s1", "PUT", "/api/me/prefs", { calcMethods: { sub: "ae" } });
  for (const calcMethods of [{ sub: "abziehen" }, { pow: "x" }, { sub: "ee", mul: "russisch" }, { sub: 1 }, "ae", ["sub"], null]) {
    assert.equal((await req("s1", "PUT", "/api/me/prefs", { calcMethods })).status, 400, JSON.stringify(calcMethods));
  }
  assert.deepEqual((await prefs("s1")).calcMethods, { sub: "ae" });
  // Lehrkräfte speichern keine Wahl (Ansicht nur in der Vorschau)
  assert.equal((await req("teacher", "PUT", "/api/me/prefs", { calcMethods: { sub: "ae" } })).status, 403);
  assert.equal((await me("teacher")).calcMethods, undefined);
  // andere Kinder unberührt
  assert.deepEqual((await prefs("s2")).calcMethods, {});
  // kaputte gespeicherte Werte fallen weg
  run(db, "UPDATE user_prefs SET calc_methods = ? WHERE user_id = ?", '{"sub":"ae","mul":"quatsch","x":1}', ids.s1);
  assert.deepEqual((await me("s1")).calcMethods, { sub: "ae" });
  run(db, "UPDATE user_prefs SET calc_methods = ? WHERE user_id = ?", "{kaputt", ids.s1);
  assert.deepEqual((await prefs("s1")).calcMethods, {});
});

test("Prefs: Spalte calc_methods wird in bestehenden Datenbanken nachgerüstet", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-calc-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file);
  db.exec("ALTER TABLE user_prefs DROP COLUMN calc_methods");
  db.close();
  db = openDatabase(file);
  const cols = (db.prepare("PRAGMA table_info(user_prefs)").all() as { name: string }[]).map((c) => c.name);
  assert.ok(cols.includes("calc_methods"));
  db.close();
});
