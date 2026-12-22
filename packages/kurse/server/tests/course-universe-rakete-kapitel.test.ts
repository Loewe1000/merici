import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Prüfung ändert Programmtext mit Mustern; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { chapters } from "../../src/course/course.ts";
import {
  evaluateProgram,
  runProgram,
  stepLimitOf,
  type Task,
} from "../../src/course/engine.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import {
  rakete,
  scatterWorks,
  type RaketeSetup,
} from "../../src/course/universes/rakete.ts";
import {
  raketeAusweichenTasks,
  raketeFlugTasks,
  raketeFunkTasks,
  raketeKryptoTasks,
  raketeTasks,
} from "../../src/course/universes/raketeTasks.ts";
import { stelleOperation } from "../../src/course/universes/raketeTasksGemeinsam.ts";
import { raketeSicherTasks } from "../../src/course/universes/raketeTasksSicher.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

/** Kapitelumbau der Rakete: je Kapitel 10 Aufgaben (7 Pflicht, 2 Übertragung, 1 Herausforderung). */

const CHAPTERS: [string, Task[]][] = [
  ["welt-rakete", raketeFlugTasks],
  ["welt-rakete-ausweichen", raketeAusweichenTasks],
  ["welt-rakete-funk", raketeFunkTasks],
  ["welt-rakete-krypto", raketeKryptoTasks],
  ["welt-rakete-sicher", raketeSicherTasks],
];
const byId = (id: string): Task => raketeTasks.find((task) => task.id === id)!;
const seedOf = (i: number) => i * 7919 + 13;

/** Alle Bausteine, die `available` nennen darf: Weltbefehle, Weltsensoren und Sprachbausteine. */
const LANGUAGE = [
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

/** Erster Seed (von `seeds`), in dem das Programm besteht, oder -1. Ohne Pflichtbausteine, nur nach Ergebnis. */
function firstPass(task: Task, source: string, seeds = 20): number {
  // Mutanten dürfen jeden Sprachbaustein nutzen, auch einen, den die Aufgabe nicht anbietet.
  const open = {
    ...task,
    available: [
      ...new Set([
        ...task.available,
        ...LANGUAGE,
        ...rakete.commands.map((c) => c.name),
        ...rakete.queries.map((q) => q.name),
      ]),
    ],
  };
  const program = fromCode(source, "python", open);
  for (let i = 0; i < seeds; i++) {
    const round = {
      ...gradedRound(task, seedOf(i)),
      available: open.available,
      requirements: undefined,
    };
    if (evaluateProgram(round, program).status === "success") return i;
  }
  return -1;
}

// Pflichtaufgaben je Kapitel: Das Ausweichen hat acht (die Variable zum Merken der Spur ist Pflicht
// und steht vor dem Zähler), der Funkraum zehn (drei Zwischenschritte für Teilstring, Operation und Parameter).
const CORE_COUNT: Record<string, number> = {
  "welt-rakete": 7,
  "welt-rakete-ausweichen": 8,
  "welt-rakete-funk": 10,
  "welt-rakete-krypto": 7,
  "welt-rakete-sicher": 12,
};
test("jedes Kapitel der Rakete: Pflicht, dann Kür (Übertragung, Herausforderung); Flug, Ausweichen und Krypto haben zehn Aufgaben", () => {
  for (const [id, group] of CHAPTERS) {
    const chapter = chapters.find((item) => item.id === id)!;
    assert.equal(chapter.universe, "rakete", id);
    assert.equal(
      group.length,
      id === "welt-rakete-funk" ? 13 : id === "welt-rakete-sicher" ? 14 : 10,
      id,
    );
    assert.equal(
      group.filter((t) => t.role === "core").length,
      CORE_COUNT[id],
      id,
    );
    const kuer = group.filter((t) => t.role !== "core");
    assert.deepEqual(
      kuer.map((t) => t.role),
      id === "welt-rakete-ausweichen" || id === "welt-rakete-sicher"
        ? ["transfer", "challenge"]
        : ["transfer", "transfer", "challenge"],
      `${id}: Kür am Ende, Übertragungen vor der Herausforderung`,
    );
    for (const task of group) {
      assert.equal(task.chapterId, id, task.id);
      assert.equal(task.universe, "rakete", task.id);
      assert.ok(getTask(task.id), `${task.id} ist im Katalog`);
    }
  }
  assert.equal(raketeTasks.length, 57); // 43 + 14 aus „Sparsam und sicher funken“
  assert.deepEqual(
    raketeTasks.map((t) => t.id),
    CHAPTERS.flatMap(([, group]) => group.map((t) => t.id)),
    "raketeTasks ist die Verkettung der Kapitel in Reihenfolge",
  );
  const ids = tasks.map((task) => task.id);
  assert.equal(new Set(ids).size, ids.length, "eindeutige IDs im Katalog");
});

test("die zwölf bisherigen Aufgaben behalten ihre IDs", () => {
  for (const id of [
    "rakete-kurs-planen",
    "rakete-sternenzickzack",
    "rakete-ausweichen",
    "rakete-zurueck-zur-station",
    "rakete-spur-merken",
    "rakete-funkpeilung",
    "funk-buchstaben-zaehlen",
    "funk-umkehren",
    "funk-position-im-alphabet",
    "funk-caesar-entschluesseln",
    "funk-caesar-knacken",
    "funk-gartenzaun",
  ])
    assert.ok(byId(id), id);
});

test("jeder Baustein in available existiert", () => {
  const world = new Set([
    ...rakete.commands.map((c) => c.name),
    ...rakete.queries.map((q) => q.name),
  ]);
  for (const task of raketeTasks) {
    assert.ok(task.available.length > 0, task.id);
    assert.equal(new Set(task.available).size, task.available.length, task.id);
    for (const name of task.available)
      assert.ok(
        world.has(name) || LANGUAGE.includes(name),
        `${task.id}: ${name}`,
      );
    // Funkraum und Flug trennen sich in den Bausteinen.
    const funk = !!(task.universeSetup as RaketeSetup).funk;
    for (const name of [
      "fly",
      "steerLeft",
      "steerRight",
      "asteroidAhead",
      "docked",
    ])
      if (funk)
        assert.ok(!task.available.includes(name), `${task.id}: ${name}`);
    if (!funk) assert.ok(!task.available.includes("alphabet"), task.id);
  }
});

test("Kapitel 1 und 2 führen Bausteine nacheinander ein", () => {
  const first = (group: Task[], name: string) =>
    group.findIndex((task) => task.available.includes(name));
  assert.ok(
    first(raketeFlugTasks, "repeat") > 1,
    "Wiederholung nicht in den ersten Aufgaben",
  );
  assert.equal(first(raketeAusweichenTasks, "if"), 0);
  assert.ok(
    first(raketeAusweichenTasks, "while") > first(raketeAusweichenTasks, "if"),
  );
  assert.ok(
    first(raketeAusweichenTasks, "set") > first(raketeAusweichenTasks, "while"),
  );
  assert.equal(first(raketeAusweichenTasks, "logic") >= 0, true);
  assert.ok(
    first(raketeFunkTasks, "for") > 0,
    "erste Funkaufgabe ohne Schleife",
  );
  assert.equal(
    first(raketeKryptoTasks, "lists") >= 4,
    true,
    "Listen erst bei der Häufigkeitstabelle",
  );
  assert.ok(!raketeFunkTasks.some((t) => t.available.includes("lists")));
});

test("Referenzlösungen bestehen über 40 Seeds als Blöcke, über 6 Seeds auch als Python, JavaScript und Blockly", () => {
  // Manche Welten bringen ihre eigene Musterlösung mit (`round.solution`); sonst gilt die der Aufgabe.
  const viaBlockly = (solution: Task["solution"]) => {
    const workspace = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(
        workspaceForProgram(solution),
        workspace,
      );
      return programFromWorkspace(
        JSON.parse(
          JSON.stringify(Blockly.serialization.workspaces.save(workspace)),
        ),
      );
    } finally {
      workspace.dispose();
    }
  };
  for (const task of raketeTasks) {
    for (let i = 0; i < 40; i++) {
      const round = gradedRound(task, seedOf(i));
      const evaluation = evaluateProgram(round, round.solution);
      assert.equal(
        evaluation.status,
        "success",
        `${task.id} Seed ${i}: ${evaluation.message}`,
      );
      assert.ok(
        runProgram(round, round.solution).ticks < stepLimitOf(task) * 0.75,
        `${task.id} Seed ${i}`,
      );
    }
    for (let i = 0; i < 6; i++) {
      const round = gradedRound(task, seedOf(i));
      const programs: [string, Task["solution"]][] = (
        ["python", "javascript"] as const
      ).map((language) => [
        language,
        fromCode(toCode(round.solution, language), language, task),
      ]);
      programs.push(["Blockly", viaBlockly(round.solution)]);
      for (const [how, program] of programs) {
        const evaluation = evaluateProgram(round, program);
        assert.equal(
          evaluation.status,
          "success",
          `${task.id} ${how} Seed ${i}: ${evaluation.message}`,
        );
      }
    }
  }
});

