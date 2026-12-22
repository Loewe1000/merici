import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Programme werden mit den englischen (kanonischen) Namen geschrieben; der Parser versteht beide Sprachen.
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { getTask } from "../../src/course/tasks.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { getUniverse, UniverseError } from "../../src/course/universes/index.ts";
import {
  MAX_BEATS,
  MUSIK_STEP_MS,
  haltezeit,
  naechsterStart,
  beatText,
  buildNotes,
  cardOf,
  firstProblem,
  karteSetup,
  musik,
  notesAsText,
  parseNotes,
  pitchHz,
  positionText,
  targetOf,
  toPitch,
  toneName,
  type MusikRandom,
  type MusikSetup,
  type MusikState,
} from "../../src/course/universes/musik.ts";
import { SPIELUHR, STUFEN, MASTER, stufe } from "../../src/ui/course/universes/musikAudio.ts";

const run = (state: MusikState, setup: MusikSetup, name: string, ...args: (number | string)[]) =>
  musik.run(state, name, args, setup);
const ask = (state: MusikState, setup: MusikSetup, name: string) => musik.ask(state, name, [], setup);
const fresh = (setup: Partial<MusikSetup> = {}) => {
  const full: MusikSetup = { melody: "0:1", ...setup };
  return { setup: full, state: musik.create(full) };
};

/** Eine kleine Welt als Aufgabe für den Interpreter. */
const world = (setup: MusikSetup, available: string[], extra: Partial<Task> = {}): Task =>
  ({
    id: "t",
    title: "t",
    subtitle: "t",
    description: "t",
    concept: "t",
    difficulty: 1,
    universe: "musik",
    universeSetup: setup,
    world: ["..."],
    start: { x: 1, z: 1, direction: 1 },
    goal: { x: 1, z: 1 },
    carrots: [],
    available,
    hint: "",
    starter: [],
    solution: [],
    optimalSteps: 0,
    expected: { position: false, collected: 0 },
    ...extra,
  }) as Task;
const ALL = [
  "play", "rest", "drum", "setInstrument", "setVolume", "playCard", "bar", "beat", "isAccent", "isUnaccented",
  "cardHasNotes", "repeat", "if", "while", "for", "set", "change", "math", "logic", "write", "read", "define", "call",
  "return", "lists", "item", "length",
];
const play = (setup: MusikSetup, source: string, inputs?: unknown[]) => {
  const task = world(setup, ALL, inputs ? { inputs: inputs as never } : {});
  return evaluateProgram(task, fromCode(source, "python", task));
};

// ---------------------------------------------------------------- Töne und Notentext

test("Töne: Zahl und Name sind dasselbe, c bis h, dann c2 bis h2, dann c3", () => {
  const names = Array.from({ length: 15 }, (_, i) => toneName(i));
  assert.deepEqual(names, ["c1", "d1", "e1", "f1", "g1", "a1", "h1", "c2", "d2", "e2", "f2", "g2", "a2", "h2", "c3"]);
  names.forEach((name, i) => {
    assert.equal(toPitch(name), i, name);
    if (i < 7) assert.equal(toPitch(name[0]), i, "„c“ ohne Ziffer ist c1");
    assert.equal(toPitch(i), i);
  });
  assert.equal(toPitch("b"), undefined, "b ist kein Name für h");
  assert.equal(toPitch("C"), 0);
  for (const bad of [-1, 15, 1.5, "x", "c4", "", "d3", true as never, undefined]) assert.equal(toPitch(bad as never), undefined, String(bad));
});

test("Klang: C-Dur-Leiter ab 262 Hz, Töne wachsen, höchster Ton unter 2,2 kHz", () => {
  assert.ok(Math.abs(pitchHz(0) - 261.63) < 0.01);
  assert.ok(Math.abs(pitchHz(7) - 523.25) < 0.02, "das hohe c ist eine Oktave höher");
  assert.ok(Math.abs(pitchHz(4) / pitchHz(0) - 2 ** (7 / 12)) < 1e-9, "g ist eine Quinte über c");
  for (let i = 1; i <= 14; i++) assert.ok(pitchHz(i) > pitchHz(i - 1));
  assert.ok(pitchHz(14) < 1100);
});

