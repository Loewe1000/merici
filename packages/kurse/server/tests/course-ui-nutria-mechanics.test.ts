import { sensorMenus } from "../../src/course/sensorMenus.ts";
import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Tests prüfen Meldungen und Namen in der englischen Befehlssprache; die deutsche prüft command-language.test.ts.
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  BACK_CAPACITY,
  createExecution,
  evaluateProgram,
  runProgram,
  validateProgram,
  type Program,
  type Task,
} from "../../src/course/engine.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { fallZuRunde, karteLesen, rundeZuFall } from "../../src/course/levelFormat/karte.ts";
import type { Bau } from "../../src/course/levelFormat/schema.ts";
import { pruefeLevel } from "../../src/course/levelFormat/index.ts";
import { nutriaLevel } from "../../src/course/nutriaWerkstatt.ts";

const AVAILABLE = [
  "move",
  "left",
  "right",
  "collect",
  "build",
  "putDown",
  "repeat",
  "if",
  "while",
  "logic",
  "senseAhead",
  "senseHere",
  "babyNumber",
  "backCount",
  "set",
  "change",
  "math",
  "lists",
  "item",
  "length",
  "append",
  "for",
  "define",
  "call",
  "return",
];
/** Eine kleine Nutria-Welt aus der Karte; Ziel: egal, wo Nutrotto endet. */
const world = (karte: string[], extra: Partial<Task> = {}, baue?: Bau[]): Task => {
  const { fall, probleme } = rundeZuFall({ name: "t", karte, ...(baue ? { baue } : {}) });
  assert.deepEqual(probleme, []);
  const { name: _name, ...rest } = fall;
  return {
    id: "nutria-test",
    title: "t",
    subtitle: "t",
    description: "t",
    concept: "t",
    difficulty: 1,
    hint: "",
    starter: [],
    solution: [],
    optimalSteps: 0,
    available: AVAILABLE,
    expected: { position: false, collected: 0 },
    ...rest,
    ...extra,
  } as Task;
};
const move: Program[number] = { type: "move" };
const left: Program[number] = { type: "left" };
const right: Program[number] = { type: "right" };
const collect: Program[number] = { type: "collect" };
const build: Program[number] = { type: "build" };
const putDown: Program[number] = { type: "putDown" };
const times = (n: number, node: Program[number]): Program =>
  Array.from({ length: n }, () => node);
const at = (state: { x: number; z: number }) => `${state.x},${state.z}`;

test("Karte: Zeichen für Eis, Jungtier, Nest, Bau, Rübe und Steintor werden gelesen", () => {
  const gelesen = karteLesen([
    "~~~~~~~~",
    "~>i1N.AX",
    "~.r..2~A",
    "~~~~~~~~",
  ]);
  assert.deepEqual(gelesen.probleme, []);
  assert.equal(gelesen.world[1], "~.i....~");
  assert.deepEqual(gelesen.babies, [
    { position: { x: 3, z: 1 }, number: 1 },
    { position: { x: 5, z: 2 }, number: 2 },
  ]);
  assert.deepEqual(gelesen.nest, { x: 4, z: 1 });
  assert.equal(gelesen.burrows.length, 2);
  assert.deepEqual(gelesen.turnips, [
    { id: "r", position: { x: 2, z: 2 }, gate: { x: 7, z: 1 } },
  ]);
  // X ist ein Steintor über Wasser, R wäre eines auf Land.
  assert.equal(gelesen.world[1][7], "~");
});

test("Karte: unvollständige Baue, Rüben und doppelte Nummern werden gemeldet", () => {
  const meldungen = karteLesen(["~~~~~~", "~>A1.1", "~~~r~~"]).probleme.map(
    (p) => p.meldung,
  );
  assert.ok(meldungen.some((m) => /Bau A hat 1 Eingang/.test(m)));
  assert.ok(meldungen.some((m) => /Jungtier 1 steht zweimal/.test(m)));
  assert.ok(meldungen.some((m) => /Riegelrübe r braucht genau ein Steintor/.test(m)));
});

test("sammeln: Jungtiere kommen auf den Rücken, höchstens drei", () => {
  const task = world(["~~~~~~~~~", "~>1234..~", "~~~~~~~~~"]);
  assert.equal(BACK_CAPACITY, 3);
  // Auf dem Startfeld sitzt kein Jungtier: sammeln findet nichts und ändert nichts.
  const nothing = runProgram(task, [collect]);
  assert.equal(nothing.status, "error");
  assert.match(nothing.message, /keine Karotte/);
  const two = runProgram(task, [move, collect, move, collect]);
  assert.deepEqual(two.back, [1, 2]);
  const full = runProgram(task, [
    move,
    collect,
    move,
    collect,
    move,
    collect,
    move,
    collect,
  ]);
  assert.equal(full.status, "error");
  assert.equal(full.error?.code, "back_full");
  assert.equal(
    full.message,
    "Auf deinem Rücken ist kein Platz mehr – bring erst welche ins Nest.",
  );
  assert.deepEqual(full.back, [1, 2, 3], "der Fehler ändert nichts");
  assert.equal(at(full), "5,1");
  // Dasselbe Jungtier lässt sich nicht zweimal aufnehmen.
  const twice = runProgram(task, [move, collect, collect]);
  assert.equal(twice.error?.code, "carrot_missing");
});

test("ablegen: im Nest kommen alle Jungtiere vom Rücken ins Nest, sonst Fehler", () => {
  // Nest ganz links, Jungtier 1 daneben, Start rechts davon.
  const task = world(["~~~~~~", "~N1>.~", "~~~~~~"], {
    expected: { position: false, babiesInNest: "all" },
  });
  const run = runProgram(task, [move, collect, move, putDown]);
  assert.equal(run.status, "error", "Start blickt nach rechts: erst drehen");
  const good = runProgram(task, [left, left, move, collect, move, putDown]);
  assert.equal(good.status, "success", good.message);
  assert.deepEqual(good.inNest, [1]);
  assert.deepEqual(good.back, []);
  const missing = world(["~~~~~~~", "~N1>.2~", "~~~~~~~"], {
    expected: { position: false, babiesInNest: "all" },
  });
  const partly = runProgram(missing, [left, left, move, collect, move, putDown]);
  assert.equal(partly.status, "error", "Jungtier 2 fehlt noch");
  assert.match(partly.message, /1 von 2/);
  const notNest = runProgram(task, [left, left, move, putDown]);
  assert.equal(notNest.error?.code, "no_nest");
  assert.match(notNest.message, /kein Nest/);
  assert.deepEqual(notNest.inNest, [], "ändert nichts");
  const empty = runProgram(task, [left, left, move, move, putDown]);
  assert.equal(empty.error?.code, "back_empty");
  const stays = runProgram(task, [left, left, move, collect, putDown]);
  assert.equal(stays.error?.code, "no_nest");
  assert.deepEqual(stays.back, [1], "das Jungtier bleibt auf dem Rücken");
});

