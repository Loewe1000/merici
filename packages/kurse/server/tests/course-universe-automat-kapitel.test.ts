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
import { gradedRound } from "../../src/course/worldRounds.ts";
import { UNIVERSES } from "../../src/course/universes/index.ts";
import type { AutomatSetup, AutomatState } from "../../src/course/universes/automat.ts";
import {
  automatKapitel1,
  automatKapitel2,
  automatKapitel3,
  automatKapitel4,
  automatReferences as R,
  automatTasks,
} from "../../src/course/universes/automatTasks.ts";
import {
  LANGUAGES,
  accepts,
  findDifference,
  outputOf,
  wordsUpTo,
} from "../../src/course/universes/automatSim.ts";
import type { AutomatonDef } from "../../src/course/universes/automatTypes.ts";

const chapters: [string, Task[]][] = [
  ["welt-automat", automatKapitel1],
  ["welt-automat-bauen", automatKapitel2],
  ["welt-automat-ausgabe", automatKapitel3],
  ["welt-automat-keller", automatKapitel4],
];
const seeds = (n: number) =>
  Array.from({ length: n }, (_, i) => (i * 2654435761 + 777) >>> 0);
const setupOf = (t: Task) => t.universeSetup as AutomatSetup;
const isGraph = (t: Task) => setupOf(t).mode === "graph";
/** Grammar tasks: the document is a grammar, not an automaton. */
const isGrammar = (t: Task) => !!setupOf(t).grammar;
/** Words fixed by the task (the learner judges or derives them), exactly one round. */
const isFixedGrammar = (t: Task) =>
  setupOf(t).grammar?.aufgabe === "erzeugt" ||
  setupOf(t).grammar?.aufgabe === "ableiten";
const FEATURES = [
  "repeat",
  "while",
  "if",
  "for",
  "set",
  "change",
  "math",
  "logic",
  "define",
  "call",
  "return",
  "write",
  "read",
  "lists",
  "item",
  "length",
  "append",
  "setItem",
  "number",
  "textPart",
];

/** Pass count of a fixed program over `n` graded rounds. */
function passes(
  t: Task,
  source: (round: Task) => string,
  language: "automaton" | "python",
  n: number,
): number {
  let pass = 0;
  for (const seed of seeds(n)) {
    const round = gradedRound(t, seed);
    if (
      evaluateProgram(round, fromCode(source(round), language, round))
        .status === "success"
    )
      pass++;
  }
  return pass;
}

test("kapitel: je Kapitel 7 Pflicht, 2 Transfer (Kapitel 3: 3), 1 Challenge, eindeutige IDs", () => {
  const ids = new Set<string>();
  for (const [chapterId, tasks] of chapters) {
    // Kapitel 3 hat eine Pflichtaufgabe mit Programm (nur ein neues Konzept) und drei Transferaufgaben.
    const transfer = chapterId === "welt-automat-ausgabe" ? 3 : 2;
    assert.equal(tasks.length, 8 + transfer, chapterId);
    assert.equal(tasks.filter((t) => t.role === "core").length, 7, chapterId);
    assert.equal(
      tasks.filter((t) => t.role === "transfer").length,
      transfer,
      chapterId,
    );
    assert.equal(
      tasks.filter((t) => t.role === "challenge").length,
      1,
      chapterId,
    );
    // Pflicht zuerst, dann die Kür.
    assert.deepEqual(
      tasks.map((t) => t.role),
      [
        ...Array(7).fill("core"),
        ...Array(transfer).fill("transfer"),
        "challenge",
      ],
      chapterId,
    );
    for (const t of tasks) {
      assert.equal(t.chapterId, chapterId);
      assert.equal(t.universe, "automat");
      assert.ok(!ids.has(t.id), `doppelt: ${t.id}`);
      ids.add(t.id);
    }
  }
  assert.equal(ids.size, 41);
  assert.deepEqual(
    automatTasks.map((t) => t.id),
    chapters.flatMap(([, tasks]) => tasks.map((t) => t.id)),
  );
  for (const old of [
    "auto-drehkreuz",
    "auto-codeschloss",
    "auto-gerade-einsen",
    "auto-endet-auf-ab",
    "auto-ampel",
    "auto-analyse",
    "auto-getraenke",
    "auto-als-programm",
    "auto-grenze",
    "gram-regulaer",
    "keller-klammern",
    "keller-anbn",
    "gram-ableiten",
    "gram-kontextfrei",
  ])
    assert.ok(ids.has(old), `${old} fehlt`);
});

