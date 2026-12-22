import test from "node:test";
import assert from "node:assert/strict";
import {
  createExecution,
  evaluateProgram,
  runProgram,
  taskForCase,
  validateProgram,
  type Task,
  type Program,
  type Expression,
  type Value,
} from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
const available = [
  "move",
  "left",
  "right",
  "collect",
  "repeat",
  "if",
  "while",
  "set",
  "change",
  "for",
  "define",
  "call",
  "write",
  "append",
  "setItem",
  "math",
  "logic",
  "lists",
  "read",
  "number",
  "textPart",
  "collected",
  "length",
  "item",
];
function fixture(extra: Partial<Task> = {}): Task {
  return {
    id: "data",
    title: "Daten",
    subtitle: "",
    description: "",
    concept: "",
    difficulty: 1,
    world: ["..."],
    start: { x: 0, z: 0, direction: 1 },
    goal: { x: 2, z: 0 },
    carrots: [],
    available,
    hint: "",
    starter: [],
    solution: [],
    optimalSteps: 0,
    expected: { position: false },
    ...extra,
  };
}
const variable = (name: string): Expression => ({ kind: "var", name });
const binary = (
  op: Extract<Expression, { kind: "binary" }>["op"],
  left: Expression,
  right: Expression,
): Expression => ({ kind: "binary", op, left, right });
const builtin = (
  name: Extract<Expression, { kind: "builtin" }>["name"],
  ...args: Expression[]
): Expression => ({ kind: "builtin", name, args });
function stripped(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripped);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .filter(
          ([key, v]) => key !== "id" && !(key === "negate" && v === false),
        )
        .map(([key, v]) => [key, stripped(v)]),
    );
  return value;
}
function checkBoth(program: Program, task = fixture()): void {
  for (const lang of ["python", "javascript"] as const) {
    const parsed = fromCode(toCode(program, lang), lang, task);
    assert.deepEqual(
      stripped(parsed),
      stripped(program),
      toCode(program, lang),
    );
    const result = runProgram(task, parsed);
    assert.equal(result.status, "success", `${lang}: ${result.message}`);
  }
}

