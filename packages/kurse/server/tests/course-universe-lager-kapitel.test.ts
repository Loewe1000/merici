import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateProgram,
  featureLabel,
  runProgram,
  type Task,
} from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import { answerOf, lager, type LagerSetup } from "../../src/course/universes/lager.ts";

const CHAPTERS = [
  "welt-lager",
  "welt-lager-suchen",
  "welt-lager-sortieren",
  "welt-lager-stapel",
  "welt-lager-rekursion",
  "welt-lager-baum",
] as const;
const task = (id: string) => lagerTasks.find((item) => item.id === id)!;
const SEEDS = 40;
const seeds = Array.from({ length: SEEDS }, (_, seed) => seed);
const MUTANT_SEEDS = 12;
const mutantSeeds = Array.from({ length: MUTANT_SEEDS }, (_, seed) => seed * 3);
const setupOf = (t: Task) => t.universeSetup as LagerSetup;

/** In wie vielen der gewerteten Zufallswelten ein Python-Programm scheitert; −1, wenn es nicht einmal zu Blöcken wird. */
function failures(id: string, source: string): number {
  const t = task(id);
  let program;
  try {
    program = fromCode(source, "python", t);
  } catch {
    return -1;
  }
  return mutantSeeds.filter(
    (seed) =>
      evaluateProgram(gradedRound(t, seed), program).status !== "success",
  ).length;
}

// ------------------------------------------------------------- Aufbau

test("lager-kapitel: sechs Kapitel (Pflicht, 2 Übertragen, 1 Knobelaufgabe), 66 Aufgaben", () => {
  assert.equal(lagerTasks.length, 66);
  assert.equal(new Set(lagerTasks.map((t) => t.id)).size, 66, "eindeutige IDs");
  assert.deepEqual(
    [...new Set(lagerTasks.map((t) => t.chapterId))],
    [...CHAPTERS],
    "Kapitelreihenfolge",
  );
  for (const chapter of CHAPTERS) {
    const entries = lagerTasks.filter((t) => t.chapterId === chapter);
    // Pflichtlevel (Zahl je Kapitel verschieden: neue Zwischenlevel halten ein neues Konzept je Level),
    // dann zwei Übertragen und eine Knobelaufgabe.
    const cores = entries.length - 3;
    assert.ok(cores >= 7 && cores <= 11, chapter);
    assert.deepEqual(
      entries.map((t) => t.role),
      [...Array(cores).fill("core"), "transfer", "transfer", "challenge"],
      chapter,
    );
    entries.forEach((t, i) => {
      assert.equal(t.universe, "lager");
      assert.equal(new Set(t.tips).size, 3, t.id);
      assert.ok(
        t.description.length >= 16 && t.description.length <= 700,
        `${t.id}: ${t.description.length}`,
      );
      assert.ok(
        t.cases!.length >= (t.variableWorld ? 2 : 1) && t.cases!.length <= 13,
        t.id,
      );
      if (i && i < cores)
        assert.ok(
          t.difficulty >= entries[i - 1].difficulty,
          `${t.id}: Schwierigkeit steigt`,
        );
    });
  }
});

test("lager-kapitel: swap kommt erst nach dem Tausch über den Hilfsplatz und nicht vor Aufgabe 6", () => {
  const first = lagerTasks.filter((t) => t.chapterId === "welt-lager");
  const firstSwap = first.findIndex((t) => t.available.includes("swap"));
  assert.ok(firstSwap >= 5, `swap schon in Aufgabe ${firstSwap + 1}`);
  assert.ok(
    firstSwap > first.findIndex((t) => t.id === "lager-dreieckstausch"),
  );
  assert.equal(first[firstSwap].id, "lager-groesste-nach-hinten");
  // Das Tauschen über den Hilfsplatz ohne swap bleibt in den Aufgaben 1 bis 6 die einzige Möglichkeit.
  for (const t of first.slice(0, 6))
    assert.ok(!t.available.includes("swap"), t.id);
});

test("lager-kapitel: jeder Baustein in available existiert", () => {
  const names = new Set(
    [...lager.commands, ...lager.queries].map((spec) => spec.name),
  );
  for (const t of lagerTasks)
    for (const feature of t.available)
      assert.ok(
        names.has(feature) || featureLabel(feature) !== `„${feature}“`,
        `${t.id}: ${feature} ist unbekannt`,
      );
});

test("lager-kapitel: die Bausteinauswahl wächst über die Kapitel (neue Bausteine tauchen nacheinander auf)", () => {
  const firstUse = (feature: string) =>
    lagerTasks.findIndex((t) => t.available.includes(feature));
  const order = [
    "crateValue",
    "swap",
    "slotMiddle",
    "stackTop",
    "beltFront",
    "define",
    "return",
    "nodeValue",
    "nodeAt",
  ];
  const positions = order.map(firstUse);
  assert.ok(
    positions.every((p) => p >= 0),
    positions.join(),
  );
  assert.ok(firstUse("crateValue") < firstUse("swap"));
  assert.ok(firstUse("swap") < firstUse("slotMiddle"));
  assert.ok(firstUse("slotMiddle") < firstUse("stackTop"));
  assert.ok(firstUse("stackTop") < firstUse("nodeValue"));
  assert.ok(firstUse("nodeValue") < firstUse("nodeAt"));
});

