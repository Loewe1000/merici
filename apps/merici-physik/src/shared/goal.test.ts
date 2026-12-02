// Tests: Ziel „sicher“ für Kinder: Zielstufe, Punkteleiste, „Noch N Aufgaben ohne Lösungsweg“ (N mit levelStatus selbst gerechnet),
// Texte und Ende der Runde „bis ich sicher bin“. Aufruf: npx tsx --test src/shared/goal.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Level } from "../content/types.ts";
import { goalBar, dotCount, untilPauseInfo, goalCardText, goalDots, goalLevel, goalSure, GOAL_CARD_GAP, extraLevels, levelItemsWith, needMore, nextRun, untilSureEnding, untilSureOffered, UNTIL_SURE_MAX, type RecentByLevel } from "./goal.ts";
import { levelStatus, type LsItem } from "./sure.ts";

/** "1" = ohne Lösungsweg, "0" = mit; je 6 Aufgaben eine Runde (wie in lernstand.test.ts) */
const items = (spec: string, level: Level = 2, run0 = 1): LsItem[] => [...spec].map((ch, i) => ({ level, ok: ch === "1", at: "", run: run0 + Math.floor(i / 6) }));
const recentOf = (spec: string, level: Level = 2): RecentByLevel => ({ [level]: items(spec, level).map(({ ok, run }) => ({ ok, run })) });

test("Zielstufe: mittel; bei nur leicht diese; ohne mittel schwer; Extra = Stufen darüber", () => {
  assert.equal(goalLevel([1, 2, 3]), 2);
  assert.equal(goalLevel([1, 2]), 2);
  assert.equal(goalLevel([2, 3]), 2);
  assert.equal(goalLevel([1, 3]), 3);
  assert.equal(goalLevel([1]), 1);
  assert.deepEqual(extraLevels([1, 2, 3]), [3]);
  assert.deepEqual(extraLevels([1, 2]), []);
  assert.deepEqual(extraLevels([1, 3]), []);
});

test("Leiste: nur bei mehr als einer Stufe", () => {
  assert.equal(goalBar({ levels: [1] }), null);
  assert.ok(goalBar({ levels: [1, 2, 3] }));
});

test("Noch nichts geübt: „Schaffe 4 von 5 Aufgaben auf mittel, dann bist du sicher.“, fünf offene Punkte", () => {
  const bar = goalBar({ levels: [1, 2, 3] })!;
  assert.equal(bar.main, "Schaffe 4 von 5 Aufgaben auf mittel, dann bist du sicher.");
  assert.equal(bar.sub, "Sicher: 4 der letzten 5 Aufgaben auf mittel ohne Lösungsweg. Auch der 2. Versuch zählt.");
  assert.deepEqual(bar.dots, ["open", "open", "open", "open", "open"]);
  assert.equal(bar.untouched, true);
});

test("N: weitere richtige Aufgaben bis sicher, nach der Regel selbst gerechnet (Einzahl bei 1)", () => {
  const n = (spec: string) => needMore(items(spec));
  assert.equal(n("1111"), 1, "4 richtig: eine weitere reicht (5 Aufgaben, alle richtig)");
  assert.equal(n("1110"), 1, "3 von 4: mit einer richtigen sind es 4 von 5");
  assert.equal(n("111"), 2, "3 richtig: zuerst müssen es 5 Aufgaben sein");
  assert.equal(n("11"), 3);
  assert.equal(n("1"), 4);
  assert.equal(n("0"), 4, "eine falsche, dann 4 richtige: 4 von 5");
  assert.equal(n("00000"), 4, "5 falsch: nach 4 richtigen sind es 4 der letzten 5 (die letzte falsche zählt noch mit)");
  assert.equal(n("11110"), 0, "4 von 5 ist schon sicher");
  assert.equal(n("1111111100"), 0, "8 von 10");
  assert.equal(n("111101"), 0, "letzte Runde 5 von 6, über 80 %");
  const bar = (spec: string) => goalBar({ levels: [1, 2, 3], recent: recentOf(spec) })!;
  assert.equal(bar("1111").main, "Noch 1 richtige Aufgabe auf mittel, dann bist du sicher.");
  assert.equal(bar("111").main, "Noch 2 richtige Aufgaben auf mittel, dann bist du sicher.");
  assert.equal(bar("111").sub, "Sicher: 4 der letzten 5 Aufgaben auf mittel ohne Lösungsweg. Auch der 2. Versuch zählt.");
});