test("Ziel „alle Jungtiere im Nest“ und Nummernreihenfolge", () => {
  // Nest links, Jungtiere 2 und 1 rechts davon; Start ganz rechts.
  const task = world(["~~~~~~~", "~N2.1<~", "~~~~~~~"], {
    expected: { position: false, babiesInNest: "all", nestOrder: "ascending" },
  });
  // Erst 1, dann 2 aufnehmen, beide auf einmal ablegen: Rückenreihenfolge 1, 2.
  const good = runProgram(task, [
    move,
    collect,
    move,
    move,
    collect,
    move,
    putDown,
  ]);
  assert.equal(good.status, "success", good.message);
  assert.deepEqual(good.inNest, [1, 2]);
  // Erst 2, dann 1 ins Nest: alle sind drin, aber in der falschen Reihenfolge.
  const wrong = runProgram(task, [
    ...times(3, move),
    collect,
    move,
    putDown,
    left,
    left,
    ...times(3, move),
    collect,
    left,
    left,
    ...times(3, move),
    putDown,
  ]);
  assert.equal(wrong.status, "error", wrong.message);
  assert.deepEqual(wrong.inNest, [2, 1]);
  assert.match(wrong.message, /Nummernreihenfolge/);
});

test("Eis: Nutrotto rutscht, bis Fels, Wasser, Rand, Tor zu oder das erste Feld ohne Eis kommt", () => {
  const task = world(["~~~~~~~~~", "~>iii.#.~", "~~~~~~~~~"]);
  const one = runProgram(task, [move]);
  assert.equal(at(one), "5,1", "rutscht über das Eis auf das erste Feld ohne Eis");
  assert.equal(one.steps, 1, "ein Befehl, ein Schritt");
  assert.deepEqual(one.trail, [
    { x: 1, z: 1 },
    { x: 2, z: 1 },
    { x: 3, z: 1 },
    { x: 4, z: 1 },
    { x: 5, z: 1 },
  ]);
  const wall = world(["~~~~~~~", "~>ii#.~", "~~~~~~~"]);
  assert.equal(at(runProgram(wall, [move])), "3,1", "stoppt vor dem Fels");
  const lake = world(["~~~~~~~", "~>ii~~~", "~~~~~~~"]);
  assert.equal(at(runProgram(lake, [move])), "3,1", "stoppt vor dem Wasser");
  const edge = world(["~~~~~", "~>ii~"]);
  assert.equal(at(runProgram(edge, [move])), "3,1", "stoppt am Rand");
  // Drehen auf dem Eis ist erlaubt und rutscht nicht.
  const turn = runProgram(task, [move, left]);
  assert.equal(at(turn), "5,1");
  const onIce = world(["~~~~~~~", "~>i.ii~", "~~~~~~~"]);
  const stop = runProgram(onIce, [move, right]);
  assert.equal(at(stop), "3,1", "erst auf dem ersten Feld ohne Eis");
  assert.equal(stop.direction, 2);
  // Von einem Eisfeld aus geht es normal weiter.
  const second = runProgram(onIce, [move, move]);
  assert.equal(at(second), "5,1");
  assert.equal(second.steps, 2);
});

test("Eis: ein geschlossenes Tor und ein stehendes Steintor halten Nutrotto an", () => {
  const gate = world(["~~~~~~~~", "~>iiRr.~", "~~~~~~~~"]);
  assert.equal(at(runProgram(gate, [move])), "3,1");
  const ahead = runProgram(gate, [move, { type: "move" }]);
  assert.equal(ahead.error?.code, "stone_gate");
});

test("Bau: Eintritt führt zum Partnerloch, Blick in die Öffnungsrichtung des Ausgangs, kein erneutes Teleportieren", () => {
  const task = world(["~~~~~~~~~~", "~>.A~~A.F~", "~~~~~~~~~~"], {}, [{ id: "A", oeffnungen: ["W", "O"] }]);
  const state = runProgram(task, [move, move]);
  assert.equal(at(state), "6,1");
  assert.equal(state.direction, 1);
  assert.deepEqual(state.trail, [
    { x: 2, z: 1 },
    { x: 3, z: 1 },
    { x: 6, z: 1 },
  ]);
  const flag = runProgram(task, [move, move, move, move]);
  assert.equal(at(flag), "8,1");
  // Vom Ausgang einen Schritt weg und wieder hinein: Nutrotto kommt am ersten Eingang heraus, Blick nach links (der Eingang öffnet sich nach W).
  const back = runProgram(task, [move, move, move, left, left, move]);
  assert.equal(at(back), "3,1", "durch den anderen Eingang zurück");
  assert.equal(back.direction, 3);
});

test("Bau mit Richtung: Nutrotto kommt in Öffnungsrichtung des Ausgangs heraus, egal von wo er hineingeht", () => {
  // Der Ausgang A (7,3) öffnet sich nach Süden, der Eingang A (3,1) nach Westen.
  const karte = ["~~~~~~~~~", "~>.A~~~~~", "~~~~~~~~~", "~~~~~~~A.", "~~~~~~~~~"];
  const task = world(karte, {}, [{ id: "A", oeffnungen: ["W", "S"] }]);
  assert.deepEqual(task.burrows?.map((b) => b.direction), [0, 0].map((_, i) => (i ? 2 : 3)));
  const out = runProgram(task, [move, move]);
  assert.equal(at(out), "7,3");
  assert.equal(out.direction, 2, "nach unten, nicht in der alten Richtung (rechts)");
  // Hineingehen von jeder Seite: von oben (Blick nach unten) in den Eingang, der sich nach Norden öffnet.
  const top = world(["~~~~~~~~~", "~v~~~~~~~", "~A~~~~A.F", "~~~~~~~~~"], {}, [{ id: "A", oeffnungen: ["N", "O"] }]);
  const entered = runProgram(top, [move]);
  assert.equal(at(entered), "6,2");
  assert.equal(entered.direction, 1, "Ausgang öffnet sich nach Osten: Nutrotto schaut nach rechts, obwohl er nach unten ging");
  assert.equal(runProgram(top, [move, move, move]).status, "success");
});

test("Bau ohne Richtung (alte Daten): Nutrotto behält seine Blickrichtung", () => {
  const task = world(["~~~~~~~~~~", "~>.A~~A.F~", "~~~~~~~~~~"]);
  assert.equal(task.burrows?.[0].direction, undefined);
  const state = runProgram(task, [move, move]);
  assert.equal(state.direction, 1);
  assert.doesNotMatch(state.message, /schaut nach/);
});

test("Karte: Bau-Richtungen werden gelesen, geprüft und beim Schreiben wiederhergestellt", () => {
  const karte = ["~~~~~~~~~", "~>.A~~~~~", "~~~~~~~~~", "~~~~~~~A.", "~~~~~~~~~"];
  const gelesen = karteLesen(karte, [{ id: "A", oeffnungen: ["W", "S"] }]);
  assert.deepEqual(gelesen.probleme, []);
  assert.deepEqual(gelesen.burrows.map((b) => [b.position.x, b.position.z, b.direction]), [[3, 1, 3], [7, 3, 2]]);
  // Fehlt der Bau in der Liste, ist die Richtung offen und wird gemeldet.
  assert.ok(karteLesen(karte, []).probleme.some((p) => /Für den Bau A fehlt die Richtung/.test(p.meldung)));
  assert.ok(karteLesen(karte, [{ id: "B", oeffnungen: ["N", "O"] }]).probleme.some((p) => /keinen Bau in der Karte/.test(p.meldung)));
  // Hin und zurück
  const { fall } = rundeZuFall({ name: "t", karte, baue: [{ id: "A", oeffnungen: ["W", "S"] }] });
  const runde = fallZuRunde({ ...fall, solution: undefined as never } as never, "t");
  assert.deepEqual(runde.baue, [{ id: "A", oeffnungen: ["W", "S"] }]);
  assert.deepEqual(runde.karte, karte);
});


