// Tests: „Gerade aktiv“ (server/live.ts) – laufende Runden („übt gerade“), eben abgeschlossene („online“), Fenster von
// 5 Minuten, alte/abgeschlossene offene Runden nicht laufend, Rechte – npx tsx --test server/tests/live.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { classScope } from "@schule/kern/server/dashboard.ts";
import { blockOfRound, liveActivity, LIVE_MINUTES, practicingNow } from "@schule/kern/server/live.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { LiveActivity } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({ blockId, level, key: `${blockId}-${level}`, steps: [] } as unknown as Task);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

const ago = (minutes: number, from = Date.now()) => new Date(from - minutes * 60_000).toISOString();

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6b = { "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g5a, ...g6b }),
    other: mk("o", "Andere", true, g6b),
    anna: mk("anna", "Anna", false, g5a),
    ben: mk("ben", "Ben", false, g5a),
    cem: mk("cem", "Cem", false, g5a),
    dora: mk("dora", "Dora", false, g5a),
    carla: mk("carla", "Carla", false, g6b),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, p: string) => app.request(p, { headers: { Cookie: cookie[who] } });
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, k5a, k6b);
  return { db, req, ids, k5a, k6b };
}

function paused(db: Db, userId: string, source: string, updatedAt: string, done: number, count: number, finishedAt: string | null = null, level: Level = 2) {
  const state = { v: 1, kind: "block", session: { count, current: { task: { key: "k", level }, index: done }, lastLevel: level } };
  run(
    db,
    `INSERT INTO paused_rounds (user_id, source, assignment_id, href, title, task_index, phase, task_key, step, tries, done, count, state_json, draft_json, created_at, updated_at, finished_at)
     VALUES (?, ?, NULL, '#/ueben/a', 'Übung a', ?, 0, 'k', 0, 0, ?, ?, ?, NULL, ?, ?, ?)`,
    userId, source, done, done, count, JSON.stringify(state), ago(10), updatedAt, finishedAt,
  );
}
const result = (db: Db, userId: string, at: string, blockId = "b") =>
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at) VALUES (?, 'block', ?, 1, 4, 5, 80, ?)", userId, blockId, at);

function setup() {
  const w = world();
  paused(w.db, w.ids.anna, "block:a", ago(1), 2, 8); // übt gerade: Aufgabe 3 von 8, Stufe 2
  paused(w.db, w.ids.ben, "block:a", ago(20), 1, 6); // vor 20 min liegen gelassen: nicht laufend …
  result(w.db, w.ids.ben, ago(2)); // … aber eben eine andere Runde abgeschlossen: online
  paused(w.db, w.ids.cem, "block:a", ago(1), 6, 6, ago(1)); // gerade abgeschlossen (Marke): nicht laufend …
  result(w.db, w.ids.cem, ago(1), "a"); // … sondern online
  result(w.db, w.ids.dora, ago(30)); // lange her: weder noch
  paused(w.db, w.ids.carla, "block:b", ago(3), 0, 5, null, 1); // andere Klasse
  return w;
}

test("Live: übt gerade (offene Runde ≤ 5 min), online (eben abgeschlossen), alte/abgeschlossene Runden nicht laufend", async () => {
  const w = setup();
  const res = await w.req("t", `/api/classes/${w.k5a}/live`);
  assert.equal(res.status, 200);
  const live = (await res.json()) as LiveActivity;
  assert.equal(live.minutes, LIVE_MINUTES);
  const byName = Object.fromEntries(live.students.map((s) => [s.studentName, s]));
  assert.deepEqual(live.students.map((s) => `${s.studentName}:${s.state}`), ["Anna:uebt", "Cem:online", "Ben:online"], "zuerst übt gerade, dann online (neueste zuerst); ohne Dora und ohne Carla (6b)");
  assert.equal(byName.Anna.task, 3);
  assert.equal(byName.Anna.count, 8);
  assert.equal(byName.Anna.level, 2);
  assert.equal(byName.Anna.title, "Übung a");
  assert.equal(byName.Anna.classId, w.k5a);
  assert.equal(byName.Ben.title, "Übung b", "online: Titel der zuletzt abgeschlossenen Runde");
  assert.equal(byName.Ben.task, undefined);
});

