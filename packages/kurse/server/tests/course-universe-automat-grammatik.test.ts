import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import type { AutomatSetup, AutomatState } from "../../src/course/universes/automat.ts";
import {
  automatKapitel4,
  automatReferences as R,
  automatTasks,
} from "../../src/course/universes/automatTasks.ts";
import { LANGUAGES, wordsUpTo } from "../../src/course/universes/automatSim.ts";
import {
  checkDerivation,
  findDerivation,
  generates,
  parseGrammar,
  safeGenerates,
  splitDerivation,
  successors,
  wordsOf,
} from "../../src/course/universes/automatGrammar.ts";
import {
  parseGrammarDoc,
  readSetup,
  serializeGrammarDoc,
} from "../../src/ui/course/universes/automatonModel.ts";

const task = (id: string) => automatTasks.find((t) => t.id === id)!;
const setupOf = (t: Task) => t.universeSetup as AutomatSetup;
const seeds = (n: number) =>
  Array.from({ length: n }, (_, i) => (i * 2654435761 + 4242) >>> 0);
const doc = (field: Record<string, unknown>) =>
  JSON.stringify({ kind: "grammatik", states: [], ...field });
const rules = (text: string, alphabet: string[], regular = false) => {
  const parsed = parseGrammar(text, {
    alphabet,
    ...(regular ? { regular } : {}),
  });
  assert.deepEqual(parsed.errors, [], text);
  return parsed.grammar!;
};
/** Result of the first seeded round (graded like on the server). */
const grade = (t: Task, text: string, seed = 1) => {
  const round = gradedRound(t, seed);
  return evaluateProgram(round, fromCode(text, "automaton", round));
};
/** Number of seeds (of n) that solve the task with this document. */
const passes = (t: Task, text: string, n: number) =>
  seeds(n).filter((seed) => grade(t, text, seed).status === "success").length;

test("grammatik: Regeltext wird gelesen, Fehler sind verständlich", () => {
  const g = rules("S -> aSb | ε", ["a", "b"]);
  assert.deepEqual(g.rules, [
    { lhs: "S", rhs: "aSb" },
    { lhs: "S", rhs: "" },
  ]);
  // Pfeil, ε und Zeilentrenner in anderer Schreibweise
  assert.deepEqual(rules("S → aSb ; S → eps", ["a", "b"]).rules, g.rules);
  const message = (text: string, alphabet = ["a", "b"], regular = false) =>
    parseGrammar(text, { alphabet, ...(regular ? { regular } : {}) }).errors[0];
  assert.match(message(""), /Schreibe zuerst Regeln/);
  assert.match(message("S aSb"), /fehlt der Pfeil/);
  assert.match(message("aS -> b"), /Links vom Pfeil steht „aS“/);
  assert.match(message("S -> aSc"), /„c“ vor/);
  assert.match(message("S -> aSb |"), /fehlt eine rechte Seite/);
  assert.match(message("S -> aTb"), /„T“ wird benutzt, hat aber keine Regel/);
  assert.match(message("T -> a"), /keine Regel für das Startsymbol S/);
  assert.match(message("S -> aεb"), /ε steht nur allein/);
  assert.match(
    parseGrammar("S -> a | b | ab", { alphabet: ["a", "b"], maxRules: 2 })
      .errors[0],
    /3 Regeln, erlaubt sind höchstens 2/,
  );
  assert.match(message("S -> aSb | ab", ["a", "b"], true), /nicht regulär/);
  assert.match(message("S -> Ab\nA -> a", ["a", "b"], true), /nicht regulär/);
  assert.deepEqual(
    parseGrammar("S -> aS | bA | b\nA -> ε", {
      alphabet: ["a", "b"],
      regular: true,
    }).errors,
    [],
  );
  assert.ok(message("S -> " + "a".repeat(30)).match(/zu lang/));
});

