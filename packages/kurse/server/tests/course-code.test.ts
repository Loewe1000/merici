import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Tests prüfen Meldungen und Namen in der englischen Befehlssprache; die deutsche prüft command-language.test.ts.
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { fromCode, toCode, type Language } from "../../src/course/code.ts";
import { runProgram, type Program } from "../../src/course/engine.ts";
import { legacyTasks as tasks } from "../../src/course/tasks.ts";

function withoutSourceIds(program: Program): unknown[] {
  return program.map((node) => {
    const { id: _id, ...rest } = node;
    if (node.type === "repeat")
      return { ...rest, body: withoutSourceIds(node.body) };
    if (node.type === "if")
      return {
        ...rest,
        then: withoutSourceIds(node.then),
        otherwise: withoutSourceIds(node.otherwise),
      };
    if (node.type === "while")
      return {
        ...rest,
        negate: !!node.negate,
        body: withoutSourceIds(node.body),
      };
    return rest;
  });
}

for (const language of ["javascript", "python"] as const) {
  test(`${language}: every task solution survives text roundtrip and server simulation`, () => {
    for (const task of tasks) {
      const text = toCode(task.solution, language);
      const parsed = fromCode(text, language);
      assert.deepEqual(
        withoutSourceIds(parsed),
        withoutSourceIds(task.solution),
        `${task.id} AST`,
      );
      const state = runProgram(task, parsed);
      assert.equal(state.status, "success", `${task.id}: ${state.message}`);
      assert.equal(state.steps, task.optimalSteps);
      assert.deepEqual(
        state.collected,
        runProgram(task, task.solution).collected,
      );
    }
  });

  test(`${language}: zero iterations and empty bodies preserve structure`, () => {
    const program: Program = [
      { type: "repeat", count: 0, body: [{ type: "move" }] },
      { type: "repeat", count: 3, body: [] },
      {
        type: "if",
        condition: "carrot",
        then: [],
        otherwise: [{ type: "left" }],
      },
      { type: "while", condition: "carrot", body: [] },
    ];
    assert.deepEqual(
      withoutSourceIds(fromCode(toCode(program, language), language)),
      withoutSourceIds(program),
    );
    assert.deepEqual(fromCode("", language), []);
  });

  test(`${language}: source length and repeat limits are enforced`, () => {
    assert.throws(() => fromCode(" ".repeat(50001), language), /50.000/);
    const program: Program = [
      { type: "repeat", count: 101, body: [{ type: "move" }] },
    ];
    assert.throws(
      () => fromCode(toCode(program, language), language),
      /zwischen 0 und 100/,
    );
  });
}

test("JavaScript rejects arbitrary executable constructs and unrecognized input", () => {
  const rejected = [
    'eval("move()")',
    'Function("move()")()',
    'import x from "module";',
    'import("module")',
    "const x = 1;",
    "window.move()",
    "nutrotto.move()",
    "move.call(null)",
    'move["call"]()',
    "move(1)",
    "move(...[])",
    "unknown()",
    'move(); fetch("https://example.com")',
    "if (frontClear(1)) { move(); }",
    "if (window.frontClear()) { move(); }",
    "if (onCarrot()) move();",
    "if (frontClear()) { move(); } else if (atGoal()) { left(); }",
    "try {move()} catch (e) {}",
    "move() + right()",
    "move() && right()",
    "for (let i = 0; i < 3; i++) { return; }",
    "if (constructor()) { move(); }",
    "while (__proto__()) { move(); }",
    "if (toString()) { move(); }",
  ];
  for (const source of rejected)
    assert.throws(() => fromCode(source, "javascript"), source);
});

test("JavaScript preserves legacy fixed repeats and rejects malformed counting loops", () => {
  const valid = [
    "for (let i = 0; i < 3; i++) { move(); }",
    "for (let i = 0; i < 3; ++i) { move(); }",
  ];
  const canonical = [{ type: "repeat", count: 3, body: [{ type: "move" }] }];
  for (const source of valid)
    assert.deepEqual(
      withoutSourceIds(fromCode(source, "javascript")),
      canonical,
    );
  const rejected = [
    "for (let i = 0; i <= 3; i++) { move(); }",
    "for (let i = 0; i < 3; i--) { move(); }",
    "for (let i = 0; i < 3; j++) { move(); }",
    "for (let i = 0; j < 3; i++) { move(); }",
    "for (let i = 0, j = 0; i < 3; i++) { move(); }",
    "for (var i = 0; i < 3; i++) { move(); }",
    "for (;;) { move(); }",
    "for (let i = 0; i < 3; i++) move();",
  ];
  for (const source of rejected)
    assert.throws(() => fromCode(source, "javascript"), source);
});

