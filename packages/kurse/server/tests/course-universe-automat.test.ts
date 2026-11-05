import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Prüfung ändert Programmtext mit Mustern; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { UNIVERSES, pythonName } from "../../src/course/universes/index.ts";
import {
  automat,
  machineInfo,
  expectation,
  type AutomatSetup,
  type AutomatState,
} from "../../src/course/universes/automat.ts";
import {
  automatReferences as R,
  automatTasks,
} from "../../src/course/universes/automatTasks.ts";
import {
  LANGUAGES,
  accepts,
  minimalStates,
  simulate,
} from "../../src/course/universes/automatSim.ts";
import type { AutomatonDef } from "../../src/course/universes/automatTypes.ts";

const PROGRAMS = [
  "auto-prog-takt",
  "auto-als-programm",
  "auto-prog-parkhaus",
  "auto-prog-bezeichner",
  "auto-prog-inkrement",
];
const task = (id: string) => automatTasks.find((t) => t.id === id)!;
const setupOfTask = (t: Task) => t.universeSetup as AutomatSetup;
/** Grammar tasks whose words are fixed (the learner judges or derives them). */
const isFixedGrammar = (t: Task) =>
  setupOfTask(t).grammar?.aufgabe === "erzeugt" ||
  setupOfTask(t).grammar?.aufgabe === "ableiten";
const setupOf = (t: Task) => t.universeSetup as AutomatSetup;
const graph = (t: Task, def: AutomatonDef | string) =>
  evaluateProgram(
    t,
    fromCode(
      typeof def === "string" ? def : JSON.stringify(def),
      "automaton",
      t,
    ),
  );
/** Copy of an automaton with changed transitions/states. */
const tweak = (
  def: AutomatonDef,
  edit: (d: AutomatonDef) => void,
): AutomatonDef => {
  const copy = structuredClone(def);
  edit(copy);
  return copy;
};
const edge = (d: AutomatonDef, from: string, read: string, pop?: string) =>
  d.transitions.find(
    (t) =>
      t.from === from &&
      t.read === read &&
      (pop === undefined || t.pop === pop),
  )!;
const failMessage = (t: Task, def: AutomatonDef) => {
  const r = graph(t, def);
  assert.equal(r.status, "error", t.id);
  return r.message;
};

test("automat: chapters, order, roles and texts", () => {
  const chapter = (id: string) =>
    automatTasks.filter((t) => t.chapterId === id).map((t) => t.id);
  assert.deepEqual(chapter("welt-automat"), [
    "auto-drehkreuz",
    "auto-lichtschalter",
    "auto-tabelle",
    "auto-codeschloss",
    "auto-aufzug",
    "auto-endzustaende",
    "auto-komplement",
    "auto-passwortregel",
    "auto-waschmaschine",
    "auto-analyse",
  ]);
  assert.deepEqual(chapter("welt-automat-bauen"), [
    "auto-gerade-einsen",
    "auto-praefix-ab",
    "auto-vollstaendig",
    "auto-reihenfolge",
    "auto-ohne-aaa",
    "auto-minimal",
    "auto-grenze",
    "auto-zwei-schalter",
    "auto-durch-drei",
    "auto-endet-auf-ab",
  ]);
  assert.deepEqual(chapter("welt-automat-ausgabe"), [
    "auto-invertierer",
    "auto-ampel",
    "auto-flanke",
    "auto-parkhaus",
    "auto-getraenke",
    "auto-binaer-plus-eins",
    "auto-prog-takt",
    "auto-als-programm",
    "auto-prog-parkhaus",
    "auto-prog-bezeichner",
    "auto-prog-inkrement",
  ]);
  assert.deepEqual(chapter("welt-automat-keller"), [
    "gram-regulaer",
    "gram-erzeugt",
    "gram-ableiten",
    "gram-regulaer-ab",
    "gram-entwerfen-anbn",
    "keller-klammern",
    "keller-anbn",
    "keller-klammern2",
    "gram-palindrom",
    "gram-kontextfrei",
  ]);
  assert.equal(automatTasks.length, 41);
  // Chapter 1 starts easy: the first five Pflicht tasks never get easier.
  const first = automatTasks
    .filter((t) => t.chapterId === "welt-automat" && t.role === "core")
    .map((t) => t.difficulty);
  assert.deepEqual(
    first,
    [...first].sort((a, b) => a - b),
  );
  for (const t of automatTasks) {
    assert.equal(t.universe, "automat");
    assert.equal(t.tips!.length, 3, t.id);
    assert.equal(new Set(t.tips).size, 3, t.id);
    assert.equal(t.check!.options.length, 3, t.id);
    assert.ok(
      t.description.length >= 16 && t.description.length <= 600,
      `${t.id}: ${t.description.length}`,
    );
    // Grammatikaufgaben mit festen Wörtern (Urteile, Ableitungen) haben genau eine Runde.
    const fixedWords = isFixedGrammar(t);
    assert.ok(
      fixedWords
        ? t.cases!.length === 1
        : t.cases!.length >= 2 && t.cases!.length <= 4,
      t.id,
    );
    assert.ok(t.difficulty >= 1 && t.difficulty <= 5);
    const first = setupOf(t);
    assert.ok(first.machine.context.length > 5);
    assert.equal(first.mode === "program", PROGRAMS.includes(t.id), t.id);
    assert.equal(
      t.languages?.[0],
      first.mode === "graph" ? "automaton" : undefined,
    );
    // the first round brings random words (program rounds are all random: one word per round)
    assert.equal(!!first.random, !fixedWords, t.id);
    for (const c of t.cases!.slice(1))
      assert.equal(
        !!(c.universeSetup as AutomatSetup).random,
        first.mode === "program",
        t.id,
      );
  }
});

