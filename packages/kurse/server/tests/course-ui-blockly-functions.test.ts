import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import {
  callWarning,
  createFunction,
  deleteFunction,
  functionCalls,
  functionDefinitions,
  functionFlyout,
  refreshFunctionCalls,
  setFunctionOptions,
  updateFunction,
} from "../../src/ui/course/functionBlocks.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import type { Program } from "../../src/course/engine.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
  type BlockWorkspace,
} from "../../src/course/blockProgram.ts";
import {
  functionNameProblem,
  parameterProblems,
  programFunctions,
  taskAllowsParameters,
} from "../../src/course/functions.ts";
import { migrateWorkspace } from "../../src/course/variables.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";
import { tasks } from "../../src/course/tasks.ts";

const strip = (items: unknown) =>
  JSON.parse(JSON.stringify(items, (k, v) => (k === "id" ? undefined : v)));
function loaded(data: BlockWorkspace) {
  const workspace = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(data, workspace);
  return workspace;
}
const save = (workspace: InstanceType<typeof Blockly.Workspace>) =>
  Blockly.serialization.workspaces.save(workspace) as BlockWorkspace;
const read = (workspace: InstanceType<typeof Blockly.Workspace>) =>
  strip(programFromWorkspace(save(workspace)));

test("function names follow the variable rules and may not clash with commands, variables or other functions", () => {
  assert.equal(functionNameProblem("ernte_schritt"), null);
  assert.match(functionNameProblem("")!, /Befehl/);
  assert.match(functionNameProblem("1x")!, /Ziffer/);
  assert.match(functionNameProblem("mein weg")!, /Leerzeichen/);
  assert.match(functionNameProblem("while")!, /Programmiersprache/);
  assert.match(functionNameProblem("move")!, /hat schon ein Block/);
  assert.match(functionNameProblem("gehe", ["gehe"])!, /Befehl „gehe“ gibt es schon/);
  assert.match(functionNameProblem("summe", [], ["summe"])!, /Variable/);
  assert.deepEqual(parameterProblems(["n", "m"], "gehe"), [null, null]);
  assert.match(parameterProblems(["n", "n"], "gehe")[1]!, /schon/);
  assert.match(parameterProblems(["gehe"], "gehe")[0]!, /Befehl/);
  assert.match(parameterProblems(["a b"], "gehe")[0]!, /Leerzeichen/);
});

test("a function is created as a definition at the top of the program and its call is offered in the palette", () => {
  const workspace = loaded(
    workspaceForProgram([{ type: "write", value: 1 }]),
  );
  try {
    assert.deepEqual(functionDefinitions(workspace), []);
    const empty = functionFlyout(workspace as never, [
      { kind: "block", type: "nut_define" },
      { kind: "block", type: "nut_call" },
    ]);
    assert.equal(empty[0].kind, "button");
    assert.equal(empty.some((item) => item.kind === "label"), true);
    createFunction(workspace, { name: "zeige", params: ["wert", "mal"] });
    const program = read(workspace);
    assert.deepEqual(program, [
      { type: "define", name: "zeige", params: ["wert", "mal"], body: [] },
      { type: "write", value: 1 },
    ]);
    const stock = functionFlyout(workspace as never, [
      { kind: "block", type: "nut_define" },
      { kind: "block", type: "nut_call" },
      { kind: "block", type: "nut_callValue" },
      { kind: "block", type: "nut_return" },
    ]);
    const call = stock.find((item) => item.type === "nut_call")!;
    assert.equal(call.fields.NAME, "zeige");
    assert.equal(call.extraState.count, 2);
    assert.deepEqual(call.extraState.params, ["wert", "mal"]);
    assert.deepEqual(Object.keys(call.inputs), ["ARG0", "ARG1"]);
    // Ohne „gib zurück“ gibt es den Wert-Aufruf noch nicht.
    assert.equal(stock.some((item) => item.type === "nut_callValue"), false);
    assert.deepEqual(
      stock.filter((item) => item.type === "nut_var").length,
      2,
    );
    assert.equal(stock.at(-1)!.type, "nut_return");
    assert.equal(stock.some((item) => item.type === "nut_define"), false);
  } finally {
    workspace.dispose();
  }
});

