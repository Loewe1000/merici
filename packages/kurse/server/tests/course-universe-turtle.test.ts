import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { turtleTasks } from "../../src/course/universes/turtleTasks.ts";
import { turtle, mergeSegments, compareFigures, worldTarget, type TurtleSetup } from "../../src/course/universes/turtle.ts";

const task = (id: string) => turtleTasks.find((item) => item.id === id)!;
const python = (t: Task, source: string) => evaluateProgram(t, fromCode(source, "python", t));
const seg = (x1: number, y1: number, x2: number, y2: number, colour = "black") => ({ x1, y1, x2, y2, colour });

test("turtle: 41 tasks, references solve every case in all representations", () => {
  assert.equal(turtleTasks.length, 41);
  for (const t of turtleTasks) {
    assert.ok(t.chapterId?.startsWith("welt-turtle"), t.id);
    const programs = [
      t.solution,
      fromCode(toCode(t.solution, "python"), "python", t),
      fromCode(toCode(t.solution, "javascript"), "javascript", t),
      programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(t.solution)))),
    ];
    for (const program of programs) {
      const result = evaluateProgram(t, program);
      assert.equal(result.status, "success", `${t.id}: ${result.message}`);
      assert.equal(result.passed, t.cases!.length, t.id);
    }
    assert.ok(t.optimalSteps < 400, `${t.id}: ${t.optimalSteps}`);
  }
});

test("turtle: references solve 40 random rounds", () => {
  for (const t of turtleTasks)
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      const result = evaluateProgram(round, t.solution);
      assert.equal(result.status, "success", `${t.id}#${seed}: ${result.message}`);
    }
});

test("turtle: random rounds move the start but keep the figure on the canvas", () => {
  // Nur die variable Treppe bis zur Marke wechselt den Startpunkt; feste Aufgaben zeigen immer dieselbe Welt.
  const t = task("turtle-treppe-marke");
  const starts = new Set<string>();
  for (let seed = 0; seed < 40; seed++) {
    const setup = instantiateWorld(t, seed).universeSetup as TurtleSetup;
    starts.add(JSON.stringify(setup.start));
    for (const s of worldTarget(setup))
      for (const v of [s.x1, s.y1, s.x2, s.y2]) assert.ok(Math.abs(v) <= 200);
  }
  assert.ok(starts.size > 5);
  const fixed = task("turtle-blume");
  assert.equal(
    new Set(Array.from({ length: 40 }, (_, seed) => JSON.stringify((instantiateWorld(fixed, seed).universeSetup as TurtleSetup).start))).size,
    1,
  );
});

test("turtle: wrong programs fail with concrete messages", () => {
  const sq = task("turtle-quadrat");
  assert.match(python(sq, "forward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\nforward(80)").message, /3 von 4 Linien stimmen. Eine Linie fehlt/);
  assert.match(python(sq, "forward(80)").message, /1 von 4/);
  assert.match(python(sq, "turn_right(90)").message, /noch nichts gezeichnet/);
  assert.match(python(sq, "forward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\nforward(80)\nturn_right(45)\nforward(30)").message, /Linie ist zu viel/);
  const hex = task("turtle-sechseck");
  // flat solution exceeds the block limit
  assert.throws(() => python(hex, "forward(50)\nturn_right(60)\n".repeat(6)), /höchstens 4/);
  assert.equal(python(hex, "for _ in range(6):\n    forward(50)\n    turn_right(90)").status, "error");
  const flower = task("turtle-blume");
  const blue = toCode(flower.solution, "python").replace("red", "blue");
  assert.match(python(flower, blue).message, /Farbe/);
  assert.equal(python(flower, "for _ in range(8):\n    for _ in range(4):\n        forward(50)\n        turn_right(90)\n    turn_right(45)").status, "error");
  const poly = task("turtle-vielecke");
  assert.equal(python(poly, "def vieleck(n, laenge):\n    for _ in range(n):\n        forward(laenge)\n        turn_right(360 / n)\nvieleck(3, 90)\nvieleck(4, 70)\n").status, "error");
  const spiral = task("turtle-spirale");
  assert.equal(python(spiral, "laenge = 10\nfor _ in range(20):\n    forward(laenge)\n    turn_right(90)").status, "error");
  assert.equal(python(spiral, "for _ in range(20):\n    laenge = 10\n    forward(laenge)\n    turn_right(90)\n    laenge += 6").status, "error");
});

