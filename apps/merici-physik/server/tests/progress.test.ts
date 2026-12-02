// Tests: Fortschritt aus den gespeicherten Runden – „geschafft“ je Zeile freigegebener Trainingspläne (entry_key,
// Schema 14, ältere Runden abgeleitet), Übersicht je Plan/Serie und Klasse (Kinder × Zeilen bzw. Aufgaben), Runden je
// Zelle, Pläne/Serien der Klasse und Rechte – npx tsx --test server/tests/progress.test.ts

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
import type { Level, Task } from "../../src/content/types.ts";
import {
  planEntryKey, planRows,
  type ClassProgress, type ClassSheet, type DistributeResult, type ItemOverview, type PracticeSheet, type RunDetail, type Worksheet,
} from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Natürliche Zahlen", sections: [
      { number: "1.1", title: "Daten", blocks: [block("a"), block("b")] },
      { number: "1.2", title: "Runden", blocks: [block("c"), block("d"), block("e")] },
    ] },
  ],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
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
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6b = { "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g5a, ...g6b }),
    other: mk("o", "Andere", true, g5a),
    s: mk("s", "Anna", false, g5a),
    s2: mk("s2", "Ben", false, g5a),
    s6: mk("s6", "Kind 6b", false, g6b),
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

const items = (n: number, level: Level = 2, blockId?: string) => Array.from({ length: n }, () => ({ level, outcome: "first", ...(blockId ? { blockId } : {}) }));

/** Serie + Plan mit vier Arten von Zeilen: eine Übung („mindestens 4“), gemischt, älterer Eintrag mit zwei Übungen, Serie */
async function setup(w: World) {
  const series = await w.json<Worksheet>("t", "POST", "/api/worksheets", {
    title: "Serie Runden", mode: "fixed", slug: null, published: false,
    marks: [{ at: 1, kind: "head", text: "Teil 2" }],
    items: [{ blockId: "c", level: 1, task: makeTask("c", 1) }, { blockId: "d", level: 2, task: makeTask("d", 2) }],
  });
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", {
    slug: "fit-runden", title: "Fit fürs Runden", published: false,
    rules: { countBy: "child", count: 6, levelBy: "child", startLevel: 2 },
    sections: [
      { title: "Daten", items: [
        { text: "Übung a", blockIds: ["a"], countBy: "min", count: 4 },
        { text: "Alles aus 1.1", blockIds: ["a", "b"], mix: true },
      ] },
      { title: "Runden", items: [
        { kind: "note", text: "Erst Buch S. 36" },
        { text: "Ich kann runden", blockIds: ["c", "d"] },
        { text: "Serie", blockIds: [], worksheetId: series.id },
      ] },
    ],
  });
  assert.ok(plan.id, JSON.stringify(plan));
  const release = await w.req("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "release", classIds: [w.k5a] });
  assert.equal(release.status, 201);
  const keys = planRows(plan.sections).map((row) => row.key);
  assert.deepEqual(keys, ["a", "a,b", "c", "d", `serie:${series.id}`]);
  return { series, plan, keys };
}

const result = (w: World, who: "s" | "s2" | "s6", body: Record<string, unknown>) => w.req(who, "POST", "/api/results", { kind: "block", level: 2, ...body });

test("Migration 14: entry_key kommt dazu, Runden bleiben", () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "mm-m14-")), "db.sqlite");
  let db = openDatabase(file, { targetVersion: 13 });
  db.prepare("INSERT INTO users (id, name, role, origin, created_at) VALUES ('u', 'Kind', 'student', 'demo', 'x')").run();
  db.prepare("INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, sheet_id) VALUES ('u', 'block', 'a', 1, 3, 4, 75, 'x', 'p1')").run();
  const before = all(db, "SELECT id, user_id, block_id, sheet_id, score FROM results");
  assert.equal((db.prepare("PRAGMA table_info(results)").all() as { name: string }[]).some((c) => c.name === "entry_key"), false);
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.deepEqual(all(db, "SELECT id, user_id, block_id, sheet_id, score FROM results"), before);
  assert.equal(get<{ entry_key: string | null }>(db, "SELECT entry_key FROM results")!.entry_key, null);
  db.close();
});

