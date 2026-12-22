import test from "node:test";
import assert from "node:assert/strict";
import {
  addState, clearCell, edgeGeometry, groupEdges, initialDef, loopSide, normalizeDef, parseValue, readSetup,
  removeState, renameState, setCell, setStart, setTransition, toggleAccepting, removeTransition, pushHistory,
} from "../../src/ui/course/universes/automatonModel.ts";

const dea = readSetup({ kind: "dea", alphabet: "ab" });

test("setup is read defensively", () => {
  assert.deepEqual(dea.alphabet, ["a", "b"]);
  assert.equal(readSetup(undefined).kind, "dea");
  assert.deepEqual(readSetup({ kind: "mealy", outputs: ["x", "y"] }).outputs, ["x", "y"]);
  assert.deepEqual(readSetup({ kind: "keller" }).stackAlphabet, ["A"]);
  assert.equal(readSetup({ kind: "keller" }).startStack, "#");
});

test("empty or invalid value starts with z0, given wins", () => {
  for (const text of ["", "{", "[]", '{"states":[]}']) {
    const r = parseValue(text, dea);
    assert.equal(r.valid, false);
    assert.equal(r.def.states[0].name, "z0");
    assert.equal(r.def.start, "z0");
  }
  const given = readSetup({ kind: "dea", given: { kind: "dea", start: "q", states: [{ id: "q", name: "q", x: 1, y: 2 }], transitions: [] } });
  assert.equal(parseValue("", given).def.start, "q");
});

test("normalize drops dangling and duplicate transitions, fixes start", () => {
  const def = normalizeDef(
    {
      states: [{ id: "a", name: "A", x: -5, y: 9999 }, { id: "b" }],
      start: "zzz",
      transitions: [
        { from: "a", to: "b", read: "x" },
        { from: "a", to: "a", read: "x" },
        { from: "a", to: "nope", read: "y" },
        { from: "b", to: "a", read: "" },
      ],
    },
    "dea",
  )!;
  assert.equal(def.start, "a");
  assert.equal(def.transitions.length, 1);
  assert.ok(def.states[0].x >= 0 && def.states[0].y <= 600);
});

test("add, rename, start, accepting, remove", () => {
  let def = initialDef("dea");
  const added = addState(def);
  def = added.def;
  assert.equal(added.id, "z1");
  assert.equal(def.states.length, 2);
  assert.equal(renameState(def, "z1", "z0"), null);
  assert.equal(renameState(def, "z1", "  "), null);
  def = renameState(def, "z1", "offen")!;
  assert.equal(def.states[1].name, "offen");
  def = toggleAccepting(def, "z1");
  assert.equal(def.states[1].accepting, true);
  def = toggleAccepting(def, "z1");
  assert.equal(def.states[1].accepting, undefined);
  def = setStart(def, "z1");
  def = setTransition(def, { from: "z0", to: "z1", read: "a" });
  def = setTransition(def, { from: "z1", to: "z0", read: "b" });
  def = removeState(def, "z1");
  assert.equal(def.start, "z0");
  assert.equal(def.transitions.length, 0);
  assert.equal(removeState(def, "z0"), def);
});

test("DEA transitions are deterministic; cells can be set and cleared", () => {
  let def = addState(initialDef("dea")).def;
  def = setTransition(def, { from: "z0", to: "z1", read: "a" });
  def = setTransition(def, { from: "z0", to: "z0", read: "a" });
  assert.equal(def.transitions.length, 1);
  assert.equal(def.transitions[0].to, "z0");
  def = setCell(def, "z0", "b", { to: "z1" });
  assert.equal(def.transitions.length, 2);
  def = setCell(def, "z0", "b", { to: "" });
  assert.equal(def.transitions.length, 1);
  def = clearCell(def, "z0", "a");
  assert.equal(def.transitions.length, 0);
});

test("Mealy keeps outputs, Keller allows several transitions per symbol", () => {
  let m = addState(initialDef("mealy")).def;
  m = setCell(m, "z0", "a", { to: "z1" }, "0");
  m = setCell(m, "z0", "a", { output: "1" });
  assert.equal(m.transitions[0].output, "1");
  assert.equal(m.states.some((s) => s.accepting), false);

  let k = initialDef("keller");
  k = setTransition(k, { from: "z0", to: "z0", read: "(", pop: "", push: "A" });
  k = setTransition(k, { from: "z0", to: "z0", read: "(", pop: "A", push: "AA" });
  k = setTransition(k, { from: "z0", to: "z0", read: "(", pop: "A", push: "AA" });
  assert.equal(k.transitions.length, 2);
  k = removeTransition(k, k.transitions[0]);
  assert.equal(k.transitions.length, 1);
});

test("edges group symbols and keep the input unchanged", () => {
  let def = addState(initialDef("dea")).def;
  const frozen = JSON.stringify(def);
  def = setTransition(def, { from: "z0", to: "z1", read: "a" });
  def = setTransition(def, { from: "z0", to: "z1", read: "b" });
  assert.notEqual(JSON.stringify(def), frozen);
  const edges = groupEdges(def);
  assert.equal(edges.length, 1);
  assert.deepEqual(edges[0].lines, ["a, b"]);
  const geo = edgeGeometry({ x: 0, y: 0 }, { x: 200, y: 0 }, false, false);
  assert.ok(geo.d.startsWith("M "));
  assert.ok(edgeGeometry({ x: 100, y: 100 }, { x: 100, y: 100 }, true, false).labelY < 100);
});

test("a loop moves away from arrows that arrive from above", () => {
  const at = { x: 500, y: 300 };
  assert.equal(loopSide(at, []), "top");
  assert.equal(loopSide(at, [{ x: 0, y: -1 }]), "bottom");
  assert.equal(loopSide(at, [{ x: 0, y: -1 }], [{ x: 500, y: 430 }]), "right");
  const below = edgeGeometry(at, at, true, false, 34, [], 0.5, 1, 1, "bottom");
  assert.ok(below.labelY > at.y && below.apex.y > at.y);
});

test("history is bounded", () => {
  let stack: number[] = [];
  for (let i = 0; i < 150; i++) stack = pushHistory(stack, i);
  assert.equal(stack.length, 100);
  assert.equal(stack[99], 149);
});

test("verdicts follow the world's ok flag and the expectation", async () => {
  const { verdictOf } = await import("../../src/ui/course/universes/automat3d.ts");
  const run = { word: "ab", steps: [], accepted: true, expectedAccepted: false };
  assert.equal(verdictOf(run, "dea").state, "wrong");
  assert.equal(verdictOf({ ...run, expectedAccepted: true }, "dea").state, "ok");
  assert.equal(verdictOf({ word: "a", steps: [], stuck: true, expectedAccepted: false }, "dea").state, "stuck");
  assert.equal(verdictOf({ word: "a", steps: [], stuck: true, expectedAccepted: false, ok: true }, "dea").state, "ok");
  assert.equal(verdictOf({ ...run, extra: true }, "dea").state, "plain");
  assert.equal(verdictOf({ word: "a", steps: [], output: "0,1", expectedOutput: "0,1" }, "mealy").state, "ok");
});
