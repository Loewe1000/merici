// Tests: Einstieg (Tour) für Schüler:innen – Schema 24, User.tour (Kinder und Lehrkräfte), PUT /api/me/tour – npx tsx --test server/tests/tour.test.ts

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

test("Tour: Migration auf Schema 24 legt die Tabelle an und erhält vorhandene Daten", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v23-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 23 });
  const uid = provisionUser(db, { sub: "x", name: "Kind", groups: g5a }, options).user.id;
  assert.equal(get(db, "SELECT name FROM sqlite_master WHERE name = 'onboarding_tour'"), undefined);
  db.close();
  db = openDatabase(file);
  assert.ok(Number(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value) >= 24);
  assert.equal(get<{ name: string }>(db, "SELECT name FROM users WHERE id = ?", uid)!.name, "Kind");
  run(db, "INSERT INTO onboarding_tour (user_id, state, updated_at) VALUES (?, 'later', 'now')", uid);
  assert.throws(() => run(db, "UPDATE onboarding_tour SET state = 'x'"), /CHECK/);
  db.close();
});

test("Tour: Kinder und Lehrkräfte sehen tour = null, dann den gemerkten Stand", async () => {
  const { req, db, ids } = world();
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as User).tour, null);
  assert.equal(((await (await req("teacher", "GET", "/api/me")).json()) as User).tour, null);
  for (const state of ["later", "never", "done"] as const) {
    assert.equal((await req("s1", "PUT", "/api/me/tour", { state })).status, 200);
    assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as User).tour, state);
  }
  // nur eine Zeile je Kind, andere Kinder unberührt
  assert.equal(all(db, "SELECT * FROM onboarding_tour WHERE user_id = ?", ids.s1).length, 1);
  assert.equal(((await (await req("s2", "GET", "/api/me")).json()) as User).tour, null);
  // Lehrkraft: Basis-Tour wird ebenso gemerkt, getrennt von den Kindern
  assert.equal((await req("teacher", "PUT", "/api/me/tour", { state: "later" })).status, 200);
  assert.equal(((await (await req("teacher", "GET", "/api/me")).json()) as User).tour, "later");
  assert.equal(((await (await req("s2", "GET", "/api/me")).json()) as User).tour, null);
});

test("Tour: ungültiger Wert und fehlende Anmeldung werden abgewiesen", async () => {
  const { req, db } = world();
  assert.equal((await req("s1", "PUT", "/api/me/tour", { state: "bald" })).status, 400);
  assert.equal((await req(null, "PUT", "/api/me/tour", { state: "done" })).status, 401);
  assert.equal((await req("teacher", "PUT", "/api/me/tour", { state: "bald" })).status, 400);
  assert.equal((await req("teacher", "PUT", "/api/me/tour", { state: "done" })).status, 200);
  assert.equal(all(db, "SELECT * FROM onboarding_tour").length, 1);
});

test("Tour: Zeile verschwindet mit der Person", async () => {
  const { req, db, ids } = world();
  await req("s1", "PUT", "/api/me/tour", { state: "never" });
  run(db, "DELETE FROM users WHERE id = ?", ids.s1);
  assert.equal(all(db, "SELECT * FROM onboarding_tour").length, 0);
});

test("Tour: gesehene Touren der Lehrkraft werden je Konto gemerkt (geräteübergreifend), ungültige Kennung 400", async () => {
  const { req, db, ids } = world();
  assert.equal(((await (await req("teacher", "GET", "/api/me")).json()) as User).toursSeen, undefined);
  assert.equal((await req("teacher", "PUT", "/api/me/tours-seen", { id: "basis" })).status, 200);
  assert.equal((await req("teacher", "PUT", "/api/me/tours-seen", { id: "serie" })).status, 200);
  assert.equal((await req("teacher", "PUT", "/api/me/tours-seen", { id: "basis" })).status, 200, "doppelt: keine zweite Eintragung");
  assert.deepEqual(((await (await req("teacher", "GET", "/api/me")).json()) as User).toursSeen, ["basis", "serie"]);
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as User).toursSeen, undefined, "andere Person unberührt");
  assert.equal((await req("teacher", "PUT", "/api/me/tours-seen", { id: "../x" })).status, 400);
  assert.equal((await req(null, "PUT", "/api/me/tours-seen", { id: "basis" })).status, 401);
  // das Tastenfeld-Setzen lässt die Liste unberührt, und umgekehrt
  await req("teacher", "PUT", "/api/me/prefs", { padLayout: "float" });
  const me = (await (await req("teacher", "GET", "/api/me")).json()) as User;
  assert.deepEqual(me.toursSeen, ["basis", "serie"]);
  assert.equal(me.padLayout, "float");
  assert.equal(all(db, "SELECT * FROM user_prefs WHERE user_id = ?", ids.teacher).length, 1);
});