test("Freigegebener Plan: „geschafft“ je Zeile aus den Runden des Kindes (Schlüssel geprüft, ältere Runden abgeleitet)", async () => {
  const w = world();
  const { plan, series, keys } = await setup(w);
  const mine = async () => (await w.json<PracticeSheet>("s", "GET", `/api/my-sheets/${plan.id}`)).entryProgress ?? {};
  assert.deepEqual(await mine(), {}, "noch nichts geübt");

  // eine Übung, „mindestens 4“: 3 Aufgaben → begonnen, dann 3 weitere → geschafft
  assert.equal((await result(w, "s", { blockId: "a", sheetId: plan.id, entryKey: "a", items: items(3) })).status, 200);
  assert.equal((await mine()).a.tasks, 3);
  await result(w, "s", { blockId: "a", sheetId: plan.id, entryKey: "a", items: items(3, 3) });
  const a = (await mine()).a;
  assert.deepEqual({ rounds: a.rounds, tasks: a.tasks, level: a.level }, { rounds: 2, tasks: 6, level: 3 });

  // gemischt: Aufgaben tragen ihre Übung
  await result(w, "s", { blockId: "a", mix: ["a", "b"], title: "Alles aus 1.1", sheetId: plan.id, entryKey: "a,b", items: [...items(2, 2, "a"), ...items(1, 2, "b")] });
  // älterer Eintrag mit zwei Übungen: je Übung eine Zeile
  await result(w, "s", { blockId: "d", sheetId: plan.id, entryKey: "d", items: items(6) });
  // Serie im Plan: sheet_id und Zeile an der Runde
  await result(w, "s", { kind: "worksheet", worksheetId: series.id, sheetId: plan.id, entryKey: `serie:${series.id}`, items: items(2, 1, "c") });
  const progress = await mine();
  assert.deepEqual(Object.keys(progress).sort(), ["a", "a,b", "d", `serie:${series.id}`].sort());
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE sheet_id = ? AND entry_key IS NOT NULL", plan.id)!.n, 5);

  // falsche Schlüssel werden nicht gespeichert (Runde zählt trotzdem als freies Üben)
  for (const body of [
    { blockId: "c", entryKey: "d" },
    { blockId: "c", entryKey: "gibt-es-nicht" },
    { blockId: "a", entryKey: "a,b" },
    { blockId: "a", mix: ["a", "b"], entryKey: "a", items: items(2, 2, "a") },
  ]) {
    assert.equal((await result(w, "s2", { sheetId: plan.id, items: items(3), ...body })).status, 200);
  }
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND entry_key IS NOT NULL", w.ids.s2)!.n, 0);
  // Serie ohne passende Zeile: keine sheet_id (bleibt freigegebene Serie)
  await result(w, "s2", { kind: "worksheet", worksheetId: series.id, sheetId: plan.id, entryKey: "c", items: items(2, 1, "c") });
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND kind = 'worksheet' AND sheet_id IS NOT NULL", w.ids.s2)!.n, 0);

  // ältere Runde ohne Schlüssel (vor Schema 14): aus der Übung abgeleitet
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, sheet_id) VALUES (?, 'block', 'c', 1, 6, 6, 100, '2026-01-01T00:00:00.000Z', ?, ?)", w.ids.s, JSON.stringify(items(6, 1)), plan.id);
  assert.equal((await mine()).c.rounds, 1);

  // Liste „Zum Üben“ trägt den Stand mit; andere Kinder sehen nur ihren eigenen
  const list = await w.json<ClassSheet[]>("s", "GET", "/api/my-sheets");
  assert.equal(Object.keys(list.find((item) => item.sheet.id === plan.id)!.sheet.entryProgress ?? {}).length, 5);
  // Runden mit unpassendem Schlüssel: Zeile aus Übung bzw. gemischten Aufgaben abgeleitet
  assert.deepEqual(Object.keys((await w.json<PracticeSheet>("s2", "GET", `/api/my-sheets/${plan.id}`)).entryProgress ?? {}).sort(), ["a", "a,b", "c"]);
  assert.equal((await w.req("s6", "GET", `/api/my-sheets/${plan.id}`)).status, 404, "andere Klasse");
  assert.equal(keys.length, 5);
});