test("automat: world names are unique across all worlds", () => {
  const own = new Set(
    [...automat.commands, ...automat.queries].map((c) => c.name),
  );
  assert.deepEqual([...own].sort(), [
    "accept",
    "emit",
    "hasSymbol",
    "nextSymbol",
    "reject",
    "runAutomaton",
    "symbol",
  ]);
  for (const other of UNIVERSES.filter((u) => u.id !== "automat"))
    for (const c of [...other.commands, ...other.queries]) {
      assert.ok(!own.has(c.name), `${other.id}.${c.name}`);
      assert.ok(
        ![...own].some((n) => pythonName(n) === pythonName(c.name)),
        c.name,
      );
    }
});

test("automat: references solve every case in all representations", () => {
  for (const t of automatTasks) {
    const graphTask = setupOf(t).mode === "graph";
    const programs = graphTask
      ? [
          t.solution,
          fromCode(toCode(t.solution, "automaton"), "automaton", t),
          programFromWorkspace(
            JSON.parse(JSON.stringify(workspaceForProgram(t.solution))),
          ),
        ]
      : [
          t.solution,
          fromCode(toCode(t.solution, "python"), "python", t),
          fromCode(toCode(t.solution, "javascript"), "javascript", t),
          programFromWorkspace(
            JSON.parse(JSON.stringify(workspaceForProgram(t.solution))),
          ),
        ];
    for (const program of programs) {
      const result = evaluateProgram(t, program);
      assert.equal(result.status, "success", `${t.id}: ${result.message}`);
      assert.equal(result.passed, t.cases!.length, t.id);
    }
    assert.ok(runProgram(t, t.solution).steps <= 400, t.id);
    // doing nothing and the starter do not solve the task
    assert.equal(evaluateProgram(t, []).status, "error", t.id);
    if (t.starter.length)
      assert.equal(
        evaluateProgram(t, t.starter).status,
        "error",
        `${t.id} starter`,
      );
  }
});

test("automat: references succeed on 40 random rounds, and rounds bring fresh words", () => {
  for (const t of automatTasks) {
    let withRandom = 0;
    const worlds = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      worlds.add(JSON.stringify(round.universeSetup));
      const result = evaluateProgram(round, t.solution);
      assert.equal(
        result.status,
        "success",
        `${t.id}#${seed}: ${result.message}`,
      );
      const setup = setupOf(round);
      assert.equal(setup.random, undefined);
      const fixed = t.cases!.flatMap(
        (c) => (c.universeSetup as AutomatSetup).words,
      );
      const drawn =
        setup.mode === "program"
          ? []
          : setup.words.filter((w) => !fixed.includes(w));
      const probes = (setup.probe ?? []).filter(
        (w) => !setupOf(t).probe?.includes(w),
      );
      if (
        drawn.length ||
        probes.length ||
        (setup.mode === "program" && !fixed.includes(setup.words[0]))
      )
        withRandom++;
      if (setup.mode === "program") assert.equal(setup.words.length, 1);
    }
    // Feste Aufgabe (Automaten, Grammatiken): in jeder Runde dieselbe Welt. Programmaufgaben
    // lesen ein unbekanntes Band, ihre Welt ist variabel.
    if (t.variableWorld)
      assert.ok(
        withRandom >= 10,
        `${t.id}: only ${withRandom} rounds with random words`,
      );
    else assert.equal(worlds.size, 1, `${t.id}: a fixed task shows one world`);
  }
});

