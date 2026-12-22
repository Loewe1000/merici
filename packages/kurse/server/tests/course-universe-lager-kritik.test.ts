import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateProgram,
  runProgram,
  type Program,
  type Task,
} from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import {
  QUICKSORT_SLACK,
  lager,
  quicksortHandling,
  type LagerSetup,
} from "../../src/course/universes/lager.ts";
import { UniverseError } from "../../src/course/universes/types.ts";

const task = (id: string) => lagerTasks.find((item) => item.id === id)!;
const python = (id: string, source: string) => {
  const t = task(id);
  return evaluateProgram(t, fromCode(source, "python", t));
};
/** Every authored round plus 40 random rounds of a task, as playable tasks. */
const rounds = (id: string): Task[] => {
  const t = task(id);
  return [
    ...t.cases!.map(
      (c) =>
        ({ ...t, universeSetup: c.universeSetup, cases: undefined }) as Task,
    ),
    ...Array.from({ length: 40 }, (_, seed) => instantiateWorld(t, seed)),
  ];
};
const setupOf = (t: Task) => t.universeSetup as LagerSetup;
const solutionOf = (id: string): Program => task(id).solution;

// ------------------------------------------------------------- Verständnisfragen

test("lager-kritik: die Optionen jeder Verständnisfrage sind etwa gleich lang (±25 %)", () => {
  for (const t of lagerTasks) {
    const lengths = t.check!.options.map((option) => option.label.length);
    assert.equal(lengths.length, 3, t.id);
    const mean = lengths.reduce((sum, n) => sum + n, 0) / lengths.length;
    for (const length of lengths)
      assert.ok(
        length >= 0.75 * mean && length <= 1.25 * mean,
        `${t.id}: Option mit ${length} Zeichen, Mittel ${mean.toFixed(1)} (${lengths.join(", ")})`,
      );
  }
});