test("turtle: Spirale akzeptiert beide Schreibweisen der Veränderung", () => {
  const spiral = task("turtle-spirale");
  const head = "laenge = 10\nfor _ in range(20):\n    forward(laenge)\n    turn_right(90)\n";
  assert.equal(python(spiral, head + "    laenge += 6\n").status, "success");
  assert.equal(python(spiral, head + "    laenge = laenge + 6\n").status, "success");
  const js = "let laenge = 10;\nfor (let i = 0; i < 20; i++) {\n  forward(laenge);\n  turnRight(90);\n  laenge = laenge + 6;\n}\n";
  assert.equal(evaluateProgram(spiral, fromCode(js, "javascript", spiral)).status, "success");
  // ohne Veränderung der Länge entsteht keine Spirale
  assert.equal(python(spiral, "laenge = 10\nfor _ in range(20):\n    forward(laenge)\n    turn_right(90)\n").status, "error");
});

test("turtle: Beschreibungen sind korrekt formuliert", () => {
  assert.doesNotMatch(task("turtle-quadrat").description, /unten links/);
  assert.match(task("turtle-quadrat").description, /an einer Ecke des blassen Quadrats/);
  assert.match(task("turtle-blume").description, /teilen sich die Startecke/);
  assert.doesNotMatch(task("turtle-blume").description, /Mittelpunkt/);
  assert.ok(!task("turtle-blume").check!.options.some((o) => /Farbe Rot/.test(o.label)));
});

test("turtle: stats bleiben kurz", () => {
  const stats = turtle.stats!(turtle.create({ target: [] }), { target: [] });
  for (const item of stats) assert.ok(item.value.length <= 10, item.value);
});

test("turtle: mechanics - canvas edge, limits, pen, sensors", () => {
  const sq = task("turtle-quadrat");
  assert.match(runProgram(sq, fromCode("forward(300)", "python", sq)).message, /Zeichenfläche verlassen/);
  assert.match(runProgram(sq, fromCode("forward(500)", "python", sq)).message, /zu viel/);
  assert.match(runProgram(sq, fromCode("turn_right(5000)", "python", sq)).message, /zu viel/);
  const setup: TurtleSetup = { target: [] };
  const state = turtle.create(setup);
  turtle.run(state, "turnRight", [90], setup);
  turtle.run(state, "forward", [30], setup);
  turtle.run(state, "penUp", [], setup);
  turtle.run(state, "forward", [10], setup);
  turtle.run(state, "turnLeft", [135], setup);
  assert.equal(state.lines.length, 1);
  assert.equal(turtle.ask(state, "heading", [], setup), 315);
  assert.equal(turtle.ask(state, "turtleX", [], setup), 40);
  assert.equal(turtle.ask(state, "turtleY", [], setup), 0);
  assert.throws(() => turtle.run(state, "penColor", ["pink"], setup), /Stiftfarbe/);
  assert.throws(() => turtle.run(state, "forward", ["a"], setup), /Zahl/);
  for (let i = 0; i < 400; i++) {
    const s = turtle.create(setup);
    try {
      for (let j = 0; j < 401; j++) {
        turtle.run(s, "forward", [1], setup);
        turtle.run(s, "forward", [-1], setup);
      }
    } catch (error) {
      assert.match((error as Error).message, /400 Linien/);
      break;
    }
  }
});

test("turtle: goal merges collinear, overlapping and reversed lines; double lines are fine", () => {
  const setup: TurtleSetup = { target: [seg(0, 0, 0, 100), seg(0, 100, 100, 100)] };
  const check = (lines: ReturnType<typeof seg>[]) => {
    const state = { ...turtle.create(setup), lines };
    return turtle.goal(state, setup, { output: [], variables: {}, steps: 0 });
  };
  assert.deepEqual(check([seg(0, 0, 0, 50), seg(0, 50, 0, 100), seg(0, 100, 100, 100)]), []);
  assert.deepEqual(check([seg(100, 100, 0, 100), seg(0, 100, 0, 0)]), []);
  assert.deepEqual(check([seg(0, 0, 0, 100), seg(0, 0, 0, 100), seg(0, 20, 0, 80), seg(0, 100, 100, 100)]), []);
  assert.deepEqual(check([seg(0, 0, 0, 100.3), seg(0, 100, 100, 100)]), []);
  assert.match(check([seg(0, 0, 0, 100), seg(0, 100, 100, 100), seg(0, 0, 50, 0)])[0], /2 von 2 Linien stimmen. Eine Linie ist zu viel/);
  assert.match(check([seg(0, 0, 0, 100)])[0], /1 von 2 Linien stimmen. Eine Linie fehlt/);
  // dashed lines stay dashed
  assert.equal(mergeSegments([seg(0, 0, 0, 10), seg(0, 20, 0, 30)], false).length, 2);
  // a line that is too short does not match, and the message says so
  assert.match(check([seg(0, 0, 0, 90), seg(0, 100, 100, 100)])[0], /Seiten sind zu kurz/);
  // diagonal merging
  const d = compareFigures([seg(0, 0, 10, 10), seg(10, 10, 30, 30)], [seg(30, 30, 0, 0)], false);
  assert.equal(d.matched, 1);
});