test("variables, exclusive counting loops, nested arithmetic and immutable data survive both language roundtrips", () => {
  const program: Program = [
    { type: "set", name: "summe", value: 0 },
    {
      type: "for",
      name: "i",
      start: 1,
      end: 8,
      step: 2,
      body: [{ type: "change", name: "summe", value: variable("i") }],
    },
    { type: "write", value: variable("summe") },
  ];
  checkBoth(
    program,
    fixture({
      expected: {
        position: false,
        variables: { summe: 16, i: 7 },
        output: [16],
      },
    }),
  );
  const snapshots = [
    ...createExecution(fixture(), [
      { type: "set", name: "werte", value: [1] },
      { type: "append", name: "werte", value: 2 },
      { type: "write", value: variable("werte") },
      { type: "setItem", name: "werte", index: 0, value: 9 },
    ]),
  ];
  assert.deepEqual(snapshots[0].variables.werte, [1]);
  assert.deepEqual(snapshots[2].output, [[1, 2]]);
  assert.deepEqual(snapshots.at(-1)?.variables.werte, [9, 2]);
  (snapshots[2].output[0] as Value[]).push("fake");
  assert.deepEqual(snapshots.at(-1)?.output, [[1, 2]]);
});
test("parameters are local and functions run only when called, reading current globals", () => {
  const program: Program = [
    { type: "set", name: "wert", value: 3 },
    {
      type: "define",
      name: "zeigen",
      params: ["anzahl"],
      body: [
        {
          type: "write",
          value: binary("+", variable("wert"), variable("anzahl")),
        },
        { type: "set", name: "wert", value: 99 },
      ],
    },
    { type: "call", name: "zeigen", args: [2] },
    { type: "write", value: variable("wert") },
  ];
  checkBoth(
    program,
    fixture({
      expected: { position: false, variables: { wert: 3 }, output: [5, 3] },
    }),
  );
  const bad = runProgram(fixture(), [
    {
      type: "define",
      name: "rekursiv",
      params: [],
      body: [{ type: "call", name: "rekursiv", args: [] }],
    },
    { type: "call", name: "rekursiv", args: [] },
  ]);
  assert.equal(bad.error?.code, "recursion_limit");
  const forward = runProgram(fixture(), [
    { type: "call", name: "spaeter", args: [] },
    { type: "define", name: "spaeter", params: [], body: [] },
  ]);
  assert.equal(forward.error?.code, "undefined_function");
});
test("typed input/output, conversions and text slices use shared strict semantics", () => {
  const program: Program = [
    { type: "set", name: "wert", value: builtin("number", builtin("read")) },
    { type: "write", value: binary("*", variable("wert"), 2) },
    { type: "write", value: builtin("textPart", builtin("read"), 1, 4) },
  ];
  checkBoth(
    program,
    fixture({
      inputs: ["12", "Hallo#Welt"],
      expected: { position: false, output: [24, "all"] },
    }),
  );
  assert.equal(
    runProgram(fixture(), [{ type: "write", value: builtin("read") }]).error
      ?.code,
    "input_exhausted",
  );
  for (const expr of [
    binary("+", "2", 2),
    binary("<", "2", 2),
    { kind: "not", value: 1 } as Expression,
    builtin("number", ""),
    builtin("number", true),
    builtin("item", [1], 1),
    builtin("item", [1], -1),
    builtin("item", [1], 0.5),
    binary("/", 2, 0),
  ])
    assert.equal(
      runProgram(fixture(), [{ type: "write", value: expr }]).status,
      "error",
      JSON.stringify(expr),
    );
  assert.deepEqual(
    runProgram(fixture(), [
      {
        type: "write",
        value: binary("and", false, binary("==", builtin("read"), 1)),
      },
    ]).output,
    [false],
  );
});
test("list loops implement an actual sort for several unseen datasets in both languages", () => {
  const program: Program = [
    { type: "set", name: "werte", value: builtin("read") },
    {
      type: "for",
      name: "runde",
      start: 0,
      end: builtin("length", variable("werte")),
      body: [
        {
          type: "for",
          name: "i",
          start: 0,
          end: binary("-", builtin("length", variable("werte")), 1),
          body: [
            {
              type: "if",
              condition: binary(
                ">",
                builtin("item", variable("werte"), variable("i")),
                builtin(
                  "item",
                  variable("werte"),
                  binary("+", variable("i"), 1),
                ),
              ),
              then: [
                {
                  type: "set",
                  name: "temp",
                  value: builtin("item", variable("werte"), variable("i")),
                },
                {
                  type: "setItem",
                  name: "werte",
                  index: variable("i"),
                  value: builtin(
                    "item",
                    variable("werte"),
                    binary("+", variable("i"), 1),
                  ),
                },
                {
                  type: "setItem",
                  name: "werte",
                  index: binary("+", variable("i"), 1),
                  value: variable("temp"),
                },
              ],
              otherwise: [],
            },
          ],
        },
      ],
    },
    { type: "write", value: variable("werte") },
  ];
  const datasets = [[3, 1, 2], [], [4, -1, 4, 0], [1]];
  const task = fixture({
    cases: datasets.map((values, index) => ({
      id: `fall-${index}`,
      name: `Liste ${index}`,
      world: ["..."],
      start: { x: 0, z: 0, direction: 1 },
      goal: { x: 2, z: 0 },
      carrots: [],
      inputs: [values],
      expected: {
        position: false,
        output: [[...values].sort((a, b) => a - b)],
      },
    })),
    requirements: { types: ["for", "if", "setItem"] },
  });
  for (const lang of ["python", "javascript"] as const) {
    const evaluation = evaluateProgram(
      task,
      fromCode(toCode(program, lang), lang, task),
    );
    assert.equal(evaluation.status, "success", evaluation.message);
    assert.equal(evaluation.passed, 4);
  }
});
test("all worlds are independently reset and goal position, direction, visits, collection and output are checked", () => {
  const task = fixture({
    cases: [
      {
        id: "kurz",
        name: "Kurz",
        world: [".."],
        start: { x: 0, z: 0, direction: 1 },
        goal: { x: 1, z: 0 },
        carrots: [],
        initialVariables: { n: 1 },
        expected: { position: "start", direction: 1, output: [1] },
      },
      {
        id: "lang",
        name: "Lang",
        world: ["..."],
        start: { x: 0, z: 0, direction: 1 },
        goal: { x: 2, z: 0 },
        carrots: [],
        initialVariables: { n: 2 },
        expected: { position: false, output: [2] },
      },
    ],
  });
  const evaluation = evaluateProgram(task, [
    { type: "write", value: variable("n") },
  ]);
  assert.equal(evaluation.status, "success");
  assert.deepEqual(
    evaluation.results.map((r) => r.result.output),
    [[1], [2]],
  );
  assert.equal(taskForCase(task, 1).inputs?.length, 0);
  assert.throws(() => taskForCase(task, 5), /Testwelt/);
  const partial = evaluateProgram(task, [{ type: "write", value: 1 }]);
  assert.equal(partial.passed, 1);
  assert.equal(partial.results[1].result.error?.code, "goal");
  assert.equal(
    runProgram(fixture({ expected: { position: false, direction: 0 } }), [])
      .status,
    "error",
  );
  assert.equal(
    runProgram(
      fixture({ expected: { position: false, visited: [{ x: 1, z: 0 }] } }),
      [],
    ).status,
    "error",
  );
});
test("whole-tree validation rejects unavailable expressions and malformed unreachable branches", () => {
  assert.throws(
    () =>
      validateProgram([
        {
          type: "if",
          condition: "path",
          then: [],
          otherwise: [
            {
              type: "set",
              name: "x",
              value: { kind: "binary", op: "pow", left: 1, right: 2 },
            },
          ],
        },
      ]),
    /operation/i,
  );
  assert.throws(
    () =>
      validateProgram([
        {
          type: "if",
          condition: "path",
          then: [],
          otherwise: [{ type: "call", name: "fehlt", args: [] }],
        },
      ]),
    /„fehlt“ kenne ich nicht/,
  );
  for (const program of [
    [{ type: "write", value: [1] }],
    [{ type: "write", value: binary("+", 1, 2) }],
    [{ type: "write", value: binary("==", 1, 2) }],
    [{ type: "write", value: builtin("read") }],
  ] as Program[])
    assert.throws(
      () => validateProgram(program, fixture({ available: ["write"] })),
      /gibt es in dieser Aufgabe noch nicht/,
    );
  assert.throws(
    () => validateProgram([{ type: "set", name: "__proto__", value: 1 }]),
    /eigenen Namen/,
  );
  assert.throws(
    () =>
      fromCode('if (true) { write(1); } else { fetch("x"); }', "javascript"),
    /Zeile 1/,
  );
});
test("zero loops, dead branches and uncalled functions cannot satisfy construction requirements", () => {
  const task = fixture({
    requirements: {
      types: ["repeat", "if", "define"],
      minFunctions: 1,
      parameter: true,
      nested: true,
    },
  });
  const dummy: Program = [
    { type: "repeat", count: 0, body: [{ type: "write", value: 1 }] },
    {
      type: "if",
      condition: false,
      then: [{ type: "write", value: 2 }],
      otherwise: [],
    },
    {
      type: "define",
      name: "leer",
      params: ["n"],
      body: [{ type: "write", value: variable("n") }],
    },
  ];
  const result = evaluateProgram(task, dummy);
  assert.equal(result.status, "error");
  assert.equal(result.requirements.length, 6);
  const meaningful: Program = [
    {
      type: "define",
      name: "zeigen",
      params: ["n"],
      body: [
        {
          type: "repeat",
          count: 2,
          body: [
            {
              type: "repeat",
              count: 2,
              body: [
                {
                  type: "if",
                  condition: true,
                  then: [{ type: "write", value: variable("n") }],
                  otherwise: [],
                },
              ],
            },
          ],
        },
      ],
    },
    { type: "call", name: "zeigen", args: [1] },
  ];
  assert.equal(
    evaluateProgram(
      { ...task, expected: { position: false, output: [1, 1, 1, 1] } },
      meaningful,
    ).status,
    "success",
  );
});
test("finite numeric values, loop bounds, action count and runaway expression/list growth are bounded", () => {
  assert.equal(
    runProgram(fixture(), [
      { type: "for", name: "i", start: 0, end: 3, step: 0, body: [] },
    ]).error?.code,
    "for_step",
  );
  assert.equal(
    runProgram(fixture(), [{ type: "while", condition: true, body: [] }]).error
      ?.code,
    "execution_limit",
  );
  assert.equal(
    runProgram(fixture(), [{ type: "write", value: binary("*", 1e308, 1e308) }])
      .error?.code,
    "arithmetic",
  );
  const growth: Program = [
    { type: "set", name: "werte", value: [1] },
    {
      type: "repeat",
      count: 30,
      body: [{ type: "append", name: "werte", value: variable("werte") }],
    },
  ];
  assert.equal(runProgram(fixture(), growth).error?.code, "value_limit");
  assert.equal(
    runProgram(fixture({ requirements: { maxActions: 0 } }), [
      { type: "right" },
    ]).error?.code,
    "goal",
  );
});
test("source edit and command requirements count written code, not repetitions or ID changes", () => {
  const starter: Program = [
    { type: "repeat", count: 2, body: [{ type: "right" }], id: "original" },
  ];
  const task = fixture({
    starter,
    requirements: { commands: { right: 1 }, editLimit: 1 },
  });
  assert.equal(
    evaluateProgram(task, [
      { type: "repeat", count: 3, body: [{ type: "right" }], id: "new" },
    ]).status,
    "success",
  );
  assert.equal(
    evaluateProgram(task, [
      { type: "repeat", count: 3, body: [{ type: "left" }] },
    ]).requirements.length,
    2,
  );
});
test("completion of output is chronological and per-beet collection is exact", () => {
  const task = fixture({
    world: ["..."],
    carrots: [{ x: 1, z: 0 }],
    expected: {
      position: false,
      output: ["Fertig"],
      collectedPoints: [{ x: 1, z: 0 }],
    },
    requirements: { outputAfterCollection: true },
  });
  assert.equal(
    runProgram(task, [
      { type: "write", value: "Fertig" },
      { type: "collect" },
    ]).error?.code,
    "output_timing",
  );
  assert.equal(
    runProgram(task, [
      { type: "collect" },
      { type: "write", value: "Fertig" },
    ]).status,
    "success",
  );
  const mismatch = runProgram(
    {
      ...task,
      requirements: undefined,
      expected: { position: false, collectedPoints: [{ x: 2, z: 0 }] },
    },
    [{ type: "collect" }],
  );
  assert.equal(mismatch.status, "error");
});
test("source strings containing #, quoted delimiters and escaping roundtrip without altering comments", () => {
  for (const text of ["#Karotte", '"Hallo"', "a\\b", "Zeile\nweiter", "a\tb"])
    checkBoth(
      [{ type: "write", value: text }],
      fixture({ expected: { position: false, output: [text] } }),
    );
});

