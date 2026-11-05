import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  createState,
  evaluateProgram,
  runProgram,
  taskForCase,
  type Task,
} from "../../src/course/engine.ts";
import { pixelTasks } from "../../src/course/universes/pixelTasks.ts";
import { pixel, targetOf, type PixelSetup } from "../../src/course/universes/pixel.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

const byId = (id: string): Task => pixelTasks.find((task) => task.id === id)!;

test("die Welt hat vier Kapitel mit je 2 Transfer- und 1 Kür-Aufgabe, Pflichtaufgaben werden nicht leichter", () => {
  // Pflichtaufgaben je Kapitel: „Muster malen“ deckt die Gartenkapitel 1 bis 5 und 10 ab,
  // „Koordinaten und Bedingungen“ 6 bis 8, „Diagramme aus Listen“ 9, 11 und 12.
  const chapters: Record<string, number> = {
    "welt-pixel": 20,
    "welt-pixel-bedingt": 12,
    "welt-pixel-daten": 12,
    "welt-pixel-codierung": 7,
  };
  assert.equal(pixelTasks.length, 63);
  for (const [chapterId, coreCount] of Object.entries(chapters)) {
    const tasks = pixelTasks.filter((task) => task.chapterId === chapterId);
    assert.equal(tasks.length, coreCount + 3, chapterId);
    const core = tasks
      .filter((task) => task.role === "core")
      .map((task) => task.difficulty);
    assert.equal(core.length, coreCount, chapterId);
    assert.deepEqual(
      [...core].sort((x, y) => x - y),
      core,
      chapterId,
    );
  }
  pixelTasks.forEach((task) => {
    assert.ok(task.id.startsWith("pixel-"));
    assert.equal(new Set(task.tips).size, 3);
    assert.ok(
      task.description.length >= 16 && task.description.length <= 700,
      task.id,
    );
    // Feste Welten haben genau eine Runde, variable zwei bis vier Vorlagen.
    const cases = task.cases?.length ?? 0;
    if (task.variableWorld) assert.ok(cases >= 2 && cases <= 4, task.id);
    else assert.equal(cases, 1, task.id);
    assert.equal(new Set(task.check!.options.map((o) => o.label)).size, 3);
  });
});

test("jede Referenzlösung löst alle Runden: Blöcke, Python, JavaScript, Blockly", () => {
  for (const task of pixelTasks) {
    const check = (program: typeof task.solution, how: string) => {
      const evaluation = evaluateProgram(task, program);
      assert.equal(
        evaluation.status,
        "success",
        `${task.id} ${how}: ${evaluation.message}`,
      );
      assert.equal(evaluation.passed, evaluation.total, `${task.id} ${how}`);
    };
    check(task.solution, "Blöcke");
    for (const language of ["python", "javascript"] as const)
      check(
        fromCode(toCode(task.solution, language), language, task),
        language,
      );
    const workspace = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(
        workspaceForProgram(task.solution),
        workspace,
      );
      check(
        programFromWorkspace(
          JSON.parse(
            JSON.stringify(Blockly.serialization.workspaces.save(workspace)),
          ),
        ),
        "Blockly",
      );
      check(
        programFromWorkspace(
          JSON.parse(JSON.stringify(workspaceForProgram(task.solution))),
        ),
        "Serialisierung",
      );
    } finally {
      workspace.dispose();
    }
  }
});

test("über 40 Seeds bleibt die Referenzlösung erfolgreich und unter dem Schrittlimit", () => {
  for (const task of pixelTasks)
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(task, seed * 7919 + 13);
      const evaluation = evaluateProgram(round, round.solution);
      assert.equal(
        evaluation.status,
        "success",
        `${task.id} Seed ${seed}: ${evaluation.message}`,
      );
      assert.ok(
        runProgram(round, round.solution).steps < 700,
        `${task.id} Seed ${seed}`,
      );
    }
});

