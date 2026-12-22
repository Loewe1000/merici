import { sensorMenus } from "../../src/course/sensorMenus.ts";
import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Tests prüfen Meldungen und Namen in der englischen Befehlssprache; die deutsche prüft command-language.test.ts.
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";
import {
  workspaceForProgram,
  programFromWorkspace,
} from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  createExecution,
  createState,
  evaluateProgram,
  runProgram,
  taskForCase,
  validateProgram,
  walkable,
  type Program,
  type Task,
  type WorldCase,
} from "../../src/course/engine.ts";
import {
  bridgeCase,
  switchCase,
  straight,
  move,
  collect,
} from "../../src/course/courseMaps.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { lessonCompletions } from "../../src/course/editorSupport.ts";
import { CompletionContext } from "@codemirror/autocomplete";
import { EditorState } from "@codemirror/state";
import { figurText } from "../../src/course/figur.ts";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";

const fixture = (world: WorldCase): Task => ({
  ...getTask("expedition-wechselufer")!,
  bridges: [],
  switches: [],
  ...world,
  id: "mechanics-fixture",
  cases: undefined,
  requirements: undefined,
  available: [
    "move",
    "left",
    "right",
    "collect",
    "build",
    "interact",
    "repeat",
    "if",
    "while",
    "logic",
    "write",
  ],
});
const build = (): Program[number] => ({ type: "build" });
const interact = (): Program[number] => ({ type: "interact" });

test("walking over a carrot crushes it: the carrot is lost and the level fails", () => {
  const task = fixture(straight("Karottenweg", 3, [2]));
  const snapshots = [...createExecution(task, [move(), move(), move()])];
  const result = snapshots.at(-1)!;
  assert.equal(result.x, task.goal.x);
  assert.equal(result.steps, 3);
  assert.equal(result.error?.code, "carrot_crushed");
  assert.match(result.message, /plattgetreten/);
  assert.deepEqual(result.crushed, ["3,1"]);
  assert.deepEqual(result.collected, []);
  assert.equal(
    runProgram(task, [move(), collect(), move(), move()]).status,
    "success",
    "harvest before stepping onto the carrot square",
  );
});

test("an explicit harvest is exact: crushed unrequested carrots do not count", () => {
  const task = fixture(
    straight("Gezielte Ernte", 3, [1, 3], {
      expected: { collected: 1, collectedPoints: [{ x: 4, z: 1 }] },
    }),
  );
  const result = runProgram(task, [move(), move(), collect(), move()]);
  assert.equal(result.status, "success", result.message);
  assert.deepEqual(result.collected, ["4,1"]);
  assert.deepEqual(result.crushed, ["2,1"]);
  const wrong = runProgram(task, [collect(), move(), move(), move()]);
  assert.equal(wrong.status, "error");
  assert.deepEqual(wrong.collected, ["2,1"]);
  const requiredPoint = {
    ...task,
    expected: {
      position: false as const,
      collected: 1,
      collectedPoints: [{ x: 2, z: 1 }],
    },
  };
  assert.equal(
    runProgram(requiredPoint, [move(), move(), collect(), move()]).status,
    "error",
  );
});

test("only marked water directly ahead can be bridged, and a bridge changes path and water sensors", () => {
  // Archivierte Aufgaben mit Stationen behalten den Holzsteg, der für immer stehen bleibt
  // (die Schilfbrücke, die nur einmal trägt, prüft tests/nutria-mechanics.test.ts).
  const task = {
    ...fixture(bridgeCase("Brückentest")),
    stations: [{ id: "s", position: { x: 0, z: 0 }, kind: "beacon" as const }],
  };
  assert.equal(runProgram(task, [move()]).error?.code, "water");
  assert.equal(
    runProgram({ ...task, bridges: [] }, [build()]).error?.code,
    "bridge_site",
  );
  assert.equal(
    runProgram(task, [build(), build()]).error?.code,
    "bridge_exists",
  );
  const program: Program = [
    { type: "if", condition: "water", then: [build()], otherwise: [] },
    { type: "if", condition: "path", then: [move()], otherwise: [] },
    { type: "if", condition: "water", then: [build()], otherwise: [] },
    move(),
    move(),
    collect(),
    move(),
  ];
  const result = runProgram(task, program);
  assert.equal(result.status, "success", result.message);
  assert.deepEqual(
    result.built,
    task.bridges!.map((p) => `${p.x},${p.z}`),
  );
  const snapshots = [...createExecution(task, [build(), move(), build()])];
  assert.deepEqual(snapshots[0].built, ["2,1"]);
  assert.deepEqual(snapshots.at(-1)!.built, ["2,1", "3,1"]);
  assert.equal(
    runProgram(
      { ...task, expected: { position: false, collected: 0, built: "all" } },
      [],
    ).status,
    "error",
  );
});

