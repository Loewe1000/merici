// Tests: Kurse – Lehrkraft-Seite: Freigaben (Klasse/Kinder/Kapitel/Level, Zurücknehmen mit Heraus-Schneiden), Hausaufgabe aus
// Leveln mit Ständen, Lernstand „Kurse“ (gelöst/begonnen/hängt), Einzelansicht, Zugriffsrechte, Lob „Kapitel geschafft“,
// Übersicht/Dashboard und MCP. npx tsx --test server/tests/course-teacher.test.ts

import { publishCourseDrafts } from "./course-entwurf-helfer.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, all, nowIso, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { courseAccess, courseDraftFlags, draftTaskIds, COURSE_TASKS } from "../course-access.ts";
import { setPublishedState } from "@schule/kern/server/entwurf.ts";
import { isPrerequisite } from "../../src/course/access.ts";
import { homeworkState, isStuck, levelState } from "../../src/shared/course-stand.ts";
import type { ClassCourseOverview, ClassCourseReleases, CourseHomework, CourseHomeworkResult, CourseMatrix, CourseStudentTaskDetail, ReleaseResult, StudentCourseHomework } from "../../src/shared/course-teacher.ts";
import type { PraiseInfo } from "@app/src/shared/praise.ts";
import type { ClassHighlights, DashboardWeek, LiveActivity, TeacherDashboard, McpTokenCreated } from "@app/src/shared/api-types.ts";
import type { SchoolOverview } from "@schule/kern/src/shared/admin-school.ts";
import { activities } from "@schule/kern/server/activity-registry.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ id: "b", chapters: [] } as never, () => undefined);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `nutrotto_session=${id}`;
}

const chapterTasks = (chapterId: string) => COURSE_TASKS.filter((task) => task.chapterId === chapterId);
const pflicht = (chapterId: string) => chapterTasks(chapterId).filter(isPrerequisite);
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
const dayOf = (daysFromToday: number) => new Date(Date.now() + daysFromToday * 86_400_000).toLocaleDateString("sv-SE");