test("Variable Level zeigen verschiedene Welten, feste immer dieselbe; das Zielbild folgt dem Setup", () => {
  for (const id of ["pixel-zeile", "pixel-saeulendiagramm"]) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 30; seed++)
      seen.add(
        JSON.stringify(
          instantiateWorld(byId(id), seed).universeSetup as PixelSetup,
        ),
      );
    assert.ok(seen.size >= 5, id);
  }
  for (const id of [
    "pixel-schachbrett",
    "pixel-malen-nach-zahlen",
    "pixel-quadrate",
    "pixel-treppe",
  ]) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 30; seed++)
      seen.add(
        JSON.stringify(
          instantiateWorld(byId(id), seed).universeSetup as PixelSetup,
        ),
      );
    assert.equal(seen.size, 1, id);
  }
  const towers = byId("pixel-saeulendiagramm");
  for (let seed = 0; seed < 30; seed++) {
    const setup = instantiateWorld(towers, seed).universeSetup as PixelSetup;
    const target = targetOf(setup);
    const heights = setup.numbers![setup.height - 1].split("").map(Number);
    heights.forEach((h, col) => {
      assert.ok(h >= 1 && h <= setup.height - 1);
      assert.equal(target.filter((row) => row[col]).length, h);
    });
  }
});

test("typische falsche Programme scheitern mit sinnvoller Meldung", () => {
  const wrong: Record<string, [string, RegExp][]> = {
    "pixel-bilderrahmen": [
      [
        'for _ in range(5):\n    paint("black")\n    go_right()\n',
        /Rand|Felder/,
      ],
      [
        'for _ in range(4):\n    paint("red")\n    go_right()\nfor _ in range(4):\n    paint("red")\n    go_down()\nfor _ in range(4):\n    paint("red")\n    go_left()\nfor _ in range(4):\n    paint("red")\n    go_up()\n',
        /gemalt|Feld/,
      ],
    ],
    "pixel-schachbrett": [
      [
        'for _ in range(canvas_height()):\n    for _ in range(canvas_width()):\n        if (column() + row()) % 2 == 0:\n            paint("black")\n        go_right()\n',
        /Rand/,
      ],
      [
        'for _ in range(canvas_height()):\n    for _ in range(canvas_width()):\n        if (column() + row()) % 2 == 1:\n            paint("black")\n        if column() < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if row() < canvas_height() - 1:\n        go_down()\n',
        /Felder stimmen noch nicht/,
      ],
    ],
    "pixel-saeulendiagramm": [
      [
        'for _ in range(canvas_width()):\n    for _ in range(3):\n        paint("blue")\n        go_up()\n    for _ in range(3):\n        go_down()\n    if column() < canvas_width() - 1:\n        go_right()\n',
        /Feld|Rand|set/,
      ],
    ],
    "pixel-quadrate": [
      [
        'for _ in range(canvas_height()):\n    for _ in range(canvas_width()):\n        if field_number() > 0:\n            paint("yellow")\n        if column() < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if row() < canvas_height() - 1:\n        go_down()\n',
        /Felder stimmen noch nicht|define/,
      ],
    ],
  };
  for (const [id, programs] of Object.entries(wrong)) {
    const task = byId(id);
    for (const [source, message] of programs) {
      const evaluation = evaluateProgram(
        task,
        fromCode(source, "python", task),
      );
      assert.equal(evaluation.status, "error", id);
      assert.match(evaluation.message, message, `${id}: ${evaluation.message}`);
    }
  }
  // Malen nach Zahlen: nur zwei der drei Farben (das Starterprogramm) reicht nicht.
  const numbers = byId("pixel-malen-nach-zahlen");
  const starter = evaluateProgram(numbers, numbers.starter);
  assert.equal(starter.status, "error");
  assert.match(starter.message, /dort fehlt noch/);
  // Das Starterprogramm der Quadrate malt nur Einzelfelder.
  const squares = byId("pixel-quadrate");
  assert.equal(evaluateProgram(squares, squares.starter).status, "error");
  assert.equal(
    evaluateProgram(
      byId("pixel-bilderrahmen"),
      byId("pixel-bilderrahmen").starter,
    ).status,
    "error",
  );
});

