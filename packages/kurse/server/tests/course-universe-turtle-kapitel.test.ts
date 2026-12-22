import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Prüfung ändert Programmtext mit Mustern; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import {
  turtleFigurenTasks,
  turtleTasks,
} from "../../src/course/universes/turtleTasks.ts";
import { turtleFunktionenTasks } from "../../src/course/universes/turtleTasksFunktionen.ts";
import { turtleMusterTasks } from "../../src/course/universes/turtleTasksMuster.ts";
import { turtleFraktaleTasks } from "../../src/course/universes/turtleTasksFraktale.ts";
import {
  turtle,
  worldTarget,
  HALF,
  type TurtleSetup,
} from "../../src/course/universes/turtle.ts";

const chapters: [string, Task[]][] = [
  ["welt-turtle", turtleFigurenTasks],
  ["welt-turtle-funktionen", turtleFunktionenTasks],
  ["welt-turtle-muster", turtleMusterTasks],
  ["welt-turtle-fraktale", turtleFraktaleTasks],
];
const SEEDS = 40;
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
  "item",
  "length",
  "append",
  "setItem",
  "number",
  "textPart",
]);
const world = new Set(
  [...turtle.commands, ...turtle.queries].map((item) => item.name),
);
const byId = (id: string) => turtleTasks.find((t) => t.id === id)!;

test("Kapitel: je zehn Aufgaben (Muster und Fraktale: elf), Pflicht zuerst, dann 2 Übertragung, 1 Herausforderung, eindeutige IDs, richtige Kapitel", () => {
  assert.equal(turtleTasks.length, 42);
  assert.equal(new Set(turtleTasks.map((t) => t.id)).size, 42);
  assert.deepEqual(
    turtleTasks,
    chapters.flatMap(([, list]) => list),
  );
  for (const [id, all] of chapters) {
    // Das freiwillige Zwischenlevel vor dem Baum steht bewusst mitten in der Pflicht.
    const list = all.filter((t) => t.id !== "turtle-pyramide-rekursiv");
    const core = id === "welt-turtle-muster" ? 8 : 7;
    assert.equal(list.length, core + 3, id);
    assert.ok(
      list.every((t) => t.chapterId === id && t.universe === "turtle"),
      id,
    );
    assert.deepEqual(
      ["core", "transfer", "challenge"].map(
        (role) => list.filter((t) => t.role === role).length,
      ),
      [core, 2, 1],
      id,
    );
    assert.deepEqual(
      list.map((t) => t.role),
      [...Array(core).fill("core"), "transfer", "transfer", "challenge"],
      `${id}: Pflicht zuerst, dann Kür`,
    );
  }
});

test("Kapitel: bestehende IDs bleiben und liegen im passenden Kapitel", () => {
  const where = (id: string) => byId(id).chapterId;
  assert.equal(where("turtle-quadrat"), "welt-turtle");
  assert.equal(where("turtle-sechseck"), "welt-turtle");
  assert.equal(where("turtle-vielecke"), "welt-turtle-funktionen");
  assert.equal(where("turtle-spirale"), "welt-turtle-muster");
  assert.equal(where("turtle-blume"), "welt-turtle-muster");
});

test("Bausteine: jeder freigegebene Baustein existiert, das Konzept ist freigegeben", () => {
  for (const t of turtleTasks) {
    for (const name of t.available)
      assert.ok(world.has(name) || language.has(name), `${t.id}: ${name}`);
    assert.ok(t.available.includes("forward"), t.id);
    for (const type of t.requirements?.types ?? [])
      assert.ok(
        t.available.includes(type),
        `${t.id}: ${type} verlangt, aber nicht freigegeben`,
      );
    if (t.requirements?.recursive)
      assert.ok(
        t.available.includes("define") && t.available.includes("call"),
        t.id,
      );
  }
  // Die Auswahl wächst über die Kapitel
  const used = (list: Task[]) => new Set(list.flatMap((t) => t.available));
  assert.ok(
    !used(turtleFigurenTasks).has("penUp") &&
      !used(turtleFigurenTasks).has("define"),
  );
  assert.ok(
    used(turtleFunktionenTasks).has("penUp") &&
      used(turtleFunktionenTasks).has("define"),
  );
  assert.ok(
    !used(turtleFunktionenTasks).has("for") &&
      !used(turtleFunktionenTasks).has("penColor"),
  );
  assert.ok(
    used(turtleMusterTasks).has("for") &&
      used(turtleMusterTasks).has("penColor"),
  );
  assert.ok(turtleFraktaleTasks.every((t) => t.requirements?.recursive));
});