test("Starter sind gültige Programme, lösen die Aufgabe aber nicht", () => {
  for (const task of raketeTasks) {
    assert.doesNotThrow(() => runProgram(task, task.starter), task.id);
    const evaluation = evaluateProgram(task, task.starter);
    assert.notEqual(
      evaluation.status,
      "success",
      `${task.id}: der Starter löst schon alles`,
    );
  }
});

// ---------------------------------------------------------------------------
// Mutanten und Konstanten
// ---------------------------------------------------------------------------

const loop = (count: number, body: string) =>
  `for _ in range(${count}):\n${body
    .trim()
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n")}\n`;
const seek = (...lines: string[]) => lines.join("\n") + "\n";
const MOVE_AHEAD = "while not docked():\n    if asteroid_ahead():\n";
const funkDecrypt = (rechnung: string) =>
  `${stelleOperation}schluessel = read()\ngeheim = read()\nklar = ""\nfor i in range(length(geheim)):\n    zeichen = text_part(geheim, i, i + 1)\n    if zeichen == " ":\n        klar = klar + " "\n    else:\n        neu = ${rechnung}\n        klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n`;

const MUTANTS: Record<string, string[]> = {
  // Kapitel 1: Kurs durchs Asteroidenfeld
  "rakete-erster-flug": [
    loop(5, "fly()"),
    loop(7, "fly()"),
    "steer_right()\n" + loop(5, "fly()"),
  ],
  "rakete-lenken": [
    loop(6, "fly()"),
    "fly()\nsteer_left()\nfly()\nsteer_right()\nfly()\nfly()\n",
    "fly()\nsteer_right()\nfly()\nfly()\nfly()\nfly()\n",
  ],
  "rakete-kurs-planen": [
    loop(8, "fly()"),
    "fly()\nsteer_right()\nfly()\nsteer_left()\n",
  ],
  "rakete-fehler-im-kurs": [
    "fly()\nsteer_right()\nfly()\nfly()\nsteer_left()\nsteer_left()\nfly()\nsteer_right()\n",
    "fly()\nsteer_right()\nsteer_right()\nsteer_right()\nsteer_left()\nsteer_left()\nfly()\nsteer_right()\n",
    loop(8, "fly()"),
  ],
  "rakete-lange-gerade": [
    loop(9, "fly()") + "steer_right()\n",
    loop(10, "fly()"),
    loop(11, "fly()") + "steer_right()\n",
  ],
  "rakete-sternenzickzack": [
    loop(10, "fly()"),
    loop(5, "steer_left()\nsteer_right()"),
  ],
  "rakete-treppe": [
    loop(3, "steer_right()\nfly()\nsteer_right()"),
    loop(4, "steer_right()\nsteer_right()\nfly()"),
    loop(3, "steer_right()\nsteer_right()"),
    loop(3, "steer_right()\nfly()\nfly()"),
  ],
  "rakete-doppelmuster": [
    loop(4, "steer_left()\nfly()") + loop(4, "steer_left()\nfly()"),
    loop(8, "steer_left()\nfly()"),
    loop(4, "steer_right()\nfly()") + loop(4, "steer_left()\nfly()"),
    loop(4, "steer_left()\nfly()") + loop(3, "steer_right()\nfly()"),
  ],
  "rakete-schleifenfehler": [
    "for _ in range(4):\n    fly()\n    steer_right()\n",
    loop(4, "fly()\nsteer_right()\nfly()"),
    loop(4, "steer_right()\nfly()\nfly()"),
    loop(3, "fly()\nfly()\nsteer_right()"),
  ],
  "rakete-sternenwelle": [
    loop(2, loop(3, "steer_right()") + loop(3, "steer_right()")),
    loop(2, loop(3, "steer_left()") + loop(3, "steer_right()")),
    loop(6, "steer_right()"),
    loop(2, loop(3, "steer_right()") + loop(2, "steer_left()")),
  ],
  // Kapitel 2: Sensoren und Ausweichmanöver
  "rakete-sensor-voraus": [
    "fly()\nfly()\n",
    "steer_right()\nfly()\n",
    "if asteroid_ahead():\n    fly()\nelse:\n    steer_right()\nfly()\n",
  ],
  "rakete-ausweichen": [
    loop(14, "fly()"),
    loop(14, "if asteroid_ahead():\n    fly()\nelse:\n    steer_right()"),
    loop(14, "steer_right()"),
  ],
  "rakete-solange-fliegen": [
    loop(12, "if asteroid_ahead():\n    steer_right()\nelse:\n    fly()"),
    "while rows_left() > 1:\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
    "while rows_left() > 0:\n    fly()\n",
  ],
  "rakete-links-oder-rechts": [
    MOVE_AHEAD + "        steer_right()\n    else:\n        fly()\n",
    MOVE_AHEAD + "        steer_left()\n    else:\n        fly()\n",
    MOVE_AHEAD +
      "        if asteroid_right():\n            steer_right()\n        else:\n            steer_left()\n    else:\n        fly()\n",
    "while not docked():\n    fly()\n",
  ],
  "rakete-enge-schlucht": [
    "while not docked():\n    if asteroid_ahead() and asteroid_right():\n        steer_right()\n    else:\n        if asteroid_ahead() and not asteroid_right():\n            steer_left()\n        else:\n            fly()\n",
    "while not docked():\n    if asteroid_ahead() or not asteroid_right():\n        steer_right()\n    else:\n        if asteroid_ahead() and asteroid_right():\n            steer_left()\n        else:\n            fly()\n",
    MOVE_AHEAD + "        steer_right()\n    else:\n        fly()\n",
  ],
  "rakete-zurueck-zur-station": [
    "while not docked():\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
  ],
  "rakete-lenkungen-zaehlen": [
    MOVE_AHEAD +
      "        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n    else:\n        fly()\nwrite(0)\n",
    "n = 0\nwhile not docked():\n    n = n + 1\n    if asteroid_ahead():\n        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n    else:\n        fly()\nwrite(n)\n",
    "n = 0\nwhile not docked():\n    if asteroid_ahead():\n        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n        n = n + 1\n    else:\n        fly()\n",
    "n = 1\nwhile not docked():\n    if asteroid_ahead():\n        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n        n = n + 1\n    else:\n        fly()\nwrite(n)\n",
    MOVE_AHEAD +
      "        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n    else:\n        fly()\nwrite(lane())\n",
  ],
  "rakete-spur-merken": ["while not docked():\n    fly()\n"],
  "rakete-ausweichen-fehlersuche": [
    "for _ in range(14):\n    if asteroid_ahead():\n        steer_right()\n    fly()\n",
    loop(14, "if asteroid_ahead():\n    steer_left()\nelse:\n    fly()"),
    loop(14, "fly()"),
  ],
  "rakete-funkpeilung": [
    "while not docked():\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
  ],
  // Kapitel 3: Der Funkraum
  "funk-erstes-zeichen": [
    seek("spruch = read()", "write(text_part(spruch, 1, 2))"),
    seek("spruch = read()", "write(spruch)"),
    seek("spruch = read()", "write(text_part(spruch, 0, 2))"),
  ],
  "funk-funkspruch-bestaetigen": [
    seek("spruch = read()", "write(spruch)"),
    seek(
      "spruch = read()",
      "def senden():",
      "    write(spruch)",
      "    write(spruch)",
      "senden()",
      "senden()",
    ),
    seek("spruch = read()", "write(spruch)", "write(length(spruch))"),
  ],
  "funk-zeichen-an-stelle": [
    seek(
      "spruch = read()",
      "def zeichen(quelle, position):",
      "    write(text_part(quelle, position, position + 1))",
      "zeichen(spruch, 0)",
      "zeichen(spruch, 1)",
    ),
    seek(
      "spruch = read()",
      "def zeichen(quelle, position):",
      "    write(text_part(quelle, position, position + 1))",
      "zeichen(spruch, 0)",
      "zeichen(spruch, length(spruch))",
    ),
    seek("spruch = read()", "write(text_part(spruch, 0, 1))"),
  ],
  "funk-erstes-letztes": [
    seek(
      "spruch = read()",
      "write(text_part(spruch, 0, 1))",
      "write(text_part(spruch, 0, 1))",
    ),
    seek(
      "spruch = read()",
      "write(text_part(spruch, length(spruch) - 1, length(spruch)))",
      "write(text_part(spruch, 0, 1))",
    ),
    seek(
      "spruch = read()",
      "write(text_part(spruch, 0, 1))",
      "write(text_part(spruch, length(spruch) - 2, length(spruch) - 1))",
    ),
    seek("spruch = read()", "write(spruch)"),
  ],
  "funk-buchstaben-zaehlen": [
    "spruch = read()\nwrite(length(spruch))\n",
    'spruch = read()\nanzahl = 0\nfor i in range(length(spruch) - 1):\n    if text_part(spruch, i, i + 1) != " ":\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
  ],
  "funk-vokale": [
    'spruch = read()\nanzahl = 0\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) != " ":\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
    'spruch = read()\nanzahl = 0\nfor i in range(length(spruch)):\n    zeichen = text_part(spruch, i, i + 1)\n    if zeichen == "A" or zeichen == "E":\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
    'spruch = read()\nanzahl = 0\nfor i in range(length(spruch)):\n    zeichen = text_part(spruch, i, i + 1)\n    if zeichen == "A" and zeichen == "E" and zeichen == "I" and zeichen == "O" and zeichen == "U":\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
  ],
  "funk-jedes-zweite": [
    'spruch = read()\nauszug = ""\nfor i in range(length(spruch)):\n    if i % 2 == 1:\n        auszug = auszug + text_part(spruch, i, i + 1)\nwrite(auszug)\n',
    'spruch = read()\nauszug = ""\nfor i in range(length(spruch)):\n    auszug = auszug + text_part(spruch, i, i + 1)\nwrite(auszug)\n',
    'spruch = read()\nauszug = ""\nfor i in range(length(spruch) - 1):\n    if i % 2 == 0:\n        auszug = auszug + text_part(spruch, i, i + 1)\nwrite(auszug)\n',
  ],
  "funk-umkehren": [
    "spruch = read()\nwrite(spruch)\n",
    'spruch = read()\nklar = ""\nfor i in range(length(spruch)):\n    klar = klar + text_part(spruch, i, i + 1)\nwrite(klar)\n',
  ],
  "funk-buchstabe-suchen": [
    "buchstabe = read()\nspruch = read()\nstelle = -1\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) == buchstabe:\n        stelle = i\nwrite(stelle)\n",
    "buchstabe = read()\nspruch = read()\nstelle = -1\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) == buchstabe and stelle == -1:\n        stelle = i + 1\nwrite(stelle)\n",
    "buchstabe = read()\nspruch = read()\nstelle = 0\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) == buchstabe and stelle == 0:\n        stelle = i\nwrite(stelle)\n",
  ],
  "funk-position-im-alphabet": [
    "def stelle(buchstabe):\n    for i in range(26):\n        if text_part(alphabet(), i, i + 1) == buchstabe:\n            return i + 1\nrufzeichen = read()\nfor k in range(length(rufzeichen)):\n    write(stelle(text_part(rufzeichen, k, k + 1)))\n",
  ],
  "funk-erstes-wort": [
    "spruch = read()\nwrite(spruch)\n",
    'spruch = read()\nende = length(spruch)\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) == " " and ende == length(spruch):\n        ende = i\nwrite(text_part(spruch, 0, ende + 1))\n',
    'spruch = read()\nende = length(spruch)\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) == " ":\n        ende = i\nwrite(text_part(spruch, 0, ende))\n',
  ],
  "funk-palindrom": [
    'spruch = read()\nif text_part(spruch, 0, 1) == text_part(spruch, length(spruch) - 1, length(spruch)):\n    write("JA")\nelse:\n    write("NEIN")\n',
    'write("JA")\n',
    'spruch = read()\num = ""\nfor i in range(length(spruch)):\n    um = um + text_part(spruch, i, i + 1)\nif um == spruch:\n    write("JA")\nelse:\n    write("NEIN")\n',
  ],
  "funk-gartenzaun": ["geheim = read()\nwrite(geheim)\n"],
  // Kapitel 4: Geheime Funksprüche
  "krypto-buchstabe-verschieben": [
    `${stelleOperation}schluessel = read()\nbuchstabe = read()\nneu = stelle(buchstabe) + schluessel\nwrite(text_part(alphabet(), neu, neu + 1))\n`,
    `${stelleOperation}schluessel = read()\nbuchstabe = read()\nneu = (stelle(buchstabe) - schluessel) % 26\nwrite(text_part(alphabet(), neu, neu + 1))\n`,
    `${stelleOperation}schluessel = read()\nbuchstabe = read()\nneu = (stelle(buchstabe) + schluessel) % 25\nwrite(text_part(alphabet(), neu, neu + 1))\n`,
  ],
  "krypto-caesar-verschluesseln": [
    funkDecrypt("(stelle(zeichen) + schluessel) % 26")
      .replace("klar", "geheim")
      .replace("geheim = read()", "klar = read()"),
  ],
  "funk-caesar-entschluesseln": [
    funkDecrypt("(stelle(zeichen) + schluessel) % 26"),
    funkDecrypt("stelle(zeichen) - schluessel"),
    funkDecrypt("(stelle(zeichen) - schluessel) % 25"),
  ],
  "krypto-brute-force": [
    `${stelleOperation}geheim = read()\nfor schluessel in range(1, 25):\n    klar = ""\n    for i in range(length(geheim)):\n        neu = (stelle(text_part(geheim, i, i + 1)) - schluessel) % 26\n        klar = klar + text_part(alphabet(), neu, neu + 1)\n    write(klar)\n`,
    `${stelleOperation}geheim = read()\nfor schluessel in range(0, 25):\n    klar = ""\n    for i in range(length(geheim)):\n        neu = (stelle(text_part(geheim, i, i + 1)) - schluessel) % 26\n        klar = klar + text_part(alphabet(), neu, neu + 1)\n    write(klar)\n`,
    `${stelleOperation}geheim = read()\nfor schluessel in range(1, 26):\n    klar = ""\n    for i in range(length(geheim)):\n        neu = (stelle(text_part(geheim, i, i + 1)) + schluessel) % 26\n        klar = klar + text_part(alphabet(), neu, neu + 1)\n    write(klar)\n`,
  ],
  "krypto-schluesselraum": [
    "schluesselwort = read()\nwrite(26 * length(schluesselwort))\n",
    "schluesselwort = read()\nmoeglich = 1\nfor i in range(length(schluesselwort)):\n    moeglich = moeglich * 25\nwrite(moeglich)\n",
    "schluesselwort = read()\nmoeglich = 1\nfor i in range(length(schluesselwort) + 1):\n    moeglich = moeglich * 26\nwrite(moeglich)\n",
  ],
  "funk-caesar-knacken": [
    `${stelleOperation}geheim = read()\nwrite((stelle(text_part(geheim, 0, 1)) - stelle("E")) % 26)\n`,
  ],
  "krypto-vigenere-verschluesseln": [
    `${stelleOperation}schluesselwort = read()\nklar = read()\ngeheim = ""\nfor i in range(length(klar)):\n    verschiebung = stelle(text_part(schluesselwort, 0, 1))\n    neu = (stelle(text_part(klar, i, i + 1)) + verschiebung) % 26\n    geheim = geheim + text_part(alphabet(), neu, neu + 1)\nwrite(geheim)\n`,
    `${stelleOperation}schluesselwort = read()\nklar = read()\ngeheim = ""\nfor i in range(length(klar)):\n    verschiebung = stelle(text_part(schluesselwort, i, i + 1))\n    neu = (stelle(text_part(klar, i, i + 1)) + verschiebung) % 26\n    geheim = geheim + text_part(alphabet(), neu, neu + 1)\nwrite(geheim)\n`,
    `${stelleOperation}schluesselwort = read()\nklar = read()\ngeheim = ""\nfor i in range(length(klar)):\n    k = i % length(schluesselwort)\n    verschiebung = stelle(text_part(schluesselwort, k, k + 1))\n    neu = (stelle(text_part(klar, i, i + 1)) - verschiebung) % 26\n    geheim = geheim + text_part(alphabet(), neu, neu + 1)\nwrite(geheim)\n`,
  ],
  "krypto-vigenere-entschluesseln": [
    `${stelleOperation}schluesselwort = read()\ngeheim = read()\nklar = ""\nfor i in range(length(geheim)):\n    k = i % length(schluesselwort)\n    verschiebung = stelle(text_part(schluesselwort, k, k + 1))\n    neu = (stelle(text_part(geheim, i, i + 1)) + verschiebung) % 26\n    klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n`,
    `${stelleOperation}schluesselwort = read()\ngeheim = read()\nklar = ""\nfor i in range(length(geheim)):\n    verschiebung = stelle(text_part(schluesselwort, 0, 1))\n    neu = (stelle(text_part(geheim, i, i + 1)) - verschiebung) % 26\n    klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n`,
  ],
  "krypto-bekannter-klartext": [
    `${stelleOperation}klar = read()\ngeheim = read()\nwrite(stelle(text_part(geheim, 0, 1)) - stelle(text_part(klar, 0, 1)))\n`,
    `${stelleOperation}klar = read()\ngeheim = read()\nwrite((stelle(text_part(klar, 0, 1)) - stelle(text_part(geheim, 0, 1))) % 26)\n`,
    `${stelleOperation}klar = read()\ngeheim = read()\nwrite(3)\n`,
  ],
  "krypto-vollstaendiger-angriff": [
    `${stelleOperation}geheim = read()\nschluessel = (stelle(text_part(geheim, 0, 1)) - stelle("E")) % 26\nklar = ""\nfor i in range(length(geheim)):\n    neu = (stelle(text_part(geheim, i, i + 1)) - schluessel) % 26\n    klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n`,
    "geheim = read()\nwrite(geheim)\n",
  ],
};

