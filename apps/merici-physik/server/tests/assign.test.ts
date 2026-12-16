// Tests: Aufgaben verteilen (POST /api/assign), Rückgängig, Freigaben „Zum Üben“, Stand je Klasse – npx tsx --test server/tests/assign.test.ts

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
import { mixPlan, sheetPlan } from "../assign.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { AssignResult, AssignUndo, ClassCatalogStatus, ClassSheet, PracticeSheet, StudentAssignment, Worksheet } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Natürliche Zahlen", sections: [
      { number: "1.1", title: "Daten", blocks: [block("a"), block("b")] },
      { number: "1.2", title: "Runden", blocks: [block("c"), block("nicht-fertig")] },
    ] },
    { number: "2", title: "Rechnen", sections: [{ number: "2.1", title: "Viele", blocks: Array.from({ length: 35 }, (_, i) => block(`v${i}`)) }] },
  ],
};
const catalog = buildCatalog(book, (id) => (id === "nicht-fertig" ? undefined : { levels: [1, 2] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }],
} as unknown as Task);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false };
  const app = createApp({ db, config: cfg, secret: "s", catalog, makeTask });
  const g = {
    "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" },
    "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" },
  };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g), other: mk("o", "Andere", true, { "1": g["1"] }), s: mk("s", "Kind", false, { "1": g["1"] }), s6: mk("s6", "Kind 6b", false, { "2": g["2"] }) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  return { db, req, json, ids, k5a, k6b };
}

test("Hausaufgabe je Übung: eine Zuweisung je Übung und Klasse, Kinder sehen sie, Rückgängig löscht sie", async () => {
  const { db, req, json, k5a, k6b, ids } = world();
  const res = await req("t", "POST", "/api/assign", { kind: "homework", classIds: [k5a, k6b], blockIds: ["c", "a"], level: 2, split: "each", count: 6, dueDate: "2030-01-10", note: " Bis Montag " });
  assert.equal(res.status, 201);
  const result = (await res.json()) as AssignResult;
  assert.equal(result.assignmentIds.length, 4);
  assert.equal(result.taskCount, 12);
  assert.deepEqual(result.undo, { assignmentIds: result.assignmentIds });
  assert.equal(get<{ owner_id: string }>(db, "SELECT owner_id FROM classes WHERE id = ?", k5a)!.owner_id, ids.t, "erste Zuweisung übernimmt die Klasse");

  const mine = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.deepEqual(mine.map((a) => a.blockId), ["a", "c"], "Buchreihenfolge, nur eigene Klasse");
  assert.equal(mine[0].level, 2);
  assert.equal(mine[0].note, "Bis Montag");
  assert.equal(mine[0].dueDate, "2030-01-10");

  const status = await json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${k5a}?today=2030-01-01`);
  assert.deepEqual(status.blocks.a, { homework: { open: true, due: "2030-01-10" } });
  assert.equal(status.openAssignments, 2);
  assert.equal(status.studentCount, 1);
  const later = await json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${k5a}?today=2030-02-01`);
  assert.deepEqual(later.blocks.a, { homework: { open: false, due: "2030-01-10" } });
  assert.equal(later.openAssignments, 0);

  assert.equal((await req("t", "POST", "/api/assign/undo", result.undo)).status, 200);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments")!.n, 0);
  assert.equal((await req("t", "POST", "/api/assign/undo", result.undo)).status, 200, "zweimal ist harmlos");
});