function world(overrides: Partial<typeof config> = {}) {
  const db = openDatabase(":memory:");
  // Kurs-Entwürfe der App gelten hier als veröffentlicht (die Sperre prüft apps/merici-informatik/server/tests/entwurf.test.ts)
  publishCourseDrafts(db);
  const cfg = { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] as readonly string[], ...overrides };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6b = { "2": { id: 2, uuid: "grp-6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: account, "iserv:uuid": `uuid-${account}`, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    admin: mk("sub-admin", "Chef Admin", "chef.admin", true, g5a),
    t: mk("sub-t", "Herr Lehrer", "herr.lehrer", true, g5a),
    member: mk("sub-m", "Frau Mitglied", "frau.mitglied", true, g5a),
    other: mk("sub-o", "Frau Andere", "frau.andere", true, g6b),
    s1: mk("sub-s1", "Lina Kranich", "lina.kranich", false, g5a),
    s2: mk("sub-s2", "Mats Beispielmann", "mats.beispielmann", false, g5a),
    s3: mk("sub-s3", "Ida Rosenfeld", "ida.rosenfeld", false, g5a),
    s6: mk("sub-s6", "Kind Sechs", "kind.sechs", false, g6b),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.other, k6b);
  const user = (who: keyof typeof ids) => get<never>(db, "SELECT * FROM users WHERE id = ?", ids[who])!;
  const access = (who: keyof typeof ids) => courseAccess(db, cfg, user(who));
  /** Fortschritt direkt schreiben (Fassung des Levels) */
  const progress = (who: keyof typeof ids, taskId: string, fields: { done?: string | null; attempts?: number; hint?: number; concept?: boolean | null }) => {
    const task = COURSE_TASKS.find((item) => item.id === taskId)!;
    run(db, `INSERT OR REPLACE INTO course_progress (user_id, task_id, version, completed_at, attempts, best_steps, hint_level_max, concept_ok) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ids[who], taskId, task.version ?? 1, fields.done ?? null, fields.attempts ?? (fields.done ? 1 : 0), fields.done ? 3 : null, fields.hint ?? 0, fields.concept === undefined || fields.concept === null ? null : fields.concept ? 1 : 0);
  };
  const draft = (who: keyof typeof ids, taskId: string, at = nowIso()) => {
    const task = COURSE_TASKS.find((item) => item.id === taskId)!;
    run(db, `INSERT OR REPLACE INTO course_drafts (user_id, task_id, version, language, source, program_json, workspace_json, editor_cache_json, world_seed, updated_at) VALUES (?, ?, ?, 'python', 'vorwaerts()', NULL, NULL, NULL, 77, ?)`, ids[who], taskId, task.version ?? 1, at);
  };
  const attempt = (who: keyof typeof ids, taskId: string, n: number, status: "fail" | "success" = "fail", at = nowIso(), conceptAnswer: string | null = null) => {
    const task = COURSE_TASKS.find((item) => item.id === taskId)!;
    run(db, `INSERT INTO course_attempts (id, user_id, task_id, version, language, source, program_json, workspace_json, world_seed, status, error_category, diagnostics_json, evaluation_json, hint_level, concept_answer, created_at, idempotency_key)
             VALUES (?, ?, ?, ?, 'python', ?, NULL, NULL, 77, ?, 'goal', ?, ?, 0, ?, ?, NULL)`,
      `a-${ids[who]}-${taskId}-${n}`, ids[who], taskId, task.version ?? 1, "vorwaerts()", status, JSON.stringify([{ code: "goal", message: "Ziel nicht erreicht", category: "goal" }]), JSON.stringify({ passed: 0, total: 1, message: "Nicht geschafft" }), conceptAnswer, at);
  };
  const tokenFor = async (who: "t" | "other") => {
    await req("admin", "PUT", `/api/admin/mcp-roles/${ids[who]}`, { hasRole: true });
    const res = await req(who, "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] });
    assert.equal(res.status, 201);
    return (await res.json()) as McpTokenCreated;
  };
  const connect = async (token: string) => {
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), { requestInit: { headers: { Authorization: `Bearer ${token}` } }, fetch: async (url, init) => app.request(String(url), init as RequestInit) }));
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { type: string; text: string }[] };
      const text = result.content.map((c) => c.text).join("\n");
      return { error: result.isError === true, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
    };
    return { client, call };
  };
  return { db, app, req, json, ids, k5a, k6b, access, progress, draft, attempt, tokenFor, connect };
}

// ---------------------------------------------------------------------------
// Regeln

test("Regeln: gelöst · hängt (viele Abgaben oder hohe Tippstufe) · begonnen · nichts; Stand veralteter Fassungen zählt der Server nicht", () => {
  const base = { completed: false, attempts: 0, hintLevelMax: 0, hasDraft: false };
  assert.equal(levelState(base), "none");
  assert.equal(levelState({ ...base, hasDraft: true }), "begonnen");
  assert.equal(levelState({ ...base, attempts: 4 }), "begonnen");
  assert.equal(levelState({ ...base, attempts: 5 }), "haengt", "5 Abgaben");
  assert.equal(levelState({ ...base, attempts: 2, hintLevelMax: 3 }), "haengt", "2 Abgaben und letzter Tipp");
  assert.equal(levelState({ ...base, attempts: 1, hintLevelMax: 3 }), "begonnen", "ein Versuch mit Tipp genügt nicht");
  assert.equal(levelState({ ...base, attempts: 3, hintLevelMax: 2 }), "begonnen");
  assert.equal(levelState({ ...base, attempts: 2, hintLevelMax: 2, tipCount: 2 }), "haengt", "bei nur 2 Tipps ist Tipp 2 der letzte");
  assert.equal(isStuck({ ...base, attempts: 3, hintLevelMax: 3, tipCount: 0 }), false, "ohne Tipps nur über die Abgaben");
  assert.equal(levelState({ ...base, attempts: 9, hintLevelMax: 3, completed: true }), "geloest", "gelöst gewinnt");
});

test("Hausaufgaben-Stand: pünktlich · verspätet · versäumt · angefangen · offen", () => {
  const input = { total: 3, solved: 0, started: false, doneDay: null, dueDate: "2026-11-10", today: "2026-11-05" };
  assert.equal(homeworkState(input), "open");
  assert.equal(homeworkState({ ...input, started: true }), "started");
  assert.equal(homeworkState({ ...input, solved: 1 }), "started");
  assert.equal(homeworkState({ ...input, solved: 3, doneDay: "2026-11-10" }), "ontime", "am Termin selbst pünktlich");
  assert.equal(homeworkState({ ...input, solved: 3, doneDay: "2026-11-11", today: "2026-11-12" }), "late");
  assert.equal(homeworkState({ ...input, solved: 2, today: "2026-11-11" }), "missed");
  assert.equal(homeworkState({ ...input, dueDate: null, solved: 3 }), "ontime", "ohne Termin gilt erledigt als pünktlich");
  assert.equal(homeworkState({ ...input, dueDate: null }), "open");
});

// ---------------------------------------------------------------------------
// Freigaben

test("Standard: ohne Freigabe sehen Kinder nichts; Kapitel, Level und einzelne Kinder freigeben, Pflichtfolge bleibt", async () => {
  const w = world();
  assert.equal(config.coursesOpenByDefault, false, "Voreinstellung: zu");
  assert.deepEqual(w.access("s1").releasedTaskIds, []);
  const before = await w.json<ClassCourseReleases>("t", "GET", `/api/classes/${w.k5a}/course/releases`);
  assert.deepEqual(before, { openByDefault: false, demo: false, abgewaehlt: [], releases: [], students: before.students });
  assert.equal(before.students.length, 3);

  // Kapitel 1 für die Klasse
  const res = await w.req("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["kapitel-1"] });
  assert.equal(res.status, 201);
  const body = (await res.json()) as ReleaseResult;
  assert.equal(body.changed, 1);
  assert.deepEqual(body.releases.map((r) => [r.scope, r.targetId, r.studentId]), [["chapter", "kapitel-1", null]]);
  const one = chapterTasks("kapitel-1").map((task) => task.id);
  assert.deepEqual([...w.access("s1").releasedTaskIds].sort(), [...one].sort());
  assert.deepEqual(w.access("s2").releasedTaskIds.length, one.length, "alle Kinder der Klasse");
  assert.equal(w.access("s6").releasedTaskIds.length, 0, "Kind einer anderen Klasse nicht");
  // Pflichtfolge: nur das erste Pflicht-Level ist offen
  assert.ok(w.access("s1").unlockedTaskIds.length < one.length);
  assert.ok(w.access("s1").unlockedTaskIds.includes(pflicht("kapitel-1")[0].id));

  // doppelt freigeben ändert nichts
  assert.equal((await w.json<ReleaseResult>("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["kapitel-1"] })).changed, 0);
  // einzelnes Level eines anderen Kapitels, aber nur für ein Kind
  const single = chapterTasks("kapitel-2")[0].id;
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "task", targetIds: [single], studentIds: [w.ids.s2] });
  assert.ok(w.access("s2").releasedTaskIds.includes(single));
  assert.ok(!w.access("s1").releasedTaskIds.includes(single));
  // Kind aus fremder Klasse als Empfänger: 404; unbekannte Ziele: 400
  assert.equal((await w.req("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "task", targetIds: [single], studentIds: [w.ids.s6] })).status, 404);
  assert.equal((await w.req("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["gibt-es-nicht"] })).status, 400);
  assert.equal((await w.req("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "world", targetIds: ["x"] })).status, 400);
  assert.equal((await w.req("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "task", targetIds: [] })).status, 400);
  // ein Level, das die Klasse schon hat, ist für das Kind überflüssig
  assert.equal((await w.json<ReleaseResult>("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "task", targetIds: [one[0]], studentIds: [w.ids.s1] })).changed, 0);
});

test("Zurücknehmen schneidet aus breiteren Freigaben heraus: Kurs → Kapitel → Level", async () => {
  const w = world();
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "course", targetIds: ["garten"] });
  const all11 = COURSE_TASKS.filter((task) => /^kapitel-/.test(task.chapterId ?? "")).length;
  assert.equal(w.access("s1").releasedTaskIds.length, all11);
  // ein Kapitel zurück: die übrigen bleiben
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases/revoke`, { scope: "chapter", targetIds: ["kapitel-3"] });
  const ch3 = chapterTasks("kapitel-3").map((task) => task.id);
  const released = new Set(w.access("s1").releasedTaskIds);
  assert.equal(released.size, all11 - ch3.length);
  assert.ok(ch3.every((id) => !released.has(id)));
  const rows = await w.json<ClassCourseReleases>("t", "GET", `/api/classes/${w.k5a}/course/releases`);
  assert.ok(!rows.releases.some((r) => r.scope === "course"), "die Kurs-Zeile ist durch Kapitel-Zeilen ersetzt");
  assert.equal(rows.releases.filter((r) => r.scope === "chapter").length, 10);
  // ein Level eines Kapitels zurück: Kapitel wird zu Level-Zeilen
  const level = chapterTasks("kapitel-1")[2].id;
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases/revoke`, { scope: "task", targetIds: [level] });
  const after = new Set(w.access("s1").releasedTaskIds);
  assert.ok(!after.has(level));
  assert.equal(after.size, all11 - ch3.length - 1);
  assert.equal(chapterTasks("kapitel-1").filter((task) => after.has(task.id)).length, chapterTasks("kapitel-1").length - 1);
  // wieder freigeben: Level-Zeilen werden von der Kapitel-Zeile abgelöst
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["kapitel-1"] });
  const merged = await w.json<ClassCourseReleases>("t", "GET", `/api/classes/${w.k5a}/course/releases`);
  assert.ok(!merged.releases.some((r) => r.scope === "task" && chapterTasks("kapitel-1").some((task) => task.id === r.targetId)));
  assert.equal(new Set(w.access("s1").releasedTaskIds).size, all11 - ch3.length);
  // alles zurück
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases/revoke`, { scope: "course", targetIds: ["garten"] });
  assert.equal(w.access("s1").releasedTaskIds.length, 0);
  assert.deepEqual((await w.json<ClassCourseReleases>("t", "GET", `/api/classes/${w.k5a}/course/releases`)).releases, []);
});