test("Riegelrübe: fressen lässt das Steintor umkippen (Weg oder Brücke), einmalig", () => {
  const task = world(["~~~~~~~~", "~>r.R.F~", "~~~~~~~~"]);
  const blocked = runProgram(task, [move, move, move, move]);
  assert.equal(blocked.error?.code, "stone_gate");
  assert.match(blocked.message, /Steintor/);
  // Rübe frisst man auf ihrem Feld.
  const reached = runProgram(
    { ...task, expected: { position: { x: 6, z: 1 } } },
    [move, collect, move, move, move, move],
  );
  assert.equal(reached.status, "success", reached.message);
  assert.deepEqual(reached.eaten, ["r"]);
  // Eine gefressene Rübe gibt es nicht noch einmal.
  const again = runProgram(task, [move, collect, collect]);
  assert.equal(again.error?.code, "carrot_missing");
  // Über Wasser wird das Tor zur Brücke.
  const lake = world(["~~~~~~~", "~>r.X.F", "~~~~~~~"].map((row) => row.slice(0, 7)), {});
  assert.equal(lake.world[1][4], "~");
  const over = runProgram(lake, [move, collect, move, move, move]);
  assert.equal(over.error, undefined, over.message);
  assert.equal(at(over), "5,1");
  const water = runProgram(lake, [move, move, move]);
  assert.equal(water.error?.code, "stone_gate");
});

test("Schilfstellen: gebaut wird nur auf markiertem Wasser, sonst klare Meldung", () => {
  const task = world(["~~~~~~~", "~>.=.F~", "~~~~~~~"]);
  const ok = runProgram(task, [move, build, move, move, move]);
  assert.equal(ok.error, undefined, ok.message);
  assert.equal(at(ok), "5,1");
  const water = world(["~~~~~~~", "~>~~.F~", "~~~~~~~"]);
  const nope = runProgram(water, [build]);
  assert.equal(nope.error?.code, "bridge_site");
  assert.equal(
    nope.message,
    "Hier wächst kein Schilf – du kannst hier keine Brücke bauen.",
  );
  assert.equal(nope.built?.length, 0, "ändert nichts");
  const land = runProgram(task, [build]);
  assert.equal(land.error?.code, "bridge_site");
});

test("Schilfbrücke: sinkt, sobald Nutrotto ihr Feld verlässt, und lässt sich neu bauen", () => {
  const task = world(["~~~~~~~", "~F>=..~", "~~~~~~~"]);
  const onBridge = runProgram(task, [build, move]);
  assert.equal(at(onBridge), "3,1");
  assert.deepEqual(onBridge.built, ["3,1"], "auf der Brücke steht sie noch");
  const gone = runProgram(task, [build, move, move]);
  assert.equal(at(gone), "4,1");
  assert.deepEqual(gone.built, [], "nach dem Verlassen ist das Feld wieder Wasser");
  assert.deepEqual(gone.builds, ["3,1"]);
  const snaps = [...createExecution(task, [build, move, move])];
  assert.deepEqual(snaps.map((snap) => snap.built), [["3,1"], ["3,1"], [], []], "letzter Eintrag: Programmende");
  assert.match(snaps[2].message, /Hinter Nutrotto sinkt die Schilfbrücke ins Wasser\./);
  assert.doesNotMatch(snaps[1].message, /sinkt/);
  // Zurück ohne neue Brücke geht nicht, mit neuer Brücke schon.
  const turn: Program = [build, move, move, left, left];
  const noBridge = runProgram(task, [...turn, move]);
  assert.equal(noBridge.error?.code, "water", noBridge.message);
  const again = runProgram(task, [...turn, build, move, move, move]);
  assert.equal(again.error, undefined, again.message);
  assert.equal(at(again), "1,1");
  assert.deepEqual(again.built, []);
  assert.deepEqual(again.builds, ["3,1", "3,1"]);
});

test("Schilfbrücke: Drehen auf der Brücke lässt sie stehen, Bauen bei stehender Brücke bleibt ein Fehler", () => {
  const task = world(["~~~~~~~", "~>=.F~~", "~~~~~~~"]);
  const turned = runProgram(task, [build, move, left, right, left, left]);
  assert.equal(at(turned), "2,1");
  assert.deepEqual(turned.built, ["2,1"]);
  assert.equal(runProgram(task, [build, build]).error?.code, "bridge_exists");
  // Bauen auf der Brücke (nach vorne) lässt die eigene Brücke ebenfalls stehen.
  const two = world(["~~~~~~~", "~>==F~~", "~~~~~~~"]);
  const both = runProgram(two, [build, move, build]);
  assert.deepEqual(both.built, ["2,1", "3,1"]);
  const over = runProgram(two, [build, move, build, move]);
  assert.deepEqual(over.built, ["3,1"], "die erste sinkt, sobald Nutrotto weitergeht");
});

test("Schilfbrücke: Endet das Programm auf der Brücke, bleibt sie stehen", () => {
  const task = world(["~~~~~~~", "~>=.F~~", "~~~~~~~"], { expected: { position: false, collected: 0, built: "all" } });
  const result = runProgram(task, [build, move]);
  assert.equal(result.status, "success", result.message);
  assert.deepEqual(result.built, ["2,1"]);
  // „Brücke gebaut“ gilt auch, wenn sie danach gesunken ist.
  const sunk = runProgram(task, [build, move, move]);
  assert.equal(sunk.status, "success", sunk.message);
  assert.deepEqual(sunk.built, []);
  assert.equal(runProgram(task, [move]).status, "error");
});

test("Schilfbrücke: Der Sensor „vorne ist Wasser?“ sieht eine gesunkene Brücke wieder als Wasser", () => {
  const task = world(["~~~~~~~", "~F>=k~~", "~~~~~~~"]);
  const water: Program[number] = { type: "if", condition: "water", then: [build], otherwise: [] };
  // Steht die Brücke, ist vorne kein Wasser: der Bau-Zweig läuft nicht (sonst „bridge_exists“).
  const standing = runProgram(task, [build, water]);
  assert.equal(standing.error, undefined, standing.message);
  assert.deepEqual(standing.built, ["3,1"]);
  // Auf dem Rückweg ist sie gesunken: vorne ist wieder Wasser, der Bau-Zweig baut neu.
  const sunk = runProgram(task, [build, move, move, left, left, water]);
  assert.equal(sunk.error, undefined, sunk.message);
  assert.deepEqual(sunk.built, ["3,1"]);
  assert.deepEqual(sunk.builds, ["3,1", "3,1"], "jeder Bau steht im Protokoll");
});

test("Schilfbrücke: Rutschen und Bau verlassen die Brücke ebenfalls", () => {
  const ice = world(["~~~~~~~~", "~>=iii.~", "~~~~~~~~"]);
  const slid = runProgram(ice, [build, move, move]);
  assert.equal(at(slid), "6,1", "Nutrotto rutscht von der Brücke über das Eis");
  assert.deepEqual(slid.built, []);
  const hole = world(["~~~~~~~~~~", "~>=A~~A.F~", "~~~~~~~~~~"], {}, [{ id: "A", oeffnungen: ["W", "O"] }]);
  const through = runProgram(hole, [build, move, move]);
  assert.equal(at(through), "6,1", "durch den Bau auf das Partnerloch");
  assert.deepEqual(through.built, []);
  assert.match([...createExecution(hole, [build, move, move])].at(-2)!.message, /sinkt die Schilfbrücke/);
});

