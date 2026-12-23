// Tests: Ziel „sicher“ und Runde „bis ich sicher bin“ auf dem Server: GET /api/progress und die Antwort auf POST /api/results
// liefern je Übung die letzten Aufgaben je Stufe (recent, aus derselben Quelle wie der Lernstand), und der Server berechnet nach dem
// Speichern denselben Stand wie der Client, der die Runde nach levelStatus beendet hat. npx tsx --test server/tests/bis-sicher.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { BlockSession } from "../../src/content/session.ts";
import type { BlockDef, Level, Task } from "../../src/content/types.ts";
import type { Outcome } from "../../src/content/progress.ts";
import type { BlockProgress, RecentItem } from "../../src/shared/api-types.ts";
import { nextRun, RECENT_PER_LEVEL, UNTIL_SURE_MAX, type RecentByLevel } from "../../src/shared/goal.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const info = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { id: "b5", chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Runden", blocks: [info("a"), info("b")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({ blockId, level, key: `${blockId}-${level}`, steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }] } as unknown as Task);
/** Übung a für den Client (BlockSession): drei Stufen, jede Aufgabe neue Zahlen */
const blockA: BlockDef = {
  id: "a", levels: [1, 2, 3],
  generate: (level: Level, rng: () => number) => {
    const x = 2 + Math.floor(rng() * 90 * level), y = 2 + Math.floor(rng() * 90);
    return { steps: [{ instruction: "Rechne.", content: [{ t: "text", parts: [`${x} · ${y} = `, { gap: "number", answer: x * y }] }], hint: "x", explanation: "y" }] };
  },
} as unknown as BlockDef;

