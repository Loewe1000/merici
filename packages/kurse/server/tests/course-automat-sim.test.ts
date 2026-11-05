import test from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGES,
  STACK_LIMIT,
  accepts,
  checkAutomaton,
  findDifference,
  minimalStates,
  outputOf,
  parseAutomaton,
  sampleMember,
  simulate,
  wordsUpTo,
  type AutomatonContext,
} from "../../src/course/universes/automatSim.ts";
import type { AutomatonDef } from "../../src/course/universes/automatTypes.ts";
import { automatReferences as R } from "../../src/course/universes/automatTasks.ts";

const dea = (
  accepting: string[],
  edges: [string, string, string][],
  start = "a",
): AutomatonDef => ({
  kind: "dea",
  states: [
    ...new Set([start, ...edges.flatMap(([f, , t]) => [f, t]), ...accepting]),
  ].map((id) => ({
    id,
    name: id,
    x: 0,
    y: 0,
    ...(accepting.includes(id) ? { accepting: true } : {}),
  })),
  start,
  transitions: edges.map(([from, read, to]) => ({ from, read, to })),
});
const ctx = (
  kind: AutomatonContext["kind"],
  alphabet: string[],
  extra: Partial<AutomatonContext> = {},
) => ({
  kind,
  alphabet,
  ...extra,
});

test("DEA: missing transition sticks and rejects, steps are recorded", () => {
  const def = R.codeschloss;
  assert.equal(accepts(def, "271"), true);
  const stuck = simulate(def, "2711");
  assert.equal(stuck.stuck, true);
  assert.equal(stuck.accepted, undefined);
  assert.equal(stuck.position, 3);
  assert.deepEqual(
    stuck.steps.map((s) => s.state),
    ["z0", "z1", "z2", "z3"],
  );
  assert.equal(accepts(def, "27"), false);
  assert.equal(simulate(def, "27").stuck, false);
  assert.equal(accepts(def, ""), false);
});

test("Mealy: output word and stuck", () => {
  assert.equal(outputOf(R.getraenke, "ee"), "-,-");
  assert.equal(outputOf(R.getraenke, "eee"), "-,-,G");
  assert.equal(outputOf(R.getraenke, "zz"), "-,G+R");
  const half: AutomatonDef = {
    ...R.ampel,
    transitions: R.ampel.transitions.filter((t) => t.from !== "gelb"),
  };
  const run = simulate(half, "tz");
  assert.equal(run.stuck, true);
  assert.equal(run.output, "-");
  assert.equal(run.steps[1].output, "-");
});

test("Keller: stack top left, pop and push, ε only when nothing else fits or the word ends", () => {
  const k = R.klammern;
  const run = simulate(k, "(())");
  assert.equal(run.accepted, true);
  assert.deepEqual(run.steps.map((s) => s.stack).slice(0, 4), [
    "#",
    "(#",
    "((#",
    "(#",
  ]);
  for (const [word, want] of [
    ["", true],
    ["()()", true],
    ["(()", false],
    ["())", false],
    [")(", false],
  ] as const)
    assert.equal(accepts(k, word), want, word);
  // ε at the bottom is only a fallback: "()(" continues instead of leaving early.
  assert.equal(accepts(k, "()()"), true);
  // ")" at the bottom: ε leaves for q1, where nothing continues.
  assert.equal(simulate(k, ")").stuck, true);
  assert.equal(simulate(k, ")").steps.at(-1)?.state, "q1");
  // push order: leftmost is on top
  const top = simulate(R.ableiten, "ac").steps.map((s) => s.stack);
  assert.ok(top.includes("Sbb#"));
});

test("Keller: endless ε loops and stack overflow are cut off with a note", () => {
  const loop: AutomatonDef = {
    kind: "keller",
    states: [{ id: "q", name: "q", x: 0, y: 0 }],
    start: "q",
    transitions: [{ from: "q", to: "q", read: "", pop: "", push: "" }],
  };
  const a = simulate(loop, "");
  assert.equal(a.stuck, true);
  assert.match(a.note ?? "", /im Kreis/);
  const grow: AutomatonDef = {
    ...loop,
    transitions: [{ from: "q", to: "q", read: "", pop: "", push: "A" }],
  };
  const b = simulate(grow, "");
  assert.equal(b.stuck, true);
  assert.match(b.note ?? "", /übergelaufen/);
  assert.ok(STACK_LIMIT >= 100);
});

