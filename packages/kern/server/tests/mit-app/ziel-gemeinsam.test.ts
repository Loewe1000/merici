// Gemeinsame Bausteine zum Ziel „sicher“ und zu „davon auf leicht geschafft“ (shared/goal.ts, shared/leicht.ts, content/untilSure.ts,
// server/lernstand-teile.ts, server/paused-open.ts): rein, ohne Datenbank. Läuft in jeder App (Wörter aus deren Profil).
//   npx tsx --test ../../packages/kern/server/tests/mit-app/ziel-gemeinsam.test.ts   (in einer App)

import { test } from "node:test";
import assert from "node:assert/strict";
import { STATUS_LABEL } from "@app/src/shared/lernstand.ts";
import { geklapptWorte, goalBar, goalTexts, levelTag, recentAfter, stageMark, RECENT_PER_LEVEL, type RecentByLevel } from "../../../src/shared/goal.ts";
import { blockZustand, leichtCount, leichtDavon, wegWords, WEG_LABEL, type ZustandBlock } from "../../../src/shared/leicht.ts";
import { resumeUntilSure, startUntilSure, untilGoalCard, untilReached } from "../../../src/content/untilSure.ts";
import { lastIn, leichtIn, nextRunningHomework, noticesInBlocks, recentItemsOf } from "../../lernstand-teile.ts";
import { pausedCounts } from "../../paused-open.ts";
import { levelStatus } from "../../../src/shared/sure.ts";

test("WEG_LABEL ist das Wort des Stands „auf dem Weg“ dieser App", () => {
  assert.equal(WEG_LABEL, STATUS_LABEL.weg);
});

