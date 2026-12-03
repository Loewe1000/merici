import test from "node:test";
import assert from "node:assert/strict";
import { runProgram, walkable, createState, type Task } from "../../src/course/engine.ts";
import { getTask } from "../../src/course/tasks.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { interact, move } from "../../src/course/courseMaps.ts";

/** Eine Welt mit einer Laterne direkt vor dem Start (aus „Licht an!“). */
function world(block?: boolean): Task {
  const task = instantiateWorld(getTask("erste-laterne")!, 0);
  return { ...task, ...(block ? { objectsBlock: true } : {}) };
}

test("ohne objectsBlock bleiben Stationen und Schalter Wegfelder (alle bisherigen Level)", () => {
  const task = world();
  const result = runProgram(task, [interact(), move()]);
  assert.equal(result.status, "success");
  const front = task.stations![0].position;
  assert.equal(walkable(task, createState(task), front), true);
});

test("mit objectsBlock sperrt eine Station ihr Feld: nur benutzen, nicht betreten", () => {
  const task = world(true);
  const front = task.stations![0].position;
  assert.equal(walkable(task, createState(task), front), false, "„Weg vorne frei?“ meldet falsch");
  const result = runProgram(task, [move()]);
  assert.equal(result.status, "error");
  assert.equal(result.error?.code, "object_blocked");
  assert.match(result.message, /Laterne.*nicht darauf laufen.*Stell dich davor/);
  // Benutzen von davor geht weiterhin.
  const used = runProgram(task, [interact()]);
  assert.deepEqual(used.serviced, [task.stations![0].id]);
});

test("mit objectsBlock sperren auch Schalter, jede Stationsart hat ihre Meldung", () => {
  const task = world(true);
  const kinds = ["beacon", "garden", "pickup", "delivery"] as const;
  const names = ["Laterne", "Blumenbeet", "Paketabholung", "Briefkasten"];
  kinds.forEach((kind, i) => {
    const copy: Task = { ...task, stations: [{ ...task.stations![0], kind }] };
    const result = runProgram(copy, [move()]);
    assert.match(result.message, new RegExp(names[i]));
  });
  const withSwitch: Task = {
    ...task,
    stations: [],
    switches: [{ id: "s", position: task.stations![0].position, gates: [] }],
  };
  const blocked = runProgram(withSwitch, [move()]);
  assert.equal(blocked.error?.code, "object_blocked");
  assert.match(blocked.message, /Schalter/);
});
