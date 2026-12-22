import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import { ANWENDEN_NACH } from "../../src/course/anwendenMapping.ts";
import { rakete, type RaketeSetup } from "../../src/course/universes/rakete.ts";
import { raketeAnwendenTasks } from "../../src/course/universes/raketeTasksAnwenden.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";

/** Zusätzliche Anwenden-Aufgaben der Rakete: je Gartenkapitel 1 bis 12 mindestens drei Pflichtaufgaben. */

const LANGUAGE = [
  "repeat", "while", "if", "for", "set", "change", "math", "logic", "define", "call", "return",
  "write", "read", "lists", "item", "length", "append", "setItem", "number", "textPart",
];
const byId = (id: string) => raketeAnwendenTasks.find((task) => task.id === id)!;
const seedOf = (i: number) => i * 7919 + 13;

const NEW_PER_CHAPTER: Record<number, string[]> = {
  1: ["rakete-sternenpfad"],
  2: ["rakete-slalom-plan", "rakete-sternen-umweg", "rakete-fehler-lenkrichtung", "rakete-fehler-fehlender-befehl"],
  3: ["rakete-pendelflug"],
  4: ["rakete-sternenleiter", "rakete-treppenhaus"],
  5: ["rakete-schlucht-wiederholt"],
  6: ["rakete-geradeaus-solange", "rakete-schraege-wand"],
  8: ["rakete-wachsende-stufen", "rakete-jede-dritte-reihe", "rakete-bogen"],
  9: ["rakete-umfliegen-funktion", "rakete-spurwechsel-funktion", "rakete-spurabstand-ergebnis"],
  10: ["rakete-reihen-funk", "rakete-zielspur-funk", "rakete-kursplan-text"],
  11: ["rakete-spurplan-liste", "rakete-asteroidenkarte-liste", "rakete-lenkbilanz-liste"],
};

test("Aufbau: 23 Pflichtaufgaben, eindeutige IDs, im Katalog, richtiges Gartenkapitel", () => {
  assert.equal(raketeAnwendenTasks.length, 23);
  assert.equal(new Set(raketeAnwendenTasks.map((t) => t.id)).size, 23);
  for (const task of raketeAnwendenTasks) {
    assert.equal(task.universe, "rakete", task.id);
    assert.equal(task.role, "core", task.id);
    assert.ok(getTask(task.id), task.id);
    assert.ok(
      task.chapterId === (ANWENDEN_NACH[task.id] <= 4 ? "welt-rakete" : "welt-rakete-ausweichen"),
      task.id,
    );
  }
  for (const [chapter, ids] of Object.entries(NEW_PER_CHAPTER))
    for (const id of ids) assert.equal(ANWENDEN_NACH[id], Number(chapter), id);
});

test("Jedes Gartenkapitel 1 bis 11 hat mindestens drei Pflicht-Anwenden-Aufgaben der Rakete", () => {
  for (let n = 1; n <= 11; n++) {
    const core = tasks.filter(
      (t) => t.universe === "rakete" && t.anwendenNach === n && t.role === "core",
    );
    assert.ok(core.length >= 3, `Kapitel ${n}: ${core.length}`);
  }
});

test("Bausteine: jeder freigegebene Baustein existiert, verlangte Strukturen sind freigegeben", () => {
  const world = new Set([...rakete.commands.map((c) => c.name), ...rakete.queries.map((q) => q.name)]);
  for (const task of raketeAnwendenTasks) {
    assert.equal(new Set(task.available).size, task.available.length, task.id);
    for (const name of task.available)
      assert.ok(world.has(name) || LANGUAGE.includes(name), `${task.id}: ${name}`);
    for (const type of task.requirements?.types ?? [])
      assert.ok(task.available.includes(type), `${task.id}: ${type}`);
    assert.ok(!task.available.includes("alphabet"), task.id);
  }
});

