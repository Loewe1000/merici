// Tests: „So geht’s“ – ein Beispiel (ähnliche Aufgabe vor dem Lösen) – npx tsx --test server/tests/example.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { exampleAvailable, getBlockDef, generateTask, createRng, makeExample } from "@app/src/content/index.ts";
import type { Level, Task } from "@app/src/content/types.ts";
import type { Assignment, TaskLog } from "@app/src/shared/api-types.ts";
import { entryRules } from "@app/src/shared/api-types.ts";
import { buildCatalog, validateLog } from "@app/server/blocks.ts";
import { optionsJson, parseOptions, toAssignment } from "@schule/kern/server/domain.ts";
import { validateSheet } from "@schule/kern/server/sheets.ts";
import type { AssignmentRow } from "@app/server/db.ts";

const BLOCKS = ["zahl-stellenwerttafel-eintragen", "daten-urliste-strichliste", "runden-stelle"];

test("Beispiel: andere Aufgabe als die eigene und als die der Runde", () => {
  for (const id of BLOCKS) {
    const block = getBlockDef(id);
    if (!block) continue;
    for (const level of block.levels) {
      const own = generateTask(block, level as Level, createRng(7));
      const asked: string[] = [own.key];
      for (let i = 0; i < 4; i++) asked.push(generateTask(block, level as Level, createRng(100 + i)).key);
      const example = makeExample(block, own, asked, createRng(99));
      if (!example) continue;
      assert.notEqual(example.key, own.key, `${id} ${level}`);
      assert.ok(!asked.includes(example.key), `${id} ${level}: Beispiel aus der Runde`);
      assert.equal(example.level, own.level);
      assert.ok(exampleAvailable(example));
    }
  }
});

test("Knopf-Bedingung: Musterlösung in allen Schritten", () => {
  const long = "Erst die Einer, dann die Zehner und zuletzt die Hunderter addieren.";
  const step = (extra: object) => ({ instruction: "x", content: [], ...extra });
  assert.equal(exampleAvailable({ steps: [step({ worked: [{ text: "a" }] })] } as unknown as Task), true);
  assert.equal(exampleAvailable({ steps: [step({ explanation: long })] } as unknown as Task), true);
  assert.equal(exampleAvailable({ steps: [step({ explanation: "kurz" })] } as unknown as Task), false);
  assert.equal(exampleAvailable({ steps: [step({ worked: [{ text: "a" }] }), step({})] } as unknown as Task), false);
  assert.equal(exampleAvailable({ steps: [] } as unknown as Task), false);
});

const log = (example?: unknown): TaskLog[] => [{
  task: { blockId: "b", level: 1, key: "k", steps: [{ instruction: "x", content: [] }] } as unknown as Task,
  outcome: "first",
  steps: [{ checks: [], hintOpened: false, solutionShown: false }],
  ...(example !== undefined ? { example } : {}),
} as TaskLog];

test("Protokoll: Marke „Beispiel angesehen“ wird gespeichert, Ungültiges verworfen", () => {
  const good = { at: "2026-10-21T10:00:00.000Z", steps: 3, total: 4, all: true, again: true, extra: "weg" };
  const kept = validateLog(log(good), 1).log;
  assert.ok(kept);
  assert.deepEqual(kept![0].example, { at: good.at, steps: 3, total: 4, all: true, again: true });
  for (const bad of ["x", { at: "kein Datum", steps: 1, total: 2 }, { at: good.at, steps: -1, total: 2 }, { at: good.at, steps: 1 }]) {
    const result = validateLog(log(bad), 1).log;
    assert.ok(result, "Protokoll bleibt");
    assert.equal(result![0].example, undefined);
  }
  assert.equal(validateLog(log(), 1).log![0].example, undefined);
});

test("Option „Beispiele erlauben“: Standard an, aus wird gespeichert und geliefert", () => {
  assert.equal(optionsJson({}), null);
  assert.equal(optionsJson({ examples: false }), JSON.stringify({ examples: false }));
  assert.deepEqual(parseOptions(JSON.stringify({ examples: true })), {});
  assert.deepEqual(parseOptions(JSON.stringify({ examples: false })), { examples: false });
  const row = (options: string | null) => ({ id: "a", class_id: "c", kind: "block", block_id: "b", worksheet_id: null, level: 1, count: 6, due_date: null, created_at: "2026-10-21", note: null, group_id: null, options_json: options }) as unknown as AssignmentRow;
  const on: Assignment = toAssignment(row(null), () => "T");
  const off: Assignment = toAssignment(row(optionsJson({ examples: false })), () => "T");
  assert.equal(on.examples, undefined);
  assert.equal(off.examples, false);
});

test("Plan: Vorgabe „Beispiele aus“ wird geprüft, gespeichert und an die Zeilen gereicht", () => {
  const catalog = buildCatalog(
    { grade: 5, chapters: [{ number: "1", title: "K", sections: [{ number: "1.1", title: "A", blocks: [{ id: "a", title: "A", levels: { 1: "x" } }] }] }] },
    () => ({ levels: [1] as Level[] }),
  );
  const sheet = (rules: unknown) => ({ slug: "plan-test", title: "Plan", published: true, rules, sections: [{ title: "S", items: [{ text: "a", blockIds: ["a"] }] }] });
  const base = { countBy: "child", count: 6, levelBy: "child", startLevel: 2 };
  const off = validateSheet(sheet({ ...base, examples: false }), catalog);
  assert.equal(off.rules?.examples, false);
  assert.equal(entryRules({ rules: off.rules }, {}).examples, false);
  const on = validateSheet(sheet({ ...base, examples: true }), catalog);
  assert.equal(on.rules?.examples, undefined);
  assert.equal(entryRules({ rules: on.rules }, {}).examples, undefined);
  assert.throws(() => validateSheet(sheet({ ...base, examples: "nein" }), catalog), /examples/);
});
