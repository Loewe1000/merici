import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { getTask } from "../../src/course/tasks.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import {
  answerOf,
  bubbleLooks,
  insertionLookBudget,
  type LagerSetup,
} from "../../src/course/universes/lager.ts";

/** Befunde der Fachdidaktik-Prüfung der Lager-Welt (docs/review/KAPITEL_LAGER.md). */

const task = (id: string) => getTask(id)!;
const SEEDS = Array.from({ length: 24 }, (_, seed) => seed);
const setupOf = (t: Task) => t.universeSetup as LagerSetup;

/** In wie vielen gewerteten Runden ein Python-Programm scheitert; −1, wenn es kein gültiges Programm ist. */
function failures(id: string, source: string, seeds = SEEDS): number {
  const t = task(id);
  let program;
  try {
    program = fromCode(source, "python", t);
  } catch {
    return -1;
  }
  return seeds.filter(
    (seed) =>
      evaluateProgram(gradedRound(t, seed), program).status !== "success",
  ).length;
}

const FAHRE =
  "def fahre_zu(ziel):\n    while arm_position() < ziel:\n        arm_right()\n    while arm_position() > ziel:\n        arm_left()\n\n";
const TAUSCHE =
  "def tausche(a, b):\n    if a != b:\n        fahre_zu(b)\n        grab()\n        fahre_zu(a)\n        swap()\n        fahre_zu(b)\n        drop()\n\n";
const WANDERN =
  "        grab()\n        arm_left()\n        swap()\n        arm_right()\n        drop()\n        arm_left()\n";

// ------------------------------------------------------------- M4: leer und Startprogramm

test("lager-befunde: kein leeres und kein unfertiges Startprogramm besteht in irgendeiner Runde", () => {
  for (const t of lagerTasks) {
    const real = task(t.id);
    for (const seed of SEEDS) {
      const round = gradedRound(real, seed);
      assert.notEqual(
        evaluateProgram(round, []).status,
        "success",
        `${t.id}: leeres Programm, Seed ${seed}`,
      );
      if (real.starter.length)
        assert.notEqual(
          evaluateProgram(round, real.starter).status,
          "success",
          `${t.id}: Startprogramm, Seed ${seed}`,
        );
    }
  }
});

test("lager-befunde: alle Welt-Aufgaben werten ihre benannten Sonderfälle mit", () => {
  for (const t of lagerTasks) {
    const real = task(t.id);
    // Feste Welten haben nur ihre eine Welt, keine versteckten Sonderfälle.
    if (!real.variableWorld || real.requirements?.authoredCases === false)
      continue;
    const graded = gradedRound(real, 0);
    assert.ok((graded.cases?.length ?? 0) >= (real.cases?.length ?? 0), t.id);
  }
  // Die Sortieraufgaben haben benannte Randfälle (nicht „Runde 2“, „Runde 3“).
  for (const id of [
    "lager-sortieren",
    "lager-selectionsort",
    "lager-insertionsort",
    "lager-groesste-nach-hinten",
    "rek-mergesort",
    "rek-quicksort",
  ]) {
    const names = task(id).cases!.map((c) => c.name);
    assert.ok(
      names.every((name) => !/^Runde \d/.test(name)),
      id,
    );
    assert.ok(
      names.some((name) => /sortiert/i.test(name)),
      `${id}: schon/umgekehrt sortiert`,
    );
    assert.ok(
      names.some((name) => /Zwei Kisten/.test(name)),
      `${id}: Zwei Kisten`,
    );
  }
  for (const id of ["lager-umdrehen", "rek-umdrehen"]) {
    const names = task(id)
      .cases!.map((c) => c.name)
      .join("|");
    assert.match(names, /Nur zwei Kisten/, id);
    assert.match(names, /gerade|Vier|Sechs/, id);
  }
  for (const id of ["stapel-umdrehen", "band-reihenfolge"]) {
    const names = task(id)
      .cases!.map((c) => c.name)
      .join("|");
    assert.match(names, /Nur eine Kiste/, id);
    assert.match(names, /Sieben Kisten/, id);
  }
});

// ------------------------------------------------------------- M2: Off-by-one-Fehler