test("renaming a function and changing its parameters updates the definition and every call, in one undo step", async () => {
  const program: Program = [
    { type: "define", name: "gehe", params: ["n"], body: [{ type: "write", value: { kind: "var", name: "n" } }] },
    { type: "call", name: "gehe", args: [2] },
    { type: "write", value: { kind: "call", name: "gehe", args: [3] } },
  ];
  const workspace = loaded(workspaceForProgram(program));
  try {
    await new Promise((resolve) => setTimeout(resolve, 20));
    workspace.clearUndo();
    const define = functionDefinitions(workspace)[0].block;
    updateFunction(workspace, define, { name: "lauf", params: ["schritte", "tempo"] });
    const after = read(workspace);
    assert.equal(after[0].type, "define");
    assert.equal((after[0] as any).name, "lauf");
    assert.deepEqual((after[0] as any).params, ["schritte", "tempo"]);
    // Der umbenannte Parameter bleibt dieselbe Variable: der Körper geht mit.
    assert.deepEqual((after[0] as any).body, [{ type: "write", value: { kind: "var", name: "schritte" } }]);
    assert.equal((after[1] as any).name, "lauf");
    assert.equal((after[1] as any).args.length, 2);
    assert.equal(functionCalls(workspace, "gehe").length, 0);
    assert.equal(functionCalls(workspace, "lauf").length, 2);
    // Die Steckplätze zeigen die Parameternamen.
    refreshFunctionCalls(workspace);
    const call = functionCalls(workspace, "lauf")[0];
    assert.equal(call.getInput("ARG0")!.fieldRow[0].getValue(), "schritte:");
    assert.equal(call.getInput("ARG1")!.fieldRow[0].getValue(), "tempo:");
    await new Promise((resolve) => setTimeout(resolve, 20));
    workspace.undo(false);
    assert.deepEqual(read(workspace), strip(program));
  } finally {
    workspace.dispose();
  }
});

test("deleting a definition removes its calls; a call without definition is flagged", () => {
  const workspace = loaded(
    workspaceForProgram([
      { type: "define", name: "gehe", params: [], body: [] },
      { type: "call", name: "gehe", args: [] },
      { type: "write", value: 1 },
    ]),
  );
  try {
    const asked: string[] = [];
    Blockly.dialog.setConfirm((message, done) => {
      asked.push(message);
      done(true);
    });
    deleteFunction(functionDefinitions(workspace)[0].block);
    assert.equal(asked.length, 1);
    assert.match(asked[0], /gehe/);
    assert.deepEqual(read(workspace), [{ type: "write", value: 1 }]);
    // Ohne Aufrufe keine Rückfrage.
    createFunction(workspace, { name: "leer", params: [] });
    deleteFunction(functionDefinitions(workspace)[0].block);
    assert.equal(asked.length, 1);
  } finally {
    Blockly.dialog.setConfirm(undefined);
    workspace.dispose();
  }
  const orphan = loaded(workspaceForProgram([{ type: "call", name: "fehlt", args: [] }]));
  try {
    refreshFunctionCalls(orphan);
    const [call] = functionCalls(orphan, "fehlt");
    assert.match(callWarning(call, undefined)!, /gibt es nicht/);
  } finally {
    orphan.dispose();
  }
});

test("drafts saved with text function names (and parameter lists as text) load as declared functions", () => {
  const legacy = {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: "nut_start",
          id: "nut-start",
          inputs: {
            BODY: {
              block: {
                type: "nut_define",
                fields: { NAME: "gehe", PARAMS: "n" },
                inputs: {
                  BODY: {
                    block: {
                      type: "nut_write",
                      inputs: { VALUE: { block: { type: "nut_var", fields: { NAME: "n" } } } },
                    },
                  },
                },
                next: {
                  block: {
                    type: "nut_call",
                    fields: { NAME: "gehe" },
                    extraState: { count: 1 },
                    inputs: { ARG0: { block: { type: "nut_number", fields: { VALUE: 4 } } } },
                  },
                },
              },
            },
          },
        },
      ],
    },
  } as unknown as BlockWorkspace;
  const workspace = loaded(migrateWorkspace(legacy));
  try {
    const [info] = functionDefinitions(workspace);
    assert.equal(info.name, "gehe");
    assert.deepEqual(info.params, ["n"]);
    assert.equal(functionCalls(workspace, "gehe").length, 1);
    assert.deepEqual(read(workspace), [
      { type: "define", name: "gehe", params: ["n"], body: [{ type: "write", value: { kind: "var", name: "n" } }] },
      { type: "call", name: "gehe", args: [4] },
    ]);
    // Neu gespeichert: Name und Parameter bleiben Verweise bzw. fester Text, kein Eingabefeld.
    const saved = save(workspace);
    assert.equal(JSON.stringify(saved).includes('"PARAMS"'), false);
    assert.ok(workspace.getAllBlocks(false).every((b) => b.getField("NAME") === null || !(b.getField("NAME") instanceof Blockly.FieldTextInput) || b.type === "nut_text"));
  } finally {
    workspace.dispose();
  }
});