test("N stimmt mit levelStatus überein: nach N richtigen sicher, nach N-1 nicht (viele Folgen)", () => {
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let t = 0; t < 400; t++) {
    const len = Math.floor(rnd() * 14);
    const spec = Array.from({ length: len }, () => (rnd() < 0.6 ? "1" : "0")).join("");
    const list = items(spec);
    const need = needMore(list);
    const run = (list.at(-1)?.run ?? 0) + 1;
    const more = (k: number): LsItem[] => [...list, ...Array.from({ length: k }, (): LsItem => ({ level: 2, ok: true, at: "", run }))];
    if (need === 0) { assert.equal(levelStatus(list), "sicher", spec); continue; }
    assert.equal(levelStatus(more(need)), "sicher", `${spec}: nach ${need}`);
    if (need > 1) assert.notEqual(levelStatus(more(need - 1)), "sicher", `${spec}: nach ${need - 1}`);
    else assert.notEqual(levelStatus(list), "sicher", spec);
  }
});

test("N in der Runde: es geht in derselben Runde weiter, dann zählt die ganze Runde (ab 80 %), nicht nur die letzten 5", () => {
  // Runde 1,1,0,0,1,1,1,1 = 6 von 8 (75 %): nicht sicher; zwei weitere richtige machen 8 von 10
  const round = [...("11001111")].map((ch) => ({ level: 2 as Level, ok: ch === "1" }));
  const bar = goalBar({ levels: [1, 2, 3], roundItems: round, run: 1 })!;
  assert.equal(bar.need, 2);
  assert.equal(bar.main, "Noch 2 richtige Aufgaben auf mittel, dann bist du sicher.");
  // zum Vergleich der Start einer NEUEN Runde mit denselben Aufgaben davor: dort zählen nur die letzten 5 (4 richtige) und eine weitere richtige genügt
  const before = [...("11001111")].map((ch, i): LsItem => ({ level: 2, ok: ch === "1", at: "", run: 1 + Math.floor(i / 8) }));
  assert.equal(needMore(before), 1);
  // Eigenschaft: nach N richtigen in derselben Runde sicher, nach N-1 nicht
  let seed = 4711;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let t = 0; t < 400; t++) {
    const prior = items(Array.from({ length: Math.floor(rnd() * 10) }, () => (rnd() < 0.6 ? "1" : "0")).join(""), 2, 1);
    const run = (prior.at(-1)?.run ?? 0) + 1;
    const own = Array.from({ length: 1 + Math.floor(rnd() * 12) }, (): LsItem => ({ level: 2, ok: rnd() < 0.65, at: "", run }));
    const list = [...prior, ...own];
    const need = needMore(list, run);
    const more = (k: number): LsItem[] => [...list, ...Array.from({ length: k }, (): LsItem => ({ level: 2, ok: true, at: "", run }))];
    if (need === 0) { assert.equal(levelStatus(list), "sicher"); continue; }
    assert.equal(levelStatus(more(need)), "sicher");
    assert.notEqual(levelStatus(more(need - 1)), "sicher");
  }
});

test("Punkte: die letzten 5 Aufgaben der Zielstufe, nicht ohne Lösungsweg klar anders als leer", () => {
  assert.deepEqual(goalDots(items("101")), ["ok", "miss", "ok", "open", "open"]);
  assert.deepEqual(goalDots(items("0111101")), ["ok", "ok", "ok", "miss", "ok"]);
  assert.deepEqual(goalDots([]), ["open", "open", "open", "open", "open"]);
});

test("Schon sicher: „Auf mittel bist du sicher. Schwer ist dein Extra.“ (ohne schwer nur der erste Satz)", () => {
  const sure = goalBar({ levels: [1, 2, 3], recent: recentOf("11110") })!;
  assert.equal(sure.sure, true);
  assert.equal(sure.need, 0);
  assert.equal(sure.main, "Auf mittel bist du sicher. Schwer ist dein Extra.");
  assert.equal(sure.sub, null);
  assert.equal(goalBar({ levels: [1, 2], recent: recentOf("11110") })!.main, "Auf mittel bist du sicher.");
  // der Server-Stand zählt mit: schwer sicher heißt auch mittel sicher
  assert.equal(goalBar({ levels: [1, 2, 3], sureLevel: 3 })!.sure, true);
  assert.equal(goalBar({ levels: [1, 2, 3], sureLevel: 1 })!.sure, false);
});