const mutants: [id: string, name: string, source: string][] = [
  [
    "lager-groesste-nach-hinten",
    "eine Runde zu wenig",
    "for _ in range(slot_count() - 2):\n    if crate_value() > crate_at(arm_position() + 1):\n        grab()\n        arm_right()\n        swap()\n        arm_left()\n        drop()\n    arm_right()\n",
  ],
  [
    "lager-sortieren",
    "nur n − 2 Durchläufe",
    "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n\nfor _ in range(slot_count() - 2):\n    durchlauf()\n",
  ],
  [
    "lager-selectionsort",
    "äußere Schleife bis n − 2",
    FAHRE +
      TAUSCHE +
      "for start in range(0, slot_count() - 2):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\n",
  ],
  [
    "lager-selectionsort",
    "Bubblesort statt Selection Sort",
    FAHRE +
      TAUSCHE +
      "for _ in range(slot_count() - 1):\n    for i in range(0, slot_count() - 1):\n        if crate_at(i) > crate_at(i + 1):\n            tausche(i, i + 1)\n",
  ],
  [
    "lager-insertionsort",
    "beginnt bei Platz 2",
    FAHRE +
      "def einsortieren():\n    while arm_position() > 0 and crate_at(arm_position() - 1) > crate_value():\n" +
      WANDERN +
      "\nfor i in range(2, slot_count()):\n    fahre_zu(i)\n    einsortieren()\n",
  ],
  [
    "lager-insertionsort",
    "ohne Randprüfung",
    FAHRE +
      "def einsortieren():\n    while crate_at(arm_position() - 1) > crate_value():\n" +
      WANDERN +
      "\nfor i in range(1, slot_count()):\n    fahre_zu(i)\n    einsortieren()\n",
  ],
  [
    "lager-insertionsort",
    "Bubblesort mit Nachbartausch statt Einsortieren",
    FAHRE +
      TAUSCHE +
      "for _ in range(slot_count() - 1):\n    for i in range(0, slot_count() - 1):\n        if crate_at(i) > crate_at(i + 1):\n            tausche(i, i + 1)\n",
  ],
  [
    "lager-insertionsort",
    "Bubblesort mit Merker (frühes Ende)",
    FAHRE +
      TAUSCHE +
      "getauscht = True\nwhile getauscht:\n    getauscht = False\n    for i in range(0, slot_count() - 1):\n        if crate_at(i) > crate_at(i + 1):\n            tausche(i, i + 1)\n            getauscht = True\n",
  ],
  [
    "lager-umdrehen",
    "mittlere Kiste tauscht mit sich selbst",
    "links = 0\nrechts = slot_count() - 1\nwhile links <= rechts:\n    grab()\n    while arm_position() < rechts:\n        arm_right()\n    swap()\n    while arm_position() > links:\n        arm_left()\n    drop()\n    links = links + 1\n    rechts = rechts - 1\n    arm_right()\n",
  ],
  [
    "rek-umdrehen",
    "mittleres Paar fehlt bei gerader Anzahl",
    FAHRE +
      TAUSCHE +
      "def umdrehen(links, rechts):\n    if links < rechts - 1:\n        tausche(links, rechts)\n        umdrehen(links + 1, rechts - 1)\n\numdrehen(0, slot_count() - 1)\n",
  ],
  [
    "rek-quicksort",
    "Basisfall links < rechts − 1",
    FAHRE +
      TAUSCHE +
      "def quicksort(links, rechts):\n    if links < rechts - 1:\n        pivot = crate_at(rechts)\n        grenze = links\n        for j in range(links, rechts):\n            if crate_at(j) < pivot:\n                tausche(grenze, j)\n                grenze = grenze + 1\n        tausche(grenze, rechts)\n        quicksort(links, grenze - 1)\n        quicksort(grenze + 1, rechts)\n\nquicksort(0, slot_count() - 1)\n",
  ],
  [
    "rek-quicksort",
    "rechte Seite ab grenze statt grenze + 1",
    FAHRE +
      TAUSCHE +
      "def quicksort(links, rechts):\n    if links < rechts:\n        pivot = crate_at(rechts)\n        grenze = links\n        for j in range(links, rechts):\n            if crate_at(j) < pivot:\n                tausche(grenze, j)\n                grenze = grenze + 1\n        tausche(grenze, rechts)\n        quicksort(links, grenze - 1)\n        quicksort(grenze, rechts)\n\nquicksort(0, slot_count() - 1)\n",
  ],
  [
    "stapel-umdrehen",
    "feste Schleife für 3 Kisten",
    "for _ in range(3):\n    grab()\n    arm_right()\n    drop()\n    arm_left()\n",
  ],
  // ---- M3
  [
    "baum-blaetter",
    "Knoten mit nur einem Kind zählt als Blatt",
    "def blaetter(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    if node_at(2 * knoten + 1) == 0 or node_at(2 * knoten + 2) == 0:\n        return 1\n    return blaetter(2 * knoten + 1) + blaetter(2 * knoten + 2)\n\nwrite(blaetter(0))\n",
  ],
  // ---- M1
  [
    "rek-hanoi",
    "hartkodierte Züge für drei Höhen",
    FAHRE +
      "def bewege(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\n" +
      "if stack_height() == 3:\n    bewege(0, 2)\n    bewege(0, 1)\n    bewege(2, 1)\n    bewege(0, 2)\n    bewege(1, 0)\n    bewege(1, 2)\n    bewege(0, 2)\n",
  ],
  [
    "rek-hanoi",
    "Rollen von Hilfs- und Zielplatz nicht getauscht",
    FAHRE +
      "def bewege(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\ndef turm(n, von, nach, hilf):\n    if n > 0:\n        turm(n - 1, von, nach, hilf)\n        bewege(von, nach)\n        turm(n - 1, hilf, nach, von)\n\nturm(stack_height(), 0, 2, 1)\n",
  ],
  // ---- K5, K7
  [
    "baum-wurzel",
    "blind hinunterfahren ohne Prüfung",
    "tower_enter()\nwrite(node_value())\ntower_left()\nwrite(node_value())\ntower_up()\ntower_right()\nwrite(node_value())\ntower_up()\ntower_exit()\n",
  ],
];

