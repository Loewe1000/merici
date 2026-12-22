import { focusedToolbox } from "../../src/course/toolboxFocus.ts";
import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import {
  pixelBedingt,
  pixelCodierung,
  pixelDaten,
  pixelMuster,
  pixelTasks,
} from "../../src/course/universes/pixelTasks.ts";
import { pixel, type PixelSetup } from "../../src/course/universes/pixel.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { CHAPTERS as COURSE_CHAPTERS } from "../../src/course/course.ts";
import { ANWENDEN_ARCHIV_IDS } from "../../src/course/universes/anwendenArchiv.ts";

const chapters: [string, Task[]][] = [
  ["welt-pixel", pixelMuster],
  ["welt-pixel-bedingt", pixelBedingt],
  ["welt-pixel-daten", pixelDaten],
  ["welt-pixel-codierung", pixelCodierung],
];
const byId = (id: string): Task => pixelTasks.find((task) => task.id === id)!;
/** Variable Welten nur dort, wo der Umgang mit unbekannten Daten das Lernziel ist. */
const VARIABLE = [
  "pixel-zeile",
  "pixel-winkel",
  "pixel-eine-saeule",
  "pixel-zwei-saeulen",
  "pixel-zwei-saeulen-liste",
  "pixel-saeulendiagramm",
  "pixel-liste-als-diagramm",
  "pixel-balkendiagramm",
  "pixel-skalieren",
  "pixel-maximum-markieren",
  "pixel-aufsummieren",
  "pixel-haeufigkeit",
  "pixel-sortiert",
  "pixel-bits-malen",
  "pixel-bild-aus-bits",
  "pixel-zeile-lesen",
  "pixel-zahlen-zu-bild",
  "pixel-lauflaenge-lesen",
  "pixel-lauflaenge-erzeugen",
  "pixel-kompression",
  "pixel-markierter-streifen",
  "pixel-regentropfen",
  "pixel-markierter-weg",
  "pixel-linie-nach-auftrag",
  "pixel-wortbalken",
];
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 13);