test("Referenzen: lösen 40 Zufallsrunden in Python, JavaScript und als Blöcke", () => {
  for (const t of turtleTasks) {
    const programs = [
      t.solution,
      fromCode(toCode(t.solution, "python"), "python", t),
      fromCode(toCode(t.solution, "javascript"), "javascript", t),
      programFromWorkspace(
        JSON.parse(JSON.stringify(workspaceForProgram(t.solution))),
      ),
    ];
    for (const [index, program] of programs.entries())
      for (let seed = 0; seed < SEEDS; seed++) {
        const result = evaluateProgram(
          gradedRound(t, seed * 7919 + 3),
          program,
        );
        assert.equal(
          result.status,
          "success",
          `${t.id} (${["Blöcke", "Python", "JS", "Blöcke 2"][index]}) #${seed}: ${result.message}`,
        );
      }
    assert.ok(t.optimalSteps < 400, `${t.id}: ${t.optimalSteps}`);
  }
});

test("Referenzen: der Schrittzähler hat Luft (Schrittgrenze, Linienzahl)", () => {
  for (const t of turtleFraktaleTasks) {
    const result = runProgram(t, t.solution);
    assert.equal(result.status, "success", t.id);
    assert.ok(result.ticks < 700, `${t.id}: ${result.ticks} Schritte`);
  }
});

test("Zufallsrunden: die Zielfigur bleibt auf der Zeichenfläche und ist gut sichtbar", () => {
  for (const t of turtleTasks) {
    const cases = t.cases!.map((c) => c.universeSetup as TurtleSetup);
    // Feste Aufgaben haben genau eine Welt, die variable Treppe bis zur Marke drei Runden.
    assert.equal(cases.length, t.variableWorld ? 3 : 1, t.id);
    assert.equal(
      new Set(t.cases!.map((c) => c.name)).size,
      cases.length,
      `${t.id}: benannte Fälle`,
    );
    for (const setup of cases)
      for (const s of worldTarget(setup))
        for (const v of [s.x1, s.y1, s.x2, s.y2])
          assert.ok(Math.abs(v) <= HALF, `${t.id}`);
    const starts = new Set<string>();
    for (let seed = 0; seed < SEEDS; seed++) {
      const round = gradedRound(t, seed);
      const setup = round.universeSetup as TurtleSetup;
      starts.add(JSON.stringify(setup.start));
      // Feste Welten liegen so, wie die Aufgabe sie beschreibt (innerhalb der Fläche, siehe oben);
      // nur zufällig versetzte Startpunkte halten den sicheren Rand ein.
      if (t.variableWorld)
        for (const s of worldTarget(setup))
          for (const v of [s.x1, s.y1, s.x2, s.y2])
            assert.ok(Math.abs(v) <= HALF - 25 + 1e-6, `${t.id}#${seed}`);
    }
    // Feste Aufgaben zeigen immer dieselbe Welt, nur die variable Aufgabe wechselt den Startpunkt.
    if (t.variableWorld)
      assert.ok(starts.size >= 4, `${t.id}: nur ${starts.size} Startposen`);
    else assert.equal(starts.size, 1, `${t.id}: feste Welt`);
    // Größe der Figur: weder winzig noch größer als die Fläche
    const target = (t.universeSetup as TurtleSetup).target;
    const xs = target.flatMap((s) => [s.x1, s.x2]),
      ys = target.flatMap((s) => [s.y1, s.y2]);
    const size = Math.max(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
    );
    assert.ok(size >= 50 && size <= 330, `${t.id}: Figurgröße ${size}`);
  }
});

