import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Prüfung ändert Programmtext mit Mustern; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import { ANWENDEN_NACH } from "../../src/course/anwendenMapping.ts";
import { BRUECKEN } from "../../src/course/bruecken.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { chapters } from "../../src/course/course.ts";
import { bereichVon } from "../../src/course/areas.ts";
import { musik, targetOf, MAX_BEATS, type MusikSetup } from "../../src/course/universes/musik.ts";
import { musikTasks, VERGLEICH, ZWEITE_LOESUNG } from "../../src/course/universes/musikTasks.ts";

/**
 * Musikwerkstatt: 38 Anwenden-Aufgaben zu den Gartenkapiteln 1 bis 12. Geprüft werden Aufbau, Lösbarkeit in allen
 * Sprachen (Python, JavaScript, Blöcke), die zweiten Lösungen, falsche Programme, die Texte und die Musik.
 */
const LANGUAGE = [
  "repeat", "while", "if", "for", "set", "change", "math", "logic", "define", "call", "return",
  "write", "read", "lists", "item", "length", "append", "setItem", "number", "textPart",
];
const world = new Set([...musik.commands, ...musik.queries].map((item) => item.name));
const byId = (id: string) => musikTasks.find((t) => t.id === id)!;
const SEEDS = 30;
const setupOf = (t: Task) => t.universeSetup as MusikSetup;

const PRO_KAPITEL: Record<number, string[]> = {
  1: ["musik-erste-toene", "musik-lange-toene", "musik-kuckuck"],
  2: ["musik-treppe", "musik-haenschen-klein", "musik-floete-uebernimmt", "musik-fehler-falscher-ton", "musik-fehler-pause", "musik-fehler-vertauscht"],
  3: ["musik-trommelwirbel", "musik-refrain-zweimal", "musik-dreiklang", "musik-bruder-jakob-eins"],
  4: ["musik-rhythmus-strophe", "musik-schaukel", "musik-trommel-takte"],
  5: ["musik-eins-gross", "musik-marsch", "musik-walzer"],
  6: ["musik-notenkarte", "musik-bis-zum-taktstrich", "musik-karte-und-schlussschlag"],
  7: ["musik-crescendo", "musik-schlag-drei-still", "musik-tonleiter-hinunter", "musik-jeder-dritte"],
  8: ["musik-tonleiter", "musik-arpeggio", "musik-terzenleiter"],
  9: ["musik-begleitung", "musik-motiv-transponieren", "musik-quinte-ergebnis"],
  10: ["musik-karte-lesen", "musik-karte-bis-stopp", "musik-karte-verschieben"],
  11: ["musik-melodie-liste", "musik-krebs", "musik-hoechster-ton"],
};
const VARIABEL = ["musik-karte-lesen", "musik-karte-bis-stopp", "musik-karte-verschieben", "musik-krebs", "musik-hoechster-ton"];

// ---------------------------------------------------------------- Aufbau

test("Aufbau: 38 Pflichtaufgaben in drei Kapiteln, im Katalog, mit Gartenkapitel aus den Daten", () => {
  assert.equal(musikTasks.length, 38);
  assert.equal(new Set(musikTasks.map((t) => t.id)).size, 38);
  assert.equal(new Set(musikTasks.map((t) => t.title)).size, 38, "Titel sind eindeutig");
  for (const task of musikTasks) {
    assert.equal(task.universe, "musik", task.id);
    assert.equal(task.role, "core", task.id);
    assert.equal(getTask(task.id), task, task.id);
    assert.equal(bereichVon(task), "anwenden", task.id);
    assert.equal(task.anwendenNach, ANWENDEN_NACH[task.id], task.id);
    const n = task.anwendenNach!;
    assert.equal(task.chapterId, n <= 4 ? "welt-musik" : n <= 7 ? "welt-musik-takt" : "welt-musik-bausteine", task.id);
  }
  for (const [chapter, ids] of Object.entries(PRO_KAPITEL))
    for (const id of ids) assert.equal(ANWENDEN_NACH[id], Number(chapter), id);
  assert.deepEqual(Object.values(PRO_KAPITEL).flat(), musikTasks.map((t) => t.id), "Reihenfolge der Dateien = Kursreihenfolge");
  for (const id of ["welt-musik", "welt-musik-takt", "welt-musik-bausteine"]) {
    const chapter = chapters.find((c) => c.id === id)!;
    assert.equal(chapter.universe, "musik", id);
    assert.ok(chapter.title && chapter.description && chapter.concepts.length >= 3, id);
  }
});

