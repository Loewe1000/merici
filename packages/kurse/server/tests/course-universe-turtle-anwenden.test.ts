import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Prüfung ändert Programmtext mit Mustern; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import { ANWENDEN_NACH } from "../../src/course/anwendenMapping.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { turtle, worldTarget, HALF, type TurtleSetup } from "../../src/course/universes/turtle.ts";
import { turtleAnwendenTasks } from "../../src/course/universes/turtleTasksAnwenden.ts";

/**
 * Zusätzliche Anwenden-Aufgaben der Schildkröte: Pflichtaufgaben zu den Gartenkapiteln 1, 2, 3, 5, 6, 11, 12.
 * Zu Kapitel 7 gibt es keine (kein Wahr-oder-falsch-Sensor außer „Stift unten?“, Zahlensensoren brauchen Vergleiche).
 */
const LANGUAGE = [
  "repeat", "while", "if", "for", "set", "change", "math", "logic", "define", "call", "return",
  "write", "read", "lists", "item", "length", "append", "setItem", "number", "textPart",
];
const world = new Set([...turtle.commands, ...turtle.queries].map((item) => item.name));
const byId = (id: string) => turtleAnwendenTasks.find((t) => t.id === id)!;
const SEEDS = 40;

const NEW_PER_CHAPTER: Record<number, string[]> = {
  1: ["turtle-tor"],
  2: ["turtle-saegezahn", "turtle-fahne", "turtle-raute", "turtle-fehler-treppe", "turtle-fehler-parallelogramm", "turtle-fehler-sechseck"],
  4: ["turtle-dreiecksrad", "turtle-windrad"],
  5: ["turtle-zwei-pfosten", "turtle-sechseck-luecken"],
  6: ["turtle-strahl", "turtle-treppe-zaun", "turtle-schleife-ohne-schritt"],
  10: ["turtle-quadrat-wunsch", "turtle-rechteck-eingaben", "turtle-vieleck-wunsch"],
  11: ["turtle-streckenzug-liste", "turtle-winkelliste", "turtle-treppe-liste"],
};

test("Aufbau: 20 Pflichtaufgaben, eindeutige IDs, im Katalog, richtiges Gartenkapitel", () => {
  assert.equal(turtleAnwendenTasks.length, 20);
  assert.equal(new Set(turtleAnwendenTasks.map((t) => t.id)).size, 20);
  for (const task of turtleAnwendenTasks) {
    assert.equal(task.universe, "turtle", task.id);
    assert.equal(task.role, "core", task.id);
    assert.ok(getTask(task.id), task.id);
    const n = ANWENDEN_NACH[task.id];
    assert.equal(task.chapterId, n <= 4 ? "welt-turtle" : "welt-turtle-muster", task.id);
  }
  for (const [chapter, ids] of Object.entries(NEW_PER_CHAPTER))
    for (const id of ids) assert.equal(ANWENDEN_NACH[id], Number(chapter), id);
});

test("Gartenkapitel 1 bis 11 haben genau drei Pflicht-Anwenden-Aufgaben der Schildkröte", () => {
  for (let n = 1; n <= 11; n++) {
    const core = tasks.filter((t) => t.universe === "turtle" && t.anwendenNach === n && t.role === "core");
    assert.equal(core.length, 3, `Kapitel ${n}: ${core.length}`);
  }
});

test("Bausteine: jeder freigegebene Baustein existiert, verlangte Strukturen sind freigegeben", () => {
  for (const t of turtleAnwendenTasks) {
    for (const name of t.available) assert.ok(world.has(name) || LANGUAGE.includes(name), `${t.id}: ${name}`);
    assert.ok(t.available.includes("forward"), t.id);
    for (const type of t.requirements?.types ?? [])
      assert.ok(t.available.includes(type), `${t.id}: ${type}`);
  }
  // Kapitel 1 bis 3 kommen ohne Wiederholung aus (Gartenkapitel 4 führt sie erst ein).
  for (const id of [...NEW_PER_CHAPTER[1], ...NEW_PER_CHAPTER[2]])
    assert.ok(!byId(id).available.includes("repeat"), id);
});

