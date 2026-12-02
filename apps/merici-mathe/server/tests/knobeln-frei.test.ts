// Tests: „Knobeln und Spielen“ je Klasse freischalten – Einstellung (Recht, nur Kapitel mit solchem Abschnitt), Sperre für
// Kinder (check, Runde), Zugewiesenes bleibt erreichbar, user.knobelFrei in /api/me, Frei-üben-Modus bleibt beim Ändern erhalten
// npx tsx --test server/tests/knobeln-frei.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { FreiUebenInfo } from "@schule/kern/server/class-free-practice.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { User } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y" } });
// Buch 6: Kapitel 1 (a6 + Knobeln k6), Kapitel 2 (c6, ohne Knobeln)
const catalog = buildCatalog([{
  grade: 6,
  chapters: [
    { number: "1", title: "Kapitel 1", sections: [{ number: "1.1", title: "Abschnitt", blocks: [block("a6")] }, { number: "", title: "Knobeln und Spielen", knobeln: true, blocks: [block("k6")] }] },
    { number: "2", title: "Kapitel 2", sections: [{ number: "2.1", title: "Abschnitt", blocks: [block("c6")] }] },
  ],
}], () => ({ levels: [1, 2] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }],
} as unknown as Task);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask, builtinSheets: [] });
  const g6 = { "1": { id: 1, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g6), s: mk("s", "Kind 6a", false, g6) };
  const cookie = { t: sessionFor(db, ids.t), s: sessionFor(db, ids.s) };
  const req = (who: "t" | "s", method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: "t" | "s", method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k6 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", "Klasse 6a")!.id;
  run(db, "UPDATE classes SET owner_id = ?, grade = 6 WHERE id = ?", ids.t, k6);
  const check = async (blockId: string) => (await json<{ erlaubt: boolean }>("s", "GET", `/api/free-practice/check/${blockId}`)).erlaubt;
  return { db, req, json, ids, k6, check };
}

test("Knobeln ist ohne Freigabe für Kinder gesperrt, normale Übungen nicht", async () => {
  const w = world();
  assert.equal(await w.check("a6"), true);
  assert.equal(await w.check("k6"), false);
  const me = await w.json<User>("s", "GET", "/api/me");
  assert.deepEqual(me.knobelFrei, []);
});

test("Lehrkraft schaltet ein Kapitel frei; nur Kapitel mit Knobel-Abschnitt werden gespeichert", async () => {
  const w = world();
  const info = await w.json<FreiUebenInfo>("t", "PUT", `/api/classes/${w.k6}/knobeln`, { kapitel: ["6-1", "6-2", "9-9"] });
  assert.deepEqual(info.einstellung?.knobeln, ["6-1"]);
  assert.deepEqual(info.knobelKapitel.map((k) => k.key), ["6-1"]);
  assert.equal(await w.check("k6"), true);
  const me = await w.json<User>("s", "GET", "/api/me");
  assert.deepEqual(me.knobelFrei, ["6-1"]);
  // Lehrkraft sieht immer alles, hat keine Liste
  const teacher = await w.json<User>("t", "GET", "/api/me");
  assert.equal(teacher.knobelFrei, undefined);
});

test("Kinder dürfen nicht freischalten", async () => {
  const w = world();
  const res = await w.req("s", "PUT", `/api/classes/${w.k6}/knobeln`, { kapitel: ["6-1"] });
  assert.equal(res.status, 403);
});

test("Frei-üben-Modus ändern behält die Knobel-Freigabe, Zurücksetzen auch", async () => {
  const w = world();
  await w.req("t", "PUT", `/api/classes/${w.k6}/knobeln`, { kapitel: ["6-1"] });
  let info = await w.json<FreiUebenInfo>("t", "PUT", `/api/classes/${w.k6}/free-practice`, { einstellung: { modus: "bis-eigener" } });
  assert.equal(info.einstellung?.modus, "bis-eigener");
  assert.deepEqual(info.einstellung?.knobeln, ["6-1"]);
  info = await w.json<FreiUebenInfo>("t", "PUT", `/api/classes/${w.k6}/free-practice`, { einstellung: null });
  assert.deepEqual(info.einstellung?.knobeln, ["6-1"]);
  assert.equal(await w.check("k6"), true);
  assert.equal(await w.check("c6"), true);
  // leere Liste: Spalte wieder leer
  await w.req("t", "PUT", `/api/classes/${w.k6}/knobeln`, { kapitel: [] });
  assert.equal(get<{ free_practice: string | null }>(w.db, "SELECT free_practice FROM classes WHERE id = ?", w.k6)!.free_practice, null);
  assert.equal(await w.check("k6"), false);
});
