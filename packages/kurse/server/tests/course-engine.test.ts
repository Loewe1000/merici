import test from "node:test";
import assert from "node:assert/strict";
import {
  countBlocks,
  createExecution,
  evaluateProgram,
  PROGRAM_DEPTH_LIMIT,
  runProgram,
  validateProgram,
  type Program,
  type Task,
} from "../../src/course/engine.ts";
import { legacyTasks as tasks } from "../../src/course/tasks.ts";
import { cardParts } from "../../src/ui/course/FeedbackCard.tsx";

function unrestricted(task: Task): Task {
  return {
    ...task,
    maxBlocks: undefined,
    available: ["move", "left", "right", "collect", "repeat", "if", "while", "senseHere"],
  };
}

test("all six reference solutions reach their goals and collect every carrot", () => {
  assert.equal(tasks.length, 6);
  for (const task of tasks) {
    const state = runProgram(task, task.solution);
    assert.equal(state.status, "success", `${task.id}: ${state.message}`);
    assert.equal(state.x, task.goal.x);
    assert.equal(state.z, task.goal.z);
    assert.equal(state.collected.length, task.carrots.length);
    assert.equal(state.steps, task.optimalSteps);
  }
});

test("moving into water, a wall or outside the grid leaves Nutrotto in place", () => {
  const task = unrestricted(tasks[0]);
  for (const [world, expected] of [
    [[".#"], /Fels/],
    [[".~"], /Wasser/],
    [["."], /endet die Welt/],
  ] as const) {
    const fixture = {
      ...task,
      world: [...world],
      start: { x: 0, z: 0, direction: 1 as const },
    };
    const state = runProgram(fixture, [{ type: "move", id: "collision" }]);
    assert.equal(state.status, "error");
    assert.equal(state.x, 0);
    assert.equal(state.z, 0);
    assert.equal(state.activeId, "collision");
    assert.match(state.message, expected);
  }
});

test("empty or already collected squares fail without inventing carrots", () => {
  const base = unrestricted(tasks[2]);
  const carrot = { x: base.start.x + 2, z: base.start.z };
  const task = { ...base, carrots: [carrot] };
  const empty = runProgram(task, [{ type: "collect" }]);
  assert.equal(empty.status, "error");
  assert.equal(empty.collected.length, 0);
  assert.match(empty.message, /Vor Nutrotto liegt keine Karotte/);
  const twice = runProgram(task, [
    { type: "move" },
    { type: "collect" },
    { type: "move" },
    { type: "collect" },
  ]);
  assert.equal(twice.status, "error");
  assert.deepEqual(twice.collected, [`${carrot.x},${carrot.z}`]);
  assert.match(twice.message, /keine Karotte \(mehr\)/);
});

test("goal position alone is insufficient when carrots are missing; walking over a carrot crushes it", () => {
  const task = unrestricted(tasks[2]);
  const state = runProgram(task, [
    { type: "repeat", count: 4, body: [{ type: "move" }] },
  ]);
  assert.equal(state.x, task.goal.x);
  assert.equal(state.status, "error");
  assert.equal(state.error?.code, "carrot_crushed");
  assert.equal(state.crushed?.length, 2, "beide Karotten wurden plattgetreten");
  assert.match(state.message, /plattgetreten/);
  const untouched = runProgram(
    { ...task, start: { ...task.start, x: task.goal.x, z: task.goal.z } },
    [],
  );
  assert.equal(untouched.status, "error");
  assert.deepEqual(untouched.crushed ?? [], []);
  assert.match(untouched.message, /2 Karotten/);
});

test("reaching the goal does not stop subsequent program instructions", () => {
  const task = unrestricted(tasks[0]);
  const state = runProgram(task, [
    { type: "move" },
    { type: "move" },
    { type: "move" },
  ]);
  assert.equal(state.x, task.start.x + 3);
  assert.equal(state.status, "error");
  assert.match(state.message, /ein Feld von der Fahne entfernt/);
});