test("Schachbrett startet mit dem Zeilengerüst, Säulendiagramm schreibt die Schleifen selbst", () => {
  const checker = byId("pixel-schachbrett");
  assert.ok(checker.starter.length > 0);
  assert.match(
    checker.description,
    /Der Roboter fährt schon Zeile für Zeile über die Leinwand\. Ergänze, wann er malt\./,
  );
  // Das Gerüst allein malt nichts und scheitert.
  assert.equal(evaluateProgram(checker, checker.starter).status, "error");
  // Die Säulen-Aufgabe hat kein Gerüst: die verschachtelte Schleife schreibt man selbst.
  const bars = byId("pixel-saeulendiagramm");
  assert.equal(bars.starter.length, 0);
  assert.match(
    bars.description,
    /^Unten stehen Messwerte: Jede Zahl gibt die Höhe einer Säule an\. Male über jeder Zahl eine blaue Säule dieser Höhe\. Das Zahlenfeld selbst ist das unterste Feld der Säule\./,
  );
});

test("Texte: keine Python-Syntax in Beschreibung der Listenaufgabe, Statuszeile kurz", () => {
  assert.doesNotMatch(byId("pixel-liste-als-diagramm").description, /read\(\)/);
  assert.match(
    byId("pixel-liste-als-diagramm").description,
    /„nächste Eingabe“ \(read\)/,
  );
  assert.doesNotMatch(
    byId("pixel-malen-nach-zahlen").description,
    /jede Runde ein anderes/,
  );
  const squares = byId("pixel-quadrate");
  assert.doesNotMatch(squares.check!.prompt, /Wozu dient/);
  assert.match(squares.check!.prompt, /„seite“ gleich 2/);
  const checks = byId("pixel-bilderrahmen").check!.options.map((o) => o.label);
  assert.ok(
    checks.includes(
      "Das Eckfeld gehört zu keiner Seite, deshalb wird es extra gemalt.",
    ),
  );
  assert.ok(!checks.some((l) => /^Weil /.test(l)));
  assert.ok(!checks.some((l) => /müde/.test(l)));
});

test("Hartkodieren einer Runde funktioniert in den Zufallsrunden nicht", () => {
  const task = byId("pixel-saeulendiagramm");
  // Lösung nur für die Startrunde (Höhen 3, 1, 4, 2, 3).
  const hardcoded = fromCode(
    [3, 1, 4, 2, 3]
      .map(
        (h, i) =>
          `for _ in range(${h}):\n    paint("blue")\n    go_up()\nfor _ in range(${h}):\n    go_down()\n${i < 4 ? "go_right()\n" : ""}`,
      )
      .join(""),
    "python",
    task,
  );
  assert.equal(evaluateProgram(task, hardcoded).status, "error");
  let failures = 0;
  for (let seed = 0; seed < 20; seed++)
    if (
      evaluateProgram(instantiateWorld(task, seed), hardcoded).status ===
      "error"
    )
      failures++;
  assert.ok(failures >= 15);
});

test("Weltmechanik: Rand, Farben, Sensoren, Löschen und Zielprüfung", () => {
  const setup: PixelSetup = {
    width: 3,
    height: 2,
    rule: "numbers",
    numbers: ["12.", "..3"],
    marked: ["#..", "..."],
    palette: ["", "black", "red", "yellow"],
  };
  const state = pixel.create(setup);
  const ask = (name: string) => pixel.ask(state, name, [], setup);
  assert.deepEqual(
    [ask("column"), ask("row"), ask("canvasWidth"), ask("canvasHeight")],
    [0, 0, 3, 2],
  );
  assert.equal(ask("fieldNumber"), 1);
  assert.equal(ask("isMarked"), true);
  assert.equal(ask("fieldColour"), "");
  assert.throws(() => pixel.run(state, "goUp", [], setup), /oberen Rand/);
  assert.throws(() => pixel.run(state, "goLeft", [], setup), /linken Rand/);
  assert.throws(
    () => pixel.run(state, "paint", ["pink"], setup),
    /Farbe kenne ich nicht/,
  );
  pixel.run(state, "paint", ["black"], setup);
  assert.equal(ask("fieldColour"), "black");
  pixel.run(state, "paint", ["red"], setup);
  assert.equal(ask("fieldColour"), "red");
  pixel.run(state, "erase", [], setup);
  assert.equal(ask("fieldColour"), "");
  pixel.run(state, "goRight", [], setup);
  assert.equal(ask("fieldNumber"), 2);
  assert.equal(ask("isMarked"), false);
  pixel.run(state, "goRight", [], setup);
  assert.throws(() => pixel.run(state, "goRight", [], setup), /rechten Rand/);
  pixel.run(state, "goDown", [], setup);
  assert.throws(() => pixel.run(state, "goDown", [], setup), /unteren Rand/);
  assert.equal(ask("row"), 1);

  // Zielprüfung: Anzahl falscher Felder und erstes falsches Feld.
  const [message] = pixel.goal(state, setup, {
    output: [],
    variables: {},
    steps: 0,
  });
  assert.match(message, /^3 Felder stimmen noch nicht/);
  assert.match(message, /\(Spalte 0, Zeile 0\)/);
  pixel.run(state, "paint", ["yellow"], setup);
  state.cells[0][0] = "black";
  state.cells[0][1] = "red";
  assert.deepEqual(
    pixel.goal(state, setup, { output: [], variables: {}, steps: 0 }),
    [],
  );
  state.cells[0][2] = "blue";
  assert.match(
    pixel.goal(state, setup, { output: [], variables: {}, steps: 0 })[0],
    /1 Feld stimmt noch nicht.*\(Spalte 2, Zeile 0\).*blau gemalt.*leer/,
  );
  assert.deepEqual(
    pixel.stats!(state, setup).map((item) => item.value),
    ["3 / 3", "1", "(2, 1)"],
  );
});