test("automat: random words are mixed, unique, short enough and reproducible", () => {
  for (const t of automatTasks) {
    const base = setupOf(t);
    if (base.mode === "program" || base.kind === "mealy" || isFixedGrammar(t))
      continue;
    let positive = 0,
      negative = 0;
    for (let seed = 0; seed < 40; seed++) {
      const a = instantiateWorld(t, seed);
      const b = instantiateWorld(t, seed);
      assert.deepEqual(a.universeSetup, b.universeSetup);
      const s = setupOf(a);
      const all = [...s.words, ...(s.probe ?? [])];
      assert.equal(
        new Set(all).size,
        all.length,
        `${t.id}#${seed} duplicate words`,
      );
      const fixed = t.cases!.flatMap(
        (c) => (c.universeSetup as AutomatSetup).words,
      );
      const fresh = [
        ...s.words.filter((w) => !fixed.includes(w)),
        ...(s.probe ?? []).filter((w) => !base.probe?.includes(w)),
      ];
      for (const w of fresh) {
        assert.ok(
          [...w].every((c) => base.alphabet.includes(c)),
          `${t.id}: ${w}`,
        );
        assert.ok(
          w.length <= Math.max(base.random!.maxLength, 12),
          `${t.id}: ${w}`,
        );
      }
      for (const w of s.words) {
        if (expectation(s, w).accepted) positive++;
        else negative++;
      }
    }
    assert.ok(
      positive > (t.id === "auto-codeschloss" ? 0 : 40) && negative > 40,
      `${t.id}: ${positive}/${negative}`,
    );
  }
});

test("automat: wrong DEAs fail with the shortest counterexample", () => {
  // Drehkreuz: no arrow from frei with a coin.
  assert.match(
    failMessage(
      task("auto-drehkreuz"),
      tweak(R.drehkreuz, (d) => {
        d.transitions = d.transitions.filter(
          (t) => !(t.from === "frei" && t.read === "m"),
        );
      }),
    ),
    /lehnt „mm“ ab, das soll er akzeptieren\. Er bleibt in „frei“ bei „m“ stecken/,
  );
  // Codeschloss: too many accepting states.
  assert.match(
    failMessage(
      task("auto-codeschloss"),
      tweak(R.codeschloss, (d) => {
        d.states[2].accepting = true;
      }),
    ),
    /akzeptiert „27“, das soll er nicht/,
  );
  // Codeschloss: code may continue after opening.
  assert.match(
    failMessage(
      task("auto-codeschloss"),
      tweak(R.codeschloss, (d) => {
        d.transitions.push({ from: "z3", to: "z3", read: "1" });
      }),
    ),
    /akzeptiert „2711“, das soll er nicht/,
  );
  // Parity: counting needs too many states.
  const counting: AutomatonDef = {
    kind: "dea",
    start: "c0",
    states: ["c0", "c1", "c2"].map((id, i) => ({
      id,
      name: id,
      x: 100 * i,
      y: 100,
      ...(i % 2 === 0 ? { accepting: true } : {}),
    })),
    transitions: [
      { from: "c0", to: "c0", read: "0" },
      { from: "c1", to: "c1", read: "0" },
      { from: "c2", to: "c2", read: "0" },
      { from: "c0", to: "c1", read: "1" },
      { from: "c1", to: "c2", read: "1" },
    ],
  };
  // Kein verstecktes Limit mehr: ein Zähler ist falsch, ein richtiger größerer Automat wird angenommen.
  assert.match(
    failMessage(task("auto-gerade-einsen"), counting),
    /Dein Automat (lehnt|akzeptiert)/,
  );
  const fourStates: AutomatonDef = {
    kind: "dea",
    start: "g",
    states: ["g", "u", "g2", "u2"].map((id, i) => ({
      id,
      name: id,
      x: 100 * i,
      y: 100,
      ...(id.startsWith("g") ? { accepting: true } : {}),
    })),
    transitions: [
      { from: "g", to: "g2", read: "0" },
      { from: "g", to: "u", read: "1" },
      { from: "g2", to: "g", read: "0" },
      { from: "g2", to: "u2", read: "1" },
      { from: "u", to: "u2", read: "0" },
      { from: "u", to: "g", read: "1" },
      { from: "u2", to: "u", read: "0" },
      { from: "u2", to: "g2", read: "1" },
    ],
  };
  assert.equal(graph(task("auto-gerade-einsen"), fourStates).status, "success");
  assert.match(
    failMessage(
      task("auto-gerade-einsen"),
      tweak(R.gerade, (d) => {
        d.states[0].accepting = false;
        d.states[1].accepting = true;
      }),
    ),
    /lehnt das leere Wort ab/,
  );
  // endet auf ab: no reset after the end, or a lost a.
  assert.match(
    failMessage(
      task("auto-endet-auf-ab"),
      tweak(R.endetAufAb, (d) => {
        edge(d, "z2", "b").to = "z2";
      }),
    ),
    /akzeptiert „abb“, das soll er nicht/,
  );
  assert.match(
    failMessage(
      task("auto-endet-auf-ab"),
      tweak(R.endetAufAb, (d) => {
        edge(d, "z1", "a").to = "z0";
      }),
    ),
    /lehnt „aab“ ab, das soll er akzeptieren/,
  );
  // Prüfstation: unchanged (six states) and a too early accepting state.
  assert.match(
    failMessage(task("auto-analyse"), R.pruefstation),
    /6 Zustände, erlaubt sind höchstens 3/,
  );
  assert.match(
    failMessage(
      task("auto-analyse"),
      tweak(R.pruefstation, (d) => {
        d.states = d.states.slice(0, 3);
        d.transitions = [
          { from: "s0", to: "s0", read: "a" },
          { from: "s0", to: "s2", read: "b" },
          { from: "s2", to: "s2", read: "a" },
          { from: "s2", to: "s2", read: "b" },
        ];
        d.states[2].accepting = true;
      }),
    ),
    /akzeptiert „b“, das soll er nicht/,
  );
  // Etikett as DEA, gram-regulaer without the ε rule
  assert.match(
    failMessage(
      task("gram-regulaer"),
      tweak(R.gramRegulaer, (d) => {
        d.states[0].accepting = false;
      }),
    ),
    /lehnt das leere Wort ab/,
  );
  // Grenze: a small automaton for ab/ba only fails at the first word of length 4.
  const small: AutomatonDef = {
    kind: "dea",
    start: "n0",
    states: [
      { id: "n0", name: "n0", x: 0, y: 0, accepting: true },
      { id: "p", name: "p", x: 0, y: 0 },
      { id: "m", name: "m", x: 0, y: 0 },
      { id: "f", name: "f", x: 0, y: 0, accepting: true },
    ],
    transitions: [
      { from: "n0", to: "p", read: "a" },
      { from: "n0", to: "m", read: "b" },
      { from: "p", to: "f", read: "b" },
      { from: "m", to: "f", read: "a" },
    ],
  };
  const grenze = task("auto-grenze");
  const msg = failMessage(grenze, small);
  assert.match(msg, /lehnt „aabb“ ab, das soll er akzeptieren/);
});