test("Hausaufgabe gemischt: EIN Blatt „Stufe wählt das Kind“, zählt im Katalog als Hausaufgabe", async () => {
  const { db, req, json, k5a } = world();
  const result = await json<AssignResult>("t", "POST", "/api/assign", { kind: "homework", classIds: [k5a], blockIds: ["a", "b", "c"], level: 2, split: "mixed", count: 8, dueDate: null, title: "Kapitel 1 gemischt" });
  assert.equal(result.assignmentIds.length, 1);
  assert.ok(result.worksheetId);
  assert.equal(result.taskCount, 8);
  assert.deepEqual(result.undo, { worksheetIds: [result.worksheetId] });

  const [assignment] = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.equal(assignment.kind, "worksheet");
  assert.equal(assignment.title, "Kapitel 1 gemischt");
  assert.equal(assignment.count, 8);
  const sheet = await json<Worksheet>("s", "GET", `/api/worksheets/${result.worksheetId}`);
  assert.equal(sheet.mode, "variant-free-level");
  assert.equal(sheet.items.length, 8);
  const perBlock = new Map<string, number>();
  for (const item of sheet.items) perBlock.set(item.blockId, (perBlock.get(item.blockId) ?? 0) + 1);
  assert.deepEqual([...perBlock.values()].sort(), [2, 3, 3], "gleichmäßig verteilt");
  assert.ok(sheet.items.every((item) => item.level === 2));

  const status = await json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${k5a}`);
  assert.deepEqual(status.blocks.b, { homework: { open: true, due: null } });

  // im Blatt-Editor bearbeitet: bleibt eine gemischte Hausaufgabe
  const editable = await json<Worksheet>("t", "GET", `/api/worksheets/${result.worksheetId}`);
  assert.equal((await req("t", "PUT", `/api/worksheets/${result.worksheetId}`, { ...editable, title: "Neu" })).status, 200);
  assert.ok((await json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${k5a}`)).blocks.b.homework);

  assert.equal((await req("t", "POST", "/api/assign/undo", result.undo)).status, 200);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM worksheets")!.n, 0);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments")!.n, 0, "Zuweisung mit dem Blatt weg");
});

