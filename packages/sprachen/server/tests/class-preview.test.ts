// Tests: Kindersicht einer Klasse (Stufe 3, Merici Sprachen) – Zugriff, Inhalt, Teil-Hausaufgaben, keine Daten echter Kinder,
// Fortschritt des neutralen Beispielkindes; keine Schreibzugriffe. Vorlage: apps/merici-mathe/server/tests/class-preview.test.ts
// npx tsx --test server/tests/class-preview.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { insertWorksheet } from "../worksheets.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { ClassPreviewHome } from "@schule/kern/src/shared/class-preview.ts";
import type { MyProgress } from "../../src/shared/lernstand.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  id: "b5",
  chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c", "d"].map(block) }] }],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const makeTask: TaskFactory = (blockId, level, seed) => ({
  blockId, level, key: `${blockId}-${level}`,
  kind: "sprache", seed: seed ?? 1, data: { auftrag: "Was gehört dazu?" },
} as unknown as Task);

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
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g5a), stranger: mk("x", "Fremd", true, {}), s1: mk("s1", "Anna Beispiel", false, g5a), s2: mk("s2", "Ben Zweit", false, g5a) };
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ?, grade = 5 WHERE id = ?", ids.t, k5a);
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = async <T>(who: keyof typeof ids, p: string, method = "GET", body?: unknown) => (await call(who, p, method, body)).json() as Promise<T>;
  return { db, ids, k5a, call, json };
}

const NOW = "2026-11-10T09:00:00.000Z";
function assignment(db: Db, classId: string, teacherId: string, id: string, blockId: string, audience: "class" | "students" = "class") {
  run(db, `INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at, audience)
           VALUES (?, ?, 'block', ?, 1, 6, NULL, ?, ?, ?)`, id, classId, blockId, teacherId, NOW, audience);
}

function snapshot(db: Db) {
  const tables = ["users", "memberships", "classes", "assignments", "assignment_groups", "homework_recipients", "results",
    "class_releases", "worksheet_releases", "sheet_classes", "practice_sheets", "worksheets", "challenges", "duels"];
  return Object.fromEntries(tables.map((table) => [table, all(db, `SELECT * FROM ${table} ORDER BY rowid`)]));
}

test("Zugriff: Owner 200, Kind 403, fremde Lehrkraft 404 (Klassen ohne level-Spalten)", async () => {
  const w = world();
  assert.equal((await w.call("t", `/api/classes/${w.k5a}/preview/home`)).status, 200);
  assert.equal((await w.call("t", `/api/classes/${w.k5a}/preview/progress`)).status, 200);
  assert.equal((await w.call("s1", `/api/classes/${w.k5a}/preview/home`)).status, 403);
  assert.equal((await w.call("stranger", `/api/classes/${w.k5a}/preview/home`)).status, 404);
});