test("automat: grenze counts only words up to length 4, the probes show the limit", () => {
  const t = task("auto-grenze");
  const state = runProgram(t, t.solution).universe as AutomatState;
  const extra = state.runs.filter((r) => r.extra);
  assert.ok(extra.length >= 3);
  assert.ok(
    extra.some((r) => r.ok === false),
    "a longer word must fail",
  );
  assert.ok(state.runs.filter((r) => !r.extra).every((r) => r.ok));
  // Five states (difference -2 … 2) suffice to judge all words up to length 4.
  assert.equal(minimalStates(R.gleichAbBis4, ["a", "b"]), 5);
  // The five-state automaton agrees with the language up to length 4 only.
  assert.equal(accepts(R.gleichAbBis4, "abab"), LANGUAGES["gleich-ab"]("abab"));
  assert.notEqual(
    accepts(R.gleichAbBis4, "aaabbb"),
    LANGUAGES["gleich-ab"]("aaabbb"),
  );
});

test("automat: wrong Mealy automata name the shortest wrong output", () => {
  assert.match(
    failMessage(
      task("auto-ampel"),
      tweak(R.ampel, (d) => {
        edge(d, "gelb", "t").output = "gehen";
      }),
    ),
    /Bei „tt“ gibt er „-,gehen“ aus, erwartet ist „-,-“\./,
  );
  assert.match(
    failMessage(
      task("auto-getraenke"),
      tweak(R.getraenke, (d) => {
        edge(d, "s1", "z").output = "G+R";
      }),
    ),
    /Bei „ez“ gibt er „-,G\+R“ aus, erwartet ist „-,G“\./,
  );
  // A missing transition is an error for Mealy machines.
  const msg = failMessage(
    task("auto-getraenke"),
    tweak(R.getraenke, (d) => {
      d.transitions = d.transitions.filter(
        (t) => !(t.from === "s2" && t.read === "z"),
      );
    }),
  );
  assert.match(msg, /fehlt ein Übergang: In „2 €“ gibt es keinen für „z“/);
  // Ein richtiger Automat mit einem Zusatzzustand besteht, wo das Limit kein Lernziel ist (Ampel).
  assert.equal(
    graph(
      task("auto-ampel"),
      tweak(R.ampel, (d) => {
        d.states.push({ id: "extra", name: "extra", x: 1, y: 1 });
      }),
    ).status,
    "success",
  );
  // Wo Minimierung das Ziel ist, bleibt die Grenze.
  assert.match(
    failMessage(
      task("auto-invertierer"),
      tweak(R.invertierer, (d) => {
        d.states.push({ id: "extra", name: "extra", x: 1, y: 1 });
      }),
    ),
    /2 Zustände, erlaubt sind höchstens 1/,
  );
});

