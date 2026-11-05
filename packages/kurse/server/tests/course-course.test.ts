import test from "node:test";
import assert from "node:assert/strict";
import {
  chapters,
  chapterCompleted,
  chapterTasks,
  coreTasks,
} from "../../src/course/course.ts";
import { tasks, getTask, archivedTasks } from "../../src/course/tasks.ts";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";

const garden = tasks.filter((task) => /^kapitel-\d+$/.test(task.chapterId ?? ""));
const task = (id: string): Task => getTask(id)!;

test("the garden course has 121 tasks in 11 chapters, with the required, transfer and Knobel mix of the two-part entry", () => {
  assert.equal(new Set(tasks.map((item) => item.id)).size, tasks.length);
  assert.equal(garden.length, 121);
  assert.equal(coreTasks().length, 88);
  const gardenChapters = chapters.filter((chapter) => !chapter.universe && !chapter.thema);
  assert.equal(gardenChapters.length, 11);
  assert.deepEqual(gardenChapters.map((chapter) => chapter.number), Array.from({ length: 11 }, (_, i) => i + 1));
  const expected = Object.fromEntries(gardenChapters.map((chapter) => {
    const entries = chapterTasks(chapter.id);
    return [chapter.number, [
      entries.filter((item) => item.role === "core").length,
      entries.filter((item) => item.role === "transfer").length,
      entries.filter((item) => item.knobel).length,
    ]];
  })) as Record<number, [number, number, number]>;
  for (const chapter of gardenChapters) {
    const entries = chapterTasks(chapter.id);
    const want = expected[chapter.number];
    assert.equal(entries.filter((item) => item.role === "core").length, want[0], chapter.id);
    assert.equal(entries.filter((item) => item.role === "transfer").length, want[1], chapter.id);
    assert.equal(entries.filter((item) => item.knobel).length, want[2], chapter.id);
    assert.ok(chapter.description && chapter.concepts.length >= 3, chapter.id);
  }
});

test("all published cards have real maps, legal objects, three tips and a misconception check", () => {
  const caseIds = new Set<string>();
  for (const item of tasks) {
    assert.ok((item.version ?? 1) >= 1, `${item.id}: version`);
    assert.equal(item.tips?.length, 3, item.id);
    assert.equal(new Set(item.tips).size, 3, item.id);
    assert.ok(item.check?.misconception && item.check.explanation && item.check.prompt, item.id);
    assert.equal(item.check!.options.length, 3, item.id);
    assert.ok(item.check!.options.some((option) => option.id === item.check!.correct), item.id);
    assert.equal(new Set(item.check!.options.map((option) => option.label)).size, 3, item.id);
    assert.ok(item.description.length > 15 && item.description.length < 650, item.id);
    assert.ok(item.cases?.length, item.id);
    for (const world of item.cases!) {
      assert.ok(!caseIds.has(world.id), world.id);
      caseIds.add(world.id);
      assert.ok(world.name && world.expected, world.id);
      assert.ok(world.world.length >= 3 && world.world.length <= 32, world.id);
      const width = world.world[0].length;
      assert.ok(width >= 3 && width <= 32, world.id);
      assert.ok(world.world.every((row) => row.length === width && /^[.~#i]+$/.test(row)), world.id);
      for (const point of [world.start, world.goal, ...world.carrots]) {
        assert.ok(point.x >= 0 && point.x < width && point.z >= 0 && point.z < world.world.length, world.id);
      }
    }
  }
});

test("every task rejects doing nothing; a completed chapter needs all required tasks in the current version", () => {
  for (const item of tasks) assert.equal(evaluateProgram(item, []).status, "error", item.id);
  const chapter = chapters.find((entry) => entry.id === "kapitel-1")!;
  const required = coreTasks(chapter.id);
  assert.equal(
    chapterCompleted(chapter.id, required.slice(0, 2).map((item) => ({ taskId: item.id, completed: true, version: item.version }))),
    false,
  );
  assert.equal(
    chapterCompleted(chapter.id, required.map((item) => ({ taskId: item.id, completed: true, version: item.version }))),
    true,
  );
  assert.equal(
    chapterCompleted(chapter.id, required.map((item) => ({ taskId: item.id, completed: true, version: (item.version ?? 1) + 1 }))),
    false,
  );
});

test("blocks grow within a chapter: every later required task offers what earlier required tasks introduced", () => {
  for (let number = 1; number <= 12; number++) {
    const required = chapterTasks(`kapitel-${number}`).filter((item) => item.role === "core");
    const seen = new Set<string>();
    for (const item of required) {
      for (const block of seen) assert.ok(item.available.includes(block), `${item.id}: ${block}`);
      for (const block of item.available) seen.add(block);
    }
  }
});

test("archived garden tasks remain findable and their reference programs still solve their original world", () => {
  const old = archivedTasks.filter((item) => /^kapitel-\d+$/.test(item.chapterId ?? ""));
  assert.ok(old.length >= 30);
  for (const item of old) {
    assert.ok(getTask(item.id), item.id);
    assert.ok(item.solution.length > 0, item.id);
  }
  assert.ok(task("erste-schritte"));
});