test("jede Aufgabe hat Mutanten, und sie scheitern in allen Seeds", () => {
  // Die Level aus „Sparsam und sicher funken“ haben ihre Mutanten in course-universe-rakete-sicher.test.ts.
  for (const task of raketeTasks.filter((t) => t.chapterId !== "welt-rakete-sicher")) {
    const programs = MUTANTS[task.id];
    assert.ok(programs?.length, `${task.id}: keine Mutanten`);
    for (const source of programs) {
      const seed = firstPass(task, source);
      assert.equal(seed, -1, `${task.id}: besteht in Seed ${seed}\n${source}`);
    }
  }
});

test("Funkaufgaben: Konstanten scheitern in allen Seeds", () => {
  for (const task of [...raketeFunkTasks, ...raketeKryptoTasks]) {
    for (const source of [
      "write(0)\n",
      "write(5)\n",
      'write("MOND")\n',
      'write("JA")\n',
      "write(-1)\n",
    ]) {
      const seed = firstPass(task, source, 12);
      assert.equal(
        seed,
        -1,
        `${task.id}: ${source.trim()} besteht in Seed ${seed}`,
      );
    }
  }
});

test("der Starter von Fehlersuche-Aufgaben hat genau einen Fehler: eine Änderung genügt", () => {
  const solution = (id: string) =>
    toCode(byId(id).solution, "python").split("\n");
  const starter = (id: string) =>
    toCode(byId(id).starter, "python").split("\n");
  // Kursprogramm: ein einziger Befehl weicht ab.
  const a = solution("rakete-fehler-im-kurs");
  const b = starter("rakete-fehler-im-kurs");
  assert.equal(a.length, b.length);
  assert.equal(a.filter((line, i) => line !== b[i]).length, 1);
  // Bedingung: Es fehlt nur der Sonst-Zweig.
  assert.match(
    toCode(byId("rakete-ausweichen-fehlersuche").starter, "python"),
    /fly\(\)\s*$/,
  );
  assert.doesNotMatch(
    toCode(byId("rakete-ausweichen-fehlersuche").starter, "python"),
    /else/,
  );
  // Schleife: Das Muster ist um einen Befehl zu kurz.
  assert.equal(
    toCode(byId("rakete-schleifenfehler").solution, "python").split("\n")
      .length -
      toCode(byId("rakete-schleifenfehler").starter, "python").split("\n")
        .length,
    1,
  );
});