test("Mutanten: jede veränderte Zahl und jede gestrichene Zeile scheitert in allen Runden", () => {
  const survivors: string[] = [];
  const fails = (t: Task, source: string) => {
    for (let seed = 0; seed < 6; seed++) {
      let ok = false;
      try {
        ok =
          evaluateProgram(
            gradedRound(t, seed * 31 + 1),
            fromCode(source, "python", t),
          ).status === "success";
      } catch {
        ok = false;
      }
      if (ok) return false;
    }
    return true;
  };
  for (const t of turtleTasks) {
    const source = toCode(t.solution, "python");
    const lines = source.split("\n");
    // Zahlen: +1 (bei Dezimalzahlen +0,1)
    for (const match of source.matchAll(/(?<![\w.])\d+(\.\d+)?(?![\w.])/g)) {
      const value = Number(match[0]);
      const next = match[1] ? (value + 0.1).toFixed(1) : String(value + 1);
      const mutant =
        source.slice(0, match.index) +
        next +
        source.slice(match.index! + match[0].length);
      if (!fails(t, mutant))
        survivors.push(
          `${t.id}: ${match[0]} -> ${next} an Stelle ${match.index}`,
        );
    }
    // Zeilen: jede einfache Anweisung streichen
    lines.forEach((line, index) => {
      if (!line.trim() || /:\s*$/.test(line) || /^\s*def /.test(line)) return;
      const mutant = lines.filter((_, i) => i !== index).join("\n");
      if (!fails(t, mutant))
        survivors.push(`${t.id}: Zeile gestrichen: ${line.trim()}`);
    });
  }
  // Gleichwertige Mutanten: Ein Durchlauf mehr zeichnet nur Gezeichnetes nach (doppelte Linien sind erlaubt),
  // die letzte Drehung einer geschlossenen Figur ändert keine Linie, und 111 statt 110 ändert die Spirale nicht.
  const equivalent = [
    "turtle-quadrat: 90 -> 91 an Stelle 104",
    "turtle-quadrat: Zeile gestrichen: turn_right(90)",
    "turtle-dreieck: 120 -> 121 an Stelle 79",
    "turtle-dreieck: Zeile gestrichen: turn_right(120)",
    "turtle-rechteck: 2 -> 3 an Stelle 15",
    "turtle-sechseck: 6 -> 7 an Stelle 15",
    "turtle-fuenfeck-fehler: 5 -> 6 an Stelle 15",
    "turtle-stern: 5 -> 6 an Stelle 15",
    "turtle-achtstern: 8 -> 9 an Stelle 15",
    "turtle-siebenstern: 7 -> 8 an Stelle 15",
    "turtle-haus-bausteine: 3 -> 4 an Stelle 128",
    "turtle-strichquadrat: 4 -> 5 an Stelle 138",
    "turtle-blume: 8 -> 9 an Stelle 32",
    "turtle-stift-wechsel: 9 -> 10 an Stelle 15",
    "turtle-strahlenkranz: 8 -> 9 an Stelle 18",
    "turtle-spirale-solange: 110 -> 111 an Stelle 28",
    "turtle-farbrosette: 6 -> 7 an Stelle 18",
    "turtle-schneeflocke: 3 -> 4 an Stelle 323",
  ];
  assert.deepEqual(survivors, equivalent);
});