test("automat: wrong pushdown automata fail with word feedback", () => {
  // Klammern: accepts without checking the stack bottom.
  assert.match(
    failMessage(
      task("keller-klammern"),
      tweak(R.klammern, (d) => {
        d.states[0].accepting = true;
      }),
    ),
    /Dein Kellerautomat akzeptiert „\(“, das soll er nicht/,
  );
  // Klammern: ")" does not check the top
  assert.match(
    failMessage(
      task("keller-klammern"),
      tweak(R.klammern, (d) => {
        edge(d, "q0", ")").pop = "";
      }),
    ),
    /akzeptiert „\)“|lehnt|akzeptiert/,
  );
  // a^n b^n: accepts after the first b regardless of the stack
  assert.match(
    failMessage(
      task("keller-anbn"),
      tweak(R.anbn, (d) => {
        d.states[1].accepting = true;
      }),
    ),
    /akzeptiert „aab“, das soll er nicht/,
  );
  // Ausdruck: no arrow for "+", stuck with the top "+"
  assert.match(
    failMessage(
      task("gram-kontextfrei"),
      tweak(R.ausdruck, (d) => {
        d.transitions = d.transitions.filter((t) => t.read !== "+");
      }),
    ),
    /lehnt „\(n\+n\)“ ab, das soll er akzeptieren\. Er bleibt in „q1“ bei „\+“ stecken \(oben im Keller liegt „\+“\)/,
  );
  // Endless ε loop is reported
  assert.match(
    failMessage(
      task("keller-klammern"),
      tweak(R.klammern, (d) => {
        edge(d, "q0", "", "#").to = "q0";
        edge(d, "q0", "", "#").push = "#";
      }),
    ),
    /lehnt das leere Wort ab.*im Kreis/,
  );
  const loop = tweak(R.anbn, (d) => {
    d.transitions.push({ from: "q2", to: "q2", read: "", pop: "", push: "" });
  });
  assert.equal(simulate(loop, "ab").accepted, true);
});

test("automat: the world rejects broken automata with a friendly message", () => {
  const t = task("auto-codeschloss");
  const run = (def: object) => {
    const r = runProgram(t, fromCode(JSON.stringify(def), "automaton", t));
    assert.equal(r.status, "error");
    return r.message;
  };
  const base = structuredClone(R.codeschloss);
  assert.match(run({ ...base, start: "" }), /Startzustand/);
  assert.match(run({ ...base, kind: "mealy" }), /Hier ist ein DEA gefragt/);
  assert.match(
    run({ ...base, transitions: [{ from: "z0", to: "z1", read: "9" }] }),
    /liest „9“, das gibt es hier nicht/,
  );
  assert.match(
    run({
      ...base,
      transitions: [
        { from: "z0", to: "z1", read: "2" },
        { from: "z0", to: "z0", read: "2" },
      ],
    }),
    /Von z0 gibt es zwei Übergänge mit 2/,
  );
  assert.match(run({ ...base, states: [] }), /noch keinen Zustand/);
  const mealyTask = task("auto-ampel");
  const noOut = runProgram(
    mealyTask,
    fromCode(
      JSON.stringify({
        ...R.ampel,
        transitions: [{ from: "gruen", to: "gelb", read: "t" }],
      }),
      "automaton",
      mealyTask,
    ),
  );
  assert.match(noOut.message, /hat keine Ausgabe/);
  const k = task("keller-anbn");
  const bad = runProgram(
    k,
    fromCode(
      JSON.stringify({
        ...R.anbn,
        transitions: [{ from: "q0", to: "q0", read: "a", pop: "Z", push: "" }],
      }),
      "automaton",
      k,
    ),
  );
  assert.match(bad.message, /Kellersymbol gibt es nicht/);
  const nd = runProgram(
    k,
    fromCode(
      JSON.stringify({
        ...R.anbn,
        transitions: [
          { from: "q0", to: "q0", read: "a", pop: "", push: "A" },
          { from: "q0", to: "q1", read: "a", pop: "A", push: "" },
        ],
      }),
      "automaton",
      k,
    ),
  );
  assert.match(nd.message, /zwei Übergänge, die beide passen/);
});