test("Fehlersuche: Die Meldungen der Starter helfen bei der Suche", () => {
  const message = (id: string) =>
    evaluateProgram(byId(id), byId(id).starter).message;
  assert.match(message("rakete-fehler-im-kurs"), /Zusammenstoß.*Reihe 3/);
  assert.match(message("rakete-ausweichen-fehlersuche"), /angedockt/);
  assert.match(
    message("rakete-schleifenfehler"),
    /Station noch nicht erreicht|Zusammenstoß/,
  );
});

// ---------------------------------------------------------------------------
// Texte
// ---------------------------------------------------------------------------

test("Verständnisfragen: eindeutig, plausibel und die richtige Antwort ist nicht auffällig länger", () => {
  for (const task of raketeTasks) {
    const check = task.check!;
    assert.equal(check.options.length, 3, task.id);
    assert.equal(new Set(check.options.map((o) => o.label)).size, 3, task.id);
    const correct = check.options.find((o) => o.id === check.correct)!;
    const others = check.options.filter((o) => o !== correct);
    const longest = Math.max(...others.map((o) => o.label.length));
    assert.ok(
      correct.label.length <= longest + 10 ||
        correct.label.length <= longest * 1.15,
      `${task.id}: richtige Antwort zu lang (${correct.label.length} gegen ${longest})`,
    );
    const lengths = check.options.map((o) => o.label.length);
    const mean = lengths.reduce((a, b) => a + b, 0) / 3;
    for (const length of lengths)
      assert.ok(
        length >= mean * 0.75 && length <= mean * 1.25,
        `${task.id}: Längen ${lengths}`,
      );
    // Kein „denn/weil“-Muster nur bei den Distraktoren.
    const reasoned = (label: string) => /\b(denn|weil)\b/i.test(label);
    if (
      others.every((o) => reasoned(o.label)) ||
      others.some((o) => reasoned(o.label))
    )
      assert.ok(
        reasoned(correct.label),
        `${task.id}: „denn/weil“ nur bei den falschen Antworten`,
      );
    if (reasoned(correct.label) && !others.some((o) => reasoned(o.label)))
      assert.fail(`${task.id}: „denn/weil“ nur bei der richtigen Antwort`);
    assert.ok(check.explanation.length >= 40, task.id);
    assert.ok(check.misconception.length >= 8, task.id);
    assert.match(check.prompt, /\?$/, task.id);
  }
  // Die richtige Antwort steht an allen drei Positionen.
  const positions = new Set(raketeTasks.map((t) => t.check!.correct));
  assert.equal(positions.size, 3);
});