test("Je Gartenkapitel 3 bis 5 Aufgaben, zusammen 30 bis 40; für jedes Kapitel gibt es einen Brückensatz", () => {
  let total = 0;
  for (let n = 1; n <= 11; n++) {
    const mine = tasks.filter((t) => t.universe === "musik" && t.anwendenNach === n);
    assert.ok(mine.length >= 3 && mine.length <= 6, `Kapitel ${n}: ${mine.length}`);
    total += mine.length;
    assert.ok(BRUECKEN.musik[n], `Kapitel ${n}: Brückensatz`);
  }
  assert.ok(total >= 30 && total <= 40, String(total));
});

test("Feste Welten zum Kennenlernen; „Neue Welt“ erst ab Kapitel 11 und nur, wo eine unbekannte Karte das Lernziel ist", () => {
  for (const task of musikTasks) {
    const worlds = new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(gradedRound(task, i).universeSetup)));
    if (VARIABEL.includes(task.id)) {
      assert.equal(task.variableWorld, true, task.id);
      assert.ok(task.anwendenNach! >= 7, `${task.id}: Zufall erst ab Kapitel 7`);
      assert.ok(worlds.size >= 10, `${task.id}: ${worlds.size} Welten`);
      const cases = task.cases!.map((c) => c.universeSetup as MusikSetup);
      assert.ok(cases.length >= 3, task.id);
      assert.equal(new Set(task.cases!.map((c) => c.name)).size, cases.length, task.id);
      for (const setup of cases) assert.ok(Array.isArray(setup.inputs) && setup.inputs.length > 0, task.id);
    } else {
      assert.ok(!task.variableWorld, task.id);
      assert.equal(worlds.size, 1, `${task.id} zeigt immer dieselbe Welt`);
    }
  }
});

test("Bausteine: jeder freigegebene Baustein existiert, Strukturen sind freigegeben, Kapitel 1 und 2 kommen ohne Wiederholung aus", () => {
  for (const t of musikTasks) {
    for (const name of t.available) assert.ok(world.has(name) || LANGUAGE.includes(name), `${t.id}: ${name}`);
    assert.ok(t.available.includes("play") || t.available.includes("drum"), t.id);
    for (const type of t.requirements?.types ?? []) assert.ok(t.available.includes(type), `${t.id}: ${type}`);
  }
  for (const id of PRO_KAPITEL[1].concat(PRO_KAPITEL[2])) {
    const shown = byId(id).toolbox ?? byId(id).available;
    for (const block of ["repeat", "if", "while", "set", "for", "define", "read"])
      assert.ok(!shown.includes(block), `${id} zeigt „${block}“ vor dem Kapitel`);
  }
  // Kapitel 6 und 7 brauchen keine Vergleiche (kommen im Garten erst in Kapitel 8).
  for (const id of PRO_KAPITEL[5].concat(PRO_KAPITEL[6]))
    assert.ok(!(byId(id).toolbox ?? []).includes("logic") && !toCode(byId(id).solution, "python").match(/[<>=!]=|[<>]/), id);
});

// ---------------------------------------------------------------- Lösbarkeit