test("Klang: Lautstärke ist begrenzt und die Stufen steigen", () => {
  assert.ok(MASTER <= 0.35, "Höchstlautstärke vor dem Ausgang");
  assert.deepEqual([...STUFEN].sort((a, b) => a - b), [...STUFEN]);
  assert.equal(STUFEN[4], 1);
  assert.ok(STUFEN[0] >= 0.1 && STUFEN[0] <= 0.25, "Stufe 1 ist noch zu hören");
  assert.equal(stufe(9), 1);
  assert.equal(stufe(0), STUFEN[0]);
  // Alle Obertöne zusammen übersteigen den Grundton nicht um mehr als die Hälfte.
  assert.ok(SPIELUHR.reduce((sum, teil) => sum + teil.pegel, 0) <= 1.6);
  assert.ok(SPIELUHR.every((teil) => teil.abklingen > 0 && teil.abklingen <= 1.5), "Töne klingen schnell ab");
});

test("Notentext: Dauer, Pause, Trommeln, Lautstärke, Flöte, Taktstrich", () => {
  const { notes, end } = buildNotes("0:1 r:1 d:2@5~f | T:0.5 t:0.5 e2:3", { perBar: 4 });
  assert.equal(end, 8);
  assert.deepEqual(
    notes.map((n) => [n.lane, n.pitch, n.start, n.dur, n.vel, n.inst]),
    [
      ["ton", 0, 0, 1, 3, "spieluhr"],
      ["ton", 1, 2, 2, 5, "floete"],
      ["trommel", 1, 4, 0.5, 3, "spieluhr"],
      ["trommel", 0, 4.5, 0.5, 3, "spieluhr"],
      ["ton", 9, 5, 3, 3, "spieluhr"],
    ],
  );
  assert.throws(() => parseNotes("x"), /kein Zeichen/);
  assert.throws(() => parseNotes("15"), /kein Ton/);
  assert.throws(() => parseNotes("0:0.3"), /¼/);
  assert.throws(() => parseNotes("0:0"), /¼/);
  assert.throws(() => buildNotes("0:1 | 0:1", { perBar: 4 }), /Taktstrich/);
  assert.doesNotThrow(() => buildNotes("0:1 0:1 0:1 | 0:1 0:1 0:1 |", { perBar: 3 }));
});

test("Takt und Schlag für Menschen: ab 1, mit Brüchen", () => {
  assert.equal(positionText(0), "Takt 1, Schlag 1");
  assert.equal(positionText(6.5), "Takt 2, Schlag 3½");
  assert.equal(positionText(4), "Takt 2, Schlag 1");
  assert.equal(positionText(3, 3), "Takt 2, Schlag 1");
  assert.equal(beatText(0.25), "1¼");
  assert.equal(beatText(1.75), "2¾");
  const text = notesAsText(buildNotes("0:1 1:2 r:1 | T:1 e2:1", { perBar: 4 }).notes);
  assert.deepEqual(text, ["Takt 1: c1 · d1 (2 Schläge) · Pause (1 Schlag)", "Takt 2: große Trommel · e2"]);
  assert.deepEqual(notesAsText(buildNotes("0:1@5", {}).notes, 4, true), ["Takt 1: c1 (Lautstärke 5)"]);
  assert.deepEqual(notesAsText(buildNotes("4:1 2:1 r:2 | 4:1 2:1").notes), ["Takt 1: g1 · e1 · Pause (2 Schläge)", "Takt 2: g1 · e1"]);
});

// ---------------------------------------------------------------- Befehle und Sensoren

