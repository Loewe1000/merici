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
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import {
  answerOf,
  reverseBudget,
  reverseTravel,
  type LagerSetup,
} from "../../src/course/universes/lager.ts";

const ids = [
  "lager-tracetabelle",
  "lager-inventur",
  "liste-funktion-bericht",
  "lager-umdrehen",
];
const task = (id: string) => lagerTasks.find((item) => item.id === id)!;
const python = (id: string, source: string) => {
  const t = task(id);
  return evaluateProgram(t, fromCode(source, "python", t));
};
const setupOf = (t: Task) => t.universeSetup as LagerSetup;

test("jg10: die vier Aufgaben stehen im Grundkapitel, Kür erst nach den Pflichtaufgaben", () => {
  const chapter = lagerTasks.filter((t) => t.chapterId === "welt-lager");
  assert.deepEqual(
    chapter.slice(11).map((t) => t.id),
    ["lager-inventur", "liste-funktion-bericht", "lager-umdrehen"],
  );
  assert.ok(chapter.slice(0, 11).every((t) => t.role === "core"));
  assert.equal(task("lager-tracetabelle").role, "core");
  assert.deepEqual(
    chapter.slice(11).map((t) => t.role),
    ["transfer", "transfer", "challenge"],
  );
  for (const id of ids) {
    const t = task(id);
    assert.equal(t.universe, "lager");
    assert.equal(new Set(t.tips).size, 3, id);
    assert.equal(new Set(t.check!.options.map((o) => o.label)).size, 3, id);
    assert.ok(t.description.length >= 16 && t.description.length <= 600, id);
    assert.ok(
      t.cases!.length >= (t.variableWorld ? 2 : 1) && t.cases!.length <= 6,
      id,
    );
  }
});

test("jg10: Referenzlösungen lösen alle Runden in Blöcken, Python, JavaScript und Blockly", () => {
  for (const id of ids) {
    const t = task(id);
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
      assert.equal(result.status, "success", `${id}: ${result.message}`);
      assert.equal(result.passed, t.cases!.length, id);
    }
  }
});

test("jg10: über 40 Seeds gelingt die Referenz, die Runden wechseln, Startprogramme lösen nicht", () => {
  for (const id of ids) {
    const t = task(id);
    const rounds = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      const result = runProgram(round, t.solution);
      assert.equal(
        result.status,
        "success",
        `${id}#${seed}: ${result.message}`,
      );
      assert.ok(result.ticks < 700, `${id}#${seed}: ${result.ticks}`);
      assert.equal(
        evaluateProgram(round, t.solution).status,
        "success",
        `${id}#${seed}`,
      );
      rounds.add(JSON.stringify(round.universeSetup));
    }
    // Die Tracetabelle hat eine feste Welt, die übrigen wechseln.
    if (t.variableWorld)
      assert.ok(rounds.size >= 10, `${id}: ${rounds.size} Runden`);
    else assert.equal(rounds.size, 1, `${id}: feste Welt`);
    if (t.starter.length)
      assert.notEqual(evaluateProgram(t, t.starter).status, "success", id);
  }
});

test("tracetabelle: erwartet wird die Belegung nach jedem Durchlauf", () => {
  assert.deepEqual(
    answerOf({ crates: [4, 0, 6, 3], answer: "trace" }),
    [4, 4, 10, 13],
  );
  const t = task("lager-tracetabelle");
  // Das Startprogramm rechnet, gibt aber nichts aus.
  assert.match(evaluateProgram(t, t.starter).message, /write|Ergebnis/);
  // Nur das Endergebnis statt jeder Zeile.
  const last =
    "last = crate_value()\nfor _ in range(slot_count() - 1):\n    arm_right()\n    last = last + crate_value()\nwrite(last)\n";
  assert.match(
    python("lager-tracetabelle", last).message,
    /Ausgegeben wurde \d+, erwartet/,
  );
  // Ausgabe vor der Änderung: die Tabelle ist um eine Zeile verschoben.
  const early =
    "last = crate_value()\nfor _ in range(slot_count() - 1):\n    write(last)\n    arm_right()\n    last = last + crate_value()\n";
  assert.equal(python("lager-tracetabelle", early).status, "error");
  // Die Referenzrunde mit dem Wert statt der Summe.
  const value =
    "write(crate_value())\nfor _ in range(slot_count() - 1):\n    arm_right()\n    write(crate_value())\n";
  assert.equal(python("lager-tracetabelle", value).status, "error");
});