test("Stufennamen kommen aus LEVEL_NAME (Ziel schwer bei Übungen ohne mittel)", () => {
  const bar = goalBar({ levels: [1, 3] })!;
  assert.equal(bar.main, "Schaffe 4 von 5 Aufgaben auf schwer, dann bist du sicher.");
  assert.equal(goalBar({ levels: [1, 3], recent: recentOf("1111", 3) })!.main, "Noch 1 richtige Aufgabe auf schwer, dann bist du sicher.");
});

test("Leiste in der Runde: Aufgaben der Runde zählen mit eigener Kennung", () => {
  const recent = recentOf("111");
  const bar = goalBar({ levels: [1, 2, 3], recent, roundItems: [{ level: 2, ok: true }], run: nextRun(recent) })!;
  assert.deepEqual(bar.dots, ["ok", "ok", "ok", "ok", "open"]);
  assert.equal(bar.need, 1);
  // andere Stufen der Runde zählen nicht für die Zielstufe
  assert.equal(goalBar({ levels: [1, 2, 3], recent, roundItems: [{ level: 1, ok: true }], run: 9 })!.need, 2);
  assert.equal(levelItemsWith(recent, 2, [{ level: 2, ok: false }], 9).length, 4);
});

test("„bis ich sicher bin“ wird nicht angeboten, wenn die Zielstufe schon sicher ist, und nie bei einer Stufe", () => {
  assert.equal(untilSureOffered([1, 2, 3], null), true);
  assert.equal(untilSureOffered([1, 2, 3], { sureLevel: 1 }), true);
  assert.equal(untilSureOffered([1, 2, 3], { sureLevel: 2 }), false);
  assert.equal(untilSureOffered([1, 2, 3], { sureLevel: 3 }), false);
  assert.equal(untilSureOffered([1, 2, 3], { recent: recentOf("11110") }), false);
  assert.equal(untilSureOffered([1, 2, 3], { recent: recentOf("1100") }), true);
  assert.equal(untilSureOffered([1], null), false);
  assert.equal(goalSure([1, 2, 3], { sureLevel: 2 }), true);
});

test("Karte „Weiter auf mittel?“: genau dieser Text, Stufennamen eingesetzt", () => {
  const card = goalCardText(1, 2);
  assert.equal(card.question, "Leicht klappt schon! Sicher wirst du nur auf mittel. Weiter auf mittel?");
  assert.equal(card.yes, "Auf mittel weiter");
  assert.equal(card.no, "Noch auf leicht üben");
  assert.equal(goalCardText(1, 3).question, "Leicht klappt schon! Sicher wirst du nur auf schwer. Weiter auf schwer?");
  assert.ok(GOAL_CARD_GAP >= 4, "Vorgabe: frühestens nach 4 weiteren Aufgaben");
  assert.equal(UNTIL_SURE_MAX, 15);
});

test("Ende der Runde: sicher, noch nicht ganz sicher, unten geblieben", () => {
  assert.deepEqual(untilSureEnding({ goal: 2, finalLevel: 2, goalIsSure: true, finalIsSure: true }), { kind: "sure", text: "Geschafft! Auf mittel bist du jetzt sicher." });
  assert.deepEqual(untilSureEnding({ goal: 2, finalLevel: 2, goalIsSure: false, finalIsSure: false }), { kind: "near", text: "Noch nicht ganz sicher, aber die Punkte zeigen, wie nah du dran bist. Mach beim nächsten Mal weiter." });
  assert.deepEqual(untilSureEnding({ goal: 2, finalLevel: 1, goalIsSure: false, finalIsSure: true }), { kind: "below", text: "Auf leicht bist du jetzt sicher. Für „sicher“ fehlt noch mittel, probier es beim nächsten Mal dort." });
  // unten geblieben, aber dort nicht sicher: eigener Satz (die Punkte zeigen die Zielstufe, nicht die Stufe, auf der das Kind war)
  assert.deepEqual(untilSureEnding({ goal: 2, finalLevel: 1, goalIsSure: false, finalIsSure: false }), { kind: "near", text: "Auf leicht bist du noch nicht sicher. Für „sicher“ fehlt noch mittel, probier es beim nächsten Mal dort." });
});