test("Übersicht je Plan: Kinder × Zeilen mit geschafft/begonnen, Freigabe und Hausaufgabe zählen, Runden je Zelle", async () => {
  const w = world();
  const { plan, series } = await setup(w);
  await result(w, "s", { blockId: "a", sheetId: plan.id, entryKey: "a", items: items(3) });
  await result(w, "s2", { blockId: "a", sheetId: plan.id, entryKey: "a", items: items(4) });
  await result(w, "s", { kind: "worksheet", worksheetId: series.id, sheetId: plan.id, entryKey: `serie:${series.id}`, items: items(2, 1, "c") });
  // Kind aus 6b übt denselben Plan nicht (nicht freigegeben) – und zählt in 5a nie
  await result(w, "s6", { blockId: "a", sheetId: plan.id, entryKey: "a", items: items(6) });

  // derselbe Plan als Hausaufgabe: Runde über den Teil „c“ zählt in der Zeile „c“
  const hw = await w.json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2030-01-10" });
  const partC = get<{ id: string }>(w.db, "SELECT id FROM assignments WHERE group_id = ? AND block_id = 'c'", hw.groupIds[0])!;
  const partMix = get<{ id: string }>(w.db, "SELECT id FROM assignments WHERE group_id = ? AND options_json LIKE '%\"mix\"%'", hw.groupIds[0])!;
  await result(w, "s2", { blockId: "c", assignmentId: partC.id, items: items(6) });
  await result(w, "s2", { blockId: "a", mix: ["a", "b"], assignmentId: partMix.id, items: [...items(3, 2, "a"), ...items(3, 2, "b")] });

  const overview = await w.json<ItemOverview>("t", "GET", `/api/classes/${w.k5a}/plans/${plan.id}/overview?today=2030-01-01`);
  assert.equal(overview.kind, "plan");
  assert.equal(overview.title, "Fit fürs Runden");
  assert.equal(overview.released, true);
  assert.deepEqual(overview.homework, { due: "2030-01-10", open: true });
  assert.deepEqual(overview.students.map((s) => s.name), ["Anna", "Ben"]);
  assert.deepEqual(overview.columns.map((c) => [c.key, c.kind, c.section]), [
    ["a", "block", "Daten"], ["a,b", "mix", "Daten"], ["c", "block", "Runden"], ["d", "block", "Runden"], [`serie:${series.id}`, "series", "Runden"],
  ]);
  assert.equal(overview.columns[2].title, "Übung c", "ältere Einträge: je Übung ihr Titel");
  assert.deepEqual(overview.columns[0].rules, { countBy: "min", count: 4, levelBy: "child", startLevel: 2 });
  const anna = overview.cells[w.ids.s];
  const ben = overview.cells[w.ids.s2];
  assert.equal(anna.a.done, false, "3 von mindestens 4");
  assert.equal(anna.a.tasks, 3);
  assert.equal(ben.a.done, true);
  assert.equal(anna[`serie:${series.id}`].done, true);
  assert.equal(ben.c.done, true, "Hausaufgabe zählt in derselben Zeile");
  assert.equal(ben["a,b"].tasks, 6);
  assert.equal(overview.cells[w.ids.s6], undefined, "nur Kinder der Klasse");
  // Lernstand je Kind und Zeile (Übung des Eintrags; gemischt = zusammengefasst, Stufen nach derselben Regel; Serie = keiner)
  assert.ok(overview.stand, "Plan-Übersicht trägt den Lernstand");
  const standAnna = overview.stand![w.ids.s];
  assert.ok(["sicher", "weg", "hilfe", "offen"].includes(standAnna.a.status));
  assert.notEqual(standAnna.a.status, "offen", "Anna hat Übung a geübt");
  assert.ok(standAnna.a.levels.length > 0, "Eintrag mit einer Übung: Stufen der Übung");
  const mixed = overview.stand![w.ids.s2]["a,b"];
  assert.ok(mixed.levels.length > 0 && mixed.count, "gemischt: zusammengefasste Stufenpunkte mit Zählung je Stufe");
  for (const level of mixed.sure) assert.ok(mixed.levels.includes(level), "sichere Stufe gehört zu den Stufen");
  if (mixed.status !== "sicher") assert.ok(mixed.sure.length < mixed.levels.length || mixed.status === "weg", "nicht sicher → nicht alle Stufen sicher");
  assert.equal(overview.stand![w.ids.s2].d.status, "offen", "nicht geübt");
  assert.equal(standAnna[`serie:${series.id}`], undefined, "Serien-Zeile hat keinen Stand");
  assert.equal(overview.stand![w.ids.s6], undefined, "nur Kinder der Klasse");

  // Runden je Zelle (Protokoll wie im Lernstand)
  const runs = await w.json<RunDetail[]>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s2}/runs?planId=${plan.id}&entry=${encodeURIComponent("a,b")}`);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].items.length, 6);
  assert.equal((await w.json<RunDetail[]>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s}/runs?planId=${plan.id}&entry=a`)).length, 1);

  // Klassenseite nennt Pläne und Serien der Klasse
  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress?today=2030-01-01`);
  assert.deepEqual(progress.plans, [{ id: plan.id, title: "Fit fürs Runden", released: true, homework: { due: "2030-01-10", open: true } }]);
  assert.equal(progress.groups?.[0].sheetId, plan.id);
  assert.deepEqual(progress.series?.map((s) => [s.id, s.released, s.homework]), [[series.id, false, { due: "2030-01-10", open: true }]], "Serie als Teil der Hausaufgabe");
});

test("Übersicht je Plan/Serie: Rechte – nur Klassen mit Einsicht, nur Pläne/Serien der Klasse", async () => {
  const w = world();
  const { plan, series } = await setup(w);
  const url = `/api/classes/${w.k5a}/plans/${plan.id}/overview`;
  assert.equal((await w.req("other", "GET", url)).status, 403, "Mitglied ohne Freigabe");
  assert.equal((await w.req("s", "GET", url)).status, 403, "Kinder nie");
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k5a}/plans/gibt-es-nicht/overview`)).status, 404);
  // Plan der anderen Lehrkraft, der Klasse nicht freigegeben → 404; eigener Plan geht auch ohne Verteilung (leer)
  const foreign = await w.json<PracticeSheet>("other", "POST", "/api/sheets", { slug: "fremd", title: "Fremd", published: false, sections: [{ title: "", items: [{ text: "a", blockIds: ["a"] }] }] });
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k5a}/plans/${foreign.id}/overview`)).status, 404);
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k6b}/plans/${plan.id}/overview`)).status, 200, "eigener Plan");
  // Einsicht freigegeben (nur ansehen) → erlaubt
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, 'x')", w.k5a, w.ids.other, w.ids.t);
  assert.equal((await w.req("other", "GET", url)).status, 200);
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k5a}/students/${w.ids.s}/runs?planId=${plan.id}&entry=a`)).status, 200);
  // Serie: der Klasse nicht einzeln verteilt, aber im freigegebenen Plan → sichtbar; fremde Serie in fremder Klasse nicht
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k5a}/series/${series.id}/overview`)).status, 200);
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k6b}/series/${series.id}/overview`)).status, 404);
});

test("Übersicht je Serie: Kinder × Aufgaben aus der letzten Runde", async () => {
  const w = world();
  const { series } = await setup(w);
  await w.req("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: series.id }, mode: "homework", classIds: [w.k5a], dueDate: null });
  const assignment = get<{ id: string }>(w.db, "SELECT id FROM assignments WHERE worksheet_id = ?", series.id)!;
  await result(w, "s", { kind: "worksheet", worksheetId: series.id, assignmentId: assignment.id, items: [{ level: 1, outcome: "failed", blockId: "c" }, { level: 2, outcome: "first", blockId: "d" }] });
  await result(w, "s", { kind: "worksheet", worksheetId: series.id, assignmentId: assignment.id, items: [{ level: 1, outcome: "second", blockId: "c" }, { level: 2, outcome: "first", blockId: "d" }] });
  const overview = await w.json<ItemOverview>("t", "GET", `/api/classes/${w.k5a}/series/${series.id}/overview`);
  assert.equal(overview.kind, "series");
  assert.deepEqual(overview.columns.map((c) => [c.key, c.title, c.section]), [["0", "Übung c", ""], ["1", "Übung d", "Teil 2"]]);
  assert.deepEqual(overview.cells[w.ids.s]["0"].outcome, "second", "letzte Runde");
  assert.equal(overview.rounds?.[w.ids.s].rounds, 2);
  assert.equal(overview.cells[w.ids.s2], undefined);
  assert.deepEqual(overview.homework, { due: null, open: true });
  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  assert.deepEqual(progress.series?.map((s) => s.id), [series.id]);
});

test("planEntryKey/planRows: Hinweise ohne Zeile, nicht fertige Übungen fallen heraus", () => {
  const sections = [{ title: "", items: [
    { kind: "note" as const, text: "x", blockIds: [] },
    { text: "zwei", blockIds: ["a", "nicht-fertig"] },
    { text: "Serie", blockIds: [], worksheetId: "w1" },
  ] }];
  assert.deepEqual(planRows(sections, (id) => id !== "nicht-fertig").map((row) => row.key), ["a", "serie:w1"]);
  assert.deepEqual(planRows(sections).map((row) => row.key), ["a", "nicht-fertig", "serie:w1"]);
  assert.equal(planEntryKey({ blockIds: ["a", "b"] }, null), "a,b");
});

test("Lernstand je Stufe: Aufgaben nach ihrer Stufe (auch bei Stufenwechsel), gemischte Runden je Übung, ohne twin, ältere Runden ohne items_json", async () => {
  const w = world();
  // Stufenwechsel in einer Runde: 2 × leicht gelöst, dann mittel: 1 im 2. Versuch, 1 nicht gelöst
  assert.equal((await result(w, "s", { blockId: "a", level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 2, outcome: "second" }, { level: 2, outcome: "failed" }] })).status, 200);
  // ähnliche Aufgabe (twin) zählt nicht
  await result(w, "s", { blockId: "a", level: 2, items: [{ level: 2, outcome: "failed" }, { level: 2, outcome: "first", twin: true }] });
  // gemischte Runde: je Aufgabe ihre Übung
  await result(w, "s", { blockId: "a", mix: ["a", "b"], title: "gemischt", items: [{ level: 3, outcome: "first", blockId: "a" }, { level: 1, outcome: "failed", blockId: "b" }] });
  // direkt gespeichert: twin in items_json (ältere Clients) und Runde ganz ohne items_json
  run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'a', 3, 1, 2, 50, 'x', ?)", w.ids.s, JSON.stringify([{ level: 3, outcome: "failed" }, { level: 3, outcome: "first", twin: true }]));
  run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'a', 1, 3, 4, 70, 'x', NULL)", w.ids.s);
  run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'a', 1, 0, 1, 0, 'x', 'kaputt')", w.ids.s);

  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  const a = progress.progress[w.ids.s].find((p) => p.blockId === "a")!;
  assert.deepEqual(a.byLevel, { 1: { tasks: 6, solvedWithout: 5 }, 2: { tasks: 3, solvedWithout: 1 }, 3: { tasks: 2, solvedWithout: 1 } });
  assert.deepEqual(progress.progress[w.ids.s].find((p) => p.blockId === "b")!.byLevel, { 1: { tasks: 1, solvedWithout: 0 } });
  assert.equal(progress.progress[w.ids.s2], undefined, "ohne Runden kein Eintrag");
  // Kinder sehen es nie: eigener Stand ohne byLevel, Klassen-Übersicht gesperrt
  const own = await w.json<{ blockId: string; byLevel?: unknown }[]>("s", "GET", "/api/progress");
  assert.ok(own.every((p) => p.byLevel === undefined));
  assert.equal((await w.req("s", "GET", `/api/classes/${w.k5a}/progress`)).status, 403);
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k5a}/progress`)).status, 403, "Mitglied ohne Einsicht");
});

