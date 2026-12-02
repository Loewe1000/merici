// Tests: Probearbeit – Routen /api/my-tests (Anlegen, Grenzen, Durchgänge, Autosave, Abgabe, Freigaben, fremdes Kind) und
// /api/results mit probe (Titel vom Server, kein Protokoll, Lehrkraft-Ansicht nur mit Ergebnis)
// npx tsx --test server/tests/own-tests.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, nowIso, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { FREI_GESPERRT } from "@schule/kern/server/class-free-practice.ts";
import { OWN_TEST_MAX, OWN_TEST_MAX_RUNS, OWN_TEST_ROUND_TITLE, type NewOwnTest, type OwnTest, type OwnTestItem, type OwnTestSummary } from "@schule/kern/src/shared/own-tests.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { RunDetail } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y" } });
const buch = (grade: number, chapters: { number: string; blocks: string[] }[]) => ({
  grade,
  chapters: chapters.map((ch) => ({ number: ch.number, title: `Kapitel ${ch.number}`, sections: [{ number: `${ch.number}.1`, title: "Abschnitt", blocks: ch.blocks.map(block) }] })),
});
// Buch 6: Kapitel 1 (a6, b6), Kapitel 2 (c6)
const catalog = buildCatalog([buch(6, [{ number: "1", blocks: ["a6", "b6"] }, { number: "2", blocks: ["c6"] }])], () => ({ levels: [1, 2] as Level[] }));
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

type Who = "t" | "s" | "s2";

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask });
  const g6 = { "1": { id: 1, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g6 }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Kind Eins", false), s2: mk("s2", "Kind Zwei", false) } as Record<Who, string>;
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<Who, string>;
  const req = (who: Who, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: Who, method: string, p: string, body?: unknown) => (await req(who, method, p, body)).json() as Promise<T>;
  const k6 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k6);
  return { db, req, json, ids, k6 };
}

const item = (blockId: string, level: 1 | 2 | 3 = 1): OwnTestItem => ({ blockId, level, task: { key: `${blockId}-${level}`, steps: [] } });
const items = (n: number, blockId = "a6") => Array.from({ length: n }, () => item(blockId));
const sections = { source: { kind: "sections" as const, sectionIds: ["6-1.1"] }, count: 6 as const, difficulty: "arbeit" as const };
const newTest = (over: Partial<NewOwnTest> = {}): NewOwnTest => ({ title: "Meine Arbeit", spec: sections, items: items(6), ...over });
const empty = (n: number) => Array.from({ length: n }, () => [] as unknown[]);

test("Anlegen mit erstem Durchgang, Liste, Lesen, Umbenennen, Löschen", async () => {
  const w = world();
  const made = await w.json<OwnTest>("s", "POST", "/api/my-tests", newTest());
  assert.equal(made.title, "Meine Arbeit");
  assert.equal(made.runs.length, 1);
  assert.equal(made.runs[0].phase, "running");
  assert.equal(made.runs[0].repeat, false);
  assert.equal(made.runs[0].items.length, 6);
  assert.equal(made.runs[0].answers.length, 6);

  const list = await w.json<{ tests: OwnTestSummary[] }>("s", "GET", "/api/my-tests");
  assert.equal(list.tests.length, 1);
  assert.deepEqual(list.tests[0].running && { answered: list.tests[0].running.answered, total: list.tests[0].running.total }, { answered: 0, total: 6 });
  assert.deepEqual(list.tests[0].results, []);

  assert.equal((await w.json<OwnTest>("s", "GET", `/api/my-tests/${made.id}`)).runs[0].id, made.runs[0].id);
  const renamed = await w.json<OwnTest>("s", "PATCH", `/api/my-tests/${made.id}`, { title: "  Neu   benannt " });
  assert.equal(renamed.title, "Neu benannt");
  assert.equal((await w.req("s", "PATCH", `/api/my-tests/${made.id}`, { title: "" })).status, 400);
  assert.equal((await w.req("s", "PATCH", `/api/my-tests/${made.id}`, { title: "x".repeat(61) })).status, 400);

  assert.deepEqual(await w.json("s", "DELETE", `/api/my-tests/${made.id}`), { ok: true });
  assert.equal((await w.req("s", "GET", `/api/my-tests/${made.id}`)).status, 404);
});