test("validation: friendly messages for broken automata", () => {
  const c = ctx("dea", ["a", "b"]);
  assert.match(
    checkAutomaton(
      { kind: "dea", states: [], start: "", transitions: [] },
      c,
    )[0],
    /noch keinen Zustand/,
  );
  const noStart = { ...dea([], [["a", "a", "b"]]), start: "" };
  assert.match(checkAutomaton(noStart, c).join(" "), /Startzustand/);
  assert.match(
    checkAutomaton(dea([], [["a", "x", "b"]]), c).join(" "),
    /liest „x“.*Erlaubt sind „a“, „b“/,
  );
  const twice = dea(
    [],
    [
      ["a", "a", "b"],
      ["a", "a", "a"],
    ],
  );
  twice.states[0].name = "z1";
  assert.match(
    checkAutomaton(twice, c).join(" "),
    /Von z1 gibt es zwei Übergänge mit a/,
  );
  const ghost = dea([], [["a", "a", "b"]]);
  ghost.transitions[0].to = "ghost";
  assert.match(checkAutomaton(ghost, c)[0], /Zustand, den es nicht gibt/);
  assert.match(
    checkAutomaton(dea([], [["a", "", "b"]]), c)[0],
    /liest kein Zeichen/,
  );
  assert.match(checkAutomaton(R.ampel, c)[0], /DEA ist gefragt|ein DEA/);
  const noOut: AutomatonDef = {
    ...R.ampel,
    transitions: [{ from: "gruen", to: "gelb", read: "t" }],
  };
  assert.match(
    checkAutomaton(noOut, ctx("mealy", ["t", "z"], { outputs: ["grün"] })).join(
      " ",
    ),
    /hat keine Ausgabe/,
  );
  const wrongOut: AutomatonDef = {
    ...R.ampel,
    transitions: [{ from: "gruen", to: "gelb", read: "t", output: "blau" }],
  };
  assert.match(
    checkAutomaton(
      wrongOut,
      ctx("mealy", ["t", "z"], { outputs: ["grün"] }),
    ).join(" "),
    /gibt „blau“ aus, das ist keine Ausgabe/,
  );
  const kc = ctx("keller", ["(", ")"], { stackAlphabet: ["("] });
  const badPop: AutomatonDef = {
    ...R.klammern,
    transitions: [{ from: "q0", to: "q0", read: ")", pop: "X", push: "" }],
  };
  assert.match(checkAutomaton(badPop, kc)[0], /Kellersymbol gibt es nicht/);
  const badPush: AutomatonDef = {
    ...R.klammern,
    transitions: [{ from: "q0", to: "q0", read: "(", pop: "", push: "Y" }],
  };
  assert.match(checkAutomaton(badPush, kc)[0], /„Y“ auf den Keller/);
  const nondeterministic: AutomatonDef = {
    ...R.klammern,
    transitions: [
      { from: "q0", to: "q0", read: "(", pop: "", push: "(" },
      { from: "q0", to: "q1", read: "(", pop: "#", push: "" },
    ],
  };
  assert.match(
    checkAutomaton(nondeterministic, kc)[0],
    /zwei Übergänge, die beide passen/,
  );
  // Reading and ε on the same top are fine (reading wins), two ε are not.
  const epsilonPair: AutomatonDef = {
    ...R.klammern,
    transitions: [
      { from: "q0", to: "q1", read: "", pop: "#", push: "" },
      { from: "q0", to: "q0", read: "", pop: "", push: "(" },
    ],
  };
  assert.match(checkAutomaton(epsilonPair, kc)[0], /zwei Übergänge/);
  for (const def of Object.values(R)) {
    const alphabet = [
      ...new Set(def.transitions.map((t) => t.read).filter(Boolean)),
    ];
    assert.deepEqual(
      checkAutomaton(
        def,
        ctx(def.kind, alphabet, {
          stackAlphabet: ["(", "[", "A", "B", "S", "a", "b", "E", "+", ")"],
          outputs: [...new Set(def.transitions.map((t) => t.output ?? ""))],
        }),
      ),
      [],
    );
  }
});

test("parseAutomaton reports unreadable input and repairs missing fields", () => {
  assert.throws(() => parseAutomaton("{"), /unvollständig/);
  assert.throws(
    () => parseAutomaton(JSON.stringify({ kind: "dea" })),
    /mindestens einen Zustand/,
  );
  assert.throws(
    () => parseAutomaton(JSON.stringify({ states: [] })),
    /Art des Automaten/,
  );
  const def = parseAutomaton(
    JSON.stringify({
      kind: "dea",
      states: [{ id: "q" }],
      start: "q",
      transitions: [{ from: "q", to: "q", read: "a" }],
    }),
  );
  assert.equal(def.states[0].name, "q");
  assert.equal(def.transitions[0].read, "a");
});

