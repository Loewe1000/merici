// „Stärken und Fehler“ der Kinder (server/my-rounds.ts) mit der echten App: nur eigene Daten, Regeln für „öfter“ und „nicht mehr
// dabei“, Probearbeiten nur mit Ergebnis, Tests der Lehrkraft gar nicht.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/my-rounds.test.ts   (in einer App; läuft in allen vieren)
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { kidBlockStatus, kidCtx } from "@app/server/lernstand.ts";
import { OWN_TEST_ROUND_TITLE } from "../../../src/shared/own-tests.ts";
import { TODAY_ROUND_TITLE, type MyMistakeExample, type MyRounds, type MyTopics } from "../../../src/shared/my-rounds.ts";
import { myMistakes, todayRound } from "../../my-rounds.ts";

const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Kapitel", sections: [{ number: "1.1", title: "Abschnitt", blocks: [block("a"), block("b")] }] }] } as never, () => ({ levels: [1, 2, 3] }) as never);

type Who = "t" | "anna" | "ben";
type Outcome = "first" | "second" | "failed";
interface Round { daysAgo: number; block?: string; level?: 1 | 2 | 3; items: Outcome[]; codes?: string[]; log?: unknown; mixed?: boolean; title?: string }

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const groups = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, teacher = false) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids: Record<Who, string> = { t: mk("t", true), anna: mk("anna"), ben: mk("ben") };
  const cookie = {} as Record<Who, string>;
  for (const who of Object.keys(ids) as Who[]) {
    const sid = crypto.randomBytes(32).toString("base64url");
    const now = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(sid).digest("hex"), ids[who], now, "2999-01-01T00:00:00.000Z", now);
    cookie[who] = `${SESSION_COOKIE}=${sid}`;
  }
  const req = (who: Who | null, path: string) => app.request(path, { headers: who ? { Cookie: cookie[who] } : {} });
  const rounds = async (who: Who) => { const res = await req(who, "/api/me/rounds"); assert.equal(res.status, 200); return await res.json() as MyRounds; };
  const add = (who: Who, r: Round) => {
    const level = r.level ?? 2;
    const items = r.items.map((outcome, i) => ({ level, outcome, ...(r.mixed ? { blockId: i % 2 ? "b" : "a" } : {}) }));
    const ok = r.items.filter((o) => o !== "failed").length;
    run(db, "INSERT INTO results (user_id, block_id, title, level, correct, total, score, created_at, items_json, mistakes_json, log_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ids[who], r.block ?? "a", r.title ?? null, level, ok, items.length, 1, new Date(Date.now() - r.daysAgo * 86_400_000).toISOString(), JSON.stringify(items),
      JSON.stringify((r.codes ?? []).map((code) => ({ code, tag: `Fehler ${code}`, rule: `Regel ${code}`, n: 1, fixed: 0 }))), r.log ? JSON.stringify(r.log) : null);
    return String(get<{ id: number }>(db, "SELECT MAX(id) AS id FROM results")!.id);
  };
  return { db, ids, req, rounds, add };
}

const mixedResult: Outcome[] = ["first", "failed", "first", "second", "failed"];
const clean: Outcome[] = ["first", "failed", "first", "failed", "second"];
const logWith = (code: string, text: string) => [{ task: { blockId: "a", level: 2, key: "k", steps: [] }, outcome: "failed", steps: [{ checks: [{ inputs: [{ kind: "number", text }], status: ["error"], at: "x", codes: [code] }] }] }];

test("leer: keine Runden, keine Aussagen", async () => {
  const w = world();
  assert.deepEqual(await w.rounds("anna"), { strengths: [], firstRight: 0, selfFixed: 0, mistakes: [], today: null, rounds: [], total: 0 });
});

test("Rechte: ohne Anmeldung 401, Lehrkraft 403, fremde Runden und Beispiele bleiben unsichtbar", async () => {
  const w = world();
  const own = w.add("ben", { daysAgo: 3, items: mixedResult, codes: ["x"], log: logWith("x", "17") });
  w.add("ben", { daysAgo: 2, items: mixedResult, codes: ["x"] });
  for (const path of ["/api/me/rounds", `/api/me/rounds/${own}`, "/api/me/mistakes/a/x", "/api/me/topics"]) {
    assert.equal((await w.req(null, path)).status, 401, path);
    assert.equal((await w.req("t", path)).status, 403, path);
  }
  assert.equal((await w.req("ben", `/api/me/rounds/${own}`)).status, 200);
  assert.equal((await w.req("anna", `/api/me/rounds/${own}`)).status, 404);
  assert.equal((await w.req("anna", "/api/me/rounds/999999")).status, 404);
  assert.equal((await w.req("anna", "/api/me/rounds/1%20OR%201")).status, 404);
  assert.deepEqual(await (await w.req("anna", "/api/me/mistakes/a/x")).json(), { example: null });
  const anna = await w.rounds("anna");
  assert.equal(anna.total, 0);
  assert.equal(anna.mistakes.length, 0);
});