test("kapitel: Bausteine in available existieren, Programmaufgaben haben die Bandbefehle", () => {
  const world = new Set(
    [...UNIVERSES.flatMap((u) => [...u.commands, ...u.queries])].map(
      (c) => c.name,
    ),
  );
  for (const t of automatTasks) {
    for (const feature of t.available)
      assert.ok(
        world.has(feature) || FEATURES.includes(feature),
        `${t.id}: ${feature}`,
      );
    assert.equal(new Set(t.available).size, t.available.length, t.id);
    if (isGraph(t)) assert.deepEqual(t.available, ["runAutomaton"], t.id);
    else
      assert.ok(
        t.available.includes("nextSymbol") && t.available.includes("hasSymbol"),
        t.id,
      );
  }
});

test("kapitel: Texte und Verständnisfragen", () => {
  const problems: string[] = [];
  const ok = (condition: boolean, message: string) => {
    if (!condition) problems.push(message);
  };
  for (const t of automatTasks) {
    assert.equal(t.tips!.length, 3, t.id);
    assert.equal(new Set(t.tips).size, 3, t.id);
    assert.ok(
      t.description.length >= 100 && t.description.length <= 600,
      `${t.id}: ${t.description.length}`,
    );
    const c = t.check!;
    assert.equal(c.options.length, 3, t.id);
    const label = (id: string) => c.options.find((o) => o.id === id)!.label;
    const right = label(c.correct).length;
    const wrong = c.options
      .filter((o) => o.id !== c.correct)
      .map((o) => o.label);
    const longest = Math.max(...wrong.map((l) => l.length));
    ok(right <= longest + 10, `${t.id}: ${right} gegen ${longest}`);
    ok(right / longest <= 1.15, `${t.id}: ${right} gegen ${longest}`);
    // Kein „denn/weil“ nur bei den Distraktoren.
    const reason = /\b(denn|weil)\b/;
    if (wrong.some((l) => reason.test(l)))
      ok(
        reason.test(label(c.correct)),
        `${t.id}: denn/weil nur bei Distraktoren`,
      );
    assert.ok(c.explanation.length > 40, t.id);
  }
  assert.deepEqual(problems, []);
  // Die richtige Antwort ist nicht überdurchschnittlich oft die längste.
  const longestRight = automatTasks.filter((t) => {
    const lengths = t.check!.options.map((o) => o.label.length);
    return lengths[Number(t.check!.correct)] === Math.max(...lengths);
  }).length;
  assert.ok(
    longestRight <= 0.4 * automatTasks.length,
    `${longestRight} von ${automatTasks.length}`,
  );
});

test("kapitel: Wortlisten mit kurzen und langen Grenzwörtern, Zufallswörter in der ersten Runde", () => {
  const problems: string[] = [];
  const ok = (condition: boolean, message: string) => {
    if (!condition) problems.push(message);
  };
  for (const t of automatTasks) {
    const rounds = t.cases!.map((c) => c.universeSetup as AutomatSetup);
    if (isFixedGrammar(t)) {
      ok(rounds.length === 1, `${t.id}: genau eine Runde`);
      ok(rounds[0].words.length >= 3, `${t.id}: Wörter`);
      continue;
    }
    ok(rounds.length >= 2 && rounds.length <= 4, t.id);
    ok(!!setupOf(t).random, `${t.id}: Zufallswörter`);
    const words = rounds.flatMap((r) => [...r.words, ...(r.probe ?? [])]);
    ok(
      words.some((w) => w.length <= 1),
      `${t.id}: kurzes Grenzwort`,
    );
    ok(
      words.some((w) => w.length >= 10),
      `${t.id}: langes Grenzwort`,
    );
    for (const r of rounds)
      for (const w of r.words)
        assert.ok(
          [...w].every((c) => r.alphabet.includes(c)),
          `${t.id}: ${w}`,
        );
  }
  assert.deepEqual(problems, []);
});

