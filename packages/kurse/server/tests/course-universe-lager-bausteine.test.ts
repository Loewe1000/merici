import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import {
  lager,
  type LagerSetup,
  type LagerState,
} from "../../src/course/universes/lager.ts";
import { UNIVERSES, pythonName, universeNames } from "../../src/course/universes/index.ts";
import { UniverseError } from "../../src/course/universes/types.ts";

const chapters = {
  "welt-lager": [
    "lager-erste-umlagerung",
    "lager-dreieckstausch",
    "lager-zahl-melden",
    "lager-merken",
    "lager-tracetabelle",
    "lager-reihe-rueckwaerts",
    "lager-luecken-zaehlen",
    "lager-kisten-zaehlen",
    "lager-schwerste-kiste",
    "lager-leichteste-kiste",
    "lager-groesste-nach-hinten",
    "lager-inventur",
    "liste-funktion-bericht",
    "lager-umdrehen",
  ],
  "welt-lager-suchen": [
    "lager-suche-vorhanden",
    "lager-erste-luecke",
    "lager-lineare-suche",
    "lager-suche-blicke",
    "lager-suche-sortiert-frueh",
    "lager-ist-sortiert",
    "lager-binaere-suche",
    "lager-binaer-blicke",
    "lager-suche-letzte",
    "lager-einfuegestelle",
    "lager-erste-passende-sortiert",
  ],
  "welt-lager-sortieren": [
    "lager-sortieren",
    "lager-bubblesort-frueh-fertig",
    "lager-bubble-invariante",
    "lager-selectionsort",
    "lager-selection-vergleiche",
    "lager-insertionsort",
    "lager-tauschzaehler",
    "lager-bubblesort-stabil",
    "lager-verfahren-vergleich",
    "lager-stabil-sortieren",
  ],
  "welt-lager-stapel": [
    "stapel-umdrehen",
    "stapel-ablesen",
    "stapel-zwei-tuerme",
    "band-reihenfolge",
    "band-umkehren",
    "band-rotieren",
    "stapel-maximum",
    "band-und-stapel",
    "dynamische-reihung",
    "stapel-klammern",
  ],
  "welt-lager-rekursion": [
    "rek-fahren",
    "rek-summe",
    "rek-maximum",
    "rek-binaere-suche",
    "rek-hanoi",
    "rek-hanoi-zuege",
    "rek-umdrehen",
    "rek-mergesort",
    "rek-quicksort",
    "rek-hanoi-protokoll",
    "rek-merge-selbst",
  ],
  "welt-lager-baum": [
    "baum-wurzel",
    "baum-kleinste",
    "baum-einfuegen",
    "baum-suchen",
    "baum-inorder",
    "baum-pre-post",
    "baum-hoehe",
    "baum-suchweg",
    "baum-blaetter",
    "baum-entartet",
  ],
} as const;
const newTasks = lagerTasks.filter((t) => t.chapterId !== "welt-lager");
const task = (id: string) => lagerTasks.find((item) => item.id === id)!;
const python = (id: string, source: string) => {
  const t = task(id);
  return evaluateProgram(t, fromCode(source, "python", t));
};
const run = (id: string, source: string) => {
  const t = task(id);
  return runProgram(t, fromCode(source, "python", t));
};
const helper = {
  fahre:
    "def fahre_zu(ziel):\n    while arm_position() < ziel:\n        arm_right()\n    while arm_position() > ziel:\n        arm_left()\n\n",
};