test("Texte: Tipps gestuft und verschieden, Hinweis kein Tipp, Flugtexte ohne Code-Namen", () => {
  for (const task of raketeTasks) {
    assert.equal(new Set(task.tips).size, 3, task.id);
    assert.ok(!task.tips!.includes(task.hint), task.id);
    assert.ok(task.title.length <= 40 && task.subtitle.length <= 60, task.id);
    assert.ok(
      task.description.length >= 100 && task.description.length <= 720,
      task.id,
    );
    assert.doesNotMatch(
      task.description,
      /\(\)|_|[a-z]+[A-Z]/,
      `${task.id}: Beschreibung ohne Code`,
    );
    assert.doesNotMatch(task.hint, /\(\)|_/, task.id);
    if (
      task.chapterId === "welt-rakete" ||
      task.chapterId === "welt-rakete-ausweichen"
    )
      for (const tip of task.tips!)
        assert.doesNotMatch(
          tip,
          /\(\)|steer_|asteroid_|station_lane|rows_left/,
          `${task.id}: Tipp ohne Python`,
        );
    else
      for (const tip of task.tips!)
        assert.doesNotMatch(tip, /text_part|\bread\(|\bwrite\(/, task.id);
  }
});

test("Beschreibungen verraten die Lösung nicht: weder fertige Befehlsfolgen noch den Python-Code", () => {
  for (const task of raketeTasks) {
    const solution = toCode(task.solution, "python");
    for (const line of solution.split("\n").filter((l) => l.trim().length > 25))
      assert.ok(!task.description.includes(line.trim()), `${task.id}: ${line}`);
  }
  // Kapitel 1: keine Wörter wie „Sensor“ oder „Bedingung“.
  for (const task of raketeFlugTasks)
    assert.doesNotMatch(
      task.description + task.tips!.join(" "),
      /Sensor|Bedingung|Variable/i,
      task.id,
    );
});

// ---------------------------------------------------------------------------
// Zufallswelten
// ---------------------------------------------------------------------------

test("Zufallswelten sind verschieden und folgen den Regeln ihrer Aufgabe", () => {
  const randomTasks = [
    "rakete-sensor-voraus",
    "rakete-solange-fliegen",
    "rakete-links-oder-rechts",
    "rakete-enge-schlucht",
    "rakete-lenkungen-zaehlen",
  ];
  for (const id of randomTasks) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; seed++)
      seen.add(
        JSON.stringify(
          (instantiateWorld(byId(id), seed).universeSetup as RaketeSetup).field,
        ),
      );
    assert.ok(
      seen.size >= (id === "rakete-sensor-voraus" ? 3 : 10),
      `${id}: ${seen.size} Felder`,
    );
  }
  // Kapitel 1 und die Fehlersuche im Ausweichen: feste Welt, jeder Weltschlüssel zeigt dieselbe Welt.
  for (const task of [
    ...raketeFlugTasks,
    byId("rakete-ausweichen-fehlersuche"),
  ]) {
    assert.ok(!task.variableWorld, task.id);
    assert.equal(task.cases?.length, 1, task.id);
    const world = JSON.stringify(
      instantiateWorld(task, 0).universeSetup,
    );
    for (const seed of [1, 7, 4242])
      assert.equal(
        JSON.stringify(instantiateWorld(task, seed).universeSetup),
        world,
        `${task.id} Seed ${seed}`,
      );
    assert.equal(
      evaluateProgram(instantiateWorld(task, 0), task.solution).status,
      "success",
      task.id,
    );
  }
});