// ------------------------------------------------------------- Texte

test("lager-kapitel: Verständnisfragen sind fair (Länge, Muster denn/weil, Erklärung)", () => {
  const problems: string[] = [];
  for (const t of lagerTasks) {
    const options = t.check!.options;
    const right = options.find((option) => option.id === t.check!.correct)!;
    const others = options.filter((option) => option !== right);
    const longest = Math.max(...others.map((option) => option.label.length));
    if (options.length !== 3)
      problems.push(`${t.id}: ${options.length} Optionen`);
    if (
      right.label.length > longest + 10 &&
      right.label.length > longest * 1.15
    )
      problems.push(
        `${t.id}: richtige Antwort ${right.label.length} Zeichen, längster Distraktor ${longest}`,
      );
    const reason = /\b(denn|weil)\b/i;
    if (
      others.some((option) => reason.test(option.label)) &&
      !reason.test(right.label)
    )
      problems.push(`${t.id}: „denn/weil“ nur bei den Distraktoren`);
    if (t.check!.explanation.length <= 40)
      problems.push(`${t.id}: Erklärung zu kurz`);
    if (t.check!.misconception.length <= 8)
      problems.push(`${t.id}: Fehlvorstellung zu kurz`);
    if (t.hint === t.tips![0])
      problems.push(`${t.id}: Hinweis gleich erstem Tipp`);
  }
  assert.deepEqual(problems, []);
});

// ------------------------------------------------------------- Referenzen