function world() {
  const db: Db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask });
  const kid = provisionUser(db, { sub: "s", name: "Anna", groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } }, options).user.id;
  const sid = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(sid).digest("hex"), kid, now, "2999-01-01T00:00:00.000Z", now);
  const cookie = `${SESSION_COOKIE}=${sid}`;
  const req = (method: string, p: string, body?: unknown) => app.request(p, { method, headers: { Cookie: cookie, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const progress = async () => (await (await req("GET", "/api/progress")).json()) as BlockProgress[];
  const progressOf = async (blockId: string) => (await progress()).find((p) => p.blockId === blockId);
  const save = async (items: { level: Level; outcome: Outcome; twin?: true }[], startLevel: Level = 2, blockId = "a") => {
    const res = await req("POST", "/api/results", { kind: "block", level: startLevel, blockId, items });
    assert.equal(res.status, 200);
    return (await res.json()) as BlockProgress;
  };
  return { db, req, progress, progressOf, save };
}

const spec = (text: string, level: Level = 2) => [...text].map((ch) => ({ level, outcome: (ch === "1" ? "first" : ch === "2" ? "second" : "failed") as Outcome }));

test("GET /api/progress: recent = letzte Aufgaben je Stufe (höchstens 10, älteste zuerst, ohne ähnliche Aufgaben), run = Kennung der Runde", async () => {
  const w = world();
  assert.equal((await w.progressOf("a")), undefined, "nichts geübt: keine Zeile");
  const first = await w.save([...spec("1101", 1), ...spec("1111000111110", 2), { level: 2, outcome: "first", twin: true }]);
  const list = await w.progressOf("a");
  assert.ok(list?.recent);
  assert.equal(list!.recent![1]!.length, 4);
  assert.equal(list!.recent![2]!.length, RECENT_PER_LEVEL, "höchstens 10 je Stufe");
  assert.equal(list!.recent![3], undefined, "Stufe ohne Aufgaben fehlt");
  // die letzten 10 der 13 Aufgaben auf mittel (die ähnliche Aufgabe fehlt)
  assert.deepEqual(list!.recent![2]!.map((item) => item.ok), [...spec("1111000111110", 2)].slice(-10).map((item) => item.outcome !== "failed"));
  const run1 = new Set(list!.recent![1]!.map((item) => item.run));
  assert.equal(run1.size, 1, "alle Aufgaben einer Runde haben dieselbe Kennung");
  // die Kennung ist die der gespeicherten Runde; eine spätere Runde hat eine größere
  const second = await w.save(spec("11", 2));
  const later = (await w.progressOf("a"))!.recent![2]!;
  assert.ok(later.at(-1)!.run > later.at(-3)!.run);
  assert.equal(later.length, RECENT_PER_LEVEL);
  // Antwort auf POST /api/results: dasselbe wie GET
  assert.deepEqual(second.recent, (await w.progressOf("a"))!.recent);
  assert.deepEqual(first.recent![1], list!.recent![1]);
});

test("recent und der Lernstand rechnen aus denselben Aufgaben: Zählung stimmt mit sureLevel überein", async () => {
  const w = world();
  await w.save(spec("11110", 2));
  const own = (await w.progressOf("a"))!;
  assert.equal(own.sureLevel, 2, "4 von 5 auf mittel: sicher");
  assert.equal(own.recent![2]!.length, 5);
});

test("Runde „bis ich sicher bin“: der Server berechnet nach dem Speichern denselben Stand wie der Client (viele Abläufe)", async () => {
  const scenarios: { prior: string[]; script: string; start?: Level }[] = [
    { prior: [], script: "11111111" },
    { prior: [], script: "11021111" },
    { prior: ["1101"], script: "1111" },
    { prior: ["1111111110", "0011"], script: "1111111" },
    { prior: ["000000"], script: "11111" },
    { prior: [], script: "0".repeat(30) },
    { prior: ["10101010"], script: "1010101010101010" },
    { prior: ["111111"], script: "0" + "1".repeat(20) },
  ];
  let seed = 99;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 25; i++) {
    scenarios.push({ prior: rnd() < 0.7 ? [Array.from({ length: 3 + Math.floor(rnd() * 9) }, () => (rnd() < 0.6 ? "1" : "0")).join("")] : [], script: Array.from({ length: 30 }, () => (rnd() < 0.7 ? "1" : "0")).join("") });
  }
  for (const scenario of scenarios) {
    const w = world();
    for (const round of scenario.prior) await w.save(spec(round, 2));
    const before = await w.progressOf("a");
    const recent: RecentByLevel | undefined = before?.recent;
    // Client: Runde bis zum Ziel spielen
    const session = new BlockSession({ block: blockA, startLevel: scenario.start ?? 2, state: before ?? null, untilSure: { recent } });
    const clientRun = session.untilRun!;
    assert.equal(clientRun, nextRun(recent));
    // das Skript zuerst, danach lauter richtige, bis die Runde endet (Ziel erreicht oder Obergrenze)
    for (const ch of scenario.script + "1".repeat(30)) {
      if (session.finished) break;
      session.next();
      session.record(ch === "1" ? "first" : "failed");
    }
    assert.ok(session.items.length >= 1 && session.items.length <= UNTIL_SURE_MAX, "mindestens eine, höchstens 15 Aufgaben");
    assert.equal(session.finished, true, `die Runde ist zu Ende (sicher oder 15): ${JSON.stringify(scenario)} nach ${session.items.length}`);
    const clientSure = session.untilSureReached;
    if (!clientSure) assert.equal(session.items.length, UNTIL_SURE_MAX, "ohne Ziel nur bei Erreichen der Obergrenze beendet");
    // Server: speichern und den Stand lesen
    const saved = await w.save(session.items.map((item) => ({ level: item.level, outcome: item.outcome })), session.startState.level);
    const serverSure = (saved.sureLevel ?? 0) >= 2;
    assert.equal(serverSure, clientSure, `${JSON.stringify(scenario.prior)} + ${scenario.script.slice(0, session.items.length)}`);
    assert.equal(((await w.progressOf("a"))!.sureLevel ?? 0) >= 2, clientSure, "GET /api/progress zeigt denselben Stand");
    // die Kennung der gespeicherten Runde ist größer als alle bisherigen, wie die des Clients
    const after = (await w.progressOf("a"))!.recent![2]!;
    const mine = after.slice(-session.items.length);
    assert.ok(mine.every((item: RecentItem) => item.run >= clientRun));
    assert.deepEqual(mine.map((item) => item.ok), session.items.map((item) => item.outcome !== "failed").slice(-RECENT_PER_LEVEL));
    // der Client mit dem neuen Stand zeigt dieselbe Zielstufe als sicher
    const check = new BlockSession({ block: blockA, startLevel: 2, state: (await w.progressOf("a"))!, untilSure: { recent: (await w.progressOf("a"))!.recent } });
    assert.equal(check.untilSureReached, clientSure, "levelStatus über den neuen Stand (ohne neue Aufgaben)");
  }
});

test("Start unterhalb des Ziels: Aufgaben auf leicht zählen nicht für mittel; gespeichert mit Stufen je Aufgabe", async () => {
  const w = world();
  await w.save(spec("11111", 1), 1);
  const before = (await w.progressOf("a"))!;
  assert.equal(before.sureLevel, 1);
  const session = new BlockSession({ block: blockA, startLevel: 1, state: before, untilSure: { recent: before.recent } });
  session.next(); session.record("first"); // leicht ist sicher: Karte
  const card = session.next() && session.record("first");
  void card;
  session.setLevel(2);
  for (let i = 0; i < 6 && !session.finished; i++) { session.next(); session.record("first"); }
  assert.equal(session.untilSureReached, true);
  const saved = await w.save(session.items.map((item) => ({ level: item.level, outcome: item.outcome })), 1);
  assert.equal(saved.sureLevel, 2);
  assert.equal(saved.recent![1]!.length, 5 + 2, "zwei weitere Aufgaben auf leicht");
  assert.equal(saved.recent![2]!.length, session.items.filter((item) => item.level === 2).length);
});

test("ältere Antworten ohne recent bleiben gültig (Feld optional): Übung mit nur geladenem Stand rechnet wie ohne Leiste", async () => {
  const w = world();
  const state = (await w.save(spec("1", 2))) as BlockProgress;
  const { recent: _recent, ...old } = state;
  const session = new BlockSession({ block: blockA, startLevel: 2, state: old, untilSure: { recent: undefined } });
  assert.equal(session.finished, false);
  assert.equal(session.count, UNTIL_SURE_MAX);
});

test("gespeicherte Anzahl 6 (früher Auswahl 3 · 6 · 10) bleibt gültig: Hausaufgabe „Kind wählt“ mit count 6 wird gespeichert", async () => {
  const w = world();
  // eine Runde mit 6 Aufgaben wird wie jede andere gespeichert
  const saved = await w.save(spec("111111", 2));
  assert.equal(saved.attempts, 6);
  assert.ok(get(w.db, "SELECT id FROM results WHERE total = 6"));
});

test("Start auf schwer (und Wechsel auf schwer): Client und Server sind sich einig, schwer sicher gilt für das Ziel mittel", async () => {
  const scenarios: { start: Level; first?: string; then?: Level }[] = [{ start: 3 }, { start: 2, first: "11", then: 3 }, { start: 1, first: "1", then: 3 }];
  for (const scenario of scenarios) {
    const w = world();
    const before = await w.progressOf("a");
    const session = new BlockSession({ block: blockA, startLevel: scenario.start, state: before ?? null, untilSure: { recent: before?.recent } });
    const play = (text: string) => { for (const ch of text) { if (session.finished) break; session.next(); session.record(ch === "1" ? "first" : "failed"); } };
    if (scenario.first) play(scenario.first);
    if (scenario.then) session.setLevel(scenario.then);
    play("1".repeat(20));
    assert.equal(session.finished, true);
    assert.equal(session.untilSureReached, true, "schwer sicher beendet die Runde");
    assert.ok(session.items.length < UNTIL_SURE_MAX, "nicht erst bei 15");
    const saved = await w.save(session.items.map((item) => ({ level: item.level, outcome: item.outcome })), session.startState.level);
    assert.ok((saved.sureLevel ?? 0) >= 2, "der Server führt die Übung als sicher");
    assert.equal(saved.sureLevel, 3);
  }
});

test("Pausierte Runde „bis ich sicher bin“: Karte zeigt „höchstens 15“, eine fertige Runde ist „fertig“ (count = done)", async () => {
  const w = world();
  const put = async (spec: string, done: number) => {
    const items = [...spec].map((ch) => ({ level: 2, outcome: ch === "1" ? "first" : "failed" }));
    const body = {
      source: "block:a", href: "#/ueben/a/2/sicher", title: "Übung a", count: UNTIL_SURE_MAX, done,
      pos: { index: Math.min(done, UNTIL_SURE_MAX - 1), phase: 0, key: "k" + done, step: 0, tries: 0 },
      // Zustand wie der Player ihn sichert (Snapshot v:2: Stelle, Ergebnis-Marke, gezählte Ergebnisse)
      state: { v: 1, session: { count: UNTIL_SURE_MAX, items, until: { goal: 2, recent: {}, max: UNTIL_SURE_MAX, run: 1, cardAt: null } }, player: { v: 2, current: { index: done, task: { key: "k" + done } }, result: null, record: { outcomes: Array.from({ length: done }, () => "first") } }, logs: [] },
    };
    assert.equal((await w.req("PUT", "/api/paused", body)).status, 200);
    return ((await (await w.req("GET", "/api/paused")).json()) as { open?: boolean; count: number; done: number; at: number }[])[0];
  };
  const running = await put("111", 3);
  assert.deepEqual({ open: running.open, count: running.count, done: running.done, at: running.at }, { open: true, count: UNTIL_SURE_MAX, done: 3, at: 4 });
  const finished = await put("11111", 5);
  assert.deepEqual({ open: finished.open, count: finished.count, done: finished.done }, { open: true, count: 5, done: 5 }, "Ziel erreicht: die Karte kennt ‚Runde fertig‘ (done ≥ count)");
});