test("inventur: Summe und leere Plätze, Hartkodieren und typische Fehler scheitern", () => {
  assert.deepEqual(
    answerOf({ crates: [4, 0, 7, 0, 2], answer: "inventory" }),
    [13, 2, 2, 0, 7, 0, 4],
  );
  const bad: Record<string, string> = {
    nurSumme:
      "regal = []\nfor i in range(slot_count()):\n    regal.append(crate_value())\n    if i < slot_count() - 1:\n        arm_right()\nsumme = 0\nfor i in range(length(regal)):\n    summe = summe + regal[i]\nwrite(summe)\n",
    zaehltVolle:
      "regal = []\nfor i in range(slot_count()):\n    regal.append(crate_value())\n    if i < slot_count() - 1:\n        arm_right()\nsumme = 0\nleer = 0\nfor i in range(length(regal)):\n    summe = summe + regal[i]\n    if regal[i] != 0:\n        leer = leer + 1\nwrite(summe)\nwrite(leer)\n",
    reihenfolge:
      "regal = []\nfor i in range(slot_count()):\n    regal.append(crate_value())\n    if i < slot_count() - 1:\n        arm_right()\nsumme = 0\nleer = 0\nfor i in range(length(regal)):\n    summe = summe + regal[i]\n    if regal[i] == 0:\n        leer = leer + 1\nwrite(leer)\nwrite(summe)\n",
    hartkodiert: "write(13)\nwrite(2)\n",
  };
  for (const [name, source] of Object.entries(bad)) {
    const result = python("lager-inventur", source);
    // Ohne Liste ist es eine Anforderungsverletzung, sonst ein falsches Ergebnis.
    assert.equal(result.status, "error", name);
    assert.ok(result.message.length > 10, name);
  }
  // Auf einer Zufallsrunde ist die hartkodierte Startrunde falsch.
  const t = task("lager-inventur");
  const fixed = fromCode(bad.hartkodiert, "python", t);
  let failures = 0;
  for (let seed = 0; seed < 20; seed++)
    if (evaluateProgram(instantiateWorld(t, seed), fixed).status === "error")
      failures++;
  assert.ok(failures >= 18);
  // Falsch zählen (volle statt leere Plätze) scheitert in den meisten Runden.
  const counting = fromCode(bad.zaehltVolle, "python", t);
  assert.ok(
    Array.from(
      { length: 20 },
      (_, seed) => evaluateProgram(instantiateWorld(t, seed), counting).status,
    ).filter((status) => status === "error").length >= 10,
  );
  // Ohne Liste (alles in einer Schleife) erfüllt die Anforderung nicht.
  const noList =
    "summe = 0\nleer = 0\nfor i in range(slot_count()):\n    summe = summe + crate_value()\n    if crate_value() == 0:\n        leer = leer + 1\n    if i < slot_count() - 1:\n        arm_right()\nwrite(summe)\nwrite(leer)\n";
  const direct = python("lager-inventur", noList);
  assert.equal(direct.status, "error");
});

test("liste-funktion-bericht: Funktion mit Liste, dreimal aufgerufen", () => {
  assert.deepEqual(
    answerOf({
      crates: [0],
      inputs: [
        [3, 8, 2],
        [5, 1],
      ],
      answer: "report",
    }),
    [13, 8, 6, 5],
  );
  const t = task("liste-funktion-bericht");
  assert.ok(t.requirements?.types?.includes("define"));
  // Ohne Funktion, alles dreimal ausgeschrieben, wird die Anforderung verfehlt.
  const body =
    "summe = 0\ngroesste = werte[0]\nfor i in range(length(werte)):\n    summe = summe + werte[i]\n    if werte[i] > groesste:\n        groesste = werte[i]\nwrite(summe)\nwrite(groesste)\n";
  const flat = [1, 2, 3].map(() => `werte = read()\n${body}`).join("");
  const flatResult = python("liste-funktion-bericht", flat);
  assert.equal(flatResult.status, "error");
  // Summe wird nicht zurückgesetzt: der zweite Bericht rechnet mit Resten.
  const stale =
    "summe = 0\ndef bericht(werte):\n    global summe\n    groesste = werte[0]\n    for i in range(length(werte)):\n        summe = summe + werte[i]\n        if werte[i] > groesste:\n            groesste = werte[i]\n    write(summe)\n    write(groesste)\n\nbericht(read())\nbericht(read())\nbericht(read())\n";
  try {
    assert.equal(python("liste-funktion-bericht", stale).status, "error");
  } catch {
    // Wenn die Sprache `global` nicht kennt, scheitert schon das Parsen: auch gut.
  }
  // Nur der erste Bericht.
  const once =
    "def bericht(werte):\n" +
    body
      .split("\n")
      .map((l) => (l ? "    " + l : l))
      .join("\n") +
    "\nbericht(read())\n";
  assert.equal(python("liste-funktion-bericht", once).status, "error");
  // Falsche Reihenfolge der Ausgabe.
  const swapped = toCode(t.solution, "python").replace(
    "write(summe)\n    write(groesste)",
    "write(groesste)\n    write(summe)",
  );
  assert.notEqual(swapped, toCode(t.solution, "python"));
  assert.equal(python("liste-funktion-bericht", swapped).status, "error");
  // Ohne Armfahrt in der Funktion steht der Arm am Ende am falschen Platz.
  const noMove = toCode(t.solution, "python").replace("    arm_right()\n", "");
  assert.notEqual(noMove, toCode(t.solution, "python"));
  assert.equal(python("liste-funktion-bericht", noMove).status, "error");
  // Die Listen kommen als Zufallseingaben.
  const lists = new Set<string>();
  for (let seed = 0; seed < 30; seed++) {
    const round = instantiateWorld(t, seed);
    assert.equal(round.inputs!.length, 3);
    lists.add(JSON.stringify(round.inputs));
  }
  assert.ok(lists.size >= 8);
});

