// Tests: Runde „bis ich sicher bin“ (BlockSession mit untilSure): Stoppbedingung = levelStatus der Zielstufe (bisherige Aufgaben
// plus Runde), Obergrenze 15, Karte „Weiter auf mittel?“ beim Start unterhalb des Ziels (und ihre Pause), Pausieren/Fortsetzen
// npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/ui/bis-sicher.test.ts (test:ui)

import { test } from "node:test";
import assert from "node:assert/strict";
import { BlockSession } from "../content/session.ts";
import type { BlockDef, Level } from "../content/types.ts";
import type { Outcome } from "../content/progress.ts";
import { GOAL_CARD_GAP, goalCardText, levelItemsWith, nextRun, UNTIL_SURE_MAX, type RecentByLevel } from "../shared/goal.ts";
import { levelStatus, sureTopOf } from "../shared/sure.ts";
import { blockDefs } from "../content/index.ts";
import { geklapptWorte, goalBar, goalTexts } from "../shared/goal.ts";
import { STATUS_TEXT, SURE_TEXT } from "../shared/lernstand.ts";
import { goalLevelsOf, untilSureOfferedFor } from "./untilSure.tsx";
import { DEFAULT_START_COUNT, startCount } from "../../../../packages/kern/src/ui/starts.ts";

const block: BlockDef = {
  id: "bs-test",
  levels: [1, 2, 3],
  generate: (level: Level, rng: () => number) => {
    const a = 2 + Math.floor(rng() * 80 * level);
    const b = 2 + Math.floor(rng() * 80);
    return { steps: [{ instruction: "Rechne.", content: [{ t: "text", parts: [`${a} · ${b} = `, { gap: "number", answer: a * b }] }], hint: "x", explanation: `${a} · ${b} = ${a * b}` }] };
  },
} as unknown as BlockDef;

const recentOf = (spec: string, level: Level = 2, run0 = 1): RecentByLevel => ({ [level]: [...spec].map((ch, i) => ({ ok: ch === "1", run: run0 + Math.floor(i / 6) })) });
const outcome = (ch: string): Outcome => (ch === "1" ? "first" : ch === "2" ? "second" : "failed");

/** Runde spielen: je Zeichen eine Aufgabe ("1" erster Versuch, "2" zweiter Versuch, "0" Lösungsweg), bis die Sitzung fertig ist */
function play(session: BlockSession, script: string) {
  const suggestions: (ReturnType<BlockSession["record"]>)[] = [];
  for (const ch of script) {
    if (session.finished) break;
    assert.ok(session.next(), "es gibt noch eine Aufgabe");
    suggestions.push(session.record(outcome(ch)));
  }
  return suggestions;
}

const open = (recent: RecentByLevel | undefined, startLevel: Level = 2) => new BlockSession({ block, startLevel, untilSure: { recent } });

test("feste Runden bleiben unverändert (keine Karte, kein offenes Ende)", () => {
  const session = new BlockSession({ block, count: 5, startLevel: 2 });
  assert.equal(session.count, 5);
  assert.equal(session.openEnd, false);
  play(session, "11111111");
  assert.equal(session.items.length, 5, "nach der festen Anzahl ist Schluss");
  assert.equal(session.finished, true);
});

test("Obergrenze: höchstens 15 Aufgaben, count ist die Obergrenze", () => {
  const session = open(undefined);
  assert.equal(session.count, UNTIL_SURE_MAX);
  assert.equal(session.openEnd, true);
  play(session, "0".repeat(30));
  assert.equal(session.items.length, 15);
  assert.equal(session.finished, true);
  assert.equal(session.untilSureReached, false);
  assert.equal(session.next(), null);
});

test("Stopp, sobald die Zielstufe nach levelStatus sicher ist: 5 richtige aus dem Stand null", () => {
  const session = open(undefined);
  play(session, "1111111");
  assert.equal(session.items.length, 5);
  assert.equal(session.untilSureReached, true);
  assert.equal(session.finished, true);
});

