import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Prüfung ändert Programmtext mit Mustern; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { getTask, tasks } from "../../src/course/tasks.ts";
import { isTaskUnlocked } from "../../src/course/access.ts";
import {
  createState,
  createExecution,
  evaluateProgram,
  runProgram,
  type Task,
  type Program,
} from "../../src/course/engine.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { move, interact, stationCase } from "../../src/course/courseMaps.ts";

const fixture = (
  route: Program,
  kinds: Parameters<typeof stationCase>[2],
  quantities?: number[],
): Task => ({
  ...getTask("erstes-paket")!,
  ...stationCase("Stationsprüfung", route, kinds, { quantities }),
  id: "station-fixture",
  cases: undefined,
  requirements: undefined,
});

test("all required levels unlock the chapter extras and next chapter; optional work is unnecessary", () => {
  const required = tasks.filter(
    (t) => t.chapterId === "kapitel-1" && t.role === "core",
  );
  const optional = tasks.filter(
    (t) => t.chapterId === "kapitel-1" && t.role !== "core",
  );
  const done = required.map((t) => ({
    taskId: t.id,
    version: t.version ?? 1,
    completed: true,
  }));
  for (const item of optional) {
    assert.equal(
      isTaskUnlocked(item.id, done.slice(0, -1), [], {}, tasks),
      false,
    );
    assert.equal(isTaskUnlocked(item.id, done, [], {}, tasks), true);
  }
  const next = tasks.find(
    (t) => t.chapterId === "kapitel-2" && t.role === "core",
  )!;
  assert.equal(isTaskUnlocked(next.id, done.slice(0, -1), [], {}, tasks), false);
  assert.equal(isTaskUnlocked(next.id, done, [], {}, tasks), true);
});

test("a station is used from in front exactly once; movement alone cannot complete it", () => {
  for (const kind of ["beacon", "garden"] as const) {
    const task = fixture([interact(), move()], [kind]);
    assert.equal(runProgram(task, [move()]).status, "error");
    assert.equal(
      runProgram(task, [move(), interact()]).error?.code,
      "switch_missing",
    );
    assert.equal(
      runProgram(task, [interact(), interact()]).error?.code,
      "station_done",
    );
    const before = createState(task),
      trace = [...createExecution(task, [interact(), move()])];
    assert.deepEqual(before.serviced, []);
    assert.deepEqual(trace[0].serviced, ["station-1"]);
    assert.equal(trace[0].x, before.x);
    assert.equal(trace.at(-1)!.status, "success");
    trace.at(-1)!.serviced!.push("external");
    assert.deepEqual(trace[0].serviced, ["station-1"]);
    assert.deepEqual(createState(task).serviced, []);
  }
});

test("station targets preserve explicit subsets and reject extra activated lamps", () => {
  const task = getTask("drei-lampen-fuenf-bloecke")!;
  const expected = ["station-1", "station-3"];
  assert.deepEqual(task.expected!.serviced, expected);
  const result = evaluateProgram(task, task.solution);
  assert.equal(result.status, "success", result.message);
  assert.deepEqual(result.results[0].result.serviced, expected);
  const unrestricted = { ...task, cases: undefined, requirements: undefined };
  const all = runProgram(unrestricted, [
    interact(),
    move(),
    interact(),
    move(),
    interact(),
  ]);
  assert.equal(all.status, "error");
  assert.deepEqual(all.serviced, ["station-1", "station-2", "station-3"]);
  assert.match(all.message, /Eine Laterne sollte aus bleiben/);
  assert.doesNotMatch(all.message, /Stationen offen/);
  const map = stationCase(
    "Paket als Zielbestand",
    [interact(), move(), interact()],
    ["pickup", "delivery"],
    { quantities: [2, 1], expected: { cargo: 1 } },
  );
  assert.equal(map.expected!.cargo, 1);
});