test("switches toggle linked gates, affect the path sensor, and honor final activation goals", () => {
  const task = fixture(switchCase("Tortest"));
  assert.equal(runProgram(task, [move(), move()]).error?.code, "gate_closed");
  assert.equal(
    runProgram(task, [interact(), interact(), move(), move()]).error?.code,
    "gate_closed",
  );
  assert.equal(
    runProgram({ ...task, switches: [] }, [interact()]).error?.code,
    "switch_missing",
  );
  const solution: Program = [
    { type: "if", condition: "switch", then: [interact()], otherwise: [] },
    move(),
    move(),
    move(),
    collect(),
    move(),
  ];
  assert.equal(runProgram(task, solution).status, "success");
  const before = createState(task),
    gate = task.switches![0].gates[0];
  assert.equal(walkable(task, before, gate), false);
  assert.equal(
    walkable(task, { ...before, activated: ["ufer-tor"] }, gate),
    true,
  );
  assert.equal(walkable(task, { ...before, activated: [] }, gate), false);
  const second = {
    ...task,
    switches: [
      ...task.switches!,
      { id: "zweiter", position: task.goal, gates: [gate] },
    ],
  };
  assert.equal(
    walkable(second, { ...before, activated: ["zweiter"] }, gate),
    true,
    "either linked switch can open a gate",
  );
  const snapshots = [...createExecution(task, [interact(), interact()])];
  assert.deepEqual(snapshots[0].activated, ["ufer-tor"]);
  assert.deepEqual(snapshots[1].activated, []);
  assert.equal(
    snapshots.at(-1)!.status,
    "error",
    "required on state cannot be replaced by a transient activation",
  );
});

test("each generator template and selected round retains independent objects and fresh interaction state", () => {
  const task = getTask("expedition-wechselufer")!;
  const first = taskForCase(task, 0),
    second = taskForCase(task, 1);
  first.bridges![0].x = 99;
  first.switches![0].gates[0].x = 99;
  assert.notEqual(task.bridges![0].x, 99);
  assert.notEqual(second.bridges![0].x, 99);
  assert.notEqual(task.switches![0].gates[0].x, 99);
  const selected = taskForCase(task, 1);
  const evaluation = evaluateProgram(
    { ...selected, cases: undefined },
    task.solution,
  );
  assert.equal(evaluation.total, 1);
  assert.equal(evaluation.status, "success", evaluation.message);
  assert.deepEqual(createState(selected).built, []);
  assert.deepEqual(createState(selected).activated, []);
});

test("expeditions survive Python, JavaScript and real Blockly serialization while beginner lessons reject every new concept", () => {
  for (const task of tasks.filter((t) => t.id.startsWith("expedition-"))) {
    for (const language of ["python", "javascript"] as const) {
      const source = toCode(task.solution, language);
      const parsed = fromCode(source, language, task);
      assert.equal(
        evaluateProgram(task, parsed).status,
        "success",
        `${task.id}/${language}`,
      );
    }
    const workspace = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(
        workspaceForProgram(task.solution),
        workspace,
      );
      assert.equal(
        evaluateProgram(
          task,
          programFromWorkspace(
            Blockly.serialization.workspaces.save(workspace),
          ),
        ).status,
        "success",
        task.id,
      );
    } finally {
      workspace.dispose();
    }
  }
  const beginner = tasks[0];
  for (const action of [build(), interact()])
    assert.throws(() => validateProgram([action], beginner), /noch nicht/);
  const conditions = { ...beginner, available: ["if", "move"] };
  for (const sensor of ["water", "switch"] as const) {
    assert.throws(
      () =>
        validateProgram(
          [{ type: "if", condition: sensor, then: [], otherwise: [] }],
          conditions,
        ),
      /noch nicht/,
    );
    assert.throws(
      () =>
        validateProgram(
          [
            {
              type: "if",
              condition: { kind: "sensor", sensor },
              then: [],
              otherwise: [],
            },
          ],
          conditions,
        ),
      /noch nicht/,
    );
  }
  const introTypes = taskToolbox(beginner).contents.flatMap((c) =>
    c.contents.map((b) => b.type),
  );
  assert.ok(
    !introTypes.includes("nut_build") && !introTypes.includes("nut_interact"),
  );
  const unlocked = taskToolbox(
    getTask("expedition-wechselufer")!,
  ).contents.flatMap((c) => c.contents.map((b) => b.type));
  for (const type of [
    "nut_build",
    "nut_interact",
    "nut_senseAhead",
  ])
    assert.ok(unlocked.includes(type), type);
  // Wasser und Schalter sind Einträge des Menüs „vorne ist …?“, sobald „bauen“ und „benutzen“ im Vorrat liegen.
  const wechselufer = getTask("expedition-wechselufer")!;
  const menu = sensorMenus(wechselufer.toolbox ?? wechselufer.available, wechselufer).ahead;
  assert.ok(menu.has("water") && menu.has("switch"));
});