test("Stopp: 4 von 5 genügen (auch der 2. Versuch zählt), nicht früher", () => {
  const session = open(undefined);
  play(session, "11021111");
  // 1,1,0,2,1 → 4 von 5 ohne Lösungsweg: sicher nach der 5. Aufgabe
  assert.equal(session.items.length, 5);
  assert.equal(session.untilSureReached, true);
  const early = open(undefined);
  play(early, "1101");
  assert.equal(early.finished, false, "nach 4 Aufgaben reichen auch 3 von 4 nicht (Regel: mindestens 5 Aufgaben)");
});

test("Stopp rechnet bisherige Aufgaben der Zielstufe mit (letzte 5 über Rundengrenzen)", () => {
  const session = open(recentOf("1111", 2, 1));
  play(session, "1111");
  assert.equal(session.items.length, 1, "4 richtige davor, eine weitere genügt");
  assert.equal(session.untilSureReached, true);
});

test("Stopp = levelStatus der Zielstufe zu jedem Zeitpunkt (viele Folgen, mit und ohne bisherige Aufgaben)", () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let t = 0; t < 300; t++) {
    const prior = Array.from({ length: Math.floor(rnd() * 11) }, () => (rnd() < 0.55 ? "1" : "0")).join("");
    const recent = prior ? recentOf(prior.slice(-10)) : undefined;
    const session = open(recent);
    const run = nextRun(recent);
    const script = Array.from({ length: 30 }, () => (rnd() < 0.65 ? "1" : "0")).join("");
    for (const ch of script) {
      if (session.finished) break;
      session.next();
      session.record(outcome(ch));
      // an jeder Stelle: fertig genau dann, wenn levelStatus der Zielstufe „sicher“ ergibt (oder 15 erreicht)
      const sure = levelStatus(levelItemsWith(recent, 2, session.items.map((i) => ({ level: i.level, ok: i.outcome !== "failed" })), run)) === "sicher";
      assert.equal(session.finished, sure || session.items.length >= UNTIL_SURE_MAX, `${prior} + ${script.slice(0, session.items.length)}`);
    }
  }
});

test("Start unterhalb des Ziels: Karte, sobald die gestartete Stufe sicher ist; genau dieser Text", () => {
  // leicht ist schon sicher (fünf richtige davor), das Ziel mittel noch nicht
  const session = open(recentOf("11111", 1), 1);
  assert.equal(session.currentState.level, 1);
  const [first] = play(session, "1");
  assert.deepEqual(first?.direction, "harder");
  assert.equal(first?.level, 2);
  assert.deepEqual(first?.text, goalCardText(1, 2));
  assert.equal(first?.text?.question, "Leicht klappt schon! Sicher wirst du nur auf mittel. Weiter auf mittel?");
  assert.equal(first?.text?.yes, "Auf mittel weiter");
  assert.equal(first?.text?.no, "Noch auf leicht üben");
});

test("Karte erst, wenn die gestartete Stufe sicher ist (nicht vorher)", () => {
  const session = open(undefined, 1);
  const suggestions = play(session, "1111");
  assert.ok(suggestions.every((s) => s === null || s.text === undefined), "nach 1 bis 4 Aufgaben noch keine Karte (leicht noch nicht sicher)");
  assert.equal(suggestions.filter((s) => s?.text).length, 0);
  const [fifth] = play(session, "1");
  assert.ok(fifth?.text, "mit der 5. Aufgabe ist leicht sicher: Karte");
});

test("Bleibt das Kind unten, kommt die Karte frühestens nach GOAL_CARD_GAP weiteren Aufgaben erneut (Vorgabe: mindestens 4)", () => {
  const session = open(recentOf("11111", 1), 1);
  const all = play(session, "1".repeat(1 + 2 * GOAL_CARD_GAP));
  const cardAt = all.map((s, i) => (s?.text ? i + 1 : 0)).filter(Boolean);
  assert.deepEqual(cardAt, [1, 1 + GOAL_CARD_GAP, 1 + 2 * GOAL_CARD_GAP], "nach Aufgabe 1, dann je GOAL_CARD_GAP weitere Aufgaben später");
  assert.ok(GOAL_CARD_GAP >= 4, "Vorgabe: frühestens nach 4 weiteren Aufgaben");
  // Ablehnen = weiterspielen auf leicht: die Aufgaben bleiben auf leicht
  assert.ok(session.items.every((item) => item.level === 1));
});

