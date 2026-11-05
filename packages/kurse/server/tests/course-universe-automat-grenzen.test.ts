import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import type { AutomatSetup } from "../../src/course/universes/automat.ts";
import {
  automatKapitel2,
  automatReferences as R,
  automatTasks,
} from "../../src/course/universes/automatTasks.ts";
import type { AutomatonDef } from "../../src/course/universes/automatTypes.ts";

const task = (id: string) => automatTasks.find((t) => t.id === id)!;
const setupOf = (t: Task) => t.universeSetup as AutomatSetup;
const seeds = (n: number) =>
  Array.from({ length: n }, (_, i) => (i * 2654435761 + 99) >>> 0);
const run = (t: Task, def: AutomatonDef, seed: number) => {
  const round = gradedRound(t, seed);
  return evaluateProgram(
    round,
    fromCode(JSON.stringify(def), "automaton", round),
  );
};
const passes = (t: Task, def: AutomatonDef, n: number) =>
  seeds(n).filter((seed) => run(t, def, seed).status === "success").length;

/** A pushdown automaton that never touches its stack: only a counter in the states. */
const counter = (
  names: string[],
  accepting: string[],
  edges: [string, string, string][],
): AutomatonDef => ({
  kind: "keller",
  start: names[0],
  states: names.map((id, i) => ({
    id,
    name: id,
    x: 40 + 80 * i,
    y: 100,
    ...(accepting.includes(id) ? { accepting: true } : {}),
  })),
  transitions: edges.map(([from, read, to]) => ({
    from,
    read,
    to,
    pop: "",
    push: "",
  })),
});

test("keller: jede Aufgabe begrenzt die Zustände knapp über dem Referenzautomaten und nennt die Zahl", () => {
  const limits: [string, number, number][] = [
    ["keller-klammern", 2, 3],
    ["keller-anbn", 3, 4],
    ["keller-klammern2", 2, 3],
    ["gram-kontextfrei", 3, 4],
  ];
  for (const [id, reference, limit] of limits) {
    const t = task(id);
    assert.equal(setupOf(t).maxStates, limit, id);
    assert.ok(limit <= reference + 1, id);
    assert.match(
      t.description,
      new RegExp(`[Hh]öchstens ${limit} Zustände`),
      `${id}: Grenze im Text`,
    );
    // Jede Runde enthält ein Wort jenseits dessen, was die Zustände mitzählen können.
    for (const c of t.cases!) {
      const words = (c.universeSetup as AutomatSetup).words;
      assert.ok(
        words.some((w) => w.length >= 12),
        `${id}: langes Wort in jeder Runde`,
      );
    }
  }
});

test("keller: aufgerollte Zähler-DEAs ohne Kellerzugriff scheitern in allen Seeds", () => {
  // keller-klammern: Tiefenzähler 0..8 (neun Zustände).
  const depth = Array.from({ length: 9 }, (_, i) => `c${i}`);
  const klammern = counter(
    depth,
    ["c0"],
    depth.flatMap((id, i): [string, string, string][] => [
      ...(i < 8
        ? ([[id, "(", depth[i + 1]]] as [string, string, string][])
        : []),
      ...(i > 0
        ? ([[id, ")", depth[i - 1]]] as [string, string, string][])
        : []),
    ]),
  );
  const tooMany = (t: Task, def: AutomatonDef) =>
    seeds(40).every((seed) => {
      const r = run(t, def, seed);
      return r.status === "error" && /höchstens \d+\.? /.test(r.message);
    });
  assert.ok(tooMany(task("keller-klammern"), klammern));
  // Die Meldung erklärt, dass der Keller das Zählen übernimmt.
  assert.match(
    run(task("keller-klammern"), klammern, 1).message,
    /9 Zustände, erlaubt sind höchstens 3\. Ein Kellerautomat braucht keinen Zustand je Zählerstand/,
  );
  // keller-anbn: a-Zähler bis 8, danach rückwärts zählen.
  const up = Array.from({ length: 9 }, (_, i) => `a${i}`);
  const down = Array.from({ length: 8 }, (_, i) => `b${i}`);
  const anbn = counter(
    [...up, ...down],
    ["b0"],
    [
      ...up
        .slice(0, 8)
        .map((id, i): [string, string, string] => [id, "a", up[i + 1]]),
      ...up
        .slice(1)
        .map((id, i): [string, string, string] => [id, "b", down[i]]),
      ...down
        .slice(1)
        .map((id, i): [string, string, string] => [id, "b", down[i]]),
    ],
  );
  assert.ok(tooMany(task("keller-anbn"), anbn));
  // Auch ein kleiner Zähler innerhalb der Grenze besteht nie: Er scheitert an tiefen Wörtern.
  const small = counter(
    ["c0", "c1", "c2"],
    ["c0"],
    [
      ["c0", "(", "c1"],
      ["c1", "(", "c2"],
      ["c1", ")", "c0"],
      ["c2", ")", "c1"],
    ],
  );
  assert.equal(passes(task("keller-klammern"), small, 40), 0);
  const smallAnbn = counter(
    ["p", "q", "r", "s"],
    ["s"],
    [
      ["p", "a", "q"],
      ["q", "b", "s"],
      ["p", "b", "r"],
      ["r", "b", "r"],
    ],
  );
  assert.equal(passes(task("keller-anbn"), smallAnbn, 40), 0);
  // Die Referenzen bestehen weiterhin in allen Seeds.
  assert.equal(passes(task("keller-klammern"), R.klammern, 40), 40);
  assert.equal(passes(task("keller-anbn"), R.anbn, 40), 40);
  assert.equal(passes(task("keller-klammern2"), R.klammern2, 40), 40);
  assert.equal(passes(task("gram-kontextfrei"), R.ausdruck, 40), 40);
  // Zufallsrunden bringen längere Wörter als früher (bis 16 bzw. 14 Zeichen).
  for (const id of ["keller-klammern", "keller-anbn"])
    assert.ok(setupOf(task(id)).random!.maxLength >= 14, id);
});