test("Zurücknehmen für einzelne Kinder entfernt nur deren eigene Freigaben; für die Klasse auch die der Kinder", async () => {
  const w = world();
  const [a, b] = chapterTasks("kapitel-2").map((task) => task.id);
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "task", targetIds: [a, b], studentIds: [w.ids.s1, w.ids.s2] });
  assert.equal(w.access("s1").releasedTaskIds.length, 2);
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases/revoke`, { scope: "task", targetIds: [a], studentIds: [w.ids.s1] });
  assert.deepEqual(w.access("s1").releasedTaskIds, [b]);
  assert.equal(w.access("s2").releasedTaskIds.length, 2);
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases/revoke`, { scope: "task", targetIds: [b] });
  assert.equal(w.access("s1").releasedTaskIds.length, 0);
  assert.deepEqual(w.access("s2").releasedTaskIds, [a]);
});

test("Welt „Funk“ steckt im Kurs Rakete: Freigabe über Kapitel, Kurs-Freigabe Rakete gilt auch dafür", async () => {
  const w = world();
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["welt-rakete-funk"] });
  const ids = new Set(w.access("s1").releasedTaskIds);
  assert.equal(ids.size, chapterTasks("welt-rakete-funk").length);
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "course", targetIds: ["rakete"] });
  const rakete = COURSE_TASKS.filter((task) => task.universe === "rakete");
  assert.equal(w.access("s1").releasedTaskIds.length, rakete.length);
  const rows = await w.json<ClassCourseReleases>("t", "GET", `/api/classes/${w.k5a}/course/releases`);
  assert.deepEqual(rows.releases.map((r) => [r.scope, r.targetId]), [["course", "rakete"]], "die Kapitel-Zeile ist überflüssig geworden");
});

test("Zugriff auf Freigaben: Kind 403, fremde Lehrkraft 404, Mitglied ohne Betreuung 403 beim Ändern und Ansehen, Admin darf", async () => {
  const w = world();
  const url = `/api/classes/${w.k5a}/course/releases`;
  assert.equal((await w.req("s1", "GET", url)).status, 403);
  assert.equal((await w.req("s1", "POST", url, { scope: "chapter", targetIds: ["kapitel-1"] })).status, 403);
  assert.equal((await w.req("other", "GET", url)).status, 404, "Lehrkraft ohne Bezug zur Klasse");
  assert.equal((await w.req("other", "POST", url, { scope: "chapter", targetIds: ["kapitel-1"] })).status, 404);
  assert.equal((await w.req("member", "GET", url)).status, 403, "Mitglied, aber andere Lehrkraft betreut");
  assert.equal((await w.req("member", "POST", url, { scope: "chapter", targetIds: ["kapitel-1"] })).status, 403);
  assert.equal((await w.req("member", "POST", `${url}/revoke`, { scope: "chapter", targetIds: ["kapitel-1"] })).status, 403);
  assert.equal((await w.req("admin", "GET", url)).status, 200);
  assert.deepEqual(w.access("s1").releasedTaskIds, []);
});

test("Demo-Modus und Einstellung „offen für alle“: Freigaben ändern dann nichts, die Lehrkraft sieht den Hinweis", async () => {
  const open = world({ coursesOpenByDefault: true });
  assert.equal(open.access("s1").releasedTaskIds.length, COURSE_TASKS.length);
  assert.equal((await open.json<ClassCourseReleases>("t", "GET", `/api/classes/${open.k5a}/course/releases`)).openByDefault, true);
  const demo = world({ demoMode: true });
  assert.equal((await demo.json<ClassCourseReleases>("t", "GET", `/api/classes/${demo.k5a}/course/releases`)).demo, true);
});

// ---------------------------------------------------------------------------
// Hausaufgabe aus Leveln