test("lager-bausteine: chapters hold the planned tasks, roles and difficulty", () => {
  for (const [chapter, ids] of Object.entries(chapters)) {
    const entries = lagerTasks.filter((t) => t.chapterId === chapter);
    assert.deepEqual(
      entries.map((t) => t.id),
      ids,
      chapter,
    );
    const core = entries.filter((t) => t.role === "core");
    assert.ok(
      core.length >= 7 && core.length <= 11,
      `${chapter}: ${core.length} core`,
    );
    assert.equal(entries[0].role, "core");
    entries.forEach((t, i) => {
      if (i && t.role === "core")
        assert.ok(
          t.difficulty >= entries[i - 1].difficulty,
          `${t.id} difficulty`,
        );
      assert.equal(t.universe, "lager");
      assert.equal(new Set(t.tips).size, 3, t.id);
      assert.ok(
        t.description.length >= 16 && t.description.length <= 600,
        t.id,
      );
      assert.ok(
        t.cases!.length >= (t.variableWorld ? 2 : 1) && t.cases!.length <= 13,
        t.id,
      );
    });
    // Core tasks come first: the challenges are unlocked by the core ones.
    const firstChallenge = entries.findIndex((t) => t.role !== "core");
    if (firstChallenge >= 0)
      assert.ok(
        entries.slice(firstChallenge).every((t) => t.role !== "core"),
        chapter,
      );
  }
  assert.equal(
    lagerTasks.filter((t) => t.chapterId === "welt-lager" && t.role === "core")
      .length,
    11,
  );
});

test("lager-bausteine: references solve every case in blocks, Python, JavaScript and Blockly", () => {
  for (const t of newTasks) {
    const programs = [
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
  }
});

test("lager-bausteine: references solve 40 random rounds within the step limit", () => {
  for (const t of newTasks) {
    let worst = 0;
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      const result = runProgram(round, t.solution);
      assert.equal(
        result.status,
        "success",
        `${t.id}#${seed}: ${result.message}`,
      );
      worst = Math.max(worst, result.ticks);
      // The learner needs room beyond the reference solution.
      assert.ok(
        result.ticks <
          (["rek-hanoi", "rek-hanoi-protokoll"].includes(t.id) ? 1500 : 700),
        `${t.id}#${seed}: ${result.ticks} ticks`,
      );
    }
    assert.ok(worst > 0);
  }
});

test("lager-bausteine: given starter programs are not yet solutions", () => {
  for (const t of newTasks) {
    if (!t.starter.length) continue;
    assert.notEqual(evaluateProgram(t, t.starter).status, "success", t.id);
  }
});

test("lager-bausteine: random rounds really differ between seeds, fixed worlds never", () => {
  for (const t of newTasks) {
    if (!t.variableWorld) {
      const shown = new Set(
        [0, 1, 7, 42].map((seed) =>
          JSON.stringify(instantiateWorld(t, seed).universeSetup),
        ),
      );
      assert.equal(shown.size, 1, `${t.id}: feste Welt`);
      continue;
    }
    if (t.id === "stapel-umdrehen" || t.id === "stapel-zwei-tuerme") continue;
    const rounds = new Set(
      Array.from({ length: 40 }, (_, seed) =>
        JSON.stringify(instantiateWorld(t, seed).universeSetup),
      ),
    );
    assert.ok(rounds.size >= 6, `${t.id}: ${rounds.size} different rounds`);
  }
});

test("lager-bausteine: the first chapter keeps its old state shape and statistics", () => {
  const setup: LagerSetup = { crates: [3, 0, 5] };
  const state = lager.create(setup);
  assert.deepEqual(Object.keys(state).sort(), [
    "arm",
    "handling",
    "held",
    "slots",
    "travel",
  ]);
  assert.deepEqual(
    lager.stats!(state, setup).map((row) => row.label),
    ["Greifer", "Handgriffe", "Fahrwege"],
  );
  // Counting looks stays off unless a setup asks for it.
  lager.ask(state, "crateAt", [0], setup);
  assert.equal(state.looks, undefined);
});

test("lager-bausteine: new names are unique across the worlds and well formed", () => {
  const names = new Map<string, string>();
  for (const universe of UNIVERSES)
    for (const item of [...universe.commands, ...universe.queries])
      for (const spelling of [item.name, pythonName(item.name)]) {
        const owner = names.get(spelling);
        assert.ok(
          !owner || owner === universe.id,
          `${spelling}: ${owner} und ${universe.id}`,
        );
        names.set(spelling, universe.id);
      }
  for (const name of [
    "armBack",
    "armFront",
    "armRow",
    "auxAt",
    "stackHeight",
    "stackTop",
    "beltFront",
    "beltLength",
    "crateTag",
    "towerEnter",
    "towerLeft",
    "towerRight",
    "towerUp",
    "placeNode",
    "towerExit",
    "nodeValue",
    "hasLeft",
    "hasRight",
    "atRoot",
    "slotMiddle",
  ])
    assert.ok(
      universeNames.has(name) && universeNames.has(pythonName(name)),
      name,
    );
  // Every task offers only names which exist in the world.
  const known = new Set(
    [...lager.commands, ...lager.queries].map((item) => item.name),
  );
  const language = new Set([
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
    "append",
    "length",
    "item",
    "number",
  ]);
  for (const t of newTasks)
    for (const entry of t.available)
      assert.ok(known.has(entry) || language.has(entry), `${t.id}: ${entry}`);
});