test("automat: runs, stats and machine info for the view and editor", () => {
  const t = task("auto-codeschloss");
  const result = runProgram(t, t.solution);
  const state = result.universe as AutomatState;
  assert.equal(state.definition?.states.length, 4);
  assert.equal(state.runs.length, setupOf(t).words.length);
  const stuck = state.runs.find((r) => r.word === "2711")!;
  assert.equal(stuck.stuck, true);
  assert.equal(stuck.accepted, undefined);
  assert.equal(stuck.expectedAccepted, false);
  assert.equal(stuck.ok, true);
  const open = state.runs.find((r) => r.word === "271")!;
  assert.equal(open.accepted, true);
  assert.deepEqual(
    open.steps.map((s) => s.state),
    ["z0", "z1", "z2", "z3"],
  );
  const setup = setupOf(t);
  const stats = automat.stats!(state, setup);
  assert.deepEqual(
    stats.map((s) => s.label),
    ["Zustände", "Übergänge", "Richtig"],
  );
  assert.equal(stats[0].value, "4");
  assert.match(stats[2].value, /^8 von 8 Wörtern$/);
  const info = machineInfo(setup);
  assert.equal(info.name, "codeschloss");
  assert.deepEqual(info.alphabet, ["1", "2", "7"]);
  assert.equal(info.kind, "dea");
  assert.equal(info.mode, "graph");
  assert.equal(info.startStack, "#");
  assert.equal(machineInfo(setupOf(task("auto-ampel"))).outputs.length, 3);
  assert.deepEqual(
    machineInfo(setupOf(task("gram-kontextfrei"))).stackAlphabet,
    ["E", "+", ")"],
  );
  assert.ok(machineInfo(setupOf(task("auto-analyse"))).given);
  assert.equal(machineInfo(setupOf(task("auto-analyse"))).maxStates, 3);
  // Keller runs record the stack with the top on the left.
  const kr = (
    runProgram(task("keller-anbn"), task("keller-anbn").solution)
      .universe as AutomatState
  ).runs.find((r) => r.word === "aabb")!;
  assert.deepEqual(
    kr.steps.map((s) => s.stack),
    ["#", "A#", "AA#", "A#", "#", ""],
  );
  const mealyState = runProgram(task("auto-ampel"), task("auto-ampel").solution)
    .universe as AutomatState;
  assert.equal(mealyState.runs.find((r) => r.word === "tz")!.output, "-,gehen");
  assert.equal(
    mealyState.runs.find((r) => r.word === "tz")!.expectedOutput,
    "-,gehen",
  );
});

const programTask = () => task("auto-als-programm");
const python = (source: string) =>
  evaluateProgram(programTask(), fromCode(source, "python", programTask()));

test("automat: program mode in blocks, Python and JavaScript", () => {
  const t = programTask();
  const js = [
    "let zustand = 0;",
    "while (hasSymbol()) {",
    '  if (zustand == 0 && symbol() == "b") {',
    "    zustand = 1;",
    "  } else {",
    "    if (zustand == 1) {",
    '      if (symbol() == "b") {',
    "        zustand = 2;",
    "      } else {",
    "        zustand = 0;",
    "      }",
    "    }",
    "  }",
    "  nextSymbol();",
    "}",
    "if (zustand == 2) {",
    "  reject();",
    "} else {",
    "  accept();",
    "}",
  ].join("\n");
  assert.equal(
    evaluateProgram(t, fromCode(js, "javascript", t)).status,
    "success",
  );
  const blocks = programFromWorkspace(
    JSON.parse(JSON.stringify(workspaceForProgram(t.solution))),
  );
  assert.equal(evaluateProgram(t, blocks).status, "success");
  assert.match(toCode(t.solution, "python"), /next_symbol\(\)/);
  assert.match(toCode(t.solution, "python"), /has_symbol\(\)/);
  assert.match(toCode(t.solution, "javascript"), /nextSymbol\(\)/);
});