test("Holzsteg alter Aufgaben mit Stationen bleibt für immer stehen", () => {
  const task = world(["~~~~~~~", "~F>=k~~", "~~~~~~~"], {
    stations: [{ id: "s", position: { x: 4, z: 1 }, kind: "beacon" }],
  });
  const back = runProgram(task, [build, move, move, left, left, move, move, move]);
  assert.equal(back.error, undefined, back.message);
  assert.equal(at(back), "1,1");
  assert.deepEqual(back.built, ["3,1"]);
});

test("Sensoren: vorne ist …? und hier ist …?, Zahlen", () => {
  const task = world(["~~~~~~~~", "~>.i#2N~", "~~~~~~~~"]);
  const ask = (condition: string, steps: Program = []) => {
    const program: Program = [
      ...steps,
      {
        type: "if",
        condition: condition as never,
        then: [{ type: "right" }],
        otherwise: [],
      },
    ];
    return runProgram(task, program).direction === 2;
  };
  assert.equal(ask("water"), false);
  assert.equal(ask("ice", [move]), true);
  assert.equal(ask("ice"), false);
  assert.equal(ask("path"), true);
  assert.equal(ask("rock", [move, move]), true);
  const twoBefore = world(["~~~~~~~", "~>2.N~~", "~~~~~~~"]);
  const probe = (condition: string, steps: Program) =>
    runProgram(twoBefore, [
      ...steps,
      { type: "if", condition: condition as never, then: [right], otherwise: [] },
    ]).direction === 2;
  assert.equal(probe("babyHere", []), false);
  assert.equal(probe("babyHere", [move]), true);
  assert.equal(probe("nestHere", [move, move, move]), true);
  assert.equal(probe("nestHere", [move]), false);
  const turnip = world(["~~~~~", "~>rR~", "~~~~~"]);
  assert.equal(
    runProgram(turnip, [
      { type: "if", condition: "gateShut", then: [right], otherwise: [] },
    ]).direction,
    1,
    "das Steintor steht nicht direkt vor dem Start",
  );
  const near = runProgram(turnip, [
    move,
    { type: "if", condition: "gateShut", then: [right], otherwise: [] },
    { type: "if", condition: "turnipHere", then: [right], otherwise: [] },
  ]);
  assert.equal(near.direction, 3, "Tor zu und Rübe hier");
  const burrow = world(["~~~~~~", "~>AA~~", "~~~~~~"]);
  assert.equal(
    runProgram(burrow, [
      move,
      { type: "if", condition: "burrowHere", then: [right], otherwise: [] },
    ]).direction,
    2,
    "Nutrotto kommt aus dem Bau und steht auf dem Partner-Eingang",
  );
});

test("Zahlen: Nummer des Jungtiers hier, Jungtiere auf dem Rücken", () => {
  const task = world(["~~~~~~~", "~>23N~~", "~~~~~~~"]);
  const program: Program = [
    move,
    {
      type: "set",
      name: "a",
      value: { kind: "builtin", name: "babyNumber", args: [] },
    },
    collect,
    move,
    collect,
    {
      type: "set",
      name: "b",
      value: { kind: "builtin", name: "backCount", args: [] },
    },
  ];
  const run = runProgram(task, program);
  assert.equal(run.status, "success", run.message);
  assert.deepEqual([run.variables.a, run.variables.b], [2, 2]);
});

test("Python, JavaScript und Blöcke: verlustfreie Umwandlung der neuen Befehle und Sensoren", () => {
  const task = world(["~~~~~~~~", "~>i1N.~~", "~~~~~~~~"]);
  const program: Program = [
    { type: "move" },
    { type: "collect" },
    { type: "putDown" },
    {
      type: "if",
      condition: "ice",
      then: [{ type: "move" }],
      otherwise: [{ type: "left" }],
    },
    {
      type: "while",
      condition: "gateShut",
      negate: true,
      body: [{ type: "move" }],
    },
    {
      type: "if",
      condition: {
        kind: "binary",
        op: "and",
        left: { kind: "sensor", sensor: "babyHere" },
        right: {
          kind: "binary",
          op: "<",
          left: { kind: "builtin", name: "backCount", args: [] },
          right: 3,
        },
      },
      then: [{ type: "collect" }],
      otherwise: [],
    },
    {
      type: "set",
      name: "n",
      value: { kind: "builtin", name: "babyNumber", args: [] },
    },
    {
      type: "if",
      condition: "nestHere",
      then: [{ type: "putDown" }],
      otherwise: [],
    },
    {
      type: "if",
      condition: "rock",
      then: [],
      otherwise: [
        {
          type: "if",
          condition: "turnipHere",
          then: [],
          otherwise: [
            {
              type: "if",
              condition: "burrowHere",
              then: [],
              otherwise: [{ type: "move" }],
            },
          ],
        },
      ],
    },
  ];
  const strip = (value: unknown): unknown => JSON.parse(JSON.stringify(value, (k, v) => (k === "id" ? undefined : v)));
  // Textsprachen
  for (const language of ["python", "javascript"] as const) {
    const code = toCode(program, language);
    assert.deepEqual(strip(fromCode(code, language, task)), strip(program), language);
  }
  const py = toCode(program, "python");
  assert.match(py, /put_down\(\)/);
  assert.match(py, /ice_ahead\(\)/);
  assert.match(py, /not \(gate_closed_ahead\(\)\)/);
  assert.match(py, /baby_here\(\)/);
  assert.match(py, /back_count\(\)/);
  assert.match(py, /n = baby_number\(\)/);
  assert.match(toCode(program, "javascript"), /putDown\(\);/);
  // Blöcke
  const workspace = workspaceForProgram(program);
  assert.deepEqual(strip(programFromWorkspace(workspace)), strip(program));
  const json = JSON.stringify(workspace);
  assert.match(json, /nut_senseAhead/);
  assert.match(json, /nut_senseHere/);
  assert.match(json, /nut_putDown/);
  assert.match(json, /nut_babyNumber/);
  assert.match(json, /nut_backCount/);
});

test("Dropdown-Blöcke: „vorne ist …?“ und „hier ist …?“ lesen sich als Sensoren", () => {
  const block = (type: string, field: string, value: string) => ({
    type: "nut_if",
    inputs: {
      CONDITION: { block: { type, fields: { [field]: value } } },
    },
  });
  const read = (b: object) =>
    programFromWorkspace({
      blocks: {
        languageVersion: 0,
        blocks: [{ type: "nut_start", inputs: { BODY: { block: b } } }],
      },
    });
  assert.deepEqual(
    (read(block("nut_senseAhead", "AHEAD", "path"))[0] as { condition: unknown }).condition,
    "path",
  );
  assert.deepEqual(
    (read(block("nut_senseAhead", "AHEAD", "water"))[0] as { condition: unknown }).condition,
    "water",
  );
  assert.deepEqual(
    (read(block("nut_senseHere", "HERE", "goal"))[0] as { condition: unknown }).condition,
    "goal",
  );
  assert.throws(() => read(block("nut_senseHere", "HERE", "unsinn")), /Sensor/);
});