test("Hausaufgabe: Level + Termin, gibt die Level frei, Stand je Kind (offen · angefangen · pünktlich · verspätet · versäumt)", async () => {
  const w = world();
  const tasks = pflicht("kapitel-1").slice(0, 2).map((task) => task.id);
  const due = dayOf(3);
  const res = await w.req("t", "POST", "/api/course/homework", { classId: w.k5a, taskIds: tasks, dueDate: due, note: " Zuerst allein probieren " });
  assert.equal(res.status, 201);
  const created = (await res.json()) as CourseHomeworkResult;
  assert.equal(created.released, 2, "zwei Level-Zeilen für die Klasse");
  assert.equal(created.homework.title, `${COURSE_TASKS.find((t) => t.id === tasks[0])!.chapterId ? "Laufen und Sammeln" : ""}: 2 Level`);
  assert.equal(created.homework.note, "Zuerst allein probieren");
  assert.equal(created.homework.studentCount, 3);
  assert.deepEqual(created.homework.counts, { ontime: 0, late: 0, missed: 0, started: 0, open: 3 });
  for (const who of ["s1", "s2", "s3"] as const) assert.ok(tasks.every((id) => w.access(who).releasedTaskIds.includes(id)), "Level frei für alle Empfänger");
  assert.equal(w.access("s6").releasedTaskIds.length, 0);

  // Stände: s1 beide gelöst heute (pünktlich), s2 ein Level gelöst, s3 nur Entwurf
  w.progress("s1", tasks[0], { done: iso(0) });
  w.progress("s1", tasks[1], { done: iso(0) });
  w.progress("s2", tasks[0], { done: iso(1) });
  w.draft("s3", tasks[0]);
  let list = await w.json<CourseHomework[]>("t", "GET", `/api/classes/${w.k5a}/course/homework`);
  assert.equal(list.length, 1);
  const kidState = (hw: CourseHomework, id: string) => hw.kids.find((kid) => kid.id === id)!;
  assert.equal(kidState(list[0], w.ids.s1).state, "ontime");
  assert.equal(kidState(list[0], w.ids.s2).state, "started");
  assert.equal(kidState(list[0], w.ids.s2).solved, 1);
  assert.equal(kidState(list[0], w.ids.s3).state, "started");
  assert.equal(kidState(list[0], w.ids.s3).solved, 0);
  assert.deepEqual(list[0].counts, { ontime: 1, late: 0, missed: 0, started: 2, open: 0 });
  // Zähler am Symbol der Merici-App (Aktivität „kurse“, offeneHausaufgaben): offen, solange nicht alle Level gelöst sind, nur mit Termin ab heute
  const offen = (who: "s1" | "s2" | "s3", heute = dayOf(0)) => activities().find((a) => a.id === "kurse")!.offeneHausaufgaben!(w.db, w.ids[who], heute);
  assert.deepEqual([offen("s1"), offen("s2"), offen("s3")], [0, 1, 1]);
  assert.equal(offen("s2", dayOf(4)), 0, "Termin vorbei: zählt nicht mehr");
  // Titel für die Erinnerung am Tag davor (mail/jobs.ts): nur genau dieser Termin, nur noch offene, nur Empfänger
  const titel = (who: "s1" | "s2" | "s6", tag: string) => activities().find((a) => a.id === "kurse")!.offeneHausaufgabenTitel!(w.db, w.ids[who], tag);
  const termin = list[0].dueDate!;
  assert.deepEqual([titel("s1", termin), titel("s2", termin), titel("s6", termin)], [[], [list[0].title], []]);
  assert.deepEqual(titel("s2", dayOf(-1)), []);

  // Termin vorbei: s2/s3 versäumt; s1 hat vorher gelöst → pünktlich; s2 löst nachträglich → verspätet
  await w.json("t", "PUT", `/api/course/homework/${created.homework.id}`, { dueDate: dayOf(-2) });
  w.progress("s2", tasks[1], { done: iso(0) });
  list = await w.json<CourseHomework[]>("t", "GET", `/api/classes/${w.k5a}/course/homework`);
  assert.equal(kidState(list[0], w.ids.s1).state, "late", "s1 hat heute gelöst, der Termin war vor 2 Tagen");
  assert.equal(kidState(list[0], w.ids.s2).state, "late");
  assert.equal(kidState(list[0], w.ids.s3).state, "missed");
  // vor dem Termin gelöst → pünktlich
  w.progress("s3", tasks[0], { done: iso(5) });
  w.progress("s3", tasks[1], { done: iso(4) });
  list = await w.json<CourseHomework[]>("t", "GET", `/api/classes/${w.k5a}/course/homework`);
  assert.equal(kidState(list[0], w.ids.s3).state, "ontime");
  assert.deepEqual(list[0].counts, { ontime: 1, late: 2, missed: 0, started: 0, open: 0 });
  // ältere Fassung eines Levels zählt nicht als gelöst
  run(w.db, "UPDATE course_progress SET version = version + 1 WHERE user_id = ? AND task_id = ?", w.ids.s3, tasks[0]);
  list = await w.json<CourseHomework[]>("t", "GET", `/api/classes/${w.k5a}/course/homework`);
  assert.equal(kidState(list[0], w.ids.s3).state, "missed");
});

test("Erinnerung an Kurs-Hausaufgaben: verschwundene Level und Entwürfe (auch zurückgezogen) zählen nicht", async (t) => {
  const w = world();
  const flags = courseDraftFlags();
  const setDrafts = (published: boolean) => {
    for (const id of flags?.courses ?? []) setPublishedState(w.db, "course", id, published, null);
    for (const id of flags?.chapters ?? []) setPublishedState(w.db, "courseChapter", id, published, null);
  };
  setDrafts(false);
  const drafts = draftTaskIds(w.db);
  setDrafts(true);
  const normal = pflicht("kapitel-1").find((task) => !drafts.has(task.id))!.id;
  const due = dayOf(1);
  const { homework } = await w.json<CourseHomeworkResult>("t", "POST", "/api/course/homework", { classId: w.k5a, taskIds: [normal], dueDate: due });
  const kurse = activities().find((a) => a.id === "kurse")!;
  const offen = () => [kurse.offeneHausaufgaben!(w.db, w.ids.s1, dayOf(0)), kurse.offeneHausaufgabenTitel!(w.db, w.ids.s1, due).length];
  const setTasks = (ids: string[]) => run(w.db, "UPDATE course_homework SET task_ids_json = ? WHERE id = ?", JSON.stringify(ids), homework.id);

  setTasks([normal, "gibt-es-nicht"]);
  assert.deepEqual(offen(), [1, 1]);
  setTasks(["gibt-es-nicht"]);
  assert.deepEqual(offen(), [0, 0], "kein Level mehr da");
  setTasks([normal, "gibt-es-nicht"]);
  w.progress("s1", normal, { done: iso(0) });
  assert.deepEqual(offen(), [0, 0], "alle vorhandenen Level gelöst");

  const entwurf = [...drafts][0];
  if (!entwurf) return t.diagnostic("App ohne Kurs-Entwürfe");
  setTasks([normal, entwurf]);
  assert.deepEqual(offen(), [1, 1], "veröffentlicht: das zweite Level ist offen");
  setDrafts(false);
  assert.deepEqual(offen(), [0, 0], "zurückgezogen: das Level zählt nicht");
});