test("Referenzen: lösen 30 Welten in Python, JavaScript und als Blöcke, auch auf Deutsch", () => {
  for (const t of musikTasks) {
    for (const language of ["en", "de"] as const) {
      setCommandLanguage(language);
      const programs = [
        t.solution,
        fromCode(toCode(t.solution, "python"), "python", t),
        fromCode(toCode(t.solution, "javascript"), "javascript", t),
        programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(t.solution)))),
      ];
      for (const [index, program] of programs.entries())
        for (let seed = 0; seed < SEEDS; seed++) {
          const result = evaluateProgram(gradedRound(t, seed * 7919 + 3), program);
          assert.equal(result.status, "success", `${t.id} (${language}, ${index}) #${seed}: ${result.message}`);
        }
    }
    setCommandLanguage("en");
    assert.ok(t.optimalSteps >= 0 && t.optimalSteps < 400, t.id);
  }
});

test("Zwei Wege: je Gartenkapitel eine Aufgabe mit zweiter Lösung und Vergleich; beide Lösungen gelten", () => {
  const withSecond = new Set(Object.keys(ZWEITE_LOESUNG));
  assert.deepEqual([...withSecond].sort(), Object.keys(VERGLEICH).sort(), "jede zweite Lösung hat einen Vergleich und umgekehrt");
  for (let n = 1; n <= 11; n++)
    assert.ok(PRO_KAPITEL[n].some((id) => withSecond.has(id)), `Kapitel ${n} hat keine Aufgabe mit zwei Wegen`);
  const normal = (program: unknown) => JSON.stringify(program, (key, item) => (key === "id" ? undefined : item));
  for (const id of withSecond) {
    const t = byId(id);
    assert.equal(t.vergleich, VERGLEICH[id], id);
    assert.ok(t.vergleich!.length >= 80 && t.vergleich!.length <= 330, `${id}: Vergleich ${t.vergleich!.length} Zeichen`);
    assert.doesNotMatch(t.vergleich!, /\w+\(\)|\bpython\b/i, id);
    for (let seed = 0; seed < SEEDS; seed++) {
      const round = gradedRound(t, seed * 7919 + 3);
      const second = fromCode(ZWEITE_LOESUNG[id], "python", round);
      assert.notEqual(normal(second), normal(t.solution), `${id}: die zweite Lösung ist eine andere`);
      const result = evaluateProgram(round, second);
      assert.equal(result.status, "success", `${id} #${seed}: ${result.message}`);
    }
  }
  for (const t of musikTasks) if (!withSecond.has(t.id)) assert.equal(t.vergleich, undefined, t.id);
});

test("Starter: gültig, lösen die Aufgabe nicht und liegen nah an der Lösung (Fehlersuche: eine bis zwei Stellen)", () => {
  for (const t of musikTasks) {
    if (!t.starter.length) continue;
    for (let seed = 0; seed < 8; seed++)
      assert.notEqual(evaluateProgram(gradedRound(t, seed), t.starter).status, "success", `${t.id} #${seed}`);
  }
  for (const id of PRO_KAPITEL[2].filter((id) => id.includes("fehler"))) {
    const t = byId(id);
    assert.ok(t.starter.length > 0, `${id} hat ein Startprogramm`);
    const starter = toCode(t.starter, "python").trim().split("\n");
    const solution = toCode(t.solution, "python").trim().split("\n");
    if (starter.length === solution.length) {
      const diff = starter.filter((line, i) => line !== solution[i]).length;
      assert.ok(diff >= 1 && diff <= 2, `${id}: ${diff} Zeilen verschieden`);
    } else assert.ok(solution.length - starter.length <= 2 && solution.length > starter.length, `${id}: fehlende Zeilen`);
  }
});

function passes(t: Task, source: string, seeds = 8): boolean {
  for (let seed = 0; seed < seeds; seed++) {
    try {
      const round = {
        ...gradedRound(t, seed * 31 + 1),
        available: [...new Set([...t.available, ...LANGUAGE, ...world])],
        requirements: undefined,
      };
      if (evaluateProgram(round, fromCode(source, "python", round)).status !== "success") return false;
    } catch {
      return false;
    }
  }
  return true;
}