test("spiele rückt die Spieluhr weiter, Pause und Trommel auch; Zahl und Name gelten gleich", () => {
  const { setup, state } = fresh();
  assert.match(run(state, setup, "play", 2, 1), /Ton e1 \(Zahl 2\), 1 Schlag, ab Takt 1, Schlag 1/);
  run(state, setup, "play", "g", 2);
  run(state, setup, "rest", 0.5);
  run(state, setup, "drum", "gross", 0.5);
  run(state, setup, "drum", "klein", 1);
  assert.equal(state.time, 5);
  assert.deepEqual(
    state.notes.map((n) => [n.lane, n.pitch, n.start, n.dur]),
    [["ton", 2, 0, 1], ["ton", 4, 1, 2], ["trommel", 1, 3.5, 0.5], ["trommel", 0, 4, 1]],
  );
  assert.equal(state.notes[0].inst, "spieluhr");
  assert.equal(state.notes[0].vel, 3);
});

test("Instrument und Lautstärke gelten für alle folgenden Töne", () => {
  const { setup, state } = fresh();
  run(state, setup, "setInstrument", "floete");
  run(state, setup, "setVolume", 5);
  run(state, setup, "play", 0, 1);
  run(state, setup, "setInstrument", "spieluhr");
  run(state, setup, "setVolume", 1);
  run(state, setup, "play", 0, 1);
  assert.deepEqual(state.notes.map((n) => [n.inst, n.vel]), [["floete", 5], ["spieluhr", 1]]);
});

test("Fehlermeldungen sind deutsch und sagen, was zu tun ist", () => {
  const { setup, state } = fresh();
  const fails = (name: string, args: (number | string)[], pattern: RegExp) =>
    assert.throws(
      () => run(state, setup, name, ...args),
      (error) => error instanceof UniverseError && pattern.test(error.message),
      `${name}(${args})`,
    );
  fails("play", [15, 1], /Diesen Ton gibt es nicht: 15\. Töne sind Zahlen von 0 \(c1\) bis 14/);
  fails("play", [-1, 1], /Diesen Ton gibt es nicht/);
  fails("play", [1.5, 1], /Diesen Ton gibt es nicht/);
  fails("play", ["x", 1], /Diesen Ton gibt es nicht/);
  fails("play", [0, 0], /mehr als 0 und höchstens 8/);
  fails("play", [0, 9], /mehr als 0 und höchstens 8/);
  fails("play", [0, 0.3], /ganze, halbe oder viertel Schläge/);
  fails("play", [0, "a"], /braucht eine Dauer als Zahl/);
  fails("rest", [0], /mehr als 0/);
  fails("drum", ["mittel", 1], /große oder die kleine/);
  fails("setInstrument", ["geige"], /Spieluhr oder Flöte/);
  fails("setVolume", [0], /von 1 \(leise\) bis 5 \(laut\)/);
  fails("setVolume", [6], /von 1 \(leise\) bis 5 \(laut\)/);
  fails("setVolume", [2.5], /ganze Zahlen/);
  fails("playCard", [], /Hier gibt es keine Notenkarte/);
  // Nichts ist verändert worden, wenn ein Befehl scheitert.
  assert.equal(state.notes.length, 0);
  assert.equal(state.time, 0);
});

test("Die Notenrolle hat Platz für 64 Schläge", () => {
  const { setup, state } = fresh();
  for (let i = 0; i < MAX_BEATS / 4; i++) run(state, setup, "play", 0, 4);
  assert.equal(state.time, MAX_BEATS);
  assert.throws(() => run(state, setup, "play", 0, 1), /Notenrolle ist voll/);
  assert.throws(() => run(state, setup, "rest", 1), /Notenrolle ist voll/);
  assert.throws(() => run(state, setup, "drum", "klein", 1), /Notenrolle ist voll/);
  // Eine Endlosschleife endet mit dieser Meldung statt erst am Schrittlimit.
  const result = play({ melody: "0:1" }, "while True:\n    play(0, 1)\n");
  assert.equal(result.status, "error");
  assert.match(result.message, /Notenrolle ist voll|nicht erlaubt|Endlos|Schritte/);
});