test("Referenzen: lösen 40 Zufallswelten in Python, JavaScript und als Blöcke", () => {
  for (const t of turtleAnwendenTasks) {
    const programs = [
      t.solution,
      fromCode(toCode(t.solution, "python"), "python", t),
      fromCode(toCode(t.solution, "javascript"), "javascript", t),
      programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(t.solution)))),
    ];
    for (const [index, program] of programs.entries())
      for (let seed = 0; seed < SEEDS; seed++) {
        const result = evaluateProgram(gradedRound(t, seed * 7919 + 3), program);
        assert.equal(result.status, "success", `${t.id} (${index}) #${seed}: ${result.message}`);
      }
    assert.ok(t.optimalSteps < 400, t.id);
  }
});

test("Zielfiguren: liegen auf der Zeichenfläche, sind weder winzig noch riesig, Eingabewelten haben passende Eingaben", () => {
  for (const t of turtleAnwendenTasks) {
    const cases = t.cases!.map((c) => c.universeSetup as TurtleSetup);
    if (t.variableWorld) {
      assert.ok(cases.length >= 3, t.id);
      assert.equal(new Set(t.cases!.map((c) => c.name)).size, cases.length, t.id);
      for (const setup of cases) assert.ok(Array.isArray(setup.inputs) && setup.inputs.length > 0, t.id);
      // Verschiedene Eingaben ergeben verschiedene Figuren.
      assert.equal(new Set(cases.map((c) => JSON.stringify(c.target))).size, cases.length, t.id);
    } else if (t.requirements?.authoredCases) {
      assert.ok(cases.length >= 2, t.id);
      assert.equal(new Set(t.cases!.map((c) => c.name)).size, cases.length, t.id);
    } else assert.equal(cases.length, 1, t.id);
    for (const setup of cases) {
      const target = worldTarget(setup);
      const xs = target.flatMap((s) => [s.x1, s.x2]);
      const ys = target.flatMap((s) => [s.y1, s.y2]);
      for (const v of [...xs, ...ys]) assert.ok(Math.abs(v) <= HALF + 1e-6, t.id);
      const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      assert.ok(size >= 50 && size <= 370, `${t.id}: ${size}`);
    }
  }
});

test("Feste Aufgaben zeigen immer dieselbe Welt, Aufgaben mit Eingabe wechseln sie", () => {
  for (const t of turtleAnwendenTasks) {
    const worlds = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(gradedRound(t, i).universeSetup)));
    if (t.variableWorld) assert.ok(worlds.size >= 3, t.id);
    else assert.equal(worlds.size, 1, t.id);
  }
});

test("Starter: gültig und lösen die Aufgabe nicht", () => {
  for (const t of turtleAnwendenTasks) {
    if (!t.starter.length) continue;
    for (let seed = 0; seed < 8; seed++)
      assert.notEqual(evaluateProgram(gradedRound(t, seed), t.starter).status, "success", `${t.id} #${seed}`);
  }
});

function passes(t: Task, source: string, seeds = 8): boolean {
  for (let seed = 0; seed < seeds; seed++) {
    try {
      const round = {
        ...gradedRound(t, seed * 31 + 1),
        available: [...new Set([...t.available, ...LANGUAGE, ...world])],
        requirements: undefined,
      };
      if (evaluateProgram(round, fromCode(source, "python", round)).status !== "success") return false;
    } catch {
      return false;
    }
  }
  return true;
}