test("Toolbox bietet die neuen Blöcke nur an, wenn die Aufgabe sie enthält", () => {
  const names = (available: string[]) =>
    JSON.stringify(
      taskToolbox({ ...world(["~~~~", "~>.~", "~~~~"]), available }),
    );
  const all = names(AVAILABLE);
  for (const type of [
    "nut_putDown",
    "nut_senseAhead",
    "nut_senseHere",
    "nut_babyNumber",
    "nut_backCount",
  ])
    assert.match(all, new RegExp(type));
  const few = names(["move", "if", "collect"]);
  assert.doesNotMatch(few, /nut_putDown/);
  // Die Sensor-Blöcke gibt es mit jeder Bedingung; nur ihr Menü wächst (Eis, Fels, … kommen später).
  assert.match(few, /nut_senseAhead/);
  assert.ok(!sensorMenus(["move", "if", "collect"]).ahead.has("ice"));
  assert.ok(sensorMenus(AVAILABLE).ahead.has("ice"));
  // Blockly kennt die Blöcke.
  for (const type of ["nut_putDown", "nut_senseAhead", "nut_senseHere", "nut_babyNumber", "nut_backCount"])
    assert.ok(Blockly.Blocks[type], type);
});

test("Prüfung: Sensoren und ablegen brauchen die Freigabe der Aufgabe", () => {
  const task = world(["~~~~", "~>.~", "~~~~"], { available: ["move", "if"] });
  assert.throws(
    () =>
      validateProgram(
        [{ type: "if", condition: "ice", then: [], otherwise: [] }],
        task,
      ),
    /noch nicht/,
  );
  assert.throws(() => validateProgram([{ type: "putDown" }], task), /noch nicht/);
  assert.doesNotThrow(() =>
    validateProgram([{ type: "if", condition: "path", then: [], otherwise: [] }], task),
  );
});

test("Bewertung: Nutria-Ziele werden gemeldet, bestehende Karotten-Aufgaben bleiben unberührt", () => {
  const task = world(["~~~~~~", "~>1N.~", "~~~~~~"], {
    expected: { position: false, babiesInNest: "all" },
  });
  const ok = evaluateProgram(task, [move, collect, move, putDown]);
  assert.equal(ok.status, "success", ok.message);
  const noDrop = evaluateProgram(task, [move, collect, move]);
  assert.equal(noDrop.status, "error");
  assert.match(noDrop.message, /ablegen/);
  const empty = evaluateProgram(task, []);
  assert.equal(empty.status, "error");
  // Schritt für Schritt: jeder Befehl zählt einmal.
  const steps = [...createExecution(task, [move, collect, move, putDown])];
  assert.equal(steps.at(-1)!.steps, 4);
});

test("Variable Welt: die Öffnungsrichtung der Baue dreht mit der Karte (relativ zum Start unverändert)", () => {
  const task = world(["~~~~~~~~~~", "~>.A~~A.F~", "~~~~~~~~~~"], { variableWorld: true, description: "t" } as Partial<Task>, [{ id: "A", oeffnungen: ["W", "O"] }]);
  for (let seed = 0; seed < 12; seed++) {
    const rotated = instantiateWorld(task, seed);
    const turns = (rotated.start.direction - task.start.direction + 4) % 4;
    assert.deepEqual(
      rotated.burrows?.map((b) => b.direction),
      task.burrows?.map((b) => (((b.direction ?? 0) + turns) % 4)),
      `Weltschlüssel ${seed}`,
    );
  }
});

/* ------------------------------ Höhen (docs/HOEHEN_KONZEPT.md) ------------------------------ */

/** Eine Welt mit Höhenstufen: `hoehen` sind die Zeilen wie im Levelformat (Ziffern 0 bis 3). */
const hworld = (karte: string[], hoehen: string[], extra: Partial<Task> = {}, baue?: Bau[]): Task => {
  const { fall, probleme } = rundeZuFall({ name: "t", karte, hoehen, ...(baue ? { baue } : {}) });
  assert.deepEqual(probleme, []);
  assert.ok(fall.heights, "Höhen werden gelesen");
  return world(karte, { heights: fall.heights, ...extra }, baue);
};
/** Das Gelände für die Rampe: das Steintor R (3, 2) steht eine Stufe unter der Wand (3, 1). */
const rampWorld = () =>
  hworld(
    ["~~~~~~~", "~.k..F~", "~..R..~", "~>r...~", "~~~~~~~"],
    ["0000000", "0111110", "0000000", "0000000", "0000000"],
  );
/** Der Zustand nach dem letzten Befehl (vor der Schlussbewertung): seine Meldung beschreibt den Schritt. */
const lastCommand = (task: Task, program: Program) => [...createExecution(task, program)].at(-2)!;
const ahead = (task: Task, condition: string, steps: Program = []) => {
  const before = runProgram(task, steps).direction;
  return runProgram(task, [
    ...steps,
    { type: "if", condition: condition as never, then: [right], otherwise: [] },
  ]).direction !== before;
};

test("Höhen: eine Stufe hinunter ist ein Hüpfer und zählt als ein Schritt, mehrmals hintereinander", () => {
  const task = hworld(["~~~~~~", "~>...~", "~~~~~~"], ["000000", "021000", "000000"]);
  const first = runProgram(task, [move]);
  assert.equal(first.status, "success");
  assert.equal(at(first), "2,1");
  assert.equal(first.steps, 1);
  assert.equal(lastCommand(task, [move]).message, "Nutrotto hüpft eine Stufe hinunter.");
  assert.deepEqual(first.trailKinds, ["hop"]);
  const second = runProgram(task, [move, move]);
  assert.equal(at(second), "3,1");
  assert.deepEqual(second.trailKinds, ["hop"]);
  assert.equal(second.steps, 2);
  // Gleich hoch ist ein normaler Schritt.
  const flat = runProgram(task, [move, move, move]);
  assert.equal(at(flat), "4,1");
  assert.deepEqual(flat.trailKinds, ["walk"]);
  assert.equal(lastCommand(task, [move, move, move]).message, "Nutrotto geht ein Feld vorwärts.");
});

test("Höhen: zwei oder mehr Stufen tiefer ist zu tief, das Programm stoppt", () => {
  const task = hworld(["~~~~~", "~>..~", "~~~~~"], ["00000", "03020", "00000"]);
  const result = runProgram(task, [move]);
  assert.equal(result.status, "error");
  assert.equal(result.message, "Zu tief – da springt Nutrotto nicht hinunter.");
  assert.equal(result.error?.code, "too_deep");
  assert.equal(at(result), "1,1", "Nutrotto bleibt stehen");
  // Drei Stufen: ebenso.
  const three = hworld(["~~~~~", "~>..~", "~~~~~"], ["00000", "03000", "00000"]);
  assert.equal(runProgram(three, [move]).error?.code, "too_deep");
});

test("Höhen: höher ist eine Wand; Nutrotto läuft nicht dagegen, sondern bleibt stehen", () => {
  const task = hworld(["~~~~~", "~>..~", "~~~~~"], ["00000", "01200", "00000"]);
  const result = runProgram(task, [move]);
  assert.equal(result.status, "error");
  assert.equal(
    result.message,
    "Die Kante ist zu hoch. Nach oben geht es nur durch einen Bau oder über eine Rampe.",
  );
  assert.equal(result.error?.code, "height_wall");
  assert.equal(at(result), "1,1");
  // Auch bei nur einer Stufe nach oben.
  assert.equal(runProgram(hworld(["~~~~~", "~>..~", "~~~~~"], ["00000", "00100", "00000"]), [move, move]).error?.code, "height_wall");
  // Flache Welten ändern sich nicht.
  assert.equal(runProgram(world(["~~~~~", "~>..~", "~~~~~"]), [move, move]).status, "success");
});