test("Streuwelten sind lösbar, nicht leer und verlangen Ausweichen nach beiden Seiten", () => {
  for (const id of [
    "rakete-links-oder-rechts",
    "rakete-enge-schlucht",
    "rakete-lenkungen-zaehlen",
  ]) {
    let empty = 0;
    for (let seed = 0; seed < 60; seed++) {
      const setup = instantiateWorld(byId(id), seed)
        .universeSetup as RaketeSetup;
      // Die festen Sonderfälle (ein Ausweichmanöver) sind keine Zufallsrunden.
      if (!setup.random) continue;
      assert.ok(scatterWorks(setup, 3), `${id} Seed ${seed}`);
      if (!setup.field.join("").includes("#")) empty++;
      assert.ok(
        setup.field[0] === ".".repeat(setup.field[0].length),
        "Station-Reihe frei",
      );
      assert.equal(setup.station, undefined, "jede Spur zählt als Station");
    }
    assert.equal(empty, 0, `${id}: Notausgang trat auf`);
  }
  // Mit minLeft 2 lässt sich die Spur nicht als Zähler missbrauchen.
  const task = byId("rakete-lenkungen-zaehlen");
  for (let seed = 0; seed < 40; seed++) {
    const setup = instantiateWorld(task, seed).universeSetup as RaketeSetup;
    if (setup.random) assert.ok(scatterWorks(setup, 3, 2), `Seed ${seed}`);
  }
});

