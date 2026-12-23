// Tests: Klassenseite „Lernstand“ – Braucht Aufmerksamkeit und Am meisten geübt nur für eine Klasse
// (GET /api/classes/:id/highlights), Zeitraum und Rechte – npx tsx --test server/tests/highlights.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { Assignment, ClassHighlights, TeacherDashboard } from "../../src/shared/api-types.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { id: "b5", chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const makeTask: TaskFactory = (blockId, level, seed) => ({ blockId, level, key: `${blockId}-${level}`, kind: "sprache", seed: seed ?? 1, data: { auftrag: "Was gehört dazu?" } } as unknown as Task);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6b = { "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g5a, ...g6b }),
    other: mk("o", "Andere", true, g5a),
    s: mk("s", "Anna", false, g5a),
    s2: mk("s2", "Ben", false, g5a),
    s6: mk("s6", "Carla", false, g6b),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, k5a, k6b);
  return { db, req, json, ids, k5a, k6b };
}

type World = ReturnType<typeof world>;
const result = (w: World, userId: string, total: number, score: number, at: Date, assignmentId: string | null = null) =>
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, assignment_id) VALUES (?, 'block', 'a', 1, ?, ?, ?, ?, ?)",
    userId, Math.round((total * score) / 100), total, score, at.toISOString(), assignmentId);

async function setup() {
  const w = world();
  const tomorrow = localDate(new Date(), 0); // Fälligkeitstag heute: erst dann „noch nicht begonnen“
  const a5 = await w.json<Assignment>("t", "POST", "/api/assignments", { classId: w.k5a, blockId: "a", level: 1, count: 5, dueDate: tomorrow });
  const a6 = await w.json<Assignment>("t", "POST", "/api/assignments", { classId: w.k6b, blockId: "b", level: 1, count: 5, dueDate: tomorrow });
  assert.ok(a5.id && a6.id);
  const now = new Date();
  const longAgo = new Date(now.getTime() - 400 * 24 * 60 * 60 * 1000);
  result(w, w.ids.s, 5, 40, now, a5.id); // Anna: schwach bei der Hausaufgabe
  result(w, w.ids.s6, 20, 90, now); // Carla (6b): viel geübt
  result(w, w.ids.s2, 50, 90, longAgo); // Ben: viel, aber lange her
  return { w, a5, a6 };
}

test("Highlights einer Klasse: nur Kinder dieser Klasse, Zeitraum wie auf der Übersicht", async () => {
  const { w, a5 } = await setup();
  const k5a = await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k5a}/highlights`);
  assert.deepEqual(k5a.mostActive.map((item) => item.name), ["Anna"], "diese Woche: nur Anna, ohne Carla aus 6b");
  assert.equal(k5a.mostActive[0].tasks, 5);
  // Aufmerksamkeit: Anna schwach, Ben noch nicht begonnen (heute fällig) – Carla nicht
  assert.deepEqual(k5a.attention.map((item) => `${item.name}:${item.reason}`).sort(), ["Anna:low-score", "Ben:not-started"]);
  assert.ok(k5a.attention.every((item) => item.classId === w.k5a && item.assignmentId === a5.id && item.blockId === "a" && item.worksheetId === null));

  const all = await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k5a}/highlights?aktiv=all`);
  assert.deepEqual(all.mostActive.map((item) => item.name), ["Ben", "Anna"], "insgesamt: Ben vorn");
  const unknown = await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k5a}/highlights?aktiv=quatsch`);
  assert.deepEqual(unknown.mostActive.map((item) => item.name), ["Anna"], "unbekannter Zeitraum → diese Woche");

  const k6b = await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k6b}/highlights`);
  assert.deepEqual(k6b.mostActive.map((item) => item.name), ["Carla"]);
  assert.deepEqual(k6b.attention.map((item) => item.name), ["Carla"], "Carla hat die 6b-Hausaufgabe nicht begonnen");

  // die Übersicht zeigt weiterhin beide Klassen
  const dash = await w.json<TeacherDashboard>("t", "GET", "/api/dashboard");
  assert.deepEqual(dash.mostActive.map((item) => item.name), ["Carla", "Anna"]);
  assert.equal(new Set(dash.attention.map((item) => item.classId)).size, 2);
});