test("Hausaufgabe an einzelne Kinder: nur diese sehen sie und bekommen die Level frei; Kinder ändern, löschen", async () => {
  const w = world();
  const tasks = pflicht("kapitel-1").slice(0, 3).map((task) => task.id);
  const created = await w.json<CourseHomeworkResult>("t", "POST", "/api/course/homework", { classId: w.k5a, taskIds: tasks, title: "Wiederholung", studentIds: [w.ids.s1] });
  assert.equal(created.homework.audience, "students");
  assert.deepEqual(created.homework.recipients, [w.ids.s1]);
  assert.equal(created.homework.studentCount, 1);
  assert.equal(created.homework.title, "Wiederholung");
  assert.equal(created.homework.dueDate, null);
  assert.equal(w.access("s1").releasedTaskIds.length, 3);
  assert.equal(w.access("s2").releasedTaskIds.length, 0);
  const mine = await w.json<StudentCourseHomework[]>("s1", "GET", "/api/me/course-homework");
  assert.equal(mine.length, 1);
  assert.equal(mine[0].total, 3);
  assert.equal(mine[0].state, "open");
  assert.equal(mine[0].nextTaskId, tasks[0]);
  assert.deepEqual(await w.json("s2", "GET", "/api/me/course-homework"), []);
  assert.deepEqual(await w.json("s6", "GET", "/api/me/course-homework"), []);
  // Kinder ändern: s2 kommt dazu, s1 raus
  const changed = await w.json<CourseHomework>("t", "PUT", `/api/course/homework/${created.homework.id}`, { studentIds: [w.ids.s2] });
  assert.deepEqual(changed.recipients, [w.ids.s2]);
  assert.equal(w.access("s2").releasedTaskIds.length, 3, "neue Empfänger bekommen die Level frei");
  assert.deepEqual(await w.json("s1", "GET", "/api/me/course-homework"), []);
  assert.equal((await w.json<StudentCourseHomework[]>("s2", "GET", "/api/me/course-homework")).length, 1);
  // ganze Klasse
  const all3 = await w.json<CourseHomework>("t", "PUT", `/api/course/homework/${created.homework.id}`, { studentIds: [] });
  assert.equal(all3.audience, "class");
  assert.equal(all3.studentCount, 3);
  // Kind des Level-Listeneintrags: erledigt-Zeile, nach 30 Tagen weg
  for (const id of tasks) w.progress("s1", id, { done: iso(1) });
  const done = await w.json<StudentCourseHomework[]>("s1", "GET", "/api/me/course-homework");
  assert.equal(done[0].state, "ontime");
  assert.equal(done[0].nextTaskId, null);
  for (const id of tasks) w.progress("s1", id, { done: iso(40) });
  assert.deepEqual(await w.json("s1", "GET", "/api/me/course-homework"), []);
  // löschen
  assert.equal((await w.req("t", "DELETE", `/api/course/homework/${created.homework.id}`)).status, 200);
  assert.deepEqual(await w.json("t", "GET", `/api/classes/${w.k5a}/course/homework`), []);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_homework_recipients")!.n, 0);
});

test("Hausaufgabe: Eingaben prüfen und Rechte (Kind 403, fremde Lehrkraft 404, Mitglied 403)", async () => {
  const w = world();
  const task = pflicht("kapitel-1")[0].id;
  const post = (who: keyof typeof w.ids, body: unknown) => w.req(who, "POST", "/api/course/homework", body);
  assert.equal((await post("t", { taskIds: [task] })).status, 400, "classId fehlt");
  assert.equal((await post("t", { classId: w.k5a, taskIds: [] })).status, 400);
  assert.equal((await post("t", { classId: w.k5a, taskIds: ["gibt-es-nicht"] })).status, 400);
  assert.equal((await post("t", { classId: w.k5a, taskIds: [task], dueDate: "morgen" })).status, 400);
  assert.equal((await post("t", { classId: w.k5a, taskIds: [task], studentIds: [w.ids.s6] })).status, 404);
  assert.equal((await post("t", { classId: w.k5a, taskIds: [task], note: "x".repeat(501) })).status, 400);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_releases")!.n, 0, "fehlgeschlagene Anfragen geben nichts frei");
  assert.equal((await post("s1", { classId: w.k5a, taskIds: [task] })).status, 403);
  assert.equal((await post("other", { classId: w.k5a, taskIds: [task] })).status, 404);
  assert.equal((await post("member", { classId: w.k5a, taskIds: [task] })).status, 403);
  const created = await w.json<CourseHomeworkResult>("t", "POST", "/api/course/homework", { classId: w.k5a, taskIds: [task] });
  assert.equal(created.homework.title, COURSE_TASKS.find((item) => item.id === task)!.title, "ein Level: sein Titel");
  const url = `/api/course/homework/${created.homework.id}`;
  assert.equal((await w.req("s1", "PUT", url, { dueDate: dayOf(2) })).status, 403);
  assert.equal((await w.req("other", "PUT", url, { dueDate: dayOf(2) })).status, 404);
  assert.equal((await w.req("member", "PUT", url, { dueDate: dayOf(2) })).status, 403);
  assert.equal((await w.req("member", "DELETE", url)).status, 403);
  assert.equal((await w.req("other", "DELETE", url)).status, 404);
  assert.equal((await w.req("s1", "GET", `/api/classes/${w.k5a}/course/homework`)).status, 403);
  assert.equal((await w.req("member", "GET", `/api/classes/${w.k5a}/course/homework`)).status, 403);
  assert.equal((await w.req("t", "PUT", "/api/course/homework/gibt-es-nicht", {})).status, 404);
});

// ---------------------------------------------------------------------------
// Lernstand „Kurse“