test("Übungsblatt aus Übungen: Aufgaben je Übung, ohne oder mit Klasse, höchstens 30 Aufgaben", async () => {
  const { db, json, k5a } = world();
  const only = await json<AssignResult>("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["c", "a", "b"], title: "Runden und Daten", perBlock: 2, mode: "fixed", level: 3, dueDate: null });
  assert.equal(only.assignmentIds.length, 0);
  const sheet = await json<Worksheet>("t", "GET", `/api/worksheets/${only.worksheetId}`);
  assert.equal(sheet.title, "Runden und Daten");
  assert.equal(sheet.mode, "fixed");
  assert.deepEqual(sheet.items.map((item) => item.blockId), ["a", "a", "b", "b", "c", "c"], "Buchreihenfolge");
  assert.ok(sheet.items.every((item) => item.level === 2), "Stufe auf den Block begrenzt");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments")!.n, 0);

  const many = Array.from({ length: 20 }, (_, i) => `v${i}`);
  const big = await json<AssignResult>("t", "POST", "/api/assign", { kind: "worksheet", classIds: [k5a], blockIds: many, title: "Viel", perBlock: 2, mode: "variant-same-level", level: 1, dueDate: "2030-01-01", note: "Blatt" });
  assert.equal(big.taskCount, 30);
  assert.equal(big.blockCount, 15, "Übungen zufällig gezogen");
  assert.equal(big.assignmentIds.length, 1);
  const [assignment] = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.equal(assignment.worksheetId, big.worksheetId);
  assert.equal(assignment.count, 30);
  const status = await json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${k5a}`);
  assert.equal(Object.values(status.blocks).filter((b) => b.worksheet).length, 15);
});

test("Plan: gemischt und Blatt", () => {
  const blocks = ["a", "b", "c"].map((id) => catalog.get(id)!);
  assert.deepEqual(mixPlan(blocks, 2).map((p) => p.per), [1, 1]);
  assert.equal(mixPlan(blocks, 7).reduce((sum, p) => sum + p.per, 0), 7);
  assert.equal(sheetPlan(blocks, 3).length, 3);
  const many = [...catalog.values()].filter((b) => b.id.startsWith("v"));
  assert.equal(sheetPlan(many, 3).length, 10);
  assert.equal(mixPlan(many, 12).length, 12);
  const order = sheetPlan(many, 3).map((p) => p.block.order);
  assert.deepEqual(order, [...order].sort((x, y) => x - y));
});

test("Zum Üben freigeben: Kinder sehen eine Seite je Kapitel, zurücknehmen und Rückgängig", async () => {
  const { db, req, json, k5a, ids } = world();
  const result = await json<AssignResult>("t", "POST", "/api/assign", { kind: "release", classIds: [k5a], blockIds: ["c", "a", "v3"] });
  assert.equal(result.released, 3);
  assert.deepEqual(result.undo, { released: [{ classId: k5a, blockIds: ["a", "c", "v3"] }] });

  const sheets = await json<ClassSheet[]>("s", "GET", "/api/my-sheets");
  assert.equal(sheets.length, 2);
  const chapter1 = sheets.find((item) => item.sheet.title === "Kapitel 1: Natürliche Zahlen")!;
  assert.ok(chapter1, JSON.stringify(sheets.map((item) => item.sheet.title)));
  assert.equal(chapter1.sheet.id, `frei:${k5a}:5:1`);
  assert.deepEqual(chapter1.sheet.sections.map((s) => [s.title, s.items.map((i) => i.blockIds[0])]), [["1.1 Daten", ["a"]], ["1.2 Runden", ["c"]]]);
  assert.equal(chapter1.sheet.sections[0].items[0].text, "Übung a");
  assert.deepEqual(await json<ClassSheet[]>("s6", "GET", "/api/my-sheets"), [], "andere Klasse sieht nichts");
  assert.deepEqual(await json<ClassSheet[]>("t", "GET", "/api/my-sheets"), [], "Lehrkraft: leer");

  const page = await json<PracticeSheet>("s", "GET", `/api/my-sheets/${encodeURIComponent(chapter1.sheet.id)}`);
  assert.equal(page.sections.length, 2);
  assert.equal((await req("s6", "GET", `/api/my-sheets/${encodeURIComponent(chapter1.sheet.id)}`)).status, 404);
  assert.equal((await req("s", "GET", `/api/my-sheets/${encodeURIComponent(`frei:${k5a}:5:9`)}`)).status, 404);

  // üben über die Seite: zählt als freies Üben, mit Bezug zur Seite
  assert.equal((await req("s", "POST", "/api/results", { blockId: "a", level: 1, sheetId: chapter1.sheet.id, items: [{ level: 1, outcome: "first" }] })).status, 200);
  assert.equal(get<{ sheet_id: string }>(db, "SELECT sheet_id FROM results WHERE user_id = ?", ids.s)!.sheet_id, chapter1.sheet.id);

  const status = await json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${k5a}`);
  assert.equal(status.released, 3);
  assert.deepEqual(status.blocks.a, { released: true });

  // schon freigegeben → zählt nicht als neu; Rückgängig entfernt nur Neues
  const again = await json<AssignResult>("t", "POST", "/api/assign", { kind: "release", classIds: [k5a], blockIds: ["a", "b"] });
  assert.equal(again.released, 1);
  assert.equal((await req("t", "POST", "/api/assign/undo", again.undo)).status, 200);
  assert.deepEqual(all<{ block_id: string }>(db, "SELECT block_id FROM class_releases ORDER BY block_id").map((r) => r.block_id), ["a", "c", "v3"]);

  // zurücknehmen, dann Rückgängig
  const revoked = await json<{ removed: number; undo: AssignUndo }>("t", "POST", "/api/assign/revoke", { classId: k5a, blockIds: ["a", "c", "b"] });
  assert.equal(revoked.removed, 2);
  assert.equal((await json<ClassSheet[]>("s", "GET", "/api/my-sheets")).length, 1, "Kapitel 1 ist weg");
  assert.equal((await req("t", "POST", "/api/assign/undo", revoked.undo)).status, 200);
  assert.equal((await json<ClassSheet[]>("s", "GET", "/api/my-sheets")).length, 2);
});

