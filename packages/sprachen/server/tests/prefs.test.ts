// Tests: persönliche Einstellungen (Schrift) – GET/PUT /api/me/prefs – npx tsx --test server/tests/prefs.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { User } from "../../src/shared/api-types.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ chapters: [] }, () => undefined);
const g5a = { "20001": { id: 20001, uuid: "uuid-5a", act: "klasse.5a", name: "Klasse 5a" } };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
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

test("Prefs: Standard ist standard; Wahl wird je Person gespeichert (Kind und Lehrkraft)", async () => {
  const { req, db, ids } = world();
  for (const who of ["s1", "teacher"] as const) {
    assert.equal(((await (await req(who, "GET", "/api/me/prefs")).json()) as { textFont: string }).textFont, "standard");
    assert.equal(((await (await req(who, "GET", "/api/me")).json()) as User).textFont, undefined);
  }
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "dyslexic" })).status, 200);
  assert.equal((await req("teacher", "PUT", "/api/me/prefs", { textFont: "lexend" })).status, 200);
  assert.equal(((await (await req("s1", "GET", "/api/me/prefs")).json()) as { textFont: string }).textFont, "dyslexic");
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as User).textFont, "dyslexic");
  assert.equal(((await (await req("teacher", "GET", "/api/me")).json()) as User).textFont, "lexend");
  // andere Kinder unberührt, nur eine Zeile je Person
  assert.equal(((await (await req("s2", "GET", "/api/me/prefs")).json()) as { textFont: string }).textFont, "standard");
  await req("s1", "PUT", "/api/me/prefs", { textFont: "standard" });
  assert.equal(all(db, "SELECT * FROM user_prefs WHERE user_id = ?", ids.s1).length, 1);
});

test("Prefs: ungültiger Wert und fehlende Anmeldung werden abgewiesen; Zeile verschwindet mit der Person", async () => {
  const { req, db, ids } = world();
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "comic" })).status, 400);
  assert.equal((await req("s1", "PUT", "/api/me/prefs", {})).status, 400);
  assert.equal((await req(null, "PUT", "/api/me/prefs", { textFont: "lexend" })).status, 401);
  assert.equal((await req(null, "GET", "/api/me/prefs")).status, 401);
  await req("s1", "PUT", "/api/me/prefs", { textFont: "lexend" });
  run(db, "DELETE FROM users WHERE id = ?", ids.s1);
  assert.equal(all(db, "SELECT * FROM user_prefs").length, 0);
});

test("Prefs: Textschrift – Standard, drei Schriften wählbar, ungültig → 400", async () => {
  const { req } = world();
  type P = { textFont: string };
  assert.equal(((await (await req("s1", "GET", "/api/me/prefs")).json()) as P).textFont, "standard");
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "dyslexic" })).status, 200);
  assert.equal(((await (await req("teacher", "GET", "/api/me/prefs")).json()) as P).textFont, "standard");
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "comic" })).status, 400);
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as { textFont?: string }).textFont, "dyslexic");
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { textFont: "lexend" })).status, 200);
  assert.equal(((await (await req("s1", "GET", "/api/me")).json()) as { textFont?: string }).textFont, "lexend");
  // alte Felder (Tastenfeld, Formelschrift, Rechenverfahren) gibt es nicht mehr
  assert.equal((await req("s1", "PUT", "/api/me/prefs", { padLayout: "float" })).status, 400);
});