test("Lernstand: Matrix Kinder × Level mit gelöst, begonnen, hängt, nicht freigegeben – nur die aktuelle Fassung zählt", async () => {
  const w = world();
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["kapitel-1"] });
  const [t1, t2, t3, t4, t5] = chapterTasks("kapitel-1").map((task) => task.id);
  w.progress("s1", t1, { done: iso(2), attempts: 2, concept: true });
  w.progress("s1", t2, { attempts: 5 });              // hängt: 5 Abgaben
  w.progress("s1", t3, { attempts: 2, hint: 3 });     // hängt: 2 Abgaben + letzter Tipp
  w.progress("s1", t4, { attempts: 1 });              // begonnen
  w.draft("s1", t5);                                  // begonnen (nur Entwurf)
  w.progress("s2", t1, { done: iso(1), concept: false });
  w.progress("s2", t2, { attempts: 5 });
  run(w.db, "UPDATE course_progress SET version = version + 1 WHERE user_id = ? AND task_id = ?", w.ids.s2, t2); // veraltet
  const m = await w.json<CourseMatrix>("t", "GET", `/api/classes/${w.k5a}/course/progress?world=garten`);
  assert.equal(m.world, "garten");
  assert.equal(m.openByDefault, false);
  assert.equal(m.chapters.length, 11);
  assert.equal(m.chapters[0].tasks.length, chapterTasks("kapitel-1").length);
  assert.equal(m.students.length, 3);
  const s1 = m.students.find((s) => s.id === w.ids.s1)!;
  assert.equal(s1.cells[t1].s, "geloest");
  assert.equal(s1.cells[t1].concept, true);
  assert.equal(s1.cells[t1].attempts, 2);
  assert.equal(s1.cells[t2].s, "haengt");
  assert.equal(s1.cells[t3].s, "haengt");
  assert.equal(s1.cells[t3].hint, 3);
  assert.equal(s1.cells[t4].s, "begonnen");
  assert.equal(s1.cells[t5].s, "begonnen");
  assert.equal(s1.cells[chapterTasks("kapitel-1").at(-1)!.id], undefined, "freigegeben, nichts getan: keine Zelle");
  assert.equal(s1.cells[chapterTasks("kapitel-2")[0].id].s, "locked", "Kapitel 2 ist nicht freigegeben");
  assert.equal(s1.solved, 1);
  assert.equal(s1.stuck, 2);
  assert.equal(s1.pflichtDone, 1);
  const s2 = m.students.find((s) => s.id === w.ids.s2)!;
  assert.equal(s2.cells[t1].concept, false);
  assert.equal(s2.cells[t2], undefined, "Stand einer älteren Fassung zählt nicht");
  const s3 = m.students.find((s) => s.id === w.ids.s3)!;
  assert.deepEqual(Object.keys(s3.cells).filter((id) => s3.cells[id].s !== "locked"), []);
  assert.equal(m.worlds.find((x) => x.id === "garten")!.solved, 2);
  assert.equal(m.worlds.find((x) => x.id === "garten")!.stuck, 2);
  assert.ok(m.worlds.some((x) => x.id === "rakete"));
  // ohne world: die Welt der jüngsten Abgabe, sonst der Garten
  assert.equal((await w.json<CourseMatrix>("t", "GET", `/api/classes/${w.k5a}/course/progress`)).world, "garten");
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k5a}/course/progress?world=gibtsnicht`)).status, 404);
  // Matrix verrät keine Lösung
  assert.equal(JSON.stringify(m).includes("solution"), false);
});

test("Lernstand: Rechte – Kind 403, Mitglied ohne Betreuung 403, fremde Lehrkraft 404; Kind fremder Klasse 404", async () => {
  const w = world();
  const task = chapterTasks("kapitel-1")[0].id;
  const urls = [`/api/classes/${w.k5a}/course/progress`, `/api/classes/${w.k5a}/course/overview`, `/api/classes/${w.k5a}/course/student/${w.ids.s1}/task/${task}`];
  for (const url of urls) {
    assert.equal((await w.req("s1", "GET", url)).status, 403, url);
    assert.equal((await w.req("member", "GET", url)).status, 403, url);
    assert.equal((await w.req("other", "GET", url)).status, 404, url);
    assert.equal((await w.req("t", "GET", url)).status, 200, url);
    assert.equal((await w.req("admin", "GET", url)).status, 200, url);
  }
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s6}/task/${task}`)).status, 404, "Kind einer anderen Klasse");
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s1}/task/gibts-nicht`)).status, 404);
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k6b}/course/progress`)).status, 404, "Klasse einer anderen Lehrkraft, in der man nicht Mitglied ist");
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s1}/task/${task}`)).status, 404);
});

test("Einzelansicht Kind × Level: Entwurf, Versuche mit Diagnose und Welt-Seed, Verständnisfrage – ohne Musterlösung und richtige Antwort", async () => {
  const w = world();
  const task = COURSE_TASKS.find((item) => item.check && !item.universe)!;
  w.progress("s1", task.id, { attempts: 3, hint: 2, concept: false });
  w.attempt("s1", task.id, 1, "fail", iso(2), task.check!.options[0].id === task.check!.correct ? task.check!.options[1].id : task.check!.options[0].id);
  w.attempt("s1", task.id, 2, "fail", iso(1));
  w.attempt("s1", task.id, 3, "fail", iso(0));
  w.draft("s1", task.id);
  const d = await w.json<CourseStudentTaskDetail>("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s1}/task/${task.id}`);
  assert.equal(d.student.name, "Lina Kranich");
  assert.equal(d.task.title, task.title);
  assert.equal(d.state, "begonnen");
  assert.equal(d.cell!.attempts, 3);
  assert.equal(d.attempts.length, 3);
  assert.equal(d.attempts[0].createdAt > d.attempts[2].createdAt, true, "neueste zuerst");
  assert.equal(d.attempts[0].diagnostics[0].message, "Ziel nicht erreicht");
  assert.equal(d.attempts[0].worldSeed, 77);
  assert.equal(d.attempts[0].message, "Nicht geschafft");
  assert.equal(d.attempts[2].conceptCorrect, false, "älteste Abgabe: falsche Antwort der Verständnisfrage");
  assert.equal(d.attempts[0].conceptCorrect, null);
  assert.equal(d.draft!.source, "vorwaerts()");
  assert.equal(d.draft!.worldSeed, 77);
  assert.equal(d.concept!.options.length, task.check!.options.length);
  const text = JSON.stringify(d);
  assert.equal(text.includes(task.check!.explanation), false, "Erklärung der richtigen Antwort bleibt beim Server");
  // die Lehrkraft sieht die richtige Option (nur diese Route), sonst steht „correct“ nirgends in der Antwort
  assert.equal(d.concept!.correct, task.check!.correct);
  assert.equal(text.split('"correct"').length - 1, 1);
  assert.equal(text.includes('"solution"'), false);
  // nichts getan: leere Ansicht
  const empty = await w.json<CourseStudentTaskDetail>("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s2}/task/${task.id}`);
  assert.equal(empty.state, "none");
  assert.deepEqual([empty.cell, empty.draft, empty.attempts], [null, null, []]);
});