test("kapitel: Referenzen entsprechen ihrer Beschreibung (Sprache bzw. Ausgabe)", () => {
  const dea: [AutomatonDef, string[], (w: string) => boolean][] = [
    [
      R.lichtschalter,
      ["t", "h"],
      (w) => {
        let on = false;
        for (const c of w) on = c === "t" ? !on : false;
        return on;
      },
    ],
    [R.enthaeltAb, ["a", "b"], (w) => w.includes("ab")],
    [
      R.aufzug,
      ["h", "r"],
      (w) => {
        let floor = 0;
        for (const c of w)
          floor = Math.min(2, Math.max(0, floor + (c === "h" ? 1 : -1)));
        return floor === 2;
      },
    ],
    [
      R.bModDrei,
      ["a", "b"],
      (w) => [...w].filter((c) => c === "b").length % 3 !== 0,
    ],
    [R.beginntNichtMitA, ["a", "b"], (w) => !w.startsWith("a")],
    [R.beginntMitA, ["a", "b"], (w) => w.startsWith("a")],
    [R.passwort, ["b", "z"], (w) => w.includes("b") && w.includes("z")],
    [R.waschmaschine, ["z", "o", "s", "f"], (w) => /^(?:zo|zsfo)*zsf$/.test(w)],
    [R.praefixAb, ["a", "b"], (w) => w.startsWith("ab")],
    [R.abFolge, ["a", "b"], (w) => /^(?:ab)*$/.test(w)],
    [R.abFolgeTeil, ["a", "b"], (w) => /^(?:ab)*$/.test(w)],
    [R.reihenfolge, ["a", "b"], (w) => /^a*b*$/.test(w)],
    [R.ohneAaa, ["a", "b"], (w) => !w.includes("aaa")],
    [R.endetAufB2, ["a", "b"], (w) => w.endsWith("b")],
    [R.endetAufB4, ["a", "b"], (w) => w.endsWith("b")],
    [
      R.zweiSchalter,
      ["a", "b"],
      (w) =>
        [...w].filter((c) => c === "a").length % 2 === 0 &&
        [...w].filter((c) => c === "b").length % 2 === 1,
    ],
    [R.durchDrei, ["0", "1"], (w) => parseInt(w || "0", 2) % 3 === 0],
    [R.bezeichner, ["b", "z"], (w) => /^b[bz]*$/.test(w)],
    [R.aPlusBPlus, ["a", "b"], (w) => /^a+b+$/.test(w)],
  ];
  for (const [def, alphabet, language] of dea)
    for (const w of wordsUpTo(alphabet, alphabet.length > 2 ? 6 : 10))
      assert.equal(
        accepts(def, w),
        language(w),
        `${def.states.map((s) => s.id).join("/")}: „${w}“`,
      );

  const mealy: [AutomatonDef, (w: string) => string][] = [
    [
      R.invertierer,
      (w) => [...w].map((c) => (c === "0" ? "1" : "0")).join(","),
    ],
    [
      R.flanke,
      (w) => {
        let before = "0";
        return [...w]
          .map((c) => {
            const out = c === before ? "0" : "1";
            before = c;
            return out;
          })
          .join(",");
      },
    ],
    [
      R.parkhaus,
      (w) => {
        let cars = 0;
        return [...w]
          .map((c) => {
            if (c === "e") return cars < 2 ? (cars++, "auf") : "zu";
            return cars > 0 ? (cars--, "auf") : "zu";
          })
          .join(",");
      },
    ],
    [
      R.inkrement,
      (w) => {
        let carry = 1;
        return [...w]
          .map((c) => {
            const sum = Number(c) + carry;
            carry = sum > 1 ? 1 : 0;
            return String(sum % 2);
          })
          .join(",");
      },
    ],
  ];
  for (const [def, language] of mealy)
    for (const w of wordsUpTo(
      def.transitions
        .map((t) => t.read)
        .filter((x, i, a) => a.indexOf(x) === i),
      8,
    ))
      assert.equal(outputOf(def, w), language(w), `„${w}“`);

  for (const [def, name, alphabet] of [
    [R.klammern2, "klammern2", ["(", ")", "[", "]"]],
    [R.palindromGrammatik, "wcwr", ["a", "b", "c"]],
    [R.gleichAbKeller, "gleich-ab", ["a", "b"]],
  ] as [AutomatonDef, keyof typeof LANGUAGES, string[]][])
    for (const w of wordsUpTo(alphabet, alphabet.length === 4 ? 7 : 8))
      assert.equal(accepts(def, w), LANGUAGES[name](w), `${name}: „${w}“`);
  assert.equal(LANGUAGES.klammern2("([])"), true);
  assert.equal(LANGUAGES.klammern2("([)]"), false);
  assert.equal(LANGUAGES.klammern2("(]"), false);
});