test("pickup supplies actual inventory; deliveries fail before pickup and cannot consume missing parcels", () => {
  const task = fixture(
    [interact(), move(), interact(), move(), interact(), move()],
    ["pickup", "delivery", "delivery"],
    [2, 1, 1],
  );
  const result = runProgram(
    task,
    (task.solution = [
      interact(),
      move(),
      interact(),
      move(),
      interact(),
      move(),
    ]),
  );
  assert.equal(result.status, "success", result.message);
  assert.equal(result.cargo, 0);
  assert.equal(
    runProgram(task, [move(), interact()]).error?.code,
    "cargo_missing",
  );
  const shortage = fixture(
    [interact(), move(), interact(), move()],
    ["pickup", "delivery"],
    [1, 2],
  );
  assert.equal(
    runProgram(shortage, [interact(), move(), interact()]).error?.code,
    "cargo_missing",
  );
  const delivery = runProgram(shortage, [interact(), move(), interact()]);
  assert.match(delivery.message, /fehlt noch ein Paket/);
  assert.match(delivery.message, /1 von 2/);
  const trace = [...createExecution(task, task.solution)];
  assert.equal(trace[0].cargo, 2);
  assert.equal(trace.find((s) => s.serviced?.length === 2)!.cargo, 1);
  assert.equal(trace.at(-1)!.cargo, 0);
});

test("unfinished station goals describe only the missing kinds and distinguish extra actions", () => {
  for (const [kind, message] of [
    ["beacon", /Eine Laterne ist noch aus/],
    ["garden", /Ein Beet ist noch nicht gegossen/],
    ["pickup", /Eine Abholung fehlt noch/],
    ["delivery", /Eine Lieferung fehlt noch/],
  ] as const) {
    const task = fixture([interact(), move()], [kind]);
    const result = runProgram(task, []);
    assert.equal(result.status, "error");
    assert.match(result.message, message);
    for (const other of ["Laterne", "Beet", "Abholung", "Lieferung"])
      if (!message.source.includes(other))
        assert.doesNotMatch(result.message, new RegExp(other));
  }
  const mixed = fixture(
    [interact(), move(), interact(), move(), interact(), move()],
    ["beacon", "garden", "beacon"],
  );
  assert.match(runProgram(mixed, []).message, /2 Laternen sind noch aus/);
  assert.match(
    runProgram(mixed, []).message,
    /Ein Beet ist noch nicht gegossen/,
  );
  const selected = {
    ...mixed,
    expected: {
      position: false as const,
      serviced: ["station-1", "station-3"],
    },
  };
  const wrong = runProgram(selected, [move(), interact()]);
  assert.match(wrong.message, /2 Laternen sind noch aus/);
  assert.match(wrong.message, /Ein Beet wurde zusätzlich gegossen/);
  assert.match(wrong.message, /Setze die Welt zurück/);
  assert.equal(
    runProgram(selected, [interact(), move(), move(), interact()]).status,
    "success",
  );
});

test("station sensors follow the current round state in all three representations", () => {
  const task = getTask("licht-nur-an-stationen")!;
  for (const language of ["python", "javascript"] as const) {
    const code = toCode(task.solution, language);
    assert.match(
      code,
      language === "python" ? /station_ahead\(\)/ : /stationAhead\(\)/,
    );
    assert.equal(
      evaluateProgram(task, fromCode(code, language, task)).status,
      "success",
    );
  }
  const probe = fixture([interact(), move()], ["beacon"]);
  probe.available = [...probe.available, "if"];
  assert.equal(
    runProgram(probe, [
      { type: "if", condition: "station", then: [interact()], otherwise: [] },
      { type: "if", condition: "station", then: [interact()], otherwise: [] },
      move(),
    ]).status,
    "success",
  );
});

