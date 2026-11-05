import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram } from "../../src/course/engine.ts";
import { gardenGenerators } from "../../src/course/gardenGenerators.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import { variableGardenLevels } from "../../src/course/gardenGenerators.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

const ids = Object.keys(gardenGenerators);

test("every garden generator belongs to a garden level", () => {
  for (const id of ids) {
    const task = getTask(id);
    assert.ok(task, `${id}: unknown level`);
    assert.ok(!task!.universe, `${id}: not a garden level`);
  }
});

test("a generated round brings its own reference solution, solved in the played world", () => {
  for (const id of ids) {
    const task = getTask(id)!;
    for (let seed = 1; seed <= 25; seed++) {
      const round = gradedRound(task, seed * 104729);
      const result = evaluateProgram(round, round.solution);
      assert.equal(
        result.status,
        "success",
        `${id} / ${seed}: ${result.message} ${result.requirements.join("; ")}`,
      );
    }
  }
});

test("the same seed always yields the same world, and seed 0 stays the authored template", () => {
  for (const id of ids) {
    const task = getTask(id)!;
    for (const seed of [1, 7, 4242, 0xffffffff]) {
      assert.deepEqual(
        instantiateWorld(task, seed),
        instantiateWorld(task, seed),
        `${id} / ${seed}`,
      );
    }
    const template = instantiateWorld(task, 0);
    assert.equal(
      evaluateProgram(template, task.solution).status,
      "success",
      `${id}: template world`,
    );
  }
});

test("rounds differ in what the reference solution does, not only in layout", () => {
  for (const id of ids) {
    const task = getTask(id)!;
    const traces = new Set(
      Array.from({ length: 50 }, (_, i) => {
        const world = instantiateWorld(task, i + 1);
        return JSON.stringify([
          world.solution,
          world.optimalSteps,
          world.initialVariables,
          world.inputs,
          world.expected?.output,
        ], (key, value) => (key === "id" ? undefined : value));
      }),
    );
    // Auf den Rücken passen höchstens drei Jungtiere: „jungtiere-mit-nummern“ hat von Natur aus nur drei Welten.
    const minimum = id === "jungtiere-mit-nummern" ? 3 : 10;
    assert.ok(traces.size >= minimum, `${id}: only ${traces.size} different rounds`);
  }
});

test("only levels with a variable world have generators; all other garden levels are fixed", () => {
  for (const id of ids)
    assert.ok(variableGardenLevels.has(id), `${id}: generator for a fixed level`);
  for (const task of tasks.filter((task) => !task.universe)) {
    assert.equal(
      !!task.variableWorld,
      variableGardenLevels.has(task.id),
      `${task.id}: variableWorld flag`,
    );
    if (!task.variableWorld) {
      const [a, b] = [0, 5].map((seed) => JSON.stringify(instantiateWorld(task, seed).world));
      assert.equal(a, b, `${task.id}: fixed level changes its world`);
      assert.deepEqual(instantiateWorld(task, 0).world, task.world, `${task.id}: seed 0 is the unrotated template`);
    }
  }
});
