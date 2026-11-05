import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Tests prüfen Meldungen und Namen in der englischen Befehlssprache; die deutsche prüft command-language.test.ts.
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { fromCode, toCode } from "../../src/course/code.ts";
import { tasks } from "../../src/course/tasks.ts";
import { runProgram } from "../../src/course/engine.ts";

const task = tasks.find((item) => item.id === "nur-wenn-vorhanden")!;

test("hints: unused counters count as plain repetition before the counting loop", () => {
  for (const [source, language] of [
    ["for i in range(4):\n    move()", "python"],
    ["for (let k = 0; k < 4; k++) { move(); }", "javascript"],
  ] as const)
    assert.equal(fromCode(source, language, task)[0].type, "repeat", source);
});

test("hints: common beginner slips get targeted messages", () => {
  const cases: [string, "python" | "javascript", RegExp][] = [
    [
      "if (frontClear()) { move(); } else if (atGoal()) { move(); }",
      "javascript",
      /„else if“ gibt es hier nicht/,
    ],
    ["anzahl++;", "javascript", /anzahl \+= 1/],
    ["console.log(1);", "javascript", /write/],
    [
      "if front_clear:\n    move()",
      "python",
      /braucht Klammern: front_clear\(\)/,
    ],
  ];
  for (const [source, language, message] of cases)
    assert.throws(() => fromCode(source, language, task), message, source);
});

const byId = (id: string) => tasks.find((item) => item.id === id)!;

test("hints: misspelt sensors and commands suggest the right name per language", () => {
  const goal = byId("bis-zum-ziel");
  for (const [source, language, message] of [
    ["while not atgoal():\n    move()", "python", /Meinst du at_goal\(\)\?/],
    ["while not atGoal():\n    move()", "python", /Meinst du at_goal\(\)\?/],
    ["while (!at_goal()) { move(); }", "javascript", /Meinst du atGoal\(\)\?/],
    ["mvoe()", "python", /Meinst du move\(\)\?/],
  ] as const)
    assert.throws(() => fromCode(source, language, goal), message, source);
});

test("hints: counting down works with -= and gets the right hint for --", () => {
  const budget = byId("garten-nur-mit-budget");
  assert.deepEqual(fromCode("wasser -= 2", "python", budget)[0], {
    type: "change",
    name: "wasser",
    value: -2,
    id: "line:1",
  });
  assert.equal(
    fromCode("wasser -= 1;", "javascript", budget)[0].type,
    "change",
  );
  assert.throws(
    () => fromCode("wasser--;", "javascript", budget),
    /wasser \+= -1/,
  );
  assert.throws(() => fromCode("wasser--", "python", budget), /wasser \+= -1/);
});

test("hints: syntax slips in Python and JavaScript name the actual mistake", () => {
  const cases: [string, "python" | "javascript", string, RegExp][] = [
    ["move", "python", "erste-schritte", /Klammern: move\(\)/],
    ["move();", "python", "erste-schritte", /kein Semikolon/],
    ["move() move()", "python", "erste-schritte", /Pro Zeile steht ein Befehl/],
    [
      "If at_goal():\n    move()",
      "python",
      "bis-zum-ziel",
      /schreibst du klein/,
    ],
    [
      "while not at_goal() && front_clear():\n    move()",
      "python",
      "bis-zum-ziel",
      /UND: and/,
    ],
    [
      "while (not atGoal()) { move(); }",
      "javascript",
      "bis-zum-ziel",
      /! statt not/,
    ],
    [
      "function beet {\n move();\n}",
      "javascript",
      "gartenmodul",
      /runde Klammern/,
    ],
    [
      "move();\nif (true) {\n",
      "javascript",
      "erste-schritte",
      /Zeile 2: Es fehlt eine schließende Klammer/,
    ],
    ["const x = 0;", "javascript", "garten-nur-mit-budget", /schreibe let/],
    [
      "for i in range(1,5):\n    move()",
      "python",
      "beet-reihen",
      /wiederhole … mal/,
    ],
  ];
  for (const [source, language, id, message] of cases)
    assert.throws(() => fromCode(source, language, byId(id)), message, source);
});