test("Referenzlösungen bestehen über 40 Seeds, über 6 Seeds auch als Python, JavaScript und Blockly", () => {
  const viaBlockly = (solution: Task["solution"]) => {
    const workspace = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(workspaceForProgram(solution), workspace);
      return programFromWorkspace(
        JSON.parse(JSON.stringify(Blockly.serialization.workspaces.save(workspace))),
      );
    } finally {
      workspace.dispose();
    }
  };
  for (const task of raketeAnwendenTasks) {
    for (let i = 0; i < 40; i++) {
      const round = gradedRound(task, seedOf(i));
      const evaluation = evaluateProgram(round, round.solution);
      assert.equal(evaluation.status, "success", `${task.id} Seed ${i}: ${evaluation.message}`);
    }
    for (let i = 0; i < 6; i++) {
      const round = gradedRound(task, seedOf(i));
      const programs: [string, Task["solution"]][] = (["python", "javascript"] as const).map(
        (language) => [language, fromCode(toCode(round.solution, language), language, task)],
      );
      programs.push(["Blockly", viaBlockly(round.solution)]);
      for (const [how, program] of programs)
        assert.equal(
          evaluateProgram(round, program).status,
          "success",
          `${task.id} ${how} Seed ${i}`,
        );
    }
  }
});

test("Starter sind gültige Programme und lösen die Aufgabe nicht", () => {
  for (const task of raketeAnwendenTasks)
    for (let i = 0; i < 6; i++)
      assert.notEqual(
        evaluateProgram(gradedRound(task, seedOf(i)), task.starter).status,
        "success",
        `${task.id} Seed ${i}`,
      );
});

/** Programm ohne Anforderungen und mit allen Bausteinen bewertet (für Fehlprogramme). */
function passes(task: Task, source: string, seeds = 12): boolean {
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
  for (let i = 0; i < seeds; i++) {
    try {
      const round = { ...gradedRound(task, seedOf(i)), available: open.available, requirements: undefined };
      if (evaluateProgram(round, fromCode(source, "python", open)).status !== "success") return false;
    } catch {
      return false;
    }
  }
  return true;
}
const loop = (count: number, body: string) =>
  `for _ in range(${count}):\n${body.trim().split("\n").map((line) => `    ${line}`).join("\n")}\n`;

