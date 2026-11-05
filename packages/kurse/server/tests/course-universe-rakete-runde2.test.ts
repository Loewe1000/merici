import test from "node:test";
import assert from "node:assert/strict";
import { fromCode, toCode } from "../../src/course/code.ts";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import {
  raketeAusweichenTasks,
  raketeFlugTasks,
  raketeFunkTasks,
  raketeKryptoTasks,
  raketeTasks,
} from "../../src/course/universes/raketeTasks.ts";
import {
  FUNK_POOL,
  rakete,
  type RaketeSetup,
} from "../../src/course/universes/rakete.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

const all = raketeTasks;
const byId = (id: string): Task => all.find((task) => task.id === id)!;

/** Anteil der Zufallswelten (Seeds 0 bis 59), die das Programm bestehen. */
function passRate(
  task: Task,
  source: string,
  graded = true,
  seeds = 60,
): number {
  let passed = 0;
  for (let seed = 0; seed < seeds; seed++) {
    const round = graded
      ? gradedRound(task, seed * 7919 + 5)
      : instantiateWorld(task, seed * 7919 + 5);
    const evaluation = evaluateProgram(
      { ...round, requirements: undefined },
      fromCode(source, "python", task),
    );
    if (evaluation.status === "success") passed++;
  }
  return passed / seeds;
}

/** Anteil der Welten, in denen die Musterlösung der Welt (eigene oder die der Aufgabe) besteht. */
const FORMEL = (task: Task) => {
  let passed = 0;
  for (let seed = 0; seed < 10; seed++) {
    const round = gradedRound(task, seed * 7919 + 5);
    if (evaluateProgram(round, round.solution).status === "success") passed++;
  }
  return passed / 10;
};
const fromCodeSolution = (task: Task) => toCode(task.solution, "python");

test("Referenzlösungen bestehen alle bewerteten Zufallswelten", () => {
  for (const task of all) assert.equal(FORMEL(task), 1, task.id);
});

test("Spur der Station: eine Abfrage pro Reihe scheitert, eine einzige besteht", () => {
  const perRow =
    "while not docked():\n    if lane() < station_lane():\n        steer_right()\n    else:\n        if lane() > station_lane():\n            steer_left()\n        else:\n            fly()\n";
  const unused = "ziel = station_lane()\nwhile not docked():\n    fly()\n";
  const twiceInOneState =
    "a = station_lane()\nb = station_lane()\nziel = a\nwhile not docked():\n    if lane() < ziel:\n        steer_right()\n    else:\n        if lane() > ziel:\n            steer_left()\n        else:\n            fly()\n";
  const task = byId("rakete-spur-merken");
  assert.equal(passRate(task, perRow, false), 0);
  // Nur in der Welt „Station in der Startspur“ genügt Geradeausfliegen.
  assert.ok(passRate(task, unused, false) <= 0.25);
  assert.equal(
    passRate(task, twiceInOneState, false),
    1,
    "mehrfache Auswertung im selben Zustand kostet nichts",
  );
  const evaluation = evaluateProgram(
    { ...task, requirements: undefined },
    fromCode(perRow, "python", task),
  );
  assert.match(evaluation.message, /Spur der Station \d+-mal abgefragt/);
  assert.doesNotMatch(evaluation.message, /[a-z]+[A-Z]|\(\)/);
});

test("Funkpeilung: eine Abfrage pro Reihe scheitert, der Referenzkurs besteht in jeder Zufallswelt", () => {
  const task = byId("rakete-funkpeilung");
  const perRow =
    "while not docked():\n    if lane() < station_lane() and not asteroid_right():\n        steer_right()\n    else:\n        if lane() > station_lane() and not asteroid_left():\n            steer_left()\n        else:\n            if not asteroid_ahead():\n                fly()\n            else:\n                if asteroid_right():\n                    steer_left()\n                else:\n                    steer_right()\n";
  assert.equal(passRate(task, perRow, false), 0);
  assert.equal(passRate(task, fromCodeSolution(task), false), 1);
  for (let seed = 0; seed < 60; seed++)
    assert.deepEqual(
      (instantiateWorld(task, seed).universeSetup as RaketeSetup).maxQueries,
      { stationLane: 1 },
    );
});

test("Abfragezähler: pro Zustand einmal, ohne Budget kein Zustand", () => {
  const setup: RaketeSetup = {
    field: ["...", "...", "..."],
    lane: 1,
    station: 0,
    maxQueries: { stationLane: 1 },
  };
  const state = rakete.create(setup);
  for (let i = 0; i < 5; i++) rakete.ask(state, "stationLane", [], setup);
  assert.equal(state.queries!.stationLane, 1);
  rakete.run(state, "steerLeft", [], setup);
  rakete.ask(state, "stationLane", [], setup);
  assert.equal(state.queries!.stationLane, 2);
  assert.match(
    rakete.goal(state, setup, { output: [], variables: {}, steps: 0 })[0],
    /2-mal/,
  );
  assert.equal(
    rakete.create({ ...setup, maxQueries: undefined }).queries,
    undefined,
  );
});