test("lager-befunde: typische Fehlprogramme scheitern in allen gewerteten Runden", () => {
  const problems: string[] = [];
  for (const [id, name, source] of mutants) {
    const count = failures(id, source);
    if (count < 0) problems.push(`${id} / ${name}: kein gültiges Programm`);
    else if (count !== SEEDS.length)
      problems.push(
        `${id} / ${name}: scheitert nur in ${count} von ${SEEDS.length} Runden`,
      );
  }
  assert.deepEqual(problems, []);
});

test("lager-befunde: richtige Varianten der Verfahren werden nicht abgelehnt", () => {
  const alternatives: [string, string, string][] = [
    [
      "lager-insertionsort",
      "Vergleich mit zwei Blicken statt eines Blicks und der Zahl unter dem Arm",
      FAHRE +
        "for i in range(1, slot_count()):\n    fahre_zu(i)\n    while arm_position() > 0 and crate_at(arm_position() - 1) > crate_at(arm_position()):\n" +
        WANDERN,
    ],
    [
      "lager-selectionsort",
      "kleinste mit ≤ (letzte kleinste Kiste)",
      FAHRE +
        TAUSCHE +
        "for start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) <= crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\n",
    ],
    [
      "lager-sortieren",
      "n Durchläufe statt n − 1",
      "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n\nfor _ in range(slot_count()):\n    durchlauf()\n",
    ],
    [
      "lager-umdrehen",
      "mit Schutz gegen den Selbsttausch",
      "links = 0\nrechts = slot_count() - 1\nwhile links < rechts:\n    grab()\n    while arm_position() < rechts:\n        arm_right()\n    swap()\n    while arm_position() > links:\n        arm_left()\n    drop()\n    links = links + 1\n    rechts = rechts - 1\n    arm_right()\n",
    ],
    [
      "lager-groesste-nach-hinten",
      "Vergleich ≥ tauscht gleiche Zahlen unnötig, das Ergebnis stimmt",
      "for _ in range(slot_count() - 1):\n    if crate_value() >= crate_at(arm_position() + 1):\n        grab()\n        arm_right()\n        swap()\n        arm_left()\n        drop()\n    arm_right()\n",
    ],
  ];
  const problems: string[] = [];
  for (const [id, name, source] of alternatives) {
    const count = failures(id, source);
    if (count !== 0)
      problems.push(
        `${id} / ${name}: scheitert in ${count} von ${SEEDS.length} Runden`,
      );
  }
  assert.deepEqual(problems, []);
});

// ------------------------------------------------------------- S5: Verfahren erzwingen

test("lager-befunde: Insertion Sort hat ein Blick-Budget, Bubblesort mit Nachbartausch überschreitet es in jeder Zufallsrunde", () => {
  const t = task("lager-insertionsort");
  assert.ok(t.requirements?.types?.includes("while"));
  for (const seed of SEEDS) {
    const round = instantiateWorld(t, seed);
    const crates = setupOf(round).crates;
    assert.equal(
      setupOf(round).maxLooks,
      insertionLookBudget(crates),
      `Seed ${seed}`,
    );
    assert.ok(
      bubbleLooks(crates) > insertionLookBudget(crates),
      `Seed ${seed}: ${crates}`,
    );
  }
  for (const c of t.cases!) {
    const setup = setupOf(c as unknown as Task);
    assert.equal(setup.maxLooks, insertionLookBudget(setup.crates));
  }
});