test("data exercises accept decisions and filtered counters while rejecting ignored input and identical branches", () => {
  for (const id of [
    "lieferbudget-eingabe",
    "leerer-name",
    "auftrag-erster-buchstabe",
    "positive-lieferungen",
    "liste-haeufigkeiten",
  ]) {
    const task = instantiateWorld(getTask(id)!, 11);
    assert.equal(evaluateProgram(task, task.solution).status, "success", id);
    const fixed: Program = [
      {
        type: "set",
        name: "wert",
        value: { kind: "builtin", name: "read", args: [] },
      },
      ...task.expected!.output!.map((value) => ({
        type: "write" as const,
        value,
      })),
    ];
    assert.equal(
      evaluateProgram(task, fixed).status,
      "error",
      `${id}: copied result`,
    );
  }
  const task = instantiateWorld(getTask("leerer-name")!, 0);
  const result = task.expected!.output![0];
  const fake: Program = [
    {
      type: "set",
      name: "name",
      value: { kind: "builtin", name: "read", args: [] },
    },
    {
      type: "if",
      condition: {
        kind: "binary",
        op: "==",
        left: { kind: "var", name: "name" },
        right: "",
      },
      then: [{ type: "write", value: result }],
      otherwise: [{ type: "write", value: result }],
    },
  ];
  assert.equal(evaluateProgram(task, fake).status, "error");
});

test("descending ranges have exclusive ends and reject zero or mismatched JavaScript direction", () => {
  const task = getTask("countdown-zaehlschleife")!;
  for (const language of ["python", "javascript"] as const) {
    assert.equal(
      evaluateProgram(
        task,
        fromCode(toCode(task.solution, language), language, task),
      ).status,
      "success",
    );
  }
  const empty = {
    ...instantiateWorld(getTask("liste-rueckwaerts")!, 0),
    inputs: [[]],
    expected: { position: "start" as const, collected: 0, output: [[]] },
  };
  assert.equal(
    evaluateProgram(empty, getTask("liste-rueckwaerts")!.solution).status,
    "success",
  );
  assert.throws(() =>
    fromCode("for (let i = 3; i < 0; i += -1) { write(i); }", "javascript"),
  );
  assert.equal(
    runProgram(task, [
      { type: "for", name: "i", start: 3, end: 0, step: 0, body: [] },
    ]).error?.code,
    "for_step",
  );
});

test("new data and station lessons vary actual input and object placement without mutating the course", () => {
  for (const id of [
    "preis-aus-texteingabe",
    "lieferbudget-eingabe",
    "auftrag-erster-buchstabe",
    "liste-doppelte-kosten",
    "liste-haeufigkeiten",
    "post-ohne-feste-laenge",
  ]) {
    const source = getTask(id)!,
      before = JSON.stringify(source),
      variations = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(source, seed);
      variations.add(JSON.stringify([round.inputs, round.stations]));
      assert.equal(
        evaluateProgram(round, source.solution).status,
        "success",
        `${id}/${seed}`,
      );
      assert.equal(round.cases, undefined);
      round.stations?.forEach((station) => (station.position.x = -99));
    }
    const minimum = ["liste-doppelte-kosten", "liste-haeufigkeiten"].includes(id) ? 2 : 9;
    assert.ok(variations.size >= minimum, id);
    assert.equal(JSON.stringify(source), before, id);
  }
});

test("a variable step keeps ascending and descending Blockly/Python/JavaScript ranges equivalent", () => {
  for (const step of [-2, 2]) {
    const source = getTask("countdown-zaehlschleife")!;
    const world = {
      ...source,
      cases: undefined,
      initialVariables: {},
      expected: {
        position: "start" as const,
        collected: 0,
        output: step < 0 ? [4, 2] : [0, 2],
      },
    };
    const program: Program = [
      { type: "set", name: "schritt", value: step },
      {
        type: "for",
        name: "i",
        start: step < 0 ? 4 : 0,
        end: step < 0 ? 0 : 4,
        step: { kind: "var", name: "schritt" },
        body: [{ type: "write", value: { kind: "var", name: "i" } }],
      },
    ];
    assert.equal(evaluateProgram(world, program).status, "success");
    for (const language of ["python", "javascript"] as const)
      assert.equal(
        evaluateProgram(
          world,
          fromCode(toCode(program, language), language, world),
        ).status,
        "success",
        `${language}/${step}`,
      );
  }
});