test("new action and sensor completion is unlocked only in the relevant expedition", async () => {
  for (const language of ["python", "javascript"] as const) {
    async function labels(task: Task, doc: string) {
      const state = EditorState.create({
        doc,
        extensions: [language === "python" ? python() : javascript()],
      });
      return (
        (
          await lessonCompletions(
            task,
            language,
          )(new CompletionContext(state, doc.length, true))
        )?.options.map((option) => option.label) ?? []
      );
    }
    const task = getTask("expedition-wechselufer")!;
    for (const name of ["build", "interact"])
      assert.ok((await labels(task, "")).includes(name));
    const sensorNames =
      language === "python"
        ? ["water_ahead", "switch_ahead"]
        : ["waterAhead", "switchAhead"];
    const condition = language === "python" ? "if " : "if (";
    for (const name of sensorNames)
      assert.ok((await labels(task, condition)).includes(name));
    for (const name of sensorNames)
      assert.ok(
        !(
          await labels({ ...task, available: ["if", "move"] }, condition)
        ).includes(name),
      );
  }
});

test("single random rounds preserve required zero iterations, empty data, sorted data and unchosen decisions", () => {
  // Jede Runde bringt ihre eigene Musterlösung mit; sie gilt in allen Darstellungen.
  const cache = new Map<string, Program[]>();
  const representationsOf = (solution: Program): Program[] => {
    const key = JSON.stringify(solution);
    const hit = cache.get(key);
    if (hit) return hit;
    const workspace = new Blockly.Workspace();
    let blocks: Program;
    try {
      Blockly.serialization.workspaces.load(
        workspaceForProgram(solution),
        workspace,
      );
      blocks = programFromWorkspace(
        Blockly.serialization.workspaces.save(workspace),
      );
    } finally {
      workspace.dispose();
    }
    const representations = [
      solution,
      blocks,
      fromCode(toCode(solution, "python"), "python"),
      fromCode(toCode(solution, "javascript"), "javascript"),
    ];
    cache.set(key, representations);
    return representations;
  };
  for (const task of tasks) {
    for (let seed = 0; seed < 32; seed++) {
      const world = instantiateWorld(task, seed);
      for (const program of representationsOf(world.solution)) {
        // `tragend` und `nested` gelten über alle Runden einer Bewertung, nicht für eine einzelne Welt (etwa ohne Karotte).
        const result = evaluateProgram({ ...world, requirements: { ...world.requirements, tragend: undefined, nested: undefined, recursive: undefined } }, program);
        assert.equal(result.total, 1, `${task.id}/${seed}: one played world`);
        assert.equal(
          result.status,
          "success",
          `${task.id}/${seed}: ${result.message}`,
        );
      }
    }
  }
  const source = getTask("zielmenge")!,
    empty = { ...taskForCase(source, 0), cases: undefined };
  const constantFalse: Program = [
    { type: "set", name: "anzahl", value: 0 },
    {
      type: "while",
      condition: false,
      body: [{ type: "change", name: "anzahl", value: 1 }],
    },
  ];
  assert.equal(
    evaluateProgram(empty, constantFalse).status,
    "error",
    "constant dead code is not a checked zero-quantity algorithm",
  );
  const overwrittenInput: Program = [
    { type: "set", name: "anzahl", value: 0 },
    { type: "set", name: "ziel", value: 0 },
    {
      type: "while",
      condition: {
        kind: "binary",
        op: "<",
        left: { kind: "var", name: "anzahl" },
        right: { kind: "var", name: "ziel" },
      },
      body: [{ type: "change", name: "anzahl", value: 1 }],
    },
  ];
  assert.equal(
    evaluateProgram(empty, overwrittenInput).status,
    "error",
    "erasing the actual input must erase its dependency evidence",
  );
});