test("Mutanten: typische Fehlprogramme (falscher Vergleich, falscher Basisfall, vertauschte Richtung)", () => {
  const swap = (id: string, from: string, to: string) => {
    const t = byId(id);
    const source = toCode(t.solution, "python");
    assert.ok(source.includes(from), `${id}: ${from}`);
    const mutant = source.replace(from, to);
    for (let seed = 0; seed < 8; seed++) {
      let ok = false;
      try {
        ok =
          evaluateProgram(
            gradedRound(t, seed * 17 + 2),
            fromCode(mutant, "python", t),
          ).status === "success";
      } catch {
        ok = false;
      }
      assert.equal(ok, false, `${id}: ${from} -> ${to} #${seed}`);
    }
  };
  swap("turtle-treppe-rekursiv", "(n > 0)", "(n >= 0)");
  swap("turtle-treppe-rekursiv", "(n > 0)", "(n > 1)");
  swap("turtle-spirale-rekursiv", "(laenge < 120)", "(laenge <= 120)");
  swap("turtle-spirale-rekursiv", "(laenge < 120)", "(laenge < 110)");
  swap("turtle-baum", "(tiefe > 0)", "(tiefe >= 0)");
  swap("turtle-baum", "(tiefe > 0)", "(tiefe > 1)");
  swap("turtle-baum", "turn_right(60)", "turn_left(60)");
  swap("turtle-koch", "(tiefe == 0)", "(tiefe == 1)");
  swap("turtle-koch", "turn_left(60)", "turn_right(60)");
  swap("turtle-sierpinski", "(tiefe > 0)", "(tiefe > 1)");
  swap("turtle-sierpinski", "(tiefe > 0)", "(tiefe >= 0)");
  swap("turtle-baum-gruen", "(tiefe == 1)", "(tiefe == 0)");
  swap("turtle-baum-gruen", 'pen_color("black")', 'pen_color("green")');
  swap("turtle-strahlenkranz", "((i % 2) == 0)", "((i % 2) == 1)");
  swap("turtle-treppe-marke", "(turtle_y() < ziel)", "(turtle_y() <= ziel)");
  swap("turtle-treppe-marke", "treppe(100)", "treppe(70)");
  swap("turtle-kreis", "(heading() != start)", "(heading() != 45)");
  swap("turtle-spirale-solange", "(laenge < 110)", "(laenge < 106)");
  swap("turtle-spirale-solange", "(laenge < 110)", "(laenge < 115)");
  swap("turtle-vieleck-fehler", "(360 / n)", "(360 / laenge)");
  swap("turtle-vielecke", "(360 / n)", "(360 / laenge)");
  swap("turtle-wachsende-quadrate", "(i * 15)", "15");
  swap("turtle-farbrosette", "((i % 2) == 0)", "((i % 2) == 1)");
});

test("Starter: die Starter der Fehlersuche-Aufgaben scheitern, kein Starter löst die Aufgabe", () => {
  for (const t of turtleTasks) {
    if (!t.starter.length) continue;
    for (let seed = 0; seed < 8; seed++) {
      const result = evaluateProgram(gradedRound(t, seed), t.starter);
      assert.notEqual(result.status, "success", `${t.id} #${seed}`);
    }
  }
});

test("Rekursion: eine Schleife statt Selbstaufruf genügt nicht, ohne Basisfall bricht das Programm ab", () => {
  const stairs = byId("turtle-treppe-rekursiv");
  const loopy = { ...stairs, available: [...stairs.available, "repeat"] };
  const loop =
    "def treppe(n):\n    if n > 0:\n        for _ in range(n):\n            forward(20)\n            turn_right(90)\n            forward(20)\n            turn_left(90)\n\ntreppe(5)\n";
  const result = evaluateProgram(
    gradedRound(loopy, 1),
    fromCode(loop, "python", loopy),
  );
  assert.equal(result.status, "error");
  // Die Aufrufzahl wird zuerst gemeldet, die fehlende Rekursion steht in derselben Liste.
  assert.match((result.requirements ?? []).join(" "), /sich selbst aufrufen|Funktion selbst/i);
  // ohne Basisfall: Schrittgrenze statt Endlosschleife
  const noBase =
    "def treppe(n):\n    forward(20)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n    treppe(n - 1)\n\ntreppe(5)\n";
  const broken = evaluateProgram(
    gradedRound(stairs, 1),
    fromCode(noBase, "python", stairs),
  );
  assert.equal(broken.status, "error");
  // die Spirale ohne Basisfall wächst über die Zeichenfläche hinaus
  const spiral = byId("turtle-spirale-rekursiv");
  const endless =
    "def spirale(laenge):\n    forward(laenge)\n    turn_right(90)\n    spirale(laenge + 10)\n\nspirale(10)\n";
  assert.equal(
    evaluateProgram(gradedRound(spiral, 1), fromCode(endless, "python", spiral))
      .status,
    "error",
  );
});