test("keine Gedankenstriche in den Texten", () => {
  const texts = [
    goalBar({ levels: [1, 2, 3] })!, goalBar({ levels: [1, 2, 3], recent: recentOf("111") })!, goalBar({ levels: [1, 2, 3], recent: recentOf("11110") })!,
  ].flatMap((bar) => [bar.main, bar.sub ?? ""]);
  const card = goalCardText(1, 2);
  texts.push(card.question, card.yes, card.no);
  for (const kind of [[true, true, 2], [false, true, 1], [false, false, 2], [false, false, 1]] as const) texts.push(untilSureEnding({ goal: 2, finalLevel: kind[2] as Level, goalIsSure: kind[0], finalIsSure: kind[1] }).text);
  for (const text of texts) assert.doesNotMatch(text, /—| – /, text);
});

test("Lange Runde: die Punkte zeigen die ganze Runde (die Regel zählt sie), damit Punkte, Satz und N nicht widersprechen", () => {
  // falsch, falsch, dann 5 richtig auf mittel: 5 von 7 (71 %), nicht sicher. Bisher: 5 volle Punkte und „Noch 2“.
  const round = [...("0011111")].map((ch) => ({ level: 2 as Level, ok: ch === "1" }));
  const bar = goalBar({ levels: [1, 2, 3], roundItems: round, run: 1 })!;
  assert.equal(bar.sure, false);
  assert.equal(bar.dots.length, 7, "alle Aufgaben der Runde als Punkte");
  assert.equal(bar.dots.filter((dot) => dot === "miss").length, 2, "die beiden mit Lösungsweg stehen sichtbar da");
  assert.equal(bar.wholeRound, true);
  assert.match(bar.sub!, /Alle Punkte dieser Runde zählen, höchstens 1 von 5 darf mit Lösungsweg sein/);
  assert.doesNotMatch(bar.sub!, /4 der letzten 5/);
  const list: LsItem[] = round.map((item) => ({ level: 2, ok: item.ok, at: "", run: 1 }));
  assert.equal(bar.need, needMore(list, 1));
  assert.equal(levelStatus([...list, ...Array.from({ length: bar.need }, (): LsItem => ({ level: 2, ok: true, at: "", run: 1 }))]), "sicher", "nach N richtigen wirklich sicher");
  // kurze Runde (bis 5 Aufgaben): wie gehabt 5 Punkte und der Satz „4 der letzten 5“
  const short = goalBar({ levels: [1, 2, 3], roundItems: round.slice(0, 5), run: 1 })!;
  assert.equal(short.dots.length, 5);
  assert.equal(short.wholeRound, false);
  assert.match(short.sub!, /4 der letzten 5/);
  // Obergrenze der Punkte
  assert.equal(dotCount(40), UNTIL_SURE_MAX);
  assert.equal(dotCount(2), 5);
  assert.equal(goalDots(items("0011111"), 7).length, 7);
});

test("Eine höhere sichere Stufe macht die Zielstufe mit sicher (wie levelStatusIn im Lernstand)", () => {
  const recent: RecentByLevel = { 3: items("11110", 3).map(({ ok, run }) => ({ ok, run })) };
  assert.equal(goalBar({ levels: [1, 2, 3], recent })!.sure, true);
  assert.equal(goalSure([1, 2, 3], { recent }), true);
  assert.equal(untilSureOffered([1, 2, 3], { recent }), false);
  // in der Runde: schwer wird sicher, mittel noch nicht angefasst
  const round = [...("11111")].map(() => ({ level: 3 as Level, ok: true }));
  assert.equal(goalBar({ levels: [1, 2, 3], roundItems: round, run: 1 })!.sure, true);
});

test("Pausierte Runde „bis ich sicher bin“: fertig, wenn die Obergrenze oder das Ziel erreicht ist (auch über eine höhere Stufe)", () => {
  const snap = (spec: string, level: Level = 2) => ({ until: { goal: 2, recent: {}, max: 15, run: 1 }, items: [...spec].map((ch) => ({ level, outcome: ch === "1" ? "first" : "failed" })) });
  assert.equal(untilPauseInfo({ items: [] }), null, "feste Runde");
  assert.equal(untilPauseInfo(null), null);
  assert.deepEqual(untilPauseInfo(snap("111")), { finished: false, done: 3 });
  assert.deepEqual(untilPauseInfo(snap("11111")), { finished: true, done: 5 });
  assert.deepEqual(untilPauseInfo(snap("11111", 3)), { finished: true, done: 5 }, "schwer sicher = Ziel erreicht");
  assert.deepEqual(untilPauseInfo(snap("0".repeat(15))), { finished: true, done: 15 });
  assert.deepEqual(untilPauseInfo(snap("")), { finished: false, done: 0 });
});
