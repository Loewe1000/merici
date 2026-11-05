import test from "node:test";
import assert from "node:assert/strict";
import { createState, runProgram, taskForCase } from "../../src/course/engine.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { tasks } from "../../src/course/tasks.ts";
import { showsOutput } from "../../src/ui/course/IoPanel.tsx";

/**
 * Schüler bekommen die Aufgabe ohne Musterlösung (`solution: []`, siehe server/app.ts). Der Ausgabe-Kasten muss
 * trotzdem erscheinen, sobald die Musterlösung etwas ausgibt oder das Ziel Ausgaben verlangt.
 */
test("Ausgabe-Kasten: jede Aufgabe, deren Musterlösung etwas ausgibt, zeigt ihn (auch ohne Musterlösung beim Schüler)", () => {
  const missing: string[] = [];
  let checked = 0;
  for (const task of tasks) {
    for (const seed of [0, 1, 2]) {
      let round;
      try {
        round = instantiateWorld(task, seed);
      } catch {
        continue;
      }
      let output = 0;
      try {
        output = runProgram(round, round.solution).output.length;
      } catch {
        continue;
      }
      if (output === 0) continue;
      checked++;
      const student = { ...round, solution: [] };
      const course = { ...task, solution: [] };
      if (!showsOutput(taskForCase(student, 0), createState(taskForCase(student, 0)), course))
        missing.push(`${task.id}#${seed}`);
    }
  }
  assert.ok(checked > 20, `nur ${checked} Fälle mit Ausgabe geprüft`);
  assert.deepEqual([...new Set(missing.map((id) => id.split("#")[0]))], []);
});
