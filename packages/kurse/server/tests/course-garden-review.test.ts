import test from "node:test";
import assert from "node:assert/strict";
import { tasks, getTask, legacyTasks } from "../../src/course/tasks.ts";
import { chapters, chapterTasks } from "../../src/course/course.ts";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { kursLevel } from "../../src/course/gardenNutria/index.ts";

const garden = tasks.filter((t) => /^kapitel-\d+$/.test(t.chapterId ?? ""));
const labels = (t: Task) => t.check!.options.map((o) => o.label);

test("the garden holds every level of the current two-part entry: required, transfer and Knobel per chapter", () => {
  assert.equal(garden.length, kursLevel.length);
  for (const chapter of chapters.filter((c) => !c.universe && !c.thema)) {
    const entries = chapterTasks(chapter.id);
    const planned = kursLevel.filter((entry) => entry.kapitel === chapter.number);
    assert.equal(entries.length, planned.length, chapter.id);
    assert.deepEqual([...entries.map((entry) => entry.id)].sort(), [...planned.map((entry) => entry.doc.id)].sort(), chapter.id);
    assert.equal(entries.filter((t) => t.role === "core").length, planned.filter((entry) => !entry.doc.rolle || entry.doc.rolle === "kern").length, chapter.id);
    assert.equal(entries.filter((t) => t.role === "transfer").length, planned.filter((entry) => entry.doc.rolle === "transfer").length, chapter.id);
    assert.equal(entries.filter((t) => t.knobel).length, planned.filter((entry) => entry.knobel).length, chapter.id);
  }
});

test("every task has one unique question, three distinct tips and a complete misconception check", () => {
  const prompts = new Map<string, string>();
  for (const t of garden) {
    assert.equal(t.tips?.length, 3, t.id);
    assert.equal(new Set(t.tips).size, 3, t.id);
    assert.ok(t.check?.prompt && t.check.explanation && t.check.misconception, t.id);
    assert.equal(t.check!.options.length, 3, t.id);
    assert.equal(new Set(labels(t)).size, 3, t.id);
    assert.ok(t.check!.options.some((option) => option.id === t.check!.correct), t.id);
    assert.equal(prompts.get(t.check!.prompt), undefined, `${t.id} und ${prompts.get(t.check!.prompt)} stellen dieselbe Frage`);
    prompts.set(t.check!.prompt, t.id);
  }
});

test("answer options are similar in length and distractors avoid absolute wording", () => {
  const positions = new Map<string, Set<number>>();
  for (const t of garden) {
    const options = labels(t);
    const lengths = options.map((label) => label.length);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    if (Math.max(...lengths) > 18)
      for (const length of lengths)
        assert.ok(Math.abs(length - mean) <= 1.2 * mean, `${t.id}: option lengths ${lengths.join("/")}`);
    const correct = t.check!.options.findIndex((option) => option.id === t.check!.correct);
    positions.set(t.chapterId!, new Set([...(positions.get(t.chapterId!) ?? []), correct]));
    for (const [i, label] of options.entries())
      if (i !== correct)
        assert.doesNotMatch(label, /\b(immer|nie|niemals|grundsätzlich|ausschließlich|stets|unweigerlich)\b/i, `${t.id}: absolute word in a distractor`);
  }
  for (const [chapter, used] of positions) assert.ok(used.size >= 2, `${chapter}: nur eine Antwortposition`);
});

test("texts name blocks instead of code and carry no solution source", () => {
  const code = /[A-Za-z_]+\([^)]*\)|==|!=|<=|>=|\s%\s|\b(read|collected|textPart|text_part|water_ahead|station_ahead|append|setItem|while|for|if|move|build|interact|collect)\b|Weltbefehl/;
  for (const t of garden)
    for (const text of [t.title, t.description, ...t.tips!, t.check!.prompt, ...labels(t), t.check!.explanation])
      assert.doesNotMatch(text, code, `${t.id}: ${text}`);
  for (const t of garden) {
    if (!legacyTasks.some((old) => old.id === t.id)) assert.equal(t.hint, "", t.id);
    else assert.ok(!t.tips!.includes(t.hint), `${t.id}: hint copies a tip`);
  }
});

test("difficulty follows the level design and the extras rise within each chapter", () => {
  for (const { doc } of kursLevel) assert.equal(getTask(doc.id)!.difficulty, doc.difficulty, doc.id);
  for (const chapter of chapters.filter((c) => !c.universe && !c.thema)) {
    const extras = chapterTasks(chapter.id).filter((t) => t.role !== "core");
    for (let i = 1; i < extras.length; i++)
      assert.ok(extras[i].difficulty >= extras[i - 1].difficulty, `${chapter.id}: ${extras[i].id}`);
  }
});

test("the required path matches the level design, Transfer follows, Knobel closes the chapter", () => {
  for (const chapter of chapters.filter((c) => !c.universe && !c.thema)) {
    const entries = chapterTasks(chapter.id);
    const planned = kursLevel.filter((entry) => entry.kapitel === chapter.number);
    const firstExtra = entries.findIndex((entry) => entry.role !== "core");
    assert.ok(firstExtra > 0, chapter.id);
    assert.ok(entries.slice(0, firstExtra).every((entry) => entry.role === "core"), chapter.id);
    assert.ok(entries.slice(firstExtra).every((entry) => entry.role !== "core"), chapter.id);
    assert.equal(entries.at(-1)!.knobel, true, chapter.id);
    assert.equal(planned.filter((entry) => entry.knobel).length, entries.filter((entry) => entry.knobel).length, chapter.id);
  }
});

test("every task rejects doing nothing and its reference program is accepted", () => {
  for (const t of garden) {
    assert.equal(evaluateProgram(t, []).status, "error", t.id);
    assert.equal(evaluateProgram(t, t.solution).status, "success", t.id);
  }
});