test("ein Fehler zählt erst ab zwei Runden, mit eigenem Beispiel aus dem Protokoll", async () => {
  const w = world();
  w.add("anna", { daysAgo: 5, items: mixedResult, codes: ["x", "einmal"], log: logWith("x", "41") });
  assert.equal((await w.rounds("anna")).mistakes.length, 0, "eine Runde genügt nicht");
  const id = w.add("anna", { daysAgo: 1, items: mixedResult, codes: ["x"], log: logWith("x", "42") });
  const { example } = await (await w.req("anna", "/api/me/mistakes/a/x")).json() as { example: MyMistakeExample };
  assert.equal(example.runId, id, "das jüngste Beispiel");
  const list = myMistakes(kidCtx(w.db, catalog, [], { id: w.ids.anna, name: "anna" }), w.ids.anna, {});
  assert.deepEqual(list.map((m) => [m.code, m.state, m.tag, m.rule, m.practice]), [["x", "dran", "Fehler x", "Regel x", true]]);
  assert.equal(myMistakes(kidCtx(w.db, catalog, [], { id: w.ids.anna, name: "anna" }), w.ids.anna, { mayPractice: () => false })[0].practice, false, "gesperrte Übung: kein Üben-Knopf");
});

const stateAfter = (after: Round[]) => {
  const w = world();
  w.add("anna", { daysAgo: 20, items: mixedResult, codes: ["x"] });
  w.add("anna", { daysAgo: 19, items: mixedResult, codes: ["x"] });
  for (const r of after) w.add("anna", r);
  const found = myMistakes(kidCtx(w.db, catalog, [], { id: w.ids.anna, name: "anna" }), w.ids.anna, {}).find((m) => m.code === "x");
  return found && [found.state, found.clean];
};

test("„nicht mehr dabei“ erst nach zwei gleichwertigen Runden mit genug Aufgaben", () => {
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: clean }]), ["dran", 1], "eine Runde ohne den Fehler genügt nicht");
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: clean }, { daysAgo: 4, items: clean }]), ["weg", 2]);
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: ["first", "failed"] }, { daysAgo: 4, items: ["failed", "first"] }]), ["dran", 0], "zu wenige Aufgaben");
  assert.deepEqual(stateAfter([{ daysAgo: 5, level: 1, items: clean }, { daysAgo: 4, level: 1, items: clean }]), ["dran", 0], "leichtere Stufe beweist nichts");
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: clean }, { daysAgo: 4, items: clean, codes: ["1", "2", "3", "4", "5"] }]), ["dran", 1], "volle Fehlerliste: nicht belegt");
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: clean }, { daysAgo: 4, items: clean }, { daysAgo: 3, items: clean, codes: ["x"] }]), ["dran", 0], "wieder da");
});

test("sichere Übung: ein noch aktueller Fehler bleibt sichtbar", () => {
  const w = world();
  const good: Outcome[] = ["first", "first", "second", "first", "first", "first"];
  for (const daysAgo of [6, 5, 4, 3]) w.add("anna", { daysAgo, items: good, codes: ["x"] });
  const ctx = kidCtx(w.db, catalog, [], { id: w.ids.anna, name: "anna" });
  assert.equal(kidBlockStatus(ctx, w.ids.anna, "a", null), "sicher");
  assert.deepEqual(myMistakes(ctx, w.ids.anna, {}).map((m) => [m.code, m.state]), [["x", "dran"]]);
});

const mistakesOf = (w: ReturnType<typeof world>) => myMistakes(kidCtx(w.db, catalog, [], { id: w.ids.anna, name: "anna" }), w.ids.anna, {});