test("automat: wrong programs get concrete feedback", () => {
  const loop =
    'zustand = 0\nwhile has_symbol():\n    if symbol() == "b":\n        zustand = 1\n    next_symbol()\n';
  assert.match(python(loop).message, /kein Urteil/);
  assert.match(python(`${loop}accept()\n`).message, /abgelehnt werden/);
  // no reset after a b
  const noReset = [
    "zustand = 0",
    "while has_symbol():",
    '    if zustand == 0 and symbol() == "b":',
    "        zustand = 1",
    "    else:",
    '        if zustand == 1 and symbol() == "b":',
    "            zustand = 2",
    "    next_symbol()",
    "if zustand == 2:",
    "    reject()",
    "else:",
    "    accept()",
  ].join("\n");
  assert.match(
    python(noReset).message,
    /soll akzeptiert werden, dein Programm hat es abgelehnt/,
  );
  // judging before reading
  const early = programTask();
  const earlyRun = runProgram(
    early,
    fromCode(
      "zustand = 0\naccept()\nwhile has_symbol():\n    next_symbol()\n",
      "python",
      early,
    ),
  );
  assert.equal(earlyRun.status, "success");
  assert.match(
    python(
      'zustand = 0\nwhile has_symbol() and zustand == 0:\n    if symbol() == "b":\n        zustand = 1\n    next_symbol()\naccept()\n',
    ).message,
    /nicht ganz gelesen/,
  );
  assert.match(
    runProgram(
      early,
      fromCode("zustand = 0\naccept()\nreject()\n", "python", early),
    ).message,
    /Urteil steht schon fest/,
  );
  assert.match(
    runProgram(
      early,
      fromCode(
        "zustand = 0\nwhile zustand == 0:\n    next_symbol()\n",
        "python",
        early,
      ),
    ).message,
    /Band ist zu Ende/,
  );
  assert.match(python(`${loop}reject()\n`).message, /akzeptiert werden/);
  assert.equal(evaluateProgram(programTask(), []).status, "error");
});

test("automat: program world details (tape, sensors, Mealy emit)", () => {
  const setup: AutomatSetup = {
    machine: { name: "ampel", context: "Test" },
    kind: "dea",
    alphabet: ["a", "b"],
    words: ["ab"],
    mode: "program",
    reference: R.etikett,
  };
  const s = automat.create(setup);
  assert.equal(automat.ask(s, "symbol", [], setup), "a");
  assert.equal(automat.ask(s, "hasSymbol", [], setup), true);
  automat.run(s, "nextSymbol", [], setup);
  assert.equal(automat.ask(s, "symbol", [], setup), "b");
  automat.run(s, "nextSymbol", [], setup);
  assert.equal(automat.ask(s, "symbol", [], setup), "");
  assert.equal(automat.ask(s, "hasSymbol", [], setup), false);
  assert.throws(
    () => automat.run(s, "nextSymbol", [], setup),
    /Band ist zu Ende/,
  );
  assert.throws(() => automat.run(s, "emit", ["x"], setup), /gibt nichts aus/);
  assert.throws(
    () => automat.run(s, "runAutomaton", ["{}"], setup),
    /schreibst ein Programm/,
  );
  automat.run(s, "accept", [], setup);
  assert.deepEqual(
    automat.goal(s, setup, { output: [], variables: {}, steps: 0 }),
    [],
  );
  assert.deepEqual(
    automat.stats!(s, setup).map((x) => x.value),
    ["„ab“", "2 von 2", "akzeptiert"],
  );
  // Mealy program
  const mealy: AutomatSetup = {
    machine: { name: "ampel", context: "Test" },
    kind: "mealy",
    alphabet: ["t", "z"],
    outputs: ["-", "gehen", "stopp"],
    words: ["tz"],
    mode: "program",
    reference: R.ampel,
  };
  const m = automat.create(mealy);
  assert.throws(() => automat.run(m, "accept", [], mealy), /gibt Zeichen aus/);
  assert.throws(() => automat.run(m, "emit", ["blau"], mealy), /keine Ausgabe/);
  assert.match(
    automat.goal(m, mealy, { output: [], variables: {}, steps: 0 })[0],
    /noch nichts ausgegeben/,
  );
  automat.run(m, "emit", ["-"], mealy);
  automat.run(m, "nextSymbol", [], mealy);
  automat.run(m, "emit", ["gehen"], mealy);
  automat.run(m, "nextSymbol", [], mealy);
  assert.deepEqual(
    automat.goal(m, mealy, { output: [], variables: {}, steps: 0 }),
    [],
  );
  // Graph tasks refuse tape commands
  const g = task("auto-drehkreuz");
  const graphState = automat.create(setupOf(g));
  assert.throws(
    () => automat.run(graphState, "accept", [], setupOf(g)),
    /nur beim Automaten als Programm/,
  );
  assert.throws(
    () => automat.ask(graphState, "symbol", [], setupOf(g)),
    /im Editor/,
  );
});

test("automat: goal before running and expectations", () => {
  const t = task("keller-klammern");
  const state = automat.create(setupOf(t));
  assert.match(
    automat.goal(state, setupOf(t), { output: [], variables: {}, steps: 0 })[0],
    /noch nicht gestartet/,
  );
  assert.equal(expectation(setupOf(t), "(())").accepted, true);
  assert.equal(expectation(setupOf(t), "(()").accepted, false);
  assert.equal(
    expectation(setupOf(task("auto-ampel")), "tz").output,
    "-,gehen",
  );
});