test("Zufallshöhe: Die Strecke der Solange-Aufgabe ist in jeder Runde anders lang", () => {
  const heights = new Set<number>();
  for (let seed = 0; seed < 60; seed++) {
    const field = (
      instantiateWorld(byId("rakete-solange-fliegen"), seed)
        .universeSetup as RaketeSetup
    ).field;
    heights.add(field.length - 1);
    assert.ok(field.length - 1 >= 8 && field.length - 1 <= 16);
  }
  assert.ok(heights.size >= 6);
  const cases = byId("rakete-solange-fliegen").cases!.map(
    (item) => (item.universeSetup as RaketeSetup).field.length,
  );
  assert.equal(
    new Set(cases).size,
    cases.length,
    "die festen Fälle haben verschiedene Längen",
  );
});

test("Erste Sensor-Aufgabe: beide Seiten der Bedingung werden bewertet", () => {
  const task = byId("rakete-sensor-voraus");
  const fields = task.cases!.map((item) =>
    (item.universeSetup as RaketeSetup).field.join("|"),
  );
  assert.ok(
    fields.some((field) => /^\.\.\.\|#/.test(field)),
    "ein Fall mit Asteroid voraus",
  );
  assert.ok(
    fields.some((field) => /^\.\.\.\|\.#\./.test(field)),
    "ein Fall mit freiem Weg und Asteroid daneben",
  );
  assert.equal(task.requirements?.authoredCases, true);
});

// ---------------------------------------------------------------------------
// Weltziel „Funkbericht“
// ---------------------------------------------------------------------------

test("Funkbericht: Die gesendete Zahl muss die Zahl der Lenkmanöver sein", () => {
  const setup: RaketeSetup = {
    field: ["...", "...", "..."],
    lane: 1,
    report: "steers",
  };
  const flown = (commands: string[]) => {
    const state = rakete.create(setup);
    for (const command of commands) rakete.run(state, command, [], setup);
    return state;
  };
  const goal = (
    state: ReturnType<typeof rakete.create>,
    output: (string | number)[],
  ) => rakete.goal(state, setup, { output, variables: {}, steps: 0 });
  const state = flown(["steerLeft", "steerRight"]);
  assert.equal(state.steers, 2);
  assert.deepEqual(goal(state, [2]), []);
  assert.match(goal(state, [])[0], /noch nichts gesendet/);
  assert.match(
    goal(state, [1])[0],
    /Gesendet wurde 1, die Rakete hat aber 2-mal gelenkt/,
  );
  assert.match(goal(state, [2, 2])[0], /genau eine Zahl/);
  assert.match(goal(state, ["2"])[0], /muss eine Zahl sein/);
  assert.equal(flown(["fly", "fly"]).steers, 0);
  assert.deepEqual(
    rakete.stats!(state, setup).map((item) => [item.label, item.value]),
    [
      ["Sterne", "0"],
      ["Spur", "1"],
      ["Reihen übrig", "0"],
      ["Lenkungen", "2"],
    ],
  );
  // Ohne Funkbericht erscheint die Zahl nicht in der Statuszeile.
  assert.equal(
    rakete.stats!(rakete.create({ ...setup, report: undefined }), {
      ...setup,
      report: undefined,
    }).length,
    3,
  );
  for (const stat of rakete.stats!(state, setup))
    assert.ok(stat.label.length <= 12);
});

test("Sensor „Reihen bis zur Station“ und die Zufallshöhe: feste Wiederholungen scheitern an der Länge", () => {
  const task = byId("rakete-solange-fliegen");
  let passed = 0;
  for (let count = 8; count <= 16; count++) {
    const source = loop(
      count,
      "if asteroid_ahead():\n    steer_right()\nelse:\n    fly()",
    );
    if (firstPass(task, source, 10) !== -1) passed++;
  }
  assert.equal(passed, 0);
});

// ---------------------------------------------------------------------------
// Überarbeitung nach der Kapitelkritik (Schrittlimit, Reihenfolge, Listen, Verschachtelung)
// ---------------------------------------------------------------------------

/** Anteil der Seeds (graded, mit Anforderungen), die das Programm bestehen. */
function rate(id: string, source: string, requirements = true): number {
  const task = byId(id);
  let passed = 0;
  for (let i = 0; i < 20; i++) {
    const round = gradedRound(task, seedOf(i));
    const evaluation = evaluateProgram(
      requirements ? round : { ...round, requirements: undefined },
      fromCode(source, "python", task),
    );
    if (evaluation.status === "success") passed++;
  }
  return passed / 20;
}

test("Brute Force: die naheliegende Doppelschleife mit Hilfsvariablen besteht ohne Liste", () => {
  const task = byId("krypto-brute-force");
  assert.ok(!task.available.includes("lists"));
  assert.ok(stepLimitOf(task) > 3000, "eigenes, größeres Schrittlimit");
  const naive = `${stelleOperation}geheim = read()\nfor schluessel in range(1, 26):\n    klar = ""\n    for i in range(length(geheim)):\n        pos = stelle(text_part(geheim, i, i + 1))\n        neu = pos - schluessel\n        if neu < 0:\n            neu = neu + 26\n        buchstabe = text_part(alphabet(), neu, neu + 1)\n        klar = klar + buchstabe\n    write(klar)\n`;
  assert.equal(rate("krypto-brute-force", naive), 1);
  assert.ok(!/1000|Liste/.test(task.description));
});

test("Häufigkeitstabelle: Zählerliste ist Pflicht, auf jedem Weg gefüllt; ohne sie scheitert die Analyse", () => {
  const task = byId("funk-caesar-knacken");
  assert.ok(task.available.includes("lists"));
  assert.equal(stepLimitOf(task), 40000);
  const nested = `${stelleOperation}geheim = read()\nhaeufigster = ""\nbester = 0\nfor i in range(length(geheim)):\n    anzahl = 0\n    for j in range(length(geheim)):\n        if text_part(geheim, j, j + 1) == text_part(geheim, i, i + 1):\n            anzahl = anzahl + 1\n    if anzahl > bester:\n        bester = anzahl\n        haeufigster = text_part(geheim, i, i + 1)\nwrite((stelle(haeufigster) - stelle("E")) % 26)\n`;
  assert.equal(rate("funk-caesar-knacken", nested), 0);
  const head = `${stelleOperation}geheim = read()\n`;
  const max = `bester = 0\nfor i in range(26):\n    if zaehler[i] > zaehler[bester]:\n        bester = i\nwrite((bester - stelle("E")) % 26)\n`;
  // Fertige Liste aus 26 Nullen, gezählt ohne append.
  const ready = `${head}zaehler = [${Array(26).fill(0).join(", ")}]\nfor i in range(length(geheim)):\n    s = stelle(text_part(geheim, i, i + 1))\n    zaehler[s] = zaehler[s] + 1\n${max}`;
  // Je Buchstabe zählen und anhängen, mit „stelle“: viele Schritte, aber richtig.
  const slow = `${head}zaehler = []\nfor k in range(26):\n    anzahl = 0\n    for i in range(length(geheim)):\n        if stelle(text_part(geheim, i, i + 1)) == k:\n            anzahl = anzahl + 1\n    zaehler.append(anzahl)\n${max}`;
  assert.equal(rate("funk-caesar-knacken", ready), 1);
  assert.equal(rate("funk-caesar-knacken", slow), 1);
  // Ein sinnloses append ersetzt die Tabelle nicht.
  assert.equal(
    rate("funk-caesar-knacken", nested.replace("write(", "zaehler = []\nzaehler.append(0)\nwrite(")),
    0,
  );
});

test("Rakete Flug: Verschachtelung ist Pflicht (7. Pflichtaufgabe), die Kür ist unverschachtelt", () => {
  const core = raketeFlugTasks.filter((t) => t.role === "core");
  assert.equal(core.length, 7);
  assert.ok(
    core.some((t) => t.requirements?.nested),
    "nested in der Pflicht",
  );
  assert.equal(byId("rakete-sternenwelle").role, "core");
});

test("Kryptokette: Schlüsselraum steht hinter Vigenère und schon bekanntem Schlüsselwort", () => {
  const ids = raketeKryptoTasks.map((t) => t.id);
  assert.ok(
    ids.indexOf("krypto-schluesselraum") >
      ids.indexOf("krypto-vigenere-verschluesseln"),
  );
});

test("Funk: Titel sind eindeutig; jedes zweite Zeichen verlangt die Entscheidung je Stelle", () => {
  const titles = raketeFunkTasks.map((t) => t.title);
  assert.equal(new Set(titles).size, titles.length);
  const step =
    'spruch = read()\nauszug = ""\nfor i in range(0, length(spruch), 2):\n    auszug = auszug + text_part(spruch, i, i + 1)\nwrite(auszug)\n';
  assert.equal(rate("funk-jedes-zweite", step, false), 1);
  assert.equal(rate("funk-jedes-zweite", step), 0);
});

test("Spur merken und Funkpeilung: Grenzfälle mit benannten Welten fangen Fehlprogramme", () => {
  const onlyRight =
    "ziel = station_lane()\nwhile not docked():\n    if lane() < ziel:\n        steer_right()\n    else:\n        fly()\n";
  assert.equal(rate("rakete-spur-merken", onlyRight), 0);
  const names = (id: string) => byId(id).cases!.map((c) => c.name);
  assert.ok(names("rakete-spur-merken").includes("Station in der Startspur"));
  assert.ok(names("rakete-funkpeilung").some((n) => /links/.test(n)));
  const geq =
    "ziel = station_lane()\nwhile not docked():\n    if lane() < ziel and not asteroid_right():\n        steer_right()\n    else:\n        if lane() >= ziel and not asteroid_left():\n            steer_left()\n        else:\n            if not asteroid_ahead():\n                fly()\n            else:\n                if asteroid_right():\n                    steer_left()\n                else:\n                    steer_right()\n";
  assert.equal(rate("rakete-funkpeilung", geq), 0);
  assert.match(
    byId("rakete-lenkungen-zaehlen").description,
    /Die enge Schlucht/,
  );
});