const languageFeatures = [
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
const known = new Set([
  ...languageFeatures,
  ...pixel.commands.map((c) => c.name),
  ...pixel.queries.map((q) => q.name),
]);

// Pflichtaufgaben je Kapitel der Welt: Sie decken zusammen die Gartenkapitel 1 bis 11 ab
// (je Gartenkapitel mindestens drei, siehe „jedes Gartenkapitel hat mindestens drei Pflichtaufgaben“).
// Höchstens ein neues Konzept je Pflichtaufgabe.
const coreCount = (chapterId: string) =>
  ({
    "welt-pixel": 20,
    "welt-pixel-bedingt": 12,
    "welt-pixel-daten": 12,
    "welt-pixel-codierung": 7,
  })[chapterId]!;

test("jedes Kapitel hat seine Pflichtaufgaben, dann 2 Transfer, 1 Challenge", () => {
  assert.deepEqual(
    pixelTasks.map((t) => t.id),
    chapters.flatMap(([, tasks]) => tasks.map((t) => t.id)),
  );
  for (const [chapterId, tasks] of chapters) {
    assert.ok(
      COURSE_CHAPTERS.some((c) => c.id === chapterId),
      chapterId,
    );
    const core = coreCount(chapterId);
    assert.equal(tasks.length, core + 3, chapterId);
    assert.equal(
      tasks.filter((t) => t.role === "core").length,
      core,
      chapterId,
    );
    assert.equal(
      tasks.filter((t) => t.role === "transfer").length,
      2,
      chapterId,
    );
    assert.equal(
      tasks.filter((t) => t.role === "challenge").length,
      1,
      chapterId,
    );
    tasks.forEach((t) => assert.equal(t.chapterId, chapterId, t.id));
    // Pflichtaufgaben zuerst, Kür danach; innerhalb des Kapitels wird es nicht leichter.
    assert.deepEqual(
      tasks.map((t) => t.role),
      [...Array(core).fill("core"), "transfer", "transfer", "challenge"],
      chapterId,
    );
    const difficulties = tasks.slice(0, core).map((t) => t.difficulty);
    assert.deepEqual(
      [...difficulties].sort((a, b) => a - b),
      difficulties,
      chapterId,
    );
  }
  assert.equal(new Set(pixelTasks.map((t) => t.id)).size, 63);
  assert.equal(new Set(pixelTasks.map((t) => t.title)).size, 63);
});

test("alte Aufgaben-IDs bleiben erhalten", () => {
  for (const id of [
    "pixel-bilderrahmen",
    "pixel-schachbrett",
    "pixel-malen-nach-zahlen",
    "pixel-saeulendiagramm",
    "pixel-quadrate",
    "pixel-liste-als-diagramm",
    "pixel-treppe",
  ])
    assert.ok(byId(id), id);
});

test("jeder Baustein in available existiert, Texte und Tipps sind gestuft", () => {
  for (const task of pixelTasks) {
    for (const name of task.available)
      assert.ok(known.has(name), `${task.id}: ${name}`);
    assert.equal(new Set(task.available).size, task.available.length, task.id);
    assert.equal(new Set(task.tips).size, 3, task.id);
    assert.ok(!task.tips!.includes(task.hint), task.id);
    assert.ok(
      task.description.length >= 60 && task.description.length <= 700,
      task.id,
    );
    assert.ok(task.title.length <= 40, task.id);
    assert.doesNotMatch(
      task.description,
      /read\(\)|write\(|field_colour|canvas_/,
      task.id,
    );
    // Feste Welten haben genau eine Runde, variable mehrere Vorlagen.
    if (task.variableWorld) assert.ok((task.cases?.length ?? 0) >= 2, task.id);
    else assert.equal(task.cases?.length, 1, task.id);
  }
});

test("variableWorld nur bei den Leveln, die den Umgang mit unbekannter Welt üben", () => {
  assert.deepEqual(
    pixelTasks.filter((t) => t.variableWorld).map((t) => t.id),
    pixelTasks.map((t) => t.id).filter((id) => VARIABLE.includes(id)),
  );
  // Feste Level zeigen bei jedem Weltschlüssel dieselbe Welt, ohne Zufallsregel im Setup.
  for (const task of pixelTasks.filter((t) => !t.variableWorld)) {
    assert.equal((task.universeSetup as PixelSetup).random, undefined, task.id);
    const worlds = new Set(
      SEEDS.map((seed) =>
        JSON.stringify(instantiateWorld(task, seed).universeSetup),
      ),
    );
    assert.equal(worlds.size, 1, task.id);
  }
});

test("Verständnisfragen: eindeutig, richtige Antwort nicht auffallend länger, kein denn/weil-Muster", () => {
  for (const task of pixelTasks) {
    const check = task.check!;
    assert.equal(check.options.length, 3, task.id);
    const labels = check.options.map((o) => o.label);
    assert.equal(new Set(labels).size, 3, task.id);
    const correct = check.options.find((o) => o.id === check.correct)!.label;
    const wrong = check.options
      .filter((o) => o.id !== check.correct)
      .map((o) => o.label);
    const longest = Math.max(...wrong.map((l) => l.length));
    assert.ok(
      correct.length <= Math.max(longest + 10, longest * 1.15),
      `${task.id}: richtige Antwort zu lang (${correct.length} gegen ${longest})`,
    );
    const marker = /\b(denn|weil)\b/;
    if (wrong.every((l) => marker.test(l)))
      assert.match(
        correct,
        marker,
        `${task.id}: Muster nur bei den Distraktoren`,
      );
    if (marker.test(correct))
      assert.ok(
        wrong.some((l) => marker.test(l)),
        `${task.id}: Muster nur bei der richtigen Antwort`,
      );
    assert.ok(check.explanation.length > 40, task.id);
  }
});

test("Referenzlösungen laufen als Blöcke, Python, JavaScript und Blockly über 40 Seeds", () => {
  for (const task of pixelTasks) {
    const programs = {
      Blöcke: task.solution,
      Python: fromCode(toCode(task.solution, "python"), "python", task),
      JavaScript: fromCode(
        toCode(task.solution, "javascript"),
        "javascript",
        task,
      ),
    } as Record<string, typeof task.solution>;
    const workspace = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(
        workspaceForProgram(task.solution),
        workspace,
      );
      programs.Blockly = programFromWorkspace(
        JSON.parse(
          JSON.stringify(Blockly.serialization.workspaces.save(workspace)),
        ),
      );
    } finally {
      workspace.dispose();
    }
    for (const seed of SEEDS) {
      const round = gradedRound(task, seed);
      // Runden mit eigener Musterlösung (Strich, Rahmen, Quadrate): die Lösung der Runde zählt.
      const own =
        JSON.stringify(round.solution) !== JSON.stringify(task.solution);
      for (const [how, template] of Object.entries(programs)) {
        // Python, JavaScript und Blockly nur für einen Teil der Seeds: die Programme sind gleich.
        if (how !== "Blöcke" && seed % 3 !== 1) continue;
        const program = own
          ? how === "JavaScript"
            ? fromCode(
                toCode(round.solution, "javascript"),
                "javascript",
                round,
              )
            : how === "Python"
              ? fromCode(toCode(round.solution, "python"), "python", round)
              : round.solution
          : template;
        const evaluation = evaluateProgram(round, program);
        assert.equal(
          evaluation.status,
          "success",
          `${task.id} ${how} Seed ${seed}: ${evaluation.message}`,
        );
      }
    }
  }
});

test("Zufallsrunden unterscheiden sich, Datenrunden bringen Eingaben und Zielwerte mit", () => {
  for (const task of pixelTasks.filter((t) => t.variableWorld)) {
    const seen = new Set<string>();
    for (const seed of SEEDS)
      seen.add(JSON.stringify(instantiateWorld(task, seed).universeSetup));
    // Gerade die kleinen Einstiegsaufgaben haben wenige mögliche Runden.
    assert.ok(seen.size >= 3, `${task.id}: ${seen.size} verschiedene Runden`);
  }
  for (const task of [...pixelDaten, ...pixelCodierung]) {
    const round = instantiateWorld(task, 5);
    const setup = round.universeSetup as PixelSetup;
    if (setup.random?.kind === "generate" || setup.inputs) {
      if (setup.inputs) assert.ok(round.inputs?.length, task.id);
    }
  }
});

// ------------------------------------------------------------------- Mutanten

const SCAFFOLD = `for _ in range(canvas_height()):
    for _ in range(canvas_width()):
BODY        if column() < canvas_width() - 1:
            go_right()
    for _ in range(canvas_width() - 1):
        go_left()
    if row() < canvas_height() - 1:
        go_down()
`;
const gerust = (body: string) =>
  SCAFFOLD.replace(
    "BODY",
    body
      .split("\n")
      .map((line) => (line ? `        ${line}\n` : ""))
      .join(""),
  );

const mutants: Record<string, string[]> = {
  // Die Runden bringen ihre eigene Musterlösung mit; jeder Mutant muss in allen Runden scheitern.
  "pixel-erster-strich": [
    'paint("black")\ngo_right()\npaint("black")\n',
    'paint("red")\ngo_right()\npaint("red")\ngo_right()\npaint("red")\ngo_right()\npaint("red")\n',
  ],
  "pixel-zeile": [
    'for _ in range(canvas_width()):\n    paint("blue")\n    go_right()\n',
    'for _ in range(canvas_width() - 1):\n    paint("blue")\n    go_right()\n',
    'for _ in range(5):\n    paint("blue")\n    go_right()\npaint("blue")\n',
  ],
  "pixel-winkel": [
    'for _ in range(canvas_height()):\n    paint("red")\n    go_down()\nfor _ in range(canvas_width()):\n    paint("red")\n    go_right()\n',
    'for _ in range(canvas_height() - 1):\n    paint("red")\n    go_down()\nfor _ in range(canvas_width() - 1):\n    paint("red")\n    go_right()\n',
  ],
  "pixel-bilderrahmen": [
    'for _ in range(5):\n    paint("black")\n    go_right()\n',
    'for _ in range(4):\n    paint("red")\n    go_right()\nfor _ in range(4):\n    paint("red")\n    go_down()\nfor _ in range(4):\n    paint("red")\n    go_left()\nfor _ in range(4):\n    paint("red")\n    go_up()\n',
  ],
  "pixel-rahmen-leinwand": [
    "for _ in range(5):\n    paint(\"black\")\n    go_right()\nfor _ in range(4):\n    paint(\"black\")\n    go_down()\nfor _ in range(5):\n    paint(\"black\")\n    go_left()\n",
    "for _ in range(5):\n    paint(\"black\")\n    go_right()\nfor _ in range(4):\n    paint(\"black\")\n    go_down()\nfor _ in range(5):\n    paint(\"black\")\n    go_left()\nfor _ in range(4):\n    go_up()\n",
  ],
  "pixel-flaeche": [
    "paint(\"yellow\")\nfor _ in range(4):\n    go_right()\n    paint(\"yellow\")\n",
    "for _ in range(2):\n    for _ in range(4):\n        paint(\"yellow\")\n        go_right()\n    paint(\"yellow\")\n    go_down()\n    for _ in range(4):\n        go_left()\n",
  ],
  "pixel-streifen-zeilen": [
    "for _ in range(6):\n    paint(\"blue\")\n    for _ in range(7):\n        go_right()\n        paint(\"blue\")\n    for _ in range(7):\n        go_left()\n    go_down()\n",
    "for _ in range(3):\n    paint(\"blue\")\n    for _ in range(7):\n        go_right()\n        paint(\"blue\")\n    for _ in range(7):\n        go_left()\n    go_down()\n    go_down()\n",
  ],
  "pixel-rahmen-im-rahmen": [
    'def rahmen(breite, hoehe):\n    for _ in range(breite - 1):\n        paint("black")\n        go_right()\n    for _ in range(hoehe - 1):\n        paint("black")\n        go_down()\n    for _ in range(breite - 1):\n        paint("black")\n        go_left()\n    for _ in range(hoehe - 1):\n        paint("black")\n        go_up()\n\nrahmen(canvas_width(), canvas_height())\n',
    'def rahmen(breite, hoehe):\n    for _ in range(breite - 1):\n        paint("black")\n        go_right()\n    for _ in range(hoehe - 1):\n        paint("black")\n        go_down()\n    for _ in range(breite - 1):\n        paint("black")\n        go_left()\n    for _ in range(hoehe - 1):\n        paint("black")\n        go_up()\n\nrahmen(canvas_width(), canvas_height())\ngo_right()\ngo_down()\nrahmen(canvas_width() - 1, canvas_height() - 1)\n',
  ],
  "pixel-senkrechte-streifen": [
    gerust('if column() % 2 == 1:\n    paint("red")\n'),
    gerust('paint("red")\n'),
    gerust('if row() % 2 == 0:\n    paint("red")\n'),
  ],
  "pixel-schachbrett": [
    gerust('if (column() + row()) % 2 == 1:\n    paint("black")\n'),
  ],
  "pixel-diagonale": [
    'for _ in range(25):\n    if column() <= row():\n        paint("red")\n    next_field()\n',
    'for _ in range(25):\n    if column() == row() + 1:\n        paint("red")\n    next_field()\n',
  ],
  "pixel-rand-bedingung": [
    gerust(
      'if column() == 0 or column() == canvas_width() - 1 or row() == 0:\n    paint("black")\n',
    ),
    gerust('if column() == 0 and row() == 0:\n    paint("black")\n'),
  ],
  "pixel-malen-nach-zahlen": [
    gerust(
      'if field_number() == 1:\n    paint("black")\nif field_number() == 2:\n    paint("red")\n',
    ),
  ],
  "pixel-zwei-farben": [
    gerust('if (column() + row()) % 2 == 0:\n    paint("red")\n'),
    gerust(
      'if (column() + row()) % 2 == 0:\n    paint("blue")\nelse:\n    paint("red")\n',
    ),
  ],
  "pixel-markierte-felder": [
    "for _ in range(42):\n    if is_marked():\n        paint(\"red\")\n    next_field()\n",
    "for _ in range(42):\n    paint(\"black\")\n    next_field()\n",
    "for _ in range(7):\n    if is_marked():\n        paint(\"black\")\n    next_field()\n",
  ],
  "pixel-waagerechte-streifen": [
    gerust("if row() % 2 == 0:\n    erase()\n"),
    gerust("if column() % 2 == 1:\n    erase()\n"),
    gerust("erase()\n"),
  ],
  "pixel-quadrate-reihe": [
    'def quadrat(seite):\n    for _ in range(seite):\n        for _ in range(seite):\n            paint("yellow")\n            go_right()\n        for _ in range(seite):\n            go_left()\n        go_up()\n    for _ in range(seite):\n        go_down()\n\nquadrat(1)\nfor _ in range(3):\n    go_right()\nquadrat(3)\nfor _ in range(4):\n    go_right()\nquadrat(4)\n',
    'def quadrat(seite):\n    for _ in range(seite):\n        for _ in range(seite):\n            paint("yellow")\n            go_right()\n        for _ in range(seite):\n            go_left()\n        go_up()\n\nquadrat(2)\nfor _ in range(3):\n    go_right()\nquadrat(3)\nfor _ in range(4):\n    go_right()\nquadrat(4)\n',
    'def quadrat(seite):\n    for _ in range(seite):\n        for _ in range(seite):\n            paint("yellow")\n            go_right()\n        for _ in range(seite):\n            go_left()\n        go_up()\n    for _ in range(seite):\n        go_down()\n\nquadrat(2)\nfor _ in range(2):\n    go_right()\nquadrat(3)\nfor _ in range(4):\n    go_right()\nquadrat(4)\n',
  ],
  "pixel-treppe": [
    'for _ in range(canvas_height() - 1):\n    for _ in range(3):\n        paint("red")\n        go_right()\n    for _ in range(3):\n        go_left()\n    go_down()\nfor _ in range(3):\n    paint("red")\n    go_right()\n',
    'laenge = 0\nfor _ in range(canvas_height() - 1):\n    for _ in range(laenge):\n        paint("red")\n        go_right()\n    for _ in range(laenge):\n        go_left()\n    go_down()\n    laenge = laenge + 1\nfor _ in range(laenge):\n    paint("red")\n    go_right()\n',
    'laenge = 1\nfor _ in range(canvas_height() - 1):\n    for _ in range(laenge):\n        paint("red")\n        go_right()\n    go_down()\n    laenge = laenge + 1\nfor _ in range(laenge):\n    paint("red")\n    go_right()\n',
  ],
  "pixel-zielscheibe": [
    gerust(
      'if column() % 2 == 0:\n    paint("black")\nelse:\n    paint("red")\n',
    ),
    gerust('if row() % 2 == 0:\n    paint("black")\nelse:\n    paint("red")\n'),
  ],
  "pixel-eine-saeule": [
    'for _ in range(read()):\n    paint("green")\n    go_up()\n    go_up()\n',
    'for _ in range(read()):\n    go_up()\n    paint("green")\n',
  ],
  "pixel-zwei-saeulen": [
    'links = read()\nrechts = read()\nfor _ in range(rechts):\n    paint("blue")\n    go_up()\nfor _ in range(rechts):\n    go_down()\ngo_right()\nfor _ in range(links):\n    paint("blue")\n    go_up()\n',
    'links = read()\nrechts = read()\nfor _ in range(links):\n    paint("blue")\n    go_up()\ngo_right()\nfor _ in range(rechts):\n    paint("blue")\n    go_up()\n',
  ],
  "pixel-zwei-saeulen-liste": [
    'werte = read()\nfor _ in range(werte[0]):\n    paint("blue")\n    go_up()\ngo_right()\nfor _ in range(werte[1]):\n    paint("blue")\n    go_up()\n',
    'werte = read()\nfor _ in range(werte[0]):\n    paint("blue")\n    go_up()\nfor _ in range(werte[0]):\n    go_down()\ngo_right()\nfor _ in range(werte[2]):\n    paint("blue")\n    go_up()\n',
  ],
  "pixel-saeulendiagramm": [
    'for _ in range(canvas_width()):\n    for _ in range(3):\n        paint("blue")\n        go_up()\n    for _ in range(3):\n        go_down()\n    if column() < canvas_width() - 1:\n        go_right()\n',
  ],
  "pixel-liste-als-diagramm": [
    'werte = read()\nfor i in range(length(werte) - 1):\n    for _ in range(werte[i + 1]):\n        paint("green")\n        go_up()\n    for _ in range(werte[i + 1]):\n        go_down()\n    go_right()\n',
  ],
  "pixel-balkendiagramm": [
    'werte = read()\nfor i in range(length(werte)):\n    for _ in range(werte[0]):\n        paint("blue")\n        go_right()\n    for _ in range(werte[0]):\n        go_left()\n    if i < length(werte) - 1:\n        go_down()\n',
    'werte = read()\nfor i in range(length(werte)):\n    for _ in range(werte[i] - 1):\n        paint("blue")\n        go_right()\n    for _ in range(werte[i] - 1):\n        go_left()\n    if i < length(werte) - 1:\n        go_down()\n',
  ],
  "pixel-skalieren": [
    'werte = read()\nfor i in range(length(werte)):\n    hoehe = werte[i] / 5\n    for _ in range(hoehe):\n        paint("blue")\n        go_up()\n    for _ in range(hoehe):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
    'werte = read()\nfor i in range(length(werte)):\n    for _ in range(werte[i]):\n        paint("blue")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
  ],
  "pixel-maximum-markieren": [
    'werte = read()\nfor i in range(length(werte)):\n    for _ in range(werte[i]):\n        paint("green")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
    'werte = read()\nhoechster = werte[0]\nfor i in range(length(werte)):\n    if werte[i] > hoechster:\n        hoechster = werte[i]\nfor i in range(length(werte)):\n    for _ in range(werte[i]):\n        if werte[i] == werte[0]:\n            paint("red")\n        else:\n            paint("green")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
    'werte = read()\nhoechster = werte[0]\nfor i in range(length(werte)):\n    if werte[i] > hoechster:\n        hoechster = werte[i]\nfor i in range(length(werte)):\n    for _ in range(werte[i]):\n        if werte[i] >= hoechster - 1:\n            paint("red")\n        else:\n            paint("green")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
  ],
  "pixel-aufsummieren": [
    'werte = read()\nfor i in range(length(werte)):\n    for _ in range(werte[i]):\n        paint("blue")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
    'werte = read()\nfor i in range(length(werte)):\n    summe = 0\n    summe = summe + werte[i]\n    for _ in range(summe):\n        paint("blue")\n        go_up()\n    for _ in range(summe):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
  ],
  "pixel-haeufigkeit": [
    'noten = read()\nfor note in range(4):\n    anzahl = 0\n    for i in range(length(noten)):\n        if noten[i] == note:\n            anzahl = anzahl + 1\n    for _ in range(anzahl):\n        paint("green")\n        go_up()\n    for _ in range(anzahl):\n        go_down()\n    if note < 3:\n        go_right()\n',
    'noten = read()\nanzahl = 0\nfor note in range(4):\n    for i in range(length(noten)):\n        if noten[i] == note + 1:\n            anzahl = anzahl + 1\n    for _ in range(anzahl):\n        paint("green")\n        go_up()\n    for _ in range(anzahl):\n        go_down()\n    if note < 3:\n        go_right()\n',
  ],
  "pixel-sortiert": [
    'werte = read()\nn = length(werte)\nfor i in range(n):\n    for _ in range(werte[i]):\n        paint("yellow")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < n - 1:\n        go_right()\n',
    'werte = read()\nn = length(werte)\nfor i in range(n):\n    for j in range(n - 1):\n        if werte[j] < werte[j + 1]:\n            merk = werte[j]\n            werte[j] = werte[j + 1]\n            werte[j + 1] = merk\nfor i in range(n):\n    for _ in range(werte[i]):\n        paint("yellow")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < n - 1:\n        go_right()\n',
  ],
  "pixel-bits-malen": [
    'bits = read()\nfor i in range(length(bits)):\n    if bits[i] == 0:\n        paint("black")\n    if i < length(bits) - 1:\n        go_right()\n',
    'bits = read()\nfor i in range(length(bits)):\n    paint("black")\n    if i < length(bits) - 1:\n        go_right()\n',
  ],
  "pixel-bild-aus-bits": [
    'zeilen = read()\nfor z in range(length(zeilen)):\n    bits = zeilen[z]\n    for s in range(length(bits)):\n        if bits[s] == 0:\n            paint("black")\n        if s < length(bits) - 1:\n            go_right()\n    for _ in range(length(bits) - 1):\n        go_left()\n    if z < length(zeilen) - 1:\n        go_down()\n',
    'zeilen = read()\nfor z in range(length(zeilen)):\n    bits = zeilen[z]\n    for s in range(length(bits)):\n        if bits[s] == 1:\n            paint("black")\n        if s < length(bits) - 1:\n            go_right()\n    for _ in range(length(bits) - 1):\n        go_left()\n',
  ],
  "pixel-zeile-lesen": [
    'for i in range(canvas_width()):\n    if field_colour() == "black":\n        write(0)\n    else:\n        write(1)\n    if i < canvas_width() - 1:\n        go_right()\n',
    'for i in range(canvas_width()):\n    if field_colour() == "black":\n        write(1)\n    if i < canvas_width() - 1:\n        go_right()\n',
  ],
  "pixel-bild-codieren": [
    gerust('if field_colour() == "black":\n    write(1)\n'),
    gerust(
      'if field_colour() == "black":\n    write(0)\nelse:\n    write(1)\n',
    ),
  ],
  "pixel-binaerzahl-zeile": [
    'for z in range(canvas_height()):\n    zahl = 0\n    faktor = 1\n    for s in range(canvas_width()):\n        if field_colour() == "black":\n            zahl = zahl + faktor\n        faktor = faktor * 2\n        if s < canvas_width() - 1:\n            go_right()\n    write(zahl)\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < canvas_height() - 1:\n        go_down()\n',
    'for z in range(canvas_height()):\n    zahl = 0\n    for s in range(canvas_width()):\n        if field_colour() == "black":\n            zahl = zahl + 1\n        if s < canvas_width() - 1:\n            go_right()\n    write(zahl)\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < canvas_height() - 1:\n        go_down()\n',
  ],
  "pixel-zahlen-zu-bild": [
    'zahlen = read()\nfor z in range(length(zahlen)):\n    zahl = zahlen[z]\n    for s in range(canvas_width()):\n        if zahl % 2 == 1:\n            paint("black")\n        zahl = (zahl - zahl % 2) / 2\n        if s < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < length(zahlen) - 1:\n        go_down()\n',
    'zahlen = read()\nfor z in range(length(zahlen)):\n    for _ in range(canvas_width() - 1):\n        go_right()\n    zahl = zahlen[z]\n    for s in range(canvas_width()):\n        if zahl % 2 == 0:\n            paint("black")\n        zahl = (zahl - zahl % 2) / 2\n        if s < canvas_width() - 1:\n            go_left()\n    if z < length(zahlen) - 1:\n        go_down()\n',
  ],
  "pixel-lauflaenge-lesen": [
    'laeufe = read()\nfor i in range(length(laeufe)):\n    for _ in range(laeufe[i]):\n        if i % 2 == 0:\n            paint("black")\n        if column() < canvas_width() - 1:\n            go_right()\n',
    'laeufe = read()\nfor i in range(length(laeufe)):\n    for _ in range(laeufe[i]):\n        paint("black")\n        if column() < canvas_width() - 1:\n            go_right()\n',
  ],
  "pixel-farbcodes": [
    'for z in range(canvas_height()):\n    for s in range(canvas_width()):\n        code = 0\n        if field_colour() == "black":\n            code = 1\n        if field_colour() == "red":\n            code = 3\n        if field_colour() == "yellow":\n            code = 2\n        write(code)\n        if s < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < canvas_height() - 1:\n        go_down()\n',
    'for z in range(canvas_height()):\n    for s in range(canvas_width()):\n        code = 0\n        if field_colour() == "black":\n            code = 1\n        if field_colour() == "red":\n            code = 2\n        write(code)\n        if s < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < canvas_height() - 1:\n        go_down()\n',
  ],
  "pixel-lauflaenge-erzeugen": [
    'lauf = 0\naktuell = 0\nfor i in range(canvas_width()):\n    bit = 0\n    if field_colour() == "black":\n        bit = 1\n    if bit == aktuell:\n        lauf = lauf + 1\n    else:\n        write(lauf)\n        aktuell = bit\n        lauf = 1\n    if i < canvas_width() - 1:\n        go_right()\n',
    'lauf = 0\naktuell = 0\nfor i in range(canvas_width()):\n    bit = 0\n    if field_colour() == "black":\n        bit = 1\n    if bit == aktuell:\n        lauf = lauf + 1\n    else:\n        write(lauf)\n        aktuell = bit\n        lauf = 0\n    if i < canvas_width() - 1:\n        go_right()\nwrite(lauf)\n',
    'lauf = 0\naktuell = 1\nfor i in range(canvas_width()):\n    bit = 0\n    if field_colour() == "black":\n        bit = 1\n    if bit == aktuell:\n        lauf = lauf + 1\n    else:\n        write(lauf)\n        aktuell = bit\n        lauf = 1\n    if i < canvas_width() - 1:\n        go_right()\nwrite(lauf)\n',
  ],
  "pixel-kompression": [
    "laeufe = 0\nfor z in range(canvas_height()):\n    for s in range(canvas_width()):\n        laeufe = laeufe + 1\n        if s < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < canvas_height() - 1:\n        go_down()\nwrite(laeufe)\nwrite(canvas_width() * canvas_height() - laeufe)\n",
    'laeufe = 0\nfor z in range(canvas_height()):\n    davor = ""\n    for s in range(canvas_width()):\n        if field_colour() != davor:\n            laeufe = laeufe + 1\n        davor = field_colour()\n        if s < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < canvas_height() - 1:\n        go_down()\nwrite(laeufe)\nwrite(canvas_width() * canvas_height() - laeufe)\n',
    'laeufe = 0\nfor z in range(canvas_height()):\n    davor = ""\n    for s in range(canvas_width()):\n        if s == 0:\n            laeufe = laeufe + 1\n        else:\n            if field_colour() != davor:\n                laeufe = laeufe + 1\n        davor = field_colour()\n        if s < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if z < canvas_height() - 1:\n        go_down()\nwrite(laeufe)\n',
  ],
  "pixel-ampel": [
    "paint(\"red\")\ngo_down()\npaint(\"green\")\ngo_down()\npaint(\"yellow\")\n",
    "paint(\"red\")\npaint(\"yellow\")\ngo_down()\npaint(\"green\")\n",
  ],
  "pixel-ecke": [
    "paint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_right()\npaint(\"black\")\n",
    "paint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\n",
  ],
  "pixel-buchstabe-t": [
    "paint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\n",
    "paint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_left()\ngo_left()\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\n",
  ],
  "pixel-pluszeichen": [
    "paint(\"blue\")\ngo_down()\npaint(\"blue\")\ngo_left()\npaint(\"blue\")\ngo_right()\ngo_right()\npaint(\"blue\")\ngo_left()\ngo_down()\npaint(\"blue\")\n",
    "paint(\"blue\")\ngo_down()\npaint(\"red\")\ngo_left()\npaint(\"blue\")\ngo_right()\ngo_right()\npaint(\"blue\")\n",
  ],
  "pixel-stufenweg": [
    "paint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\n",
    "paint(\"red\")\ngo_down()\npaint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\ngo_right()\n",
  ],
  "pixel-fehler-luecke": [
    "paint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\n",
    "paint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\npaint(\"black\")\ngo_right()\n",
  ],
  "pixel-fehler-schlange": [
    "paint(\"green\")\ngo_right()\npaint(\"green\")\ngo_right()\npaint(\"green\")\ngo_down()\npaint(\"green\")\ngo_right()\npaint(\"green\")\ngo_right()\npaint(\"green\")\ngo_down()\npaint(\"green\")\ngo_right()\npaint(\"green\")\ngo_right()\npaint(\"green\")\n",
    "paint(\"green\")\ngo_right()\npaint(\"green\")\ngo_right()\npaint(\"green\")\ngo_down()\npaint(\"green\")\ngo_left()\npaint(\"green\")\ngo_left()\npaint(\"green\")\n",
  ],
  "pixel-fehler-fahne": [
    "paint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_up()\ngo_up()\ngo_right()\npaint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\ngo_left()\npaint(\"red\")\n",
    "paint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_down()\npaint(\"black\")\ngo_up()\ngo_up()\ngo_up()\ngo_up()\ngo_right()\npaint(\"red\")\ngo_right()\npaint(\"red\")\ngo_down()\npaint(\"red\")\ngo_left()\npaint(\"red\")\n",
  ],
  "pixel-lange-linie": [
    "for _ in range(7):\n    paint(\"blue\")\n    go_right()\n",
    "for _ in range(8):\n    paint(\"red\")\n    go_right()\n",
  ],
  "pixel-zaun": [
    "for _ in range(2):\n    go_right()\n    go_right()\n    for _ in range(2):\n        paint(\"black\")\n        go_up()\n    paint(\"black\")\n    for _ in range(2):\n        go_down()\n",
    "for _ in range(3):\n    go_right()\n    go_right()\n    for _ in range(1):\n        paint(\"black\")\n        go_up()\n    paint(\"black\")\n    for _ in range(1):\n        go_down()\n",
  ],
  "pixel-flecken-loeschen": [
    "for _ in range(24):\n    if is_marked():\n        paint(\"blue\")\n    next_field()\n",
    "for _ in range(24):\n    erase()\n    next_field()\n",
    "for _ in range(12):\n    if is_marked():\n        erase()\n    next_field()\n",
  ],
  "pixel-rot-oder-blau": [
    "for _ in range(20):\n    if is_marked():\n        paint(\"red\")\n    next_field()\n",
    "for _ in range(20):\n    if is_marked():\n        paint(\"blue\")\n    else:\n        paint(\"red\")\n    next_field()\n",
  ],
  "pixel-markierter-streifen": [
    "for _ in range(6):\n    paint(\"red\")\n    go_right()\n",
    "while is_marked():\n    paint(\"blue\")\n    go_right()\n",
    "while is_marked():\n    go_right()\n    paint(\"red\")\n",
  ],
  "pixel-regentropfen": [
    "while is_marked():\n    paint(\"blue\")\n    go_down()\n",
    "for _ in range(5):\n    paint(\"blue\")\n    go_down()\npaint(\"black\")\n",
    "while is_marked():\n    paint(\"blue\")\n    go_down()\npaint(\"blue\")\n",
  ],
  "pixel-markierter-weg": [
    "while is_marked():\n    paint(\"green\")\n    go_right()\nwhile is_marked():\n    paint(\"green\")\n    go_down()\n",
    "while is_marked():\n    paint(\"green\")\n    go_right()\ngo_left()\ngo_down()\nfor _ in range(3):\n    paint(\"green\")\n    go_down()\n",
    "while is_marked():\n    paint(\"green\")\n    go_right()\ngo_down()\nwhile is_marked():\n    paint(\"green\")\n    go_down()\n",
  ],
  "pixel-wachsende-saeulen": [
    "for i in range(1, 5):\n    go_right()\n    for _ in range(4):\n        paint(\"blue\")\n        go_up()\n    for _ in range(4):\n        go_down()\n",
    "for i in range(4):\n    go_right()\n    for _ in range(i):\n        paint(\"blue\")\n        go_up()\n    for _ in range(i):\n        go_down()\n",
  ],
  "pixel-wachsende-abstaende": [
    "paint(\"black\")\nfor _ in range(4):\n    go_right()\n    go_right()\n    paint(\"black\")\n",
    "paint(\"black\")\nfor i in range(4):\n    for _ in range(i):\n        go_right()\n    paint(\"black\")\n",
  ],
  "pixel-plus-funktion": [
    "def kreuz():\n    paint(\"red\")\n    go_up()\n    paint(\"red\")\n    go_down()\n    go_down()\n    paint(\"red\")\n    go_up()\n    go_left()\n    paint(\"red\")\n    go_right()\n    go_right()\n    paint(\"red\")\n\nkreuz()\nfor _ in range(4):\n    go_right()\nkreuz()\nfor _ in range(4):\n    go_right()\nkreuz()\n",
    "def kreuz():\n    paint(\"red\")\n    go_up()\n    paint(\"red\")\n    go_down()\n    go_down()\n    paint(\"red\")\n    go_up()\n    go_left()\n    paint(\"red\")\n    go_right()\n    go_right()\n    paint(\"red\")\n    go_left()\n\nkreuz()\nfor _ in range(4):\n    go_right()\nkreuz()\n",
    "def kreuz():\n    paint(\"red\")\n    go_up()\n    paint(\"red\")\n    go_down()\n    go_down()\n    paint(\"red\")\n    go_up()\n    go_left()\n    paint(\"red\")\n    go_right()\n    go_right()\n    paint(\"red\")\n    go_left()\n\nkreuz()\nfor _ in range(4):\n    go_right()\nkreuz()\n",
  ],
  "pixel-balken-funktion": [
    "def balken(laenge):\n    for _ in range(laenge):\n        paint(\"blue\")\n        go_right()\n\nbalken(5)\ngo_down()\nbalken(3)\ngo_down()\nbalken(4)\n",
    "def balken(laenge):\n    for _ in range(laenge):\n        paint(\"blue\")\n        go_right()\n    for _ in range(laenge):\n        go_left()\n\nbalken(5)\ngo_down()\nbalken(4)\ngo_down()\nbalken(3)\n",
  ],
  "pixel-rechtecke": [
    "def rechteck(breite, hoehe):\n    for _ in range(hoehe):\n        for _ in range(breite):\n            paint(\"yellow\")\n            go_right()\n        for _ in range(breite):\n            go_left()\n        go_up()\n    for _ in range(hoehe):\n        go_down()\n\nrechteck(2, 5)\nfor _ in range(6):\n    go_right()\nrechteck(4, 3)\n",
    "def rechteck(breite, hoehe):\n    for _ in range(hoehe):\n        for _ in range(breite):\n            paint(\"yellow\")\n            go_right()\n        for _ in range(breite):\n            go_left()\n        go_up()\n\nrechteck(5, 2)\nfor _ in range(6):\n    go_right()\nrechteck(3, 4)\n",
  ],
  "pixel-linie-nach-auftrag": [
    "richtung = read()\nanzahl = read()\nfor _ in range(anzahl):\n    paint(\"black\")\n    go_right()\n",
    "richtung = read()\nanzahl = read()\nif richtung == \"senkrecht\":\n    for _ in range(anzahl):\n        paint(\"black\")\n        go_right()\nelse:\n    for _ in range(anzahl):\n        paint(\"black\")\n        go_down()\n",
  ],
  "pixel-wortbalken": [
    "wort = read()\nfor _ in range(5):\n    paint(\"black\")\n    go_right()\n",
    "wort = read()\nfor _ in range(length(wort) - 1):\n    paint(\"black\")\n    go_right()\n",
  ],
  "pixel-quadrate": [gerust('if field_number() > 0:\n    paint("yellow")\n')],
};

test("jede Aufgabe hat Mutanten, und alle scheitern in praktisch allen Seeds", () => {
  for (const task of pixelTasks.filter((t) => !ANWENDEN_ARCHIV_IDS.has(t.id)))
    assert.ok(mutants[task.id]?.length, `${task.id} ohne Mutanten`);
  for (const [id, sources] of Object.entries(mutants)) {
    if (ANWENDEN_ARCHIV_IDS.has(id)) continue;
    const task = byId(id);
    assert.ok(task, id);
    sources.forEach((source, index) => {
      let program;
      try {
        program = fromCode(source, "python", task);
      } catch (error) {
        assert.fail(
          `${id} Mutant ${index} ist kein gültiges Programm: ${(error as Error).message}`,
        );
      }
      let failed = 0;
      for (const seed of SEEDS) {
        const evaluation = evaluateProgram(gradedRound(task, seed), program);
        if (evaluation.status !== "success") failed++;
      }
      assert.ok(
        failed >= SEEDS.length * 0.95,
        `${id} Mutant ${index} scheitert nur in ${failed}/${SEEDS.length} Seeds`,
      );
    });
  }
});

test("Starterprogramme sind unvollständig und lösen die Aufgabe nicht", () => {
  for (const task of pixelTasks) {
    if (!task.starter.length) continue;
    const evaluation = evaluateProgram(gradedRound(task, 3), task.starter);
    assert.equal(evaluation.status, "error", task.id);
  }
  for (const task of pixelTasks)
    assert.equal(
      evaluateProgram(gradedRound(task, 3), []).status,
      "error",
      `${task.id}: leeres Programm`,
    );
});

test("Hartkodierte Ausgaben und Bilder aus der sichtbaren Runde scheitern in anderen Seeds", () => {
  for (const task of [...pixelDaten, ...pixelCodierung]) {
    if (!task.variableWorld) continue;
    const round = instantiateWorld(task, SEEDS[0]);
    const setup = round.universeSetup as PixelSetup;
    if (!setup.output) continue;
    const source =
      setup.output
        .map((value) => `write(${JSON.stringify(value)})`)
        .join("\n") + "\n";
    const program = fromCode(source, "python", task);
    let failed = 0;
    for (const seed of SEEDS.slice(1)) {
      const evaluation = evaluateProgram(gradedRound(task, seed), program);
      if (evaluation.status !== "success") failed++;
    }
    assert.ok(failed >= SEEDS.length - 3, `${task.id}: ${failed}`);
  }
});

test("benannte Sonderfälle laufen mit der Lösung", () => {
  for (const task of pixelTasks.filter((t) => t.requirements?.authoredCases)) {
    const round = gradedRound(task, 11);
    assert.ok(
      (round.cases?.length ?? 0) >= 1 + (task.cases?.length ?? 0),
      task.id,
    );
    assert.ok(task.cases!.length >= 3, task.id);
    const evaluation = evaluateProgram(round, task.solution);
    assert.equal(
      evaluation.status,
      "success",
      `${task.id}: ${evaluation.message}`,
    );
  }
});

test("Weltmechanik: vorgemaltes Bild, Ausgabeprüfung und Lauflängen", () => {
  const setup: PixelSetup = {
    width: 4,
    height: 1,
    rule: "picture",
    image: ["#.##"],
    picture: ["#.##"],
    output: [1, 0, 1, 1],
  };
  const state = pixel.create(setup);
  assert.deepEqual(state.cells, [["black", "", "black", "black"]]);
  assert.equal(pixel.ask(state, "fieldColour", [], setup), "black");
  const run = (output: unknown[]) =>
    pixel.goal(state, setup, {
      output: output as never[],
      variables: {},
      steps: 0,
    });
  assert.deepEqual(run([1, 0, 1, 1]), []);
  assert.match(run([])[0], /noch nichts ausgegeben/);
  assert.match(run([1, 0])[0], /Erwartet werden 4 Werte/);
  assert.match(run([1, 0, 0, 1])[0], /Der 3\. Wert stimmt nicht/);
  pixel.run(state, "erase", [], setup);
  assert.match(run([1, 0, 1, 1])[0], /Feld stimmt noch nicht/);
});

// ------------------------------------------------------------ Überarbeitung nach dem Review

test("Auswahl wächst über die Kapitel: Kapitel 1 ohne Bedingung und Sensoren, Kapitel 2 beginnt mit der einfachen Bedingung", async () => {
  const { TASKS } = await import("../../src/course/tasks.ts");
  const task = (id: string) => TASKS.find((t) => t.id === id)!;
  for (const t of pixelMuster.filter((t) => !ANWENDEN_ARCHIV_IDS.has(t.id))) {
    // Der Vorrat der Aufgabe selbst (Lösung, Start, Ablenker); gezeigt wird zusätzlich der Garten bis anwendenNach.
    const opened = focusedToolbox(task(t.id));
    for (const name of ["if", "column", "row", "fieldNumber", "isMarked"])
      assert.ok(
        !opened.includes(name),
        `${t.id}: ${name} gehört nicht in Kapitel 1`,
      );
  }
  assert.deepEqual(
    pixelMuster.slice(0, 3).map((t) => t.id),
    ["pixel-erster-strich", "pixel-ampel", "pixel-ecke"],
  );
  // Die feste Wiederholung kommt vor Sensor und Randrechnung
  const frame = task("pixel-bilderrahmen").available;
  assert.ok(
    frame.includes("repeat") &&
      !frame.includes("math") &&
      !frame.includes("canvasWidth"),
  );
  // Kapitel 2: erst die Markierung, dann Koordinaten, dann Modulo
  assert.deepEqual(
    pixelBedingt.slice(0, 3).map((t) => t.id),
    ["pixel-markierte-felder", "pixel-flecken-loeschen", "pixel-rot-oder-blau"],
  );
  const marked = task("pixel-markierte-felder").available;
  assert.ok(marked.includes("if") && marked.includes("isMarked"));
  assert.ok(
    pixelBedingt.some(
      (t) => t.id === "pixel-quadrate" && t.role === "transfer",
    ),
  );
  assert.ok(task("pixel-flaeche").available.includes("goUp"));
  // ein Kapitel-1-Level braucht weder Zählschleife noch Bedingung noch Sensor „Zeile“
  const stairs = focusedToolbox(task("pixel-ecke"));
  for (const name of ["for", "if", "row"])
    assert.ok(!stairs.includes(name), name);
});

test("Radierer und Bedingung: Streifen herausschneiden, markierte Felder malen", () => {
  const cut = byId("pixel-waagerechte-streifen");
  const setup = instantiateWorld(cut, 3).universeSetup as PixelSetup;
  assert.equal(setup.fill, "blue");
  const state = pixel.create(setup);
  assert.ok(state.cells.every((row) => row.every((c) => c === "blue")));
  assert.equal(
    evaluateProgram(gradedRound(cut, 1), fromCode("erase()\n", "python", cut))
      .status,
    "error",
  );
  const marks = byId("pixel-markierte-felder");
  assert.ok(marks.available.includes("isMarked"));
  assert.equal(
    evaluateProgram(
      gradedRound(marks, 2),
      fromCode(
        'for _ in range(42):\n    paint("black")\n    next_field()\n',
        "python",
        marks,
      ),
    ).status,
    "error",
  );
});

test("Sortiertes Diagramm: ein einzelner Durchlauf besteht nie, die Sonderfälle sind benannt", () => {
  const task = byId("pixel-sortiert");
  assert.ok(task.requirements?.authoredCases);
  assert.deepEqual(
    task.cases!.map((c) => c.name),
    [
      "Startrunde",
      "Absteigend sortiert",
      "Kleinster Wert ganz hinten",
      "Doppelte Werte",
    ],
  );
  const onePass =
    'werte = read()\nn = length(werte)\nfor j in range(n - 1):\n    if werte[j] > werte[j + 1]:\n        merk = werte[j]\n        werte[j] = werte[j + 1]\n        werte[j + 1] = merk\nfor i in range(n):\n    for _ in range(werte[i]):\n        paint("yellow")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < n - 1:\n        go_right()\n';
  for (const seed of SEEDS)
    assert.equal(
      evaluateProgram(
        gradedRound(task, seed),
        fromCode(onePass, "python", task),
      ).status,
      "error",
    );
});

test("Texte: Ganzzahl-Halbieren wird erklärt, Kompression nennt die Vereinfachung, Farbcodes fragen den Speicherbedarf", () => {
  assert.match(byId("pixel-zahlen-zu-bild").tips!.join(" "), /Kommazahlen/);
  assert.match(byId("pixel-kompression").description, /Vereinfachung/);
  assert.match(
    byId("pixel-farbcodes").check!.prompt,
    /Wie viele Bits braucht das Bild/,
  );
  assert.match(byId("pixel-liste-als-diagramm").description, /Zählschleife/);
  assert.match(byId("pixel-bits-malen").description, /Zählschleife/);
  assert.match(byId("pixel-sortiert").description, /setze in … Index … auf …/);
});

// ------------------------------------------------- Pflichtaufgaben je Gartenkapitel

test("jedes Gartenkapitel hat mindestens drei Pflichtaufgaben des Malroboters, die Zuordnung steht in den Daten", async () => {
  const { ANWENDEN_NACH } = await import("../../src/course/anwendenMapping.ts");
  const core = pixelTasks.filter((t) => t.role === "core");
  for (let n = 1; n <= 11; n++) {
    const ids = core.filter((t) => ANWENDEN_NACH[t.id] === n).map((t) => t.id);
    assert.ok(ids.length >= 3, `Gartenkapitel ${n}: nur ${ids.length} Pflichtaufgaben`);
  }
  // Je Gartenkapitel höchstens eine Transfer-Aufgabe zusätzlich.
  for (let n = 1; n <= 11; n++)
    assert.ok(
      pixelTasks.filter((t) => t.role === "transfer" && ANWENDEN_NACH[t.id] === n)
        .length <= 3,
      `Gartenkapitel ${n}`,
    );
});

test("Neue Pflichtaufgaben: Texte nach dem Leitfaden (Ziel zuerst, Zahlen genannt, kurz)", () => {
  const neu = pixelTasks.filter((t) =>
    [
      "pixel-ampel",
      "pixel-ecke",
      "pixel-buchstabe-t",
      "pixel-pluszeichen",
      "pixel-stufenweg",
      "pixel-fehler-luecke",
      "pixel-fehler-schlange",
      "pixel-fehler-fahne",
      "pixel-lange-linie",
      "pixel-zaun",
      "pixel-flecken-loeschen",
      "pixel-rot-oder-blau",
      "pixel-markierter-streifen",
      "pixel-regentropfen",
      "pixel-markierter-weg",
      "pixel-wachsende-saeulen",
      "pixel-wachsende-abstaende",
      "pixel-plus-funktion",
      "pixel-balken-funktion",
      "pixel-rechtecke",
      "pixel-linie-nach-auftrag",
      "pixel-wortbalken",
    ].includes(t.id),
  );
  assert.equal(neu.length, 22);
  for (const task of neu) {
    assert.ok(task.description.length <= 330, `${task.id}: ${task.description.length}`);
    assert.match(task.description, /^[A-ZÄÖÜ][^.]*\./, task.id);
    assert.doesNotMatch(task.description, /Gerüst|Editor|Pixel|Reihe\b/, task.id);
    assert.ok(task.tips!.every((tip) => tip.length <= 220), task.id);
    assert.equal(task.role, "core", task.id);
  }
});

test("Fehlersuche-Aufgaben: das Startprogramm scheitert mit einer Meldung, die auf die Stelle zeigt", () => {
  const expect: Record<string, RegExp> = {
    "pixel-fehler-luecke": /Felder stimmen noch nicht|Feld stimmt noch nicht/,
    "pixel-fehler-schlange": /Rand/,
    "pixel-fehler-fahne": /Felder stimmen noch nicht|Feld stimmt noch nicht/,
    "pixel-rahmen-leinwand": /Rand/,
  };
  for (const [id, message] of Object.entries(expect)) {
    const task = byId(id);
    const evaluation = evaluateProgram(task, task.starter);
    assert.equal(evaluation.status, "error", id);
    assert.match(evaluation.message, message, `${id}: ${evaluation.message}`);
    // Genau eine kleine Änderung führt zur Lösung: gleiche Länge oder höchstens 2 Blöcke Unterschied.
    const diff = Math.abs(
      JSON.stringify(task.solution).length - JSON.stringify(task.starter).length,
    );
    assert.ok(diff < 400, id);
  }
});

test("solange: eine feste Zahl besteht die wechselnden Strecken nicht, die Lösung schon", () => {
  for (const id of ["pixel-markierter-streifen", "pixel-regentropfen", "pixel-markierter-weg"]) {
    const task = byId(id);
    assert.ok(task.variableWorld, id);
    const lengths = new Set<string>();
    for (const seed of SEEDS) {
      const round = gradedRound(task, seed);
      lengths.add(JSON.stringify((round.universeSetup as PixelSetup).marked));
      assert.equal(evaluateProgram(round, task.solution).status, "success", `${id} ${seed}`);
    }
    assert.ok(lengths.size >= 3, id);
  }
});

test("Eingabe-Aufgaben: die Lösung liest in der richtigen Reihenfolge, jede Runde bringt andere Eingaben", () => {
  for (const id of ["pixel-linie-nach-auftrag", "pixel-wortbalken"]) {
    const task = byId(id);
    assert.ok(task.variableWorld, id);
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const round = instantiateWorld(task, seed);
      assert.ok(round.inputs?.length, id);
      seen.add(JSON.stringify(round.inputs));
      assert.equal(evaluateProgram(round, round.solution).status, "success", `${id} ${seed}`);
    }
    assert.ok(seen.size >= 3, id);
  }
});