test("algebraically inactive controls and irrelevant executed turns cannot disguise list iteration", () => {
  const world = {
    ...getTask("alle-werte")!,
    cases: undefined,
    variableWorld: false,
    inputs: [[2, 0]],
    expected: { position: "start" as const, collected: 0, output: [2] },
  } as Task;
  assert.deepEqual(world.inputs, [[2, 0]]);
  const total = (world.inputs![0] as number[]).reduce(
    (sum, value) => sum + value,
    0,
  );
  for (const [prefix, end] of [
    ["", "length(werte) - length(werte)"],
    ["", "length(werte) * 0"],
    ["", "(length(werte) + length(werte)) - (2 * length(werte))"],
    ["", "length(werte) % 1"],
    ["", "length(werte) / length(werte) - 1"],
    ["laenge = length(werte)\n", "length(werte) - laenge"],
    ["laenge = length(werte)\nalias = laenge\n", "alias - laenge"],
    ["grenze = length(werte) - length(werte)\n", "grenze"],
  ]) {
    const source = `werte = read()\n${prefix}summe = ${total}\nfor i in range(0, ${end}):\n    summe += item(werte, i)\nwrite(summe)`;
    const program = fromCode(source, "python");
    assert.equal(runProgram(world, program).status, "success", source);
    for (const representation of [
      program,
      fromCode(toCode(program, "javascript"), "javascript"),
      programFromWorkspace(workspaceForProgram(program)),
    ]) {
      const result = evaluateProgram(world, representation);
      assert.equal(result.status, "error", source);
      assert.ok(result.requirements.length, source);
    }
  }
  for (const count of [1, 4]) {
    const program = fromCode(
      `werte = read()\nsumme = ${total}\nfor i in range(${count}):\n    left()\nwrite(summe)`,
      "python",
    );
    // Python's unused range index is intentionally a repeat in the shared language.
    const repeated = program.find((node) => node.type === "repeat");
    if (repeated?.type === "repeat")
      program[program.indexOf(repeated)] = {
        type: "for",
        name: "i",
        start: 0,
        end: count,
        body: repeated.body,
      };
    assert.equal(runProgram(world, program).status, "success");
    assert.equal(
      evaluateProgram(world, program).status,
      "error",
      `${count} irrelevant turns are not data processing`,
    );
  }
  const empty = {
    ...world,
    inputs: [[]],
    expected: { position: "start" as const, collected: 0, output: [0] },
  };
  const emptyTurns = fromCode(
    "werte = read()\nsumme = 0\nfor i in range(0, length(werte)):\n    left()\nwrite(summe)",
    "python",
  );
  assert.equal(runProgram(empty, emptyTurns).status, "success");
  assert.equal(
    evaluateProgram(empty, emptyTurns).status,
    "error",
    "even a true empty-data case needs a relevant data-processing body",
  );
  assert.equal(
    evaluateProgram(empty, getTask("alle-werte")!.solution).status,
    "success",
  );
  const zeros = { ...empty, inputs: [[0, 0]] };
  assert.equal(
    evaluateProgram(zeros, getTask("alle-werte")!.solution).status,
    "success",
    "adding actual zero-valued entries remains meaningful iteration",
  );
});

test("impossible boolean checks, copied bounds and invalid expression probes cannot justify form requirements", () => {
  const base = {
    ...getTask("alle-werte")!,
    cases: undefined,
    variableWorld: false,
    inputs: [[2, 0]],
    expected: { position: "start" as const, collected: 0, output: [2] },
  } as Task;
  for (const condition of [
    "length(werte) < length(werte)",
    "length(werte) != length(werte)",
    "(length(werte) > 0) and not (length(werte) > 0)",
    "length(werte) > 100000",
    "length(werte) < 0",
    "(length(werte) / length(werte)) != 1",
  ])
    for (const type of ["if", "while"] as const) {
      const world = { ...base, requirements: { types: [type] } };
      const source = `werte = read()\nsumme = 2\n${type} ${condition}:\n    summe += item(werte, 0)\nwrite(summe)`;
      const program = fromCode(source, "python");
      assert.equal(runProgram(world, program).status, "success", source);
      assert.equal(evaluateProgram(world, program).status, "error", source);
    }
  const copiedBounds = fromCode(
    "werte = read()\nn = length(werte)\nsumme = 2\nfor i in range(n, n):\n    summe += item(werte, i)\nwrite(summe)",
    "python",
  );
  assert.equal(evaluateProgram(base, copiedBounds).status, "error");
  const fractional = {
    ...base,
    inputs: [[]],
    expected: { position: "start" as const, collected: 0, output: [0] },
  };
  const program = fromCode(
    "werte = read()\nsumme = 0\nfor i in range(0, length(werte) / 100000):\n    summe += item(werte, i)\nwrite(summe)",
    "python",
  );
  assert.equal(
    evaluateProgram(fractional, program).status,
    "error",
    "a fractional counterfactual bound is not a valid iteration witness",
  );
});