// ----- equivalence against brute force -----
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function randomMachine(
  kind: "dea" | "mealy",
  random: () => number,
  alphabet: string[],
): AutomatonDef {
  const n = 1 + Math.floor(random() * 4);
  const ids = Array.from({ length: n }, (_, i) => `s${i}`);
  const transitions: AutomatonDef["transitions"] = [];
  for (const from of ids)
    for (const read of alphabet)
      if (random() < 0.85)
        transitions.push({
          from,
          read,
          to: ids[Math.floor(random() * n)],
          ...(kind === "mealy" ? { output: random() < 0.5 ? "x" : "y" } : {}),
        });
  return {
    kind,
    states: ids.map((id) => ({
      id,
      name: id,
      x: 0,
      y: 0,
      ...(kind === "dea" && random() < 0.5 ? { accepting: true } : {}),
    })),
    start: ids[0],
    transitions,
  };
}
const behaviour = (def: AutomatonDef, word: string) => {
  const o = simulate(def, word, { record: false });
  return def.kind === "mealy"
    ? `${o.output}|${o.stuck}`
    : String(o.accepted === true);
};

test("equivalence search finds exactly the shortest counterexample (brute force up to length 8)", () => {
  const alphabet = ["a", "b"];
  const words = wordsUpTo(alphabet, 8);
  let differing = 0;
  let equal = 0;
  for (const kind of ["dea", "mealy"] as const)
    for (let seed = 1; seed <= 150; seed++) {
      const random = lcg(seed * 7919 + (kind === "dea" ? 1 : 2));
      const x = randomMachine(kind, random, alphabet);
      const y =
        random() < 0.2
          ? structuredClone(x)
          : randomMachine(kind, random, alphabet);
      const found = findDifference(x, y, alphabet);
      const brute = words.find((w) => behaviour(x, w) !== behaviour(y, w));
      assert.equal(found, brute, `${kind}#${seed}`);
      if (brute === undefined) equal++;
      else differing++;
    }
  assert.ok(differing > 60 && equal > 10, `${differing}/${equal}`);
});

test("reference automata are internally consistent and minimal", () => {
  const ab = ["a", "b"];
  assert.equal(findDifference(R.etikett, R.etikett, ab), undefined);
  assert.equal(minimalStates(R.pruefstation, ab), 3);
  assert.equal(minimalStates(R.endetAufAb, ab), 3);
  assert.equal(minimalStates(R.gerade, ["0", "1"]), 2);
  assert.equal(minimalStates(R.drehkreuz, ["m", "d"]), 2);
  assert.equal(minimalStates(R.codeschloss, ["1", "2", "7"]), 4);
  assert.equal(minimalStates(R.ampel, ["t", "z"]), 3);
  assert.equal(minimalStates(R.getraenke, ["e", "z"]), 3);
  assert.equal(minimalStates(R.gramRegulaer, ab), 3);
  assert.equal(minimalStates(R.gleichAbBis4, ab), 5);
  // The Prüfstation is "at least two b".
  const atLeastTwoB = dea(
    ["z2"],
    [
      ["z0", "a", "z0"],
      ["z0", "b", "z1"],
      ["z1", "a", "z1"],
      ["z1", "b", "z2"],
      ["z2", "a", "z2"],
      ["z2", "b", "z2"],
    ],
    "z0",
  );
  assert.equal(findDifference(R.pruefstation, atLeastTwoB, ab), undefined);
  assert.equal(findDifference(R.etikett, R.endetAufAb, ab), "");
});

test("named languages agree with the reference automata", () => {
  const check = (
    name: keyof typeof LANGUAGES,
    def: AutomatonDef,
    alphabet: string[],
    max: number,
  ) => {
    for (const word of wordsUpTo(alphabet, max))
      assert.equal(
        accepts(def, word),
        LANGUAGES[name](word),
        `${name}: ${JSON.stringify(word)}`,
      );
  };
  check("klammern", R.klammern, ["(", ")"], 10);
  check("anbn", R.anbn, ["a", "b"], 10);
  check("wcwr", R.wcwr, ["a", "b", "c"], 8);
  check("ableiten", R.ableiten, ["a", "b", "c"], 8);
  check("ausdruck", R.ausdruck, ["n", "+", "(", ")"], 7);
  check("gleich-ab", R.gleichAbBis4, ["a", "b"], 4);
  assert.equal(LANGUAGES["gleich-ab"]("aabb"), true);
  assert.equal(LANGUAGES.anbn(""), false);
  assert.equal(LANGUAGES.ausdruck("(n+n)"), true);
  assert.equal(LANGUAGES.ausdruck("(n+n"), false);
});

test("sampled members belong to their language", () => {
  const random = lcg(5);
  for (const name of Object.keys(LANGUAGES) as (keyof typeof LANGUAGES)[])
    for (let i = 0; i < 100; i++) {
      const word = sampleMember(name, random, 9);
      assert.equal(LANGUAGES[name](word), true, `${name}: ${word}`);
      assert.ok(word.length <= 10, `${name}: ${word}`);
    }
});

test("wordsUpTo enumerates shortest first", () => {
  assert.deepEqual(wordsUpTo(["a", "b"], 2), [
    "",
    "a",
    "b",
    "aa",
    "ab",
    "ba",
    "bb",
  ]);
});