// ------------------------------------------------------------- mechanics

const act = (state: LagerState, setup: LagerSetup, ...names: string[]) => {
  for (const name of names) lager.run(state, name, [], setup);
};
const fails = (
  state: LagerState,
  setup: LagerSetup,
  name: string,
  pattern: RegExp,
) =>
  assert.throws(
    () => lager.run(state, name, [], setup),
    (error) => error instanceof UniverseError && pattern.test(error.message),
    `${name} should fail with ${pattern}`,
  );

test("lager-bausteine: a stack gives back the top crate first (LIFO)", () => {
  const setup: LagerSetup = {
    crates: [0, 0],
    stacks: [0, 1],
    stackCrates: { 0: [1, 2, 3] },
  };
  const state = lager.create(setup);
  assert.equal(lager.ask(state, "crateValue", [], setup), 3);
  assert.equal(lager.ask(state, "stackHeight", [], setup), 3);
  assert.equal(lager.ask(state, "stackTop", [], setup), 3);
  act(state, setup, "grab");
  assert.equal(state.held, 3);
  assert.equal(lager.ask(state, "stackHeight", [], setup), 2);
  assert.equal(lager.ask(state, "crateAt", [0], setup), 2);
  act(state, setup, "armRight", "drop", "armLeft", "grab", "armRight", "drop");
  assert.deepEqual(state.piles, [[1], [3, 2]]);
  act(state, setup, "armLeft", "grab", "armRight", "drop");
  assert.deepEqual(state.piles![1], [3, 2, 1]);
  act(state, setup, "armLeft");
  fails(state, setup, "grab", /Stapel auf Platz 0 ist leer/);
  assert.equal(lager.ask(state, "stackTop", [], setup), 0);
  // Stacks have a limit.
  const small: LagerSetup = {
    crates: [0, 0],
    stacks: [0, 1],
    stackCrates: { 0: [1, 2, 3] },
    stackMax: 2,
  };
  const full = lager.create(small);
  act(
    full,
    small,
    "grab",
    "armRight",
    "drop",
    "armLeft",
    "grab",
    "armRight",
    "drop",
    "armLeft",
    "grab",
    "armRight",
  );
  fails(full, small, "drop", /Stapel ist voll/);
  // Swapping makes no sense on a stack.
  fails(state, setup, "swap", /Der Greifer ist leer|Tauschen/);
  act(lager.create(setup), setup);
  const held = lager.create(setup);
  act(held, setup, "grab");
  fails(held, setup, "swap", /kein Tauschen/);
});

test("lager-bausteine: Hanoi rule rejects a big crate on a small one", () => {
  const setup: LagerSetup = {
    crates: [0, 0, 0],
    stacks: [0, 1, 2],
    stackCrates: { 0: [3, 2, 1] },
    noBiggerOnSmaller: true,
  };
  const state = lager.create(setup);
  act(state, setup, "grab", "armRight", "drop", "armLeft", "grab", "armRight");
  fails(
    state,
    setup,
    "drop",
    /Regel verletzt.*Kiste 2 darf nicht auf die kleinere Kiste 1/,
  );
  act(state, setup, "armRight", "drop");
  assert.deepEqual(state.piles, [[3], [1], [2]]);
  // Through the program: the engine reports the message.
  const hanoi = task("rek-hanoi");
  const result = runProgram(
    hanoi,
    fromCode(
      "grab()\narm_right()\ndrop()\narm_left()\ngrab()\narm_right()\ndrop()",
      "python",
      hanoi,
    ),
  );
  assert.equal(result.status, "error");
  assert.match(result.message, /Regel verletzt/);
});