test("Übersicht der Klasse: aktuelles Kapitel, hängende Kinder (nur jüngere als 14 Tage), gelöste Level der Woche, freigegebene Welten", async () => {
  const w = world();
  assert.deepEqual(await w.json<ClassCourseOverview>("t", "GET", `/api/classes/${w.k5a}/course/overview`), { current: null, stuck: [], weekLevels: 0, releasedWorlds: [] });
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["kapitel-2"] });
  const [t1, t2, t3] = pflicht("kapitel-2").map((task) => task.id);
  w.progress("s1", t1, { done: iso(1) });
  w.progress("s1", t2, { attempts: 6 });
  w.attempt("s1", t2, 1, "fail", iso(1));
  w.progress("s2", t1, { done: iso(20) });
  w.progress("s2", t3, { attempts: 7 });
  w.attempt("s2", t3, 1, "fail", iso(20));     // hängt, aber seit Wochen nichts mehr: ruht
  const o = await w.json<ClassCourseOverview>("t", "GET", `/api/classes/${w.k5a}/course/overview`);
  assert.equal(o.current!.chapterId, "kapitel-2");
  assert.equal(o.current!.world, "garten");
  assert.equal(o.current!.kids.total, 3);
  assert.equal(o.current!.kids.stuck, 1, "der Balken zählt hängende Kinder wie die Liste: nur mit Abgabe in den letzten 14 Tagen (s2 ruht: begonnen)");
  assert.equal(o.current!.kids.stuck, o.stuck.length);
  const k = o.current!.kids;
  assert.equal(k.done + k.started + k.stuck + k.none, k.total, "jedes Kind zählt genau einmal");
  assert.deepEqual([k.done, k.started, k.stuck, k.none], [0, 1, 1, 1]);
  assert.equal(o.stuck.length, 1);
  assert.equal(o.stuck[0].name, "Lina Kranich");
  assert.equal(o.stuck[0].taskId, t2);
  assert.equal(o.weekLevels, 1);
  assert.deepEqual(o.releasedWorlds.map((x) => x.id), ["garten"]);
});

test("Dashboard, Klassenhinweise, Woche, Live und Schulüberblick zählen Kurse mit – ohne Namen im Schulüberblick", async () => {
  const w = world();
  // das Dashboard zeigt Klassen mit Zuweisung oder Betreuung (betreut: immer)
  const [t1, t2] = pflicht("kapitel-1").map((task) => task.id);
  w.progress("s1", t1, { done: iso(0) });
  w.attempt("s1", t1, 1, "success", iso(0));
  w.progress("s2", t2, { attempts: 5 });
  w.attempt("s2", t2, 1, "fail", iso(0));
  w.draft("s3", t2);
  const dash = await w.json<TeacherDashboard>("t", "GET", "/api/dashboard");
  assert.equal(dash.courseStuck!.length, 1);
  assert.equal(dash.courseStuck![0].name, "Mats Beispielmann");
  assert.equal(dash.courseStuckTotal, 1);
  assert.ok(dash.recent.some((r) => r.kind === "level" && r.taskId === t1 && r.levelStatus === "success" && r.studentName === "Lina Kranich"));
  assert.ok(dash.recent.some((r) => r.kind === "level" && r.levelStatus === "fail"));
  const today = dash.week.days.at(-1)!;
  assert.equal(today.levels, 1, "ein gelöstes Level heute");
  assert.equal(today.kids, 2, "Kinder mit Kurs-Abgaben zählen als aktiv");
  assert.equal(dash.classes.find((c) => c.id === w.k5a)!.activeThisWeek, 2);
  const highlights = await w.json<ClassHighlights>("t", "GET", `/api/classes/${w.k5a}/highlights`);
  assert.equal(highlights.courseStuck!.length, 1);
  const week = await w.json<DashboardWeek>("t", "GET", `/api/classes/${w.k5a}/week`);
  assert.equal(week.days.at(-1)!.levels, 1);
  const recent = await w.json<{ kind: string }[]>("t", "GET", `/api/classes/${w.k5a}/recent`);
  assert.ok(recent.some((r) => r.kind === "level"));
  // Live: Entwurf eben gespeichert → übt gerade; Abgabe eben → online
  const live = await w.json<LiveActivity>("t", "GET", `/api/classes/${w.k5a}/live`);
  const byName = new Map(live.students.map((s) => [s.studentName, s]));
  assert.equal(byName.get("Ida Rosenfeld")?.state, "uebt");
  assert.match(byName.get("Ida Rosenfeld")!.title, /^Kurs: /);
  assert.equal(byName.get("Lina Kranich")?.state, "online");
  // Schulüberblick: gelöste Level pro Woche, ohne Namen
  const school = await w.json<SchoolOverview>("admin", "GET", "/api/admin/schule");
  assert.equal(school.zahlen.levels!.now, 1);
  assert.equal(school.rekorde.levels, 1);
  assert.equal(school.verlauf.weeks.at(-1)!.levels, 1);
  assert.equal(JSON.stringify(school).includes("Lina"), false);
});

// ---------------------------------------------------------------------------
// Lob

