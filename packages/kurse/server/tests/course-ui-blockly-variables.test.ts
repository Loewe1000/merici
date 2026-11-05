import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import type { Program } from "../../src/course/engine.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
  type BlockWorkspace,
} from "../../src/course/blockProgram.ts";
import {
  declareVariables,
  migrateWorkspace,
  programVariables,
  taskVariables,
  variableNameProblem,
} from "../../src/course/variables.ts";
import { tasks } from "../../src/course/tasks.ts";

const program: Program = [
  { type: "set", name: "summe", value: 0 },
  { type: "set", name: "werte", value: [1, 2, 3] },
  {
    type: "for",
    name: "i",
    start: 0,
    end: { kind: "builtin", name: "length", args: [{ kind: "var", name: "werte" }] },
    step: 1,
    body: [
      {
        type: "change",
        name: "summe",
        value: {
          kind: "builtin",
          name: "item",
          args: [{ kind: "var", name: "werte" }, { kind: "var", name: "i" }],
        },
      },
    ],
  },
  { type: "append", name: "werte", value: { kind: "var", name: "summe" } },
  { type: "setItem", name: "werte", index: 0, value: 9 },
  { type: "define", name: "zeige", params: ["n", "m"], body: [] },
  { type: "write", value: { kind: "var", name: "summe" } },
];

const strip = (items: Program) =>
  JSON.parse(JSON.stringify(items, (k, v) => (k === "id" ? undefined : v)));
function loaded(data: BlockWorkspace) {
  const workspace = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(data, workspace);
  return workspace;
}
const names = (workspace: InstanceType<typeof Blockly.Workspace>) =>
  workspace
    .getVariableMap()
    .getAllVariables()
    .map((variable) => variable.getName())
    .sort();

test("a program declares every name it uses, including loop counters and parameters", () => {
  assert.deepEqual(programVariables(program).sort(), [
    "i",
    "m",
    "n",
    "summe",
    "werte",
  ]);
  const data = workspaceForProgram(program, ["extra"]);
  assert.deepEqual(data.variables?.map((v) => v.name).sort(), [
    "extra",
    "i",
    "m",
    "n",
    "summe",
    "werte",
  ]);
  const workspace = loaded(data);
  try {
    assert.deepEqual(names(workspace), ["extra", "i", "m", "n", "summe", "werte"]);
    assert.equal(workspace.getTopBlocks(false).length, 1);
    const saved = Blockly.serialization.workspaces.save(workspace) as BlockWorkspace;
    assert.deepEqual(strip(programFromWorkspace(saved)), strip(program));
    // Variablenfelder speichern Verweise, nie freien Text.
    assert.deepEqual(
      JSON.stringify(saved).match(/"NAME":"[^"]*"/g)?.filter((x) => !x.includes('"NAME":"zeige"')) ?? [],
      [],
    );
  } finally {
    workspace.dispose();
  }
});

test("renaming a declared variable renames it in every block and in the program", () => {
  const workspace = loaded(workspaceForProgram(program));
  try {
    const variable = workspace.getVariableMap().getVariable("summe")!;
    workspace.getVariableMap().renameVariable(variable, "gesamt");
    const saved = Blockly.serialization.workspaces.save(workspace) as BlockWorkspace;
    const renamed = JSON.stringify(strip(programFromWorkspace(saved)));
    assert.ok(!renamed.includes('"summe"'));
    assert.equal(renamed.split('"gesamt"').length - 1, 4);
    assert.equal(programFromWorkspace(saved)[0].type, "set");
  } finally {
    workspace.dispose();
  }
});

test("deleting a variable removes the blocks that use it; unused variables survive saving", () => {
  const workspace = loaded(
    declareVariables(
      workspaceForProgram([
        { type: "set", name: "a", value: 1 },
        { type: "set", name: "b", value: 2 },
      ]),
      ["leer"],
    ),
  );
  try {
    assert.equal(
      Blockly.Variables.getVariableUsesById(
        workspace,
        workspace.getVariableMap().getVariable("a")!.getId(),
      ).length,
      1,
    );
    workspace.getVariableMap().deleteVariable(workspace.getVariableMap().getVariable("a")!);
    const saved = Blockly.serialization.workspaces.save(workspace) as BlockWorkspace;
    assert.deepEqual(strip(programFromWorkspace(saved)), [{ type: "set", name: "b", value: 2 }]);
    assert.deepEqual(
      saved.variables?.map((v) => v.name).sort(),
      ["b", "leer"],
    );
  } finally {
    workspace.dispose();
  }
});

