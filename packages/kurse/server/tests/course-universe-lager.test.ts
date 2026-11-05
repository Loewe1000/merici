import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { isTaskUnlocked } from "../../src/course/access.ts";
import { tasks } from "../../src/course/tasks.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";

/** Das Grundkapitel; die Kapitel mit den Lager-Bausteinen prüft universe-lager-bausteine.test.ts. */
const basis = lagerTasks.filter(
  (item) => item.chapterId === "welt-lager" && item.role === "core",
);
const task = (id: string) => lagerTasks.find((item) => item.id === id)!;
const python = (t: Task, source: string) =>
  evaluateProgram(t, fromCode(source, "python", t));

test("lager: eleven core tasks, references solve every case in all representations", () => {
  assert.equal(basis.length, 11);
  for (const t of basis) {
    // Reihenfolge-Level: Jede Welt bringt ihre eigene Musterlösung mit.
    if (t.cases!.some((item) => item.solution)) {
      for (const item of t.cases!) {
        const own = { ...t, cases: [item], solution: item.solution! };
        const result = evaluateProgram(own, own.solution);
        assert.equal(result.status, "success", `${t.id}: ${result.message}`);
      }
      continue;
    }
    const programs = [
      t.solution,
      fromCode(toCode(t.solution, "python"), "python", t),
      fromCode(toCode(t.solution, "javascript"), "javascript", t),
      programFromWorkspace(
        JSON.parse(JSON.stringify(workspaceForProgram(t.solution))),
      ),
    ];
    for (const program of programs) {
      const result = evaluateProgram(t, program);
      assert.equal(result.status, "success", `${t.id}: ${result.message}`);
      assert.equal(result.passed, t.cases!.length, t.id);
    }
  }
});

test("lager: references solve 40 random rounds", () => {
  for (const t of basis)
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      const result = evaluateProgram(round, round.solution);
      assert.equal(
        result.status,
        "success",
        `${t.id}#${seed}: ${result.message}`,
      );
    }
});

test("lager: mechanics reject impossible handling with concrete messages", () => {
  const first = task("lager-erste-umlagerung");
  assert.match(
    runProgram(first, fromCode("drop()", "python", first)).message,
    /Greifer ist leer/,
  );
  assert.match(
    runProgram(first, fromCode("grab()\ngrab()", "python", first)).message,
    /hält schon eine Kiste/,
  );
  assert.match(
    runProgram(first, fromCode("arm_left()", "python", first)).message,
    /linken Ende/,
  );
  const swapTask = task("lager-dreieckstausch");
  assert.match(
    runProgram(
      swapTask,
      fromCode("grab()\narm_right()\ndrop()", "python", swapTask),
    ).message,
    /belegt/,
  );
});

test("lager: typical wrong programs fail with goal feedback", () => {
  assert.match(
    python(
      task("lager-erste-umlagerung"),
      "grab()\narm_right()\narm_right()\ndrop()",
    ).message,
    /noch nicht wie verlangt/,
  );
  const max = task("lager-schwerste-kiste");
  assert.equal(python(max, "write(crate_value())").status, "error");
  assert.equal(
    python(
      max,
      "groesste = 100\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() > groesste:\n        groesste = crate_value()\nwrite(groesste)",
    ).status,
    "error",
  );
  const pass = task("lager-groesste-nach-hinten");
  const sort = task("lager-sortieren");
  // One bubble pass is not a full sort.
  const onePass = toCode(pass.solution, "python");
  assert.equal(python(sort, onePass).status, "error");
});

test("lager: world names cannot be redefined and are unknown in the garden", () => {
  const first = task("lager-erste-umlagerung");
  assert.throws(
    () =>
      fromCode("grab = 3", "python", {
        ...first,
        available: [...first.available, "set"],
      }),
    /schon ein Befehl dieser Welt/,
  );
  const garden = tasks.find(
    (item) => !item.universe && item.available.includes("call"),
  )!;
  assert.throws(
    () => fromCode("grab()", "python", garden),
    /„grab“ kenne ich nicht/,
  );
});

test("lager: the world has its own required sequence, independent of the garden", () => {
  const ids = basis.map((t) => t.id);
  assert.ok(isTaskUnlocked(ids[0], [], [], {}, tasks));
  assert.ok(!isTaskUnlocked(ids[1], [], [], {}, tasks));
  assert.ok(
    isTaskUnlocked(
      ids[1],
      [{ taskId: ids[0], completed: true, version: basis[0].version }],
      [],
      {},
      tasks,
    ),
  );
});