test("Lob „Kapitel geschafft“: alle Pflicht-Level eines Kapitels in den letzten 14 Tagen gelöst – ein Anlass, schon gelobte fallen heraus", async () => {
  const w = world();
  const tasks = pflicht("kapitel-1");
  for (const task of tasks.slice(0, -1)) w.progress("s1", task.id, { done: iso(1) });
  let info = await w.json<PraiseInfo>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s1}/praise`);
  assert.ok(!info.reasons.some((r) => r.kind === "kapitel"), "ein Level fehlt noch");
  w.progress("s1", tasks.at(-1)!.id, { done: iso(0) });
  info = await w.json<PraiseInfo>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s1}/praise`);
  const reason = info.reasons.find((r) => r.kind === "kapitel")!;
  assert.ok(reason, "Kapitel geschafft");
  assert.equal(reason.blockId, "@kapitel");
  assert.deepEqual(reason.ids, ["kapitel-1"]);
  assert.deepEqual(reason.titles, ["Laufen und Sammeln"]);
  assert.equal(reason.title, "Kapitel „Laufen und Sammeln“ geschafft");
  // Kür-Level (nicht Pflicht) ändern nichts; ein anderes Kind hat keinen Anlass
  const other = await w.json<PraiseInfo>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s2}/praise`);
  assert.ok(!other.reasons.some((r) => r.kind === "kapitel"));
  // zu lange her → kein Anlass
  for (const task of tasks) w.progress("s3", task.id, { done: iso(30) });
  assert.ok(!(await w.json<PraiseInfo>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s3}/praise`)).reasons.some((r) => r.kind === "kapitel"));
  // die Vorlagen kennen den neuen Grund, der Satz nennt das Kapitel
  assert.ok(info.templates.kapitel.length > 0);
  const sent = await w.req("t", "POST", `/api/classes/${w.k5a}/students/${w.ids.s1}/praise`, { blockIds: ["@kapitel"], compose: true });
  assert.equal(sent.status, 201);
  const card = (await sent.json()) as { message: string; reasons: { kind: string }[] };
  assert.equal(card.reasons[0].kind, "kapitel");
  assert.match(card.message, /Laufen und Sammeln/);
  // danach nicht noch einmal vorgeschlagen
  info = await w.json<PraiseInfo>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s1}/praise`);
  assert.ok(!info.reasons.some((r) => r.kind === "kapitel"));
  // ein weiteres Kapitel kommt als neuer Anlass
  for (const task of pflicht("kapitel-2")) w.progress("s1", task.id, { done: iso(0) });
  info = await w.json<PraiseInfo>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s1}/praise`);
  assert.deepEqual(info.reasons.find((r) => r.kind === "kapitel")!.ids, ["kapitel-2"]);
});

// ---------------------------------------------------------------------------
// MCP

test("MCP: kurse_stand pseudonymisiert ohne Namen, Programme und Lösungen; kurse_freigaben; fremde Klasse gesperrt", async () => {
  const w = world();
  const { token } = await w.tokenFor("t");
  const { call } = await w.connect(token);
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "chapter", targetIds: ["kapitel-1"] });
  const [t1, t2] = chapterTasks("kapitel-1").map((task) => task.id);
  w.progress("s1", t1, { done: iso(1) });
  w.progress("s2", t2, { attempts: 5, hint: 1 });
  w.draft("s2", t2);
  w.attempt("s2", t2, 1);

  const stand = await call("kurse_stand", { klasse: w.k5a, welt: "garten" });
  assert.equal(stand.error, false, stand.text);
  assert.equal(stand.data.welt.id, "garten");
  assert.equal(stand.data.kinder.length, 3);
  assert.ok(stand.data.kinder.every((kid: { kind: string }) => /^K-/.test(kid.kind)));
  const stuck = stand.data.kinder.filter((kid: { haengt: number }) => kid.haengt > 0);
  assert.equal(stuck.length, 1);
  assert.equal(stuck[0].haengt_bei[0].level, t2);
  assert.equal(stuck[0].haengt_bei[0].abgaben, 5);
  assert.equal(stuck[0].kapitel["kapitel-1"].haengt, 1);
  assert.equal(stand.data.kinder.reduce((n: number, kid: { geloest: number }) => n + kid.geloest, 0), 1);
  assert.ok(stand.data.welten.some((x: { id: string; level_haengt: number }) => x.id === "garten" && x.level_haengt === 1));
  for (const secret of ["Lina", "Kranich", "Mats", "Beispielmann", "Ida", "lina.kranich", "vorwaerts()", "solution", "uuid-"]) {
    assert.equal(stand.text.includes(secret), false, `kurse_stand verrät „${secret}“`);
  }
  // Pseudonyme sind dieselben wie in den anderen Werkzeugen
  const ls = await call("lernstand", { klasse: w.k5a });
  assert.deepEqual(new Set(stand.data.kinder.map((kid: { kind: string }) => kid.kind)), new Set(ls.data.kinder.map((kid: { kind: string }) => kid.kind)));

  const frei = await call("kurse_freigaben", { klasse: w.k5a });
  assert.equal(frei.error, false, frei.text);
  assert.equal(frei.data.offen_fuer_alle, false);
  const garten = frei.data.welten.find((x: { id: string }) => x.id === "garten");
  assert.equal(garten.stand, "teilweise");
  assert.equal(garten.level_frei, chapterTasks("kapitel-1").length);
  assert.equal(frei.data.welten.find((x: { id: string }) => x.id === "rakete").stand, "nicht");

  assert.equal((await call("kurse_stand", { klasse: w.k6b })).error, true, "fremde Klasse");
  assert.equal((await call("kurse_freigaben", { klasse: w.k6b })).error, true);
  assert.equal((await call("kurse_stand", { klasse: w.k5a, welt: "nirgends" })).error, true);
});

test("Sicherheitsnetz: zählen Schema 3 und Tabellen – Kurse einer gelöschten Klasse verschwinden mit", async () => {
  const w = world();
  const task = pflicht("kapitel-1")[0].id;
  await w.json("t", "POST", "/api/course/homework", { classId: w.k5a, taskIds: [task], studentIds: [w.ids.s1] });
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_homework")!.n, 1);
  run(w.db, "DELETE FROM classes WHERE id = ?", w.k5a);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_homework")!.n, 0);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_homework_recipients")!.n, 0);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_releases")!.n, 0);
  void all;
});