test("Live: Übersicht über alle eigenen Klassen; Fenster läuft ab", async () => {
  const w = setup();
  const live = (await (await w.req("t", "/api/live")).json()) as LiveActivity;
  const carla = live.students.find((s) => s.studentName === "Carla");
  assert.equal(carla?.state, "uebt");
  assert.equal(carla?.className, "Klasse 6b");
  assert.equal(carla?.level, 1);
  // sechs Minuten später: niemand mehr „gerade“
  const later = liveActivity(w.db, classScope(w.k5a), catalog, new Date(Date.now() + 6 * 60_000));
  assert.deepEqual(later.students, []);
});

test("Live: nur für Lehrkräfte mit Einsicht in die Klasse", async () => {
  const w = setup();
  assert.equal((await w.req("anna", "/api/live")).status, 403, "Kinder nicht");
  assert.equal((await w.req("anna", `/api/classes/${w.k5a}/live`)).status, 403);
  const foreign = await w.req("other", `/api/classes/${w.k5a}/live`);
  assert.ok(foreign.status === 403 || foreign.status === 404, "fremde Klasse nicht");
  // andere Lehrkraft (ohne eigene Klassen mit Zugriff): Übersicht leer
  const overview = (await (await w.req("other", "/api/live")).json()) as LiveActivity;
  assert.deepEqual(overview.students, []);
});

test("Letzte Runden einer Klasse (Klassen-Übersicht): nur Kinder dieser Klasse, neueste zuerst; Rechte", async () => {
  const w = world();
  const ins = (kid: string, at: string) => run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'a', 1, 3, 3, 100, ?, '[]', '[]')", kid, at);
  ins(w.ids.anna, "2026-10-01T10:00:00.000Z");
  ins(w.ids.ben, "2026-10-02T10:00:00.000Z");
  ins(w.ids.carla, "2026-10-03T10:00:00.000Z");
  const list = (await (await w.req("t", `/api/classes/${w.k5a}/recent`)).json()) as { studentName: string; classId: string }[];
  assert.deepEqual(list.map((row) => row.studentName), ["Ben", "Anna"], "Carla gehört zu 6b");
  assert.ok(list.every((row) => row.classId === w.k5a));
  assert.equal((await w.req("anna", `/api/classes/${w.k5a}/recent`)).status, 403, "Kinder nicht");
  const foreign = await w.req("other", `/api/classes/${w.k5a}/recent`);
  assert.ok(foreign.status === 403 || foreign.status === 404, "fremde Klasse nicht");
});

test("practicingNow: nur laufende Runden der Klasse, eben fertig und alte Runden zählen nicht", () => {
  const { db, ids, k5a } = world();
  paused(db, ids.anna, "block:a", ago(1), 1, 5);
  paused(db, ids.ben, "block:a", ago(LIVE_MINUTES + 1), 1, 5);
  paused(db, ids.carla, "block:a", ago(1), 1, 5);
  result(db, ids.cem, ago(1));
  assert.deepEqual([...practicingNow(db, k5a, catalog)], [ids.anna]);
});

test("practicingNow mit keep: nur wer gerade an einer passenden Übung sitzt", () => {
  const { db, ids, k5a } = world();
  paused(db, ids.anna, "block:a", ago(1), 1, 5);
  paused(db, ids.ben, "block:b", ago(1), 1, 5);
  assert.deepEqual([...practicingNow(db, k5a, catalog, new Date(), { keep: (key) => key === "a" })], [ids.anna]);
  assert.equal(practicingNow(db, k5a, catalog, new Date(), { keep: null }).size, 2);
});

test("blockOfRound: aktuelle Aufgabe vor der Quelle, ohne beides null", () => {
  assert.equal(blockOfRound("plan:x:0-1", JSON.stringify({ player: { current: { task: { blockId: "a" } } } })), "a");
  assert.equal(blockOfRound("block:b", "kaputt"), "b");
  assert.equal(blockOfRound("plan:x:0-1", "{}"), null);
});