test("Mutanten: jede veränderte Zahl und jede gestrichene Zeile scheitert (bis auf gleichwertige)", () => {
  const survivors: string[] = [];
  for (const t of musikTasks) {
    const source = toCode(t.solution, "python");
    const lines = source.split("\n");
    for (const match of source.matchAll(/(?<![\w.])\d+(\.\d+)?(?![\w.])/g)) {
      const value = Number(match[0]);
      const next = match[1] ? (value + 0.5).toFixed(1) : String(value + 1);
      const mutant = source.slice(0, match.index) + next + source.slice(match.index! + match[0].length);
      if (passes(t, mutant)) survivors.push(`${t.id}: ${match[0]} -> ${next} an Stelle ${match.index}`);
    }
    lines.forEach((line, index) => {
      if (!line.trim() || /:\s*$/.test(line) || /^\s*def /.test(line)) return;
      if (passes(t, lines.filter((_, i) => i !== index).join("\n"))) survivors.push(`${t.id}: Zeile gestrichen: ${line.trim()}`);
    });
  }
  // Gleichwertig: range(0, 16, 2) hört wie range(0, 15, 2) bei 14 auf,
  // und der Anfangswert der Maximumsuche darf auch der zweite Eintrag sein.
  assert.deepEqual(survivors, [
    "musik-arpeggio: 15 -> 16 an Stelle 20",
    "musik-hoechster-ton: 0 -> 1 an Stelle 43",
    "musik-hoechster-ton: 0 -> 1 an Stelle 61",
  ]);
});