test("lager-befunde: Selection Sort hat ein Handgriff-Budget, das auch die umgekehrte Reihe erfasst", () => {
  const t = task("lager-selectionsort");
  const reversed = t.cases!.find((c) => c.name === "Umgekehrt sortiert")!;
  const setup = setupOf(reversed as unknown as Task);
  assert.deepEqual(setup.crates, [5, 4, 3, 2, 1]);
  assert.equal(setup.maxHandling, 12);
});

// ------------------------------------------------------------- M1, S4: Hanoi

test("lager-befunde: Hanoi verlangt Rekursion, der Turm ist fest gegeben, die Zug-Zahl folgt danach", () => {
  const t = task("rek-hanoi");
  assert.equal(t.requirements?.recursive, true);
  assert.equal(t.variableWorld, undefined);
  const heights = new Set(
    SEEDS.map(
      (seed) => setupOf(instantiateWorld(t, seed)).stackCrates![0].length,
    ),
  );
  assert.deepEqual([...heights], [3]);
  const chapter = lagerTasks
    .filter((item) => item.chapterId === "welt-lager-rekursion")
    .map((item) => item.id);
  assert.ok(chapter.indexOf("rek-hanoi") < chapter.indexOf("rek-hanoi-zuege"));
  assert.match(
    task("rek-hanoi-zuege").description,
    /nie eine größere auf eine kleinere/,
  );
  assert.doesNotMatch(task("rek-hanoi").check!.prompt, /Wie viele Züge/);
});

// ------------------------------------------------------------- M3: Blätter

test("lager-befunde: baum-blaetter hat einen Fall mit einem Ast, unter dem zwei Blätter liegen", () => {
  const t = task("baum-blaetter");
  const c = t.cases!.find((item) => /nur einem Ast/.test(item.name))!;
  const setup = setupOf(c as unknown as Task);
  assert.deepEqual(setup.tower!.values, [5, 3, 0, 2, 4, 0, 0]);
  assert.deepEqual(answerOf(setup), [2]);
});

// ------------------------------------------------------------- S1: Bausteine in Kapitel 1

test("lager-befunde: die Tracetabelle führt Schleife, Variable und Bedingung nicht zugleich ein", () => {
  const first = lagerTasks
    .filter((t) => t.chapterId === "welt-lager")
    .map((t) => task(t.id));
  const seen = new Set<string>();
  const added = new Map<string, string[]>();
  for (const t of first) {
    added.set(
      t.id,
      t.available.filter((block) => !seen.has(block)),
    );
    t.available.forEach((block) => seen.add(block));
  }
  const trace = added.get("lager-tracetabelle")!;
  assert.ok(trace.length <= 7, trace.join(", "));
  assert.ok(!trace.includes("if"), "Bedingung kommt erst später");
  assert.ok(!trace.includes("for"), "Zählschleife kommt erst später");
  assert.ok(added.get("lager-luecken-zaehlen")!.includes("if"));
  const t = task("lager-tracetabelle");
  assert.doesNotMatch(t.title, /Greifer/);
  assert.doesNotMatch(t.description, /Waage|Gewicht/);
});

// ------------------------------------------------------------- S2: Funktionen und while mit Gerüst

test("lager-befunde: Funktionen und solange-Schleife kommen in der Pflicht mit einem Gerüst", () => {
  const sort = task("lager-sortieren");
  assert.equal(sort.role, "core");
  assert.ok(sort.starter.length > 0);
  assert.ok(
    sort.available.includes("define") && sort.available.includes("call"),
  );
  const search = task("lager-lineare-suche");
  assert.ok(search.starter.length > 0);
  assert.ok(search.available.includes("while"));
});

// ------------------------------------------------------------- S3, S6, S7, S8: Texte und Aufgaben

test("lager-befunde: Beschreibungen verraten die Lösung nicht", () => {
  assert.doesNotMatch(
    task("rek-summe").description,
    /restlichen Plätze|ruft sie sich selbst/,
  );
  assert.doesNotMatch(
    task("rek-umdrehen").description,
    /ruft sich für den inneren Bereich auf/,
  );
  assert.doesNotMatch(
    task("lager-dreieckstausch").description,
    /Zwischenablage/,
  );
  assert.doesNotMatch(
    task("lager-suche-sortiert-frueh").description,
    /sobald eine Kiste nicht mehr kleiner/,
  );
  assert.doesNotMatch(
    task("rek-binaere-suche").description,
    /in der Mitte nachsieht/,
  );
  for (const id of [
    "rek-summe",
    "rek-umdrehen",
    "lager-suche-sortiert-frueh",
    "lager-dreieckstausch",
  ])
    assert.match(task(id).tips![0], /\?/, `${id}: Tipp 1 ist eine Frage`);
});