test("Höhen: ein Bau verbindet Ebenen wie ein Aufzug", () => {
  const task = hworld(
    ["~~~~~~~~", "~>.A~~~~", "~~~~~~~~", "~~~~~A.F", "~~~~~~~~"],
    ["00000000", "00000000", "00000000", "00000210", "00000000"],
    {},
    [{ id: "A", oeffnungen: ["N", "O"] }],
  );
  // Der Bau liegt unten (Höhe 0), das Partnerloch oben (Höhe 2): Nutrotto taucht oben auf und schaut nach rechts.
  const up = runProgram(task, [move, move]);
  assert.equal(up.status, "success");
  assert.equal(at(up), "5,3");
  assert.equal(up.direction, 1);
  assert.deepEqual(up.trailKinds, ["walk", "burrow"]);
  assert.equal(up.steps, 2);
  // Oben geht es mit Hüpfern weiter hinunter: 2 -> 1 -> 0.
  const down = runProgram(task, [move, move, move, move]);
  assert.equal(at(down), "7,3");
  assert.deepEqual(down.trailKinds, ["hop"]);
  // Ohne den Bau ist die Wand zu hoch.
  const wall = hworld(["~~~~~", "~>..~", "~~~~~"], ["00000", "00200", "00000"]);
  assert.equal(runProgram(wall, [move, move]).error?.code, "height_wall");
});

test("Höhen: das Steintor ist geschlossen, bis die Rübe gefressen ist, und kippt dann als Rampe in beide Richtungen", () => {
  const task = rampWorld();
  // Vorher: das Tor steht und versperrt den Weg wie bisher.
  const closed = runProgram(task, [move, move, left, move]);
  assert.equal(closed.status, "error");
  assert.equal(closed.error?.code, "stone_gate");
  assert.equal(at(closed), "3,3");
  // Auch die Wand daneben bleibt eine Wand.
  const wall = runProgram(task, [move, left, move, move]);
  assert.equal(wall.error?.code, "height_wall", "neben dem Tor ist die Kante zu hoch");
  // Nachher: Rübe fressen, zum Tor gehen, hinauf über die Rampe.
  const eat: Program = [move, collect, move, left, move];
  const atGate = runProgram(task, eat);
  assert.equal(atGate.status, "success", atGate.message);
  assert.equal(at(atGate), "3,2");
  const climbed = runProgram(task, [...eat, move]);
  assert.equal(climbed.status, "success", climbed.message);
  assert.equal(at(climbed), "3,1");
  assert.equal(lastCommand(task, [...eat, move]).message, "Nutrotto klettert über die Rampe hinauf.");
  assert.deepEqual(climbed.trailKinds, ["ramp"]);
  assert.equal(climbed.steps, 6);
  // Zurück hinunter über dieselbe Rampe (kein Hüpfer), und oben ist es kein Zaubertrick: neben der Rampe bleibt die Wand.
  const back = runProgram(task, [...eat, move, left, left, move]);
  assert.equal(at(back), "3,2");
  assert.equal(lastCommand(task, [...eat, move, left, left, move]).message, "Nutrotto geht über die Rampe hinunter.");
  assert.deepEqual(back.trailKinds, ["ramp"]);
  // Oben neben der Rampe ist die Kante zu hoch.
  const sideWall = runProgram(task, [...eatRamp, move, move, left, move, move]);
  assert.equal(sideWall.error?.code, "height_wall", "neben der Rampe ist die Kante zu hoch");
});

/** Rampe (3, 2): Fuß (3, 3), oben (3, 1). Die Rübe liegt auf (2, 3), Nutrotto startet auf (1, 3) und schaut nach rechts. */
const eatRamp: Program = [move, collect];
const toFoot: Program = [...eatRamp, move, left];
const rampSideMessage = "Auf die Rampe kommt Nutrotto nur von vorne – von der Seite ist sie zu schräg.";

test("Rampe: das gekippte Torfeld betritt man nur vom Fuß her oder von oben, von der Seite verweigert Nutrotto und bleibt stehen", () => {
  const task = rampWorld();
  // Von der Seite (von rechts, auf gleicher Höhe wie das Torfeld) hinauf.
  const sideIn = runProgram(task, [...eatRamp, left, move, right, move]);
  assert.equal(sideIn.status, "error");
  assert.equal(sideIn.error?.code, "ramp_side");
  assert.equal(sideIn.message, rampSideMessage);
  assert.equal(at(sideIn), "2,2", "Nutrotto bleibt stehen");
  // Auch von links.
  const fromLeft = runProgram(task, [move, left, move, right, move]);
  assert.equal(fromLeft.error?.code, "stone_gate", "vor dem Fressen ist das Tor geschlossen");
  // Verlassen zur Seite.
  const sideOut = runProgram(task, [...toFoot, move, right, move]);
  assert.equal(sideOut.error?.code, "ramp_side");
  assert.match(sideOut.message, /zur Seite ist sie zu schräg/);
  assert.equal(at(sideOut), "3,2");
  const sideOutLeft = runProgram(task, [...toFoot, move, left, move]);
  assert.equal(sideOutLeft.error?.code, "ramp_side");
  // Vom Fuß her hinauf und von oben wieder zum Fuß hinunter.
  const up = runProgram(task, [...toFoot, move, move]);
  assert.equal(up.status, "success", up.message);
  assert.equal(at(up), "3,1");
  const down = runProgram(task, [...toFoot, move, move, left, left, move, move]);
  assert.equal(at(down), "3,3");
  assert.equal(down.error, undefined);
  assert.deepEqual(down.trailKinds, ["walk"]);
  // Drehen auf der Rampe ist erlaubt.
  const turned = runProgram(task, [...toFoot, move, right, left, left, right]);
  assert.equal(turned.error, undefined, turned.message);
  assert.equal(at(turned), "3,2");
  assert.equal(turned.direction, 0);
});

test("Rampe: Sensoren von der Seite sehen sie als nicht frei, Eis hält davor an", () => {
  const task = rampWorld();
  const beside: Program = [...eatRamp, left, move, right];
  assert.equal(ahead(task, "path", beside), false, "von der Seite ist die Rampe nicht frei");
  assert.equal(ahead(task, "wall", beside), true, "von der Seite ist sie wie eine Wand");
  assert.equal(ahead(task, "path", toFoot), true, "von vorne ist sie frei");
  assert.equal(ahead(task, "wall", toFoot), false);
  // Auf der Rampe: zur Seite nicht frei.
  assert.equal(ahead(task, "path", [...toFoot, move, right]), false);
  // Eis von der Seite: Nutrotto rutscht bis vor die Rampe und bleibt stehen, ohne Fehler.
  const ice = hworld(
    ["~~~~~~~", "~.k..F~", "~>iR..~", "~r....~", "~~~~~~~"],
    ["0000000", "0111110", "0000000", "0000000", "0000000"],
  );
  const slide = runProgram(ice, [right, move, collect, right, right, move, right, move]);
  assert.equal(slide.error, undefined, slide.message);
  assert.equal(at(slide), "2,2", "gerutscht bis vor die Rampe");
  // Wasser darunter ändert nichts: das Torfeld bleibt eine Rampe.
});

test("Höhen: Eis rutscht über die Kante, hüpft hinunter und bleibt auf festem Boden stehen", () => {
  const stop = hworld(["~~~~~~~~~", "~>iii..#~", "~~~~~~~~~"], ["000000000", "022221100", "000000000"]);
  const result = runProgram(stop, [move]);
  assert.equal(result.status, "success", result.message);
  assert.equal(at(result), "5,1", "gerutscht und eine Stufe hinuntergehüpft");
  assert.equal(result.steps, 1, "ein Befehl, ein Schritt");
  assert.equal(lastCommand(stop, [move]).message, "Nutrotto rutscht über das Eis und hüpft eine Stufe hinunter.");
  assert.deepEqual(result.trailKinds, ["walk", "walk", "walk", "hop"]);
  assert.deepEqual(result.trail?.map((p) => p.x), [1, 2, 3, 4, 5]);
});