test("Inhalt: offen, Teil-Hausaufgabe markiert, Pläne, Kapitel, Serien, keine Kinddaten, keine Schreibzugriffe", async () => {
  const w = world();
  assignment(w.db, w.k5a, w.ids.t, "hw-class", "a");
  assignment(w.db, w.k5a, w.ids.t, "hw-partial", "b", "students");
  run(w.db, "INSERT INTO homework_recipients (assignment_id, user_id, created_at) VALUES ('hw-partial', ?, ?)", w.ids.s1, NOW);
  const plan = await w.json<{ id: string }>("t", "/api/sheets", "POST", { title: "Plan", slug: "plan-kindersicht", sections: [{ title: "Abschnitt", items: [{ text: "Übung a", blockIds: ["a"] }] }] });
  await w.call("t", `/api/sheets/${plan.id}/classes`, "PUT", { classIds: [w.k5a] });
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'c', ?, ?)", w.k5a, w.ids.t, NOW);
  const seriesId = insertWorksheet(w.db, w.ids.t, { title: "Serie", mode: "fixed", items: [{ blockId: "a", level: 1, task: { blockId: "a", level: 1, key: "k1", steps: [{ content: [] }] } }], slug: null, published: false } as never);
  run(w.db, "INSERT INTO worksheet_releases (worksheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", seriesId, w.k5a, w.ids.t, NOW);
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, assignment_id) VALUES (?, 'block', 'a', 2, 6, 6, 100, ?, 'hw-class')", w.ids.s1, NOW);

  const before = snapshot(w.db);
  const home = await w.json<ClassPreviewHome>("t", `/api/classes/${w.k5a}/preview/home`);
  assert.deepEqual(snapshot(w.db), before, "die Vorschau verändert keine Zeile");

  const byId = new Map(home.assignments.map((item) => [item.id, item]));
  assert.equal(byId.get("hw-partial")!.partial, true);
  for (const item of home.assignments) {
    assert.equal(item.done, false);
    assert.equal(item.rounds, 0);
    assert.equal(item.bestScore, null);
  }
  assert.ok(home.sheets.some((item) => item.sheet.id === plan.id), "freigegebener Plan");
  assert.ok(home.sheets.some((item) => item.sheet.id.startsWith("frei:" + w.k5a + ":b5:")), "Kapitel „Zum Üben“ (Buch-ID)");
  assert.deepEqual(home.series.map((item) => item.worksheet.title), ["Serie"]);
  assert.deepEqual(home.cards.exams, []);
  assert.deepEqual(home.notShown, []);
  assert.equal(home.freiUeben, null, "Merici Sprachen ohne Freigabe-Regel");

  const raw = JSON.stringify(home);
  for (const id of [w.ids.s1, w.ids.s2]) assert.ok(!raw.includes(id), "keine Kind-IDs");
  for (const name of ["Anna Beispiel", "Ben Zweit"]) assert.ok(!raw.includes(name), "keine Kindnamen");

  const beforeProgress = snapshot(w.db);
  const progress = await w.json<MyProgress>("t", `/api/classes/${w.k5a}/preview/progress?zeitraum=jahr`);
  assert.deepEqual(snapshot(w.db), beforeProgress, "der Fortschritt verändert keine Zeile");
  assert.equal(progress.name, "Beispielkind");
  assert.deepEqual(progress.done, { days: 0, tasks: 0, sure: 0, homework: 0 });
  assert.deepEqual(progress.newSure, []);
  assert.deepEqual(progress.better, []);
  assert.ok(progress.practice.length > 0, "offene Hausaufgabe als nächster Schritt");
  const rawProgress = JSON.stringify(progress);
  for (const id of [w.ids.s1, w.ids.s2]) assert.ok(!rawProgress.includes(id), "keine Kind-IDs im Fortschritt");
});

test("Serie öffnen: nur Serien der Klasse (Freigabe oder Hausaufgabe), Zugriff wie die Startseite, nichts geschrieben", async () => {
  const w = world();
  const item = { blockId: "a", level: 1, task: { blockId: "a", level: 1, key: "k1", steps: [{ content: [] }] } };
  const released = insertWorksheet(w.db, w.ids.t, { title: "Freigegeben", mode: "fixed", items: [item], slug: null, published: false } as never);
  const homework = insertWorksheet(w.db, w.ids.t, { title: "Als Hausaufgabe", mode: "fixed", items: [item], slug: null, published: false } as never);
  const foreign = insertWorksheet(w.db, w.ids.t, { title: "Nicht für die Klasse", mode: "fixed", items: [item], slug: null, published: false } as never);
  run(w.db, "INSERT INTO worksheet_releases (worksheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", released, w.k5a, w.ids.t, NOW);
  run(w.db, `INSERT INTO assignments (id, class_id, kind, worksheet_id, level, count, due_date, created_by, created_at, audience)
             VALUES ('hw-serie', ?, 'worksheet', ?, 1, 1, NULL, ?, ?, 'students')`, w.k5a, homework, w.ids.t, NOW);
  const path = (id: string) => `/api/classes/${w.k5a}/preview/series/${id}`;
  const before = snapshot(w.db);
  const got = await w.json<{ title: string; items: unknown[] }>("t", path(released));
  assert.equal(got.title, "Freigegeben");
  assert.equal(got.items.length, 1);
  assert.equal((await w.json<{ title: string }>("t", path(homework))).title, "Als Hausaufgabe", "auch Teil-Hausaufgaben");
  assert.equal((await w.call("t", path(foreign))).status, 404, "Serie, die die Klasse nicht hat");
  assert.equal((await w.call("t", path("gibt-es-nicht"))).status, 404);
  assert.equal((await w.call("s1", path(released))).status, 403, "Kinder haben keine Vorschau");
  assert.equal((await w.call("stranger", path(released))).status, 404, "fremde Lehrkraft");
  assert.deepEqual(snapshot(w.db), before, "der Abruf schreibt nichts");
});
