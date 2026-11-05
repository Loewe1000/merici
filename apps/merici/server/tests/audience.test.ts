// Tests: Hausaufgabe an einzelne Kinder (Teilverteilung, Schema 22) – Migration, Verteilen (Übung, Serie, Plan),
// Überschneidung (überspringen/trotzdem), Zusammenführen samt Rückgängig, „Kinder ändern“, Sichtbarkeit für Kinder
// (ohne Empfängerfelder), Zählungen der Lehrkraft (Nenner, Dashboard, Aufmerksamkeit, Lernstand, CSV), Pause.
// npx tsx --test server/tests/audience.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type {
  ClassCatalogStatus, ClassProgress, DistributeResult, OverlapResult, PracticeSheet, StudentAssignment, StudentGroup, TeacherAssignment,
  TeacherDashboard, Worksheet,
} from "../../src/shared/api-types.ts";
import type { ClassLernstand, ClassStudents, MyProgress, ProblemDetail } from "../../src/shared/lernstand.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y" } });
const book = {
  grade: 5,
  chapters: [{ number: "1", title: "Natürliche Zahlen", sections: [
    { number: "1.1", title: "Daten", blocks: [block("a"), block("b")] },
    { number: "1.2", title: "Runden", blocks: [block("c"), block("d")] },
  ] }],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2] as Level[] }));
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

const KIDS = ["anna", "ben", "cem", "dana", "emil"] as const;
type Who = "t" | "other" | "s6" | (typeof KIDS)[number];

function world(file = ":memory:") {
  const db = openDatabase(file);
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6b = { "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g5a, ...g6b }),
    other: mk("o", "Andere", true, g5a),
    s6: mk("s6", "Kind 6b", false, g6b),
    ...Object.fromEntries(KIDS.map((k) => [k, mk(k, k[0].toUpperCase() + k.slice(1), false, g5a)])),
  } as Record<Who, string>;
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<Who, string>;
  const req = (who: Who, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: Who, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, k5a, k6b);
  const hw = (body: Record<string, unknown>) => req("t", "POST", "/api/assign/distribute", { mode: "homework", classIds: [k5a], dueDate: "2030-01-10", count: 6, ...body });
  const result = (who: Who, body: Record<string, unknown>) => req(who, "POST", "/api/results", { kind: "block", level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }], ...body });
  return { db, req, json, ids, k5a, k6b, hw, result };
}

const NO_AUDIENCE = /audience|recipient|empf/i;

test("Migration 21 → 22: audience-Spalten und homework_recipients; bestehende Hausaufgaben bleiben Klassen-HAs", () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "mm-m22-")), "db.sqlite");
  let db = openDatabase(file, { targetVersion: 21 });
  db.exec("INSERT INTO classes (id, name, source, created_at) VALUES ('k', '5a', 'manual', 'x')");
  db.exec("INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_at) VALUES ('x', 'k', 'block', 'a', 1, 6, 'x')");
  assert.ok(!(db.prepare("PRAGMA table_info(assignments)").all() as { name: string }[]).some((c) => c.name === "audience"));
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "45");
  assert.equal(get<{ audience: string }>(db, "SELECT audience FROM assignments WHERE id = 'x'")!.audience, "class");
  assert.ok(get(db, "SELECT 1 FROM sqlite_master WHERE name = 'homework_recipients'"));
  assert.throws(() => db.exec("INSERT INTO homework_recipients (assignment_id, group_id, user_id, created_at) VALUES (NULL, NULL, 'u', 'x')"), "genau eins von assignment_id/group_id");
  db.close();
});