test("lager-bausteine: the belt is a queue and brings new crates behind", () => {
  const setup: LagerSetup = {
    crates: [0, 0],
    belt: { slot: 0, incoming: [4, 5, 6], onBelt: 1 },
  };
  const state = lager.create(setup);
  assert.equal(lager.ask(state, "beltFront", [], setup), 4);
  assert.equal(lager.ask(state, "beltLength", [], setup), 1);
  act(state, setup, "grab");
  assert.equal(state.held, 4);
  // The next crate has arrived at the back.
  assert.equal(lager.ask(state, "beltFront", [], setup), 5);
  assert.equal(lager.ask(state, "beltLength", [], setup), 1);
  act(state, setup, "drop");
  assert.deepEqual(state.belt!.queue, [5, 4], "drop appends at the back");
  act(state, setup, "grab");
  assert.equal(state.held, 5, "grab takes the front");
  assert.equal(lager.ask(state, "crateAt", [0], setup), 4);
  assert.deepEqual(state.belt!.queue, [4, 6]);
  act(state, setup, "armRight", "drop", "armLeft", "grab", "armRight");
  fails(state, setup, "drop", /belegt/);
  fails(
    lager.create({ crates: [0], belt: { slot: 0, incoming: [] } }),
    { crates: [0], belt: { slot: 0, incoming: [] } },
    "grab",
    /Band liegt gerade keine Kiste/,
  );
  assert.throws(
    () =>
      lager.ask(lager.create({ crates: [0] }), "beltFront", [], {
        crates: [0],
      }),
    /kein Förderband/,
  );
});

test("lager-bausteine: the auxiliary shelf is a second row, read by auxAt only", () => {
  const setup: LagerSetup = { crates: [5, 0, 7], auxSlots: 3 };
  const state = lager.create(setup);
  assert.equal(lager.ask(state, "armRow", [], setup), 0);
  act(state, setup, "grab", "armBack");
  assert.equal(lager.ask(state, "armRow", [], setup), 1);
  assert.equal(
    lager.ask(state, "crateValue", [], setup),
    0,
    "the back row is empty",
  );
  act(state, setup, "drop");
  assert.equal(lager.ask(state, "auxAt", [0], setup), 5);
  assert.equal(
    lager.ask(state, "crateAt", [0], setup),
    0,
    "the camera reads only the front row",
  );
  fails(state, setup, "armBack", /schon hinten/);
  act(state, setup, "armRight", "armRight", "armFront");
  assert.equal(lager.ask(state, "crateValue", [], setup), 7);
  fails(state, setup, "armFront", /schon vorn/);
  assert.throws(
    () => lager.ask(state, "auxAt", [3], setup),
    /Platz 3 gibt es nicht/,
  );
  const plain = lager.create({ crates: [1] });
  fails(plain, { crates: [1] }, "armBack", /kein Hilfsregal/);
  // Short aux row: the arm may not turn behind a slot without a back place.
  const short: LagerSetup = { crates: [1, 2, 3], auxSlots: 2 };
  const shortState = lager.create(short);
  act(shortState, short, "armRight", "armRight");
  fails(shortState, short, "armBack", /Hinter Platz 2 gibt es kein Hilfsregal/);
  // Leftovers on the aux shelf are reported.
  const left = lager.create(setup);
  act(left, setup, "grab", "armBack", "drop");
  assert.match(
    lager.goal(left, setup, { output: [], variables: {}, steps: 4 }).join(" "),
    /Hilfsregal stehen noch Kisten/,
  );
});