test("documents: SQL and automaton errors name no line", () => {
  for (const [source, language] of [
    ["", "sql"],
    ["{kaputt", "automaton"],
    ["{}", "automaton"],
  ] as const)
    assert.throws(
      () => fromCode(source, language),
      (error: Error) => !/Zeile/.test(error.message),
      source,
    );
});

test("documents: a long automaton is not cut by the text size limit", () => {
  const states = Array.from({ length: 30 }, (_, i) => ({
    id: `s${i}`,
    name: `zustand${i}`,
    x: i * 40,
    y: 100,
  }));
  const source = JSON.stringify({
    kind: "dea",
    states,
    start: "s0",
    accepting: ["s0"],
    transitions: [],
  });
  assert.ok(source.length > 1000);
  assert.equal(fromCode(source, "automaton")[0].type, "do");
});

test("hints: round 5 – counting down with expressions, brackets, own names", () => {
  const budget = byId("garten-nur-mit-budget");
  assert.equal(
    fromCode("wasser = 9\nwasser -= 1 + 1", "python", budget)[1].type,
    "change",
  );
  const cases: [string, "python" | "javascript", string, RegExp][] = [
    [
      "while not finished():\n    move()",
      "python",
      "bis-zum-ziel",
      /„finished“ kenne ich nicht/,
    ],
    [
      "move();\nif (true) {\n  move();",
      "javascript",
      "nur-wenn-vorhanden",
      /Zeile 2: Es fehlt eine schließende Klammer/,
    ],
    ["write(1))", "python", "garten-nur-mit-budget", /Klammern passen nicht/],
    ["write(1 2)", "python", "garten-nur-mit-budget", /fehlt ein Komma/],
    ["x = 1; y = 2", "python", "garten-nur-mit-budget", /Pro Zeile/],
    [
      "while (at_goal()) {\n    move()",
      "python",
      "bis-zum-ziel",
      /keine geschweiften Klammern/,
    ],
    [
      "def kosten():\n    move()\nkosen()",
      "python",
      "gartenmodul",
      /Meinst du kosten\(\)/,
    ],
  ];
  for (const [source, language, id, message] of cases)
    assert.throws(() => fromCode(source, language, byId(id)), message, source);
});

test("hints: round 6 – list fields change in place, multi-line Python, standard functions", () => {
  const values = byId("liste-haeufigkeiten");
  for (const [source, language] of [
    ["w = [1, 2]\nw[0] += 5\nw[1] -= 1\nwrite(w)", "python"],
    ["let w = [1, 2];\nw[0] += 5;\nw[1] -= 1;\nwrite(w);", "javascript"],
  ] as const)
    assert.deepEqual(
      runProgram(values, fromCode(source, language, values)).output,
      [[6, 1]],
      source,
    );
  assert.deepEqual(
    runProgram(
      values,
      fromCode("x = (1 +\n     2)\nwrite(x -\n      1)", "python", values),
    ).output,
    [2],
  );
  const cases: [string, "python" | "javascript", RegExp][] = [
    ["x = 2\nx *= 2", "python", /x = x \* 2/],
    ["write(sum([1, 2]))", "python", /Summe bildest du selbst/],
    ["alert(1);", "javascript", /write/],
    ["let x = 3;\nlet x = 4;", "javascript", /schon mit let angelegt/],
    ["move();\n}}", "javascript", /zu viel/],
    ["write(3 ** 2)", "python", /Potenzen/],
  ];
  for (const [source, language, message] of cases)
    assert.throws(() => fromCode(source, language, values), message, source);
});

test("hints: round 7 – comments in continued lines, write typos, in-place list code", () => {
  const values = byId("liste-haeufigkeiten");
  const program = fromCode(
    "w = [1, # eins\n     2]\nw[0] += 5\nwrite(w)",
    "python",
    values,
  );
  assert.deepEqual(runProgram(values, program).output, [[6, 2]]);
  assert.match(toCode(program, "python"), /w\[0\] \+= 5/);
  assert.match(toCode(program, "javascript"), /w\[0\] \+= 5;/);
  for (const source of ["wite(1)", "Write(1)", "rite(1)"])
    assert.throws(
      () => fromCode(source, "python", values),
      /Meinst du write\(\)/,
    );
});