test("lager-kritik: Texte nennen keine Quelltext-Aufrufe der Weltbefehle und kein „Nummer“", () => {
  const blockCalls =
    /\b(arm_left|arm_right|grab|drop|swap|crate_value|held_value|arm_position|slot_count|crate_at|stack_height|stack_top|belt_length|belt_front|arm_back|arm_front|aux_at|crate_tag|node_value|has_left|has_right|slot_middle|tower_\w+|place_node|read|write)\(/;
  for (const t of lagerTasks) {
    const texts = [
      t.description,
      t.hint,
      ...(t.tips ?? []),
      t.check!.prompt,
      t.check!.explanation,
      ...t.check!.options.map((o) => o.label),
    ];
    for (const text of texts) {
      assert.doesNotMatch(text, blockCalls, `${t.id}: ${text}`);
      assert.doesNotMatch(
        text,
        /Nummer|Farbe|Kistennummer/,
        `${t.id}: ${text}`,
      );
    }
  }
});

test("lager-kritik: die Statuszeile hat kurze Bezeichnungen", () => {
  const setups: LagerSetup[] = [];
  for (const t of lagerTasks)
    for (const c of t.cases!) setups.push(setupOf(c as unknown as Task));
  for (const t of lagerTasks) setups.push(setupOf(t));
  for (const setup of setups) {
    const state = lager.create(setup);
    for (const row of lager.stats!(state, setup))
      assert.ok(
        row.label.length <= 12,
        `Bezeichnung „${row.label}“ ist zu lang`,
      );
  }
});

// ------------------------------------------------------------- Meldungen

test("lager-kritik: die Meldung beim Absetzen nennt keinen Befehl, den es nicht gibt", () => {
  const setup: LagerSetup = { crates: [4, 9, 0] };
  const state = lager.create(setup);
  lager.run(state, "grab", [], setup);
  lager.run(state, "armRight", [], setup);
  assert.throws(
    () => lager.run(state, "drop", [], setup),
    (error) =>
      error instanceof UniverseError &&
      error.message ===
        "Platz 1 ist belegt. Eine Kiste kann nur auf einen leeren Platz." &&
      !/tauschen/.test(error.message),
  );
  const result = python("lager-dreieckstausch", "grab()\narm_right()\ndrop()");
  assert.equal(result.status, "error");
  assert.doesNotMatch(result.message, /tauschen/);
});

test("lager-kritik: eine Kommazahl als Platz bekommt einen Hinweis auf „Mitte von … und …“", () => {
  const setup: LagerSetup = { crates: [1, 2, 3, 4] };
  const state = lager.create(setup);
  assert.throws(
    () => lager.ask(state, "crateAt", [1.5], setup),
    (error) =>
      error instanceof UniverseError &&
      /Teilen mit \/ liefert Kommazahlen\. Nutze „Mitte von … und …“\./.test(
        error.message,
      ),
  );
  const result = python(
    "lager-binaere-suche",
    "gesucht = read()\nwrite(crate_at((0 + slot_count() - 1) / 2))\n",
  );
  assert.equal(result.status, "error");
  assert.match(result.message, /Mitte von … und …/);
});

// ------------------------------------------------------------- Aufgaben

test("lager-kritik: die Texte der Binärsuche nennen die Blicke und den Mitte-Block", () => {
  const t = task("lager-binaere-suche");
  assert.match(t.description, /nur 4 Blicke/);
  assert.match(t.description, /„Mitte von … und …“/);
  for (const round of rounds("lager-binaere-suche"))
    assert.equal(setupOf(round).maxLooks, 4);
  assert.ok(!t.check!.options.some((option) => /scharf/.test(option.label)));
});

test("lager-kritik: die größte Zahl melden startet mit einem Gerüst", () => {
  const t = task("lager-schwerste-kiste");
  assert.equal(t.title, "Die größte Zahl melden");
  assert.ok(t.starter.length > 0);
  const result = evaluateProgram(t, t.starter);
  assert.equal(result.status, "error");
  assert.match(result.message, /gib … aus/);
});

test("lager-kritik: stapel-umdrehen fragt nicht mehr im Text, die Frage nennt die Reihenfolge", () => {
  const t = task("stapel-umdrehen");
  assert.doesNotMatch(t.description, /\?/);
  assert.match(t.check!.prompt, /1, 2, 3/);
  const correct = t.check!.options.find(
    (option) => option.id === t.check!.correct,
  )!;
  assert.match(correct.label, /3, 2, 1/);
});

test("lager-kritik: zwei-tuerme fragt, wohin die ungerade 7 kommt", () => {
  const t = task("stapel-zwei-tuerme");
  assert.match(t.check!.prompt, /4, 7 und 2 liegen auf Platz 0/);
  const correct = t.check!.options.find(
    (option) => option.id === t.check!.correct,
  )!;
  assert.match(correct.label, /Platz 2, denn 7 ist ungerade/);
});

test("lager-kritik: die richtige Option ist in höchstens 40 % der Lager-Aufgaben die längste", () => {
  let longest = 0;
  for (const t of lagerTasks) {
    const lengths = t.check!.options.map((option) => option.label.length);
    const right = t.check!.options.findIndex(
      (option) => option.id === t.check!.correct,
    );
    if (lengths[right] === Math.max(...lengths)) longest++;
  }
  assert.ok(
    longest <= 0.4 * lagerTasks.length,
    `${longest} von ${lagerTasks.length}`,
  );
});

// ------------------------------------------------------------- Budgets

test("lager-kritik: Quicksort hat ein Handgriff-Budget und muss partitionieren, Bubblesort scheitert in jeder Runde", () => {
  const bubble = solutionOf("lager-sortieren");
  const all = rounds("rek-quicksort");
  const authored = task("rek-quicksort").cases!.length;
  assert.equal(all.length, authored + 40);
  for (const [index, round] of all.entries()) {
    const setup = setupOf(round);
    assert.equal(
      setup.maxHandling,
      quicksortHandling(setup.crates) + QUICKSORT_SLACK,
    );
    // Quicksort bleibt im Budget. Ob die Rekursion die Arbeit trägt, entscheidet erst die Bewertung über alle Regale:
    // Ein einzelnes schon sortiertes Regal braucht sie nicht.
    assert.equal(
      evaluateProgram(
        { ...round, requirements: { ...round.requirements, recursive: undefined } },
        solutionOf("rek-quicksort"),
      ).status,
      "success",
      JSON.stringify(setup.crates),
    );
    // In den Zufallsrunden scheitert das Bubblesort-Programm. Sonderfälle (schon sortiert, gleiche Zahlen) prüfen andere Fehler.
    if (index < authored) continue;
    const result = evaluateProgram(round, bubble);
    assert.equal(result.status, "error", JSON.stringify(setup.crates));
    assert.match(
      result.message,
      /Erlaubt sind \d+|kein Quicksort|selbst aufrufen/,
      JSON.stringify(setup.crates),
    );
  }
});

test("lager-kritik: Hanoi hat einen festen Turm aus drei Scheiben, die Referenz bleibt im Schrittlimit", () => {
  const t = task("rek-hanoi");
  assert.match(t.description, /drei Scheiben/);
  for (let seed = 0; seed < 10; seed++) {
    const round = instantiateWorld(t, seed);
    assert.equal(Object.values(setupOf(round).stackCrates!)[0].length, 3);
    assert.equal(evaluateProgram(round, t.solution).status, "success");
  }
  // Ohne Rekursion und mit falschem Zug gelingt es nicht.
  const wired = python(
    "rek-hanoi",
    "def bewege(von, nach):\n    grab()\n    drop()\n\nbewege(0, 2)\n",
  );
  assert.equal(wired.status, "error");
});

test("lager-kritik: Insertion Sort hat ein Fahrweg-Budget, Bubblesort scheitert in jeder Runde", () => {
  const t = task("lager-insertionsort");
  const all = rounds("lager-insertionsort");
  const bubbles = [
    solutionOf("lager-sortieren"),
    // Ohne die Meldung am Ende, die dieses Level nicht kennt.
    solutionOf("lager-bubblesort-frueh-fertig").filter(
      (node) => node.type !== "write",
    ),
  ];
  for (const [index, round] of all.entries()) {
    const setup = setupOf(round);
    assert.ok(setup.maxTravel !== undefined, JSON.stringify(setup.crates));
    assert.ok(setup.maxLooks !== undefined, JSON.stringify(setup.crates));
    assert.equal(
      evaluateProgram(round, t.solution).status,
      "success",
      JSON.stringify(setup.crates),
    );
    // Sonderfälle wie „schon sortiert“ oder „zwei Kisten“ prüfen andere Fehler; in den Zufallsrunden muss Bubblesort scheitern.
    if (index < t.cases!.length) continue;
    // Fast sortiert: kaum eine Kiste ist verschoben.
    const sorted = [...setup.crates].sort((a, b) => a - b);
    const misplaced = setup.crates.filter(
      (crate, i) => crate !== sorted[i],
    ).length;
    assert.ok(misplaced <= 7, JSON.stringify(setup.crates));
    for (const bubble of bubbles) {
      const result = evaluateProgram(round, bubble);
      assert.equal(result.status, "error", JSON.stringify(setup.crates));
      assert.match(
        result.message,
        /gefahren|Erlaubt/,
        JSON.stringify(setup.crates),
      );
    }
  }
});

test("lager-kritik: das stabile Selection-Sort-Programm ist vorgegeben und die Kennungen werden erklärt", () => {
  const t = task("lager-stabil-sortieren");
  assert.match(t.description, /Mache Selection Sort stabil/);
  assert.ok(t.starter.length > 0);
  const bubble = solutionOf("lager-sortieren");
  for (const round of rounds("lager-stabil-sortieren")) {
    const setup = setupOf(round);
    assert.ok(setup.stable && setup.tags && setup.maxTravel !== undefined);
    assert.ok(
      new Set(setup.crates).size < setup.crates.length,
      "gleiche Zahlen kommen vor",
    );
    // Der Startzustand (Selection Sort mit weitem Tausch) ist nicht stabil.
    const given = evaluateProgram(round, t.starter);
    assert.equal(given.status, "error", JSON.stringify(setup.crates));
    // Bubblesort ist stabil, aber zu weit gefahren.
    const result = evaluateProgram(round, bubble);
    assert.equal(result.status, "error", JSON.stringify(setup.crates));
    assert.match(
      result.message,
      /Der Arm ist \d+-mal gefahren/,
      JSON.stringify(setup.crates),
    );
    // Die Referenz löst die Runde.
    assert.equal(
      evaluateProgram(round, t.solution).status,
      "success",
      JSON.stringify(setup.crates),
    );
  }
  // Das vorgegebene Programm scheitert an der Stabilität.
  const first = t.cases![0] as unknown as Task;
  assert.match(
    evaluateProgram(
      { ...t, universeSetup: setupOf(first), cases: undefined } as Task,
      t.starter,
    ).message,
    /nicht stabil/,
  );
  // Selection Sort mit „<=“ statt „<“ wählt die letzte kleinste Kiste und bleibt auch mit Verschieben unstabil.
  const lastSmallest = python(
    "lager-stabil-sortieren",
    "def fahre_zu(ziel):\n    while arm_position() < ziel:\n        arm_right()\n    while arm_position() > ziel:\n        arm_left()\n\n" +
      "def nach_vorn(von, nach):\n    if von != nach:\n        fahre_zu(von)\n        grab()\n        fahre_zu(nach)\n        for _ in range(von - nach):\n            swap()\n            arm_right()\n        drop()\n\n" +
      "for start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) <= crate_at(kleinste):\n            kleinste = i\n    nach_vorn(kleinste, start)\n",
  );
  assert.equal(lastSmallest.status, "error");
  assert.match(lastSmallest.message, /nicht stabil/);
});

test("lager-kritik: die Referenzen der geänderten Aufgaben laufen weiter über 40 Seeds", () => {
  for (const id of [
    "rek-quicksort",
    "lager-insertionsort",
    "lager-stabil-sortieren",
    "rek-hanoi",
    "lager-schwerste-kiste",
  ]) {
    const t = task(id);
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      const result = runProgram(round, t.solution);
      assert.equal(
        result.status,
        "success",
        `${id}#${seed}: ${result.message}`,
      );
      assert.ok(
        result.ticks < (id === "rek-hanoi" ? 1300 : 900),
        `${id}#${seed}: ${result.ticks}`,
      );
    }
  }
});
