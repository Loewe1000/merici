import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import {
  raketeAusweichenTasks,
  raketeFlugTasks,
} from "../../src/course/universes/raketeTasks.ts";
import { rakete, type RaketeSetup, type RaketeState } from "../../src/course/universes/rakete.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

/** Beide Flugkapitel: Kurs durchs Asteroidenfeld und Sensoren und Ausweichmanöver. */
const raketeTasks = [...raketeFlugTasks, ...raketeAusweichenTasks];
const byId = (id: string): Task => raketeTasks.find((task) => task.id === id)!;
const setupOf = (task: Task) => task.universeSetup as RaketeSetup;
const verdict = (task: Task, source: string) => {
  const evaluation = evaluateProgram(task, fromCode(source, "python", task));
  return evaluation;
};

test("die Flugkapitel haben je zehn Aufgaben mit steigender Schwierigkeit und kurzen Texten", () => {
  assert.equal(raketeTasks.length, 20);
  for (const [chapter, group] of [
    ["welt-rakete", raketeFlugTasks],
    ["welt-rakete-ausweichen", raketeAusweichenTasks],
  ] as const) {
    group.forEach((task, i) => {
      if (i > 0) assert.ok(task.difficulty >= group[i - 1].difficulty, task.id);
      assert.equal(task.chapterId, chapter);
      assert.equal(
        task.role,
        i === 9
          ? "challenge"
          : i >= (chapter === "welt-rakete-ausweichen" ? 8 : 7)
            ? "transfer"
            : "core",
        task.id,
      );
      assert.ok(task.id.startsWith("rakete-"));
      assert.equal(new Set(task.tips).size, 3);
      assert.ok(
        task.description.length >= 16 && task.description.length <= 620,
        task.id,
      );
      // Feste Welten haben genau eine Runde; variable Welten bringen mehrere Fälle mit.
      assert.ok(
        (task.cases?.length ?? 0) >= (task.variableWorld ? 2 : 1) &&
          (task.cases?.length ?? 0) <= 8,
        task.id,
      );
      assert.equal(new Set(task.check!.options.map((o) => o.label)).size, 3);
    });
  }
});

test("Kapitel 1 kommt ohne Sensoren, Bedingungen und Variablen aus", () => {
  for (const task of raketeFlugTasks) {
    const banned = task.available.filter((name) =>
      /^(asteroid|lane|rowsLeft|stationLane|docked|if|while|set|change|logic|math)/.test(
        name,
      ),
    );
    assert.deepEqual(banned, [], task.id);
  }
});