test("Sensoren: Takt, Schlag, betont, unbetont; auch im 3er-Takt", () => {
  const { setup, state } = fresh();
  const read = () => [ask(state, setup, "bar"), ask(state, setup, "beat"), ask(state, setup, "isAccent"), ask(state, setup, "isUnaccented")];
  assert.deepEqual(read(), [1, 1, true, false]);
  run(state, setup, "play", 0, 1);
  assert.deepEqual(read(), [1, 2, false, true]);
  run(state, setup, "rest", 2.5);
  assert.deepEqual(read(), [1, 4, false, true], "3,5 liegt auf Schlag 4 (halber Schlag zählt zum 4.)");
  run(state, setup, "rest", 0.5);
  assert.deepEqual(read(), [2, 1, true, false]);
  const waltz = fresh({ beatsPerBar: 3 });
  for (const expected of [[1, 1, true], [1, 2, false], [1, 3, false], [2, 1, true]]) {
    assert.deepEqual([ask(waltz.state, waltz.setup, "bar"), ask(waltz.state, waltz.setup, "beat"), ask(waltz.state, waltz.setup, "isAccent")], expected);
    run(waltz.state, waltz.setup, "drum", "klein", 1);
  }
});

test("Notenkarte: spieleKarte nimmt die nächste Note (Ton oder Pause), Sensor sagt, ob noch welche da sind", () => {
  const { setup, state } = fresh({ card: "2:1 r:2 4:0.5" });
  assert.equal(cardOf(setup).length, 3);
  assert.equal(ask(state, setup, "cardHasNotes"), true);
  assert.match(run(state, setup, "playCard"), /Von der Karte: e1, 1 Schlag/);
  assert.match(run(state, setup, "playCard"), /Pause von 2 Schlägen/);
  run(state, setup, "playCard");
  assert.equal(ask(state, setup, "cardHasNotes"), false);
  assert.deepEqual(state.notes.map((n) => [n.pitch, n.start, n.dur]), [[2, 0, 1], [4, 3, 0.5]]);
  assert.throws(() => run(state, setup, "playCard"), /Notenkarte ist leer/);
});

test("Schon vorhandene Noten (given) liegen auf der Rolle, die Spieluhr steht dahinter, sie gehören zur Vorlage", () => {
  const { setup, state } = fresh({ given: "4:1.5", melody: "t:0.5 t:0.5" });
  assert.equal(state.time, 1.5);
  assert.equal(state.notes[0].fest, true);
  assert.deepEqual(targetOf(setup).map((n) => [n.lane, n.pitch, n.start, !!n.fest]), [["ton", 4, 0, true], ["trommel", 0, 1.5, false], ["trommel", 0, 2, false]]);
  assert.equal(musik.stats!(state, setup)[0].value, "0 von 2", "fest vorhandene Noten zählen nicht als gespielt");
});

test("Zählung: Töne bis zum ersten Fehler; eine Pause am Ende zählt als Posten, nie „4 von 4“ neben einem Fehler", () => {
  const a = fresh({ melody: "0:1 1:1 2:1 3:1" });
  run(a.state, a.setup, "play", 0, 1);
  run(a.state, a.setup, "play", 1, 1);
  run(a.state, a.setup, "play", 3, 1);
  run(a.state, a.setup, "play", 3, 1);
  assert.equal(musik.stats!(a.state, a.setup)[0].value, "2 von 4");
  const b = fresh({ melody: "0:1 1:1" });
  run(b.state, b.setup, "play", 0, 1);
  run(b.state, b.setup, "play", 1, 1);
  assert.equal(musik.stats!(b.state, b.setup)[0].value, "2 von 2");
  run(b.state, b.setup, "rest", 2);
  assert.equal(musik.stats!(b.state, b.setup)[0].value, "2 von 3");
});

test("Zeitplan des Laufs: nahtlos hinter dem geplanten Ende; Vorlauf nur nach Stille; Haltezeit lässt Platz für den nächsten Schritt", () => {
  assert.equal(naechsterStart(1000, 1300, 700), 1300, "Musik läuft noch: kein Murmelflug-Loch, auch wenn das Ende nahe liegt");
  assert.equal(naechsterStart(1000, 1000, 700), 1000);
  assert.equal(naechsterStart(1000, 900, 700), 1700, "verklungen: neu mit Vorlauf");
  assert.equal(naechsterStart(1000, 0, 0), 1000);
  // Simulation: Schlag zu 300 ms, Schritt 40 ms, Murmelflug 700 ms. Jeder Befehl kommt, wenn die Haltezeit um ist; die Töne reihen sich lückenlos.
  let now = 0;
  let end = 0;
  const starts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const start = naechsterStart(now, end, 700);
    starts.push(start);
    end = start + 300;
    const halt = haltezeit(end - now, 700, 40);
    now += Math.max(0, halt) + 40;
  }
  assert.deepEqual(starts.slice(1).map((t, i) => t - starts[i]), [300, 300, 300, 300, 300]);
  assert.equal(MUSIK_STEP_MS, 40);
});