test("a reference to a variable that is not declared is reported, not guessed", () => {
  const data = workspaceForProgram([{ type: "set", name: "a", value: 1 }]);
  data.variables = [];
  assert.throws(() => programFromWorkspace(data), /Variable/);
});

test("old drafts with variable names in text fields still read and load as declared variables", () => {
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
                type: "nut_set",
                fields: { NAME: "anzahl" },
                inputs: { VALUE: { block: { type: "nut_number", fields: { VALUE: 2 } } } },
                next: {
                  block: {
                    type: "nut_define",
                    fields: { NAME: "gehe", PARAMS: "n, m" },
                    inputs: {
                      BODY: {
                        block: {
                          type: "nut_write",
                          inputs: { VALUE: { block: { type: "nut_var", fields: { NAME: "n" } } } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  } as unknown as BlockWorkspace;
  const expected: Program = [
    { type: "set", name: "anzahl", value: 2 },
    {
      type: "define",
      name: "gehe",
      params: ["n", "m"],
      body: [{ type: "write", value: { kind: "var", name: "n" } }],
    },
  ];
  // Der Leser versteht alte Daten direkt (Server, Auswertung) ...
  assert.deepEqual(strip(programFromWorkspace(legacy)), expected);
  // ... und der Editor legt beim Laden Variablen an.
  const migrated = migrateWorkspace(legacy);
  assert.deepEqual(
    migrated.variables?.map((v) => v.name).sort(),
    ["anzahl", "m", "n"],
  );
  assert.equal(JSON.stringify(legacy).includes("variables"), false, "input is not mutated");
  const workspace = loaded(migrated);
  try {
    assert.deepEqual(names(workspace), ["anzahl", "m", "n"]);
    const saved = Blockly.serialization.workspaces.save(workspace) as BlockWorkspace;
    assert.deepEqual(strip(programFromWorkspace(saved)), expected);
    const define = workspace.getAllBlocks(false).find((b) => b.type === "nut_define")!;
    assert.equal(define.getFieldValue("PARAM1") !== null, true);
  } finally {
    workspace.dispose();
  }
});

test("switching from Python or JavaScript declares the names the text introduced", () => {
  const task = tasks.find((item) => item.id === "alle-werte")!;
  const widened = {
    ...task,
    available: [...new Set([...task.available, "set", "change", "math", "write", "for", "move"])],
    requirements: undefined,
    expected: {},
  };
  for (const language of ["python", "javascript"] as const) {
    const source = toCode(
      [
        { type: "set", name: "neuer_name", value: 1 },
        { type: "change", name: "neuer_name", value: 2 },
      ],
      language,
    );
    const parsed = fromCode(source, language, widened);
    const data = workspaceForProgram(parsed);
    assert.deepEqual(data.variables?.map((v) => v.name), ["neuer_name"]);
    assert.deepEqual(
      programFromWorkspace(JSON.parse(JSON.stringify(data))).map((n) => ({ ...n, id: undefined })),
      parsed.map((n) => ({ ...n, id: undefined })),
    );
  }
});

test("tasks pre-declare the variables of their starter and solution", () => {
  const withVariables = tasks.filter((task) => taskVariables(task).length);
  assert.ok(withVariables.length > 5);
  for (const task of withVariables) {
    const data = workspaceForProgram(task.starter, taskVariables(task));
    for (const name of taskVariables(task))
      assert.ok(data.variables?.some((v) => v.name === name), `${task.id}: ${name}`);
  }
});

test("variable names are checked with German messages", () => {
  const taken = ["summe"];
  assert.equal(variableNameProblem("anzahl", taken), null);
  assert.equal(variableNameProblem("_x1", taken), null);
  assert.match(variableNameProblem("", taken)!, /Namen/);
  assert.match(variableNameProblem("1a", taken)!, /Ziffer/);
  assert.match(variableNameProblem("mein name", taken)!, /Leerzeichen/);
  assert.match(variableNameProblem("größe", taken)!, /Umlaute/);
  assert.match(variableNameProblem("if", taken)!, /Programmiersprache/);
  assert.match(variableNameProblem("class", taken)!, /Programmiersprache/);
  assert.match(variableNameProblem("move", taken)!, /Befehl/);
  assert.match(variableNameProblem("length", taken)!, /Befehl/);
  assert.match(variableNameProblem("summe", taken)!, /gibt es schon/);
  assert.match(variableNameProblem("a".repeat(65), taken)!, /64/);
  assert.match(variableNameProblem("__proto__", taken)!, /fester Name|Befehl/);
});