test("a while loop with an empty body still has a strict execution budget", () => {
  const state = runProgram(unrestricted(tasks[0]), [
    { type: "while", condition: "path", body: [] },
  ]);
  assert.equal(state.status, "error");
  assert.equal(state.steps, 0);
  assert.match(state.message, /1000 Programmschritten/);
});

test("invalid nodes, unknown fields and excessive nesting are rejected", () => {
  assert.throws(() => validateProgram([{ type: "eval" }]), /unbekannten/);
  assert.throws(
    () => validateProgram([{ type: "move", arbitrary: true }]),
    /nicht unterstützte/,
  );
  assert.throws(
    () => validateProgram([{ type: "repeat", count: Infinity, body: [] }]),
    /ganze Zahl/,
  );
  let nested: Program = [{ type: "move" }];
  for (let index = 0; index < PROGRAM_DEPTH_LIMIT; index++)
    nested = [{ type: "repeat", count: 1, body: nested }];
  assert.throws(() => validateProgram(nested), /verschachtelt/);
  assert.throws(
    () =>
      validateProgram(Array.from({ length: 513 }, () => ({ type: "move" }))),
    /zu groß/,
  );
});

test("conditions are evaluated against the latest position and carrot state", () => {
  const task = unrestricted(tasks[2]);
  const ahead: Program[number] = {
    type: "if",
    condition: "carrot",
    then: [{ type: "collect" }],
    otherwise: [],
  };
  const program: Program = [
    ahead,
    { type: "move" },
    { type: "move" },
    ahead,
    { type: "move" },
    { type: "move" },
  ];
  const state = runProgram(task, program);
  assert.equal(state.status, "success");
  assert.equal(state.steps, 6);
});

test("collection reaches only the square in front, in every facing direction", () => {
  const vectors = [
    { x: 0, z: -1 },
    { x: 1, z: 0 },
    { x: 0, z: 1 },
    { x: -1, z: 0 },
  ];
  for (const [direction, vector] of vectors.entries()) {
    const task: Task = {
      ...unrestricted(tasks[2]),
      world: ["...", "...", "..."],
      start: { x: 1, z: 1, direction: direction as 0 | 1 | 2 | 3 },
      goal: { x: 1, z: 1 },
      carrots: [{ x: 1 + vector.x, z: 1 + vector.z }],
    };
    const state = runProgram(task, [{ type: "collect" }]);
    assert.equal(state.status, "success");
    assert.equal(state.x, 1);
    assert.equal(state.z, 1);
    assert.deepEqual(state.collected, [`${1 + vector.x},${1 + vector.z}`]);
    const missedCarrots = [
      { x: 1, z: 1 },
      ...vectors.filter((_, index) => index !== direction).map((v) => ({ x: 1 + v.x, z: 1 + v.z })),
    ];
    for (const carrot of missedCarrots) {
      const missed = runProgram({ ...task, carrots: [carrot] }, [
        { type: "collect" },
      ]);
      assert.equal(missed.status, "error");
      assert.equal(missed.collected.length, 0);
    }
  }
});

test("the carrot sensors follow position and turns; the sensor ahead cannot see through a rock", () => {
  const task: Task = {
    ...unrestricted(tasks[2]),
    world: ["...", "...", "..."],
    start: { x: 0, z: 1, direction: 1 },
    goal: { x: 1, z: 1 },
    carrots: [{ x: 1, z: 1 }],
  };
  const ahead: Program[number] = {
    type: "if",
    condition: "carrot",
    then: [{ type: "collect" }],
    otherwise: [],
  };
  const state = runProgram(task, [ahead, { type: "move" }]);
  assert.equal(state.status, "success");
  assert.equal(state.steps, 2);
  assert.deepEqual(state.collected, ["1,1"]);
  const turned = runProgram(
    { ...task, start: { x: 1, z: 0, direction: 0 } },
    [ahead, { type: "right" }, { type: "right" }, ahead, { type: "move" }],
  );
  assert.equal(turned.status, "success");
  assert.deepEqual(turned.collected, ["1,1"]);
  const blocked = {
    ...task,
    world: ["...", ".#.", "..."],
    start: { x: 1, z: 0, direction: 2 as const },
    goal: { x: 1, z: 2 },
    carrots: [{ x: 1, z: 2 }],
  };
  assert.equal(runProgram(blocked, [ahead]).collected.length, 0);
});