test("Aufgaben verteilen: Rechte und Prüfungen", async () => {
  const { db, req, json, k5a, k6b } = world();
  const homework = { kind: "homework", classIds: [k5a], blockIds: ["a"], level: 1, split: "each", count: 6, dueDate: null };
  assert.equal((await req("s", "POST", "/api/assign", homework)).status, 403);
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, classIds: ["gibts-nicht"] })).status, 404);
  assert.equal((await req("other", "POST", "/api/assign", { ...homework, classIds: [k6b] })).status, 404, "fremde Klasse ist unsichtbar");
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, blockIds: ["nicht-fertig"] })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, blockIds: [] })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, classIds: [] })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, count: 50 })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, kind: "etwas" })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, dueDate: "31.12.2030" })).status, 400);
  const many = Array.from({ length: 31 }, (_, i) => `v${i}`);
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, blockIds: many })).status, 400, "je Übung höchstens 30");
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, blockIds: many, split: "mixed", count: 12 })).status, 201, "gemischt geht");
  assert.equal((await req("t", "POST", "/api/assign", { ...homework, blockIds: ["a", "a", "b"] })).status, 201, "doppelte zählen einfach");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments WHERE kind = 'block'")!.n, 2);
  assert.equal((await req("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["a"], title: "", perBlock: 1, mode: "fixed", level: 1, dueDate: null })).status, 400, "Titel fehlt");
  assert.equal((await req("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["a"], title: "x", perBlock: 1, mode: "variant-free-level", level: 1, dueDate: null })).status, 400);

  // t hat 5a übernommen: andere Lehrkraft (nur Mitglied) darf dort nichts verteilen oder zurücknehmen
  assert.equal((await req("other", "POST", "/api/assign", homework)).status, 403);
  await json("t", "POST", "/api/assign", { kind: "release", classIds: [k5a], blockIds: ["a"] });
  assert.equal((await req("other", "POST", "/api/assign/revoke", { classId: k5a, blockIds: ["a"] })).status, 403);
  assert.equal((await req("other", "GET", `/api/assign/status/${k5a}`)).status, 403);
  assert.equal((await req("s", "GET", `/api/assign/status/${k5a}`)).status, 403);

  // nur Einsicht (shared-view): Stand ja, verteilen nein
  run(db, "INSERT INTO class_shares (class_id, teacher_id, access, created_at) VALUES (?, (SELECT id FROM users WHERE name = 'Andere'), 'view', 'x')", k5a);
  assert.equal((await req("other", "GET", `/api/assign/status/${k5a}`)).status, 200);
  assert.equal((await req("other", "POST", "/api/assign", homework)).status, 403);

  // Rückgängig fremder Dinge: nicht erlaubt, nichts passiert
  const mine = await json<AssignResult>("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["a"], title: "x", perBlock: 1, mode: "fixed", level: 1, dueDate: null });
  assert.equal((await req("other", "POST", "/api/assign/undo", mine.undo)).status, 404);
  const hw = await json<AssignResult>("t", "POST", "/api/assign", homework);
  assert.equal((await req("other", "POST", "/api/assign/undo", hw.undo)).status, 403);
  assert.equal((await req("other", "POST", "/api/assign/undo", { released: [{ classId: k5a, blockIds: ["a"] }] })).status, 403);
  assert.ok(get(db, "SELECT 1 FROM worksheets WHERE id = ?", mine.worksheetId));
  assert.ok(get(db, "SELECT 1 FROM class_releases WHERE block_id = 'a'"));
});

test("Migration 10: class_releases kommt dazu, bestehende Daten bleiben", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v9-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 9 });
  provisionUser(db, { sub: "x", name: "Kind", groups: { "1": { id: 1, uuid: "u", act: "klasse.5a", name: "Klasse 5a" } } }, options);
  assert.equal(get(db, "SELECT name FROM sqlite_master WHERE name = 'class_releases'"), undefined);
  const before = all(db, "SELECT * FROM memberships");
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.ok(get(db, "SELECT name FROM sqlite_master WHERE name = 'class_releases'"));
  assert.deepEqual(all(db, "SELECT * FROM memberships"), before);
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// Neues Modell: POST /api/assign/distribute (WAS × WIE)

import type { ClassProgress, ClassSeries, DistributeResult, OwnUsage, StudentGroup } from "../../src/shared/api-types.ts";

const done = (req: ReturnType<typeof world>["req"], body: Record<string, unknown>) =>
  req("s", "POST", "/api/results", { level: 1, items: [{ level: 1, outcome: "first" }], ...body });

test("Mehrere Übungen als Hausaufgabe: EINE Gruppe je Klasse, erledigt = jede Übung einmal, Rückgängig", async () => {
  const { db, req, json, k5a, k6b } = world();
  const res = await req("t", "POST", "/api/assign/distribute", {
    target: { type: "blocks", blockIds: ["c", "a", "b"] }, mode: "homework", classIds: [k5a, k6b], dueDate: "2030-01-10", count: 8, title: "Kapitel 1",
  });
  assert.equal(res.status, 201);
  const result = (await res.json()) as DistributeResult;
  assert.equal(result.groupIds.length, 2);
  assert.equal(result.assignmentIds.length, 0);
  assert.equal(result.taskCount, 24);
  assert.deepEqual(result.undo, { groupIds: result.groupIds });
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments WHERE group_id IS NOT NULL")!.n, 6);

  const [group] = await json<StudentGroup[]>("s", "GET", "/api/groups");
  assert.equal(group.title, "Kapitel 1");
  assert.equal(group.kind, "blocks");
  assert.equal(group.dueDate, "2030-01-10");
  assert.deepEqual(group.parts.map((p) => [p.blockId, p.count]), [["a", 8], ["b", 8], ["c", 8]], "Buchreihenfolge, Anzahl je Übung");
  assert.deepEqual(group.content.sections.map((s) => [s.title, s.items.map((i) => i.text)]), [["1.1 Daten", ["Übung a", "Übung b"]], ["1.2 Runden", ["Übung c"]]]);
  assert.equal(group.done, false);
  assert.deepEqual(await json<StudentGroup[]>("t", "GET", "/api/groups"), [], "Lehrkraft: leer");
  assert.equal((await req("s6", "GET", `/api/groups/${group.id}`)).status, 404, "andere Klasse");

  // Teile erscheinen auch als Zuweisungen (mit groupId) – so läuft die Runde wie bisher
  const mine = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.equal(mine.length, 3);
  assert.ok(mine.every((a) => a.groupId === group.id));

  const status = await json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${k5a}?today=2030-01-01`);
  assert.equal(status.openAssignments, 1, "die Gruppe zählt einmal");
  assert.deepEqual(status.blocks.a, { homework: { open: true, due: "2030-01-10" } });

  for (const part of group.parts.slice(0, 2)) assert.equal((await done(req, { blockId: part.blockId, assignmentId: part.assignmentId })).status, 200);
  let now = await json<StudentGroup>("s", "GET", `/api/groups/${group.id}`);
  assert.deepEqual(now.parts.map((p) => p.done), [true, true, false]);
  assert.equal(now.done, false);
  await done(req, { blockId: "c", assignmentId: group.parts[2].assignmentId });
  now = await json<StudentGroup>("s", "GET", `/api/groups/${group.id}`);
  assert.equal(now.done, true);

  const progress = await json<ClassProgress>("t", "GET", `/api/classes/${k5a}/progress`);
  assert.equal(progress.assignments.length, 0, "Teile stehen nicht einzeln in der Liste");
  assert.equal(progress.groups!.length, 1);
  assert.equal(progress.groups![0].partCount, 3);
  assert.equal(progress.groups![0].doneBy.length, 1);

  assert.equal((await req("other", "POST", "/api/assign/undo", result.undo)).status, 403, "fremde Lehrkraft");
  assert.equal((await req("t", "POST", "/api/assign/undo", result.undo)).status, 200);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignment_groups")!.n, 0);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments")!.n, 0, "Teile mit weg");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n, 3, "Ergebnisse bleiben");
});

test("Eine Übung als Hausaufgabe: eine Zuweisung (Anzahl Standard 6); freigeben wie bisher", async () => {
  const { json, k5a } = world();
  const hw = await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [k5a], dueDate: "2030-01-08" });
  assert.equal(hw.assignmentIds.length, 1);
  assert.equal(hw.groupIds.length, 0);
  const [assignment] = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.equal(assignment.count, 6);
  assert.equal(assignment.groupId, undefined);
  const rel = await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a", "c"] }, mode: "release", classIds: [k5a] });
  assert.equal(rel.released, 2);
  assert.deepEqual(rel.undo, { released: [{ classId: k5a, blockIds: ["a", "c"] }] });
});

test("Hausaufgabe mit Anzahl-Regel wie im Plan (mindestens / Kind wählt) und Termin je Klasse", async () => {
  const { db, req, json, k5a, k6b } = world();
  // eine Übung, mindestens 6; 6b hat einen anderen Physiktag
  const one = await json<DistributeResult>("t", "POST", "/api/assign/distribute", {
    target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [k5a, k6b], dueDate: "2030-01-08", dueDates: { [k6b]: "2030-01-09" }, count: 6, countBy: "min",
  });
  assert.equal(one.taskCount, 6);
  const rows = all<{ class_id: string; due_date: string; count: number; options_json: string | null }>(db, "SELECT class_id, due_date, count, options_json FROM assignments WHERE id IN (?, ?)", ...one.assignmentIds);
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.class_id, [r.due_date, r.count, r.options_json]])), {
    [k5a]: ["2030-01-08", 6, '{"countBy":"min"}'], [k6b]: ["2030-01-09", 6, '{"countBy":"min"}'],
  });
  let [mine] = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.equal(mine.countBy, "min");
  assert.equal(mine.solved, undefined, "noch nicht geübt");
  await done(req, { blockId: "a", assignmentId: mine.id, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "second" }] });
  [mine] = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.deepEqual([mine.done, mine.solved], [false, 3], "3 von mindestens 6: noch offen");
  await done(req, { blockId: "a", assignmentId: mine.id, items: Array.from({ length: 3 }, () => ({ level: 1, outcome: "first" })) });
  [mine] = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.deepEqual([mine.done, mine.solved], [true, 6], "mindestens 6 geschafft");

  // mehrere Übungen, Kind wählt: Teile mit Vorschlag 6 und countBy child; Termin je Klasse an der Gruppe
  const many = await json<DistributeResult>("t", "POST", "/api/assign/distribute", {
    target: { type: "blocks", blockIds: ["a", "b"] }, mode: "homework", classIds: [k5a, k6b], dueDate: "2030-01-15", dueDates: { [k6b]: "2030-01-16" }, count: 10, countBy: "child",
  });
  const groups = all<{ id: string; class_id: string; due_date: string }>(db, "SELECT id, class_id, due_date FROM assignment_groups WHERE id IN (?, ?)", ...many.groupIds);
  assert.deepEqual(Object.fromEntries(groups.map((g) => [g.class_id, g.due_date])), { [k5a]: "2030-01-15", [k6b]: "2030-01-16" });
  const [group] = await json<StudentGroup[]>("s", "GET", "/api/groups");
  assert.deepEqual(group.parts.map((p) => [p.count, p.countBy, p.done]), [[6, "child", false], [6, "child", false]]);
  assert.equal(all(db, "SELECT 1 FROM assignments WHERE group_id IS NOT NULL AND due_date = '2030-01-16'").length, 2, "Teile mit dem Termin ihrer Klasse");

  // ohne countBy wie bisher (genau count, ohne Einstellungen); „teacher“ ebenso
  const plain = await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["c"] }, mode: "homework", classIds: [k5a], dueDate: "2030-01-20", count: 4, countBy: "teacher" });
  assert.deepEqual({ ...get<object>(db, "SELECT count, options_json, due_date FROM assignments WHERE id = ?", plain.assignmentIds[0]) }, { count: 4, options_json: null, due_date: "2030-01-20" });

  // Prüfungen
  const bad = (body: Record<string, unknown>) => req("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [k5a], dueDate: "2030-01-08", ...body });
  assert.equal((await bad({ countBy: "viele" })).status, 400);
  assert.equal((await bad({ dueDates: { [k6b]: "2030-01-09" } })).status, 400, "nur gewählte Klassen");
  assert.equal((await bad({ dueDates: { [k5a]: "9.1.2030" } })).status, 400);
  assert.equal((await bad({ dueDates: [k5a] })).status, 400);
});

test("Aufgabenserie freigeben (freiwillig, ohne To-do) und als Hausaufgabe; Stand je Klasse; zurücknehmen", async () => {
  const { db, req, json, k5a, ids } = world();
  const made = await json<AssignResult>("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["a", "b"], title: "Serie", perBlock: 1, mode: "fixed", level: 1, dueDate: null });
  const worksheetId = made.worksheetId!;
  assert.equal((await req("s", "GET", `/api/worksheets/${worksheetId}`)).status, 404, "noch nicht sichtbar");

  const rel = await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId }, mode: "release", classIds: [k5a] });
  assert.equal(rel.released, 1);
  assert.deepEqual(rel.undo, { releasedItems: [{ classId: k5a, type: "series", id: worksheetId }] });
  const series = await json<ClassSeries[]>("s", "GET", "/api/my-series");
  assert.deepEqual(series.map((item) => [item.worksheet.title, item.worksheet.count]), [["Serie", 2]]);
  assert.deepEqual(await json<StudentAssignment[]>("s", "GET", "/api/assignments"), [], "kein To-do");
  assert.equal((await req("s", "GET", `/api/worksheets/${worksheetId}`)).status, 200);
  const items = [{ blockId: "a", level: 1, outcome: "first" }, { blockId: "b", level: 1, outcome: "second" }];
  assert.equal((await req("s", "POST", "/api/results", { kind: "worksheet", worksheetId, level: 1, items })).status, 200, "freiwillig üben speichert");
  assert.equal((await req("s6", "GET", `/api/worksheets/${worksheetId}`)).status, 404);
  assert.equal((await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId }, mode: "release", classIds: [k5a] })).released, 0, "schon frei");

  const hw = await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId }, mode: "homework", classIds: [k5a], dueDate: "2030-01-09", note: "Bis Freitag" });
  assert.equal(hw.assignmentIds.length, 1);
  assert.equal(hw.taskCount, 2);
  const [todo] = await json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.equal(todo.kind, "worksheet");
  assert.equal(todo.note, "Bis Freitag");

  const usage = await json<OwnUsage>("t", "GET", "/api/assign/usage?today=2030-01-01");
  assert.ok(usage.series[worksheetId].every((use) => typeof use.at === "string"));
  assert.deepEqual(usage.series[worksheetId].map(({ at: _at, ...use }) => use), [{ classId: k5a, released: true, homework: { due: "2030-01-09", open: true } }]);

  // fremde Serie: unsichtbar; nur Einsicht: nicht zurücknehmen
  assert.equal((await req("other", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId }, mode: "release", classIds: [k5a] })).status, 404, "fremde Serie ist unsichtbar");
  const revoked = await json<{ removed: number; undo: AssignUndo }>("t", "POST", "/api/assign/revoke", { classId: k5a, worksheetId });
  assert.equal(revoked.removed, 1);
  assert.deepEqual(await json<ClassSeries[]>("s", "GET", "/api/my-series"), []);
  assert.equal((await req("t", "POST", "/api/assign/undo", revoked.undo)).status, 200);
  assert.equal((await json<ClassSeries[]>("s", "GET", "/api/my-series")).length, 1, "wiederhergestellt");
  assert.equal((await req("t", "POST", "/api/assign/undo", rel.undo)).status, 200);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM worksheet_releases")!.n, 0);
  assert.ok(get(db, "SELECT 1 FROM results WHERE user_id = ? AND worksheet_id = ?", ids.s, worksheetId));
});

test("Trainingsplan mit Aufgabenserie: freigeben, als Hausaufgabe (jeder Eintrag erledigt), Rückgängig", async () => {
  const { db, req, json, k5a } = world();
  const made = await json<AssignResult>("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["c"], title: "Runden-Serie", perBlock: 2, mode: "fixed", level: 1, dueDate: null });
  const worksheetId = made.worksheetId!;
  const plan = {
    slug: "ka1-5a", title: "Klassenarbeit 1", published: false,
    sections: [
      { title: "Daten", items: [{ text: "Daten lesen", blockIds: ["a", "b"], count: 4 }, { text: "Übung a", blockIds: ["a"] }] },
      { title: "Runden", items: [{ text: "Runden-Serie", blockIds: [], worksheetId }] },
    ],
  };
  // fremde Serie im Plan: abgelehnt
  const foreign = await req("other", "POST", "/api/sheets", { ...plan, slug: "fremd" });
  assert.equal(foreign.status, 400);
  const created = await json<PracticeSheet>("t", "POST", "/api/sheets", plan);
  assert.equal(created.sections[1].items[0].worksheetTitle, "Runden-Serie");
  assert.equal(created.sections[1].items[0].worksheetCount, 2);
  assert.equal(created.sections[0].items[0].count, 4);

  const rel = await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: created.id }, mode: "release", classIds: [k5a] });
  assert.equal(rel.released, 1);
  const [shared] = await json<ClassSheet[]>("s", "GET", "/api/my-sheets");
  assert.equal(shared.sheet.sections[1].items[0].worksheetId, worksheetId);
  assert.equal(shared.sheet.sections[1].items[0].worksheetTitle, "Runden-Serie");
  assert.deepEqual(shared.sheet.sections[1].items[0].worksheetBlocks, ["c", "c"], "Übung je Aufgabe, für die Schwerter");
  assert.equal(created.sections[1].items[0].worksheetBlocks, undefined, "Lehrkraft bekommt sie nicht");
  assert.equal((await req("s", "GET", `/api/worksheets/${worksheetId}`)).status, 200, "Serie im freigegebenen Plan darf geöffnet werden");
  const publicSheet = await req("s", "GET", "/api/sheets/public/ka1-5a");
  assert.equal(publicSheet.status, 404, "unveröffentlicht");

  const hw = await json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: created.id }, mode: "homework", classIds: [k5a], dueDate: "2030-01-10", count: 6 });
  assert.equal(hw.groupIds.length, 1);
  const group = await json<StudentGroup>("s", "GET", `/api/groups/${hw.groupIds[0]}`);
  assert.equal(group.kind, "plan");
  assert.equal(group.sheetId, created.id);
  assert.equal(group.title, "Klassenarbeit 1");
  assert.deepEqual(group.parts.map((p) => [p.kind, p.blockId ?? p.worksheetId, p.count]), [["block", "a", 6], ["block", "b", 4], ["worksheet", worksheetId, 2]], "a doppelt → größere Anzahl");
  assert.equal(hw.taskCount, 12);

  await done(req, { blockId: "a", assignmentId: group.parts[0].assignmentId });
  await done(req, { blockId: "b", assignmentId: group.parts[1].assignmentId });
  assert.equal((await json<StudentGroup>("s", "GET", `/api/groups/${group.id}`)).done, false, "Serie fehlt noch");
  const items = [{ blockId: "c", level: 1, outcome: "first" }, { blockId: "c", level: 1, outcome: "first" }];
  assert.equal((await req("s", "POST", "/api/results", { kind: "worksheet", worksheetId, level: 1, assignmentId: group.parts[2].assignmentId, items })).status, 200);
  assert.equal((await json<StudentGroup>("s", "GET", `/api/groups/${group.id}`)).done, true);

  const usage = await json<OwnUsage>("t", "GET", "/api/assign/usage?today=2030-01-01");
  assert.ok(usage.plans[created.id].every((use) => typeof use.at === "string"));
  assert.deepEqual(usage.plans[created.id].map(({ at: _at, ...use }) => use), [{ classId: k5a, released: true, homework: { due: "2030-01-10", open: true } }]);

  assert.equal((await req("t", "POST", "/api/assign/undo", { ...hw.undo, ...rel.undo })).status, 200);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignment_groups")!.n, 0);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM sheet_classes")!.n, 0);

  // Prüfungen
  const base = { mode: "homework", classIds: [k5a], dueDate: "2030-01-10" };
  assert.equal((await req("t", "POST", "/api/assign/distribute", { ...base, target: { type: "plan", sheetId: "gibts-nicht" } })).status, 404);
  assert.equal((await req("t", "POST", "/api/assign/distribute", { ...base, target: { type: "plan" } })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign/distribute", { ...base, target: { type: "blocks", blockIds: ["a"] }, count: 2 })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign/distribute", { ...base, mode: "später", target: { type: "blocks", blockIds: ["a"] } })).status, 400);
  assert.equal((await req("t", "POST", "/api/assign/distribute", { ...base, classIds: [], target: { type: "blocks", blockIds: ["a"] } })).status, 400);
  assert.equal((await req("s", "POST", "/api/assign/distribute", { ...base, target: { type: "blocks", blockIds: ["a"] } })).status, 403);
});

test("Migration 11: Gruppen und Serien-Freigaben kommen dazu, Zuweisungen bleiben", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v10-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 10 });
  const { user } = provisionUser(db, { sub: "x", name: "Lehrer", roles: ["Lehrer"], groups: { "1": { id: 1, uuid: "u", act: "klasse.5a", name: "Klasse 5a" } } }, options);
  const classId = get<{ id: string }>(db, "SELECT id FROM classes")!.id;
  run(db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_by, created_at) VALUES ('alt', ?, 'block', 'a', 1, 6, ?, 'x')", classId, user.id);
  const before = all(db, "SELECT * FROM assignments");
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.ok(get(db, "SELECT name FROM sqlite_master WHERE name = 'assignment_groups'"));
  assert.ok(get(db, "SELECT name FROM sqlite_master WHERE name = 'worksheet_releases'"));
  assert.deepEqual(all(db, "SELECT * FROM assignments").map((row) => {
    const { group_id, options_json, audience, ...rest } = row as { group_id: unknown; options_json: unknown; audience: unknown };
    assert.equal(group_id, null);
    assert.equal(options_json, null, "Migration 13: Einstellungen leer = wie bisher");
    assert.equal(audience, "class", "Migration 22: ganze Klasse = wie bisher");
    return rest;
  }), before.map((row) => ({ ...(row as object) })));
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