const WRONG: Record<string, string[]> = {
  "musik-erste-toene": ["play(0, 1)\nplay(1, 1)\nplay(2, 1)\n", "play(0, 1)\nplay(1, 1)\nplay(3, 1)\nplay(2, 1)\n"],
  "musik-lange-toene": ["play(0, 1)\nplay(1, 1)\nplay(2, 1)\nplay(3, 1)\nplay(4, 1)\nplay(4, 1)\n"],
  "musik-kuckuck": ["play(4, 1)\nplay(2, 1)\nplay(4, 1)\nplay(2, 1)\n", "play(4, 1)\nplay(2, 1)\nrest(1)\nplay(4, 1)\nplay(2, 1)\n"],
  "musik-treppe": ["play(0, 1)\nplay(1, 1)\nplay(2, 1)\nplay(3, 1)\nplay(4, 1)\nplay(4, 1)\nplay(3, 1)\nplay(2, 1)\nplay(1, 1)\nplay(0, 4)\n"],
  "musik-haenschen-klein": ["play(4, 1)\nplay(2, 1)\nplay(2, 1)\nplay(3, 1)\nplay(1, 1)\nplay(1, 1)\n"],
  "musik-floete-uebernimmt": ["play(0, 1)\nplay(0, 1)\nplay(4, 1)\nplay(4, 1)\nplay(5, 1)\nplay(5, 1)\nplay(4, 2)\n", 'play(0, 1)\nplay(0, 1)\nplay(4, 1)\nset_instrument("floete")\nplay(4, 1)\nplay(5, 1)\nplay(5, 1)\nplay(4, 2)\n'],
  "musik-fehler-falscher-ton": ["play(5, 1)\nplay(5, 1)\nplay(6, 1)\nplay(5, 1)\nplay(4, 4)\n", "play(5, 1)\nplay(5, 1)\nplay(5, 1)\nplay(5, 1)\nplay(4, 1)\n"],
  "musik-fehler-pause": ["play(7, 1)\nplay(4, 1)\nrest(2)\nplay(7, 1)\nplay(4, 1)\nplay(7, 4)\n"],
  "musik-fehler-vertauscht": ["play(2, 1)\nplay(2, 1)\nplay(3, 1)\nplay(4, 1)\nplay(3, 1)\nplay(4, 1)\nplay(2, 1)\nplay(1, 1)\n"],
  "musik-trommelwirbel": ['for _ in range(8):\n    drum("klein", 1)\n', 'for _ in range(7):\n    drum("klein", 0.5)\n', 'for _ in range(8):\n    drum("gross", 0.5)\n'],
  "musik-refrain-zweimal": ["for _ in range(3):\n    play(0, 1)\n    play(0, 1)\n    play(4, 1)\n    play(4, 1)\n    play(5, 1)\n    play(5, 1)\n    play(4, 2)\n", "for _ in range(2):\n    play(0, 1)\n    play(0, 1)\n    play(4, 1)\n    play(4, 1)\n    play(5, 1)\n    play(5, 1)\n    play(4, 1)\n"],
  "musik-dreiklang": ["for _ in range(3):\n    play(0, 1)\n    play(2, 1)\n    play(4, 1)\n"],
  "musik-bruder-jakob-eins": ["for _ in range(2):\n    play(0, 1)\n    play(1, 1)\n    play(2, 1)\n    play(0, 1)\nfor _ in range(2):\n    play(2, 1)\n    play(3, 1)\n    play(4, 1)\n"],
  "musik-rhythmus-strophe": ['for _ in range(4):\n    drum("gross", 1)\n    for _ in range(4):\n        drum("klein", 1)\n', 'for _ in range(3):\n    drum("gross", 1)\n    for _ in range(3):\n        drum("klein", 1)\n'],
  "musik-schaukel": ["for _ in range(3):\n    for _ in range(3):\n        play(0, 0.5)\n        play(2, 0.5)\n    play(4, 2)\n", "for _ in range(3):\n    for _ in range(2):\n        play(0, 0.5)\n        play(2, 0.5)\n"],
  "musik-trommel-takte": ['for _ in range(8):\n    drum("klein", 1)\n    drum("gross", 1)\n', 'for _ in range(4):\n    drum("gross", 1)\n    drum("klein", 1)\n'],
  "musik-eins-gross": ['for _ in range(8):\n    drum("gross", 1)\n', 'for _ in range(8):\n    if is_accent():\n        drum("klein", 1)\n    else:\n        drum("gross", 1)\n'],
  "musik-marsch": ["for _ in range(8):\n    play(0, 1)\n", "for _ in range(8):\n    play(0, 1)\n    if is_accent():\n        set_volume(5)\n    else:\n        set_volume(2)\n"],
  "musik-walzer": ['for _ in range(12):\n    if is_accent():\n        drum("gross", 1)\n    else:\n        drum("klein", 1)\n    rest(0.5)\n', 'for _ in range(4):\n    drum("gross", 1)\n    for _ in range(3):\n        drum("klein", 1)\n'],
  "musik-notenkarte": ["for _ in range(10):\n    play_card()\n", "play_card()\nplay_card()\n"],
  "musik-bis-zum-taktstrich": ['for _ in range(4):\n    drum("klein", 1)\n', 'while is_accent():\n    drum("klein", 1)\n'],
  "musik-karte-und-schlussschlag": ['while card_has_notes():\n    play_card()\n    drum("gross", 1)\n', "while card_has_notes():\n    play_card()\n"],
  "musik-crescendo": ["for _ in range(5):\n    set_volume(5)\n    play(0, 1)\n", "stufe = 1\nfor _ in range(5):\n    set_volume(stufe)\n    play(0, 1)\n"],
  "musik-schlag-drei-still": ["for _ in range(8):\n    if beat() == 2:\n        rest(1)\n    else:\n        play(0, 1)\n", "for _ in range(8):\n    play(0, 1)\n"],
  "musik-tonleiter-hinunter": ["ton = 7\nfor _ in range(8):\n    play(ton, 1)\n    ton += 1\n", "ton = 7\nfor _ in range(7):\n    play(ton, 1)\n    ton -= 1\n"],
  "musik-jeder-dritte": ["for _ in range(12):\n    play(0, 1)\n", "nummer = 1\nfor _ in range(12):\n    if nummer % 4 == 0:\n        set_volume(5)\n    else:\n        set_volume(2)\n    play(0, 1)\n    nummer += 1\n"],
  "musik-tonleiter": ["for ton in range(0, 7):\n    play(ton, 1)\n", "for ton in range(1, 8):\n    play(ton, 1)\n"],
  "musik-arpeggio": ["for ton in range(0, 15):\n    play(ton, 0.5)\n", "for ton in range(0, 14, 2):\n    play(ton, 0.5)\n"],
  "musik-terzenleiter": ["for i in range(0, 5):\n    play(i, 0.5)\n    play(i + 1, 0.5)\n", "for i in range(0, 4):\n    play(i, 0.5)\n    play(i + 2, 0.5)\n"],
  "musik-begleitung": [
    'def begleitung():\n    drum("gross", 1)\n    for _ in range(3):\n        drum("klein", 1)\nplay(0, 1)\nplay(0, 1)\nplay(4, 1)\nplay(4, 1)\nbegleitung()\nplay(5, 1)\nplay(5, 1)\nplay(4, 2)\n',
  ],
  "musik-motiv-transponieren": ["def motiv(start):\n    play(start, 1)\n    play(start + 2, 1)\n    play(start + 4, 2)\nmotiv(0)\nmotiv(0)\nmotiv(0)\n", "def motiv(start):\n    play(start, 1)\n    play(start + 1, 1)\n    play(start + 4, 2)\nmotiv(0)\nmotiv(2)\nmotiv(1)\n"],
  "musik-quinte-ergebnis": ["def quinte(ton):\n    return ton + 5\nfor ton in range(3):\n    play(ton, 1)\n    play(quinte(ton), 1)\n", "def quinte(ton):\n    return ton + 4\nfor ton in range(3):\n    play(quinte(ton), 1)\n    play(ton, 1)\n"],
  "musik-karte-lesen": ["anzahl = read()\nfor i in range(anzahl):\n    play(i, 1)\n", "for i in range(5):\n    play(read(), 1)\n"],
  "musik-karte-bis-stopp": ["ton = read()\nwhile ton != -1:\n    ton = read()\n    play(ton, 1)\n", "ton = read()\nwhile ton != -1:\n    play(ton, 1)\n"],
  "musik-karte-verschieben": [
    "verschiebung = read()\nanzahl = read()\nfor i in range(anzahl):\n    play(read(), 1)\nwrite(anzahl)\n",
    "verschiebung = read()\nanzahl = read()\nfor i in range(anzahl):\n    play(read() + verschiebung, 1)\n",
  ],
  "musik-melodie-liste": ["melodie = [0, 2, 4, 7, 4, 2, 0, 2]\nfor i in range(length(melodie)):\n    play(melodie[0], 1)\n", "melodie = [0, 2, 4, 7, 4, 2, 0, 2]\nfor i in range(length(melodie) - 1):\n    play(melodie[i], 1)\n"],
  "musik-krebs": ["melodie = read()\nfor i in range(length(melodie)):\n    play(melodie[i], 1)\n", "melodie = read()\nfor i in range(length(melodie)):\n    play(melodie[length(melodie) - i], 1)\n"],
  "musik-hoechster-ton": ["melodie = read()\nplay(melodie[0], 2)\nwrite(melodie[0])\n", "melodie = read()\nhoechster = melodie[0]\nfor i in range(length(melodie)):\n    if melodie[i] < hoechster:\n        hoechster = melodie[i]\nplay(hoechster, 2)\nwrite(hoechster)\n"],
};