test("jede Referenzlösung löst alle Runden: Blöcke, Python, JavaScript, Blockly", () => {
  for (const task of raketeTasks) {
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

test("über 150 Seeds bleibt die Referenzlösung erfolgreich und unter dem Schrittlimit", () => {
  for (const task of raketeTasks)
    for (let seed = 0; seed < 150; seed++) {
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

test("Zufallsrunden sind verschieden und folgen den Regeln ihrer Aufgabe", () => {
  for (const id of [
    "rakete-ausweichen",
    "rakete-zurueck-zur-station",
    "rakete-spur-merken",
    "rakete-funkpeilung",
  ]) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; seed++)
      seen.add(JSON.stringify(setupOf(instantiateWorld(byId(id), seed))));
    assert.ok(
      seen.size >=
        (id === "rakete-spur-merken"
          ? 12
          : id === "rakete-ausweichen"
            ? 30
            : 20),
      id,
    );
  }
  const lengths = new Set<number>();
  const stations = new Set<number>();
  for (let seed = 0; seed < 80; seed++) {
    const back = setupOf(
      instantiateWorld(byId("rakete-zurueck-zur-station"), seed),
    );
    lengths.add(back.field.length);
    assert.ok(back.field.length >= 11 && back.field.length <= 19);
    assert.equal(back.station, 2);
    assert.ok(back.field.some((line) => line[2] === "#"));
    const radio = setupOf(instantiateWorld(byId("rakete-funkpeilung"), seed));
    stations.add(radio.station!);
    assert.equal(radio.field[0], ".......");
    assert.equal(radio.field[radio.field.length - 1], ".......");
  }
  assert.ok(lengths.size >= 6);
  assert.ok(stations.size >= 5);
});

test("Zurück auf Kurs: die falsche Reihenfolge (erst Asteroid, dann Spur) scheitert in jeder Zufallsrunde", () => {
  const task = byId("rakete-zurueck-zur-station");
  const wrong =
    "while not docked():\n    if asteroid_ahead():\n        steer_right()\n    else:\n        if lane() > 2:\n            steer_left()\n        else:\n            fly()\n";
  for (let seed = 0; seed < 40; seed++) {
    const round = instantiateWorld(task, seed);
    const evaluation = evaluateProgram(
      { ...round, requirements: undefined },
      fromCode(wrong, "python", round),
    );
    assert.equal(evaluation.status, "error", `Seed ${seed}`);
  }
  for (const item of task.cases!.keys()) {
    const evaluation = evaluateProgram(
      { ...task, requirements: undefined, cases: [task.cases![item]] },
      fromCode(wrong, "python", task),
    );
    assert.equal(evaluation.status, "error", `Runde ${item}`);
  }
});

test("typische falsche Programme scheitern mit sinnvoller Meldung", () => {
  const wrong: Record<string, [string, RegExp][]> = {
    "rakete-kurs-planen": [
      ["fly()\nfly()\nfly()\n", /Zusammenstoß/],
      [
        "fly()\nsteer_right()\nfly()\nsteer_left()\n",
        /noch nicht erreicht|Reihe/,
      ],
    ],
    "rakete-sternenzickzack": [
      ["for _ in range(10):\n    fly()\n", /Sternen|Zusammenstoß/],
      [
        "for _ in range(5):\n    steer_left()\n    steer_right()\n",
        /Sternen|Zusammenstoß/,
      ],
    ],
    "rakete-ausweichen": [
      [
        "for _ in range(14):\n    if asteroid_ahead():\n        fly()\n    else:\n        fly()\n",
        /Zusammenstoß/,
      ],
      [
        "for _ in range(14):\n    if asteroid_ahead():\n        steer_right()\n    else:\n        steer_right()\n",
        /Korridor|Zusammenstoß/,
      ],
    ],
    "rakete-zurueck-zur-station": [
      [
        "while not docked():\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
        /Korridor|Vorbeigeflogen|Zusammenstoß/,
      ],
    ],
    "rakete-spur-merken": [
      ["while not docked():\n    fly()\n", /Vorbeigeflogen|angedockt/],
    ],
    "rakete-funkpeilung": [
      [
        "while not docked():\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
        /Zusammenstoß|Vorbeigeflogen|Korridor/,
      ],
    ],
  };
  for (const [id, programs] of Object.entries(wrong)) {
    const task = byId(id);
    for (const [source, message] of programs) {
      const evaluation = verdict(task, source);
      assert.equal(evaluation.status, "error", `${id}: ${source}`);
      assert.match(evaluation.message, message, `${id}: ${evaluation.message}`);
    }
  }
});

test("Weltmechanik: jeder Befehl steigt eine Reihe, Rand, Asteroid, Sterne, Andocken", () => {
  // Reihe 3 (Station) bis Reihe 0 (Start), Rakete startet in Spur 0.
  const setup: RaketeSetup = {
    field: ["...", ".*.", ".#.", "..."],
    lane: 0,
    station: 1,
    stars: "all",
  };
  const goal = (s: ReturnType<typeof rakete.create>) =>
    rakete.goal(s, setup, { output: [], variables: {}, steps: 0 });
  const state = rakete.create(setup);
  assert.equal(rakete.ask(state, "rowsLeft", [], setup), 3);
  assert.equal(
    rakete.ask(state, "asteroidLeft", [], setup),
    true,
    "Rand zählt als blockiert",
  );
  assert.equal(
    rakete.ask(state, "asteroidRight", [], setup),
    true,
    "Asteroid in Reihe 1, Spur 1",
  );
  assert.equal(rakete.ask(state, "asteroidAhead", [], setup), false);
  assert.throws(() => rakete.run(state, "steerLeft", [], setup), /Korridor/);
  assert.throws(
    () => rakete.run(state, "steerRight", [], setup),
    /Zusammenstoß/,
  );
  assert.equal(state.row, 0, "ein gescheiterter Befehl ändert nichts");
  rakete.run(state, "fly", [], setup);
  assert.deepEqual([state.row, state.lane], [1, 0]);
  assert.equal(rakete.ask(state, "asteroidAhead", [], setup), false);
  assert.equal(rakete.ask(state, "asteroidRight", [], setup), false);
  rakete.run(state, "steerRight", [], setup);
  assert.equal(state.stars, 1);
  assert.deepEqual(goal(state), [
    `Die Rakete hat die Station noch nicht erreicht. Es fehlt noch 1 Reihe.`,
  ]);
  const miss = rakete.create({ ...setup, field: ["...", "...", "...", "..."] });
  rakete.run(miss, "fly", [], setup);
  rakete.run(miss, "fly", [], setup);
  assert.throws(
    () => rakete.run(miss, "fly", [], setup),
    /Station liegt in Spur 1/,
  );
  assert.equal(miss.docked, false);

  // Sterne einsammeln, andocken, danach keine Befehle mehr.
  rakete.run(state, "fly", [], setup);
  assert.equal(state.docked, true);
  assert.equal(rakete.ask(state, "docked", [], setup), true);
  assert.throws(() => rakete.run(state, "fly", [], setup), /angedockt/);
  assert.deepEqual(goal(state), []);
  assert.deepEqual(
    rakete.stats!(state, setup).map((item) => item.value),
    ["1", "1", "0"],
  );
});

test("fehlende Sterne werden gemeldet, ohne Station zählt jede Spur", () => {
  const setup: RaketeSetup = {
    field: ["...", "*..", "..."],
    lane: 1,
    stars: 1,
  };
  const goal = (s: ReturnType<typeof rakete.create>) =>
    rakete.goal(s, setup, { output: [], variables: {}, steps: 0 });
  const good = rakete.create(setup);
  rakete.run(good, "steerLeft", [], setup);
  rakete.run(good, "steerRight", [], setup);
  assert.equal(good.docked, true);
  assert.deepEqual(goal(good), []);
  const miss = rakete.create(setup);
  rakete.run(miss, "fly", [], setup);
  rakete.run(miss, "fly", [], setup);
  assert.match(goal(miss)[0], /0 von 1/);
});

test("rakete-lenken: steer_right() meldet den Zusammenstoß mit Reihe und Spur und merkt sich die Zielzelle", () => {
  const task = byId("rakete-lenken");
  const setup = setupOf(task);
  // Spur 3 in Reihe 1 ist belegt (Feld von oben nach unten, Reihe 1 liegt über dem Start).
  assert.equal(setup.field[setup.field.length - 2][3], "#");
  const program = fromCode("steer_right()\n", "python", task);
  const evaluation = evaluateProgram(task, program);
  assert.equal(evaluation.status, "error");
  assert.match(
    evaluation.message,
    /Zusammenstoß in Reihe 1, Spur 3: dort liegt ein Asteroid/,
  );
  const final = runProgram(task, program);
  assert.deepEqual((final.universe as RaketeState).crash, {
    row: 1,
    lane: 3,
    kind: "asteroid",
  });
  // Die Rakete bleibt vor dem Hindernis stehen.
  assert.equal((final.universe as RaketeState).row, 0);
});