test("Mutanten: jede veränderte Zahl und jede gestrichene Zeile scheitert (bis auf gleichwertige)", () => {
  const survivors: string[] = [];
  for (const t of turtleAnwendenTasks) {
    const source = toCode(t.solution, "python");
    const lines = source.split("\n");
    for (const match of source.matchAll(/(?<![\w.])\d+(\.\d+)?(?![\w.])/g)) {
      const value = Number(match[0]);
      const next = match[1] ? (value + 0.1).toFixed(1) : String(value + 1);
      const mutant = source.slice(0, match.index) + next + source.slice(match.index! + match[0].length);
      if (passes(t, mutant)) survivors.push(`${t.id}: ${match[0]} -> ${next} an Stelle ${match.index}`);
    }
    lines.forEach((line, index) => {
      if (!line.trim() || /:\s*$/.test(line) || /^\s*def /.test(line)) return;
      if (passes(t, lines.filter((_, i) => i !== index).join("\n")))
        survivors.push(`${t.id}: Zeile gestrichen: ${line.trim()}`);
    });
  }
  // Gleichwertig: Eine letzte Drehung ändert keine Linie, und ein Durchlauf mehr zeichnet nur Gezeichnetes noch einmal.
  assert.deepEqual(survivors, [
    "turtle-raute: 120 -> 121 an Stelle 105",
    "turtle-raute: Zeile gestrichen: turn_right(120)",
    "turtle-fehler-treppe: 90 -> 91 an Stelle 155",
    "turtle-fehler-treppe: Zeile gestrichen: turn_left(90)",
    "turtle-fehler-parallelogramm: 120 -> 121 an Stelle 105",
    "turtle-fehler-parallelogramm: Zeile gestrichen: turn_right(120)",
    "turtle-dreiecksrad: 6 -> 7 an Stelle 15",
    "turtle-windrad: 4 -> 5 an Stelle 15",
    "turtle-zwei-pfosten: 4 -> 5 an Stelle 15",
    "turtle-sechseck-luecken: 6 -> 7 an Stelle 15",
    "turtle-quadrat-wunsch: 4 -> 5 an Stelle 30",
  ]);
});

test("Typische Fehlprogramme: falsche Richtung, vertauschte Zahlen, feste Antworten statt Eingabe", () => {
  const wrong: Record<string, string[]> = {
    "turtle-tor": ["forward(80)\nturn_left(90)\nforward(40)\nturn_left(90)\nforward(80)\n", "forward(80)\nforward(40)\nforward(80)\n"],
    "turtle-saegezahn": [
      "forward(60)\nturn_right(120)\nforward(60)\nturn_right(120)\nforward(60)\nturn_right(120)\nforward(60)\n",
      "forward(60)\nturn_right(60)\nforward(60)\nturn_left(60)\nforward(60)\nturn_right(60)\nforward(60)\n",
    ],
    "turtle-fahne": ["forward(100)\nturn_left(90)\nforward(50)\nturn_left(90)\nforward(40)\nturn_left(90)\nforward(50)\n"],
    "turtle-raute": ["forward(60)\nturn_right(90)\nforward(60)\nturn_right(90)\nforward(60)\nturn_right(90)\nforward(60)\n"],
    "turtle-dreiecksrad": [
      "for _ in range(6):\n    for _ in range(3):\n        forward(50)\n        turn_right(120)\n",
      "for _ in range(3):\n    for _ in range(3):\n        forward(50)\n        turn_right(120)\n    turn_right(120)\n",
    ],
    "turtle-windrad": [
      "for _ in range(4):\n    for _ in range(2):\n        forward(60)\n        turn_right(90)\n        forward(30)\n        turn_right(90)\n",
      "for _ in range(4):\n    for _ in range(2):\n        forward(60)\n        turn_right(90)\n        forward(30)\n        turn_right(90)\n    turn_right(45)\n",
    ],
    "turtle-zwei-pfosten": ["for _ in range(4):\n    forward(80)\n    turn_right(90)\n", "forward(80)\npen_up()\nturn_right(90)\nforward(80)\npen_down()\nturn_right(90)\nforward(80)\npen_up()\nturn_right(90)\nforward(80)\npen_down()\n"],
    "turtle-quadrat-wunsch": ["read()\nfor _ in range(4):\n    forward(80)\n    turn_right(90)\n".replace("read()", "seite = read()")],
    "turtle-rechteck-eingaben": [
      "hoehe = read()\nbreite = read()\nfor _ in range(2):\n    forward(breite)\n    turn_right(90)\n    forward(hoehe)\n    turn_right(90)\n",
      // ausgeschrieben ohne die letzte Drehung: schaut am Ende nicht nach oben
      "hoehe = read()\nbreite = read()\nforward(hoehe)\nturn_right(90)\nforward(breite)\nturn_right(90)\nforward(hoehe)\nturn_right(90)\nforward(breite)\n",
    ],
    "turtle-vieleck-wunsch": [
      "ecken = read()\nseite = read()\nfor _ in range(ecken):\n    forward(seite)\n    turn_right(90)\n",
      "ecken = read()\nseite = read()\nfor _ in range(ecken):\n    forward(seite)\n    turn_right(360 / seite)\n",
    ],
    "turtle-streckenzug-liste": [
      "laengen = read()\nfor i in range(length(laengen)):\n    forward(laengen[0])\n    turn_right(90)\n",
      "laengen = read()\nfor i in range(length(laengen)):\n    forward(laengen[i])\n    turn_left(90)\n",
    ],
    "turtle-winkelliste": [
      "winkel = read()\nfor i in range(length(winkel)):\n    forward(50)\n    turn_right(90)\n",
      "winkel = read()\nfor i in range(length(winkel)):\n    forward(50)\n    turn_left(winkel[i])\n",
    ],
    "turtle-treppe-liste": [
      "hoehen = read()\nfor i in range(length(hoehen)):\n    forward(30)\n    turn_right(90)\n    forward(30)\n    turn_left(90)\n",
      "hoehen = read()\nfor i in range(length(hoehen)):\n    forward(hoehen[i])\n    turn_right(90)\n    forward(hoehen[i])\n    turn_left(90)\n",
    ],
  };
  const survivors: string[] = [];
  for (const [id, programs] of Object.entries(wrong))
    for (const source of programs) if (passes(byId(id), source, 12)) survivors.push(`${id}: ${source.slice(0, 50)}`);
  assert.deepEqual(survivors, []);
});