test("grammatik: Erkennung stimmt mit den benannten Sprachen überein (auch ε-Regeln, Linksrekursion)", () => {
  const check = (
    text: string,
    alphabet: string[],
    language: (w: string) => boolean,
    length = 8,
  ) => {
    const g = rules(text, alphabet);
    for (const w of wordsUpTo(alphabet, length))
      assert.equal(generates(g, w), language(w), `${text}: „${w}“`);
  };
  check("S -> aSb | ab", ["a", "b"], LANGUAGES.anbn, 10);
  check("S -> aSa | bSb | c", ["a", "b", "c"], LANGUAGES.wcwr, 7);
  check("S -> SS | (S) | ε", ["(", ")"], LANGUAGES.klammern, 10);
  // linksrekursiv und mit ε in der Mitte
  check("S -> Sa | A\nA -> bA | ε", ["a", "b"], (w) => /^b*a*$/.test(w), 7);
  check(
    "S -> AB\nA -> aA | ε\nB -> bB | ε",
    ["a", "b"],
    (w) => /^a*b*$/.test(w),
    7,
  );
  // Grammatik mit Nullable-Kette
  check(
    "S -> ABC\nA -> ε | a\nB -> ε | b\nC -> ε | c",
    ["a", "b", "c"],
    (w) => /^a?b?c?$/.test(w),
    5,
  );
  assert.equal(safeGenerates(rules("S -> S | a", ["a"]), "aa"), false);
});

test("grammatik: Ableitungen werden gefunden und Schritt für Schritt geprüft", () => {
  const g = rules("S -> aSbb | c", ["a", "b", "c"]);
  assert.deepEqual(findDerivation(g, "acbb"), ["S", "aSbb", "acbb"]);
  assert.equal(findDerivation(g, "acb"), undefined);
  assert.deepEqual(splitDerivation("S => aSbb ⇒ acbb"), ["S", "aSbb", "acbb"]);
  assert.deepEqual(splitDerivation("S => ε"), ["S", ""]);
  assert.deepEqual(successors(g, "aSbb"), ["aaSbbbb", "acbb"]);
  const ok = (text: string, word: string) => checkDerivation(g, text, word);
  assert.equal(ok("S => aSbb => acbb", "acbb").ok, true);
  assert.match(
    ok("aSbb => acbb", "acbb").message!,
    /beginnt immer mit dem Startsymbol S/,
  );
  // Schritt 2 ist erlaubt (aSbb -> aaSbbbb); die Ableitung endet aber noch mit S.
  assert.match(
    ok("S => aSbb => aaSbbbb", "acbb").message!,
    /noch ein Nichtterminal/,
  );
  assert.match(ok("S => aSbb => acb", "acbb").message!, /Schritt 2/);
  assert.match(ok("S => c => c", "c").message!, /enthält kein Nichtterminal/);
  assert.match(
    ok("S => aSbb => aacbbbb", "aacbbbb").message!,
    /zwei Schritte zu einem/,
  );
  assert.match(
    ok("S => c", "acbb").message!,
    /endet bei „c“, gesucht ist aber „acbb“/,
  );
  assert.match(ok("", "c").message!, /Leite „c“ ab/);
  assert.match(
    checkDerivation(g, "S => aSbb", "c", {}).message!,
    /Nichtterminal/,
  );
  // Linksableitung verlangt
  const two = rules("S -> AB\nA -> a\nB -> b", ["a", "b"]);
  assert.equal(
    checkDerivation(two, "S => AB => aB => ab", "ab", { leftmost: true }).ok,
    true,
  );
  assert.match(
    checkDerivation(two, "S => AB => Ab => ab", "ab", { leftmost: true })
      .message!,
    /Linksableitung/,
  );
  assert.equal(checkDerivation(two, "S => AB => Ab => ab", "ab").ok, true);
  assert.deepEqual(wordsOf(rules("S -> aSb | ab", ["a", "b"]), 6), [
    "ab",
    "aabb",
    "aaabbb",
  ]);
});