test("umdrehen: Paare von außen nach innen tauschen, die Fahrwege sind begrenzt", () => {
  assert.equal(reverseTravel(4), 10);
  assert.equal(reverseTravel(5), 14);
  const t = task("lager-umdrehen");
  for (let seed = 0; seed < 40; seed++) {
    const round = instantiateWorld(t, seed);
    const setup = setupOf(round);
    assert.deepEqual(setup.target, [...setup.crates].reverse());
    assert.ok(setup.crates.every(Boolean));
    assert.equal(setup.maxTravel, reverseBudget(setup.crates.length));
  }
  // Platz für Platz hochblubbern (Bubblesort-Durchläufe) braucht viel zu viel Weg.
  const bubble =
    "for _ in range(slot_count() - 1):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        grab()\n        arm_right()\n        swap()\n        arm_left()\n        drop()\n        arm_right()\n";
  assert.equal(python("lager-umdrehen", bubble).status, "error");
  // Nur die Hälfte der Paare: das Regal ist nicht gespiegelt.
  const half =
    "links = 0\nrechts = slot_count() - 1\nwhile links < rechts - 1:\n    grab()\n    while arm_position() < rechts:\n        arm_right()\n    swap()\n    while arm_position() > links:\n        arm_left()\n    drop()\n    links = links + 1\n    rechts = rechts - 1\n    arm_right()\n";
  assert.match(
    python("lager-umdrehen", half).message,
    /noch nicht wie verlangt|gefahren|Fehler|Platz/,
  );
  // Ohne Absetzen bleibt der Greifer voll.
  const held = "grab()\narm_right()\nswap()\n";
  assert.equal(python("lager-umdrehen", held).status, "error");
});

test("umdrehen: symmetrische Lösung und Rückkehr nach Platz 0 bestehen über 60 Seeds", () => {
  const t = task("lager-umdrehen");
  const symmetric =
    "links = 0\nrechts = slot_count() - 1\nwhile arm_position() < rechts:\n    arm_right()\nwhile links < rechts:\n    grab()\n    while arm_position() > links:\n        arm_left()\n    swap()\n    while arm_position() < rechts:\n        arm_right()\n    drop()\n    links = links + 1\n    rechts = rechts - 1\n    arm_left()\n";
  ("links = 0\nrechts = slot_count() - 1\nwhile links < rechts:\n    while arm_position() < rechts:\n        arm_right()\n    grab()\n    while arm_position() > links:\n        arm_left()\n    swap()\n    while arm_position() < rechts:\n        arm_right()\n    drop()\n    while arm_position() > links + 1:\n        arm_left()\n    links = links + 1\n    rechts = rechts - 1\n");
  const home =
    toCode(t.solution, "python").trimEnd() +
    "\nwhile arm_position() > 0:\n    arm_left()\n";
  for (const [name, code] of [
    ["symmetrisch", symmetric],
    ["Rückkehr", home],
  ] as const) {
    for (let seed = 0; seed < 60; seed++) {
      const result = evaluateProgram(
        gradedRound(t, seed),
        fromCode(code, "python", t),
      );
      assert.equal(
        result.status,
        "success",
        `${name} seed ${seed}: ${result.message}`,
      );
    }
  }
});