const WRONG: Record<string, string[]> = {
  "rakete-sternenpfad": [
    "steer_right()\nsteer_left()\nsteer_left()\nsteer_right()\nfly()\nfly()\n",
    loop(6, "fly()"),
    "steer_left()\nsteer_right()\nsteer_right()\nsteer_left()\nfly()\n",
  ],
  "rakete-slalom-plan": [loop(6, "fly()"), "steer_right()\nsteer_right()\nfly()\nsteer_left()\nfly()\nfly()\n"],
  "rakete-sternen-umweg": [
    loop(8, "fly()"),
    "steer_left()\nsteer_left()\nfly()\nfly()\nfly()\nfly()\nfly()\nfly()\n",
  ],
  "rakete-pendelflug": [
    loop(12, "fly()"),
    loop(3, "steer_right()\nsteer_left()\nfly()\nfly()"),
    loop(4, "steer_right()\nfly()\nsteer_left()\nfly()"),
  ],
  "rakete-sternenleiter": [
    loop(3, "steer_right()\nsteer_right()"),
    loop(6, "steer_right()\nsteer_left()"),
    loop(2, loop(2, "steer_right()") + loop(2, "steer_left()")),
  ],
  "rakete-treppenhaus": [
    loop(3, loop(2, "fly()\nsteer_right()")),
    loop(15, "steer_right()"),
    loop(3, loop(2, "steer_right()\nfly()") + "fly()"),
  ],
  "rakete-schlucht-wiederholt": [
    loop(12, "if asteroid_ahead():\n    steer_right()\nelse:\n    fly()"),
    loop(12, "if asteroid_ahead():\n    steer_left()\nelse:\n    fly()"),
    loop(12, "fly()"),
  ],
  "rakete-geradeaus-solange": [loop(6, "fly()"), loop(10, "fly()"), loop(14, "fly()")],
  "rakete-schraege-wand": [
    "while underway():\n    fly()\n",
    "while underway():\n    if asteroid_ahead():\n        steer_right()\n    fly()\n",
    "while underway():\n    if asteroid_ahead():\n        steer_left()\n    else:\n        fly()\n",
  ],
  "rakete-wachsende-stufen": [
    loop(4, "fly()\nsteer_right()"),
    "for i in range(0, 4):\n    for _ in range(i):\n        fly()\n    steer_right()\n",
    "for i in range(1, 5):\n    for _ in range(i):\n        fly()\n",
  ],
  "rakete-jede-dritte-reihe": [
    "for i in range(12):\n    if i % 3 == 0:\n        steer_right()\n    else:\n        fly()\n",
    "for i in range(12):\n    if i % 3 == 1:\n        steer_right()\n    else:\n        fly()\n",
    loop(12, "fly()"),
  ],
  "rakete-bogen": [
    "for i in range(9):\n    if i < 3:\n        steer_right()\n    else:\n        if i < 6:\n            steer_left()\n        else:\n            fly()\n",
    "for i in range(9):\n    if i < 4:\n        steer_right()\n    else:\n        if i < 6:\n            fly()\n        else:\n            steer_left()\n",
    loop(9, "fly()"),
  ],
  "rakete-umfliegen-funktion": [
    "def f():\n    fly()\nfor _ in range(3):\n    fly()\n    steer_right()\n    fly()\n    fly()\n    steer_left()\nf()\n",
    "def f():\n    fly()\nf()\nwhile underway():\n    if asteroid_ahead():\n        steer_right()\n        fly()\n        fly()\n        steer_left()\n    else:\n        fly()\n",
  ],
  "rakete-spurwechsel-funktion": [
    "def rechts(n):\n    for _ in range(n):\n        steer_right()\nrechts(2)\nfly()\nfly()\nrechts(3)\n",
    "def rechts(n):\n    for _ in range(n):\n        steer_right()\nrechts(3)\nfly()\nfly()\nrechts(2)\nfly()\n",
  ],
  "rakete-spurabstand-ergebnis": [
    "def abstand(ziel):\n    return lane() - ziel\nfor _ in range(abstand(4)):\n    steer_right()\nwhile underway():\n    fly()\n",
    "def abstand(ziel):\n    return ziel\nfor _ in range(abstand(4)):\n    steer_right()\nwhile underway():\n    fly()\n",
    "def abstand(ziel):\n    return ziel\nwhile lane() < abstand(4):\n    steer_right()\nwhile underway():\n    fly()\n",
  ],
  "rakete-reihen-funk": [loop(5, "fly()"), loop(8, "fly()"), loop(11, "fly()")],
  "rakete-zielspur-funk": [
    "ziel = read()\nwhile lane() < ziel:\n    steer_right()\nwhile underway():\n    fly()\n",
    "ziel = read()\nwhile lane() > ziel:\n    steer_left()\nwhile underway():\n    fly()\n",
    "ziel = read()\nwhile lane() < ziel:\n    steer_right()\nwhile lane() > ziel:\n    steer_left()\n",
  ],
  "rakete-kursplan-text": [
    'plan = read()\nfor i in range(length(plan)):\n    zeichen = text_part(plan, i, i + 1)\n    if zeichen == "R":\n        steer_right()\n    else:\n        fly()\n',
    'plan = read()\nfor i in range(length(plan)):\n    zeichen = text_part(plan, i, i + 1)\n    if zeichen == "R":\n        steer_left()\n    else:\n        if zeichen == "L":\n            steer_right()\n        else:\n            fly()\n',
    "plan = read()\nfor i in range(6):\n    fly()\n",
  ],
  "rakete-spurplan-liste": [
    "plan = read()\nfor i in range(length(plan)):\n    fly()\n",
    "plan = read()\nfor i in range(length(plan)):\n    if lane() < plan[i]:\n        steer_right()\n    else:\n        fly()\n",
  ],
  "rakete-asteroidenkarte-liste": [
    "karte = read()\nfor i in range(length(karte)):\n    fly()\n",
    "karte = read()\nfor i in range(length(karte)):\n    if karte[i] == lane():\n        steer_left()\n    else:\n        fly()\n",
    "karte = read()\nfor i in range(length(karte)):\n    steer_right()\n",
  ],
  "rakete-lenkbilanz-liste": [
    "plan = read()\nfor i in range(length(plan)):\n    if plan[i] == 1:\n        steer_right()\n    else:\n        if plan[i] == 2:\n            steer_left()\n        else:\n            fly()\nwrite(0)\n",
    "plan = read()\nlenkungen = 0\nfor i in range(length(plan)):\n    if plan[i] == 1:\n        steer_right()\n        lenkungen += 1\n    else:\n        if plan[i] == 2:\n            steer_left()\n        else:\n            fly()\nwrite(lenkungen)\n",
  ],
};

