import test from "node:test";
import assert from "node:assert/strict";
import { analyzeVorrat } from "../content-audit/contentAudit.ts";
import { tasks } from "../../src/course/tasks.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

// K3 per world: a world that brings its own reference solution shows the blocks
// of exactly that solution (plus declared distractors), not those of the template.
test("every world's toolbox offers the blocks of its own reference solution and nothing undeclared", () => {
  const problems: string[] = [];
  for (const task of tasks)
    for (let seed = 1; seed <= 20; seed++) {
      const world = instantiateWorld(task, seed);
      const vorrat = analyzeVorrat(world);
      if (vorrat.applicable && vorrat.problems.length)
        problems.push(`${task.id}@${seed}: ${vorrat.problems.join("; ")}`);
    }
  assert.deepEqual(problems.slice(0, 20), []);
});