test("lager-bausteine: the tower follows heap order and rejects impossible moves", () => {
  const setup: LagerSetup = {
    crates: [0],
    belt: { slot: 0, incoming: [4, 9], onBelt: 2 },
    tower: { depth: 2, values: [5] },
  };
  const state = lager.create(setup);
  assert.throws(
    () => lager.ask(state, "nodeValue", [], setup),
    /nicht im Turm/,
  );
  fails(state, setup, "towerLeft", /nicht im Turm/);
  act(state, setup, "towerEnter");
  fails(state, setup, "towerEnter", /schon im Turm/);
  assert.equal(lager.ask(state, "atRoot", [], setup), true);
  assert.equal(lager.ask(state, "nodeValue", [], setup), 5);
  assert.equal(lager.ask(state, "hasLeft", [], setup), false);
  fails(state, setup, "towerUp", /schon an der Wurzel/);
  fails(state, setup, "placeNode", /Greifer ist leer/);
  fails(state, setup, "grab", /Kiste im Knoten ablegen/);
  fails(state, setup, "armRight", /Turm verlassen/);
  act(state, setup, "towerExit", "grab", "towerEnter");
  fails(state, setup, "placeNode", /schon belegt \(Kiste 5\)/);
  act(state, setup, "towerLeft");
  assert.equal(lager.ask(state, "nodeValue", [], setup), 0);
  assert.equal(lager.ask(state, "atRoot", [], setup), false);
  fails(state, setup, "towerLeft", /leer, darunter gibt es nichts/);
  act(state, setup, "placeNode");
  assert.deepEqual(state.tower!.nodes, [5, 4, 0]);
  act(state, setup, "towerUp");
  assert.equal(lager.ask(state, "hasLeft", [], setup), true);
  assert.equal(lager.ask(state, "hasRight", [], setup), false);
  act(state, setup, "towerRight");
  act(state, setup, "towerExit", "grab", "towerEnter", "towerRight");
  act(state, setup, "placeNode", "towerLeft".replace("Left", "Up"));
  // Only 2 levels: the node of level 2 has no children.
  act(state, setup, "towerLeft");
  fails(state, setup, "towerLeft", /nur 2 Ebenen/);
  assert.match(
    lager.goal(state, setup, { output: [], variables: {}, steps: 0 }).join(" "),
    /steckt noch im Turm/,
  );
});

test("lager-bausteine: looks are counted per place and capped by maxLooks", () => {
  const setup: LagerSetup = { crates: [1, 2, 3, 4], maxLooks: 2 };
  const state = lager.create(setup);
  lager.ask(state, "crateAt", [1], setup);
  lager.ask(state, "crateAt", [1], setup);
  assert.equal(state.looks, 1, "the same place counts once");
  lager.ask(state, "crateAt", [2], setup);
  assert.throws(
    () => lager.ask(state, "crateAt", [3], setup),
    (error) =>
      error instanceof UniverseError &&
      /3\. verschiedene Blick.*Erlaubt sind 2/.test(error.message),
  );
  assert.equal(state.looks, 2);
  assert.match(
    lager.stats!(state, setup).find((row) => row.label === "Blicke")!.value,
    /2 von 2/,
  );
  // After crates moved, the same place costs again.
  const moving: LagerSetup = { crates: [1, 2], countLooks: true };
  const s = lager.create(moving);
  lager.ask(s, "crateAt", [0], moving);
  act(s, moving, "grab", "drop");
  lager.ask(s, "crateAt", [0], moving);
  assert.equal(s.looks, 2);
});

test("lager-bausteine: marks travel with the crates", () => {
  const setup: LagerSetup = {
    crates: [2, 1, 0],
    tags: [7, 8, 0],
    stable: true,
    sorted: true,
  };
  const state = lager.create(setup);
  act(state, setup, "grab", "armRight", "swap");
  assert.deepEqual(state.tags, [0, 7, 0]);
  assert.equal(state.heldTag, 8);
  act(state, setup, "armLeft", "drop");
  assert.deepEqual(state.tags, [8, 7, 0]);
  assert.equal(lager.ask(state, "crateTag", [], setup), 8);
  assert.deepEqual(
    lager.goal(state, setup, { output: [], variables: {}, steps: 0 }),
    [],
  );
  const wrong = lager.create({ crates: [1, 1], tags: [2, 1], stable: true });
  assert.match(
    lager
      .goal(
        wrong,
        { crates: [1, 1], tags: [2, 1], stable: true },
        { output: [], variables: {}, steps: 0 },
      )
      .join(" "),
    /nicht stabil/,
  );
});

// ------------------------------------------------------------- tasks with typical wrong programs