test("nur Kinder; ungültige Eingaben", async () => {
  const w = world();
  assert.equal((await w.req("t", "GET", "/api/my-tests")).status, 403);
  assert.equal((await w.req("t", "POST", "/api/my-tests", newTest())).status, 403);
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ items: items(16) }))).status, 400, "mehr als 15 Aufgaben");
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ items: [] }))).status, 400);
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ spec: { ...sections, count: 7 as never } }))).status, 400, "Länge");
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ spec: { ...sections, difficulty: 4 as never } }))).status, 400, "Schwierigkeit");
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ items: [item("gibt-es-nicht")] }))).status, 400, "unbekannte Übung");
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ title: "" }))).status, 400);
  const huge = { blockId: "a6", level: 1, task: { text: "x".repeat(450_000) } };
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ items: [huge as never] }))).status, 413, "zu groß");
});

test("Grenze: höchstens 12 Probearbeiten, 409 mit Text", async () => {
  const w = world();
  for (let i = 0; i < OWN_TEST_MAX; i++) assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ title: `Arbeit ${i}` }))).status, 200);
  const res = await w.req("s", "POST", "/api/my-tests", newTest());
  assert.equal(res.status, 409);
  assert.equal(((await res.json()) as { error: string }).error, "Du hast schon 12 Probearbeiten. Lösche eine alte, dann ist Platz für eine neue.");
  assert.equal((await w.req("s2", "POST", "/api/my-tests", newTest())).status, 200, "pro Kind");
  const list = await w.json<{ tests: OwnTestSummary[] }>("s", "GET", "/api/my-tests");
  assert.equal(list.tests.length, OWN_TEST_MAX);
});

test("Durchgänge: laufender wird ersetzt, höchstens 5 bleiben, Autosave, Abgabe idempotent, danach 409", async () => {
  const w = world();
  const made = await w.json<OwnTest>("s", "POST", "/api/my-tests", newTest());
  const first = made.runs[0];

  // Autosave
  const answers = empty(6);
  answers[0] = [{ status: "ok" }];
  assert.deepEqual(await w.json("s", "PUT", `/api/my-tests/${made.id}/runs/${first.id}`, { answers }), { ok: true });
  assert.equal((await w.json<{ tests: OwnTestSummary[] }>("s", "GET", "/api/my-tests")).tests[0].running!.answered, 1);
  assert.equal((await w.req("s", "PUT", `/api/my-tests/${made.id}/runs/${first.id}`, { answers: empty(5) })).status, 400, "Antworten passen nicht zur Aufgabenzahl");

  // neuer Durchgang ersetzt den laufenden
  const second = await w.json<OwnTest>("s", "POST", `/api/my-tests/${made.id}/runs`, { items: items(6, "b6"), repeat: false });
  assert.equal(second.runs.length, 1);
  assert.notEqual(second.runs[0].id, first.id);
  assert.equal((await w.req("s", "PUT", `/api/my-tests/${made.id}/runs/${first.id}`, { answers })).status, 404, "alter Durchgang ist weg");

  // Abgabe: Form des Ergebnisses
  const run2 = second.runs[0];
  assert.equal((await w.req("s", "POST", `/api/my-tests/${made.id}/runs/${run2.id}/submit`, { answers: empty(6), correct: 7, total: 6 })).status, 400);
  assert.equal((await w.req("s", "POST", `/api/my-tests/${made.id}/runs/${run2.id}/submit`, { answers: empty(6), correct: 2, total: 5 })).status, 400);
  const done = await w.json<OwnTest>("s", "POST", `/api/my-tests/${made.id}/runs/${run2.id}/submit`, { answers: empty(6), correct: 4, total: 6 });
  assert.equal(done.runs[0].phase, "done");
  assert.equal(done.runs[0].correct, 4);
  assert.equal(done.runs[0].total, 6);
  assert.ok(done.runs[0].submittedAt);
  const again = await w.json<OwnTest>("s", "POST", `/api/my-tests/${made.id}/runs/${run2.id}/submit`, { answers: empty(6), correct: 1, total: 6 });
  assert.equal(again.runs[0].correct, 4, "zweites Abgeben: derselbe Stand");
  assert.equal(again.runs[0].submittedAt, done.runs[0].submittedAt);
  assert.equal((await w.req("s", "PUT", `/api/my-tests/${made.id}/runs/${run2.id}`, { answers: empty(6) })).status, 409, "Autosave nach Abgabe");

  const summary = (await w.json<{ tests: OwnTestSummary[] }>("s", "GET", "/api/my-tests")).tests[0];
  assert.equal(summary.running, null);
  assert.deepEqual(summary.results.map((r) => [r.correct, r.total, r.repeat]), [[4, 6, false]]);

  // „Gleiche Aufgaben nochmal“ mehrfach: höchstens 5 Durchgänge, älteste fallen weg
  let latest = again;
  for (let i = 0; i < 7; i++) {
    latest = await w.json<OwnTest>("s", "POST", `/api/my-tests/${made.id}/runs`, { items: items(6), repeat: true });
    const runId = latest.runs.at(-1)!.id;
    latest = await w.json<OwnTest>("s", "POST", `/api/my-tests/${made.id}/runs/${runId}/submit`, { answers: empty(6), correct: i % 7, total: 6 });
  }
  assert.equal(latest.runs.length, OWN_TEST_MAX_RUNS);
  assert.ok(latest.runs.every((r) => r.phase === "done" && r.repeat));
  assert.equal(latest.runs.at(-1)!.correct, 6);
});