test("Lernstand: verteilte Übungen (Hausaufgabe, freigegebener Plan samt Serie) stehen unter distributed", async () => {
  const w = world();
  let progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  assert.deepEqual(progress.distributed, [], "noch nichts verteilt");
  await setup(w); // Plan mit a, b, c, d und Serie (c, d) freigegeben
  progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  assert.deepEqual([...(progress.distributed ?? [])].sort(), ["a", "b", "c", "d"]);
  await w.req("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["e"] }, mode: "homework", classIds: [w.k6b], dueDate: null });
  progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  assert.ok(!progress.distributed?.includes("e"), "nur die eigene Klasse");
  assert.ok((await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k6b}/progress`)).distributed?.includes("e"));
});

test("GET /api/progress: sureLevel = höchste sichere Stufe nach der Lernstand-Regel (nicht die App-Meisterung)", async () => {
  const w = world();
  // eine starke Runde auf leicht: Stufe leicht sicher, die Übung als Ganzes (mittel/schwer) noch nicht
  const res = await w.req("s", "POST", "/api/results", { kind: "block", level: 1, blockId: "a", items: items(6, 1) });
  assert.equal(res.status, 200);
  assert.equal(((await res.json()) as { sureLevel?: number }).sureLevel, 1);
  const list = await w.json<{ blockId: string; sure?: boolean; sureLevel?: number }[]>("s", "GET", "/api/progress");
  const own = list.find((item) => item.blockId === "a")!;
  assert.equal(own.sureLevel, 1);
  assert.notEqual(own.sure, true);
});