test("turtle: colours are checked when they belong to the task", () => {
  const setup: TurtleSetup = { target: [seg(0, 0, 0, 50, "red")], colours: true };
  const state = { ...turtle.create(setup), lines: [seg(0, 0, 0, 25, "red"), seg(0, 25, 0, 50, "blue")] };
  const errors = turtle.goal(state, setup, { output: [], variables: {}, steps: 0 });
  assert.match(errors[0], /Farbe|stimmen/);
  const right = { ...turtle.create(setup), lines: [seg(0, 0, 0, 25, "red"), seg(0, 25, 0, 50, "red")] };
  assert.deepEqual(turtle.goal(right, setup, { output: [], variables: {}, steps: 0 }), []);
  const shapeOnly = { ...turtle.create(setup), lines: [seg(0, 0, 0, 50, "blue")] };
  assert.match(turtle.goal(shapeOnly, setup, { output: [], variables: {}, steps: 0 })[0], /Form stimmt, aber/);
});

test("turtle: stats report lines and direction", () => {
  const t = task("turtle-quadrat");
  const setup = t.universeSetup as TurtleSetup;
  const state = turtle.create(setup);
  turtle.run(state, "forward", [80], setup);
  turtle.run(state, "turnRight", [90], setup);
  const stats = turtle.stats!(state, setup);
  assert.equal(stats[0].label, "Zielfigur");
  assert.equal(stats[0].value, "25 %");
  assert.equal(stats[1].value, "90°");
});

const ROUNDS = 60;
/** Runs `code` in 60 random rounds and returns the world messages. */
const messagesIn = (id: string, code: string): string[] => {
  const t = task(id);
  return Array.from({ length: ROUNDS }, (_, seed) => {
    const round = instantiateWorld(t, seed * 7919 + 5);
    const evaluation = evaluateProgram(round, fromCode(code, "python", round));
    return evaluation.status === "success" ? "" : evaluation.message;
  });
};
const hexagon = (side: number, turn: string) => `for _ in range(6):\n    forward(${side})\n    ${turn}(60)\n`;

test("turtle: Reihenfolge in den Kapiteln (Quadrat zuerst, Funktionen vor Spirale, Fraktale zuletzt)", () => {
  const ids = turtleTasks.map((t) => t.id);
  assert.equal(ids[0], "turtle-quadrat");
  assert.ok(ids.indexOf("turtle-sechseck") < ids.indexOf("turtle-vielecke"));
  assert.ok(ids.indexOf("turtle-vielecke") < ids.indexOf("turtle-spirale"));
  assert.ok(ids.indexOf("turtle-blume") < ids.indexOf("turtle-koch"));
  assert.equal(ids[ids.length - 1], "turtle-baum-gruen");
  const chapter = (id: string) => task(id).chapterId;
  assert.equal(chapter("turtle-spirale"), "welt-turtle-muster");
  assert.equal(chapter("turtle-vielecke"), "welt-turtle-funktionen");
});

test("turtle: eine gespiegelte Figur bekommt die Meldung, eine richtige bleibt richtig", () => {
  for (const message of messagesIn("turtle-sechseck", hexagon(50, "turn_left")))
    assert.match(message, /Die Figur ist gespiegelt: Links und rechts sind vertauscht\./);
  for (const message of messagesIn("turtle-quadrat", "forward(80)\nturn_left(90)\n".repeat(4)))
    assert.match(message, /gespiegelt/);
  // the correct figure (right turns) is not flagged, in any of the 60 rounds
  assert.deepEqual(messagesIn("turtle-sechseck", hexagon(50, "turn_right")), Array(ROUNDS).fill(""));
  // a plainly different figure is not called mirrored
  for (const message of messagesIn("turtle-sechseck", "for _ in range(6):\n    forward(50)\n    turn_right(90)\n"))
    assert.doesNotMatch(message, /gespiegelt/);
});