// ---------------------------------------------------------------- Prüfung und Rückmeldung

const verdict = (melody: string, source: string, more: Partial<MusikSetup> = {}) => play({ melody, ...more }, source);
const message = (melody: string, source: string, more: Partial<MusikSetup> = {}) => {
  const result = verdict(melody, source, more);
  assert.equal(result.status, "error", source);
  return result.message;
};

test("Prüfung: richtige Melodie gewinnt, auch mit anderem Programm (Folge ist entscheidend)", () => {
  assert.equal(verdict("0:1 1:1", "play(0, 1)\nplay(1, 1)\n").status, "success");
  assert.equal(verdict("0:1 1:1", "for i in range(2):\n    play(i, 1)\n").status, "success");
  assert.equal(verdict("0:1 r:2 1:1", "play(0, 1)\nrest(1)\nrest(1)\nplay(1, 1)\n").status, "success");
  // Trommelschläge zählen ohne Dauer: Eine Pause danach ersetzt die längere Dauer.
  assert.equal(verdict("t:1 t:1", 'drum("klein", 0.5)\nrest(0.5)\ndrum("klein", 1)\n').status, "success");
});

test("Rückmeldung: falscher Ton: Ordnungszahl, gespielter und erwarteter Ton", () => {
  assert.match(message("0:1 1:1 2:1 3:1 | 4:1", "play(0, 1)\nplay(1, 1)\nplay(1, 1)\nplay(3, 1)\nplay(4, 1)\n"), /Takt 1, Schlag 3: Gespielt wird d1 \(Zahl 1\), das Ziel ist e1 \(Zahl 2\)\. (Zeile \d+: )?Hier kommt die 1 an, gebraucht wird die 2\./);
  assert.match(message("0:1 0:1 0:1 0:1 | T:1", 'play(0, 1)\nplay(0, 1)\nplay(0, 1)\nplay(0, 1)\ndrum("klein", 1)\n'), /Takt 2, Schlag 1: Gespielt wird kleine Trommel, hier gehört große Trommel hin\. (Zeile \d+: )?Wähle hier die große Trommel\./);
});

test("Rückmeldung: zu kurze und zu lange Töne, zu früh oder zu spät beginnende Töne", () => {
  assert.match(message("0:2 1:1", "play(0, 1)\nplay(1, 1)\n"), /Takt 1, Schlag 1: c1 soll 2 Schläge dauern, dein Ton dauert 1 Schlag\./);
  assert.match(message("0:1 1:1", "play(0, 1.5)\nplay(1, 1)\n"), /soll 1 Schlag dauern, dein Ton dauert 1,5 Schläge/);
  assert.match(message("0:1 r:2 1:1", "play(0, 1)\nplay(1, 1)\n"), /Takt 1, Schlag 4: Hier soll d1 beginnen, bei dir beginnt es schon bei Takt 1, Schlag 2\. Davor fehlt eine Pause\./);
  assert.match(message("0:1 1:1", "play(0, 1)\nrest(1)\nplay(1, 1)\n"), /Takt 1, Schlag 2: Hier soll d1 beginnen, bei dir beginnt es erst bei Takt 1, Schlag 3\. Davor ist eine Pause zu lang\./);
});