test("Höhen: ist das Landefeld Eis, rutscht Nutrotto nach dem Hüpfer weiter", () => {
  const task = hworld(["~~~~~~~~~~", "~>iiiii..~", "~~~~~~~~~~"], ["0000000000", "0222111000", "0000000000"]);
  const result = runProgram(task, [move]);
  assert.equal(result.status, "success", result.message);
  assert.equal(at(result), "7,1", "über zwei Eisfelder und eine Kante bis auf festen Boden");
  assert.deepEqual(result.trailKinds, ["walk", "walk", "hop", "walk", "walk", "hop"]);
  assert.equal(result.steps, 1);
  // Vor einer Wand und vor einer zu tiefen Kante hält er an wie vor einem Fels, ohne Fehler.
  const wall = hworld(["~~~~~~~", "~>iii.~", "~~~~~~~"], ["0000000", "0222300", "0000000"]);
  const stoppedWall = runProgram(wall, [move]);
  assert.equal(stoppedWall.status, "success", stoppedWall.message);
  assert.equal(at(stoppedWall), "3,1");
  const deep = hworld(["~~~~~~~", "~>iii.~", "~~~~~~~"], ["0000000", "0222000", "0000000"]);
  const stoppedDeep = runProgram(deep, [move]);
  assert.equal(stoppedDeep.status, "success", stoppedDeep.message);
  assert.equal(at(stoppedDeep), "3,1");
});

test("Höhen: bauen geht nur auf gleicher Höhe", () => {
  const same = hworld(["~~~~~", "~>=.~", "~~~~~"], ["00000", "01100", "00000"], {}, undefined);
  assert.equal(runProgram(same, [build]).status, "success", "Ufer und Schilfstelle auf Höhe 1");
  const other = hworld(["~~~~~", "~>=.~", "~~~~~"], ["00000", "00100", "00000"]);
  const result = runProgram(other, [build]);
  assert.equal(result.status, "error");
  assert.equal(result.error?.code, "bridge_height");
  assert.match(result.message, /anderen Höhe/);
  assert.deepEqual(result.built ?? [], []);
  // Die Brücke liegt auf Uferhöhe; hinter ihr geht es mit einem Hüpfer hinunter.
  const hop = hworld(["~~~~~", "~>=.~", "~~~~~"], ["00000", "01100", "00000"]);
  const over = runProgram(hop, [build, move, move]);
  assert.equal(over.status, "success", over.message);
  assert.equal(at(over), "3,1");
  assert.deepEqual(over.trailKinds, ["hop"]);
});

test("Höhen: die Sensoren Kante und Wand, und „Weg frei“ zählt eine Stufe hinunter als frei", () => {
  const task = hworld(["~~~~~~~", "~>....~", "~~~~~~~"], ["0000000", "0213000", "0000000"]);
  // Start auf Höhe 2, vorne Höhe 1: Kante, kein Fels, frei.
  assert.equal(ahead(task, "edge"), true);
  assert.equal(ahead(task, "wall"), false);
  assert.equal(ahead(task, "path"), true);
  // Auf Höhe 1, vorne Höhe 3: Wand, nicht frei, keine Kante.
  assert.equal(ahead(task, "wall", [move]), true);
  assert.equal(ahead(task, "edge", [move]), false);
  assert.equal(ahead(task, "path", [move]), false);
  assert.equal(ahead(task, "rock", [move]), false, "eine Wand ist kein Fels");
  // Zwei Stufen tiefer ist keine Kante (zu tief) und nicht frei, aber auch keine Wand.
  const deep = hworld(["~~~~~", "~>..~", "~~~~~"], ["00000", "02000", "00000"]);
  assert.equal(ahead(deep, "edge"), false);
  assert.equal(ahead(deep, "wall"), false);
  assert.equal(ahead(deep, "path"), false);
  // Gleiche Höhe: nichts davon, frei.
  assert.equal(ahead(task, "edge", [move, move, move]), false);
  // Flache Welten: keine Kante, keine Wand.
  const flat = world(["~~~~", "~>.~", "~~~~"]);
  assert.equal(ahead(flat, "edge"), false);
  assert.equal(ahead(flat, "wall"), false);
  // Auf der gekippten Rampe ist die Wand keine Wand mehr.
  const ramp = rampWorld();
  const atGate: Program = [move, collect, move, left, move];
  assert.equal(ahead(ramp, "wall", atGate), false);
  assert.equal(ahead(ramp, "path", atGate), true);
  assert.equal(ahead(ramp, "wall", [move, left, move]), true, "neben dem Tor bleibt die Wand eine Wand");
  assert.equal(ahead(ramp, "wall", [move, move, left]), false, "ein Steintor davor ist „Tor zu“, keine Wand");
  assert.equal(ahead(ramp, "gateShut", [move, move, left]), true);
});

test("Höhen: Kante und Wand haben Namen in Python und JavaScript und gehen verlustfrei hin und zurück", () => {
  const task = hworld(["~~~~", "~>.~", "~~~~"], ["0000", "0100", "0000"]);
  const program: Program = [
    { type: "if", condition: "edge", then: [move], otherwise: [{ type: "if", condition: "wall", then: [left], otherwise: [] }] },
  ];
  const withoutIds = (value: unknown) =>
    JSON.parse(JSON.stringify(value, (key, v) => (key === "id" ? undefined : v)));
  for (const language of ["python", "javascript"] as const) {
    const code = toCode(program, language);
    assert.match(code, language === "python" ? /edge_ahead\(\)/ : /edgeAhead\(\)/);
    assert.match(code, language === "python" ? /wall_ahead\(\)/ : /wallAhead\(\)/);
    assert.deepEqual(withoutIds(fromCode(code, language, task)), withoutIds(program), language);
  }
  assert.deepEqual(
    withoutIds(programFromWorkspace(workspaceForProgram(program))),
    withoutIds(program),
    "Blöcke",
  );
  // Gesperrt, solange das Menü der Aufgabe sie nicht kennt.
  const named: Task = { ...task, available: ["move", "if", "senseAhead", "ice"] };
  assert.throws(() => validateProgram([{ type: "if", condition: "edge", then: [], otherwise: [] }], named), /noch nicht/);
  assert.doesNotThrow(() =>
    validateProgram([{ type: "if", condition: "edge", then: [], otherwise: [] }], { ...named, available: [...named.available, "edge"] }),
  );
});

test("Höhen: die Menüeinträge Kante und Wand erscheinen nur mit Höhen oder wenn der Vorrat sie nennt", () => {
  const flatMenu = sensorMenus(AVAILABLE).ahead;
  assert.ok(flatMenu.has("rock") && !flatMenu.has("edge") && !flatMenu.has("wall"), "flache Aufgabe");
  const tallMenu = sensorMenus(AVAILABLE, { heights: [[0, 1]] }).ahead;
  assert.ok(tallMenu.has("edge") && tallMenu.has("wall") && tallMenu.has("rock"), "Aufgabe mit Höhen");
  const flatHeights = sensorMenus(AVAILABLE, { heights: [[0, 0]] }).ahead;
  assert.ok(!flatHeights.has("edge"), "nur Nullen sind flach");
  // Einzeln im Vorrat genannt, gelten nur die genannten Einträge.
  const named = sensorMenus(["if", "senseAhead", "ice", "edge"]).ahead;
  assert.ok(named.has("ice") && named.has("edge") && !named.has("wall") && !named.has("rock"));
  assert.ok(!sensorMenus(["move", "if"], { heights: [[1]] }).ahead.has("edge"), "ohne das Menü gibt es nichts");
});