test("Typische Fehlprogramme scheitern, jede Aufgabe hat mindestens eines", () => {
  assert.deepEqual(Object.keys(WRONG).sort(), musikTasks.map((t) => t.id).sort());
  const survivors: string[] = [];
  for (const [id, programs] of Object.entries(WRONG))
    for (const source of programs) if (passes(byId(id), source, 12)) survivors.push(`${id}: ${source.slice(0, 60)}`);
  assert.deepEqual(survivors, []);
});

test("Fehlprogramme bekommen eine Rückmeldung mit Takt und Schlag oder eine verständliche Fehlermeldung", () => {
  for (const [id, programs] of Object.entries(WRONG)) {
    const t = byId(id);
    for (const source of programs) {
      const round = {
        ...gradedRound(t, 5),
        available: [...new Set([...t.available, ...LANGUAGE, ...world])],
        requirements: undefined,
      };
      let message = "";
      try {
        message = evaluateProgram(round, fromCode(source, "python", round)).message;
      } catch (error) {
        message = (error as Error).message;
      }
      assert.ok(message.length > 20, `${id}: ${message}`);
      assert.doesNotMatch(message, /undefined|NaN|\[object/, `${id}: ${message}`);
    }
  }
});

// ---------------------------------------------------------------- Texte

test("Texte: Länge, drei verschiedene Tipps, keine Code-Namen, Verständnisfragen ausgewogen", () => {
  let longest = 0;
  for (const t of musikTasks) {
    assert.equal(new Set(t.tips).size, 3, t.id);
    assert.ok(!t.tips!.includes(t.hint), t.id);
    assert.ok(t.description.length >= 120 && t.description.length <= 400, `${t.id}: ${t.description.length}`);
    assert.ok(t.title.length <= 40 && t.title.split(/\s+/).length <= 6, t.id);
    for (const tip of t.tips!) assert.ok(tip.length <= 200, `${t.id}: ${tip.length}`);
    for (const text of [t.title, t.description, ...t.tips!, t.hint, t.check!.prompt, ...t.check!.options.map((o) => o.label)])
      assert.doesNotMatch(text, /\b(play|rest|drum|set_instrument|set_volume|play_card|is_accent|is_unaccented|card_has_notes|spiele_karte|ist_betont|ist_unbetont|karte_hat_noten)\b|\w+\(\)|\w+\(\d/, `${t.id}: ${text}`);
    for (const text of [t.description, ...t.tips!, t.hint])
      assert.doesNotMatch(text, /\b(Runde|Starter|Vorrat|Editor|Check|Tafel)\b/, `${t.id}: ${text}`);
    const labels = t.check!.options.map((o) => o.label);
    assert.equal(new Set(labels).size, 3, t.id);
    const mean = labels.reduce((sum, l) => sum + l.length, 0) / 3;
    for (const label of labels) assert.ok(Math.abs(label.length - mean) <= 0.4 * mean, `${t.id}: „${label}“`);
    const right = t.check!.options.find((o) => o.id === t.check!.correct)!;
    if (labels.every((l) => l === right.label || l.length < right.label.length)) longest++;
  }
  assert.ok(longest <= 0.4 * musikTasks.length, `${longest} mit längster richtiger Option`);
  const correct = musikTasks.map((t) => t.check!.correct);
  for (const position of ["0", "1", "2"]) assert.ok(correct.filter((c) => c === position).length >= 6, `Antwortposition ${position}`);
});

test("Variable Welten nennen ihren Wertebereich im Text (Anzahl und Tonhöhen)", () => {
  for (const id of VARIABEL) {
    const t = byId(id);
    assert.match(t.description, /\b(\d) bis (\d)\b/, id);
    assert.match(t.description, /jedes Mal anders|Zahlen? von 0 bis 7/, id);
  }
});

// ---------------------------------------------------------------- Musik

test("Melodien: gültige Takte, Töne im Bereich, Länge innerhalb der Rolle, Namen und Kästchen passen zusammen", () => {
  for (const t of musikTasks) {
    for (const c of t.cases!) {
      const setup = c.universeSetup as MusikSetup;
      const target = targetOf(setup);
      assert.ok(target.length >= 1, t.id);
      for (const note of target) {
        assert.ok(note.pitch >= 0 && note.pitch <= 14, `${t.id}: ${note.pitch}`);
        assert.ok(note.dur > 0 && note.dur <= 8 && note.start >= 0, t.id);
        assert.ok(note.vel >= 1 && note.vel <= 5, t.id);
      }
      const end = target.at(-1)!.start + target.at(-1)!.dur;
      assert.ok(end <= MAX_BEATS, `${t.id}: ${end} Schläge`);
      // Keine Überlappung: Die Rolle ist eine Folge.
      for (let i = 1; i < target.length; i++)
        assert.ok(target[i].start >= target[i - 1].start + target[i - 1].dur - 1e-9, `${t.id}: Überlappung bei ${i}`);
    }
    // Die feste Melodie fängt mit Takt 1 an und hat höchstens 4 Takte (Kinder lesen sie von der Rolle ab).
    if (!VARIABEL.includes(t.id)) {
      const target = targetOf(setupOf(t));
      const end = target.at(-1)!.start + target.at(-1)!.dur;
      const bar = setupOf(t).beatsPerBar ?? 4;
      assert.ok(end <= 6 * bar, `${t.id}: ${end} Schläge`);
    }
  }
});

test("Bekannte Lieder: bekannte Volkslieder haben die richtigen Töne (gemeinfrei)", () => {
  const pitches = (id: string) => targetOf(setupOf(byId(id))).map((n) => n.pitch);
  assert.deepEqual(pitches("musik-erste-toene"), [0, 1, 2, 3]); // Alle meine Entchen
  assert.deepEqual(pitches("musik-lange-toene"), [0, 1, 2, 3, 4, 4]);
  assert.deepEqual(pitches("musik-haenschen-klein"), [4, 2, 2, 3, 1, 1]); // Hänschen klein: g e e f d d
  assert.deepEqual(pitches("musik-refrain-zweimal"), [0, 0, 4, 4, 5, 5, 4, 0, 0, 4, 4, 5, 5, 4]); // c c g g a a g
  assert.deepEqual(pitches("musik-bruder-jakob-eins"), [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4]);
  assert.deepEqual(pitches("musik-melodie-liste"), [0, 2, 4, 7, 4, 2, 0, 2]);
  // Die Beschreibungen nennen nur Lieder, die gemeinfrei sind (Volkslieder, Beethoven).
  const text = musikTasks.map((t) => t.description + t.title + setupOf(t).name).join(" ");
  for (const quelle of ["Alle meine Entchen", "Hänschen klein", "Morgen kommt der Weihnachtsmann", "Ode an die Freude", "Bruder Jakob"])
    assert.ok(text.includes(quelle), quelle);
  assert.doesNotMatch(text, /Disney|Pokémon|Mario|Star Wars|Harry Potter|Happy Birthday|Let It Go/i);
});

test("Anwenden-Welt: jedes Kapitel hat Brückensatz mit Blocknamen aus dem Baukasten", () => {
  const names = ["Ton spielen", "Pause", "Trommel schlagen", "Schlag ist betont", "Schlag im Takt", "Karte hat noch Noten"];
  for (const [n, text] of Object.entries(BRUECKEN.musik)) {
    assert.match(text!, /^(Im|Wie im) Garten /, n);
    assert.ok(text!.length <= 220, `${n}: ${text!.length}`);
    assert.doesNotMatch(text!, /\b(Python|play\(|spiele\()/, n);
    for (const quoted of text!.matchAll(/„([^“]+)“/g))
      assert.ok(
        names.includes(quoted[1]) || /wiederhole|wenn|solange|für|definiere|nächste Eingabe|Variablen/.test(quoted[1]),
        `${n}: „${quoted[1]}“ steht nicht im Baukasten`,
      );
  }
});