test("Rückmeldung: zu wenig, zu viel, nichts gespielt", () => {
  assert.match(message("0:1 1:1 2:1", "play(0, 1)\nplay(1, 1)\n"), /noch nicht fertig \(zuletzt d1\)\. Takt 1, Schlag 3 fehlt noch e1 \(Zahl 2\)/);
  assert.match(message("0:1", "play(0, 1)\nplay(1, 1)\n"), /Hier ist das Ziel zu Ende, aber du spielst weiter: Takt 1, Schlag 2 kommt noch d1 \(Zahl 1\)\. Das ist zu viel\./);
  assert.match(message("0:1", "pass\n".replace("pass", "rest(1)")), /Es wurde noch nichts gespielt\. Takt 1, Schlag 1 soll c1 \(Zahl 0\) beginnen\./);
});

test("Rückmeldung: eine Pause hinter dem letzten Ton wird gemeldet", () => {
  assert.match(message("0:1 1:1", "play(0, 1)\nplay(1, 1)\nrest(2)\n"), /Alle Töne stimmen, aber am Ende wartet die Spieluhr noch 2 Schläge lang\. Lass die letzte Pause weg\./);
  assert.equal(verdict("0:1 1:1", "play(0, 1)\nplay(1, 1)\n").status, "success");
});

test("Rückmeldung: Lautstärke und Instrument werden nur verglichen, wenn die Aufgabe es verlangt", () => {
  const loud = "0:1@5";
  assert.equal(verdict(loud, "play(0, 1)\n").status, "success", "ohne checkVolume egal");
  assert.match(message(loud, "play(0, 1)\n", { checkVolume: true }), /c1 soll Lautstärke 5 haben, dein Ton hat Lautstärke 3/);
  assert.equal(verdict(loud, "set_volume(5)\nplay(0, 1)\n", { checkVolume: true }).status, "success");
  assert.equal(verdict("0:1~f", "play(0, 1)\n").status, "success");
  assert.match(message("0:1~f", "play(0, 1)\n", { checkInstrument: true }), /soll auf der Flöte gespielt werden, dein Ton klingt nach Spieluhr/);
  assert.equal(verdict("0:1~f", 'set_instrument("floete")\nplay(0, 1)\n', { checkInstrument: true }).status, "success");
});

test("Ausgaben: gefordert, zu wenig, falscher Wert", () => {
  const setup: MusikSetup = { melody: "0:1", output: [7] };
  assert.match(message("0:1", "play(0, 1)\n", setup), /noch nichts ausgegeben/);
  assert.match(message("0:1", "play(0, 1)\nwrite(1)\nwrite(2)\n", setup), /genau ein Wert/);
  assert.match(message("0:1", "play(0, 1)\nwrite(6)\n", setup), /1\. Wert stimmt nicht/);
  assert.equal(verdict("0:1", "play(0, 1)\nwrite(7)\n", setup).status, "success");
});

test("firstProblem nennt genau die erste Abweichung und keine Folgen", () => {
  const setup: MusikSetup = { melody: "0:1 1:1 2:1" };
  const wrong = buildNotes("0:1 2:1 2:1").notes;
  const found = firstProblem(wrong, targetOf(setup), setup)!;
  assert.equal(found.index, 1);
  assert.equal(firstProblem(targetOf(setup), targetOf(setup), setup), undefined);
});

// ---------------------------------------------------------------- Zufall („Neue Welt“)

const rules: Record<string, MusikRandom> = {
  folge: { kind: "karte", form: "folge", count: [3, 7], range: [0, 7], ziel: "spielen" },
  ende: { kind: "karte", form: "ende", count: [3, 7], range: [0, 7], ziel: "spielen" },
  krebs: { kind: "karte", form: "liste", count: [4, 7], range: [0, 7], ziel: "krebs" },
  hoch: { kind: "karte", form: "liste", count: [4, 7], range: [0, 7], ziel: "hoechster" },
  verschieben: { kind: "karte", form: "folge", count: [3, 6], range: [0, 7], ziel: "transponieren", shift: [1, 3], anzahl: true },
};
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let v = Math.imul(seed ^ (seed >>> 15), seed | 1);
  v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
};