test("Zielbilder der Regeln", () => {
  assert.deepEqual(
    targetOf({ width: 3, height: 2, rule: "checker", colour: "red" }),
    [
      ["red", "", "red"],
      ["", "red", ""],
    ],
  );
  assert.deepEqual(
    targetOf({
      width: 4,
      height: 3,
      rule: "squares",
      colour: "yellow",
      numbers: ["....", "....", "2..."],
    }),
    [
      ["", "", "", ""],
      ["yellow", "yellow", "", ""],
      ["yellow", "yellow", "", ""],
    ],
  );
  const state = createState(taskForCase(byId("pixel-bilderrahmen"), 0));
  const start = state.universe as { x: number; y: number };
  assert.deepEqual([start.x, start.y], [0, 0]);
});

test("Zufallseingaben: die Säulenhöhen kommen als Liste über read() und wechseln je Runde", () => {
  const task = pixelTasks.find(
    (item) => item.id === "pixel-liste-als-diagramm",
  )!;
  const lists = new Set<string>();
  for (let seed = 0; seed < 40; seed++) {
    const round = instantiateWorld(task, seed);
    assert.ok(Array.isArray(round.inputs?.[0]), `seed ${seed}`);
    lists.add(JSON.stringify(round.inputs));
    assert.equal(
      evaluateProgram(round, task.solution).status,
      "success",
      `seed ${seed}`,
    );
  }
  assert.ok(lists.size > 20);
  // A program that ignores the list and paints the authored heights fails elsewhere.
  const fixed = fromCode(
    'werte = [2, 4, 1, 3]\nfor i in range(4):\n    for _ in range(werte[i]):\n        paint("green")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < 3:\n        go_right()\n',
    "python",
    task,
  );
  const failures = Array.from(
    { length: 20 },
    (_, seed) => evaluateProgram(instantiateWorld(task, seed), fixed).status,
  ).filter((status) => status === "error").length;
  assert.ok(failures > 15);
});

test("Die Treppe: Zielbild, feste Höhe und typische Fehler", () => {
  const task = byId("pixel-treppe");
  assert.equal(task.role, "challenge");
  assert.deepEqual(
    targetOf({ width: 4, height: 3, rule: "stairs", colour: "red" }),
    [
      ["red", "", "", ""],
      ["red", "red", "", ""],
      ["red", "red", "red", ""],
    ],
  );
  for (let seed = 0; seed < 40; seed++) {
    const setup = instantiateWorld(task, seed).universeSetup as PixelSetup;
    assert.equal(setup.height, 5);
    assert.equal(setup.width, setup.height + 1);
  }
  const wrong: [string, RegExp][] = [
    // Die Länge der Zeilen ist fest: jede Zeile bekommt gleich viele Felder.
    [
      'for _ in range(canvas_height() - 1):\n    for _ in range(3):\n        paint("red")\n        go_right()\n    for _ in range(3):\n        go_left()\n    go_down()\nfor _ in range(3):\n    paint("red")\n    go_right()\n',
      /Felder stimmen noch nicht|Rand/,
    ],
    // Ohne den Weg zurück beginnt jede Zeile zu weit rechts.
    [
      'laenge = 1\nfor _ in range(canvas_height() - 1):\n    for _ in range(laenge):\n        paint("red")\n        go_right()\n    go_down()\n    laenge = laenge + 1\nfor _ in range(laenge):\n    paint("red")\n    go_right()\n',
      /Felder stimmen noch nicht|Rand/,
    ],
    // In der letzten Zeile fährt der Roboter über den unteren Rand.
    [
      'laenge = 1\nfor _ in range(canvas_height()):\n    for _ in range(laenge):\n        paint("red")\n        go_right()\n    for _ in range(laenge):\n        go_left()\n    go_down()\n    laenge = laenge + 1\n',
      /unteren Rand/,
    ],
  ];
  for (const [source, message] of wrong) {
    const evaluation = evaluateProgram(task, fromCode(source, "python", task));
    assert.equal(evaluation.status, "error");
    assert.match(evaluation.message, message, evaluation.message);
  }
});