test("Weltmeldungen nennen weder Code-Namen noch fehlende Sensoren", () => {
  const setup: RaketeSetup = {
    field: ["...", ".#.", "..."],
    lane: 0,
    station: 0,
  };
  const state = rakete.create(setup);
  assert.throws(
    () => rakete.run(state, "steerLeft", [], setup),
    (e: Error) => !/Sensor|asteroid/i.test(e.message),
  );
  assert.throws(
    () => rakete.run(state, "steerRight", [], setup),
    (e: Error) =>
      /Plane einen anderen Kurs/.test(e.message) && !/Sensor/.test(e.message),
  );
  const funk = byId("funk-umkehren").universeSetup as RaketeSetup;
  assert.throws(
    () => rakete.run(rakete.create(funk), "fly", [], funk),
    (e: Error) =>
      /„gib … aus“/.test(e.message) && !/read|write/.test(e.message),
  );
  const sent = rakete.goal(rakete.create(funk), funk, {
    output: [],
    variables: {},
    steps: 0,
  });
  assert.match(sent[0], /„gib … aus“/);
  assert.doesNotMatch(sent[0], /write/);
});

test("feste Funk-Antworten scheitern in mindestens 90 % der bewerteten Welten", () => {
  const hard: [string, string][] = [
    ["funk-buchstaben-zaehlen", "write(14)\n"],
    ["funk-buchstaben-zaehlen", "write(16)\n"],
    ["funk-umkehren", 'write("ALLES IN ORDNUNG")\n'],
    ["funk-position-im-alphabet", "write(0)\n"],
    ["funk-caesar-entschluesseln", 'write("MOND IN SICHT")\n'],
    ["funk-caesar-knacken", "write(5)\n"],
    ["funk-caesar-knacken", "write(24)\n"],
    ["funk-gartenzaun", 'write("TREFFPUNKTISTDERMOND")\n'],
  ];
  for (const [id, source] of hard)
    assert.ok(passRate(byId(id), source) <= 0.1, `${id}: ${source}`);
  for (const task of raketeFunkTasks)
    assert.equal(task.requirements?.extraRounds, 2, task.id);
});

test("Knacken: erster Buchstabe oder fehlendes % 26 scheitern fast immer", () => {
  const task = byId("funk-caesar-knacken");
  const stelle =
    "def stelle(buchstabe):\n    for i in range(26):\n        if text_part(alphabet(), i, i + 1) == buchstabe:\n            return i\n";
  const first = `${stelle}geheim = read()\nwrite((stelle(text_part(geheim, 0, 1)) - stelle("E")) % 26)\n`;
  assert.ok(passRate(task, first) <= 0.1, "erster Buchstabe");
  const noMod = fromCodeSolution(task).replace(" % 26", "");
  assert.notEqual(noMod, fromCodeSolution(task));
  assert.ok(passRate(task, noMod) <= 0.3, "ohne Modulo");
  assert.ok(FUNK_POOL.crack.filter((word) => word.startsWith("E")).length <= 1);
  // Die Welten wählen den Schlüssel gleichmäßig (verschiedene Antworten); den Umbruch hinter dem Z
  // (Schlüssel ab 22) prüfen die festen Fälle der Aufgabe.
  const keys = new Set<number>();
  for (let seed = 0; seed < 60; seed++)
    keys.add(
      (instantiateWorld(task, seed).universeSetup as RaketeSetup).funk!.key ??
        0,
    );
  assert.ok(keys.size >= 15, `${keys.size} verschiedene Schlüssel`);
  const wrapCases = task.cases!.filter(
    (item) =>
      ((item.universeSetup as RaketeSetup).funk!.key ?? 0) >= 22,
  );
  assert.ok(wrapCases.length >= 3);
});

test("die richtige Antwort ist je Welt in höchstens 40 % der Aufgaben die längste", () => {
  for (const group of [
    raketeFlugTasks,
    raketeAusweichenTasks,
    raketeFunkTasks,
    raketeKryptoTasks,
  ]) {
    const longest = group.filter((task) => {
      const check = task.check!;
      const correct = check.options.find(
        (option) => option.id === check.correct,
      )!;
      return check.options.every(
        (option) =>
          option === correct || option.label.length < correct.label.length,
      );
    });
    assert.ok(
      longest.length / group.length <= 0.4,
      `${group[0].chapterId}: ${longest.map((t) => t.id)}`,
    );
  }
});

test("Hinweis ist nie gleich einem Tipp, Texte nennen keine Code-Namen der Funkblöcke", () => {
  for (const task of all) {
    assert.ok(!task.tips!.includes(task.hint), task.id);
    for (const tip of task.tips!)
      assert.doesNotMatch(
        tip,
        /text_part|\blength\(|\bread\(|\bwrite\b/,
        `${task.id}: ${tip}`,
      );
  }
  assert.match(byId("funk-umkehren").description, /TBUALRE NEKCODNA/);
});

test("Spur merken: zwei Solange-Schleifen aus dem Aufgabentext bestehen über 60 Seeds", () => {
  const task = byId("rakete-spur-merken");
  const twoLoops =
    "ziel = station_lane()\nwhile lane() < ziel:\n    steer_right()\nwhile lane() > ziel:\n    steer_left()\nwhile not docked():\n    fly()\n";
  const alt =
    "ziel = station_lane()\nwhile not docked():\n    if lane() < ziel:\n        steer_right()\n    else:\n        if lane() > ziel:\n            steer_left()\n        else:\n            fly()\n";
  for (const code of [twoLoops, alt])
    for (let seed = 0; seed < 60; seed++) {
      const result = evaluateProgram(
        gradedRound(task, seed),
        fromCode(code, "python", task),
      );
      assert.equal(result.status, "success", `seed ${seed}: ${result.message}`);
    }
});
