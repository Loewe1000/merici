import test from "node:test";
import assert from "node:assert/strict";
import { tasks } from "../../src/course/tasks.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";

/**
 * Ob ein Merkmal die Arbeit trägt oder eine Schachtelung mehrmals läuft, entscheidet die Bewertung über alle Runden
 * (gradedRound, geprüft im Inhalts-Audit K1). In einer einzelnen Welt kann beides untätig sein, etwa ohne Karotte.
 */
const einzelneWelt = (task: Task): Task => ({ ...task, requirements: { ...task.requirements, tragend: undefined, nested: undefined, recursive: undefined } });

test("a world seed reproduces one independent play world without mutating the course", () => {
  for (const source of tasks) {
    const before = JSON.stringify(source);
    const first = instantiateWorld(source, 315929);
    assert.deepEqual(first, instantiateWorld(source, 315929));
    assert.equal(first.cases, undefined);
    assert.equal(first.id, source.id);
    assert.equal(first.version, source.version);
    assert.equal(JSON.stringify(source), before);
    first.carrots.push({ x: 0, z: 0 });
    assert.equal(JSON.stringify(source), before);
  }
});

test("every course and expedition reference solves varied generated worlds, with exactly one result", () => {
  const seeds = [
    0, 1, 2, 3, 77, 414, 902, 11052, 183928, 772991, 0x80000000, 0xffffffff,
  ];
  for (const task of tasks) {
    for (const seed of seeds) {
      const assigned = instantiateWorld(task, seed);
      const result = evaluateProgram(einzelneWelt(assigned), assigned.solution);
      assert.equal(result.total, 1, `${task.id}: no hidden world checks`);
      assert.equal(
        result.status,
        "success",
        `${task.id} / ${seed}: ${result.message}`,
      );
    }
  }
});

test("generation changes geometry and data while preserving absolute-direction questions", () => {
  const task = tasks.find((task) => task.id === "bis-zum-ufer")!;
  const worlds = Array.from({ length: 40 }, (_, seed) =>
    instantiateWorld(task, seed),
  );
  assert.ok(
    new Set(worlds.map((world) => JSON.stringify([world.world, world.start])))
      .size >= 3,
  );
  const absolute = tasks.find((task) => task.id === "bis-zum-ufer")!;
  assert.ok(absolute);
  for (let seed = 0; seed < 16; seed++)
    assert.equal(
      instantiateWorld(absolute, seed).start.direction,
      absolute.start.direction,
    );
  const data = tasks.find((task) => task.id === "alle-werte")!;
  const variations = new Set(
    Array.from({ length: 40 }, (_, seed) =>
      JSON.stringify(instantiateWorld(data, seed).inputs),
    ),
  );
  assert.ok(
    variations.size > 1,
    "data tasks sample differing inputs, not merely decorative changes",
  );
});

test("invalid seeds cannot create an unrepeatable world", () => {
  for (const seed of [-1, 1.5, NaN, Infinity, 0x100000000])
    assert.throws(() => instantiateWorld(tasks[0], seed));
});

test("Level ohne variable Welt zeigen bei jedem Weltschlüssel genau eine Welt", () => {
  for (const task of tasks.filter((task) => !task.variableWorld)) {
    const shown = new Set(
      [0, 1, 7, 42, 999].map((seed) => {
        const world = instantiateWorld(task, seed);
        return JSON.stringify([
          world.world,
          world.start,
          world.universeSetup,
          world.inputs,
          world.solution,
        ]);
      }),
    );
    assert.equal(shown.size, 1, task.id);
  }
});