test("Protokoll in der Kern-Form (Schritte unter log, Informatik und Musik): gemischte Runde zählt, Beispiel und eigene Antwort sind da", async () => {
  const w = world();
  const nested = (text: string) => logWith("x", text).map(({ steps, ...entry }) => ({ ...entry, log: { steps } }));
  w.add("anna", { daysAgo: 5, items: mixedResult, codes: ["x"], mixed: true, title: "Mix", log: nested("17") });
  w.add("anna", { daysAgo: 4, items: mixedResult, codes: ["x"], mixed: true, title: "Mix", log: nested("18") });
  const found = (await w.rounds("anna")).mistakes.find((m) => m.code === "x");
  assert.equal(found?.blockId, "a");
  assert.equal(found?.answer?.text, "18");
});
const six: Outcome[] = ["first", "failed", "first", "first", "second", "first"]; // gemischt: je drei Aufgaben a und b

test("gemischte Runden zählen je Übung: das Protokoll sagt, zu welcher der Fehler gehört", async () => {
  const w = world();
  w.add("anna", { daysAgo: 5, items: six, codes: ["x"], mixed: true, title: "Mix", log: logWith("x", "17") });
  w.add("anna", { daysAgo: 4, items: six, codes: ["x"], mixed: true, title: "Mix", log: logWith("x", "18") });
  assert.deepEqual(mistakesOf(w).map((m) => [m.blockId, m.code, m.state]), [["a", "x", "dran"]]);
  const { example } = await (await w.req("anna", "/api/me/mistakes/a/x")).json() as { example: MyMistakeExample };
  assert.ok(example);
  assert.deepEqual(await (await w.req("anna", "/api/me/mistakes/b/x")).json(), { example: null });
  assert.deepEqual((await w.rounds("anna")).rounds.map((r) => [r.title, r.mixed, r.blockId]), [["Mix", true, null], ["Mix", true, null]]);
});

test("gemischte Runden ohne Protokoll: nur zuordnen, wenn genau eine Übung den Fehler kennt", () => {
  const w = world();
  w.add("anna", { daysAgo: 6, items: mixedResult, codes: ["x"] });
  w.add("anna", { daysAgo: 5, items: six, codes: ["x"], mixed: true });
  assert.deepEqual(mistakesOf(w).map((m) => [m.blockId, m.recent.length]), [["a", 2]]);
  w.add("anna", { daysAgo: 7, block: "b", items: mixedResult, codes: ["x"] });
  assert.deepEqual(mistakesOf(w), [], "beide kennen ihn: die gemischte Runde sagt dazu nichts");
});

test("zwei gemischte Runden ohne den Fehler genügen, wenn je Runde drei Aufgaben der Übung dabei waren", () => {
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: six, mixed: true }]), ["dran", 1]);
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: six, mixed: true }, { daysAgo: 4, items: six, mixed: true }]), ["weg", 2]);
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: six.slice(0, 4), mixed: true }, { daysAgo: 4, items: six.slice(0, 4), mixed: true }]), ["dran", 0], "zwei Aufgaben sind zu wenig");
});

test("Probearbeiten sind keine fehlerfreien Runden (ihre Fehler werden nicht gespeichert)", () => {
  assert.deepEqual(stateAfter([{ daysAgo: 5, items: clean, title: OWN_TEST_ROUND_TITLE }, { daysAgo: 4, items: six, mixed: true, title: OWN_TEST_ROUND_TITLE }]), ["dran", 0]);
});

test("Runde für heute: Fehler zuerst, dann Auffrischen; danach als erledigt erkennbar", async () => {
  const w = world();
  const good: Outcome[] = ["first", "first", "first", "first", "first", "first"];
  w.add("anna", { daysAgo: 30, block: "b", items: good });
  assert.deepEqual((await w.rounds("anna")).today, { parts: [{ blockId: "b", title: "Übung b", level: 2, count: 5, why: "auffrischen" }], done: false });
  w.add("anna", { daysAgo: 3, items: mixedResult, codes: ["x"], log: logWith("x", "17") });
  w.add("anna", { daysAgo: 2, items: mixedResult, codes: ["x"], log: logWith("x", "18") });
  const data = await w.rounds("anna");
  assert.deepEqual(data.today?.parts.map((p) => [p.blockId, p.count, p.why]), [["a", 3, "fehler"], ["b", 2, "auffrischen"]]);
  assert.equal(data.mistakes[0].answer?.text, "18", "die eigene Antwort vom letzten Mal");
  w.add("anna", { daysAgo: 0, items: good, mixed: true, title: TODAY_ROUND_TITLE });
  assert.equal((await w.rounds("anna")).today?.done, true);
});