test("Wörter der Regel kommen aus dem Profil, Standard „ohne Lösungsweg“; Texte der Leiste nehmen sie", () => {
  const words = geklapptWorte();
  assert.ok(words.ok.length > 0 && words.miss.length > 0);
  const custom = { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" };
  const own = goalTexts({ level: 2, need: 3, sure: false, untouched: false }, custom);
  assert.match(own.sub ?? "", /4 der letzten 5 Aufgaben auf mittel nicht gescheitert/);
  const whole = goalTexts({ level: 2, need: 3, sure: false, untouched: false, wholeRound: true }, custom);
  assert.match(whole.sub ?? "", /höchstens 1 von 5 darf gescheitert sein/);
  const std = goalTexts({ level: 2, need: 3, sure: false, untouched: false }, { ok: "ohne Lösungsweg", miss: "mit Lösungsweg" });
  assert.match(std.sub ?? "", /ohne Lösungsweg/);
});

test("Stufenmarken: ZIEL auf mittel, EXTRA darüber, nichts darunter; leicht geschafft statt sicher unter dem Ziel", () => {
  assert.deepEqual([1, 2, 3].map((l) => levelTag(l as 1 | 2 | 3, [1, 2, 3])), [null, "goal", "extra"]);
  assert.deepEqual([1, 2, 3].map((l) => levelTag(l as 1 | 2 | 3, [1, 2, 3], false)), [null, null, null]);
  assert.deepEqual(stageMark(1, [1, 2, 3], 1), { kind: "geschafft", text: "auf leicht geschafft" });
  assert.deepEqual(stageMark(2, [1, 2, 3], 2), { kind: "sicher", text: "sicher" });
  assert.equal(stageMark(2, [1, 2, 3], 1), null);
});

test("Zustand je Übung und Zählung „leicht“: nur bei „auf dem Weg“, „noch schwierig“ geht vor", () => {
  const b = (status: string, leicht: boolean): ZustandBlock => ({ status, trio: { 1: { sure: leicht } } });
  assert.deepEqual(["sicher", "weg", "hilfe", "offen"].map((s) => blockZustand(b(s, true))), ["sicher", "leicht", "schwierig", "offen"]);
  assert.equal(blockZustand(b("weg", false)), "geuebt");
  assert.equal(leichtCount([b("weg", true), b("weg", false), b("sicher", true), b("hilfe", true)]), 1);
  assert.equal(leichtDavon(2), "davon 2 auf leicht geschafft");
  assert.equal(leichtDavon(0), "");
  assert.equal(wegWords({ weg: 3, leicht: 2 }, { inList: true }), "3 auf dem Weg (davon 2 auf leicht geschafft)");
  // leichtIn ruft trioOf nur für „auf dem Weg“ auf
  const asked: string[] = [];
  const n = leichtIn([{ id: "a" }, { id: "b" }, { id: "c" }], ["weg", "sicher", "weg"], (id) => { asked.push(id); return { 1: { sure: id === "a" } }; });
  assert.equal(n, 1);
  assert.deepEqual(asked, ["a", "c"]);
});

test("Letzte Aufgaben je Stufe: höchstens RECENT_PER_LEVEL, älteste zuerst; recentAfter schreibt fort", () => {
  const items = Array.from({ length: 14 }, (_, i) => ({ level: 2 as const, ok: i % 2 === 0, run: i }));
  const recent = recentItemsOf(items)!;
  assert.equal(recent[2]!.length, RECENT_PER_LEVEL);
  assert.equal(recent[2]![0].run, 4);
  assert.equal(recentItemsOf([]), undefined);
  assert.equal(recentItemsOf(undefined), undefined);
  const after = recentAfter(recent, [{ level: 2, ok: true }, { level: 1, ok: false }], 99);
  assert.equal(after[2]!.length, RECENT_PER_LEVEL);
  assert.deepEqual(after[2]!.at(-1), { ok: true, run: 99 });
  assert.deepEqual(after[1], [{ ok: false, run: 99 }]);
});

test("Runde „bis ich sicher bin“: Zustand, Stopp nach levelStatus, Karte, Fortsetzen", () => {
  assert.equal(startUntilSure({}, [2]), null, "eine Stufe: keine offene Runde");
  assert.equal(startUntilSure(undefined, [1, 2, 3]), null);
  const until = startUntilSure({}, [1, 2, 3])!;
  assert.equal(until.goal, 2);
  assert.equal(until.max, 15);
  // 5 richtige auf mittel in einer neuen Runde: nach levelStatus sicher
  const round = Array.from({ length: 5 }, () => ({ level: 2 as const, ok: true }));
  assert.equal(untilReached(until, [1, 2, 3], round.slice(0, 4)), false);
  assert.equal(untilReached(until, [1, 2, 3], round), true);
  assert.equal(levelStatus(round.map((r) => ({ level: 2 as const, ok: r.ok, at: "", run: until.run }))), "sicher");
  // Karte: leicht sicher, noch unten
  const low = Array.from({ length: 5 }, () => ({ level: 1 as const, ok: true }));
  const card = untilGoalCard(until, 1, low);
  assert.equal(card?.direction, "harder");
  assert.equal(card?.level, 2);
  assert.equal(until.cardAt, 5);
  assert.equal(untilGoalCard(until, 1, low.concat(low.slice(0, 2))), null, "erst nach GOAL_CARD_GAP weiteren Aufgaben wieder");
  // Fortsetzen mit neuem Stand: neue Kennung, aktuelle Aufgaben
  const fresh: RecentByLevel = { 2: [{ ok: true, run: 7 }] };
  const resumed = resumeUntilSure(until, fresh)!;
  assert.equal(resumed.run, 8);
  assert.deepEqual(resumed.recent, fresh);
  assert.equal(resumeUntilSure(undefined, fresh), undefined);
  assert.equal(resumeUntilSure(until)!.run, until.run);
  // Leiste: ohne Aufgaben „untouched“
  assert.equal(goalBar({ levels: [1, 2, 3] })!.untouched, true);
  assert.equal(goalBar({ levels: [2] }), null);
});

test("Kapitelansicht: Hinweise nur mit Übung dieses Kapitels, letzte Aufgabe, nächste laufende Hausaufgabe", () => {
  const mk = (type: string, blockId?: string) => ({ kind: type, action: blockId ? { type, blockId } : { type } });
  const list = [mk("none"), mk("runs", "a"), mk("assign", "d")];
  assert.deepEqual(noticesInBlocks(list, new Set(["a"])).map((n) => n.kind), ["runs"]);
  assert.deepEqual(noticesInBlocks(list, new Set()), []);

  const items: Record<string, { at: string }[]> = { a: [{ at: "2026-11-02T10:00" }, { at: "2026-11-05T10:00" }], b: [{ at: "2026-11-03T10:00" }], c: [] };
  assert.equal(lastIn([{ id: "a" }, { id: "b" }, { id: "c" }], (id) => items[id]), "2026-11-05T10:00");
  assert.equal(lastIn([{ id: "c" }], (id) => items[id]), null);

  const entries = [{ id: "h1", due: null, state: "laeuft" }, { id: "h2", due: "2026-11-12", state: "laeuft" }, { id: "h3", due: "2026-11-09", state: "erledigt" }];
  const unit = { parts: [{ assignmentId: "p1", blockIds: ["a"], countBy: "teacher" as const, count: 5 }, { assignmentId: "p2", blockIds: ["a", "x"], countBy: "min" as const, count: 6 }, { assignmentId: "p3", blockIds: ["z"], count: 5 }] };
  const rounds = [{ assignmentId: "p1", tasks: 5 }, { assignmentId: "p2", tasks: 3 }, { assignmentId: null, tasks: 9 }];
  const next = nextRunningHomework(entries, new Set(["a"]), (id) => (id === "h2" ? unit : undefined), rounds);
  // früheste Frist unter den laufenden: h2 (h1 hat keinen Termin); Teil p3 gehört nicht zum Kapitel; p1 erledigt, p2 (mindestens 6, erst 3) nicht
  assert.deepEqual(next, { due: "2026-11-12", done: 1, parts: 2 });
  assert.equal(nextRunningHomework([{ id: "h", due: null, state: "erledigt" }], new Set(["a"]), () => unit, rounds), null);
});

test("Pausierte Runde „bis ich sicher bin“: Obergrenze, fertige Runde zählt die bisherigen Aufgaben", () => {
  assert.deepEqual(pausedCounts({ state_json: "{}", done: 2, count: 6 }), { count: 6, at: 3, open: false });
  assert.deepEqual(pausedCounts({ state_json: "kaputt", done: 6, count: 6 }), { count: 6, at: 6, open: false });
  const until = { goal: 2, recent: {}, max: 15, run: 1, cardAt: null };
  const session = (n: number) => JSON.stringify({ session: { until, items: Array.from({ length: n }, () => ({ level: 2, outcome: "ok" })) } });
  assert.deepEqual(pausedCounts({ state_json: session(3), done: 3, count: 15 }), { count: 15, at: 4, open: true });
  // 5 richtige auf mittel: Ziel erreicht, die Runde ist fertig und zählt nur ihre 5 Aufgaben
  assert.deepEqual(pausedCounts({ state_json: session(5), done: 5, count: 15 }), { count: 5, at: 5, open: true });
});