test("typische Fehlprogramme scheitern in mindestens einer Runde jeder Aufgabe", () => {
  const survivors: string[] = [];
  for (const [id, programs] of Object.entries(WRONG))
    for (const source of programs)
      if (passes(byId(id), source)) survivors.push(`${id}: ${source.slice(0, 60)}`);
  assert.deepEqual(survivors, []);
  // Die Fehlprogramme sind ihrerseits gültig, wo sie nur falsch denken (kein Syntaxfehler als Ausrede).
  for (const [id, programs] of Object.entries(WRONG))
    for (const source of programs)
      assert.doesNotThrow(() => fromCode(source, "python", { ...byId(id), available: [...byId(id).available, ...LANGUAGE] }), id);
});

test("Abschrift in einer Schleife mit „wenn“ scheitert am Blocklimit", () => {
  const copy = (id: string, head: string, commands: string[]) => {
    const source = head + commands.map((c) => `        ${c}()\n`).join("");
    assert.throws(() => fromCode(source, "python", byId(id)), /Blöcke/, id);
  };
  copy("rakete-wachsende-stufen", "for i in range(1, 5):\n    if i == 1:\n",
    [1, 2, 3, 4].flatMap((n) => [...Array<string>(n).fill("fly"), "steer_right"]));
  copy("rakete-bogen", "for i in range(9):\n    if i == 0:\n",
    ["steer_right", "fly", "steer_left"].flatMap((c) => [c, c, c]));
  const manoever = ["steer_right", "fly", "fly", "steer_left"];
  const written = ["fly", ...manoever, "fly", "fly", ...manoever, ...manoever, "fly"];
  assert.throws(
    () => fromCode("def f():\n    fly()\nf()\n" + written.map((c) => `${c}()\n`).join(""), "python", byId("rakete-umfliegen-funktion")),
    /Blöcke/,
  );
});

test("Mutanten: jede veränderte Zahl und jede gestrichene Zeile der Referenz scheitert", () => {
  const survivors: string[] = [];
  for (const task of raketeAnwendenTasks) {
    const source = toCode(task.solution, "python");
    const lines = source.split("\n");
    for (const match of source.matchAll(/(?<![\w.])\d+(?![\w.])/g)) {
      const next = String(Number(match[0]) + 1);
      const mutant = source.slice(0, match.index) + next + source.slice(match.index! + match[0].length);
      if (passes(task, mutant, 8)) survivors.push(`${task.id}: ${match[0]} -> ${next}`);
    }
    lines.forEach((line, index) => {
      if (!line.trim() || /:\s*$/.test(line) || /^\s*def /.test(line)) return;
      if (passes(task, lines.filter((_, i) => i !== index).join("\n"), 8))
        survivors.push(`${task.id}: Zeile gestrichen: ${line.trim()}`);
    });
  }
  assert.deepEqual(survivors, []);
});