test("automat: revised texts, order of chapter 2 and comprehension questions", () => {
  const ampel = task("auto-ampel");
  assert.equal(ampel.title, "Die Ampel am Werkstatttor");
  assert.doesNotMatch(ampel.description, /Fußgängerampel|Autoampel/);
  assert.match(ampel.description, /alles andere ändert nichts/);
  // The reference follows the text: t at green -> yellow, z at yellow -> red (pedestrians may go),
  // z at red -> green (stop), all else unchanged. Only the pedestrian signal is output, and only on a change,
  // so the output depends on state and input together (Mealy, not Moore).
  const out = (w: string) => expectation(setupOf(ampel), w).output;
  assert.equal(out("t"), "-");
  assert.equal(out("tz"), "-,gehen");
  assert.equal(out("tzz"), "-,gehen,stopp");
  assert.equal(out("z"), "-");
  assert.equal(out("tt"), "-,-");
  assert.equal(out("tzt"), "-,gehen,-");
  // Same target state, different output: green is entered with “-” (z) and with “stopp” (z from red).
  assert.notEqual(out("z"), out("tzz")!.split(",")[2]);

  // Kapitel 2: Grammatik als Brücke zuerst, der Übergang für „(“ ist vorgegeben.
  const kl = task("keller-klammern");
  const start = JSON.parse(toCode(kl.starter!, "automaton")) as AutomatonDef;
  assert.deepEqual(
    start.transitions.map((t) => t.read),
    ["("],
  );
  assert.equal(start.transitions[0].push, "(");
  assert.match(kl.description, /Ein ε-Übergang liest kein Zeichen/);
  assert.match(
    task("keller-anbn").description,
    /Ein DEA kann nicht beliebig weit mitzählen\./,
  );
  assert.match(
    task("gram-kontextfrei").description,
    /Das Gerüst legt E schon auf den Keller/,
  );
  assert.doesNotMatch(task("gram-kontextfrei").description, /legst du zuerst/);
  assert.doesNotMatch(
    task("gram-regulaer").description,
    /macht den Zustand zum Endzustand/,
  );
  assert.match(
    task("gram-regulaer").tips![2],
    /S –a→ S, S –b→ T, T –a→ U, U –a→ S/,
  );
  assert.match(task("auto-analyse").tips![1], /null, einem und zwei b/);
  assert.doesNotMatch(task("auto-analyse").tips![1], /mindestens zwei b/);
  assert.doesNotMatch(task("auto-endet-auf-ab").tips![2], /wieder ein a/);

  // gram-regulaer: „baa“ and „baaa“ are both accepted, as the question says.
  assert.equal(
    expectation(setupOf(task("gram-regulaer")), "baa").accepted,
    true,
  );
  assert.equal(
    expectation(setupOf(task("gram-regulaer")), "baaa").accepted,
    true,
  );

  // auto-als-programm: after „bb“ the reference DEA never returns from the trap, also not after the final a.
  const check = task("auto-als-programm").check!;
  const right = check.options.find((o) => o.id === check.correct)!.label;
  assert.match(right, /^Nein/);
  assert.equal(
    expectation(setupOf(task("auto-als-programm")), "abba").accepted,
    false,
  );
  assert.equal(check.options.length, 3);

  // Codeschloss: new question is consistent with the reference.
  assert.notEqual(simulate(R.codeschloss, "2711").accepted, true);
  assert.equal(simulate(R.codeschloss, "271").accepted, true);
  assert.match(
    task("auto-codeschloss")
      .check!.options.map((o) => o.label)
      .join("|"),
    /die zweite 1 hat keinen Pfeil/,
  );
  assert.doesNotMatch(
    task("auto-codeschloss").tips!.join(" "),
    /bleibt der Automat stecken/,
  );
});

test("automat: comprehension options have similar length, stats labels are short", () => {
  for (const t of automatTasks) {
    const lengths = t.check!.options.map((o) => o.label.length);
    const mean = lengths.reduce((a, b) => a + b, 0) / 3;
    for (const l of lengths)
      assert.ok(
        Math.abs(l - mean) <= 0.25 * mean,
        `${t.id}: ${lengths.join("/")}`,
      );
    const state = automat.create(setupOf(t));
    for (const s of automat.stats!(state, setupOf(t)))
      assert.ok(s.label.length <= 12, `${t.id}: ${s.label}`);
  }
});