// ------------------------------------------------------------- Kritik Runde 2

const ROUNDS = 60;
const inRounds = (id: string, source: string) =>
  Array.from({ length: ROUNDS }, (_, seed) => {
    const round = instantiateWorld(byId(id), seed * 7919 + 11);
    return evaluateProgram(round, fromCode(source, "python", round));
  });
const frame = (body: string) =>
  `for _ in range(canvas_height()):\n    for _ in range(canvas_width()):\n${body}        if column() < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if row() < canvas_height() - 1:\n        go_down()\n`;
const optionOf = (id: string) => {
  const check = byId(id).check!;
  return {
    prompt: check.prompt,
    correct: check.options.find((o) => o.id === check.correct)!.label,
    all: check.options.map((o) => o.label),
  };
};

test("Malen nach Zahlen: wer nur auf 1 und 2 fragt, lässt die 3 leer (60 Runden)", () => {
  const twoColours = frame(
    '        if field_number() == 1:\n            paint("black")\n        if field_number() == 2:\n            paint("red")\n',
  );
  for (const evaluation of inRounds("pixel-malen-nach-zahlen", twoColours)) {
    assert.equal(evaluation.status, "error");
    assert.match(
      evaluation.message,
      /Felder stimmen noch nicht|dort fehlt noch/,
    );
  }
  const all = frame(
    '        if field_number() == 1:\n            paint("black")\n        if field_number() == 2:\n            paint("red")\n        if field_number() == 3:\n            paint("yellow")\n',
  );
  for (const evaluation of inRounds("pixel-malen-nach-zahlen", all))
    assert.equal(evaluation.status, "success");
  const option = optionOf("pixel-malen-nach-zahlen");
  assert.match(
    option.prompt,
    /Du fragst nur auf 1 und 2\. Das Motiv enthält auch eine 3\. Was passiert auf dem Feld mit der 3\?/,
  );
  assert.match(option.correct, /leer/);
});

test("Schachbrett: die falsche Parität scheitert in 60 Runden, die Frage hat plausible Distraktoren", () => {
  const odd = frame(
    '        if (column() + row()) % 2 == 1:\n            paint("black")\n',
  );
  for (const evaluation of inRounds("pixel-schachbrett", odd))
    assert.equal(evaluation.status, "error");
  const labels = optionOf("pixel-schachbrett").all.join(" | ");
  assert.doesNotMatch(labels, /den Rest 2/);
  assert.match(
    labels,
    /Rest 1 bei Teilung durch 2 steht für ein schwarzes Feld/,
  );
});

test("Liste als Diagramm: die Frage prüft den Index, nicht die Null-Schleife (60 Runden)", () => {
  const option = optionOf("pixel-liste-als-diagramm");
  assert.match(
    option.prompt,
    /Die Liste ist \[2, 4, 1, 3\]\. Welche Höhe hat die Säule in Spalte 2/,
  );
  assert.match(option.correct, /^1, denn/);
  // Index um eins verschoben scheitert in jeder Runde.
  const shifted =
    'werte = read()\nfor i in range(length(werte) - 1):\n    for _ in range(werte[i + 1]):\n        paint("green")\n        go_up()\n    for _ in range(werte[i + 1]):\n        go_down()\n    go_right()\n';
  for (const evaluation of inRounds("pixel-liste-als-diagramm", shifted))
    assert.equal(evaluation.status, "error");
  const right = toCode(byId("pixel-liste-als-diagramm").solution, "python");
  for (const evaluation of inRounds("pixel-liste-als-diagramm", right))
    assert.equal(evaluation.status, "success");
});