test("vary: jede Karte ist gültig, passt zur Vorlage und ist bei gleichem Schlüssel gleich", () => {
  for (const [name, rule] of Object.entries(rules))
    for (let seed = 0; seed < 60; seed++) {
      const setup = musik.vary!({ melody: "", random: rule }, rng(seed)) as MusikSetup;
      const again = musik.vary!({ melody: "", random: rule }, rng(seed)) as MusikSetup;
      assert.deepEqual(setup, again, `${name} #${seed}`);
      const pitches = (setup.inputs![0] as number[] | undefined) ?? [];
      const target = targetOf(setup);
      assert.ok(target.length >= 1 && target.every((n) => n.pitch >= 0 && n.pitch <= 14), `${name} #${seed}`);
      assert.ok(target.length <= 7 && target[target.length - 1].start + target[target.length - 1].dur <= MAX_BEATS);
      if (name === "krebs") {
        assert.deepEqual(target.map((n) => n.pitch), [...pitches].reverse());
        assert.notDeepEqual(pitches, [...pitches].reverse(), "umgekehrt ist etwas anderes");
        assert.ok(pitches.length >= 4 && pitches.length <= 7);
      }
      if (name === "hoch") {
        assert.deepEqual(setup.output, [Math.max(...pitches)]);
        assert.deepEqual(target.map((n) => [n.pitch, n.dur]), [[Math.max(...pitches), 2]]);
      }
      if (name === "folge") assert.deepEqual(setup.inputs!.slice(1), target.map((n) => n.pitch)), assert.equal(setup.inputs![0], target.length);
      if (name === "ende") assert.equal(setup.inputs!.at(-1), -1), assert.equal(setup.inputs!.length - 1, target.length);
      if (name === "verschieben") {
        const [shift, count, ...notes] = setup.inputs as number[];
        assert.ok(shift >= 1 && shift <= 3);
        assert.equal(count, notes.length);
        assert.deepEqual(target.map((n) => n.pitch), notes.map((p) => p + shift));
        assert.deepEqual(setup.output, [count]);
      }
    }
});

test("karteSetup: gleiche Regel wie vary, auch für von Hand geschriebene Karten", () => {
  const rule = rules.verschieben;
  const setup = karteSetup({ melody: "", random: rule }, rule, [0, 2, 4], 2);
  assert.deepEqual(setup.inputs, [2, 3, 0, 2, 4]);
  assert.equal(setup.melody, "2:1 4:1 6:1");
  assert.deepEqual(setup.output, [3]);
});

// ---------------------------------------------------------------- Namen, Blöcke, Sprachen

const SAMPLE = [
  'instrument("floete")',
  "lautstaerke(4)",
  "spiele(0, 1)",
  "pause(0.5)",
  'trommel("gross", 1)',
  "if ist_betont():",
  "    spiele(takt(), schlag())",
  "while ist_unbetont():",
  "    spiele_karte()",
  "while karte_hat_noten():",
  "    spiele_karte()",
].join("\n");

test("Namen: Deutsch und Englisch beschreiben dasselbe Programm", () => {
  const sample = world({ melody: "0:1" }, ALL);
  const german = fromCode(SAMPLE, "python", sample);
  const english = fromCode(
    SAMPLE.replace("instrument(", "set_instrument(")
      .replace("lautstaerke", "set_volume")
      .replace("spiele(", "play(")
      .replace("pause(", "rest(")
      .replace("trommel(", "drum(")
      .replace("ist_betont", "is_accent")
      .replace("takt()", "bar()")
      .replace("schlag()", "beat()")
      .replace("ist_unbetont", "is_unaccented")
      .replace(/spiele_karte/g, "play_card")
      .replace("karte_hat_noten", "card_has_notes"),
    "python",
    sample,
  );
  const strip = (value: unknown) => JSON.parse(JSON.stringify(value, (key, item) => (key === "id" ? undefined : item)));
  assert.deepEqual(strip(german), strip(english));
  for (const language of ["python", "javascript"] as const) {
    const text = toCode(german, language, "de");
    assert.match(text, language === "python" ? /spiele_karte\(\)/ : /spieleKarte\(\)/);
    assert.deepEqual(strip(fromCode(text, language, sample)), strip(german));
  }
});