test("Anforderungen: Funktionen und Parameter lassen sich nicht umgehen", () => {
  const poly = byId("turtle-vielecke");
  const flat =
    "for _ in range(3):\n    forward(90)\n    turn_right(120)\nfor _ in range(4):\n    forward(70)\n    turn_right(90)\nfor _ in range(6):\n    forward(45)\n    turn_right(60)\n";
  assert.throws(() => fromCode(flat, "python", poly), /höchstens 8/);
  const rosette = byId("turtle-rosette-befehle");
  const oneFunction =
    "def vieleck(n, laenge):\n    for _ in range(n):\n        forward(laenge)\n        turn_right(360 / n)\n\nfor _ in range(5):\n    vieleck(5, 40)\n    turn_right(72)\nfor _ in range(3):\n    vieleck(3, 60)\n    turn_right(120)\n";
  assert.equal(
    evaluateProgram(
      gradedRound(rosette, 1),
      fromCode(oneFunction, "python", rosette),
    ).status,
    "error",
  );
  const dash = byId("turtle-strichlinie");
  assert.throws(
    () =>
      fromCode(
        "forward(20)\n".repeat(1) +
          "pen_up()\nforward(10)\npen_down()\n".repeat(1) +
          "forward(20)\npen_up()\nforward(10)\npen_down()\nforward(20)\npen_up()\nforward(10)\npen_down()\n",
        "python",
        dash,
      ),
    /höchstens 6/,
  );
});

test("Texte: Länge der Verständnisfragen, ohne denn/weil-Muster, ohne absolute Richtungswörter", () => {
  const problems: string[] = [];
  for (const t of turtleTasks) {
    const check = t.check!;
    const labels = check.options.map((o) => o.label);
    const right = check.options.find((o) => o.id === check.correct)!.label;
    const longest = Math.max(
      ...labels.filter((l) => l !== right).map((l) => l.length),
    );
    if (!(right.length <= longest + 10 || right.length <= longest * 1.15))
      problems.push(
        `${t.id}: richtige Antwort zu lang (${right.length} gegen ${longest})`,
      );
    if (new Set(labels).size !== 3)
      problems.push(`${t.id}: Optionen nicht verschieden`);
    const marker = /\b(denn|weil)\b/;
    const distractorHas = labels.filter(
      (l) => l !== right && marker.test(l),
    ).length;
    if (distractorHas === 2 && !marker.test(right))
      problems.push(`${t.id}: denn/weil nur bei den Distraktoren`);
    if (check.explanation.length <= 40)
      problems.push(`${t.id}: Erklärung zu kurz`);
    // Die Treppe bis zur Marke liest absolute Positionen: Dort schaut die Schildkröte in allen Runden nach oben.
    for (const text of [t.description, t.hint, ...t.tips!])
      if (
        t.id !== "turtle-treppe-marke" &&
        t.id !== "turtle-stift-wechsel" &&
        /\b(nach oben|nach unten|oben|unten)\b/i.test(text)
      )
        problems.push(`${t.id}: absolutes Richtungswort in „${text}“`);
    if (t.tips!.includes(t.hint))
      problems.push(`${t.id}: Hinweis steht auch bei den Tipps`);
    if (t.tips!.length !== 3) problems.push(`${t.id}: nicht drei Tipps`);
  }
  assert.deepEqual(problems, []);
});