test("Treppe: der Hinweis ist ein Denkanstoß ohne Formel, falsche Grenzen scheitern in 60 Runden", () => {
  const task = byId("pixel-treppe");
  assert.match(task.hint, /\?$/);
  assert.doesNotMatch(task.hint, /[0-9+]|i\b/);
  for (const t of pixelTasks) assert.ok(!t.tips!.includes(t.hint), t.id);
  const fixedWidth =
    'for _ in range(canvas_height() - 1):\n    for _ in range(3):\n        paint("red")\n        go_right()\n    for _ in range(3):\n        go_left()\n    go_down()\nfor _ in range(3):\n    paint("red")\n    go_right()\n';
  const startsAtZero =
    'laenge = 0\nfor _ in range(canvas_height() - 1):\n    for _ in range(laenge):\n        paint("red")\n        go_right()\n    for _ in range(laenge):\n        go_left()\n    go_down()\n    laenge = laenge + 1\nfor _ in range(laenge):\n    paint("red")\n    go_right()\n';
  for (const source of [fixedWidth, startsAtZero])
    for (const evaluation of inRounds("pixel-treppe", source))
      assert.equal(evaluation.status, "error");
  for (const evaluation of inRounds(
    "pixel-treppe",
    toCode(task.solution, "python"),
  ))
    assert.equal(evaluation.status, "success");
});

// ---------------------------------------------- Runden mit eigener Musterlösung

test("Strich, Rahmen und Quadratreihe sind feste Bilder: eine Welt, die Musterlösung der Aufgabe löst sie", () => {
  for (const id of [
    "pixel-erster-strich",
    "pixel-bilderrahmen",
    "pixel-quadrate-reihe",
  ]) {
    const task = byId(id);
    assert.ok(!task.variableWorld, id);
    for (let seed = 1; seed <= 20; seed++) {
      const round = instantiateWorld(task, seed);
      assert.ok(!("solutionCode" in (round.universeSetup as object)), id);
      assert.equal(
        JSON.stringify(round.solution),
        JSON.stringify(task.solution),
        id,
      );
      assert.equal(evaluateProgram(round, task.solution).status, "success", id);
    }
  }
});

test("zum nächsten Feld: Zeile für Zeile, am Ende bleibt der Roboter stehen", () => {
  const setup: PixelSetup = { width: 2, height: 2, rule: "full" };
  const state = pixel.create(setup);
  const at = () => [state.x, state.y];
  pixel.run(state, "nextField", [], setup);
  assert.deepEqual(at(), [1, 0]);
  pixel.run(state, "nextField", [], setup);
  assert.deepEqual(at(), [0, 1]);
  pixel.run(state, "nextField", [], setup);
  pixel.run(state, "nextField", [], setup);
  assert.deepEqual(at(), [1, 1]);
});

test("Markierte Felder: das Herz ist die eine feste Welt", () => {
  const task = byId("pixel-markierte-felder");
  assert.ok(!task.variableWorld);
  const worlds = new Set<string>();
  for (let seed = 1; seed <= 20; seed++) {
    const setup = instantiateWorld(task, seed).universeSetup as PixelSetup;
    worlds.add(setup.marked!.join("/"));
  }
  assert.deepEqual(
    [...worlds],
    [".##.##./#######/#######/.#####./..###../...#..."],
  );
});

test("Zwei Säulen aus einer Liste: beide Höhen kommen als eine Liste", () => {
  const task = byId("pixel-zwei-saeulen-liste");
  for (let seed = 1; seed <= 20; seed++) {
    const round = instantiateWorld(task, seed);
    assert.equal(round.inputs?.length, 1);
    assert.ok(Array.isArray(round.inputs?.[0]));
    assert.equal((round.inputs?.[0] as number[]).length, 2);
    assert.equal(evaluateProgram(round, task.solution).status, "success");
  }
});
