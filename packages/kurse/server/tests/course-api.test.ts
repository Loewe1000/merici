// Tests: Kurs-API (/api/course) – Katalog ohne Lösungen, Welt-Token, Abgabe mit Prüfung auf dem Server, Fortschritt,
// Entwürfe, Zugang. npx tsx --test server/tests/course-api.test.ts

import { publishCourseDrafts } from "./course-entwurf-helfer.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, newId, nowIso, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { TASKS as ALL_TASKS } from "../../src/course/tasks.ts";
import { COURSE_TASKS as TASKS, HIDDEN_COURSES } from "../course-access.ts";
import { toCode } from "../../src/course/code.ts";
import { workspaceForProgram } from "../../src/course/blockProgram.ts";
import type { Task } from "../../src/course/engine.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ chapters: [] }, () => undefined);
const g5a = { "20001": { id: 20001, uuid: "uuid-5a", act: "klasse.5a", name: "Klasse 5a" } };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `nutrotto_session=${id}`;
}

function world(overrides: Partial<typeof config> = {}) {
  const db = openDatabase(":memory:");
  // Kurs-Entwürfe der App gelten hier als veröffentlicht (die Sperre prüft apps/merici-informatik/server/tests/entwurf.test.ts)
  publishCourseDrafts(db);
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: true, ...overrides }, secret: "s", catalog });
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { teacher: mk("t", "Frau Lehrer", true), s1: mk("s1", "Kind Eins", false), s2: mk("s2", "Kind Zwei", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  type Who = keyof typeof ids | null;
  const req = (who: Who, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T = any>(response: Response): Promise<T> => (await response.json()) as T; // eslint-disable-line @typescript-eslint/no-explicit-any
  /** Welt holen und die Musterlösung abgeben */
  const solve = async (who: Who, task: Task, extra: Record<string, unknown> = {}) => {
    const worldResponse = await req(who, "POST", "/api/course/world", { taskId: task.id, version: task.version ?? 1 });
    assert.equal(worldResponse.status, 200, `Welt für ${task.id}`);
    const { worldToken } = await json<{ worldToken: string }>(worldResponse);
    return req(who, "POST", "/api/course/submit", { taskId: task.id, version: task.version ?? 1, language: "blocks", program: task.solution, worldToken, ...extra });
  };
  /** Level für die Klasse der Kinder freigeben (Voraussetzung: coursesOpenByDefault false) */
  const releaseTask = (taskId: string) =>
    run(db, "INSERT INTO course_releases (class_id, scope, target_id, created_by, created_at) SELECT class_id, 'task', ?, ?, ? FROM memberships WHERE user_id = ?", taskId, ids.teacher, nowIso(), ids.s1);
  return { db, ids, req, json, solve, releaseTask };
}

const garden = TASKS.filter((task) => !task.universe);
const byId = (id: string) => TASKS.find((task) => task.id === id)!;

test("Katalog: alle Kurs-Level (ohne Codierwerkstatt), Kapitel, Bereiche – und nirgends eine Musterlösung oder richtige Antwort", async () => {
  const { req, json } = world();
  assert.equal((await req(null, "GET", "/api/course")).status, 401);
  const catalogBody = await json<{ tasks: Task[]; chapters: unknown[]; areas: unknown[] }>(await req("s1", "GET", "/api/course"));
  assert.equal(catalogBody.tasks.length, TASKS.length);
  assert.ok(catalogBody.chapters.length > 10 && catalogBody.areas.length === 3);
  for (const task of catalogBody.tasks) {
    assert.deepEqual(task.solution, [], task.id);
    if (task.check) assert.deepEqual([task.check.correct, task.check.explanation, task.check.misconception], ["", "", ""], task.id);
    assert.equal(task.expected && "output" in task.expected, false, task.id);
  }
  const summary = await json<{ tasks: { id: string; solution?: unknown }[] }>(await req("s1", "GET", "/api/course?summary=1"));
  assert.equal(summary.tasks.length, TASKS.length);
  assert.ok(summary.tasks.every((task) => task.solution === undefined));
  // die Codierwerkstatt ist kein Kurs: weder Level noch Kapitel erscheinen, und sie lässt sich auch nicht öffnen
  const hidden = ALL_TASKS.filter((task) => HIDDEN_COURSES.has(task.universe ?? "garten"));
  assert.ok(hidden.length > 0 && TASKS.length === ALL_TASKS.length - hidden.length);
  assert.ok(!summary.tasks.some((task: any) => HIDDEN_COURSES.has(task.course) || HIDDEN_COURSES.has(task.universe)));
  const chapters = (await json<{ chapters: { id: string; universe?: string }[] }>(await req("s1", "GET", "/api/course?summary=1"))).chapters;
  assert.ok(!chapters.some((chapter) => HIDDEN_COURSES.has(chapter.universe ?? "")));
  assert.equal((await req("teacher", "POST", "/api/course/world", { taskId: hidden[0].id, version: hidden[0].version ?? 1 })).status, 404);
  const access = await json<any>(await req("teacher", "GET", "/api/course/progress"));
  assert.ok(!access.access.visibleCourseIds.some((id: string) => HIDDEN_COURSES.has(id)));
});

test("Welt: liefert Level ohne Lösung samt Token; variable Welten kommen mit Seed und sind je Seed reproduzierbar", async () => {
  const { req, json, db, ids, releaseTask } = world({ coursesOpenByDefault: false });
  const task = byId("anderer-start");
  assert.equal(task.variableWorld, true);
  releaseTask(task.id);
  const first = await json<{ task: Task; worldToken: string; seed: number }>(await req("s1", "POST", "/api/course/world", { taskId: task.id, version: task.version }));
  assert.deepEqual(first.task.solution, []);
  assert.equal(first.task.cases, undefined);
  assert.match(first.worldToken, /^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/);
  assert.ok(Number.isInteger(first.seed));
  const row = get<{ seed: number; user_id: string; task_id: string }>(db, "SELECT * FROM course_world_rounds WHERE token = ?", first.worldToken)!;
  assert.deepEqual([row.seed, row.user_id, row.task_id], [first.seed, ids.s1, task.id]);
  // dieselbe Zahl kommt aus dem Server-Seed: das Programm wird gegen die Welt zum Seed geprüft, nie gegen eine mitgeschickte Welt
  assert.ok(!JSON.stringify(first).includes('"solution":[{'));
});

test("Abgabe: Musterlösungen mehrerer Level gelten (Pflichtfolge, Verständnisfrage, variable Welt) und der Fortschritt wächst", async () => {
  const { req, json, solve, db, ids } = world();
  // Pflichtfolge: das zweite Level ist zu, bis das erste gelöst ist
  const [first, second] = garden;
  const locked = await req("s1", "POST", "/api/course/world", { taskId: second.id, version: second.version ?? 1 });
  assert.equal(locked.status, 403);
  assert.equal((await json<{ code: string; reason: string }>(locked)).reason, "sequence");

  // Level 1 mit richtiger Antwort auf die Verständnisfrage
  assert.ok(first.check);
  const ok = await json<any>(await solve("s1", first, { conceptAnswer: first.check.correct, hintLevel: 1, idempotencyKey: "schluessel-eins" }));
  assert.equal(ok.attempt.status, "success");
  assert.equal(ok.evaluation.status, "success");
  assert.equal(ok.concept.correct, true);
  assert.equal(ok.progress.completed, true);
  assert.deepEqual([ok.progress.attempts, ok.progress.hintLevelMax, ok.progress.conceptOk], [1, 1, true]);
  assert.ok(ok.progress.bestSteps > 0);
  assert.ok(ok.access.unlockedTaskIds.includes(second.id), "das nächste Level geht auf");

  // Level 2 mit falscher Antwort: Level zählt trotzdem (die Frage ist ein Hinweis, keine Hürde), conceptOk = false
  assert.ok(second.check);
  const wrongOption = second.check.options.find((option) => option.id !== second.check!.correct)!.id;
  const secondDone = await json<any>(await solve("s1", second, { conceptAnswer: wrongOption }));
  assert.equal(secondDone.attempt.status, "success");
  assert.equal(secondDone.concept.correct, false);
  assert.ok(secondDone.concept.explanation.length > 0, "Erklärung erst nach der Antwort");
  assert.equal(secondDone.progress.conceptOk, false);

  const stored = all<{ task_id: string; completed_at: string | null }>(db, "SELECT task_id, completed_at FROM course_progress WHERE user_id = ? ORDER BY task_id", ids.s1);
  assert.deepEqual(stored.map((row) => row.task_id).sort(), [first.id, second.id].sort());
  assert.ok(stored.every((row) => row.completed_at));

  // variable Welt: ein Level mit Zufallswelt, einzeln für die Klasse freigegeben
  const variable = byId("anderer-start");
  const single = world({ coursesOpenByDefault: false });
  assert.equal((await single.req("s1", "POST", "/api/course/world", { taskId: variable.id, version: variable.version })).status, 403);
  single.releaseTask(variable.id);
  const seeds = new Set<number>();
  for (let i = 0; i < 3; i++) {
    const response = await single.json<any>(await single.solve("s1", variable));
    assert.equal(response.attempt.status, "success", `Versuch ${i}`);
    assert.ok(response.evaluation.total >= 2, "alle versteckten Runden werden geprüft");
    seeds.add(response.attempt.worldSeed);
  }
  assert.ok(seeds.size >= 2, "jede Welt hat ihren eigenen Seed");
  assert.equal(get<{ n: number }>(single.db, "SELECT attempts AS n FROM course_progress WHERE task_id = ?", variable.id)!.n, 3);
  // Fortschrittsliste
  const progress = await json<{ progress: { taskId: string }[]; access: { unlockedTaskIds: string[] } }>(await req("s1", "GET", "/api/course/progress"));
  assert.equal(progress.progress.length, 2);
  assert.ok(progress.access.unlockedTaskIds.length > 3);
  // das andere Kind hat nichts
  assert.equal((await json<{ progress: unknown[] }>(await req("s2", "GET", "/api/course/progress"))).progress.length, 0);
});

test("Abgabe: Text (Python, JavaScript) und Blöcke aus dem Arbeitsbereich werden gleich geprüft", async () => {
  const { json, solve } = world();
  const [first, second, third] = garden;
  const python = await json<any>(await solve("s1", first, { language: "python", source: toCode(first.solution, "python"), program: undefined }));
  assert.equal(python.attempt.status, "success");
  const javascript = await json<any>(await solve("s1", second, { language: "javascript", source: toCode(second.solution, "javascript"), program: undefined }));
  assert.equal(javascript.attempt.status, "success");
  const blocks = await json<any>(await solve("s1", third, { workspace: workspaceForProgram(third.solution), program: undefined }));
  assert.equal(blocks.attempt.status, "success");
});

test("Falsches Programm: fail mit Diagnose, Versuch gezählt, Level nicht erledigt; kaputter Text: error", async () => {
  const { req, json, solve, db, ids } = world();
  const task = garden[0];
  const fail = await json<any>(await solve("s1", task, { program: [] }));
  assert.equal(fail.attempt.status, "fail");
  assert.equal(fail.evaluation.status, "error");
  assert.ok(fail.attempt.diagnostics.length > 0);
  assert.ok(fail.attempt.diagnostics.every((d: { category: string; message: string }) => d.category && d.message));
  assert.equal(fail.progress.completed, false);
  assert.equal(fail.progress.attempts, 1);

  const broken = await json<any>(await solve("s1", task, { language: "python", source: "move(", program: undefined }));
  assert.equal(broken.attempt.status, "error");
  assert.equal(broken.attempt.errorCategory, "syntax");
  assert.equal(broken.progress.attempts, 2);
  assert.equal(broken.progress.completed, false);

  // alles gespeichert: Quelltext, Diagnosen, Auswertung (Spur gekürzt)
  const rows = all<{ status: string; source: string; diagnostics_json: string; evaluation_json: string }>(db, "SELECT * FROM course_attempts WHERE user_id = ? ORDER BY created_at", ids.s1);
  assert.deepEqual(rows.map((row) => row.status), ["fail", "error"]);
  assert.equal(rows[1].source, "move(");
  const evaluation = JSON.parse(rows[0].evaluation_json) as { results: { trace: unknown[] }[] };
  assert.ok(evaluation.results.every((result) => result.trace.length <= 256));
  // zum Schluss richtig: erledigt, Versuche zählen weiter
  const done = await json<any>(await solve("s1", task));
  assert.equal(done.progress.completed, true);
  assert.equal(done.progress.attempts, 3);
  // eine spätere falsche Abgabe nimmt das Erledigte nicht weg
  const later = await json<any>(await solve("s1", task, { program: [] }));
  assert.equal(later.progress.completed, true);
  assert.equal(later.progress.attempts, 4);
  void req;
});

test("Fassung und Welt-Token: veraltete Version, fehlendes, abgelaufenes oder fremdes Token", async () => {
  const { req, json, db, releaseTask } = world({ coursesOpenByDefault: false });
  const task = byId("anderer-start");
  const other = byId("nur-wenn-vorhanden");
  releaseTask(task.id);
  releaseTask(other.id);
  const version = task.version ?? 1;
  // Version
  const stale = await req("s1", "POST", "/api/course/world", { taskId: task.id, version: version + 1 });
  assert.equal(stale.status, 409);
  assert.equal((await json<{ code: string; version: number }>(stale)).version, version);
  assert.equal((await req("s1", "POST", "/api/course/world", { taskId: task.id })).status, 409);
  assert.equal((await req("s1", "POST", "/api/course/world", { taskId: "gibt-es-nicht", version: 1 })).status, 404);
  const { worldToken } = await json<{ worldToken: string }>(await req("s1", "POST", "/api/course/world", { taskId: task.id, version }));
  const base = { taskId: task.id, language: "blocks", program: task.solution };
  assert.equal((await req("s1", "POST", "/api/course/submit", { ...base, version: version + 1, worldToken })).status, 409);
  // fehlendes Token
  const missing = await req("s1", "POST", "/api/course/submit", { ...base, version });
  assert.equal(missing.status, 409, JSON.stringify(await missing.clone().json()));
  assert.equal((await json<{ code: string }>(missing)).code, "world_required");
  // erfundenes Token
  assert.equal((await req("s1", "POST", "/api/course/submit", { ...base, version, worldToken: "x".repeat(43) + "." + "y".repeat(43) })).status, 403);
  assert.equal((await req("s1", "POST", "/api/course/submit", { ...base, version, worldToken: "kurz" })).status, 403);
  // fremdes Token
  assert.equal((await req("s2", "POST", "/api/course/submit", { ...base, version, worldToken })).status, 403);
  // Token zu einem anderen Level
  assert.equal((await req("s1", "POST", "/api/course/submit", { taskId: other.id, version: other.version ?? 1, language: "blocks", program: other.solution, worldToken })).status, 409);
  // abgelaufenes Token
  run(db, "UPDATE course_world_rounds SET expires_at = '2000-01-01T00:00:00.000Z' WHERE token = ?", worldToken);
  const expired = await req("s1", "POST", "/api/course/submit", { ...base, version, worldToken });
  assert.equal(expired.status, 409);
  assert.equal((await json<{ code: string }>(expired)).code, "world_expired");
  assert.equal(all(db, "SELECT * FROM course_attempts").length, 0, "abgewiesene Abgaben hinterlassen nichts");
  // Vorschau ohne Speichern
  const fresh = await json<{ worldToken: string }>(await req("s1", "POST", "/api/course/world", { taskId: task.id, version }));
  const preview = await json<any>(await req("s1", "POST", "/api/course/preview", { ...base, version, worldToken: fresh.worldToken }));
  assert.equal(preview.evaluation.status, "success");
  assert.equal(all(db, "SELECT * FROM course_attempts").length, 0);
  assert.equal(all(db, "SELECT * FROM course_progress").length, 0);
});

test("Doppelt gesendete Abgabe (Schlüssel) wird nur einmal gespeichert; ungültige Eingaben werden abgewiesen", async () => {
  const { req, json, solve, db } = world();
  const task = garden[0];
  const first = await json<any>(await solve("s1", task, { idempotencyKey: "abgabe-12345678" }));
  const again = await json<any>(await solve("s1", task, { idempotencyKey: "abgabe-12345678" }));
  assert.equal(again.repeated, true);
  assert.equal(again.attempt.id, first.attempt.id);
  assert.equal(all(db, "SELECT * FROM course_attempts").length, 1);
  assert.equal(again.progress.attempts, 1);
  assert.equal((await solve("s1", task, { idempotencyKey: "kurz" })).status, 400);
  // anderes Level mit demselben Schlüssel
  const other = garden[1];
  assert.equal((await solve("s1", other, { idempotencyKey: "abgabe-12345678" })).status, 409);
  // Tipp-Stufe und Verständnisantwort
  assert.equal((await solve("s1", task, { hintLevel: 9 })).status, 400);
  assert.equal((await solve("s1", task, { hintLevel: -1 })).status, 400);
  assert.equal((await solve("s1", task, { conceptAnswer: "gibt-es-nicht" })).status, 400);
  assert.equal((await solve("s1", task, { language: "cobol" })).status, 400);
  assert.equal((await solve("s1", task, { language: "python", source: "x".repeat(64_001), program: undefined })).status, 400);
  assert.equal((await solve("s1", task, { language: "python", program: undefined })).status, 400, "Text ohne Quelltext");
  assert.equal((await solve("s1", task, { program: undefined })).status, 400, "Blöcke ohne Programm");
  assert.equal((await req("s1", "POST", "/api/course/submit", "kein-objekt")).status, 400);
  assert.equal((await req(null, "POST", "/api/course/submit", {})).status, 401);
});

test("Entwürfe: speichern, laden, nur die eigenen; Fassung und Größe werden geprüft", async () => {
  const { req, json, db, ids, solve } = world();
  const task = garden[0];
  const version = task.version ?? 1;
  assert.equal((await json<{ draft: unknown }>(await req("s1", "GET", `/api/course/draft/${task.id}`))).draft, null);
  const saved = await req("s1", "PUT", `/api/course/draft/${task.id}`, { version, language: "python", source: "move()", editorCache: { python: "move()" }, worldSeed: 42 });
  assert.equal(saved.status, 200);
  const draft = (await json<{ draft: any }>(await req("s1", "GET", `/api/course/draft/${task.id}`))).draft;
  assert.deepEqual([draft.language, draft.source, draft.worldSeed, draft.version], ["python", "move()", 42, version]);
  assert.deepEqual(draft.editorCache, { python: "move()" });
  // ein anderes Kind und die Lehrkraft sehen diesen Entwurf nicht
  assert.equal((await json<{ draft: unknown }>(await req("s2", "GET", `/api/course/draft/${task.id}`))).draft, null);
  assert.equal((await json<{ draft: unknown }>(await req("teacher", "GET", `/api/course/draft/${task.id}`))).draft, null);
  assert.equal((await req(null, "GET", `/api/course/draft/${task.id}`)).status, 401);
  assert.equal(all(db, "SELECT * FROM course_drafts WHERE user_id = ?", ids.s2).length, 0);
  // Blöcke: Arbeitsbereich wird mitgespeichert; kaputte Blöcke sind kein Entwurf
  const workspace = workspaceForProgram(task.solution);
  assert.equal((await req("s1", "PUT", `/api/course/draft/${task.id}`, { version, language: "blocks", workspace })).status, 200);
  assert.deepEqual((await json<{ draft: any }>(await req("s1", "GET", `/api/course/draft/${task.id}`))).draft.workspace, JSON.parse(JSON.stringify(workspace)));
  assert.equal((await req("s1", "PUT", `/api/course/draft/${task.id}`, { version, language: "blocks", program: [{ type: "nonsense" }] })).status, 400);
  // Version, Größe
  assert.equal((await req("s1", "PUT", `/api/course/draft/${task.id}`, { version: version + 1, language: "python", source: "x" })).status, 409);
  assert.equal((await req("s1", "PUT", `/api/course/draft/${task.id}`, { version, language: "python", source: "x".repeat(65_000) })).status, 400);
  assert.equal((await req("s1", "PUT", "/api/course/draft/gibt-es-nicht", { version, language: "python", source: "x" })).status, 404);
  // eine gesperrte Stelle nimmt keinen Entwurf an
  assert.equal((await req("s1", "PUT", `/api/course/draft/${garden[5].id}`, { version: garden[5].version ?? 1, language: "python", source: "x" })).status, 403);
  // Abgabe ersetzt den Entwurf durch das Abgegebene (Editor-Zwischenspeicher bleibt)
  await solve("s1", task, { language: "javascript", source: toCode(task.solution, "javascript"), program: undefined });
  const after = (await json<{ draft: any }>(await req("s1", "GET", `/api/course/draft/${task.id}`))).draft;
  assert.equal(after.language, "javascript");
});

test("Zugang: Lehrkraft und Demo sehen alles offen; ohne Voreinstellung braucht ein Kind die Freigabe der Klasse", async () => {
  const closed = world({ coursesOpenByDefault: false });
  const { req, json, db, ids, solve } = closed;
  const first = garden[0];
  const third = garden[2];
  // Lehrkraft: alles offen (auch ohne Pflichtfolge)
  const teacher = await json<any>(await req("teacher", "GET", "/api/course/progress"));
  assert.deepEqual([teacher.access.mode, teacher.access.openBy, teacher.access.unlockedTaskIds.length], ["all", "teacher", TASKS.length]);
  assert.equal((await req("teacher", "POST", "/api/course/world", { taskId: third.id, version: third.version ?? 1 })).status, 200);
  // Kind ohne Freigabe: nichts
  const none = await json<any>(await req("s1", "GET", "/api/course/progress"));
  assert.equal(none.access.mode, "released");
  assert.equal(none.access.unlockedTaskIds.length, 0);
  assert.equal(none.access.locked[first.id], "not_released");
  const denied = await req("s1", "POST", "/api/course/world", { taskId: first.id, version: first.version ?? 1 });
  assert.equal(denied.status, 403);
  assert.equal((await json<{ reason: string }>(denied)).reason, "not_released");
  // Kapitel-Freigabe für die Klasse
  const classId = get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", ids.s1)!.class_id;
  const release = (scope: string, target: string, student: string | null = null) =>
    run(db, "INSERT INTO course_releases (class_id, scope, target_id, student_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)", classId, scope, target, student, ids.teacher, nowIso());
  release("chapter", "kapitel-1");
  const chapter1 = garden.filter((task) => task.chapterId === "kapitel-1");
  const released = await json<any>(await req("s1", "GET", "/api/course/progress"));
  assert.deepEqual(released.access.visibleChapterIds, ["kapitel-1"]);
  assert.deepEqual(released.access.visibleCourseIds, ["garten"]);
  assert.equal(released.access.releasedTaskIds.length, chapter1.length);
  assert.deepEqual(released.access.unlockedTaskIds, [first.id], "darin gilt die Pflichtfolge");
  assert.equal((await solve("s1", first)).status, 200);
  // Pflichtfolge reicht nicht über die Freigabe hinaus
  const lastOfChapter = chapter1.filter((task) => task.role === "core").at(-1)!;
  assert.ok(!released.access.releasedTaskIds.includes(garden.find((task) => task.chapterId === "kapitel-2")!.id));
  void lastOfChapter;
  // Freigabe nur für das andere Kind gilt nur dort
  release("task", garden.find((task) => task.chapterId === "kapitel-2")!.id, ids.s2);
  const s1 = await json<any>(await req("s1", "GET", "/api/course/progress"));
  const s2 = await json<any>(await req("s2", "GET", "/api/course/progress"));
  assert.deepEqual(s1.access.visibleChapterIds, ["kapitel-1"]);
  assert.deepEqual(s2.access.visibleChapterIds.sort(), ["kapitel-1", "kapitel-2"]);
  // ein ganzer Kurs
  release("course", "lager");
  const lager = await json<any>(await req("s1", "GET", "/api/course/progress"));
  assert.ok(lager.access.visibleCourseIds.includes("lager"));
  assert.ok(lager.access.unlockedTaskIds.some((id: string) => byId(id).universe === "lager"));
});

test("Zugang: der Demo-Modus öffnet alles; app_settings überschreibt die Voreinstellung", async () => {
  const demo = world({ demoMode: true, coursesOpenByDefault: false });
  const open = await demo.json<any>(await demo.req("s1", "GET", "/api/course/progress"));
  assert.deepEqual([open.access.mode, open.access.openBy], ["all", "demo"]);
  const { req, json, db, ids } = world({ coursesOpenByDefault: true });
  assert.equal((await json<any>(await req("s1", "GET", "/api/course/progress"))).access.openBy, "default");
  run(db, "INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ('courses_open_by_default', '0', ?, ?)", ids.teacher, nowIso());
  const closed = await json<any>(await req("s1", "GET", "/api/course/progress"));
  assert.equal(closed.access.openBy, undefined);
  assert.equal(closed.access.releasedTaskIds.length, 0);
});

test("Fremde und gelöschte Konten: Kinder sehen nur ihre Daten; ein gelöschtes Kind nimmt Versuche und Stand mit", async () => {
  const { json, req, solve, db, ids } = world();
  await solve("s1", garden[0]);
  await solve("s2", garden[0]);
  assert.equal(all(db, "SELECT * FROM course_attempts").length, 2);
  assert.equal((await json<any>(await req("s2", "GET", "/api/course/progress"))).progress.length, 1);
  run(db, "DELETE FROM users WHERE id = ?", ids.s1);
  for (const table of ["course_attempts", "course_progress", "course_drafts", "course_world_rounds"]) {
    assert.equal(all(db, `SELECT * FROM ${table} WHERE user_id = ?`, ids.s1).length, 0, table);
  }
  assert.equal(all(db, "SELECT * FROM course_attempts WHERE user_id = ?", ids.s2).length, 1);
  void newId;
});

test("Alle Welten: die Musterlösung des ersten Levels jeder Welt besteht die Prüfung auf dem Server (Lehrkraft, alles offen)", async () => {
  const { json, solve } = world();
  const universes = [...new Set(TASKS.map((task) => task.universe).filter(Boolean))] as string[];
  assert.ok(universes.length >= 7 && !universes.includes("kodier"));
  let solved = 0;
  for (const universe of universes) {
    const task = TASKS.find((item) => item.universe === universe && (!item.languages || item.languages.includes("blocks")));
    if (!task) continue; // Archiv (SQL) und Automat haben keine Blöcke
    if (universe === "burg") continue; // eigenes Spiel ohne Abgabe (course-burg-api.test.ts)
    const response = await json<any>(await solve("teacher", task));
    assert.equal(response.attempt.status, "success", `${universe}: ${task.id}`);
    solved++;
  }
  assert.ok(solved >= 6, `gelöst: ${solved}`);
});