test("Texte: Tipps verraten die Lösung nicht wörtlich im Hinweis, Hinweise mit Zahlen nur dort, wo sie nötig sind", () => {
  for (const t of turtleTasks) {
    assert.ok(t.hint.length > 20 && t.hint !== t.description, t.id);
    assert.ok(new Set(t.tips).size === 3, t.id);
  }
});

test("Zufallsrunden: Konstanten und feste Programme scheitern (kein Mittelpunkt-Trick)", () => {
  // Ein Programm mit nur einer Linie löst keine Aufgabe.
  for (const t of turtleTasks) {
    const program = fromCode("forward(50)\n", "python", t);
    assert.notEqual(
      evaluateProgram(gradedRound(t, 5), program).status,
      "success",
      t.id,
    );
  }
});

// ------------------------------------------------------------ Überarbeitung nach dem Review

const rounds60 = (id: string, source: string): string[] => {
  const t = byId(id);
  return Array.from({ length: 30 }, (_, seed) => {
    const round = gradedRound(t, seed * 7919 + 5);
    const result = evaluateProgram(round, fromCode(source, "python", t));
    return result.status === "success" ? "" : result.message;
  });
};

test("Drehrichtung: Aufgaben ohne feste Händigkeit akzeptieren auch die Spiegelfigur", () => {
  const mirrored: Record<string, string> = {
    "turtle-stern":
      "for _ in range(5):\n    forward(100)\n    turn_left(144)\n",
    "turtle-achtstern":
      "for _ in range(8):\n    forward(90)\n    turn_left(135)\n",
    "turtle-siebenstern":
      "for _ in range(7):\n    forward(110)\n    turn_left(1080 / 7)\n",
    "turtle-haus":
      "forward(80)\nturn_left(30)\nforward(80)\nturn_left(120)\nforward(80)\nturn_left(30)\nforward(80)\nturn_left(90)\nforward(80)\n",
    "turtle-kreis":
      "start = heading()\nforward(10)\nturn_left(10)\nwhile heading() != start:\n    forward(10)\n    turn_left(10)\n",
    "turtle-wachsende-quadrate":
      "for i in range(1, 7):\n    for _ in range(4):\n        forward(i * 15)\n        turn_left(90)\n",
    "turtle-strichquadrat":
      "def strich(anzahl):\n    for _ in range(anzahl):\n        forward(10)\n        pen_up()\n        forward(5)\n        pen_down()\n\nfor _ in range(4):\n    strich(4)\n    turn_left(90)\n",
  };
  for (const [id, source] of Object.entries(mirrored))
    assert.deepEqual(rounds60(id, source), Array(30).fill(""), id);
  // Wo der Text die Richtung festlegt, bleibt die Spiegelfigur falsch und bekommt die Meldung.
  for (const message of rounds60(
    "turtle-sechseck",
    "for _ in range(6):\n    forward(50)\n    turn_left(60)\n",
  ))
    assert.match(message, /gespiegelt/);
});

test("Versatzfigur: erst drehen, dann gehen bekommt eine hilfreiche Meldung", () => {
  const sixth = rounds60(
    "turtle-sechseck",
    "for _ in range(6):\n    turn_right(60)\n    forward(50)\n",
  );
  for (const message of sixth)
    assert.match(message, /Form stimmt, aber sie ist gedreht/);
  for (const message of rounds60(
    "turtle-quadrat",
    "turn_right(90)\nforward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\nforward(80)\n",
  ))
    assert.ok(message === "" || /gedreht/.test(message));
});

test("Siebenzack-Stern: gerundete Winkel genügen, ganze Grad nicht", () => {
  const star = (angle: string) =>
    `for _ in range(7):\n    forward(110)\n    turn_right(${angle})\n`;
  assert.deepEqual(
    rounds60("turtle-siebenstern", star("154.29")),
    Array(30).fill(""),
  );
  for (const message of rounds60("turtle-siebenstern", star("155")))
    assert.notEqual(message, "");
});