test("course rubric rejects unused parameter assignments and 1-by-1 nesting disguises", async () => {
  const { tasks } = await import("../../src/course/tasks.ts");
  const parameterTask = tasks.find((task) => task.id === "gehe-mit-parameter")!;
  const route: Program = [
    { type: "repeat", count: 2, body: [{ type: "move" }] },
    { type: "left" },
    { type: "repeat", count: 4, body: [{ type: "move" }] },
    { type: "right" },
    { type: "move" },
  ];
  const fake: Program = [
    {
      type: "define",
      name: "gehe",
      params: ["n"],
      body: [{ type: "set", name: "attrappe", value: variable("n") }],
    },
    { type: "call", name: "gehe", args: [1] },
    ...route,
  ];
  const fakeResult = evaluateProgram(parameterTask, fake);
  assert.equal(fakeResult.passed, fakeResult.total);
  assert.equal(fakeResult.status, "error");
  assert.ok(
    fakeResult.requirements.some((message) =>
      message.includes("Funktionsparameter"),
    ),
  );
  const zeroDependency: Program = [
    {
      type: "define",
      name: "gehe",
      params: ["n"],
      body: [
        { type: "repeat", count: 1, body: [{ type: "move" }] },
        { type: "set", name: "attrappe", value: binary("*", variable("n"), 0) },
      ],
    },
    { type: "call", name: "gehe", args: [1] },
    { type: "move" },
    { type: "left" },
    { type: "repeat", count: 4, body: [{ type: "move" }] },
    { type: "right" },
    { type: "move" },
  ];
  assert.equal(evaluateProgram(parameterTask, zeroDependency).status, "error");
  const unroll = (program: Program): Program =>
    program.flatMap((node) =>
      node.type === "repeat" && typeof node.count === "number"
        ? Array.from({ length: node.count }, () => unroll(node.body)).flat()
        : [node],
    );
  const nestedTask = fixture({
    requirements: { nested: true },
    expected: { position: false, output: [1, 2, 3, 4] },
  });
  const flat: Program = Array.from({ length: 4 }, (_, i) => ({
    type: "write",
    value: i + 1,
  }));
  const disguised: Program = [
    { type: "repeat", count: 1, body: [{ type: "repeat", count: 1, body: [flat[0]] }] },
    ...flat.slice(1),
  ];
  const result = evaluateProgram(nestedTask, disguised);
  assert.equal(result.passed, result.total);
  assert.equal(result.status, "error");
  assert.ok(result.requirements.some((message) => message.includes("Schleife in eine andere")));
});

