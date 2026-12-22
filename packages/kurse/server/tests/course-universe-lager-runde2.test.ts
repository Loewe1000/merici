import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import { answerOf, lager, type LagerSetup } from "../../src/course/universes/lager.ts";

const task = (id: string) => lagerTasks.find((item) => item.id === id)!;
const WORLDS = 60;
const seeds = Array.from({ length: WORLDS }, (_, seed) => seed);
const setupOf = (t: Task) => t.universeSetup as LagerSetup;
/** Number of the 60 graded worlds in which a Python program fails. */
const failures = (id: string, source: string): number => {
  const t = task(id);
  const program = fromCode(source, "python", t);
  return seeds.filter((seed) => evaluateProgram(gradedRound(t, seed), program).status !== "success").length;
};
const referencePasses = (id: string) => {
  const t = task(id);
  for (const seed of seeds) {
    const result = evaluateProgram(gradedRound(t, seed), t.solution);
    assert.equal(result.status, "success", `${id}#${seed}: ${result.message}`);
  }
};

const fahre =
  "def fahre_zu(ziel):\n    while arm_position() < ziel:\n        arm_right()\n    while arm_position() > ziel:\n        arm_left()\n\n";
const tausche =
  "def tausche(a, b):\n    if a != b:\n        fahre_zu(b)\n        grab()\n        fahre_zu(a)\n        swap()\n        fahre_zu(b)\n        drop()\n\n";
const selection =
  "for start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\n";

// ------------------------------------------------------------- Texte

test("lager-runde2: liste-funktion-bericht erklärt den Parameter statt „Reste des ersten Aufrufs“", () => {
  const t = task("liste-funktion-bericht");
  assert.doesNotMatch(t.description, /Haken für die Halle/);
  assert.match(t.description, /fährt den Arm einen Platz weiter\./);
  assert.match(t.tips![2], /rechnet nur mit der Liste, die du ihr übergibst/);
  assert.match(t.check!.prompt, /dreimal mit drei verschiedenen Listen/);
  const correct = t.check!.options.find((option) => option.id === t.check!.correct)!;
  assert.match(correct.label, /werte steht bei jedem Aufruf für die Liste/);
  assert.doesNotMatch(JSON.stringify(t), /Resten des ersten Aufrufs/);
});

test("lager-runde2: Hinweise sind Denkanstöße, die Fragen verraten sich nicht", () => {
  assert.equal(
    task("lager-lineare-suche").hint,
    "Was darf in der Bedingung zuerst stehen, damit nichts außerhalb des Regals gelesen wird?",
  );
  for (const t of lagerTasks) assert.ok(!t.tips!.includes(t.hint), t.id);
  assert.equal(task("lager-sortieren").tips![1], "Nach jedem Durchlauf steht eine Kiste mehr richtig. Wann ist die letzte richtig? So oft lohnt sich die Wiederholung.");
  assert.match(task("lager-inventur").check!.prompt, /regal\[3\]/);
  assert.match(task("baum-suchen").check!.prompt, /Du suchst die 7\. An der Wurzel steht 8\./);
});

test("lager-runde2: Weltmeldungen nennen Blocknamen statt Codenamen", () => {
  const meldungen = [
    evaluateProgram(task("baum-einfuegen"), fromCode("grab()\ntower_enter()\nplace_node()\ngrab()", "python", task("baum-einfuegen"))).message,
  ];
  const setup: LagerSetup = { crates: [0], auxSlots: 1, tower: { depth: 2, values: [] } };
  const state = lager.create(setup);
  state.row = 1;
  assert.throws(() => lager.run(state, "towerEnter", [], setup), /„Arm zum Regal“/);
  state.row = 0;
  lager.run(state, "towerEnter", [], setup);
  assert.throws(() => lager.run(state, "armRight", [], setup), /„Turm verlassen“/);
  for (const message of meldungen) assert.doesNotMatch(message, /\w+\(\)/, message);
});

// ------------------------------------------------------------- Rekursion

const unrolled = (order: "in" | "pre" | "post", depth = 4) => {
  const level = (k: number): string => {
    const last = k === depth;
    const left = last
      ? ""
      : `    if has_left():\n        tower_left()\n        l${k + 1}()\n        tower_up()\n`;
    const right = last
      ? ""
      : `    if has_right():\n        tower_right()\n        l${k + 1}()\n        tower_up()\n`;
    const write = "    write(node_value())\n";
    return `def l${k}${order}():\n`.replace(`l${k}${order}`, `l${k}`) +
      (order === "pre" ? write + left + right : order === "in" ? left + write + right : left + right + write) +
      "\n";
  };
  return Array.from({ length: depth }, (_, i) => level(depth - i)).join("");
};