test("lager-bausteine: wrong programs of the search and sort chapter fail with feedback", () => {
  assert.equal(
    python("lager-lineare-suche", "gesucht = read()\nwrite(-1)").status,
    "error",
  );
  assert.match(
    python("lager-lineare-suche", "gesucht = read()\nwrite(crate_at(0))")
      .message,
    /Ausgegeben wurde|Ausgabe|erwartet/,
  );
  // A linear scan inside the binary search task uses too many looks.
  const linear = python(
    "lager-binaere-suche",
    "gesucht = read()\ni = 0\nwhile i < slot_count() and crate_at(i) != gesucht:\n    i = i + 1\nif i == slot_count():\n    write(-1)\nelse:\n    write(i)\n",
  );
  assert.equal(linear.status, "error");
  assert.match(linear.message, /Blick|Plätze angesehen/);
  // Selection sort needs few handlings; a bubble sort with swaps exceeds the limit.
  const bubble = python(
    "lager-selectionsort",
    helper.fahre +
      "for _ in range(slot_count() - 1):\n    fahre_zu(0)\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n",
  );
  assert.equal(bubble.status, "error");
  assert.match(bubble.message, /Erlaubt sind|gegriffen/);
  // One insertion step is not enough.
  assert.equal(
    python(
      "lager-insertionsort",
      helper.fahre +
        "fahre_zu(1)\nwhile arm_position() > 0 and crate_at(arm_position() - 1) > crate_value():\n    grab()\n    arm_left()\n    swap()\n    arm_right()\n    drop()\n    arm_left()\n",
    ).status,
    "error",
  );
  // Bubble sort without the early exit drives too far on a sorted row.
  const full = python(
    "lager-bubblesort-frueh-fertig",
    "for _ in range(slot_count() - 1):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n",
  );
  assert.equal(full.status, "error");
  assert.match(full.message, /gefahren|Erlaubt sind/);
  // The given program is wrong, a small fix makes it right.
  const detect = task("lager-verfahren-vergleich");
  assert.notEqual(evaluateProgram(detect, detect.starter).status, "success");
  assert.match(
    evaluateProgram(detect, detect.starter).message,
    /Ausgegeben|Ausgabe|aus/,
  );
  // An unstable sort (also swaps equal crates) loses the order of equal numbers.
  const unstable = python(
    "lager-stabil-sortieren",
    "for _ in range(slot_count() - 1):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() >= crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n",
  );
  assert.equal(unstable.status, "error");
  assert.match(unstable.message, /nicht stabil/);
  // Selection sort is not stable either.
  const selection = python(
    "lager-stabil-sortieren",
    helper.fahre +
      "def tausche(a, b):\n    if a != b:\n        fahre_zu(b)\n        grab()\n        fahre_zu(a)\n        swap()\n        fahre_zu(b)\n        drop()\n\nfor start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\n",
  );
  assert.equal(selection.status, "error");
  assert.match(selection.message, /nicht stabil/);
});