test("automaten: die Zustandsgrenze bleibt nur, wo Minimieren das Ziel ist, und steht im Text", () => {
  const limited = automatTasks
    .filter((t) => setupOf(t).maxStates !== undefined && !setupOf(t).grammar)
    .filter((t) => setupOf(t).kind !== "keller")
    .map((t) => t.id);
  assert.deepEqual(limited.sort(), [
    "auto-analyse",
    "auto-invertierer",
    "auto-komplement",
    "auto-minimal",
    "auto-ohne-aaa",
    "auto-vollstaendig",
  ]);
  const words: Record<number, RegExp> = {
    1: /(einen|einem) Zustand/,
    2: /(zwei|2) Zustände/,
    3: /(drei|3) Zustände/,
    4: /(vier|4) Zustände/,
  };
  for (const id of limited) {
    const n = setupOf(task(id)).maxStates!;
    assert.match(task(id).description, words[n], `${id}: Grenze ${n} im Text`);
  }
  // Ein richtiger, größerer Automat besteht überall dort, wo kein Limit gilt.
  const parity: AutomatonDef = {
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
      ["g", "0", "g2"],
      ["g", "1", "u"],
      ["g2", "0", "g"],
      ["g2", "1", "u2"],
      ["u", "0", "u2"],
      ["u", "1", "g"],
      ["u2", "0", "u"],
      ["u2", "1", "g2"],
    ].map(([from, read, to]) => ({ from, read, to })),
  };
  assert.equal(passes(task("auto-gerade-einsen"), parity, 10), 10);
  // Dreistufiger Aufzug mit doppelten Zuständen bleibt richtig, auch größer als das Minimum.
  const bigger = structuredClone(R.aufzug) as AutomatonDef;
  bigger.states.push({ id: "extra", name: "extra", x: 5, y: 5 });
  assert.equal(passes(task("auto-aufzug"), bigger, 10), 10);
});

test("kapitel 2: Zustand als Gedächtnis zuerst, Grenzen endlicher Automaten in der Pflicht", () => {
  const ids = automatKapitel2.map((t) => t.id);
  assert.ok(ids.indexOf("auto-gerade-einsen") < ids.indexOf("auto-ohne-aaa"));
  assert.equal(ids[0], "auto-gerade-einsen");
  const roles = Object.fromEntries(automatKapitel2.map((t) => [t.id, t.role]));
  assert.equal(roles["auto-grenze"], "core");
  assert.equal(roles["auto-endet-auf-ab"], "challenge");
  // Die Übergangstabelle kommt in Kapitel 1 vor und wird in Kapitel 2 wieder aufgegriffen.
  assert.match(task("auto-tabelle").description, /Tabelle/);
  assert.match(task("auto-vollstaendig").description, /Ansicht „Tabelle“/);
});
