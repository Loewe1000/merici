import test from "node:test";
import assert from "node:assert/strict";
import { nextCoreTask } from "../../src/course/access.ts";
import { tasks } from "../../src/course/tasks.ts";

test("„Weiter“ stays in the world of the solved task", () => {
  const all = new Set(tasks.map((item) => item.id));
  for (const world of new Set(tasks.map((item) => item.universe ?? "garten"))) {
    const own = tasks.filter((item) => (item.universe ?? "garten") === world);
    // Anwenden-Welten: „Weiter“ bleibt im selben Gartenkapitel (anwendenNach).
    const first = own.find((item) => item.role === "core")!;
    const cores = own.filter(
      (item) => item.role === "core" && item.anwendenNach === first.anwendenNach,
    );
    if (cores.length < 2) continue;
    const next = nextCoreTask(tasks, cores[0], new Set([cores[0].id]), all);
    assert.ok(next, world);
    assert.equal(next.universe ?? "garten", world, world);
    assert.equal(next.id, cores[1].id, world);
  }
});

test("„Weiter“ fills earlier gaps in the same world and never leaves it", () => {
  const turtle = tasks.filter((item) => item.universe === "turtle");
  const cores = turtle.filter(
    (item) => item.role === "core" && item.chapterId === "welt-turtle-fraktale",
  );
  const last = cores[cores.length - 1];
  const all = new Set(tasks.map((item) => item.id));
  assert.equal(
    nextCoreTask(tasks, last, new Set(cores.slice(1).map((t) => t.id)), all)
      ?.id,
    cores[0].id,
  );
  assert.equal(
    nextCoreTask(tasks, last, new Set(cores.map((t) => t.id)), all),
    undefined,
  );
});