test("lager-bausteine: wrong programs of the stack and belt chapter fail with feedback", () => {
  // Only one crate moved.
  const one = python("stapel-umdrehen", "grab()\narm_right()\ndrop()");
  assert.equal(one.status, "error");
  assert.match(one.message, /Stapel|Kisten/);
  // Taking from an empty stack.
  assert.match(
    run(
      "stapel-umdrehen",
      "for _ in range(6):\n    grab()\n    arm_right()\n    drop()\n    arm_left()",
    ).message,
    /leer/,
  );
  // Everything to one stack is not a separation.
  const togetherSource =
    "while stack_height() > 0:\n    grab()\n    arm_right()\n    drop()\n    arm_left()\n";
  assert.equal(python("stapel-zwei-tuerme", togetherSource).status, "error");
  assert.match(
    run("stapel-zwei-tuerme", togetherSource).message,
    /Stapel bei Platz/,
  );
  // Only the first belt crate reaches the shelf.
  const first = python("band-reihenfolge", "grab()\narm_right()\ndrop()\n");
  assert.equal(first.status, "error");
  assert.match(first.message, /noch nicht wie verlangt/);
  // Moving belt crates straight onto the shelf ignores the wanted order.
  const direct = python(
    "band-und-stapel",
    helper.fahre +
      "platz = 2\nfor i in range(length(read())):\n    fahre_zu(0)\n    grab()\n    fahre_zu(platz)\n    drop()\n    platz = platz + 1\n",
  );
  assert.equal(direct.status, "error");
  assert.match(direct.message, /noch nicht wie verlangt/);
  // A fixed answer does not check brackets.
  const always = python("stapel-klammern", "write(1)");
  assert.equal(always.status, "error");
  assert.match(always.message, /Ausgegeben wurde 1, erwartet ist 0/);
  // Only counting the brackets: the sequence 1 2 4 5 has matching numbers but wrong nesting.
  assert.equal(
    python(
      "stapel-klammern",
      "offen = 0\nwhile belt_length() > 0:\n    arm_left()\n    grab()\n    if held_value() <= 3:\n        offen = offen + 1\n    else:\n        offen = offen - 1\n    arm_right()\n    arm_right()\n    drop()\n    arm_left()\nif offen == 0:\n    write(1)\nelse:\n    write(0)\n",
    ).status,
    "error",
  );
  // Without shifting, the new crate cannot be dropped on an occupied place.
  const jam = run("dynamische-reihung", "arm_left()");
  assert.equal(jam.status, "error");
  const overwrite = run("dynamische-reihung", "grab()\narm_right()\ndrop()");
  assert.equal(overwrite.status, "error");
  assert.match(overwrite.message, /belegt/);
});

test("lager-bausteine: wrong programs of the recursion chapter fail with feedback", () => {
  // Linear recursion looks at too many places.
  const linear = python(
    "rek-binaere-suche",
    "def suche(i, gesucht):\n    if i >= slot_count():\n        return -1\n    if crate_at(i) == gesucht:\n        return i\n    return suche(i + 1, gesucht)\n\nwrite(suche(0, read()))\n",
  );
  assert.equal(linear.status, "error");
  assert.match(linear.message, /Blick|Plätze angesehen/);
  // Missing base case: the recursion ends in an error, not in an endless run.
  const endless = python(
    "rek-binaere-suche",
    "def suche(links, rechts, gesucht):\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        return mitte\n    if crate_at(mitte) < gesucht:\n        return suche(mitte, rechts, gesucht)\n    return suche(links, mitte, gesucht)\n\nwrite(suche(0, slot_count() - 1, read()))\n",
  );
  assert.equal(endless.status, "error");
  // Hanoi without the helper tower breaks the size rule.
  const hanoi = python(
    "rek-hanoi",
    task("rek-hanoi").starter.length
      ? toCode(task("rek-hanoi").starter, "python") +
          "\nbewege(0, 2)\nbewege(0, 2)\n"
      : "",
  );
  assert.equal(hanoi.status, "error");
  assert.match(hanoi.message, /Regel verletzt|noch nicht/);
  // Mergesort given as-is (no recursion) leaves the row unsorted.
  const merge = task("rek-mergesort");
  const halves = evaluateProgram(
    merge,
    fromCode(
      toCode(merge.starter, "python") + "\nzusammenfuehren(0, 1, 3)\n",
      "python",
      merge,
    ),
  );
  assert.equal(halves.status, "error");
  assert.match(halves.message, /sortiert|Kisten/);
  // A single partition step is not a complete Quicksort.
  const quick = python(
    "rek-quicksort",
    toCode(task("rek-quicksort").starter, "python") +
      "\npivot = crate_at(slot_count() - 1)\ngrenze = 0\nfor j in range(0, slot_count() - 1):\n    if crate_at(j) < pivot:\n        tausche(grenze, j)\n        grenze = grenze + 1\ntausche(grenze, slot_count() - 1)\n",
  );
  assert.equal(quick.status, "error");
  assert.match(quick.message, /sortiert/);
});