test("kapitel: Referenzlösungen bestehen 40 Seeds in allen Darstellungen", () => {
  for (const t of automatTasks) {
    const programs = isGraph(t)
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
    // The stored solution runs on 40 seeds; the other representations on the first 6.
    seeds(40).forEach((seed, index) => {
      const round = gradedRound(t, seed);
      for (const program of index < 6 ? programs : programs.slice(0, 1)) {
        const result = evaluateProgram(round, program);
        assert.equal(
          result.status,
          "success",
          `${t.id}#${seed}: ${result.message}`,
        );
      }
    });
    assert.equal(evaluateProgram(t, []).status, "error", t.id);
    if (t.starter.length)
      assert.equal(
        evaluateProgram(t, t.starter).status,
        "error",
        `${t.id} starter`,
      );
  }
});

const definitionOf = (t: Task) =>
  JSON.parse(toCode(t.solution, "automaton")) as AutomatonDef;

/** All single-edit variants of an automaton. */
function mutants(def: AutomatonDef, outputs: string[]): AutomatonDef[] {
  const out: AutomatonDef[] = [];
  const copy = () => structuredClone(def);
  def.transitions.forEach((t, i) => {
    for (const s of def.states) {
      if (s.id === t.to) continue;
      const m = copy();
      m.transitions[i].to = s.id;
      out.push(m);
    }
    const dropped = copy();
    dropped.transitions.splice(i, 1);
    out.push(dropped);
    if (def.kind === "mealy")
      for (const o of outputs) {
        if (o === t.output) continue;
        const m = copy();
        m.transitions[i].output = o;
        out.push(m);
      }
    if (def.kind === "keller") {
      if (t.push) {
        const m = copy();
        m.transitions[i].push = t.push.slice(1);
        out.push(m);
      }
      if (t.pop) {
        const m = copy();
        m.transitions[i].pop = "";
        out.push(m);
      }
    }
  });
  if (def.kind !== "mealy")
    def.states.forEach((s, i) => {
      const m = copy();
      m.states[i].accepting = !s.accepting;
      out.push(m);
    });
  return out;
}