test("Python rejects imports, execution, property access, arguments and trailing text", () => {
  const rejected = [
    'exec("move()")',
    'eval("move()")',
    "import os",
    "from os import system",
    "world.move()",
    "move(1)",
    "move(*[])",
    "unknown()",
    "move(); right()",
    "move() trailing",
    "for _ in range(1, 3):\n    move()",
    "if front_clear(1):\n    move()",
    "pass",
  ];
  for (const source of rejected)
    assert.throws(() => fromCode(source, "python"), source);
});

test("Python rejects malformed indentation and incorrectly attached else blocks", () => {
  const rejected = [
    "    move()",
    "if front_clear():\n  move()",
    "if front_clear():\n        move()",
    "if front_clear():\n\tmove()",
    "if front_clear():\nmove()",
    "if front_clear():",
    "else:\n    move()",
    "for _ in range(2):\n    move()\nelse:\n    right()",
    "if front_clear():\n    move()\n    else:\n        right()",
    "if front_clear():\n    move()\nelse:\n    right()\nelse:\n    left()",
    "if front_clear():\n    move()\nright()\nelse:\n    left()",
  ];
  for (const source of rejected)
    assert.throws(() => fromCode(source, "python"), /Zeile/, source);
});

test("both languages preserve nested branch association and while negation", () => {
  const program: Program = [
    {
      type: "repeat",
      count: 2,
      body: [
        {
          type: "if",
          condition: "path",
          then: [
            {
              type: "if",
              condition: "carrot",
              then: [{ type: "collect" }],
              otherwise: [{ type: "move" }],
            },
          ],
          otherwise: [{ type: "right" }],
        },
        {
          type: "while",
          condition: "goal",
          negate: true,
          body: [{ type: "move" }],
        },
      ],
    },
  ];
  for (const language of ["javascript", "python"] as Language[]) {
    assert.deepEqual(
      withoutSourceIds(fromCode(toCode(program, language), language)),
      withoutSourceIds(program),
    );
  }
});

test("both languages report physical source lines, including comments and blank lines", () => {
  assert.throws(
    () => fromCode("// comment\n\nmove();\nunknown();", "javascript"),
    /Zeile 4:/,
  );
  assert.throws(
    () => fromCode("# comment\n\nmove()\nunknown()", "python"),
    /Zeile 4:/,
  );
  assert.throws(
    () => fromCode("move();\nif (frontClear()) {", "javascript"),
    /Zeile 2:/,
  );
  const js = fromCode("// comment\n\nmove();\nleft();", "javascript");
  const python = fromCode(
    "# comment\n\nmove() # inline comment\nleft()",
    "python",
  );
  assert.deepEqual(
    js.map((node) => node.id),
    ["line:3", "line:4"],
  );
  assert.deepEqual(
    python.map((node) => node.id),
    ["line:3", "line:4"],
  );
});

test("inherited JavaScript property names fail as unknown conditions with their source line", () => {
  for (const name of [
    "constructor",
    "toString",
    "__proto__",
    "hasOwnProperty",
  ]) {
    assert.throws(
      () => fromCode(`\nif (${name}()) { move(); }`, "javascript"),
      /Zeile 2:.*frontClear/,
    );
    assert.throws(
      () => fromCode(`\nwhile (${name}()) { move(); }`, "javascript"),
      /Zeile 2:.*frontClear/,
    );
  }
});

test("Python range rejects leading-zero literals and still accepts zero iterations", () => {
  for (const count of ["01", "00", "003"]) {
    assert.throws(
      () => fromCode(`\nfor _ in range(${count}):\n    move()`, "python"),
      /Zeile 2:/,
    );
  }
  assert.deepEqual(
    withoutSourceIds(fromCode("for _ in range(0):\n    move()", "python")),
    [{ type: "repeat", count: 0, body: [{ type: "move" }] }],
  );
});

test("Python missing else bodies report the else header line", () => {
  assert.throws(
    () => fromCode("if front_clear():\n    move()\nelse:", "python"),
    /Zeile 3:/,
  );
  assert.throws(
    () => fromCode("if front_clear():\n    move()\nelse:\nright()", "python"),
    /Zeile 3:/,
  );
});

test("new concepts remain forbidden in beginner lessons even inside unreachable branches", () => {
  for (const source of [
    "let x = 1;",
    "function hello() { move(); }",
    "if (false) {write(1);}",
    "for (let i=1; i<3; i++){move();}",
  ])
    assert.throws(
      () => fromCode(source, "javascript", tasks[0]),
      /gibt es in dieser Aufgabe noch nicht/,
    );
  for (const source of [
    "x = 1",
    "def hello():\n    move()",
    "if False:\n    write(1)",
    "for i in range(3):\n    move()",
  ])
    assert.throws(
      () => fromCode(source, "python", tasks[0]),
      /gibt es in dieser Aufgabe noch nicht/,
    );
});