test("lager-runde2: Mergesort und Quicksort verlangen Rekursion, Selection Sort scheitert", () => {
  for (const id of ["rek-mergesort", "rek-quicksort"]) {
    const t = task(id);
    assert.equal(t.requirements?.recursive, true, id);
    assert.equal(failures(id, fahre + tausche + selection), WORLDS, id);
    const result = evaluateProgram(gradedRound(t, 3), fromCode(fahre + tausche + selection, "python", t));
    assert.match(result.message, /selbst auf|nicht getauscht|kein Quicksort/, id);
    referencePasses(id);
  }
});

test("lager-runde2: Inorder, Preorder und Postorder verlangen Rekursion, eine Kette von Funktionen scheitert", () => {
  const inorder = `${unrolled("in")}tower_enter()\nl1()\ntower_exit()\n`;
  const prepost = `${unrolled("pre")}`.replace(/l(\d)/g, "p$1") + `${unrolled("post")}`.replace(/l(\d)/g, "q$1") + "tower_enter()\np1()\nq1()\ntower_exit()\n";
  assert.equal(task("baum-inorder").requirements?.recursive, true);
  assert.equal(task("baum-pre-post").requirements?.recursive, true);
  // Die ausgeschriebene Kette passt nicht in den Blockdeckel.
  for (const [id, chain] of [["baum-inorder", inorder], ["baum-pre-post", prepost]] as const)
    assert.throws(() => fromCode(chain, "python", task(id)), /höchstens (30|45) sind erlaubt/, id);
  // Auch ohne Deckel lehnt die Rekursionspflicht sie ab: nur sie, denn ohne sie löst die Kette die Welt.
  const t = task("baum-inorder");
  const open = { ...t, maxBlocks: undefined } as Task;
  const chain = fromCode(inorder, "python", open);
  assert.equal(evaluateProgram(gradedRound(open, 1), chain).status, "error");
  const lax = { ...gradedRound(open, 1), requirements: undefined } as Task;
  assert.equal(evaluateProgram(lax, chain).status, "success");
  referencePasses("baum-inorder");
  referencePasses("baum-pre-post");
});

// ------------------------------------------------------------- Insertion Sort

test("lager-runde2: Insertion Sort tauscht nur mit dem Nachbarn, Selection Sort scheitert", () => {
  const t = task("lager-insertionsort");
  assert.equal(failures("lager-insertionsort", fahre + tausche + selection), WORLDS);
  const result = evaluateProgram(gradedRound(t, 2), fromCode(fahre + tausche + selection, "python", t));
  assert.match(result.message, /nur mit dem Nachbarn tauschen\. Lass die Kiste Platz für Platz wandern\.|Blick auf einen Platz/);
  for (const seed of seeds) {
    const crates = setupOf(instantiateWorld(t, seed)).crates;
    const sorted = [...crates].sort((a, b) => a - b);
    assert.ok(
      crates.some((crate, i) => i - sorted.indexOf(crate) >= 3),
      `Keine kleine Kiste 3 Plätze vom Ziel: ${crates}`,
    );
  }
  for (const c of t.cases!) assert.ok(setupOf(c as unknown as Task).swapNeighbourOnly);
  referencePasses("lager-insertionsort");
});

// ------------------------------------------------------------- Bubblesort

test("lager-runde2: Bubblesort-Runden sind zu je einem Drittel sortiert, lang und kurz; feste Durchläufe scheitern", () => {
  const t = task("lager-bubblesort-frueh-fertig");
  let sorted = 0,
    long = 0;
  for (const seed of seeds) {
    const crates = setupOf(instantiateWorld(t, seed)).crates;
    const copy = [...crates];
    let passes = 0;
    for (let again = true; again; ) {
      again = false;
      for (let i = 0; i < copy.length - 1; i++)
        if (copy[i] > copy[i + 1]) {
          [copy[i], copy[i + 1]] = [copy[i + 1], copy[i]];
          again = true;
        }
      if (again) passes++;
    }
    if (passes === 0) sorted++;
    if (passes >= 3) long++;
  }
  assert.ok(sorted >= 12 && sorted <= 28, `sortiert: ${sorted}`);
  assert.ok(long >= 12, `mindestens 3 Durchläufe: ${long}`);
  const twoPasses =
    "for _ in range(2):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n";
  assert.ok(failures("lager-bubblesort-frueh-fertig", twoPasses) >= 35);
  referencePasses("lager-bubblesort-frueh-fertig");
});