test("Teil-HA (Übung): nur Empfänger sehen sie, ohne Empfängerfelder; Lehrkraft: 2 Kinder, x/2 erledigt; Ergebnis nur für Empfänger zugeordnet", async () => {
  const w = world();
  const res = await w.hw({ target: { type: "blocks", blockIds: ["a"] }, studentIds: [w.ids.anna, w.ids.ben], note: "Bitte auf Stufe mittel üben." });
  assert.equal(res.status, 201);
  const out = (await res.json()) as DistributeResult;
  assert.equal(out.recipients, 2);
  assert.equal(out.assignmentIds.length, 1);
  const id = out.assignmentIds[0];

  const anna = await w.json<StudentAssignment[]>("anna", "GET", "/api/assignments");
  assert.deepEqual(anna.map((a) => a.id), [id]);
  assert.equal(anna[0].title, "Übung a", "neutraler Titel aus der Übung");
  assert.doesNotMatch(JSON.stringify(anna), NO_AUDIENCE, "keine Empfängerfelder im Kinder-DTO");
  assert.deepEqual(await w.json<StudentAssignment[]>("cem", "GET", "/api/assignments"), [], "Nicht-Empfänger sieht sie nicht");

  // Ergebnis mit fremder assignmentId: gespeichert, aber ohne Bezug
  assert.equal((await w.result("cem", { blockId: "a", assignmentId: id })).status, 200);
  assert.equal(get<{ assignment_id: string | null }>(w.db, "SELECT assignment_id FROM results WHERE user_id = ?", w.ids.cem)!.assignment_id, null);
  assert.equal((await w.result("anna", { blockId: "a", assignmentId: id })).status, 200);
  assert.equal(get<{ assignment_id: string | null }>(w.db, "SELECT assignment_id FROM results WHERE user_id = ?", w.ids.anna)!.assignment_id, id);

  const teacher = await w.json<TeacherAssignment[]>("t", "GET", "/api/assignments");
  assert.equal(teacher[0].studentCount, 2);
  assert.equal(teacher[0].doneCount, 1);
  assert.deepEqual(new Set(teacher[0].recipients), new Set([w.ids.anna, w.ids.ben]));

  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  const entry = progress.assignments.find((a) => a.id === id)!;
  assert.deepEqual(entry.doneBy, [w.ids.anna]);
  assert.equal(entry.recipients!.length, 2);

  const dashboard = await w.json<TeacherDashboard>("t", "GET", "/api/dashboard");
  const dash = dashboard.assignments.find((a) => a.id === id)!;
  assert.equal(dash.studentCount, 2);
  assert.equal(dash.doneCount, 1);

  const status = await w.json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${w.k5a}?today=2030-01-01`);
  assert.deepEqual(status.blocks.a.homework, { open: true, due: "2030-01-10", kids: 2 });
  assert.equal(status.openAssignments, 1);

  // Pause auf fremde Hausaufgabe → abgelehnt
  const pauseBody = {
    source: `hw:${id}`, href: "#/x", title: "x", count: 6, done: 0, pos: { index: 0, phase: 0, key: "k", step: 0, tries: 0 },
    state: { v: 1, player: { current: { index: 0, twin: false, task: { key: "k" } }, recorded: null, stepIdx: 0, runs: [{ errors: 0 }], record: { outcomes: [] } }, logs: [] },
  };
  assert.equal((await w.req("cem", "PUT", "/api/paused", pauseBody)).status, 404);
  assert.equal((await w.req("ben", "PUT", "/api/paused", pauseBody)).status, 200, "Empfänger darf pausieren");
});

test("Validierung: fremdes Kind, mehrere Klassen, Freigeben mit Kindern → 400; Übersicht nur mit Empfängern", async () => {
  const w = world();
  assert.equal((await w.hw({ target: { type: "blocks", blockIds: ["a"] }, studentIds: [w.ids.s6] })).status, 400);
  assert.equal((await w.hw({ target: { type: "blocks", blockIds: ["a"] }, classIds: [w.k5a, w.k6b], studentIds: [w.ids.anna] })).status, 400);
  assert.equal((await w.req("t", "POST", "/api/assign/distribute", { mode: "release", classIds: [w.k5a], target: { type: "blocks", blockIds: ["a"] }, studentIds: [w.ids.anna] })).status, 400);
  assert.equal((await w.hw({ target: { type: "blocks", blockIds: ["a"] }, studentIds: [] })).status, 400);
});

test("Serie und Plan als Teil-HA; Gruppe: Sichtbarkeit, Summaries nur für Empfänger; Löschen entfernt Empfänger (CASCADE)", async () => {
  const w = world();
  const series = await w.json<Worksheet>("t", "POST", "/api/worksheets", {
    title: "Serie", mode: "fixed", slug: null, published: false, items: [{ blockId: "c", level: 1, task: makeTask("c", 1) }],
  });
  const s = (await (await w.hw({ target: { type: "series", worksheetId: series.id }, studentIds: [w.ids.dana] })).json()) as DistributeResult;
  assert.equal(s.recipients, 1);
  assert.equal((await w.req("dana", "GET", `/api/worksheets/${series.id}`)).status, 200, "Empfänger darf die Serie öffnen");
  assert.equal((await w.req("emil", "GET", `/api/worksheets/${series.id}`)).status, 404, "andere nicht");

  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", {
    slug: "plan-x", title: "Plan X", published: false, sections: [{ title: "A", items: [{ text: "Übung a", blockIds: ["a"] }, { text: "Übung b", blockIds: ["b"] }] }],
  });
  const p = (await (await w.hw({ target: { type: "plan", sheetId: plan.id }, studentIds: [w.ids.anna, w.ids.emil] })).json()) as DistributeResult;
  assert.equal(p.groupIds.length, 1);
  const g = p.groupIds[0];
  assert.equal(get<{ audience: string }>(w.db, "SELECT audience FROM assignment_groups WHERE id = ?", g)!.audience, "students");
  assert.ok(all<{ audience: string }>(w.db, "SELECT audience FROM assignments WHERE group_id = ?", g).every((r) => r.audience === "students"), "Teile übernehmen audience");

  const annaGroups = await w.json<StudentGroup[]>("anna", "GET", "/api/groups");
  assert.deepEqual(annaGroups.map((x) => x.id), [g]);
  assert.doesNotMatch(JSON.stringify(annaGroups), NO_AUDIENCE);
  assert.deepEqual(await w.json<StudentGroup[]>("ben", "GET", "/api/groups"), []);
  assert.equal((await w.req("ben", "GET", `/api/groups/${g}`)).status, 404);
  // Teile der Gruppe tauchen für Nicht-Empfänger auch nicht als Zuweisungen auf
  assert.equal((await w.json<StudentAssignment[]>("ben", "GET", "/api/assignments")).length, 0);

  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  assert.deepEqual(new Set(progress.groups!.find((x) => x.id === g)!.recipients), new Set([w.ids.anna, w.ids.emil]));

  // Plan-Übersicht: nur die Empfänger zählen
  const overview = await w.json<{ homeworkKids?: string[] }>("t", "GET", `/api/classes/${w.k5a}/plans/${plan.id}/overview`);
  assert.deepEqual(new Set(overview.homeworkKids), new Set([w.ids.anna, w.ids.emil]));

  assert.equal((await w.req("t", "DELETE", `/api/groups/${g}`)).status, 200);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM homework_recipients WHERE group_id = ?", g)!.n, 0, "CASCADE");
});

test("Überschneidung: überspringen (Standard), trotzdem, alle schon offen → 409; Zusammenführen und Rückgängig", async () => {
  const w = world();
  // Klassen-HA mit Übung b: Anna erledigt sie
  const cls = (await (await w.hw({ target: { type: "blocks", blockIds: ["b"] } })).json()) as DistributeResult;
  await w.result("anna", { blockId: "b", assignmentId: cls.assignmentIds[0] });
  const overlap = await w.json<OverlapResult>("t", "POST", "/api/assign/overlap", { classId: w.k5a, target: { type: "blocks", blockIds: ["b"] }, studentIds: [w.ids.anna, w.ids.ben, w.ids.cem] });
  assert.deepEqual(new Set(overlap.overlaps.map((o) => o.studentId)), new Set([w.ids.ben, w.ids.cem]), "Anna hat sie schon erledigt");
  assert.equal(overlap.overlaps[0].dueDate, "2030-01-10");

  const skip = (await (await w.hw({ target: { type: "blocks", blockIds: ["b"] }, studentIds: [w.ids.anna, w.ids.ben] })).json()) as DistributeResult;
  assert.deepEqual(skip.skipped, [w.ids.ben]);
  assert.equal(skip.recipients, 1);
  assert.equal((await w.hw({ target: { type: "blocks", blockIds: ["b"] }, studentIds: [w.ids.ben, w.ids.cem] })).status, 409, "Alle haben das schon offen");
  const add = (await (await w.hw({ target: { type: "blocks", blockIds: ["b"] }, studentIds: [w.ids.ben], onOverlap: "add", dueDate: "2030-01-12" })).json()) as DistributeResult;
  assert.equal(add.recipients, 1);
  assert.equal(add.skipped, undefined);

  // Zusammenführen: gleiche Teil-HA (Übung c, gleicher Termin) → nur Kinder ergänzt
  const first = (await (await w.hw({ target: { type: "blocks", blockIds: ["c"] }, studentIds: [w.ids.anna] })).json()) as DistributeResult;
  const merged = (await (await w.hw({ target: { type: "blocks", blockIds: ["c"] }, studentIds: [w.ids.anna, w.ids.dana, w.ids.emil] })).json()) as DistributeResult;
  assert.equal(merged.merged, true);
  assert.deepEqual(merged.skipped, [w.ids.anna], "Anna hat sie schon offen");
  assert.equal(merged.assignmentIds.length, 0);
  assert.deepEqual(new Set(merged.undo.addedRecipients![0].userIds), new Set([w.ids.dana, w.ids.emil]));
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM assignments WHERE block_id = 'c'")!.n, 1, "keine zweite Zeile");
  const recipients = () => all<{ user_id: string }>(w.db, "SELECT user_id FROM homework_recipients WHERE assignment_id = ?", first.assignmentIds[0]).map((r) => r.user_id).sort();
  assert.equal(recipients().length, 3);
  assert.equal((await w.req("t", "POST", "/api/assign/undo", merged.undo)).status, 200);
  assert.deepEqual(recipients(), [w.ids.anna], "Rückgängig entfernt nur die Ergänzten");
  assert.equal((await w.req("other", "POST", "/api/assign/undo", first.undo)).status, 403, "fremde Lehrkraft ohne Recht");
});

test("Kinder ändern: neue Liste, Rückgängig, nur für Teil-HA; später beigetretenes Kind; alle Empfänger gelöscht", async () => {
  const w = world();
  const out = (await (await w.hw({ target: { type: "blocks", blockIds: ["a"] }, studentIds: [w.ids.anna, w.ids.ben] })).json()) as DistributeResult;
  const id = out.assignmentIds[0];
  const changed = await w.json<{ recipients: string[]; added: string[]; removed: string[]; undo: object }>("t", "PUT", `/api/assignments/${id}/recipients`, { studentIds: [w.ids.ben, w.ids.cem] });
  assert.deepEqual(changed.added, [w.ids.cem]);
  assert.deepEqual(changed.removed, [w.ids.anna]);
  assert.deepEqual(await w.json<StudentAssignment[]>("anna", "GET", "/api/assignments"), []);
  assert.equal((await w.json<StudentAssignment[]>("cem", "GET", "/api/assignments")).length, 1);
  assert.equal((await w.req("t", "POST", "/api/assign/undo", changed.undo)).status, 200);
  assert.equal((await w.json<StudentAssignment[]>("anna", "GET", "/api/assignments")).length, 1);
  assert.equal((await w.json<StudentAssignment[]>("cem", "GET", "/api/assignments")).length, 0);
  assert.equal((await w.req("t", "PUT", `/api/assignments/${id}/recipients`, { studentIds: [w.ids.s6] })).status, 400, "fremdes Kind");
  const cls = (await (await w.hw({ target: { type: "blocks", blockIds: ["d"] } })).json()) as DistributeResult;
  assert.equal((await w.req("t", "PUT", `/api/assignments/${cls.assignmentIds[0]}/recipients`, { studentIds: [w.ids.anna] })).status, 400, "Klassen-HA");

  // später beigetreten: Klassen-HA ja, Teil-HA nein
  const late = provisionUser(w.db, { sub: "late", name: "Neu", groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } }, options).user.id;
  const visible = all<{ id: string }>(w.db, `SELECT a.id FROM assignments a JOIN memberships m ON m.class_id = a.class_id AND m.user_id = ? WHERE a.audience = 'class' OR EXISTS (SELECT 1 FROM homework_recipients hr WHERE hr.user_id = m.user_id AND hr.assignment_id = a.id)`, late).map((r) => r.id);
  assert.deepEqual(visible, [cls.assignmentIds[0]]);

  // alle Empfänger-Konten gelöscht: audience bleibt, sichtbar für niemanden
  run(w.db, "DELETE FROM users WHERE id IN (?, ?)", w.ids.anna, w.ids.ben);
  assert.equal(get<{ audience: string }>(w.db, "SELECT audience FROM assignments WHERE id = ?", id)!.audience, "students");
  for (const who of ["cem", "dana", "emil"] as const) assert.ok(!(await w.json<StudentAssignment[]>(who, "GET", "/api/assignments")).some((a) => a.id === id));
  const teacher = await w.json<TeacherAssignment[]>("t", "GET", "/api/assignments");
  assert.equal(teacher.find((a) => a.id === id)!.studentCount, 0);
});

test("Lernstand: versäumt nur für Empfänger, Kennzahl „nächste HA“, Problemstelle mit studentIds, CSV „verteilt als“, Mein Fortschritt", async () => {
  const w = world();
  const out = (await (await w.hw({ target: { type: "blocks", blockIds: ["a"] }, studentIds: [w.ids.anna, w.ids.ben] })).json()) as DistributeResult;
  const id = out.assignmentIds[0];
  await w.result("anna", { blockId: "a", assignmentId: id });
  // Termin gestern → Ben hat sie versäumt, Cem hatte sie nicht
  run(w.db, "UPDATE assignments SET due_date = ?, created_at = ? WHERE id = ?", localDate(new Date(), -1), new Date(Date.now() - 3 * 86400000).toISOString(), id);
  const kids = await w.json<ClassStudents>("t", "GET", `/api/classes/${w.k5a}/lernstand/kinder`);
  const row = (name: string) => kids.students.find((r) => r.name === name)!;
  assert.equal(row("Ben").homework.missed, 1);
  assert.equal(row("Cem").homework.missed, 0);
  assert.equal(row("Cem").homework.due, 0, "Nicht-Empfänger: keine fällige HA");

  // offene Teil-HA → Kennzahl zählt nur Empfänger
  await w.hw({ target: { type: "blocks", blockIds: ["b"] }, studentIds: [w.ids.cem, w.ids.dana, w.ids.emil] });
  const ls = await w.json<ClassLernstand>("t", "GET", `/api/classes/${w.k5a}/lernstand`);
  assert.equal(ls.kennzahlen.homework.next!.total, 3);

  // CSV: „verteilt als“ je Kind
  const csv = await (await w.req("t", "GET", `/api/classes/${w.k5a}/export.csv?level=block`)).text();
  const line = (name: string) => csv.split("\r\n").find((l) => l.startsWith(name) && l.endsWith(";a"));
  assert.match(line("Anna") ?? "", /Hausaufgabe/);
  assert.ok(line("Cem"), "Zeile für Cem (hat a nicht geübt, aber verteilt)");
  assert.doesNotMatch(line("Cem")!, /Hausaufgabe/);

  // Mein Fortschritt (Kind): keine fremde Teil-HA, keine Empfängerfelder
  const mine = await w.json<MyProgress>("cem", "GET", "/api/me/progress");
  assert.doesNotMatch(JSON.stringify(mine), /kids|audience|recipient/);

  // Problemstelle: studentIds vorhanden (Fehler-Kinder)
  const mistakes = [{ code: "x", tag: "falsch gerundet", n: 1 }];
  for (const who of ["anna", "ben", "cem"] as const) {
    for (let i = 0; i < 2; i++) {
      await w.req(who, "POST", "/api/results", { kind: "block", blockId: "d", level: 1, items: Array.from({ length: 5 }, () => ({ level: 1, outcome: "failed" })), mistakes });
    }
  }
  const problem = await w.json<ProblemDetail>("t", "GET", `/api/classes/${w.k5a}/problems/d`);
  assert.deepEqual(new Set(problem.studentIds), new Set([w.ids.anna, w.ids.ben, w.ids.cem]));
});

test("Aufmerksamkeit (Dashboard): „noch nicht begonnen“ nur für Empfänger", async () => {
  const w = world();
  const due = localDate(new Date(), 0);
  await w.hw({ target: { type: "blocks", blockIds: ["a"] }, studentIds: [w.ids.anna], dueDate: due });
  const dashboard = await w.json<TeacherDashboard>("t", "GET", "/api/dashboard");
  assert.deepEqual(dashboard.attention.filter((a) => a.reason === "not-started").map((a) => a.studentId), [w.ids.anna]);
});
