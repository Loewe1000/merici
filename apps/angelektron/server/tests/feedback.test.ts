// Tests: Rückmeldung für Kinder (Schema 16) – Fehlerarten je Runde (mistakes_json), Verlauf je Übung, Wochenzeile,
// „gemeistert“ mit Zeitpunkt, ähnliche Aufgaben zählen nicht – npx tsx --test server/tests/feedback.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.ts";
import { buildCatalog, validateMistakes } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { BlockHistory, BlockProgress, ProgressSummary, StudentAssignment } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] }, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world(attemptLogDays = 365) {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, attemptLogDays }, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna", false), s2: mk("s2", "Ben", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  const anon = (p: string) => app.request(p);
  return { db, req, json, ids, k5a, anon };
}

type Outcome = "first" | "second" | "failed";
const items = (outcomes: Outcome[], level: Level = 2) => outcomes.map((outcome) => ({ level, outcome }));
const five = items(["first", "first", "second", "first", "first", "failed"]);
const spalte = { code: "spalte verrutscht", tag: "Spalte verrutscht", rule: "Fang rechts an.", n: 2, fixed: 1 };

test("Migration 16: mistakes_json und mastered_at kommen dazu (NULL), Runden und Stände bleiben", () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "mm-m16-")), "db.sqlite");
  let db = openDatabase(file, { targetVersion: 15 });
  db.prepare("INSERT INTO users (id, name, role, origin, created_at) VALUES ('u', 'Kind', 'student', 'demo', 'x')").run();
  db.prepare("INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at) VALUES ('u', 'block', 'a', 1, 3, 4, 75, 'x')").run();
  db.prepare("INSERT INTO block_states (user_id, block_id, level, streak, mastered, attempts, solved, best_score, sessions, last_practiced) VALUES ('u', 'a', 1, 0, 1, 4, 3, 75, 1, 'x')").run();
  const cols = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
  assert.equal(cols("results").includes("mistakes_json"), false);
  const plain = (rows: unknown[]) => rows.map((row) => ({ ...(row as Record<string, unknown>) }));
  const before = [plain(all(db, "SELECT * FROM results")), plain(all(db, "SELECT * FROM block_states"))];
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "45");
  assert.ok(cols("results").includes("mistakes_json") && cols("block_states").includes("mastered_at"));
  const strip = (rows: unknown[], key: string) => rows.map((row) => { const copy = { ...(row as Record<string, unknown>) }; assert.equal(copy[key], null); delete copy[key]; return copy; });
  assert.deepEqual(strip(all(db, "SELECT * FROM results"), "mistakes_json"), before[0]);
  assert.deepEqual(strip(all(db, "SELECT * FROM block_states"), "mastered_at"), before[1]);
  db.close();
  // zweimal öffnen ändert nichts
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "45");
  db.close();
});

test("Fehlerarten: Form und Länge geprüft, Ungültiges still weggelassen, häufigste zuerst", () => {
  assert.deepEqual(validateMistakes(undefined), []);
  assert.deepEqual(validateMistakes("x"), []);
  const many = Array.from({ length: 8 }, (_, i) => ({ code: "c" + i, tag: "T" + i, n: i + 1, fixed: 0 }));
  const kept = validateMistakes([...many, { code: "", tag: "x", n: 1 }, { code: "y", n: 0 }, { code: "z", n: 2, fixed: 3 }, { code: "c1", tag: "doppelt", n: 9 }, null]);
  assert.equal(kept.length, 5);
  assert.deepEqual(kept.map((m) => m.code), ["c7", "c6", "c5", "c4", "c3"]);
  assert.deepEqual(validateMistakes([{ code: "k", n: 1 }]), [{ code: "k", tag: "k", n: 1, fixed: 0 }], "tag fehlt → code");
  assert.deepEqual(validateMistakes([{ code: "k", tag: "K", n: 1, fixed: 0, rule: "x".repeat(301) }]), [{ code: "k", tag: "K", n: 1, fixed: 0 }], "zu lange Regel fällt weg");
});