test("actual parameter-driven output counts; overwriting it or reading it in dead branches does not", () => {
  const task = fixture({
    expected: { position: false, output: [3] },
    requirements: { parameter: true, minFunctions: 1 },
  });
  const make = (body: Program): Program => [
    { type: "define", name: "ausgeben", params: ["n"], body },
    { type: "call", name: "ausgeben", args: [3] },
  ];
  assert.equal(
    evaluateProgram(
      task,
      make([
        { type: "set", name: "temp", value: variable("n") },
        { type: "write", value: variable("temp") },
      ]),
    ).status,
    "success",
  );
  assert.equal(
    evaluateProgram(
      task,
      make([
        { type: "set", name: "temp", value: variable("n") },
        { type: "set", name: "temp", value: 3 },
        { type: "write", value: variable("temp") },
      ]),
    ).status,
    "error",
  );
  assert.equal(
    evaluateProgram(
      task,
      make([
        {
          type: "if",
          condition: false,
          then: [{ type: "write", value: variable("n") }],
          otherwise: [],
        },
        { type: "write", value: 3 },
      ]),
    ).status,
    "error",
  );
  assert.equal(
    evaluateProgram(
      task,
      make([
        { type: "write", value: binary("+", 3, binary("*", variable("n"), 0)) },
      ]),
    ).status,
    "error",
  );
});

test("nested source loops must contribute to the goal rather than perform an extra closed dance", async () => {
  const flatten = (program: Program): Program =>
    program.flatMap((node) =>
      node.type === "repeat" && typeof node.count === "number"
        ? Array.from({ length: node.count }, () => flatten(node.body)).flat()
        : [node],
    );
  const nestedTask = fixture({
    requirements: { nested: true },
    expected: { position: false, output: [1, 1, 1, 1] },
  });
  const disguise: Program = [
    { type: "repeat", count: 2, body: [{ type: "repeat", count: 2, body: [{ type: "left" }] }] },
    ...Array.from({ length: 4 }, () => ({ type: "write", value: 1 }) as const),
  ];
  const result = evaluateProgram(nestedTask, disguise);
  assert.equal(result.status, "error");
  const data = fixture({
    expected: { position: false, output: [1, 1, 1, 1] },
    requirements: { nested: true },
  });
  assert.equal(
    evaluateProgram(data, [
      {
        type: "repeat",
        count: 2,
        body: [
          { type: "repeat", count: 2, body: [{ type: "write", value: 1 }] },
        ],
      },
    ]).status,
    "success",
  );
});