test("Python and JavaScript functions round-trip through blocks as declared functions", () => {
  const program: Program = [
    { type: "define", name: "ernte", params: ["anzahl"], body: [{ type: "repeat", count: { kind: "var", name: "anzahl" }, body: [{ type: "collect" }] }] },
    { type: "call", name: "ernte", args: [3] },
  ];
  const task = tasks.find((item) => item.id === "gehe-mit-parameter")!;
  const widened = {
    ...task,
    available: [...new Set([...task.available, "define", "call", "repeat", "collect"])],
    requirements: undefined,
    expected: {},
  };
  for (const language of ["python", "javascript"] as const) {
    const source = toCode(program, language);
    assert.match(source, language === "python" ? /def ernte\(anzahl\)/ : /function ernte\(anzahl\)/);
    const parsed = fromCode(source, language, widened);
    const workspace = loaded(workspaceForProgram(parsed));
    try {
      assert.deepEqual(
        functionDefinitions(workspace).map((info) => [info.name, info.params]),
        [["ernte", ["anzahl"]]],
      );
      assert.equal(functionCalls(workspace, "ernte").length, 1);
      assert.deepEqual(read(workspace), strip(program));
      assert.equal(toCode(programFromWorkspace(save(workspace)), language), source);
    } finally {
      workspace.dispose();
    }
  }
});

test("parameters are only offered from the chapter that uses them", () => {
  const first = tasks.find((task) => task.id === "eigener-befehl")!;
  const withParameter = tasks.find((task) => task.id === "gehe-mit-parameter")!;
  assert.equal(taskAllowsParameters(first), false);
  assert.equal(taskAllowsParameters(withParameter), true);
  assert.equal(taskAllowsParameters({ starter: [], solution: [] }), true);
  assert.deepEqual(programFunctions(withParameter.solution).map((fn) => fn.name), ["gehe"]);
});

test("every task that defines functions keeps a valid starter and solution as blocks", () => {
  for (const task of tasks) {
    for (const program of [task.starter, task.solution]) {
      if (!programFunctions(program).length) continue;
      const workspace = loaded(workspaceForProgram(program));
      try {
        assert.deepEqual(
          programFunctions(read(workspace)),
          programFunctions(program),
          task.id,
        );
        assert.equal(
          functionDefinitions(workspace).length,
          programFunctions(program).length,
          task.id,
        );
      } finally {
        workspace.dispose();
      }
    }
  }
});

test("the palette category of own functions keeps its static blocks for the chapter gating", () => {
  const task = tasks.find((item) => item.id === "gehe-mit-parameter")!;
  const category = taskToolbox(task).contents.find((entry) => entry.name === "Eigene Befehle")!;
  assert.deepEqual(
    category.contents.map((item) => item.type),
    ["nut_define", "nut_call"],
  );
});

test("deleting a command also removes its loose parameter blocks", () => {
  const workspace = loaded(
    workspaceForProgram([{ type: "define", name: "gehe", params: ["n"], body: [] }]),
  );
  try {
    const define = functionDefinitions(workspace)[0].block;
    const loose = workspace.newBlock("nut_var");
    loose.setFieldValue(functionDefinitions(workspace)[0].paramIds[0], "NAME");
    assert.equal(workspace.getTopBlocks(false).filter((b) => b.type === "nut_var").length, 1);
    deleteFunction(define);
    assert.equal(workspace.getTopBlocks(false).filter((b) => b.type !== "nut_start").length, 0);
  } finally {
    workspace.dispose();
  }
});

test("the unused-parameter hint stays quiet only while the given command body is unchanged", () => {
  const starters = tasks.flatMap((task) =>
    task.starter.flatMap((node) =>
      node.type === "define" &&
      node.params.some((name) => !JSON.stringify(node.body).includes(JSON.stringify({ kind: "var", name })))
        ? [{ task, name: node.name }]
        : [],
    ),
  );
  assert.ok(starters.length > 5);
  for (const { task, name } of starters) {
    const workspace = loaded(workspaceForProgram(task.starter));
    try {
      setFunctionOptions(workspace, { allowParams: true, start: task.starter });
      const define = () => functionDefinitions(workspace).find((info) => info.name === name)!.block;
      const hint = () => (define() as unknown as { getWarningText?: () => string | null }).getWarningText?.() ?? "";
      const notes: string[] = [];
      define().setWarningText = (text: string | null) => void (notes[0] = text ?? "");
      refreshFunctionCalls(workspace);
      assert.equal(notes[0] ?? hint(), "", `${task.id}: kein Hinweis beim Start`);
      const extra = workspace.newBlock("nut_write");
      let last = define().getInput("BODY")!.connection!;
      while (last.targetBlock()) last = last.targetBlock()!.nextConnection!;
      last.connect(extra.previousConnection!);
      refreshFunctionCalls(workspace);
      assert.match(notes[0] ?? "", /nicht benutzt/, `${task.id}: Hinweis nach dem Umbau`);
    } finally {
      workspace.dispose();
    }
  }
});