test("Fehlersuche: Der Starter weicht in genau einer Stelle von der Lösung ab", () => {
  for (const id of ["turtle-fehler-treppe", "turtle-fehler-parallelogramm", "turtle-fehler-sechseck"]) {
    const t = byId(id);
    const starter = toCode(t.starter, "python").trim().split("\n");
    const solution = toCode(t.solution, "python").trim().split("\n");
    if (starter.length === solution.length)
      assert.equal(starter.filter((line, i) => line !== solution[i]).length, 1, id);
    else
      assert.ok(
        solution.some((_, skip) => solution.filter((__, i) => i !== skip).join("\n") === starter.join("\n")),
        `${id}: eine Zeile ergänzen genügt`,
      );
  }
});

test("Texte: Tipps verschieden, kein Code-Name, Verständnisfragen ausgewogen", () => {
  let longest = 0;
  for (const t of turtleAnwendenTasks) {
    assert.equal(new Set(t.tips).size, 3, t.id);
    assert.ok(!t.tips!.includes(t.hint), t.id);
    assert.ok(t.description.length >= 120 && t.description.length <= 400, `${t.id}: ${t.description.length}`);
    assert.ok(t.title.length <= 40, t.id);
    for (const tip of t.tips!) assert.ok(tip.length <= 200, `${t.id}: ${tip.length}`);
    for (const text of [t.description, ...t.tips!, t.hint])
      assert.doesNotMatch(text, /\b(turn_right|turn_left|pen_up|pen_down|pen_is_down|text_part)\b|\w+\(\)|\w+\(\d/, `${t.id}: ${text}`);
    const labels = t.check!.options.map((o) => o.label);
    assert.equal(new Set(labels).size, 3, t.id);
    const mean = labels.reduce((sum, l) => sum + l.length, 0) / 3;
    for (const label of labels) assert.ok(Math.abs(label.length - mean) <= 0.25 * mean, `${t.id}: „${label}“`);
    const right = t.check!.options.find((o) => o.id === t.check!.correct)!;
    if (labels.every((l) => l === right.label || l.length < right.label.length)) longest++;
  }
  assert.ok(longest <= 0.4 * turtleAnwendenTasks.length, `${longest} mit längster richtiger Option`);
});

test("Zaun-Aufgaben: feste Wiederholung und falsche Schrittweite scheitern", () => {
  const rejected = (id: string, source: string) => {
    const t = byId(id);
    for (let seed = 0; seed < 8; seed++) {
      const result = evaluateProgram(gradedRound(t, seed * 31 + 1), fromCode(source, "python", t));
      assert.notEqual(result.status, "success", `${id} #${seed}`);
    }
  };
  rejected(
    "turtle-strahl",
    "for _ in range(28):\n    forward(10)\n",
  );
  rejected(
    "turtle-strahl",
    "while room_for(20):\n    forward(20)\n",
  );
  rejected(
    "turtle-treppe-zaun",
    "for _ in range(18):\n    forward(20)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n",
  );
  rejected(
    "turtle-schleife-ohne-schritt",
    "while room_for(20):\n    turn_right(20)\n",
  );
});