test("lager-kapitel: die Referenzen lösen alle Fälle in Blöcken, Python, JavaScript und Blockly", () => {
  for (const t of lagerTasks) {
    // Reihenfolge-Level: Jede Welt bringt ihre eigene Musterlösung mit.
    if (t.cases!.some((item) => item.solution)) {
      for (const item of t.cases!) {
        const own = { ...t, cases: [item], solution: item.solution! };
        const result = evaluateProgram(own, own.solution);
        assert.equal(result.status, "success", `${t.id}: ${result.message}`);
      }
      continue;
    }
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

test("lager-kapitel: die Referenzen lösen 40 gewertete Zufallsrunden, die Runden wechseln", () => {
  for (const t of lagerTasks) {
    const rounds = new Set<string>();
    for (const seed of seeds) {
      const graded = gradedRound(t, seed);
      const result = evaluateProgram(graded, graded.solution);
      assert.equal(
        result.status,
        "success",
        `${t.id}#${seed}: ${result.message}`,
      );
      const world = instantiateWorld(t, seed);
      const run = runProgram(world, world.solution);
      assert.ok(
        run.ticks <
          (["rek-hanoi", "rek-hanoi-protokoll"].includes(t.id) ? 1500 : 900),
        `${t.id}#${seed}: ${run.ticks} Schritte`,
      );
      rounds.add(JSON.stringify(setupOf(instantiateWorld(t, seed))));
    }
    if (
      setupOf(t).random &&
      !["rek-hanoi", "rek-hanoi-protokoll", "rek-hanoi-zuege"].includes(t.id)
    )
      assert.ok(
        rounds.size >= 6,
        `${t.id}: nur ${rounds.size} verschiedene Runden`,
      );
  }
});

test("lager-kapitel: Startprogramme lösen die Aufgabe noch nicht", () => {
  for (const t of lagerTasks) {
    if (!t.starter.length) continue;
    assert.notEqual(evaluateProgram(t, t.starter).status, "success", t.id);
  }
});

test("lager-kapitel: die Erwartungswerte stimmen mit einer unabhängigen Rechnung überein", () => {
  const q = (answer: LagerSetup["answer"], rest: Partial<LagerSetup>) =>
    answerOf({ crates: [0], answer, ...rest });
  assert.deepEqual(q("count", { crates: [3, 0, 5, 0] }), [2]);
  assert.deepEqual(q("minpos", { crates: [4, 2, 7, 2] }), [2, 1]);
  assert.deepEqual(q("contains", { crates: [4, 9], inputs: [9] }), [1]);
  assert.deepEqual(q("contains", { crates: [4, 9], inputs: [5] }), [0]);
  assert.deepEqual(q("linearLooks", { crates: [4, 9, 7], inputs: [9] }), [2]);
  assert.deepEqual(q("linearLooks", { crates: [4, 9, 7], inputs: [1] }), [3]);
  assert.deepEqual(q("sortedFlag", { crates: [1, 2, 2, 5] }), [1]);
  assert.deepEqual(q("sortedFlag", { crates: [1, 3, 2, 5] }), [0]);
  assert.deepEqual(
    q("binarySteps", { crates: [2, 5, 8, 11, 14, 17, 20, 23], inputs: [23] }),
    [4],
  );
  assert.deepEqual(
    q("binarySteps", { crates: [2, 5, 8, 11, 14, 17, 20, 23], inputs: [11] }),
    [1],
  );
  assert.deepEqual(
    q("lowerBound", { crates: [2, 5, 8, 11], inputs: [8] }),
    [2],
  );
  assert.deepEqual(
    q("lastPosition", { crates: [2, 5, 2, 5], inputs: [2] }),
    [2],
  );
  assert.deepEqual(
    q("firstPosition", { crates: [1, 2, 2, 2], inputs: [2] }),
    [1],
  );
  assert.deepEqual(q("bubbleEnds", { crates: [5, 3, 8, 1] }), [8, 3, 5, 3, 3, 1]);
  assert.deepEqual(q("pairs", { crates: [1, 2, 3, 4, 5] }), [10]);
  assert.deepEqual(q("inversions", { crates: [3, 1, 2] }), [2]);
  assert.deepEqual(q("popOrder", { stackCrates: { 0: [6, 2, 9] } }), [9, 2, 6]);
  assert.deepEqual(q("stackMax", { stackCrates: { 0: [6, 2, 9, 1] } }), [9]);
  assert.deepEqual(q("sum", { crates: [3, 0, 4] }), [7]);
  assert.deepEqual(q("hanoiMoves", { stackCrates: { 0: [3, 2, 1] } }), [7]);
  assert.deepEqual(
    q("hanoiLog", { stackCrates: { 0: [2, 1] } }),
    [0, 2, 0, 1, 2, 1],
  );
  const tower = { depth: 3, values: [4, 2, 6, 1, 0, 5, 0] };
  assert.deepEqual(q("rootInfo", { tower }), [4, 2, 6]);
  assert.deepEqual(q("treeMin", { tower }), [1]);
  assert.deepEqual(q("towerHeight", { tower }), [3]);
  assert.deepEqual(q("leaves", { tower }), [2]);
  assert.deepEqual(q("visited", { tower, inputs: [5] }), [3]);
  assert.deepEqual(q("visited", { tower, inputs: [3] }), [2]);
});

// ------------------------------------------------------------- Sonderfälle der Zufallsrunden

test("lager-kapitel: Zufallsrunden erzeugen die Sonderfälle, auf die die Fehlprogramme anspringen", () => {
  const seen = (id: string, test: (setup: LagerSetup) => boolean) =>
    seeds.some((seed) => test(setupOf(instantiateWorld(task(id), seed))));
  // Suche: Treffer und Fehlschlag kommen vor.
  assert.ok(
    seen("lager-suche-vorhanden", (s) =>
      s.crates.includes(s.inputs![0] as number),
    ),
  );
  assert.ok(
    seen(
      "lager-suche-vorhanden",
      (s) => !s.crates.includes(s.inputs![0] as number),
    ),
  );
  // Regal mit Lücken, sortiert und unsortiert.
  assert.ok(seen("lager-kisten-zaehlen", (s) => s.crates.includes(0)));
  assert.ok(seen("lager-ist-sortiert", (s) => answerOf(s)![0] === 1));
  assert.ok(seen("lager-ist-sortiert", (s) => answerOf(s)![0] === 0));
  // Doppelte Zahlen bei der letzten und der ersten Fundstelle.
  assert.ok(
    seen(
      "lager-suche-letzte",
      (s) => s.crates.filter((c) => c === s.inputs![0]).length > 1,
    ),
  );
  assert.ok(
    seen(
      "lager-erste-passende-sortiert",
      (s) => s.crates.filter((c) => c === s.inputs![0]).length > 2,
    ),
  );
  // Das Band: Die größte Kiste liegt meist nicht vorn.
  assert.ok(
    seeds.filter((seed) => {
      const s = setupOf(instantiateWorld(task("band-rotieren"), seed));
      return s.belt!.incoming[0] !== Math.max(...s.belt!.incoming);
    }).length >= 30,
  );
  // Bubblesort mit „>=“ vermischt die gleichen Zahlen in jeder Runde.
  for (const seed of seeds) {
    const s = setupOf(instantiateWorld(task("lager-bubblesort-stabil"), seed));
    assert.ok(
      new Set(s.crates).size < s.crates.length,
      "gleiche Zahlen kommen vor",
    );
  }
});

// ------------------------------------------------------------- Fehlprogramme und Konstanten

type Mutant = [id: string, name: string, source: string, minimum?: number];
const FAHRE =
  "def fahre_zu(ziel):\n    while arm_position() < ziel:\n        arm_right()\n    while arm_position() > ziel:\n        arm_left()\n\n";
const TAUSCHE =
  "def tausche(a, b):\n    if a != b:\n        fahre_zu(b)\n        grab()\n        fahre_zu(a)\n        swap()\n        fahre_zu(b)\n        drop()\n\n";
const SELECTION = (extra = "", count = "") =>
  `${extra}for start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n${count}        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\n`;
const BUBBLE = (compare: string, count = "", stepsInit = "") =>
  `${stepsInit}for _ in range(slot_count() - 1):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() ${compare} crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n${count}        arm_right()\n`;
const BUBBLE_K = (expression: string) =>
  `for k in range(slot_count() - 1):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n    write(${expression})\n`;
const MERGE =
  "def zusammenfuehren(links, mitte, rechts):\n    for i in range(links, rechts + 1):\n        fahre_zu(i)\n        grab()\n        arm_back()\n        drop()\n        arm_front()\n    i = links\n    j = mitte + 1\n    for k in range(links, rechts + 1):\n        if j > rechts or (i <= mitte and aux_at(i) CMP aux_at(j)):\n            quelle = i\n            i = i + 1\n        else:\n            quelle = j\n            j = j + 1\n        fahre_zu(quelle)\n        arm_back()\n        grab()\n        arm_front()\n        fahre_zu(k)\n        drop()\n\n";
const MERGESORT =
  "def sortiere(links, rechts):\n    if links < rechts:\n        mitte = slot_middle(links, rechts)\n        sortiere(links, mitte)\n        sortiere(mitte + 1, rechts)\n        zusammenfuehren(links, mitte, rechts)\n\nsortiere(0, slot_count() - 1)\n";
const HANOI_MOVE =
  "def bewege(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\n";
const FIX = "gesucht = read()\n";

const mutants: Mutant[] = [
  // ---- Kapitel 1
  [
    "lager-kisten-zaehlen",
    "Summe statt Anzahl",
    "anzahl = 0\nfor i in range(slot_count()):\n    anzahl = anzahl + crate_value()\n    if i < slot_count() - 1:\n        arm_right()\nwrite(anzahl)\n",
  ],
  ["lager-kisten-zaehlen", "zählt die Plätze", "write(slot_count())\n"],
  [
    "lager-kisten-zaehlen",
    "zählt nur Zahlen über 1",
    "anzahl = 0\nfor i in range(slot_count()):\n    if crate_value() > 1:\n        anzahl = anzahl + 1\n    if i < slot_count() - 1:\n        arm_right()\nwrite(anzahl)\n",
  ],
  [
    "lager-kisten-zaehlen",
    "letzter Platz fehlt",
    "anzahl = 0\nfor i in range(slot_count() - 1):\n    if crate_value() != 0:\n        anzahl = anzahl + 1\n    arm_right()\nwrite(anzahl)\n",
  ],
  ["lager-kisten-zaehlen", "Konstante", "write(3)\n"],
  [
    "lager-leichteste-kiste",
    "≤ nimmt den letzten Platz",
    "kleinste = crate_value()\nplatz = 0\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() <= kleinste:\n        kleinste = crate_value()\n        platz = arm_position()\nwrite(kleinste)\nwrite(platz)\n",
  ],
  [
    "lager-leichteste-kiste",
    "nur die Zahl",
    "kleinste = crate_value()\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() < kleinste:\n        kleinste = crate_value()\nwrite(kleinste)\n",
  ],
  [
    "lager-leichteste-kiste",
    "Platz vor Zahl",
    "kleinste = crate_value()\nplatz = 0\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() < kleinste:\n        kleinste = crate_value()\n        platz = arm_position()\nwrite(platz)\nwrite(kleinste)\n",
  ],
  [
    "lager-leichteste-kiste",
    "Maximum statt Minimum",
    "groesste = crate_value()\nplatz = 0\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() > groesste:\n        groesste = crate_value()\n        platz = arm_position()\nwrite(groesste)\nwrite(platz)\n",
  ],
  // ---- Kapitel 2
  [
    "lager-suche-vorhanden",
    "Merker wird zurückgesetzt",
    FIX +
      "gefunden = 0\nfor i in range(slot_count()):\n    if crate_at(i) == gesucht:\n        gefunden = 1\n    else:\n        gefunden = 0\nwrite(gefunden)\n",
  ],
  [
    "lager-suche-vorhanden",
    "erster Platz fehlt",
    FIX +
      "gefunden = 0\nfor i in range(1, slot_count()):\n    if crate_at(i) == gesucht:\n        gefunden = 1\nwrite(gefunden)\n",
  ],
  ["lager-suche-vorhanden", "Konstante 1", "write(1)\n"],
  [
    "lager-suche-blicke",
    "Fund zählt nicht",
    FIX +
      "blicke = 0\ngefunden = False\ni = 0\nwhile i < slot_count() and not gefunden:\n    if crate_at(i) == gesucht:\n        gefunden = True\n    else:\n        blicke = blicke + 1\n    i = i + 1\nwrite(blicke)\n",
  ],
  ["lager-suche-blicke", "alle Plätze", "write(slot_count())\n"],
  [
    "lager-suche-blicke",
    "gibt den Platz aus",
    FIX +
      "i = 0\nwhile i < slot_count() and crate_at(i) != gesucht:\n    i = i + 1\nwrite(i)\n",
  ],
  [
    "lager-suche-sortiert-frueh",
    "sieht alle Plätze bis zum Fund an",
    FIX +
      "i = 0\nwhile i < slot_count() and crate_at(i) != gesucht:\n    i = i + 1\nif i == slot_count():\n    write(-1)\nelse:\n    write(i)\n",
  ],
  [
    "lager-suche-sortiert-frueh",
    "≤ statt <",
    FIX +
      "i = 0\nwhile i < slot_count() and crate_at(i) <= gesucht:\n    i = i + 1\nif i < slot_count() and crate_at(i) == gesucht:\n    write(i)\nelse:\n    write(-1)\n",
  ],
  [
    "lager-suche-sortiert-frueh",
    "meldet auch Fehlschläge als Platz",
    FIX +
      "i = 0\nwhile i < slot_count() and crate_at(i) < gesucht:\n    i = i + 1\nwrite(i)\n",
  ],
  [
    "lager-ist-sortiert",
    "liest hinter das Regal",
    "sortiert = 1\nfor i in range(slot_count()):\n    if crate_at(i) > crate_at(i + 1):\n        sortiert = 0\nwrite(sortiert)\n",
  ],
  [
    "lager-ist-sortiert",
    "nur das erste Paar",
    "if crate_at(0) > crate_at(1):\n    write(0)\nelse:\n    write(1)\n",
  ],
  [
    "lager-ist-sortiert",
    "gleiche Zahlen gelten als Fehler",
    "sortiert = 1\nfor i in range(slot_count() - 1):\n    if crate_at(i) >= crate_at(i + 1):\n        sortiert = 0\nwrite(sortiert)\n",
  ],
  [
    "lager-ist-sortiert",
    "letztes Paar entscheidet",
    "sortiert = 1\nfor i in range(slot_count() - 1):\n    if crate_at(i) > crate_at(i + 1):\n        sortiert = 0\n    else:\n        sortiert = 1\nwrite(sortiert)\n",
  ],
  [
    "lager-binaer-blicke",
    "Fund zählt nicht",
    FIX +
      "links = 0\nrechts = slot_count() - 1\nblicke = 0\ngefunden = False\nwhile links <= rechts and not gefunden:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        gefunden = True\n    else:\n        blicke = blicke + 1\n        if crate_at(mitte) < gesucht:\n            links = mitte + 1\n        else:\n            rechts = mitte - 1\nwrite(blicke)\n",
  ],
  [
    "lager-binaer-blicke",
    "lineare Suche",
    FIX +
      "blicke = 0\ngefunden = False\ni = 0\nwhile i < slot_count() and not gefunden:\n    blicke = blicke + 1\n    if crate_at(i) == gesucht:\n        gefunden = True\n    i = i + 1\nwrite(blicke)\n",
  ],
  ["lager-binaer-blicke", "Konstante", "write(3)\n"],
  [
    "lager-suche-letzte",
    "erster Fund",
    FIX +
      "platz = -1\ni = 0\nwhile i < slot_count() and platz == -1:\n    if crate_at(i) == gesucht:\n        platz = i\n    i = i + 1\nwrite(platz)\n",
  ],
  [
    "lager-suche-letzte",
    "letzter Platz fehlt",
    FIX +
      "platz = -1\nfor i in range(slot_count() - 1):\n    if crate_at(i) == gesucht:\n        platz = i\nwrite(platz)\n",
  ],
  [
    "lager-suche-letzte",
    "Anzahl der Treffer",
    FIX +
      "anzahl = 0\nfor i in range(slot_count()):\n    if crate_at(i) == gesucht:\n        anzahl = anzahl + 1\nwrite(anzahl)\n",
  ],
  [
    "lager-einfuegestelle",
    "rechte Grenze",
    FIX +
      "links = 0\nrechts = slot_count() - 1\nwhile links <= rechts:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) < gesucht:\n        links = mitte + 1\n    else:\n        rechts = mitte - 1\nwrite(rechts)\n",
  ],
  [
    "lager-einfuegestelle",
    "zählt linear (zu viele Blicke)",
    FIX +
      "kleiner = 0\ni = 0\nwhile i < slot_count():\n    if crate_at(i) < gesucht:\n        kleiner = kleiner + 1\n    i = i + 1\nwrite(kleiner)\n",
  ],
  [
    "lager-einfuegestelle",
    "≤ zählt gleiche Zahlen mit",
    FIX +
      "links = 0\nrechts = slot_count() - 1\nwhile links <= rechts:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) <= gesucht:\n        links = mitte + 1\n    else:\n        rechts = mitte - 1\nwrite(links)\n",
  ],
  [
    "lager-erste-passende-sortiert",
    "bleibt beim ersten Treffer stehen",
    FIX +
      "links = 0\nrechts = slot_count() - 1\nerster = -1\nwhile links <= rechts and erster == -1:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        erster = mitte\n    else:\n        if crate_at(mitte) < gesucht:\n            links = mitte + 1\n        else:\n            rechts = mitte - 1\nwrite(erster)\n",
  ],
  [
    "lager-erste-passende-sortiert",
    "sucht nach dem letzten Treffer",
    FIX +
      "links = 0\nrechts = slot_count() - 1\nerster = -1\nwhile links <= rechts:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        erster = mitte\n        links = mitte + 1\n    else:\n        if crate_at(mitte) < gesucht:\n            links = mitte + 1\n        else:\n            rechts = mitte - 1\nwrite(erster)\n",
  ],
  [
    "lager-erste-passende-sortiert",
    "läuft linear (zu viele Blicke)",
    FIX +
      "erster = -1\ni = 0\nwhile i < slot_count() and erster == -1:\n    if crate_at(i) == gesucht:\n        erster = i\n    i = i + 1\nwrite(erster)\n",
  ],
  // ---- Kapitel 3
  [
    "lager-bubble-invariante",
    "meldet Platz k statt des hinteren",
    BUBBLE_K("crate_at(k)"),
  ],
  [
    "lager-bubble-invariante",
    "liest einen Platz zu weit hinten",
    BUBBLE_K("crate_at(slot_count() - k)"),
  ],
  [
    "lager-bubble-invariante",
    "meldet die Kiste unter dem Arm",
    BUBBLE_K("crate_value()"),
  ],
  [
    "lager-bubble-invariante",
    "meldet nur am Ende",
    BUBBLE(">") + "write(crate_at(slot_count() - 1))\n",
  ],
  [
    "lager-selection-vergleiche",
    "zählt Tausche",
    FAHRE +
      TAUSCHE +
      SELECTION("t = 0\n").replace(
        "    tausche(start, kleinste)\n",
        "    tausche(start, kleinste)\n    t = t + 1\n",
      ) +
      "write(t)\n",
  ],
  [
    "lager-selection-vergleiche",
    "zählt nur die Treffer des Vergleichs",
    FAHRE +
      TAUSCHE +
      SELECTION("t = 0\n").replace(
        "            kleinste = i\n",
        "            kleinste = i\n            t = t + 1\n",
      ) +
      "write(t)\n",
  ],
  [
    "lager-selection-vergleiche",
    "zählt die Durchgänge",
    FAHRE +
      TAUSCHE +
      SELECTION("t = 0\n").replace(
        "    kleinste = start\n",
        "    kleinste = start\n    t = t + 1\n",
      ) +
      "write(t)\n",
  ],
  [
    "lager-selection-vergleiche",
    "Konstante",
    FAHRE + TAUSCHE + SELECTION() + "write(10)\n",
  ],
  [
    "lager-tauschzaehler",
    "zählt Durchläufe",
    BUBBLE(">", "", "t = 0\n").replace(
      "    while arm_position() > 0:",
      "    t = t + 1\n    while arm_position() > 0:",
    ) + "write(t)\n",
  ],
  [
    "lager-tauschzaehler",
    "zählt Vergleiche",
    BUBBLE(">", "", "t = 0\n").replace(
      "        if crate_value() >",
      "        t = t + 1\n        if crate_value() >",
    ) + "write(t)\n",
  ],
  ["lager-tauschzaehler", "Konstante 0", BUBBLE(">") + "write(0)\n"],
  [
    "lager-tauschzaehler",
    "vergisst die Ausgabe",
    BUBBLE(">", "            t = t + 1\n", "t = 0\n"),
  ],
  ["lager-bubblesort-stabil", "Startprogramm mit ≥", BUBBLE(">=")],
  [
    "lager-bubblesort-stabil",
    "Selection Sort mit weitem Tausch",
    FAHRE + TAUSCHE + SELECTION(),
  ],
  // ---- Kapitel 4
  [
    "stapel-ablesen",
    "Ausgabe erst nach dem Absetzen",
    "while stack_height() > 0:\n    grab()\n    arm_right()\n    drop()\n    write(held_value())\n    arm_left()\n",
  ],
  [
    "stapel-ablesen",
    "keine Ausgabe",
    "while stack_height() > 0:\n    grab()\n    arm_right()\n    drop()\n    arm_left()\n",
  ],
  ["stapel-ablesen", "Konstante", "write(9)\nwrite(2)\nwrite(6)\n"],
  [
    "band-umkehren",
    "ohne Stapel (gleiche Reihenfolge)",
    "platz = 2\nwhile belt_length() > 0:\n    grab()\n    while arm_position() < platz:\n        arm_right()\n    drop()\n    while arm_position() > 0:\n        arm_left()\n    platz = platz + 1\n",
  ],
  [
    "band-umkehren",
    "legt nur die erste Kiste ab",
    "grab()\narm_right()\ndrop()\narm_left()\ngrab()\narm_right()\narm_right()\ndrop()\n",
  ],
  ["band-rotieren", "dreht nicht", "n = belt_length()\n"],
  ["band-rotieren", "dreht nur einmal", "grab()\ndrop()\n"],
  [
    "band-rotieren",
    "dreht bis zur kleinsten Kiste",
    "n = belt_length()\nkleinste = 99\nfor _ in range(n):\n    if belt_front() < kleinste:\n        kleinste = belt_front()\n    grab()\n    drop()\nwhile belt_front() != kleinste:\n    grab()\n    drop()\n",
  ],
  [
    "stapel-maximum",
    "baut den Stapel nicht zurück",
    "groesste = 0\nwhile stack_height() > 0:\n    if stack_top() > groesste:\n        groesste = stack_top()\n    grab()\n    arm_right()\n    drop()\n    arm_left()\nwrite(groesste)\n",
  ],
  ["stapel-maximum", "gibt nur die oberste Zahl aus", "write(stack_top())\n"],
  [
    "stapel-maximum",
    "gibt nichts aus",
    "while stack_height() > 0:\n    grab()\n    arm_right()\n    drop()\n    arm_left()\narm_right()\nwhile stack_height() > 0:\n    grab()\n    arm_left()\n    drop()\n    arm_right()\n",
  ],
  // ---- Kapitel 5
  [
    "rek-summe",
    "Basisfall überspringt den letzten Platz",
    "def summe(platz):\n    if platz == slot_count() - 1:\n        return 0\n    return crate_at(platz) + summe(platz + 1)\n\nwrite(summe(0))\n",
  ],
  ["rek-summe", "Konstante", "write(14)\n"],
  [
    "rek-maximum",
    "kleinste statt größte",
    "def groesstes(links, rechts):\n    if links == rechts:\n        return crate_at(links)\n    mitte = slot_middle(links, rechts)\n    a = groesstes(links, mitte)\n    b = groesstes(mitte + 1, rechts)\n    if a < b:\n        return a\n    return b\n\nwrite(groesstes(0, slot_count() - 1))\n",
  ],
  [
    "rek-maximum",
    "vergisst die rechte Hälfte",
    "def groesstes(links, rechts):\n    if links == rechts:\n        return crate_at(links)\n    mitte = slot_middle(links, rechts)\n    return groesstes(links, mitte)\n\nwrite(groesstes(0, slot_count() - 1))\n",
  ],
  [
    "rek-hanoi-zuege",
    "vergisst den Zug der größten Scheibe",
    "def zuege(n):\n    if n == 0:\n        return 0\n    return 2 * zuege(n - 1)\n\nwrite(zuege(stack_height()))\n",
  ],
  [
    "rek-hanoi-zuege",
    "linear statt verdoppelnd",
    "def zuege(n):\n    if n == 0:\n        return 0\n    return zuege(n - 1) + 1\n\nwrite(zuege(stack_height()))\n",
  ],
  [
    "rek-umdrehen",
    "innerer Bereich falsch",
    FAHRE +
      TAUSCHE +
      "def umdrehen(links, rechts):\n    if links < rechts:\n        tausche(links, rechts)\n        umdrehen(links + 1, rechts)\n\numdrehen(0, slot_count() - 1)\n",
  ],
  [
    "rek-umdrehen",
    "Basisfall zu früh",
    FAHRE +
      TAUSCHE +
      "def umdrehen(links, rechts):\n    if links < rechts - 1:\n        tausche(links, rechts)\n        umdrehen(links + 1, rechts - 1)\n\numdrehen(0, slot_count() - 1)\n",
    5,
  ],
  [
    "rek-umdrehen",
    "nur das äußere Paar",
    FAHRE + TAUSCHE + "tausche(0, slot_count() - 1)\n",
  ],
  [
    "rek-hanoi-protokoll",
    "Ausgabe in falscher Reihenfolge",
    FAHRE +
      HANOI_MOVE +
      "def turm(n, von, nach, hilf):\n    if n > 0:\n        turm(n - 1, von, hilf, nach)\n        write(nach)\n        write(von)\n        bewege(von, nach)\n        turm(n - 1, hilf, nach, von)\n\nturm(stack_height(), 0, 1, 2)\n",
  ],
  [
    "rek-hanoi-protokoll",
    "Ziel Platz 2 wie in der letzten Aufgabe",
    FAHRE +
      HANOI_MOVE +
      "def turm(n, von, nach, hilf):\n    if n > 0:\n        turm(n - 1, von, hilf, nach)\n        write(von)\n        write(nach)\n        bewege(von, nach)\n        turm(n - 1, hilf, nach, von)\n\nturm(stack_height(), 0, 2, 1)\n",
  ],
  [
    "rek-hanoi-protokoll",
    "ohne Protokoll",
    FAHRE +
      HANOI_MOVE +
      "def turm(n, von, nach, hilf):\n    if n > 0:\n        turm(n - 1, von, hilf, nach)\n        bewege(von, nach)\n        turm(n - 1, hilf, nach, von)\n\nturm(stack_height(), 0, 1, 2)\n",
  ],
  [
    "rek-merge-selbst",
    "Zusammenführen sortiert absteigend",
    FAHRE + MERGE.replace("CMP", ">=") + MERGESORT,
  ],
  [
    "rek-merge-selbst",
    "Zusammenführen ohne Vergleich",
    FAHRE +
      MERGE.replace("(i <= mitte and aux_at(i) CMP aux_at(j))", "i <= mitte") +
      MERGESORT,
  ],
  // ---- Kapitel 6
  [
    "baum-wurzel",
    "nur die Wurzel",
    "tower_enter()\nwrite(node_value())\ntower_exit()\n",
  ],
  [
    "baum-wurzel",
    "fehlende Kinder werden übersprungen",
    "tower_enter()\nwrite(node_value())\nif has_left():\n    tower_left()\n    write(node_value())\n    tower_up()\nif has_right():\n    tower_right()\n    write(node_value())\n    tower_up()\ntower_exit()\n",
  ],
  [
    "baum-wurzel",
    "rechts vor links",
    "tower_enter()\nwrite(node_value())\nif has_right():\n    tower_right()\n    write(node_value())\n    tower_up()\nelse:\n    write(0)\nif has_left():\n    tower_left()\n    write(node_value())\n    tower_up()\nelse:\n    write(0)\ntower_exit()\n",
  ],
  [
    "baum-wurzel",
    "Greifer bleibt im Turm",
    "tower_enter()\nwrite(node_value())\nif has_left():\n    tower_left()\n    write(node_value())\n    tower_up()\nelse:\n    write(0)\nif has_right():\n    tower_right()\n    write(node_value())\n    tower_up()\nelse:\n    write(0)\n",
  ],
  [
    "baum-kleinste",
    "geht nur einmal nach links",
    "tower_enter()\nif has_left():\n    tower_left()\nwrite(node_value())\ntower_exit()\n",
  ],
  [
    "baum-kleinste",
    "bleibt an der Wurzel",
    "tower_enter()\nwrite(node_value())\ntower_exit()\n",
  ],
  [
    "baum-hoehe",
    "zählt die Knoten",
    "def hoehe(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    return 1 + hoehe(2 * knoten + 1) + hoehe(2 * knoten + 2)\n\nwrite(hoehe(0))\n",
  ],
  [
    "baum-hoehe",
    "nur der linke Ast",
    "def hoehe(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    return 1 + hoehe(2 * knoten + 1)\n\nwrite(hoehe(0))\n",
  ],
  [
    "baum-hoehe",
    "vergisst die Wurzel",
    "def hoehe(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    links = hoehe(2 * knoten + 1)\n    rechts = hoehe(2 * knoten + 2)\n    if links > rechts:\n        return links\n    return rechts\n\nwrite(hoehe(0))\n",
  ],
  [
    "baum-suchweg",
    "Wurzel zählt nicht",
    "gesucht = read()\nbesucht = 0\nweiter = True\ntower_enter()\nwhile weiter:\n    if node_value() == gesucht:\n        weiter = False\n    else:\n        if gesucht < node_value() and has_left():\n            tower_left()\n            besucht = besucht + 1\n        else:\n            if gesucht > node_value() and has_right():\n                tower_right()\n                besucht = besucht + 1\n            else:\n                weiter = False\ntower_exit()\nwrite(besucht)\n",
  ],
  ["baum-suchweg", "immer die Höhe des Turms", "gesucht = read()\nwrite(4)\n"],
  [
    "baum-suchweg",
    "ohne Ausgabe der Zahl der Knoten",
    "gesucht = read()\ntower_enter()\ntower_exit()\nwrite(1)\n",
  ],
  [
    "baum-blaetter",
    "zählt alle Knoten",
    "def blaetter(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    return 1 + blaetter(2 * knoten + 1) + blaetter(2 * knoten + 2)\n\nwrite(blaetter(0))\n",
  ],
  [
    "baum-blaetter",
    "leerer Knoten zählt als Blatt",
    "def blaetter(knoten):\n    if node_at(knoten) == 0:\n        return 1\n    return blaetter(2 * knoten + 1) + blaetter(2 * knoten + 2)\n\nwrite(blaetter(0))\n",
  ],
  [
    "baum-blaetter",
    "nur die Blätter links",
    "def blaetter(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    if node_at(2 * knoten + 1) == 0 and node_at(2 * knoten + 2) == 0:\n        return 1\n    return blaetter(2 * knoten + 1)\n\nwrite(blaetter(0))\n",
  ],
];

test("lager-kapitel: Fehlprogramme und Konstanten scheitern in den gewerteten Runden", () => {
  const problems: string[] = [];
  for (const [id, name, source, minimum] of mutants) {
    const count = failures(id, source);
    if (count < 0) problems.push(`${id} / ${name}: ist kein gültiges Programm`);
    else if (count < (minimum ?? 10))
      problems.push(
        `${id} / ${name}: scheitert nur in ${count} von ${MUTANT_SEEDS} Runden`,
      );
  }
  assert.deepEqual(problems, []);
});