test("Blöcke: jeder Befehl und Sensor hat einen Blockly-Block und kommt unverändert zurück", () => {
  const sample = world({ melody: "0:1", card: "0:1" }, ALL);
  const program = fromCode(SAMPLE, "python", sample);
  const again = programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(program))));
  const strip = (value: unknown) => JSON.parse(JSON.stringify(value, (key, item) => (key === "id" ? undefined : item)));
  assert.deepEqual(strip(again), strip(program));
  const universe = getUniverse("musik")!;
  assert.deepEqual(universe.commands.map((c) => c.name), ["play", "rest", "drum", "setInstrument", "setVolume", "playCard"]);
  assert.deepEqual(universe.queries.map((q) => q.name), ["bar", "beat", "isAccent", "isUnaccented", "cardHasNotes"]);
  for (const spec of [...universe.commands, ...universe.queries]) {
    assert.ok(spec.tooltip.length > 20, spec.name);
    assert.ok(spec.block.length > 2, spec.name);
  }
});

test("Falsche Werte aus dem Programm werden zu Fehlern mit Zeile, nicht zu Abstürzen", () => {
  assert.match(play({ melody: "0:1" }, "play(20, 1)\n").message, /Zeile 1: Diesen Ton gibt es nicht/);
  assert.match(play({ melody: "0:1" }, "play(0, 1)\nplay(0, 12)\n").message, /Zeile 2: Die Dauer 12 geht nicht/);
  assert.match(play({ melody: "0:1" }, 'drum("klein", 0)\n').message, /Zeile 1/);
  // Namen als Text nimmt der Block nicht: Der Fehler steht schon beim Lesen des Programms.
  assert.throws(() => play({ melody: "0:1" }, 'play("c", 1)\n'), /Zeile 1: .*braucht an Stelle 1 eine Zahl/);
});

test("runProgram: Schritte und Ausgaben laufen wie in den anderen Welten", () => {
  const task = world({ melody: "0:1" }, ALL);
  const state = runProgram(task, fromCode("play(0, 1)\nplay(1, 1)\n", "python", task));
  assert.equal(state.steps, 2);
  assert.equal((state.universe as MusikState).time, 2);
  assert.equal(getTask("musik-erste-toene")?.universe, "musik");
  void gradedRound;
});

test("Falscher Ton: Der Fehler nennt die Zeile des Befehls, der ihn gespielt hat (Markierung im Editor)", () => {
  const task = getTask("musik-erste-toene")!;
  const state = runProgram(task, fromCode("play(0, 1)\nplay(1, 1)\nplay(3, 1)\nplay(2, 1)\n", "python", task));
  assert.equal(state.status, "error");
  assert.equal(state.error?.line, 3, "Zeile 3 spielt f statt e");
  const right = runProgram(task, fromCode("play(0, 1)\nplay(1, 1)\nplay(2, 1)\nplay(3, 1)\n", "python", task));
  assert.equal(right.status, "success");
  assert.equal(right.error, undefined);
});

test("Rückmeldung: weitere falsche Töne werden nur gezählt, die Lösung steht nicht im Satz", () => {
  const text = message("0:1 1:1 2:1 3:1", "play(0, 1)\nplay(1, 1)\nplay(3, 1)\nplay(2, 1)\n");
  assert.match(text, /Takt 1, Schlag 3: Gespielt/);
  assert.match(text, /Danach ist noch 1 weiterer Ton falsch\./);
  assert.doesNotMatch(message("0:1 1:1 2:1 3:1", "play(0, 1)\nplay(1, 1)\nplay(3, 1)\nplay(3, 1)\n"), /Danach ist noch/);
});

test("Rückmeldung bei Trommeln: Hilfe-Satz „Wähle …“ und Zählhinweis bei weiteren falschen Schlägen", () => {
  const text = message("T:1 0:1 T:1 0:1", 'drum("klein", 1)\ndrum("klein", 1)\ndrum("klein", 1)\ndrum("klein", 1)\n');
  assert.match(text, /Takt 1, Schlag 1: Gespielt/);
  assert.match(text, /Wähle hier die große Trommel\. Danach sind noch \d+ weitere Schläge falsch\./);
});