test("POST /api/results: Fehlerarten gespeichert – auch ohne Lösungsprotokoll (ATTEMPT_LOG_DAYS=0)", async () => {
  for (const days of [365, 0]) {
    const w = world(days);
    assert.equal((await w.req("s", "POST", "/api/results", { blockId: "a", level: 2, items: five, mistakes: [spalte, { code: "", n: 1 }] })).status, 200);
    const row = get<{ mistakes_json: string | null; log_json: string | null }>(w.db, "SELECT mistakes_json, log_json FROM results")!;
    assert.deepEqual(JSON.parse(row.mistakes_json!), [spalte]);
    assert.equal(row.log_json, null);
    // ohne Fehler: NULL
    assert.equal((await w.req("s", "POST", "/api/results", { blockId: "a", level: 2, items: five })).status, 200);
    assert.equal(get<{ m: string | null }>(w.db, "SELECT mistakes_json AS m FROM results ORDER BY id DESC LIMIT 1")!.m, null);
  }
});

test("Verlauf je Übung: nur eigene Runden, neueste zuerst, Stufe der letzten Aufgabe, Fehler der letzten 3 Runden", async () => {
  const w = world();
  const post = (who: "s" | "s2", body: Record<string, unknown>) => w.req(who, "POST", "/api/results", { level: 1, ...body });
  await post("s", { blockId: "a", items: items(["failed", "failed", "first"], 1), mistakes: [{ ...spalte, n: 2, fixed: 0 }] });
  await post("s", { blockId: "a", items: items(["first", "second", "first"], 2), mistakes: [{ ...spalte, n: 1, fixed: 1 }, { code: "vertauscht", tag: "vertauscht", n: 1, fixed: 0 }] });
  await post("s", { blockId: "a", items: items(["first", "first", "first"], 2) });
  await post("s", { blockId: "a", items: items(["first", "failed", "first"], 2), mistakes: [{ code: "vertauscht", tag: "vertauscht", n: 1, fixed: 0 }] });
  await post("s", { blockId: "b", items: items(["first"], 3) });
  await post("s2", { blockId: "a", items: items(["failed"], 3), mistakes: [{ code: "fremd", tag: "fremd", n: 1, fixed: 0 }] });
  // Runde mit Stufenwechsel und gemischte Runde (Aufgaben tragen ihren Block) gehören nicht in den Verlauf
  await post("s", { blockId: "a", items: [...items(["failed"], 1), ...items(["failed"], 2)], mistakes: [{ code: "wechsel", tag: "wechsel", n: 1, fixed: 0 }] });
  await post("s", { blockId: "a", mix: ["a", "b"], title: "gemischt", items: [{ level: 1, outcome: "failed", blockId: "a" }, { level: 1, outcome: "failed", blockId: "b" }] });

  const history = await w.json<BlockHistory>("s", "GET", "/api/progress/a/history?limit=3");
  assert.deepEqual(history.runs.map((r) => [r.level, r.correct, r.total, r.first, r.second, r.failed]), [[2, 2, 3, 2, 0, 1], [2, 3, 3, 3, 0, 0], [2, 3, 3, 2, 1, 0]]);
  // letzte 3 Runden: vertauscht in 2 Runden, Spalte verrutscht in 1 (die älteste zählt nicht mehr)
  assert.deepEqual(history.mistakes.map((m) => [m.code, m.rounds, m.n, m.fixed]), [["vertauscht", 2, 2, 0], ["spalte verrutscht", 1, 1, 1]]);
  assert.equal(history.mistakes[1].rule, "Fang rechts an.");
  assert.ok(!JSON.stringify(history).includes("fremd"), "nur eigene Runden");
  assert.ok(!JSON.stringify(history).includes("wechsel"), "keine Runden mit Stufenwechsel");
  assert.equal((await w.json<BlockHistory>("s", "GET", "/api/progress/a/history")).runs.length, 4);
  assert.deepEqual(await w.json<BlockHistory>("t", "GET", "/api/progress/a/history"), { runs: [], mistakes: [] }, "Lehrkraft: leer");
  assert.deepEqual(await w.json<BlockHistory>("s", "GET", "/api/progress/gibts-nicht/history"), { runs: [], mistakes: [] });
  assert.equal((await w.anon("/api/progress/a/history")).status, 401);
});