test("Zustimmen (Stufenwechsel der Runde): ab der nächsten Aufgabe mittel, Ziel zählt weiter nur auf mittel", () => {
  const session = open(recentOf("11111", 1), 1);
  const [card] = play(session, "1");
  session.setLevel(card!.level);
  assert.equal(session.next()!.task.level, 2);
  play(session, "1111");
  // die Aufgabe auf leicht zählt nicht für mittel: erst 4 richtige auf mittel, noch nicht sicher (weniger als 5 Aufgaben)
  assert.equal(session.untilSureReached, false);
  play(session, "1");
  assert.equal(session.untilSureReached, true);
  assert.equal(session.finished, true);
  assert.equal(session.items.length, 6);
});

test("Keine Karte auf oder über der Zielstufe; „schwerer?“ gibt es in dieser Runde nicht", () => {
  const session = open(undefined, 2);
  const all = play(session, "1111");
  assert.ok(all.every((s) => s === null), "mittel: Treffer in Folge, aber kein „schwerer?“");
});

test("„leichter?“ gibt es wie sonst (nach mehreren nicht gelösten Aufgaben)", () => {
  const session = open(undefined, 2);
  const all = play(session, "000");
  assert.equal(all.at(-1)?.direction, "easier");
  assert.equal(all.at(-1)?.text, undefined);
});

test("Pausieren und Fortsetzen: Obergrenze, Zielstufe, bisherige Aufgaben, Kennung und Stand der Karte bleiben", () => {
  const session = open(recentOf("11111", 1), 1);
  play(session, "1");
  const snapshot = JSON.parse(JSON.stringify(session.snapshot()));
  const again = BlockSession.restore(block, snapshot);
  assert.equal(again.openEnd, true);
  assert.equal(again.count, UNTIL_SURE_MAX);
  assert.equal(again.untilGoal, 2);
  assert.equal(again.untilRun, session.untilRun);
  assert.deepEqual(again.untilRecent, session.untilRecent);
  // die Karte kam gerade (nach Aufgabe 1): in den nächsten GOAL_CARD_GAP - 1 Aufgaben keine neue, dann wieder
  const next = play(again, "1".repeat(GOAL_CARD_GAP));
  assert.deepEqual(next.map((s) => !!s?.text), [...Array(GOAL_CARD_GAP - 1).fill(false), true]);
  // feste Runde: kein Feld „until“ im Snapshot
  assert.equal("until" in new BlockSession({ block, count: 5, startLevel: 2 }).snapshot(), false);
});

test("Übungen mit nur einer Stufe haben kein offenes Ende", () => {
  const one = new BlockSession({ block: { ...block, levels: [1] } as BlockDef, count: 6, startLevel: 1, untilSure: {} });
  assert.equal(one.openEnd, false);
  assert.equal(one.count, 6);
});

test("Stufe über dem Ziel: wird schwer sicher, endet die Runde (wie levelStatusIn im Lernstand), auch beim Start auf schwer", () => {
  const session = open(undefined, 3);
  play(session, "1111");
  assert.equal(session.finished, false);
  play(session, "1");
  assert.equal(session.untilSureReached, true, "schwer sicher gilt für das Ziel mittel");
  assert.equal(session.finished, true);
  assert.equal(session.items.length, 5);
  // Gleichstand mit dem Server-Stand: sureTopOf über dieselben Aufgaben ergibt mindestens die Zielstufe
  const list = [1, 2, 3].flatMap((level) => session.levelItems(level as Level));
  assert.ok(sureTopOf(list, block.levels) >= 2);
  // Wechsel in der Runde von mittel auf schwer: Aufgaben je Stufe richtig zugeordnet
  const switched = open(undefined, 2);
  play(switched, "11");
  switched.setLevel(3);
  play(switched, "1111");
  assert.equal(switched.untilSureReached, false, "erst 4 Aufgaben auf schwer");
  play(switched, "1");
  assert.equal(switched.untilSureReached, true, "5 Aufgaben auf schwer");
  assert.equal(switched.items.length, 7);
});