test("lager-befunde: baum-entartet erklärt, wann ein Baum flach bleibt, und baum-einfuegen nennt den freien Knoten", () => {
  const entartet = task("baum-entartet").check!;
  assert.match(entartet.explanation, /mittlere Zahlen/);
  assert.match(entartet.explanation, /4, 2, 6, 1, 3, 5, 7/);
  assert.doesNotMatch(entartet.explanation, /abwechselnd links und rechts/);
  const einfuegen = task("baum-einfuegen");
  assert.match(einfuegen.description, /freier Knoten zeigt die Zahl 0/);
  const duplicate = einfuegen.cases!.find((c) =>
    /Gleiche Zahlen/.test(c.name),
  )!;
  const incoming = setupOf(duplicate as unknown as Task).belt!.incoming;
  assert.equal(new Set(incoming).size < incoming.length, true);
});

test("lager-befunde: der Aufwand der Sortierverfahren wird auf derselben Reihe verglichen", () => {
  const t = task("lager-verfahren-vergleich");
  assert.equal(t.role, "transfer");
  assert.equal(t.chapterId, "welt-lager-sortieren");
  // Bubblesort: ein Tausch je falsches Paar, Selection Sort: höchstens n − 1 Tausche.
  assert.deepEqual(
    answerOf({ crates: [4, 3, 2, 1], answer: "swapCompare" }),
    [6, 2],
  );
  assert.deepEqual(
    answerOf({ crates: [1, 2, 3, 4], answer: "swapCompare" }),
    [0, 0],
  );
  assert.deepEqual(
    answerOf({ crates: [2, 3, 4, 1], answer: "swapCompare" }),
    [3, 3],
  );
  assert.deepEqual(
    answerOf({ crates: [5, 3, 4, 1, 2], answer: "swapCompare" }),
    [8, 4],
  );
  // Nur eine Zahl, falsche Reihenfolge oder Konstanten scheitern.
  const sort = FAHRE + TAUSCHE;
  const body =
    "for start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\n";
  assert.equal(
    failures("lager-verfahren-vergleich", sort + body + "write(2)\nwrite(2)\n"),
    SEEDS.length,
  );
  assert.equal(
    failures("lager-verfahren-vergleich", sort + body),
    SEEDS.length,
  );
  // Falsch herum gezählte Paare: Die Bubblesort-Zahl stimmt nicht.
  const counted =
    "bubble = 0\nfor i in range(0, slot_count()):\n    for j in range(i + 1, slot_count()):\n        if crate_at(i) < crate_at(j):\n            bubble = bubble + 1\nselection = 0\nfor start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    if kleinste != start:\n        selection = selection + 1\n    tausche(start, kleinste)\nwrite(bubble)\nwrite(selection)\n";
  assert.equal(
    failures("lager-verfahren-vergleich", sort + counted),
    SEEDS.length,
  );
  // Die Frage zum Aufrufablauf steht in rek-summe.
  assert.match(task("rek-summe").check!.prompt, /warten noch auf ihr Ergebnis/);
});

test("lager-befunde: jedes Kapitel hat Pflicht, 2 Übertragen und 1 Knobelaufgabe und eindeutige IDs", () => {
  assert.equal(lagerTasks.length, 66);
  assert.equal(new Set(lagerTasks.map((t) => t.id)).size, 66);
  for (const chapter of new Set(lagerTasks.map((t) => t.chapterId))) {
    const entries = lagerTasks.filter((t) => t.chapterId === chapter);
    // Zwischenlevel halten ein neues Konzept je Pflichtlevel: 7 bis 11 Pflichtlevel je Kapitel.
    const cores = entries.filter((t) => t.role === "core").length;
    assert.ok(cores >= 7 && cores <= 11, String(chapter));
    assert.equal(entries.length, cores + 3, String(chapter));
    assert.deepEqual(
      ["transfer", "challenge"].map(
        (role) => entries.filter((t) => t.role === role).length,
      ),
      [2, 1],
      String(chapter),
    );
  }
});

test("lager-befunde: Verständnisfragen mischen denn/weil gleichmäßig", () => {
  const reason = /\b(denn|weil)\b/i;
  const problems: string[] = [];
  for (const id of ["lager-tracetabelle", "lager-umdrehen", "baum-einfuegen"]) {
    const t = task(id);
    const flags = t.check!.options.map((option) => reason.test(option.label));
    if (flags.some(Boolean) && !flags.every(Boolean))
      problems.push(`${id}: ${flags.join("/")}`);
  }
  assert.deepEqual(problems, []);
});