test("Fehlersuche: Der Starter weicht in genau einer Zeile von der Lösung ab", () => {
  for (const id of ["rakete-fehler-lenkrichtung", "rakete-fehler-fehlender-befehl"]) {
    const task = byId(id);
    const starter = toCode(task.starter, "python").trim().split("\n");
    const solution = toCode(task.solution, "python").trim().split("\n");
    if (starter.length === solution.length)
      assert.equal(starter.filter((line, i) => line !== solution[i]).length, 1, id);
    else {
      assert.equal(solution.length, starter.length + 1, id);
      const without = solution.some((_, skip) => solution.filter((__, i) => i !== skip).join("\n") === starter.join("\n"));
      assert.ok(without, `${id}: eine Zeile ergänzen genügt`);
    }
  }
});

test("Eingabe-Welten: Eingabe, Feld und Station gehören zusammen, Aufgaben mit Eingabe haben mehrere Welten", () => {
  for (const id of [...NEW_PER_CHAPTER[10], ...NEW_PER_CHAPTER[11]]) {
    const task = byId(id);
    assert.ok(task.variableWorld, `${id}: variable Welt`);
    assert.ok(task.cases!.length >= 3, id);
    for (const item of task.cases!) {
      const setup = item.universeSetup as RaketeSetup;
      assert.ok(Array.isArray(setup.inputs) && setup.inputs.length === 1, `${id}: ${item.name}`);
      assert.ok(setup.station !== undefined, `${id}: ${item.name}`);
    }
    assert.equal(new Set(task.cases!.map((c) => c.name)).size, task.cases!.length, id);
  }
  // Funkbericht: Das Ziel „Anzahl der Lenkmanöver“ ist gesetzt.
  for (const item of byId("rakete-lenkbilanz-liste").cases!)
    assert.equal((item.universeSetup as RaketeSetup).report, "steers");
});

test("Welten: feste Aufgaben zeigen immer dieselbe Welt, Sensor-Aufgaben haben Randfälle", () => {
  for (const id of ["rakete-sternenpfad", "rakete-wachsende-stufen", "rakete-umfliegen-funktion"]) {
    const task = byId(id);
    assert.ok(!task.variableWorld, id);
    const first = JSON.stringify(gradedRound(task, 1).universeSetup);
    for (let i = 2; i < 8; i++) assert.equal(JSON.stringify(gradedRound(task, i).universeSetup), first, id);
  }
  const wall = byId("rakete-schraege-wand");
  const worlds = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(gradedRound(wall, i).universeSetup)));
  assert.ok(worlds.size >= 3);
  const gorge = byId("rakete-schlucht-wiederholt");
  assert.equal(gorge.cases!.length, 4);
  assert.equal(gradedRound(gorge, 3).cases!.length, 5);
});

test("Texte: Tipps verschieden, kein Code-Name in Beschreibung und Tipps, Verständnisfragen ausgewogen", () => {
  let longest = 0;
  for (const task of raketeAnwendenTasks) {
    assert.equal(new Set(task.tips).size, 3, task.id);
    assert.ok(!task.tips!.includes(task.hint), task.id);
    assert.ok(task.description.length >= 120 && task.description.length <= 400, `${task.id}: ${task.description.length}`);
    assert.ok(task.title.length <= 40, task.id);
    for (const tip of task.tips!) assert.ok(tip.length <= 200, `${task.id}: ${tip.length}`);
    for (const text of [task.description, ...task.tips!, task.hint])
      assert.doesNotMatch(text, /\b(steer_left|steer_right|asteroid_ahead|station_lane|text_part|Bordcomputer|heute|Runde)\b|\w+\(\)/, `${task.id}: ${text}`);
    const labels = task.check!.options.map((o) => o.label);
    assert.equal(new Set(labels).size, 3, task.id);
    const mean = labels.reduce((sum, l) => sum + l.length, 0) / 3;
    for (const label of labels)
      assert.ok(Math.abs(label.length - mean) <= 0.25 * mean, `${task.id}: „${label}“`);
    const right = task.check!.options.find((o) => o.id === task.check!.correct)!;
    if (labels.every((l) => l === right.label || l.length < right.label.length)) longest++;
  }
  assert.ok(longest <= 0.4 * raketeAnwendenTasks.length, `${longest} mit längster richtiger Option`);
});