test("kapitel: Mutanten der Referenzautomaten scheitern, Konstanten ebenso", () => {
  for (const t of automatTasks.filter((x) => isGraph(x) && !isGrammar(x))) {
    const ref = definitionOf(t);
    const setup = setupOf(t);
    const rounds = seeds(2).map((seed) => gradedRound(t, seed));
    let tested = 0;
    for (const m of mutants(ref, setup.outputs ?? [])) {
      let different: boolean;
      if (setup.kind === "keller") {
        const name = setup.language!.name;
        const alphabet = setup.alphabet;
        different = wordsUpTo(alphabet, alphabet.length > 2 ? 6 : 8).some(
          (w) => accepts(m, w) !== LANGUAGES[name](w),
        );
      } else different = findDifference(m, ref, setup.alphabet) !== undefined;
      if (!different) continue;
      tested++;
      for (const round of rounds)
        assert.equal(
          evaluateProgram(
            round,
            fromCode(JSON.stringify(m), "automaton", round),
          ).status,
          "error",
          `${t.id}: Mutant besteht`,
        );
    }
    assert.ok(tested >= 3, `${t.id}: nur ${tested} Mutanten`);
    // Ein Zustand ohne Pfeile (Konstante) besteht nie.
    const constant = (accepting: boolean): AutomatonDef => ({
      ...structuredClone(ref),
      states: [
        {
          id: "k",
          name: "k",
          x: 100,
          y: 100,
          ...(accepting ? { accepting: true } : {}),
        },
      ],
      start: "k",
      transitions: setup.alphabet.map((read) => ({
        from: "k",
        to: "k",
        read,
        ...(ref.kind === "mealy" ? { output: setup.outputs![0] } : {}),
        ...(ref.kind === "keller" ? { pop: "", push: "" } : {}),
      })),
    });
    for (const accepting of [true, false])
      assert.equal(
        passes(t, () => JSON.stringify(constant(accepting)), "automaton", 6),
        0,
        `${t.id}: Konstante`,
      );
  }
});

test("kapitel: Programmaufgaben - Konstanten und typische Fehler scheitern, Ratequote unter 5 %", () => {
  const programs = automatTasks.filter((t) => !isGraph(t));
  assert.deepEqual(
    programs.map((t) => t.id),
    [
      "auto-prog-takt",
      "auto-als-programm",
      "auto-prog-parkhaus",
      "auto-prog-bezeichner",
      "auto-prog-inkrement",
    ],
  );
  for (const t of programs) {
    assert.equal(t.requirements?.authoredCases, true, t.id);
    // auto-prog-takt: Die Musterlösung ist selbst die Schleife mit konstanter Ausgabe.
    if (t.id === "auto-prog-takt") continue;
    const loop = (body: string, tail: string) =>
      `x = 0\nwhile has_symbol():\n${body}    next_symbol()\n${tail}`;
    const sources: string[] =
      setupOf(t).kind === "mealy"
        ? [
            loop("", ""),
            loop(`    emit("${setupOf(t).outputs![0]}")\n`, ""),
            loop(`    emit("${setupOf(t).outputs![1]}")\n`, ""),
          ]
        : [loop("", "accept()\n"), loop("", "reject()\n")];
    for (const source of sources)
      assert.ok(
        passes(t, () => source, "python", 60) <= 3,
        `${t.id}: ${source}`,
      );
  }
  const python = (t: Task) => toCode(t.solution, "python");
  const mutate = (t: Task, from: string | RegExp, to: string) => {
    const source = python(t);
    const next = source.replace(from, to);
    assert.notEqual(next, source, `${t.id}: ${from}`);
    return next;
  };
  const byId = (id: string) => automatTasks.find((t) => t.id === id)!;
  const checks: [string, string[]][] = [
    [
      "auto-prog-parkhaus",
      [
        mutate(byId("auto-prog-parkhaus"), "(belegt < 2)", "(belegt < 3)"),
        mutate(byId("auto-prog-parkhaus"), "(belegt < 2)", "(belegt < 1)"),
        mutate(byId("auto-prog-parkhaus"), "(belegt > 0)", "(belegt > 1)"),
        mutate(byId("auto-prog-parkhaus"), "(belegt + 1)", "(belegt + 2)"),
        mutate(byId("auto-prog-parkhaus"), "(belegt - 1)", "0"),
      ],
    ],
    [
      "auto-prog-bezeichner",
      [
        mutate(byId("auto-prog-bezeichner"), "zustand == 1", "zustand == 0"),
        mutate(byId("auto-prog-bezeichner"), "zustand == 1", "zustand != 2"),
        mutate(
          byId("auto-prog-bezeichner"),
          'symbol() == "b"',
          'symbol() == "z"',
        ),
        mutate(byId("auto-prog-bezeichner"), "zustand == 0", "true"),
      ],
    ],
    [
      "auto-prog-inkrement",
      [
        mutate(byId("auto-prog-inkrement"), "uebertrag = 1", "uebertrag = 0"),
        mutate(byId("auto-prog-inkrement"), "uebertrag = 0", "uebertrag = 1"),
        mutate(
          byId("auto-prog-inkrement"),
          'symbol() == "1"',
          'symbol() == "0"',
        ),
      ],
    ],
    [
      "auto-als-programm",
      [
        mutate(byId("auto-als-programm"), "zustand = 2", "zustand = 1"),
        mutate(
          byId("auto-als-programm"),
          "zustand = 0\n    next",
          "zustand = 1\n    next",
        ),
      ],
    ],
  ];
  for (const [id, sources] of checks)
    for (const source of sources) {
      const t = byId(id);
      // The mutated source might not parse as a valid mutation; failing to parse also means it does not pass.
      let pass = 0;
      for (const seed of seeds(40)) {
        const round = gradedRound(t, seed);
        try {
          if (
            evaluateProgram(round, fromCode(source, "python", round)).status ===
            "success"
          )
            pass++;
        } catch {
          /* does not parse: counts as failing */
        }
      }
      assert.ok(pass <= 2, `${id}: Mutant besteht ${pass}/40:\n${source}`);
    }
});