test("Höhen: Varianten drehen die Höhen mit der Karte", () => {
  const karte = ["~~~~~~~", "~>.A.F~", "~#...~~", "~.k.A~~", "~~~~~~~"];
  const hoehen = ["0000000", "0112200", "0030000", "0120100", "0000000"];
  const task = hworld(karte, hoehen, { variableWorld: true } as Partial<Task>, [{ id: "A", oeffnungen: ["N", "S"] }]);
  const key = (x: number, z: number) => `${x},${z}`;
  // Höhe je Landfeld, gefunden über das Feld relativ zum Start (gleiche Drehung wie die Welt).
  const heightsOf = (t: Task) => {
    const found = new Map<string, number>();
    t.world.forEach((row, z) => [...row].forEach((tile, x) => {
      if (tile !== "~") found.set(key(x, z), t.heights?.[z]?.[x] ?? 0);
    }));
    return found;
  };
  const sorted = (map: Map<string, number>) => [...map.values()].sort().join("");
  const original = sorted(heightsOf(task));
  let rotatedAtLeastOnce = false;
  for (let seed = 1; seed <= 16; seed++) {
    const variant = instantiateWorld(task, seed);
    assert.equal(variant.heights?.length, variant.world.length, `Weltschlüssel ${seed}: gleich viele Zeilen`);
    assert.ok(variant.heights?.every((row) => row.length === variant.world[0].length), `Weltschlüssel ${seed}: gleich breit`);
    assert.equal(sorted(heightsOf(variant)), original, `Weltschlüssel ${seed}: dieselben Höhen auf den Landfeldern`);
    // Start, Fahne und Bau behalten ihre Höhe.
    assert.equal(variant.heights![variant.start.z][variant.start.x], task.heights![task.start.z][task.start.x]);
    assert.equal(variant.heights![variant.goal.z][variant.goal.x], task.heights![task.goal.z][task.goal.x]);
    const burrowHeights = (t: Task) => t.burrows!.map((b) => t.heights![b.position.z][b.position.x]).sort();
    assert.deepEqual(burrowHeights(variant), burrowHeights(task));
    // Die Höhe hängt am Feld: die Wand (Höhe 3) bleibt neben dem Fels (#) liegen.
    const rock = variant.world.flatMap((row, z) => [...row].map((tile, x) => ({ tile, x, z }))).find((c) => c.tile === "#")!;
    const wall = [{ x: 0, z: 1 }, { x: 0, z: -1 }, { x: 1, z: 0 }, { x: -1, z: 0 }].find(
      (d) => variant.heights?.[rock.z + d.z]?.[rock.x + d.x] === 3,
    );
    assert.ok(wall, `Weltschlüssel ${seed}: Höhe 3 liegt nebenan wie vorher`);
    if (variant.start.direction !== task.start.direction) rotatedAtLeastOnce = true;
  }
  assert.ok(rotatedAtLeastOnce, "mindestens eine Variante ist gedreht");
});

test("Levelformat: „hoehen“ wird gelesen, geschrieben und geprüft (Größe, Ziffern, Rampe, Schilfstelle, Einbahnwege)", async () => {
  const original = nutriaLevel.find((doc) => doc.id === "nutria-hoehen")!;
  const befunde = async (change: (doc: typeof original) => void) => {
    const doc = structuredClone(original);
    change(doc);
    return (await pruefeLevel(doc)).befunde;
  };
  assert.deepEqual((await pruefeLevel(original)).befunde, [], "das Beispiel ist fehlerfrei und ohne Warnung");
  // Lesen und Zurückschreiben bleibt gleich.
  const { fall } = rundeZuFall(original.runden[0]);
  assert.equal(fall.heights?.length, original.runden[0].karte.length);
  assert.deepEqual(fallZuRunde({ ...fall, name: "x" } as never, "x").hoehen, original.runden[0].hoehen);
  // Ohne Angabe sind alle Felder Höhe 0 (alte Level bleiben gültig).
  assert.equal(rundeZuFall({ name: "t", karte: ["~~~", "~>~", "~~~"] }).fall.heights, undefined);
  // Größe.
  const kurz = await befunde((doc) => doc.runden[0].hoehen!.pop());
  assert.ok(kurz.some((b) => b.stufe === "fehler" && /Zeilen/.test(b.meldung)), JSON.stringify(kurz));
  const schmal = await befunde((doc) => (doc.runden[0].hoehen![2] = "0111"));
  assert.ok(schmal.some((b) => b.stufe === "fehler" && /Zeichen lang/.test(b.meldung)), JSON.stringify(schmal));
  // Ziffern.
  const ziffer = await befunde((doc) => (doc.runden[0].hoehen![1] = "02222211900"));
  assert.ok(ziffer.some((b) => b.stufe === "fehler" && /Ungültige Höhe/.test(b.meldung)), JSON.stringify(ziffer));
  // Das Steintor steht zwei Stufen unter der Wand: keine Rampe.
  const tief = await befunde((doc) => (doc.runden[0].hoehen![2] = "00111110000".slice(0, 11)));
  assert.ok(tief.some((b) => b.stufe === "fehler" && /Stufen unter dem Nachbarfeld/.test(b.meldung)), JSON.stringify(tief));
  // Die Rampe hat keinen Fuß (das Feld gegenüber der Wand ist Wasser): sie wäre nie benutzbar.
  const ohneFuss = await befunde((doc) => (doc.runden[0].karte[3] = "~~.~r~~A~~~"));
  assert.ok(ohneFuss.some((b) => b.stufe === "fehler" && /hat keinen Fuß/.test(b.meldung)), JSON.stringify(ohneFuss));
  // Ein Bau, dessen Öffnung aufs Wasser zeigt: Nutrotto käme nach dem Auftauchen nicht vorwärts.
  const aufsWasser = await befunde((doc) => (doc.runden[0].baue = [{ id: "A", oeffnungen: ["O", "W"] }]));
  assert.ok(aufsWasser.some((b) => b.stufe === "warnung" && /öffnet sich nach rechts, aber dort ist Wasser/.test(b.meldung)), JSON.stringify(aufsWasser));
  // Die Schilfstelle liegt auf anderer Höhe als ihre Ufer.
  const schilf = structuredClone(nutriaLevel.find((doc) => doc.id === "nutria-schilfbruecke")!);
  schilf.runden[0].hoehen = schilf.runden[0].karte.map((zeile) => [...zeile].map((c) => (c === "=" ? "2" : "0")).join(""));
  const schilfBefunde = (await pruefeLevel(schilf)).befunde;
  assert.ok(schilfBefunde.some((b) => b.stufe === "fehler" && /Schilfstelle/.test(b.meldung)), JSON.stringify(schilfBefunde));
  // Einbahnweg: die Fahne ist nur über ein Feld erreichbar, das man nur hinunter betreten kann.
  const einbahn = await befunde((doc) => (doc.runden[0].hoehen![1] = "02222211200"));
  assert.ok(einbahn.some((b) => b.stufe === "warnung" && /wegen der Höhen/.test(b.meldung)), JSON.stringify(einbahn));
});