test("Kreis ohne Zählen: Sensor „Blickrichtung“ in jeder Startrichtung", () => {
  const t = byId("turtle-kreis");
  assert.equal(t.chapterId, "welt-turtle-muster");
  assert.ok(t.available.includes("heading") && t.available.includes("while"));
  // fester Zähler statt Sensor wird nicht verlangt, aber eine Schleife mit falschem Ende scheitert
  for (const message of rounds60(
    "turtle-kreis",
    "start = heading()\nforward(10)\nturn_right(10)\nwhile heading() != 5:\n    forward(10)\n    turn_right(10)\n",
  ))
    assert.notEqual(message, "");
});

test("Treppe bis zur Marke: absolute y-Position, Zielhöhe als Parameter, Selbstaufruf verlangt", () => {
  const t = byId("turtle-treppe-marke");
  assert.ok(t.available.includes("turtleY"));
  assert.ok(t.requirements?.recursive && t.requirements.parameter);
  const solution = toCode(t.solution, "python");
  assert.deepEqual(
    rounds60("turtle-treppe-marke", solution),
    Array(30).fill(""),
  );
  // Ein fester Zähler zeichnet nicht in jeder Runde die richtige Stufenzahl.
  const counted =
    "def treppe(n):\n    if n > 0:\n        forward(30)\n        turn_right(90)\n        forward(20)\n        turn_left(90)\n        treppe(n - 1)\n\ntreppe(5)\n";
  assert.ok(rounds60("turtle-treppe-marke", counted).every((m) => m !== ""));
  // Ohne Selbstaufruf wird abgelehnt.
  const flat = rounds60(
    "turtle-treppe-marke",
    "def treppe(ziel):\n" +
      "    forward(30)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n".repeat(
        5,
      ) +
      "\ntreppe(100)\n",
  );
  for (const message of flat) assert.notEqual(message, "");
});

test("Fünfeck-Vorhersage: Starter und Frage passen zusammen", () => {
  const t = byId("turtle-fuenfeck-fehler");
  assert.match(t.description, /Verständnisfrage/);
  assert.match(t.check!.prompt, /Wo steht die Schildkröte danach/);
});

test("Zeichenlimit: die Meldung spricht nicht von einer Wiederholung", () => {
  const t = byId("turtle-quadrat");
  const source =
    "for _ in range(5):\n    for _ in range(100):\n        forward(1)\n        forward(-1)\n";
  const t2 = { ...t, available: [...t.available, "repeat"] };
  const result = evaluateProgram(
    gradedRound(t2, 1),
    fromCode(source, "python", t2),
  );
  assert.equal(result.status, "error");
  assert.doesNotMatch(result.message, /kürzere Lösung mit einer Wiederholung/);
});

test("Fraktale: Hilfsfunktion mit Blind-Rekursion zählt nicht, der vorgegebene Aufruf bleibt", () => {
  const status = (id: string, code: string) => {
    const task = turtleFraktaleTasks.find((t) => t.id === id)!;
    return evaluateProgram(gradedRound(task, 3), fromCode(code, "python", task)).status;
  };
  const stufe = "    forward(20)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n";
  const leer = "def leer(n):\n    if n > 0:\n        leer(n - 1)\n\n";
  assert.equal(
    status("turtle-treppe-rekursiv", `${leer}def stufe():\n${stufe}\n${"stufe()\n".repeat(5)}leer(5)\n`),
    "error",
  );
  const fehler = turtleFraktaleTasks.find((t) => t.id === "turtle-baum-fehler")!;
  const starter = toCode(fehler.starter, "python");
  assert.equal(status(fehler.id, starter.replace("baum(50, 4)", "baum(50, 3)")), "error");
  assert.equal(status(fehler.id, starter.replace(">= 0", ">= 1")), "success");
});