test("Durchgang ohne Abgabe, älter als 30 Tage, wird beim Lesen entfernt", async () => {
  const w = world();
  const made = await w.json<OwnTest>("s", "POST", "/api/my-tests", newTest());
  const old = new Date(Date.now() - 31 * 86_400_000).toISOString();
  const runs = made.runs.map((r) => ({ ...r, startedAt: old }));
  run(w.db, "UPDATE own_tests SET runs_json = ? WHERE id = ?", JSON.stringify(runs), made.id);
  const read = await w.json<OwnTest>("s", "GET", `/api/my-tests/${made.id}`);
  assert.deepEqual(read.runs, []);
  assert.equal(JSON.parse(get<{ runs_json: string }>(w.db, "SELECT runs_json FROM own_tests WHERE id = ?", made.id)!.runs_json).length, 0, "auch gespeichert");
});

test("fremdes Kind: 404 bei Lesen, Ändern, Durchgängen, Löschen", async () => {
  const w = world();
  const made = await w.json<OwnTest>("s", "POST", "/api/my-tests", newTest());
  const rid = made.runs[0].id;
  assert.equal((await w.req("s2", "GET", `/api/my-tests/${made.id}`)).status, 404);
  assert.equal((await w.req("s2", "PATCH", `/api/my-tests/${made.id}`, { title: "Meins" })).status, 404);
  assert.equal((await w.req("s2", "POST", `/api/my-tests/${made.id}/runs`, { items: items(6), repeat: false })).status, 404);
  assert.equal((await w.req("s2", "PUT", `/api/my-tests/${made.id}/runs/${rid}`, { answers: empty(6) })).status, 404);
  assert.equal((await w.req("s2", "POST", `/api/my-tests/${made.id}/runs/${rid}/submit`, { answers: empty(6), correct: 0, total: 6 })).status, 404);
  assert.equal((await w.req("s2", "DELETE", `/api/my-tests/${made.id}`)).status, 404);
  assert.equal((await w.json<{ tests: OwnTestSummary[] }>("s2", "GET", "/api/my-tests")).tests.length, 0);
  assert.equal((await w.req("s", "GET", `/api/my-tests/${made.id}`)).status, 200, "unverändert da");
});

test("nicht freigegebene Übung 403 (Unterkapitel), Plan nur wenn freigegeben", async () => {
  const w = world();
  // Klasse 6a: nur Kapitel 6-1 frei
  assert.equal((await w.req("t", "PUT", `/api/classes/${w.k6}/free-practice`, { einstellung: { modus: "fruehere", kapitel: ["6-1"] } })).status, 200);
  const locked = await w.req("s", "POST", "/api/my-tests", newTest({ items: [item("a6"), item("c6")] }));
  assert.equal(locked.status, 403);
  assert.equal(((await locked.json()) as { error: string }).error, FREI_GESPERRT);
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ items: [item("a6"), item("b6")] }))).status, 200);

  // neuer Durchgang prüft die Freigabe ebenfalls
  const made = await w.json<OwnTest>("s", "POST", "/api/my-tests", newTest());
  assert.equal((await w.req("s", "POST", `/api/my-tests/${made.id}/runs`, { items: [item("c6")], repeat: false })).status, 403);

  // Plan: nicht freigegeben 403, freigegeben darf auch gesperrte Kapitel enthalten
  const plan = { source: { kind: "plan" as const, sheetId: "plan-1" }, count: 6 as const, difficulty: "arbeit" as const };
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ spec: plan, items: [item("c6")] }))).status, 403);
  run(w.db, "INSERT INTO sheet_classes (sheet_id, class_id, teacher_id, created_at) VALUES ('plan-1', ?, ?, ?)", w.k6, w.ids.t, nowIso());
  assert.equal((await w.req("s", "POST", "/api/my-tests", newTest({ spec: plan, items: [item("c6")] }))).status, 200);
});