test("lager-bausteine: wrong programs of the tower chapter fail with feedback", () => {
  // Mirrored insertion builds the wrong tree.
  const mirrored = python(
    "baum-einfuegen",
    "while belt_length() > 0:\n    grab()\n    tower_enter()\n    while node_value() != 0:\n        if held_value() > node_value():\n            tower_left()\n        else:\n            tower_right()\n    place_node()\n    tower_exit()\n",
  );
  assert.equal(mirrored.status, "error");
  assert.match(mirrored.message, /Turm sieht noch nicht richtig aus/);
  // Forgetting to leave the tower stops the next grab.
  const stuck = run(
    "baum-einfuegen",
    "grab()\ntower_enter()\nplace_node()\ngrab()",
  );
  assert.equal(stuck.status, "error");
  assert.match(stuck.message, /tower_exit|Turm/);
  // Looking at five nodes is one look too many for a tower with four levels.
  const everything = python(
    "baum-suchen",
    "tower_enter()\nwrite(node_value())\ntower_left()\nwrite(node_value())\ntower_up()\ntower_right()\nwrite(node_value())\ntower_left()\nwrite(node_value())\ntower_up()\ntower_right()\nwrite(node_value())\n",
  );
  assert.equal(everything.status, "error");
  assert.match(everything.message, /5\. verschiedene Blick/);
  // Preorder instead of inorder.
  const pre = python(
    "baum-inorder",
    "def tour():\n    write(node_value())\n    if has_left():\n        tower_left()\n        tour()\n        tower_up()\n    if has_right():\n        tower_right()\n        tour()\n        tower_up()\n\ntower_enter()\ntour()\ntower_exit()\n",
  );
  assert.equal(pre.status, "error");
  assert.match(pre.message, /Ausgegeben wurde/);
  // Leaving out the exit.
  const noExit = python(
    "baum-pre-post",
    "def a():\n    write(node_value())\n    if has_left():\n        tower_left()\n        a()\n        tower_up()\n    if has_right():\n        tower_right()\n        a()\n        tower_up()\n\ntower_enter()\na()\n",
  );
  assert.equal(noExit.status, "error");
  // Going down too far.
  assert.match(
    run(
      "baum-inorder",
      "tower_enter()\ntower_left()\ntower_left()\ntower_left()\ntower_left()",
    ).message,
    /Ebenen|leer/,
  );
  // The tower stays flat? Not for sorted input: writing the number of crates gives a wrong answer for nothing.
  const guess = python("baum-entartet", "write(3)");
  assert.equal(guess.status, "error");
});

test("lager-bausteine: Hanoi, mergesort and quicksort stay within the step limit on bad rounds", () => {
  const worst = (id: string, setups: LagerSetup[]) => {
    const t = task(id);
    for (const setup of setups) {
      const round: Task = { ...t, universeSetup: setup, cases: undefined };
      const result = runProgram(round, t.solution);
      assert.equal(
        result.status,
        "success",
        `${id} ${JSON.stringify(setup.crates)}: ${result.message}`,
      );
      assert.ok(result.ticks < 800, `${id}: ${result.ticks} ticks`);
    }
  };
  worst("rek-mergesort", [
    { crates: [6, 5, 4, 3, 2, 1], auxSlots: 6, sorted: true },
    { crates: [2, 1, 4, 3, 6, 5], auxSlots: 6, sorted: true },
    { crates: [9, 9, 9, 1], auxSlots: 4, sorted: true },
  ]);
  worst("rek-quicksort", [
    { crates: [7, 6, 5, 4, 3, 2, 1], sorted: true },
    { crates: [1, 2, 3, 4, 5, 6, 7], sorted: true },
    { crates: [4, 4, 4, 4, 4], sorted: true },
  ]);
  worst("rek-hanoi", [
    {
      crates: [0, 0, 0],
      stacks: [0, 1, 2],
      stackCrates: { 0: [4, 3, 2, 1] },
      noBiggerOnSmaller: true,
      targetStacks: { 2: [4, 3, 2, 1] },
    },
  ]);
  worst("baum-inorder", [
    {
      crates: [0],
      tower: {
        depth: 4,
        values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
      },
      answer: "inorder",
    },
  ]);
  worst("baum-pre-post", [
    {
      crates: [0],
      tower: {
        depth: 4,
        values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
      },
      answer: "prepost",
    },
  ]);
});