test("input-processing goals reject literal and algebraically erased answers inside an executed loop", () => {
  const world = {
    ...getTask("alle-werte")!,
    cases: undefined,
    variableWorld: false,
    inputs: [[2, 0]],
    expected: { position: "start" as const, collected: 0, output: [2] },
  } as Task;
  for (const answer of [
    2,
    {
      kind: "binary" as const,
      op: "+" as const,
      left: 2,
      right: {
        kind: "binary" as const,
        op: "*" as const,
        left: {
          kind: "builtin" as const,
          name: "length" as const,
          args: [{ kind: "var" as const, name: "werte" }],
        },
        right: 0,
      },
    },
  ]) {
    const program: Program = [
      {
        type: "set",
        name: "werte",
        value: { kind: "builtin", name: "read", args: [] },
      },
      {
        type: "for",
        name: "i",
        start: 0,
        end: 1,
        body: [{ type: "write", value: answer }],
      },
    ];
    assert.equal(runProgram(world, program).status, "success");
    for (const representation of [
      program,
      fromCode(toCode(program, "python"), "python"),
      fromCode(toCode(program, "javascript"), "javascript"),
      programFromWorkspace(workspaceForProgram(program)),
    ]) {
      const result = evaluateProgram(world, representation);
      assert.equal(result.status, "error");
      assert.ok(
        result.requirements.some((message) => /Eingabewerte/.test(message)),
      );
    }
  }
  const empty = {
    ...world,
    inputs: [[]],
    expected: { position: "start" as const, collected: 0, output: [0] },
  };
  const overwritten = fromCode(
    "werte = read()\nsumme = 0\nfor i in range(0, length(werte)):\n    summe += item(werte, i)\nsumme = 0\nwrite(summe)",
    "python",
  );
  assert.equal(runProgram(empty, overwritten).status, "success");
  assert.equal(
    evaluateProgram(empty, overwritten).status,
    "error",
    "a later constant assignment must erase dormant input-value flow",
  );
  const impossibleMutation = fromCode(
    "werte = read()\nsumme = 0\nfor i in range(0, length(werte)):\n    if False:\n        summe += item(werte, i)\nwrite(summe)",
    "python",
  );
  assert.equal(runProgram(empty, impossibleMutation).status, "success");
  assert.equal(evaluateProgram(empty, impossibleMutation).status, "error");
});

test("single-round feedback gives the concrete issue and names the square where Nutrotto collects", () => {
  // Use a fixed world so the feedback test is independent of procedural maps.
  const task = fixture(straight("Ernte", 2, [1, 2]));
  const loss = evaluateProgram(task, [{ type: "left" }, { type: "right" }]);
  assert.equal(loss.status, "error");
  assert.match(loss.message, /Es fehlen noch 2 Karotten/);
  assert.doesNotMatch(loss.message, /Testwelten|plattgetreten/);
  const crushed = evaluateProgram(task, [{ type: "move" }, { type: "move" }]);
  assert.equal(crushed.results[0].result.error?.code, "carrot_crushed");
  assert.match(figurText(crushed.message, "nutrotto"), /plattgetreten/);
  assert.match(figurText(crushed.message, "nutrina"), /plattgetreten/);
  const success = evaluateProgram(task, [
    { type: "collect" },
    { type: "move" },
    { type: "collect" },
    { type: "move" },
  ]);
  assert.equal(success.status, "success");
  assert.equal(success.message, "Geschafft!");
});

test("goal feedback preserves actual state without exposing private expected values", () => {
  const task = fixture(
    straight("Datentafel", 0, [], {
      expected: {
        position: false,
        collected: 0,
        variables: { geheim: 927451 },
        output: ["vertrauliche Musterantwort"],
      },
    }),
  );
  const result = runProgram(task, [{ type: "write", value: "eigene Ausgabe" }]);
  assert.equal(result.status, "error");
  assert.deepEqual(result.output, ["eigene Ausgabe"]);
  assert.ok(!result.message.includes("927451"));
  assert.ok(!result.message.includes("vertrauliche Musterantwort"));
  assert.ok(!result.error?.message.includes("vertrauliche Musterantwort"));
});