test("results mit probe: Titel vom Server, kein Protokoll, keine Plan-/Hausaufgabenbindung, Lehrkraft sieht nur das Ergebnis", async () => {
  const w = world();
  run(w.db, "INSERT INTO sheet_classes (sheet_id, class_id, teacher_id, created_at) VALUES ('plan-1', ?, ?, ?)", w.k6, w.ids.t, nowIso());
  const outcomes = [{ level: 1, outcome: "first" }, { level: 1, outcome: "failed" }, { level: 1, outcome: "second" }];
  const log = outcomes.map(() => ({ task: { key: "k" }, steps: [] }));

  // gemischte Runde
  const mixed = await w.req("s", "POST", "/api/results", {
    kind: "block", blockId: "a6", mix: ["a6", "b6"], level: 1, title: "Irgendwas", probe: true, sheetId: "plan-1", log,
    items: [{ ...outcomes[0], blockId: "a6" }, { ...outcomes[1], blockId: "b6" }, { ...outcomes[2], blockId: "a6" }],
  });
  assert.equal(mixed.status, 200);
  // Runde aus nur einer Übung
  const single = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a6", level: 1, probe: true, items: outcomes, log });
  assert.equal(single.status, 200);

  const rows = w.db.prepare("SELECT title, log_json, sheet_id, assignment_id, entry_key, correct, total FROM results WHERE user_id = ? ORDER BY id").all(w.ids.s) as Record<string, unknown>[];
  assert.equal(rows.length, 2);
  for (const row of rows) {
    assert.equal(row.title, OWN_TEST_ROUND_TITLE);
    assert.equal(row.log_json, null);
    assert.equal(row.sheet_id, null);
    assert.equal(row.assignment_id, null);
    assert.equal(row.entry_key, null);
  }
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM block_states WHERE user_id = ? AND block_id = 'b6'", w.ids.s)!.n, 1, "Stand je Übung wird fortgeschrieben");

  // ohne probe bleibt alles wie bisher (Titel nur aus echten Eintragstexten)
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a6", level: 1, items: outcomes, log, title: "Probearbeit" })).status, 200);
  assert.equal(get<{ title: string | null }>(w.db, "SELECT title FROM results WHERE user_id = ? ORDER BY id DESC LIMIT 1", w.ids.s)!.title, null);

  // Freigabe gilt weiter: gesperrte Übung mit probe 403
  assert.equal((await w.req("t", "PUT", `/api/classes/${w.k6}/free-practice`, { einstellung: { modus: "fruehere", kapitel: ["6-1"] } })).status, 200);
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "c6", level: 1, probe: true, items: outcomes })).status, 403);
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "worksheet", worksheetId: "x", level: 1, probe: true, items: outcomes })).status, 400, "probe nur bei Block-Runden");

  // Lehrkraft-Ansicht: nur Ergebnis
  const runs = await w.json<RunDetail[]>("t", "GET", `/api/classes/${w.k6}/students/${w.ids.s}/runs`);
  const probes = runs.filter((r) => r.probe);
  assert.equal(probes.length, 2);
  for (const r of probes) {
    assert.equal(r.title, "Probearbeit");
    assert.deepEqual(r.items, []);
    assert.equal(r.log, null);
    assert.equal(r.total, 3);
  }
  assert.deepEqual(probes.map((r) => [r.correct, r.total]).sort(), [[2, 3], [2, 3]]);
  assert.equal(runs.filter((r) => !r.probe).every((r) => r.items.length > 0), true);
});