test("Pausierte Runde: beim Fortsetzen zählt der aktuelle Stand (recent) mit neuer Kennung", () => {
  const session = open(recentOf("11", 2, 1), 2);
  play(session, "11");
  const snapshot = JSON.parse(JSON.stringify(session.snapshot()));
  const fresh = recentOf("1111", 2, 5);
  const again = BlockSession.restore(block, snapshot, undefined, fresh);
  assert.deepEqual(again.untilRecent, fresh);
  assert.equal(again.untilRun, nextRun(fresh));
  assert.equal(again.items.length, 2);
  // ohne frischen Stand bleibt alles wie gespeichert
  assert.deepEqual(BlockSession.restore(block, snapshot).untilRecent, session.untilRecent);
});

test("Ziel nur bei mehreren Stufen: Übungen mit einer Stufe (alle eingebauten) und unbekannte Übungen haben weder Zielstufe noch Leiste noch Knopf", () => {
  // Level des Spiels (feste Welten, Kurse) sind keine Übungen des Katalogs: goalLevelsOf kennt sie nicht
  assert.deepEqual(goalLevelsOf("kurs-oder-spiel-level"), []);
  assert.equal(untilSureOfferedFor("kurs-oder-spiel-level", null), false);
  for (const def of blockDefs.filter((d) => d.levels.length === 1)) {
    assert.equal(goalLevelsOf(def.id).length, 1, def.id);
    assert.equal(untilSureOfferedFor(def.id, null), false, def.id);
    assert.equal(goalBar({ levels: goalLevelsOf(def.id) }), null, def.id);
  }
  // mit mehreren Stufen gäbe es Ziel, Leiste und Knopf (Auswahl und Texte kommen aus dem Kern)
  assert.notEqual(goalBar({ levels: [1, 2, 3] }), null);
});

test("Wörter der Leiste in Informatik: „nicht gescheitert“ statt „ohne Lösungsweg“", () => {
  const bar = goalBar({ levels: [1, 2, 3] })!;
  assert.equal(bar.main, "Schaffe 4 von 5 Aufgaben auf mittel, dann bist du sicher.");
  assert.equal(bar.sub, "Sicher: 4 der letzten 5 Aufgaben auf mittel nicht gescheitert. Auch der 2. Versuch zählt.");
  assert.doesNotMatch(JSON.stringify(bar), /Lösungsweg/);
  // geübt: Hauptzeile und Regelzeile nennen dasselbe Wort (nie „richtig“ oder „Lösungsweg“)
  const own = goalTexts({ level: 2, need: 2, sure: false, untouched: false }, geklapptWorte());
  assert.equal(own.main, "Noch 2 geschaffte Aufgaben auf mittel, dann bist du sicher.");
  assert.equal(own.sub, "Sicher: 4 der letzten 5 Aufgaben auf mittel nicht gescheitert. Auch der 2. Versuch zählt.");
  const whole = goalTexts({ level: 2, need: 2, sure: false, untouched: false, wholeRound: true }, geklapptWorte()).sub ?? "";
  assert.match(whole, /höchstens 1 von 5 darf gescheitert sein/);
  assert.doesNotMatch(own.main + own.sub + whole, /Lösungsweg|richtig/);
  // die Sätze zu „sicher“ und „noch schwierig“ kommen aus demselben Wort
  assert.match(SURE_TEXT, /nicht gescheitert/);
  assert.doesNotMatch(SURE_TEXT + STATUS_TEXT.hilfe, /Lösungsweg/);
});

test("Anzahl 6 aus alten Einträgen und Adressen bleibt gültig (Kind wählt), neue Vorauswahl ist 5", () => {
  assert.equal(startCount("child", 6, 0, 6), 6);
  assert.equal(startCount("child", 6, 0, 10), 10);
  assert.equal(startCount("child", 6), DEFAULT_START_COUNT);
  assert.equal(DEFAULT_START_COUNT, 5);
  assert.equal(startCount("child", 6, 0, 0), DEFAULT_START_COUNT);
  assert.equal(startCount("child", 6, 0, 99), DEFAULT_START_COUNT);
});