// ------------------------------------------------------------- Raten

const guesses: [string, string[]][] = [
  ["lager-lineare-suche", ["write(-1)", "write(0)"]],
  ["lager-binaere-suche", ["write(-1)", "write(0)"]],
  ["rek-binaere-suche", ["write(-1)", "write(0)"]],
  ["baum-suchen", ["write(1)", "write(0)"]],
  ["stapel-klammern", ["write(1)", "write(0)"]],
  ["lager-schwerste-kiste", ["write(9)", "write(8)"]],
  ["baum-entartet", ["write(3)", "write(4)"]],
  ["dynamische-reihung", ["write(0)", "write(1)"]],
];

test("lager-runde2: feste Antworten scheitern in mindestens 90 % der Welten, die Referenz besteht immer", () => {
  for (const [id, programs] of guesses) {
    assert.ok((task(id).requirements?.extraRounds ?? 0) >= 2, id);
    for (const source of programs) {
      const failed = failures(id, source);
      assert.ok(failed >= 0.9 * WORLDS, `${id} ${source}: nur ${failed} von ${WORLDS} gescheitert`);
    }
    referencePasses(id);
  }
});

test("lager-runde2: bei Ein-Zahl-Antworten kommen beide Ausgänge etwa gleich oft vor", () => {
  const share = (id: string, pick: (answer: number[]) => boolean) => {
    const t = task(id);
    const hits = seeds.filter((seed) => pick(answerOf(setupOf(instantiateWorld(t, seed)))!)).length;
    assert.ok(hits >= 0.3 * WORLDS && hits <= 0.7 * WORLDS, `${id}: ${hits} von ${WORLDS}`);
  };
  share("lager-lineare-suche", ([a]) => a === -1);
  share("lager-binaere-suche", ([a]) => a === -1);
  share("rek-binaere-suche", ([a]) => a === -1);
  share("baum-suchen", ([a]) => a === 1);
  share("stapel-klammern", ([a]) => a === 1);
});

// ------------------------------------------------------------- Meldungen und Inventur

test("lager-runde2: Meldungen zur größten Zahl unterscheiden erfundene und zu kleine Zahlen", () => {
  const t = task("lager-schwerste-kiste");
  const start = (source: string) => evaluateProgram(t, fromCode(source, "python", t));
  assert.match(start("write(100)").message, /Ausgegeben wurde 100, aber keine Kiste im Regal trägt diese Zahl\./);
  assert.match(start("write(crate_value())").message, /Die größte Zahl im Regal ist größer\./);
});

test("lager-runde2: ohne Liste lässt sich die Rückwärtsausgabe nicht erzeugen", () => {
  const noReverse =
    "regal = []\nfor i in range(slot_count()):\n    regal.append(crate_value())\n    if i < slot_count() - 1:\n        arm_right()\nsumme = 0\nleer = 0\nfor i in range(length(regal)):\n    summe = summe + regal[i]\n    if regal[i] == 0:\n        leer = leer + 1\nwrite(summe)\nwrite(leer)\n";
  assert.equal(failures("lager-inventur", noReverse), WORLDS);
  assert.equal(failures("lager-inventur", "write(13)\nwrite(2)\n"), WORLDS);
  referencePasses("lager-inventur");
});

test("Welt-Runde 3: frühes Bubblesort-Ende hat Zusatzrunden, Swap mit sich selbst meldet den Grund", () => {
  const t = lagerTasks.find((item) => item.id === "lager-bubblesort-frueh-fertig")!;
  assert.equal(t.requirements?.extraRounds, 2);
  for (let seed = 0; seed < 60; seed++)
    assert.equal(evaluateProgram(gradedRound(t, seed), t.solution).status, "success", `seed ${seed}`);
  const self = lagerTasks.find((item) => item.id === "lager-umdrehen")!;
  const result = evaluateProgram(gradedRound(self, 1), fromCode("grab()\nswap()\n", "python", self));
  assert.match(result.message, /mit sich selbst/);
});

test("Stabil sortieren: die Referenz besteht über 60 Seeds", () => {
  const t = lagerTasks.find((item) => item.id === "lager-stabil-sortieren")!;
  for (const code of [toCode(t.solution, "python")])
    for (let seed = 0; seed < 60; seed++)
      assert.equal(evaluateProgram(gradedRound(t, seed), fromCode(code, "python", t)).status, "success", `seed ${seed}`);
});