test("turtle: gespiegelte Vielecke mit Start in beliebiger Richtung werden erkannt", () => {
  const t = task("turtle-vielecke");
  const mirrored = "def vieleck(n, laenge):\n    for _ in range(n):\n        forward(laenge)\n        turn_left(360 / n)\n\nvieleck(3, 90)\nvieleck(4, 70)\nvieleck(6, 45)\n";
  const right = toCode(t.solution, "python");
  let flagged = 0;
  for (let seed = 0; seed < ROUNDS; seed++) {
    const round = instantiateWorld(t, seed * 7919 + 5);
    assert.equal(evaluateProgram(round, fromCode(right, "python", round)).status, "success");
    const wrong = evaluateProgram(round, fromCode(mirrored, "python", round));
    assert.equal(wrong.status, "error");
    assert.match(wrong.message, /gespiegelt|Fläche verlassen/, `Runde ${seed}: ${wrong.message}`);
    if (/gespiegelt/.test(wrong.message)) flagged++;
  }
  assert.ok(flagged >= ROUNDS * 0.8, `${flagged} von ${ROUNDS} Runden erkannt`);
});

test("turtle: stimmen Linienzahl und Winkel, aber nicht die Längen, sagt die Meldung zu kurz oder zu lang", () => {
  for (const message of messagesIn("turtle-sechseck", hexagon(40, "turn_right")))
    assert.match(message, /Seiten sind zu kurz/);
  for (const message of messagesIn("turtle-sechseck", hexagon(60, "turn_right")))
    assert.match(message, /Seiten sind zu lang/);
  for (const message of messagesIn("turtle-quadrat", "forward(60)\nturn_right(90)\n".repeat(4)))
    assert.match(message, /zu kurz/);
  for (const message of messagesIn("turtle-quadrat", "forward(100)\nturn_right(90)\n".repeat(4)))
    assert.match(message, /zu lang/);
});

test("turtle: Sechseck- und Vieleck-Aufgabe nennen die Drehrichtung", () => {
  assert.match(task("turtle-sechseck").description, /nach rechts/);
  assert.match(task("turtle-vielecke").description, /nach rechts/);
});

test("turtle: Hinweis und Tipps wiederholen sich nicht, der Hinweis der Sechseck-Aufgabe ist eine Frage ohne Zahl", () => {
  const hint = task("turtle-sechseck").hint;
  assert.match(hint, /\?$/);
  assert.doesNotMatch(hint, /\d/);
  for (const t of turtleTasks) assert.ok(!t.tips!.includes(t.hint), t.id);
});

test("turtle: die Spiralen-Frage prüft den Wert der Variablen und wird nicht vom Tipp beantwortet", () => {
  const check = task("turtle-spirale").check!;
  assert.match(check.prompt, /nach dem dritten Durchlauf/);
  assert.match(check.options.find((o) => o.id === check.correct)!.label, /^28,/);
  for (const text of [task("turtle-spirale").hint, ...task("turtle-spirale").tips!])
    assert.doesNotMatch(text, /28/);
});

test("turtle: Zaun und Platz-Sensor begrenzen die Bewegung vorhersagbar", () => {
  const setup: TurtleSetup = {
    target: [],
    fence: 100,
    start: { x: 0, y: 90, heading: 0 },
  };
  const state = turtle.create(setup);
  assert.equal(turtle.ask(state, "roomFor", [10], setup), true);
  assert.equal(turtle.ask(state, "roomFor", [11], setup), false);
  assert.throws(() => turtle.ask(state, "roomFor", [-1], setup), /ab 0/);
  assert.match(
    (() => {
      try {
        turtle.run(state, "forward", [101], setup);
      } catch (error) {
        return (error as Error).message;
      }
      return "";
    })(),
    /Zaun/,
  );
  assert.equal(turtle.run(state, "forward", [10], setup).includes("gegangen"), true);
  assert.equal(turtle.ask(state, "roomFor", [0], setup), true);
  const noFence: TurtleSetup = { target: [], start: { x: 0, y: 0, heading: 0 } };
  const free = turtle.create(noFence);
  assert.equal(turtle.ask(free, "roomFor", [200], noFence), true);
  assert.equal(turtle.ask(free, "roomFor", [201], noFence), false);
  assert.throws(() => turtle.create({ target: [], fence: 0 }), /Zaun/);
  assert.throws(() => turtle.create({ target: [], fence: 201 }), /Zaun/);
});