test("Highlights einer Klasse: Rechte wie beim Lernstand", async () => {
  const { w } = await setup();
  const path = `/api/classes/${w.k5a}/highlights`;
  assert.equal((await w.req("other", "GET", path)).status, 403, "Mitglied ohne Zugriff");
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k6b}/highlights`)).status, 404, "fremde Klasse");
  assert.equal((await w.req("s", "GET", path)).status, 403, "Kind");
  assert.equal((await w.req("t", "GET", "/api/classes/gibtsnicht/highlights")).status, 404);
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, 'x')", w.k5a, w.ids.other, w.ids.t);
  const shared = await w.req("other", "GET", path);
  assert.equal(shared.status, 200, "Einsicht freigegeben");
  assert.deepEqual(((await shared.json()) as ClassHighlights).mostActive.map((item) => item.name), ["Anna"]);
});

test("Aufmerksamkeit bewertet die Übung seit dem Stellen der Hausaufgabe – auch im Trainingsplan oder frei geübt", async () => {
  const { w, a5 } = await setup();
  const now = new Date();
  const attention = async () => (await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k5a}/highlights`)).attention;
  const byName = async (name: string) => (await attention()).find((item) => item.name === name);
  // Ausgangslage: Anna 40 % in der Hausaufgabe; Bens Runde vor dem Stellen zählt nicht → noch nicht geübt
  const start = await byName("Anna");
  assert.deepEqual([start?.reason, start?.bestScore, start?.bestWhere], ["low-score", 40, "homework"]);
  assert.equal((await byName("Ben"))?.reason, "not-started");

  // Anna im Trainingsplan besser (45 Punkte) → das zählt, mit Ort
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, sheet_id) VALUES (?, 'block', 'a', 1, 4, 6, 45, ?, 'plan-1')", w.ids.s, new Date(now.getTime() + 1000).toISOString());
  const anna = await byName("Anna");
  assert.equal(anna?.bestScore, 45);
  assert.equal(anna?.bestWhere, "plan");
  // gemischte Runde (mit Titel) und andere Übung zählen nicht
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, title) VALUES (?, 'block', 'a', 1, 6, 6, 100, ?, 'Gemischt')", w.ids.s, new Date(now.getTime() + 2000).toISOString());
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at) VALUES (?, 'block', 'b', 1, 6, 6, 100, ?)", w.ids.s, new Date(now.getTime() + 2000).toISOString());
  assert.equal((await byName("Anna"))?.bestScore, 45);

  // Ben übt frei nach dem Stellen gut → braucht keine Aufmerksamkeit mehr
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at) VALUES (?, 'block', 'a', 1, 6, 6, 90, ?)", w.ids.s2, new Date(now.getTime() + 1000).toISOString());
  assert.equal(await byName("Ben"), undefined);
  // die Übersicht rechnet genauso
  const dash = await w.json<TeacherDashboard>("t", "GET", "/api/dashboard");
  assert.deepEqual(dash.attention.filter((item) => item.assignmentId === a5.id).map((item) => `${item.name}:${item.bestScore}:${item.bestWhere}`), ["Anna:45:plan"]);
});

test("Aufmerksamkeit: „noch nicht begonnen“ erst am Fälligkeitstag – frisch verteilte Hausaufgabe noch nicht", async () => {
  const { w, a5 } = await setup();
  const attention = async () => (await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k5a}/highlights`)).attention;
  assert.equal((await attention()).find((item) => item.name === "Ben")?.reason, "not-started", "heute fällig");
  // in zwei Tagen fällig: noch kein Grund zur Sorge
  run(w.db, "UPDATE assignments SET due_date = ? WHERE id = ?", localDate(new Date(), 2), a5.id);
  assert.equal((await attention()).find((item) => item.name === "Ben"), undefined, "erst am Fälligkeitstag");
  // gestern fällig, nichts geübt: weiterhin Aufmerksamkeit
  run(w.db, "UPDATE assignments SET due_date = ? WHERE id = ?", localDate(new Date(), -1), a5.id);
  assert.equal((await attention()).find((item) => item.name === "Ben")?.reason, "not-started");
});

test("Aufmerksamkeit: Gruppe zählt alle Kinder, kappt erst nach dem Gruppieren, Zähler ist die echte Zahl", async () => {
  const { w, a5 } = await setup();
  // 10 weitere Kinder in der 5a, alle ohne Runde (Ben gehört schon dazu)
  for (let i = 0; i < 10; i++) provisionUser(w.db, { sub: `x${i}`, name: `Kind${String(i).padStart(2, "0")}`, groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } }, options);
  const h = await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k5a}/highlights`);
  const group = h.attention.filter((i) => i.reason === "not-started" && i.assignmentId === a5.id);
  assert.equal(group.length, 5, "höchstens 5 Namen je Gruppe");
  assert.ok(group.every((i) => i.groupTotal === 11), "Ben + 10 neue Kinder");
  assert.equal(h.attentionTotal, 12, "11 nicht begonnen + Anna mit schwachem Ergebnis");
  assert.equal(h.attention.filter((i) => i.reason === "low-score").length, 1, "Anna bleibt sichtbar");
});