test("grammatik: Aufgabenformate, Anzahl und Rollen in Kapitel 4", () => {
  assert.equal(automatKapitel4.length, 10);
  const formats = automatKapitel4
    .filter((t) => setupOf(t).grammar)
    .map((t) => [t.id, setupOf(t).grammar!.aufgabe, t.role]);
  assert.deepEqual(formats, [
    ["gram-erzeugt", "erzeugt", "core"],
    ["gram-ableiten", "ableiten", "core"],
    ["gram-regulaer-ab", "entwerfen", "core"],
    ["gram-entwerfen-anbn", "entwerfen", "core"],
    ["gram-palindrom", "entwerfen", "transfer"],
  ]);
  for (const [id] of formats) {
    const t = task(id as string);
    assert.deepEqual(t.available, ["runAutomaton"]);
    assert.deepEqual(t.languages, ["automaton"]);
    // Das Dokument trägt states: [], sonst nimmt die Sprache „automaton“ es nicht an.
    const solution = JSON.parse(
      (t.solution[0] as { args: string[] }).args[0],
    ) as Record<string, unknown>;
    assert.equal(solution.kind, "grammatik");
    // Die Python-Darstellung des Programms verträgt kein „=“ im Text (es wäre eine Zuweisung).
    assert.doesNotMatch(
      (t.solution[0] as { args: string[] }).args[0],
      /=|\/\//,
      id as string,
    );
    assert.deepEqual(solution.states, []);
  }
  // Die Editor-Daten kommen aus dem Setup.
  const info = readSetup(setupOf(task("gram-ableiten"))).grammar!;
  assert.equal(info.aufgabe, "ableiten");
  assert.deepEqual(info.words, ["c", "acbb", "aacbbbb"]);
  assert.equal(info.given, "S -> aSbb | c");
  const design = readSetup(setupOf(task("gram-regulaer-ab"))).grammar!;
  assert.equal(design.regular, true);
  assert.equal(design.maxRules, 8);
  assert.equal(readSetup(setupOf(task("keller-klammern"))).grammar, undefined);
  // Dokument: Lesen und Schreiben ohne Verlust, fremde Werte werden ignoriert.
  const d = parseGrammarDoc(
    doc({ regeln: "S -> ab", urteile: { a: true, b: 3 } }),
  );
  assert.equal(d.regeln, "S -> ab");
  assert.deepEqual(d.urteile, { a: true });
  assert.equal(
    serializeGrammarDoc(
      { regeln: "S -> ab", ableitungen: {}, urteile: {} },
      "entwerfen",
    ),
    '{"kind":"grammatik","states":[],"regeln":"S -> ab"}',
  );
  assert.deepEqual(parseGrammarDoc("{"), {
    regeln: "",
    ableitungen: {},
    urteile: {},
  });
});