test("kapitel: vollständige und minimale Automaten werden verlangt", () => {
  const t = (id: string) => automatTasks.find((x) => x.id === id)!;
  // Unvollständig, aber richtig: scheitert an der Vollständigkeit.
  const incomplete = evaluateProgram(
    gradedRound(t("auto-vollstaendig"), 1),
    fromCode(
      JSON.stringify(R.abFolgeTeil),
      "automaton",
      t("auto-vollstaendig"),
    ),
  );
  assert.equal(incomplete.status, "error");
  assert.match(incomplete.message, /nicht vollständig/);
  const trapMissing = structuredClone(R.praefixAb);
  trapMissing.transitions = trapMissing.transitions.filter(
    (x) => !(x.from === "fehler"),
  );
  const noTrap = evaluateProgram(
    gradedRound(t("auto-praefix-ab"), 1),
    fromCode(JSON.stringify(trapMissing), "automaton", t("auto-praefix-ab")),
  );
  assert.match(noTrap.message, /nicht vollständig/);
  // Vierzustandsautomat besteht die Minimalitätsaufgabe nicht.
  const big = evaluateProgram(
    gradedRound(t("auto-minimal"), 1),
    fromCode(JSON.stringify(R.endetAufB4), "automaton", t("auto-minimal")),
  );
  assert.match(big.message, /4 Zustände, erlaubt sind höchstens 2/);
  // Ein Zähler (Differenz) schafft gleich-ab-Wörter bis Länge 4, nicht beliebig lange.
  const grenze = t("auto-grenze");
  assert.equal(grenze.role, "core");
  assert.equal(
    passes(grenze, () => JSON.stringify(R.gleichAbBis4), "automaton", 10),
    10,
  );
  const state = runProgram(grenze, grenze.solution).universe as AutomatState;
  assert.ok(state.runs.some((r) => r.extra && r.ok === false));
});