test("block limits count nested source blocks, not expanded runtime iterations", () => {
  const task = tasks[3];
  assert.equal(countBlocks(task.solution), 3);
  validateProgram(task.solution, task);
  const flat: Program = Array.from(
    { length: 4 },
    () => [{ type: "move" }, { type: "collect" }] as Program,
  ).flat();
  assert.throws(() => validateProgram(flat, task), /höchstens 4/);
  assert.equal(runProgram(task, flat).status, "error");
  assert.throws(
    () =>
      validateProgram(
        [{ type: "while", condition: "goal", negate: true, body: [] }],
        tasks[0],
      ),
    /gibt es in dieser Aufgabe noch nicht/,
  );
});

test("stepping yields control nodes and independent immutable snapshots", () => {
  const task = unrestricted(tasks[0]);
  const execution = createExecution(task, [
    {
      type: "repeat",
      id: "loop",
      count: 2,
      body: [{ type: "move", id: "walk" }],
    },
  ]);
  const states = [...execution];
  assert.deepEqual(
    states.map((state) => state.activeId),
    ["loop", "walk", "loop", "walk", undefined],
  );
  assert.equal(states[0].x, task.start.x);
  assert.equal(states[1].x, task.start.x + 1);
  assert.equal(states.at(-1)?.status, "success");
  states[0].collected.push("fake");
  assert.equal(states[1].collected.length, 0);
});

test("ein leeres Programm meldet \"noch leer\", nicht eine fehlende Solange-Schleife", () => {
  const base = unrestricted(tasks[0]);
  // Ziel schon erreicht, aber die Aufgabe verlangt eine Solange-Schleife.
  const task: Task = {
    ...base,
    start: { x: base.goal.x, z: base.goal.z, direction: base.start.direction },
    carrots: [],
    requirements: { types: ["while"] },
  } as Task;
  const leer = evaluateProgram(task, []);
  assert.notEqual(leer.status, "success");
  assert.match(leer.message, /noch leer/);
  assert.doesNotMatch(leer.message, /Solange/);
});

test("an uncalled function leads the message only when the run ended without an error", () => {
  const base = unrestricted(tasks[0]);
  const task: Task = {
    ...base,
    available: [...base.available, "define", "call"],
    world: [".~"],
    start: { x: 0, z: 0, direction: 1 as const },
  };
  const helper: Program[number] = { type: "define", name: "hilfe", params: [], body: [{ type: "left" }] };
  const crashed = evaluateProgram(task, [helper, { type: "move" }]).message;
  assert.match(crashed, /^(?!Du hast eine Funktion).*Wasser.*Außerdem: Du hast eine Funktion definiert, aber nie aufgerufen\./s);
  const missed = evaluateProgram(task, [helper, { type: "left" }]).message;
  assert.match(missed, /^Du hast eine Funktion definiert, aber nie aufgerufen\./);
});

test("the feedback card keeps the cause in the main sentence", () => {
  assert.equal(
    cardParts("1 von 4 Linien stimmen. 3 Linien fehlen noch oder liegen woanders.").main,
    "1 von 4 Linien stimmen. 3 Linien fehlen noch oder liegen woanders.",
  );
  assert.equal(
    cardParts("20 von 20 Linien stimmen. Eine Linie ist zu viel.").main,
    "20 von 20 Linien stimmen. Eine Linie ist zu viel.",
  );
  const uncalled = cardParts(
    "Du hast eine Funktion definiert, aber nie aufgerufen. Rufe sie auf, erst dann läuft sie. 15 Felder stimmen noch nicht.",
  );
  assert.equal(uncalled.main, "Du hast eine Funktion definiert, aber nie aufgerufen.");
  assert.equal(uncalled.why, "15 Felder stimmen noch nicht.");
  assert.equal(
    cardParts("Hinter FROM (bzw. JOIN) fehlt der Name einer Tabelle.").main,
    "Hinter FROM (bzw. JOIN) fehlt der Name einer Tabelle.",
  );
});