test("grammatik: Wörter beurteilen (gram-erzeugt) prüft jedes Urteil", () => {
  const t = task("gram-erzeugt");
  const words = setupOf(t).words;
  const verdicts = (
    JSON.parse((t.solution[0] as { args: string[] }).args[0]) as {
      urteile: Record<string, boolean>;
    }
  ).urteile;
  // Die Lösung entspricht der Beschreibung: n mal a, danach mindestens n mal b.
  for (const w of words) {
    const m = /^(a*)(b*)$/.exec(w);
    assert.equal(verdicts[w], !!m && m[2].length >= m[1].length, w);
  }
  assert.ok(Object.values(verdicts).filter(Boolean).length >= 5);
  assert.ok(Object.values(verdicts).filter((v) => !v).length >= 4);
  assert.equal(passes(t, doc({ urteile: verdicts }), 5), 5);
  // Jedes einzelne falsche Urteil scheitert und benennt ein Wort, nicht die ganze Lösung.
  for (const w of words) {
    const message = grade(
      t,
      doc({ urteile: { ...verdicts, [w]: !verdicts[w] } }),
    ).message;
    assert.match(
      message,
      new RegExp(
        `${w ? `„${w}“` : "das leere Wort"} als (nicht )?erzeugt markiert`,
      ),
    );
    assert.match(message, /Versuche, es von S aus abzuleiten/);
  }
  // Mehrere Fehler: der kürzeste wird genannt, dazu die Anzahl.
  const flipped = {
    ...verdicts,
    aabbb: !verdicts.aabbb,
    aab: !verdicts.aab,
    ab: !verdicts.ab,
  };
  const many = grade(t, doc({ urteile: flipped })).message;
  assert.match(many, /„ab“ als nicht erzeugt markiert/);
  assert.match(many, /3 von 12 Urteilen stimmen noch nicht/);
  // Alles gleich beantworten ist falsch, ein fehlendes Urteil wird gemeldet.
  for (const answer of [true, false])
    assert.equal(
      passes(
        t,
        doc({ urteile: Object.fromEntries(words.map((w) => [w, answer])) }),
        5,
      ),
      0,
    );
  const missing = grade(t, doc({ urteile: { ab: true } })).message;
  assert.match(
    missing,
    /noch nicht über alle Wörter entschieden \(es fehlen 11/,
  );
  assert.match(
    grade(t, R.klammern ? JSON.stringify(R.klammern) : "{}").message,
    /keinen Automaten, sondern eine Grammatik/,
  );
});

test("grammatik: Ableitungen (gram-ableiten) werden einzeln geprüft", () => {
  const t = task("gram-ableiten");
  const good = {
    c: "S => c",
    acbb: "S => aSbb => acbb",
    aacbbbb: "S => aSbb => aaSbbbb => aacbbbb",
  };
  assert.equal(passes(t, doc({ ableitungen: good }), 5), 5);
  // ⇒ und Zeilenumbrüche sind gleichwertig
  assert.equal(
    grade(
      t,
      doc({
        ableitungen: { ...good, aacbbbb: "S\n⇒ aSbb\n⇒ aaSbbbb\n⇒ aacbbbb" },
      }),
    ).status,
    "success",
  );
  const bad = (word: string, text: string) =>
    grade(t, doc({ ableitungen: { ...good, [word]: text } })).message;
  assert.match(
    bad("acbb", "S => acbb"),
    /Ableitung von „acbb“: Schritt 1 \(S ⇒ acbb\)/,
  );
  assert.match(
    bad("acbb", "aSbb => acbb"),
    /Ableitung von „acbb“: Eine Ableitung beginnt immer mit dem Startsymbol S/,
  );
  assert.match(
    bad("aacbbbb", "S => aSbb => aaSbbbb"),
    /noch ein Nichtterminal/,
  );
  assert.match(bad("aacbbbb", "S => aSbb => aaSbbbb => aacbbb"), /Schritt 3/);
  assert.match(bad("c", ""), /Leite „c“ ab/);
  const two = grade(t, doc({ ableitungen: { c: "S => c" } })).message;
  assert.match(two, /2 von 3 Ableitungen stimmen noch nicht/);
  assert.equal(passes(t, doc({ ableitungen: {} }), 3), 0);
  // Die Läufe zeigen die Satzformen als Schritte.
  const state = runProgram(t, t.solution).universe as AutomatState;
  const run = state.runs.find((r) => r.word === "acbb")!;
  assert.deepEqual(
    run.steps.map((s) => s.state),
    ["S", "aSbb", "acbb"],
  );
  assert.equal(run.ok, true);
});

test("grammatik: Entwerfen - die Referenzen bestehen, typische Fehlentwürfe scheitern in allen Seeds", () => {
  const cases: [string, string, [string, RegExp][]][] = [
    [
      "gram-entwerfen-anbn",
      "S -> aSb | ab",
      [
        [
          "S -> aSb | ε",
          /erzeugt das leere Wort, das Wort gehört aber nicht zur Sprache\. So entsteht es: S ⇒ ε/,
        ],
        ["S -> aSb", /erzeugt „ab“ nicht/],
        ["S -> aS | Sb | ab", /erzeugt „aab“, das Wort gehört aber nicht/],
        [
          "S -> ab | aabb | aaabbb | aaaabbbb",
          /erzeugt „aaaaabbbbb“ nicht|erzeugt „.*“ nicht/,
        ],
        [
          "S -> a | b | ab | aabb | aaabbb | aaaabbbb",
          /6 Regeln, erlaubt sind höchstens 4/,
        ],
        ["S -> aSbb | ab", /erzeugt „aabb“ nicht/],
        ["S -> aSb | ab | ba", /erzeugt „ba“/],
      ],
    ],
    [
      "gram-regulaer-ab",
      "S -> aA\nA -> aA | bB\nB -> bB | ε",
      [
        ["S -> aS | bA | ε\nA -> bA | ε", /erzeugt das leere Wort/],
        ["S -> aA\nA -> aA | bB\nB -> bB", /erzeugt „ab“ nicht/],
        [
          "S -> aA\nA -> aA | bB\nB -> bB | aB | ε",
          /erzeugt „abba“|erzeugt „aba“/,
        ],
        ["S -> aSb | ab", /nicht regulär/],
        ["S -> aA\nA -> aA | b", /erzeugt „abb“ nicht/],
      ],
    ],
    [
      "gram-palindrom",
      "S -> aSa | bSb | c",
      [
        ["S -> aSa | bSb | c | ε", /erzeugt das leere Wort/],
        ["S -> aSb | bSa | c", /erzeugt „aca“ nicht/],
        ["S -> aSa | bSb", /erzeugt „c“ nicht/],
        ["S -> aSa | c", /erzeugt „bcb“ nicht/],
        [
          "S -> aSa | bSb | c | cS",
          /erzeugt „cc“|erzeugt „.*“, das Wort gehört aber nicht/,
        ],
      ],
    ],
  ];
  for (const [id, reference, wrong] of cases) {
    const t = task(id);
    assert.equal(passes(t, doc({ regeln: reference }), 40), 40, id);
    for (const [text, message] of wrong) {
      assert.equal(passes(t, doc({ regeln: text }), 40), 0, `${id}: ${text}`);
      assert.match(
        grade(t, doc({ regeln: text })).message,
        message,
        `${id}: ${text}`,
      );
    }
    // leer und nur Unsinn scheitern mit Hinweis
    assert.match(
      grade(t, doc({ regeln: "" })).message,
      /Schreibe zuerst Regeln/,
    );
    assert.match(
      grade(t, doc({ regeln: "S ~ ab" })).message,
      /fehlt der Pfeil/,
    );
  }
  // Ein Wort wird auch dann gefunden, wenn nur die langen Probewörter scheitern.
  const hardcoded = "S -> ab | aabb | aaabbb | aaaabbbb";
  assert.match(
    grade(task("gram-entwerfen-anbn"), doc({ regeln: hardcoded })).message,
    /Deine Grammatik erzeugt „aaaaabbbbb“ nicht|Deine Grammatik erzeugt „.*“ nicht/,
  );
});

test("grammatik: Entwerfen - Zufallswörter und Läufe für die Ansicht", () => {
  const t = task("gram-entwerfen-anbn");
  const round = gradedRound(t, 7);
  const state = runProgram(round, round.solution).universe as AutomatState;
  const words = state.runs.map((r) => r.word);
  assert.ok(words.includes("aabb"), "feste Wörter laufen mit");
  assert.ok(
    state.runs.every((r) => r.ok),
    "die Referenz besteht alle Wörter",
  );
  // Erzeugte Wörter zeigen ihre Ableitung, nicht erzeugte nur das Startsymbol.
  const yes = state.runs.find((r) => r.word === "aabb")!;
  assert.deepEqual(
    yes.steps.map((s) => s.state),
    ["S", "aSb", "aabb"],
  );
  assert.equal(yes.accepted, true);
  const no = state.runs.find((r) => r.word === "aab")!;
  assert.equal(no.accepted, false);
  assert.deepEqual(
    no.steps.map((s) => s.state),
    ["S"],
  );
});