test("Wochenzeile und letzte Runde je Übung; gemeistert mit Zeitpunkt, geht nie verloren", async () => {
  const w = world();
  const post = (body: Record<string, unknown>) => w.json<BlockProgress>("s", "POST", "/api/results", { level: 2, ...body });
  let progress = await post({ blockId: "a", items: items(["first", "failed", "failed"]) });
  assert.equal(progress.mastered, 0);
  assert.equal(get<{ m: string | null }>(w.db, "SELECT mastered_at AS m FROM block_states")!.m, null);
  progress = await post({ blockId: "a", items: five });
  assert.equal(progress.mastered, 2, "5 von 6 auf mittel");
  const at = get<{ m: string | null }>(w.db, "SELECT mastered_at AS m FROM block_states")!.m;
  assert.ok(at);
  progress = await post({ blockId: "a", items: items(["failed", "failed", "failed"], 3) });
  assert.equal(progress.mastered, 2, "bleibt gemeistert");
  assert.equal(get<{ m: string | null }>(w.db, "SELECT mastered_at AS m FROM block_states")!.m, at, "Zeitpunkt nur bei neuer Stufe");
  await post({ blockId: "b", items: items(["first", "first"], 1) });
  // eine alte Runde (letzte Woche) zählt nicht in die Wochenzeile
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at) VALUES (?, 'block', 'b', 1, 1, 1, 100, '2020-01-01T10:00:00.000Z')", w.ids.s);

  const today = new Date().toISOString().slice(0, 10);
  const summary = await w.json<ProgressSummary>("s", "GET", `/api/progress/summary?today=${today}`);
  assert.deepEqual(summary.week, { rounds: 4, mastered: 1 });
  assert.deepEqual(summary.last.map((l) => [l.blockId, l.level, l.correct, l.total]).sort(), [["a", 3, 0, 3], ["b", 1, 2, 2]]);
  assert.deepEqual((await w.json<ProgressSummary>("s", "GET", "/api/progress/summary?today=2030-01-07")).week, { rounds: 0, mastered: 0 }, "andere Woche");
  assert.deepEqual(await w.json<ProgressSummary>("t", "GET", "/api/progress/summary"), { week: { rounds: 0, mastered: 0 }, last: [] });
});

test("Ähnliche Aufgaben (twin) zählen nicht: weder für Stand noch Punkte noch „erledigt“", async () => {
  const w = world();
  // Hausaufgabe „mindestens 4 Aufgaben“
  const hw = await w.req("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [w.k5a], dueDate: "2030-01-08", count: 4, countBy: "min" });
  assert.equal(hw.status, 201, await hw.clone().text());
  const homework = (await w.json<StudentAssignment[]>("s", "GET", "/api/assignments")).find((a) => a.blockId === "a")!;
  assert.ok(homework, "Teil der Hausaufgabe");
  const twin = (outcome: Outcome) => ({ level: 2, outcome, twin: true });
  const log = (n: number) => Array.from({ length: n }, (_, i) => ({ task: { blockId: "a", level: 2, key: "k" + i, steps: [] }, outcome: "first", steps: [], ...(i === 1 ? { twin: true } : {}) }));

  // nur ähnliche Aufgaben: keine Runde
  assert.equal((await w.req("s", "POST", "/api/results", { blockId: "a", level: 2, assignmentId: homework.id, items: [twin("first")] })).status, 400);
  const res = await w.req("s", "POST", "/api/results", {
    blockId: "a", level: 2, assignmentId: homework.id,
    items: [{ level: 2, outcome: "failed" }, twin("first"), { level: 2, outcome: "first" }, twin("first"), { level: 2, outcome: "first" }],
    log: log(5),
  });
  assert.equal(res.status, 200);
  const progress = (await res.json()) as BlockProgress;
  assert.equal(progress.attempts, 3);
  assert.equal(progress.solved, 2);
  assert.equal(progress.mastered, 0, "2 von 3 – die ähnlichen Aufgaben helfen nicht beim Meistern");
  const row = get<{ correct: number; total: number; score: number; items_json: string; log_json: string }>(w.db, "SELECT correct, total, score, items_json, log_json FROM results")!;
  assert.deepEqual([row.correct, row.total, row.score], [2, 3, 67]);
  assert.ok(!row.items_json.includes("twin"));
  assert.equal((JSON.parse(row.log_json) as unknown[]).length, 3, "Protokoll ohne die ähnlichen Aufgaben");
  const after = (await w.json<StudentAssignment[]>("s", "GET", "/api/assignments")).find((a) => a.id === homework.id)!;
  assert.equal(after.done, false, "3 von mindestens 4 – ähnliche Aufgaben zählen nicht");
  assert.equal(after.solved, 3);
});