test("Runde für heute mit nur einer Übung (normale Übungsseite): nach fünf Aufgaben heute geschafft", async () => {
  const w = world();
  for (const daysAgo of [3, 2]) w.add("anna", { daysAgo, items: mixedResult, codes: ["x"] });
  assert.deepEqual([(await w.rounds("anna")).today?.parts.length, (await w.rounds("anna")).today?.done], [1, false]);
  w.add("anna", { daysAgo: 0, items: clean });
  assert.equal((await w.rounds("anna")).today?.done, true);
});

test("Runde für heute: Übungen, die das Kind nicht üben darf, kommen nicht vor; frisch sichere auch nicht", () => {
  const w = world();
  w.add("anna", { daysAgo: 3, items: mixedResult, codes: ["x"] });
  w.add("anna", { daysAgo: 2, items: mixedResult, codes: ["x"] });
  w.add("anna", { daysAgo: 1, block: "b", items: ["first", "first", "first", "first", "first"] });
  const ctx = kidCtx(w.db, catalog, [], { id: w.ids.anna, name: "anna" });
  const today = (deps: { mayPractice?: () => boolean }) => todayRound(ctx, w.ids.anna, myMistakes(ctx, w.ids.anna, deps), deps, false);
  assert.deepEqual(today({})?.parts.map((p) => p.blockId), ["a"]);
  assert.equal(today({ mayPractice: () => false }), null);
});

test("Für die Arbeit: nur der eigene Stand, auch einmalige Fehler", async () => {
  const w = world();
  w.add("anna", { daysAgo: 1, items: mixedResult, codes: ["x"] });
  w.add("ben", { daysAgo: 1, block: "b", items: mixedResult, codes: ["y"] });
  const data = await (await w.req("anna", "/api/me/topics")).json() as MyTopics;
  assert.deepEqual(Object.keys(data.blocks), ["a"]);
  assert.deepEqual(data.mistakes.map((m) => m.code), ["x"]);
});

test("Stärken: mindestens fünf Aufgaben und fast alle sofort richtig", async () => {
  const w = world();
  w.add("anna", { daysAgo: 3, block: "a", items: ["first", "first", "first", "first", "second"] });
  w.add("anna", { daysAgo: 2, block: "b", items: ["first", "first", "first", "first"] });
  const data = await w.rounds("anna");
  assert.deepEqual(data.strengths.map((s) => [s.blockId, s.first, s.of]), [["a", 4, 5]]);
  assert.deepEqual([data.firstRight, data.selfFixed], [8, 1]);
});

test("Probearbeit: nur das Ergebnis, auch in der Einzelansicht kein Inhalt; Tests der Lehrkraft erscheinen nicht", async () => {
  const w = world();
  const id = w.add("anna", { daysAgo: 1, items: mixedResult, codes: ["geheim"], log: logWith("geheim", "eingabe-geheim"), mixed: true, title: OWN_TEST_ROUND_TITLE });
  const data = await w.rounds("anna");
  assert.deepEqual(data.rounds[0].probe, { correct: 3, total: 5 });
  assert.deepEqual([data.rounds[0].items, data.rounds[0].tags], [[], []]);
  const text = await (await w.req("anna", `/api/me/rounds/${id}`)).text();
  assert.ok(!text.includes("geheim"), text); // auch „eingabe-geheim“ aus dem Protokoll; keine Zahl suchen, die in einem Zeitstempel stehen kann
  assert.deepEqual(await (await w.req("anna", "/api/me/mistakes/a/geheim")).json(), { example: null });

  // Klassentests gibt es nicht in jedem Fach
  if (!get(w.db, "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'exams'")) return;
  const classId = get<{ id: string }>(w.db, "SELECT id FROM classes LIMIT 1")!.id;
  const now = new Date().toISOString();
  run(w.db, "INSERT INTO exams (id, class_id, title, settings_json, items_json, state, created_at) VALUES ('e1', ?, 'Klassentest', '{}', '[]', 'closed', ?)", classId, now);
  run(w.db, "INSERT INTO exam_attempts (exam_id, student_id, started_at, submitted_at, tasks_json) VALUES ('e1', ?, ?, ?, '[]')", w.ids.anna, now, now);
  const after = await (await w.req("anna", "/api/me/rounds")).text();
  assert.ok(!after.includes("Klassentest"));
  assert.equal((await w.req("anna", "/api/me/rounds/e1")).status, 404);
});
