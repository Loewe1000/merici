import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import { tasks } from "../../src/course/tasks.ts";
import { evaluateProgram } from "../../src/course/engine.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
  type BlockWorkspace,
} from "../../src/course/blockProgram.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";
import { referenceUnits } from "./course-reference-units.ts";

test("real Blockly serialization preserves each course solution and every world result", () => {
  for (const task of tasks.flatMap(referenceUnits)) {
    const workspace = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(
        workspaceForProgram(task.solution),
        workspace,
      );
      const saved = Blockly.serialization.workspaces.save(workspace);
      assert.equal(
        workspace.getTopBlocks(false).length,
        1,
        `${task.id}: values must remain connected`,
      );
      const program = programFromWorkspace(saved);
      const evaluation = evaluateProgram(task, program);
      assert.equal(
        evaluation.status,
        "success",
        `${task.id}: ${evaluation.message}`,
      );
      assert.equal(evaluation.passed, evaluation.total, task.id);
      assert.deepEqual(
        evaluation.results.map((r) => r.result.output),
        evaluateProgram(task, task.solution).results.map(
          (r) => r.result.output,
        ),
        task.id,
      );
    } finally {
      workspace.dispose();
    }
  }
});

test("number, truth and list inputs use distinct Blockly value types", () => {
  const workspace = new Blockly.Workspace();
  try {
    assert.deepEqual(
      workspace.newBlock("nut_number").outputConnection!.getCheck(),
      ["Number"],
    );
    assert.deepEqual(
      workspace.newBlock("nut_compare").outputConnection!.getCheck(),
      ["Boolean"],
    );
    assert.deepEqual(
      workspace.newBlock("nut_senseAhead").outputConnection!.getCheck(),
      ["Boolean"],
    );
    assert.deepEqual(
      workspace.newBlock("nut_list").outputConnection!.getCheck(),
      ["Array"],
    );
    assert.equal(workspace.newBlock("nut_move").outputConnection, null);
  } finally {
    workspace.dispose();
  }
});

test("incomplete and disconnected work is saved and restored without silently executing it", () => {
  const workspace = new Blockly.Workspace();
  const restored = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(
      workspaceForProgram([{ type: "set", name: "a", value: 1 }]),
      workspace,
    );
    const set = workspace
      .getAllBlocks(false)
      .find((b) => b.type === "nut_set")!;
    set.getInputTargetBlock("VALUE")!.dispose();
    workspace.newBlock("nut_move");
    const saved = Blockly.serialization.workspaces.save(
      workspace,
    ) as BlockWorkspace;
    Blockly.serialization.workspaces.load(saved, restored);
    assert.equal(restored.getTopBlocks(false).length, 2);
    assert.throws(() => programFromWorkspace(saved), /Lose Blöcke/);
    restored
      .getTopBlocks(false)
      .find((b) => b.type === "nut_move")!
      .dispose();
    assert.throws(
      () =>
        programFromWorkspace(Blockly.serialization.workspaces.save(restored)),
      /fehlt noch ein Wert/,
    );
  } finally {
    workspace.dispose();
    restored.dispose();
  }
});

test("variadic list and function argument slots survive serialization and changing their size", () => {
  const workspace = new Blockly.Workspace();
  try {
    const data = workspaceForProgram([
      { type: "define", name: "paar", params: ["a", "b"], body: [] },
      { type: "call", name: "paar", args: [1, [2, 3]] },
    ]);
    Blockly.serialization.workspaces.load(data, workspace);
    const call = workspace
      .getAllBlocks(false)
      .find((b) => b.type === "nut_call")!;
    assert.deepEqual(call.saveExtraState!(), { count: 2 });
    assert.ok(call.getInputTargetBlock("ARG1"));
    const parsed = programFromWorkspace(
      Blockly.serialization.workspaces.save(workspace),
    );
    assert.equal(parsed[1].type, "call");
    if (parsed[1].type === "call")
      assert.deepEqual(parsed[1].args, [1, [2, 3]]);
  } finally {
    workspace.dispose();
  }
});

test("toolboxes do not expose advanced language before its chapter", () => {
  const initial = taskToolbox(tasks[0]).contents.flatMap((category) =>
    category.contents.map((b) => b.type),
  );
  assert.deepEqual(initial, ["nut_move"]);
});

test("the serialized reader bounds malformed graphs and missing input values", () => {
  const loop: any = { type: "nut_move", id: "cycle" };
  loop.next = { block: loop };
  assert.throws(
    () =>
      programFromWorkspace({
        blocks: {
          blocks: [{ type: "nut_start", inputs: { BODY: { block: loop } } }],
        },
      }),
    /zu groß oder zu tief/,
  );
  assert.throws(
    () =>
      programFromWorkspace({
        blocks: {
          blocks: [
            {
              type: "nut_start",
              inputs: { BODY: { block: { type: "nut_repeat", inputs: {} } } },
            },
          ],
        },
      }),
    /Feld.*fehlt/,
  );
});
