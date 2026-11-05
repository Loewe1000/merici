import test from "node:test";
import assert from "node:assert/strict";
import { fromCode, toCode } from "../../src/course/code.ts";
import { runProgram, type Task } from "../../src/course/engine.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { tasks } from "../../src/course/tasks.ts";

const base = tasks.find((item) => item.id === "alle-werte")!;
const task: Task = {
  ...base,
  available: [
    ...new Set([
      ...base.available,
      "set", "change", "math", "logic", "if", "for", "define", "call",
      "return", "write", "lists", "length", "item", "move",
    ]),
  ],
  requirements: undefined,
  expected: {},
};
const outputs = (source: string) => {
  const program = fromCode(source, "python", task);
  return [
    program,
    fromCode(toCode(program, "javascript"), "javascript", task),
    programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(program)))),
  ].map((item) => {
    const state = runProgram(task, item);
    return { status: state.status, output: state.output, message: state.message };
  });
};

test("return: results, recursion and early exit agree in Python, JavaScript and blocks", () => {
  const cases: [string, unknown[]][] = [
    ["def quadrat(x):\n    return x * x\nwrite(quadrat(3) + quadrat(4))", [25]],
    ["def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\nwrite(fib(10))", [55]],
    ["def maximum(liste):\n    m = liste[0]\n    for i in range(1, length(liste)):\n        if liste[i] > m:\n            m = liste[i]\n    return m\nwrite(maximum([3, 9, 2]))", [9]],
    ["def f(n):\n    for i in range(10):\n        if i == n:\n            return i * 10\n    return -1\nwrite(f(4))\nwrite(f(20))", [40, -1]],
    ["def g(n):\n    if n > 2:\n        return\n    write(n)\ng(1)\ng(5)", [1]],
  ];
  for (const [source, expected] of cases)
    for (const result of outputs(source)) {
      assert.equal(result.status, "success", `${source}: ${result.message}`);
      assert.deepEqual(result.output, expected, source);
    }
});

test("return: functions in expressions may not cause effects and must return a value", () => {
  for (const result of outputs("def f():\n    move()\n    return 1\nx = f()"))
    assert.match(result.message, /darf nur rechnen und Sensoren lesen/);
  for (const result of outputs("def f(n):\n    if n > 0:\n        return 1\nwrite(f(-1))"))
    assert.match(result.message, /kein Ergebnis zurückgegeben/);
  assert.throws(() => fromCode("def f():\n    write(1)\nx = f()", "python", task), /liefert kein Ergebnis/);
  assert.throws(() => fromCode("return 3", "python", task), /nur innerhalb einer eigenen Funktion/);
  assert.throws(() => fromCode("write(g(3))", "python", task), /„g“ kenne ich nicht/);
});

test("return: only available where the lesson unlocks it", () => {
  const locked = { ...task, available: task.available.filter((item) => item !== "return") };
  assert.throws(
    () => fromCode("def q(x):\n    return x\nwrite(q(2))", "python", locked),
    /gibt es in dieser Aufgabe noch nicht/,
  );
});
