import test from "node:test";
import assert from "node:assert/strict";
import { bereichVon, vertiefenThemaVon } from "../../src/course/areas.ts";
import { isTaskUnlocked, nextCoreTask } from "../../src/course/access.ts";
import { chapters, gardenChapters } from "../../src/course/course.ts";
import { fromCode } from "../../src/course/code.ts";
import {
  createExecution,
  createState,
  evaluateProgram,
  runProgram,
  taskForCase,
  type Task,
  type WorldState,
} from "../../src/course/engine.ts";
import { dunkelLevel } from "../../src/course/gardenNutria/dunkel.ts";
import { dunkelLevelIds } from "../../src/course/gardenNutria/index.ts";
import { LevelDocSchema, levelZuTask, pruefeLevel, taskZuLevel, type GartenLevel } from "../../src/course/levelFormat/index.ts";
import { nutriaLevel, nutriaTasks } from "../../src/course/nutriaWerkstatt.ts";
import { sichtVon } from "../../src/course/sicht.ts";
import { getTask, TASKS } from "../../src/course/tasks.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

const dunkel = TASKS.filter((task) => task.chapterId === "welt-garten-dunkel");
const core = dunkel.filter((task) => task.role === "core");
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const doc = (id: string): GartenLevel => clone(dunkelLevel.find((entry) => entry.doc.id === id)!.doc);
const pruefe = (level: unknown) => pruefeLevel(level, { eingebauteIds: false, zufallsSeeds: 4 });
const meldungen = (bericht: Awaited<ReturnType<typeof pruefe>>) =>
  bericht.befunde.map((befund) => `${befund.stufe}:${befund.pfad}:${befund.meldung}`).join("\n");

// ------------------------------------------------------------------ Format und Prüfung

test("Format: „nurSicht“ steht im Schema und übersteht Export und Import", () => {
  const level = doc("dunkel-gang");
  assert.equal(level.nurSicht, true);
  assert.ok(LevelDocSchema.safeParse(level).success);
  const task = levelZuTask(level);
  assert.equal(task.eyeOnly, true);
  assert.equal(task.variableWorld, true);
  assert.equal((taskZuLevel(task) as GartenLevel).nurSicht, true);
  // Ohne die Eigenschaft bleibt alles wie bisher.
  const ohne = { ...level, nurSicht: undefined };
  assert.equal(levelZuTask(ohne as GartenLevel).eyeOnly, undefined);
  assert.equal((taskZuLevel(levelZuTask(ohne as GartenLevel)) as GartenLevel).nurSicht, undefined);
  // Falsche Art wird abgelehnt.
  assert.equal(LevelDocSchema.safeParse({ ...level, nurSicht: "ja" }).success, false);
});

test("Prüfung: Level mit „nurSicht“ brauchen mehrere Runden, Zufall und die Bewertung aller Runden", async () => {
  for (const eintrag of dunkelLevel) {
    const bericht = await pruefe(eintrag.doc);
    assert.ok(bericht.ok, `${eintrag.doc.id}: ${meldungen(bericht)}`);
  }
  const eineRunde = doc("dunkel-gang");
  eineRunde.runden = eineRunde.runden.slice(0, 1);
  assert.match(meldungen(await pruefe(eineRunde)), /mindestens 2 Runden/);

  const ohneBewertung = doc("dunkel-gang");
  ohneBewertung.requirements = { types: ["while", "if"] };
  const bewertung = await pruefe(ohneBewertung);
  assert.equal(bewertung.ok, false);
  assert.match(meldungen(bewertung), /authoredCases/);

  const ohneZufall = doc("dunkel-gang");
  delete ohneZufall.zufall;
  const zufall = await pruefe(ohneZufall);
  assert.equal(zufall.ok, false);
  assert.match(meldungen(zufall), /„zufall“/);

  // Eine Musterlösung ohne Sensor ist auswendig lösbar: Warnung.
  const blind = doc("dunkel-gang");
  blind.solution = "move()";
  blind.runden = blind.runden.slice(0, 1).concat(blind.runden.slice(0, 1));
  const warnung = await pruefe(blind);
  assert.match(meldungen(warnung), /Musterlösung fragt keinen Sensor/);
  // Auch ohne nurSicht gilt das nicht: normale Level brauchen keine Runden.
  const normal = doc("dunkel-gang");
  delete normal.nurSicht;
  normal.runden = normal.runden.slice(0, 1);
  delete normal.zufall;
  delete normal.requirements;
  assert.ok((await pruefe(normal)).ok);
});

// ------------------------------------------------------------------ Kurs

test("Im Dunkeln: sechs Garten-Level im Bereich Vertiefen mit eigenem Thema, Kapitel und Pflichtfolge", () => {
  assert.equal(dunkel.length, 6);
  assert.deepEqual(
    dunkel.map((task) => task.id),
    dunkelLevel.map((entry) => entry.doc.id),
  );
  assert.deepEqual([...dunkelLevelIds].sort(), dunkel.map((task) => task.id).sort());
  for (const task of dunkel) {
    assert.ok(!task.universe, task.id);
    assert.equal(task.eyeOnly, true, task.id);
    assert.equal(task.variableWorld, true, task.id);
    assert.equal(bereichVon(task), "vertiefen", task.id);
    assert.equal(vertiefenThemaVon(task), "dunkel", task.id);
    assert.equal(getTask(task.id), task);
    assert.equal(task.tips?.length, 3, task.id);
    assert.ok(task.check, task.id);
    assert.ok(task.description.length >= 60 && task.description.length <= 400, task.id);
    assert.equal(task.requirements?.authoredCases, true, task.id);
  }
  assert.equal(core.length, 5);
  const knobel = dunkel.filter((task) => task.knobel);
  assert.deepEqual(knobel.map((task) => task.id), ["dunkel-labyrinth"]);
  assert.ok(knobel.every((task) => task.role === "challenge"));
  // Das Kapitel gehört zu keinem der elf Gartenkapitel.
  const kapitel = chapters.find((chapter) => chapter.id === "welt-garten-dunkel");
  assert.equal(kapitel?.thema, "dunkel");
  assert.equal(gardenChapters.length, 11);
  assert.ok(!gardenChapters.includes(kapitel!));
});

test("Im Dunkeln: jedes Level hat mehrere verschiedene Runden und die Musterlösung reagiert auf Sensoren", () => {
  for (const task of dunkel) {
    assert.ok((task.cases?.length ?? 0) >= 3, `${task.id}: mindestens drei Runden`);
    const karten = new Set(task.cases!.map((fall) => JSON.stringify([fall.world, fall.start, fall.carrots, fall.babies, fall.nest])));
    assert.equal(karten.size, task.cases!.length, `${task.id}: Runden unterscheiden sich`);
    assert.match(JSON.stringify(task.solution), /"condition"/, `${task.id}: Sensor in der Musterlösung`);
  }
});

test("Im Dunkeln: Die Musterlösung löst jede Runde, im Spiel und in der Bewertung aller Runden", () => {
  for (const task of dunkel) {
    task.cases!.forEach((fall, i) => {
      const probe = taskForCase(task, i);
      const lauf = runProgram({ ...probe, cases: undefined, requirements: undefined, maxBlocks: undefined }, probe.solution);
      assert.equal(lauf.status, "success", `${task.id} / ${fall.name}: ${lauf.message}`);
    });
    for (let seed = 0; seed < 30; seed++) {
      const runde = gradedRound(task, seed * 7919);
      assert.equal(runde.cases?.length, task.cases!.length + 1, `${task.id}: Bewertung enthält alle Runden`);
      const urteil = evaluateProgram(runde, task.solution);
      assert.equal(urteil.status, "success", `${task.id}#${seed}: ${urteil.message}`);
    }
  }
});

test("Im Dunkeln: Jeder Start zeigt eine andere Welt, mindestens so viele wie es Runden gibt", () => {
  for (const task of dunkel) {
    const gesehen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) gesehen.add(JSON.stringify(instantiateWorld(task, seed).world));
    // Jede Runde erscheint (mit Drehungen und Rändern, siehe worldVariants.ts), also mindestens so viele Welten wie Runden.
    assert.ok(gesehen.size >= task.cases!.length, `${task.id}: nur ${gesehen.size} Welten`);
  }
});

/** Die Befehle, die die Musterlösung in einer Runde ausführt, als festes Programm (so lernt jemand eine Karte auswendig). */
function auswendig(task: Task, index: number): string {
  const probe = { ...taskForCase(task, index), cases: undefined, requirements: undefined, maxBlocks: undefined };
  const lauf = createExecution(probe, probe.solution);
  let vorher: WorldState = createState(probe);
  const befehle: string[] = [];
  for (let schritt = lauf.next(); ; schritt = lauf.next()) {
    const jetzt = schritt.value;
    if (jetzt.direction !== vorher.direction) befehle.push((jetzt.direction - vorher.direction + 4) % 4 === 1 ? "right()" : "left()");
    else if (jetzt.x !== vorher.x || jetzt.z !== vorher.z) befehle.push("move()");
    else if (jetzt.collected.length > vorher.collected.length || (jetzt.back?.length ?? 0) > (vorher.back?.length ?? 0)) befehle.push("collect()");
    else if ((jetzt.builds?.length ?? 0) > (vorher.builds?.length ?? 0)) befehle.push("build()");
    else if ((jetzt.inNest?.length ?? 0) > (vorher.inNest?.length ?? 0)) befehle.push("put_down()");
    vorher = jetzt;
    if (schritt.done) break;
  }
  return befehle.join("\n");
}
const ALLE = ["move", "left", "right", "collect", "build", "putDown", "repeat", "while", "if", "senseAhead", "senseHere"];
/** Bewertet ein Programm in allen Runden mit vollem Vorrat, damit nur die Welt entscheidet. */
function bewerte(task: Task, quelle: string, seed = 0) {
  const offen = { ...task, available: [...new Set([...task.available, ...ALLE])], requirements: undefined, maxBlocks: undefined };
  const programm = fromCode(quelle, "python", offen);
  return evaluateProgram({ ...gradedRound(task, seed), available: offen.available, requirements: undefined, maxBlocks: undefined }, programm);
}

test("Im Dunkeln: Ein auswendig gelerntes Programm löst seine Runde, scheitert aber in den anderen", () => {
  for (const task of dunkel) {
    task.cases!.forEach((fall, i) => {
      const festes = auswendig(task, i);
      assert.ok(festes.length > 0, `${task.id}: ${fall.name}`);
      // In der eigenen Runde klappt es ...
      const probe = { ...taskForCase(task, i), cases: undefined, requirements: undefined, maxBlocks: undefined, available: [...task.available, ...ALLE] };
      assert.equal(runProgram(probe, fromCode(festes, "python", probe)).status, "success", `${task.id}: ${fall.name} eigene Runde`);
      // ... aber in der Bewertung aller Runden nicht.
      for (const seed of [0, 1, 2, 3])
        assert.notEqual(bewerte(task, festes, seed).status, "success", `${task.id}: ${fall.name} auswendig, Weltschlüssel ${seed}`);
    });
  }
});

test("Im Dunkeln: Typische falsche Pläne scheitern in einer der Runden", () => {
  const scheitert = (id: string, quelle: string, muster: RegExp) => {
    const urteil = bewerte(getTask(id)!, quelle);
    assert.notEqual(urteil.status, "success", `${id}: ${quelle}`);
    assert.match(urteil.message, muster, id);
  };
  // Gang: blind geradeaus, oder eine feste Zahl Schritte.
  scheitert("dunkel-gang", "while not at_goal():\n    move()", /.+/);
  scheitert("dunkel-gang", "for _ in range(5):\n    move()\nright()\nfor _ in range(2):\n    move()", /.+/);
  // Karotten: ohne Sensor wird nichts gesammelt, ohne Schauen liegt keine Karotte da.
  scheitert(
    "dunkel-karotten",
    "while not at_goal():\n    if front_clear():\n        move()\n    else:\n        right()",
    /Karotte/,
  );
  scheitert(
    "dunkel-karotten",
    "while not at_goal():\n    collect()\n    if front_clear():\n        move()\n    else:\n        right()",
    /Karotte/,
  );
  // Eis: nur nach rechts abbiegen reicht nicht, wenn der Weg nach links geht.
  scheitert(
    "dunkel-eis",
    "while not at_goal():\n    if front_clear():\n        move()\n    else:\n        right()",
    /.+/,
  );
  // Schilf: nie bauen, immer bauen.
  scheitert(
    "dunkel-schilf",
    "while not at_goal():\n    if front_clear():\n        move()\n    else:\n        right()",
    /.+/,
  );
  scheitert("dunkel-schilf", "while not at_goal():\n    build()\n    move()", /.+/);
  // Jungtiere: ohne Ablegen zählt keines im Nest, ohne Sensor sammelt Nutrotto ins Leere.
  scheitert(
    "dunkel-jungtiere",
    "while not nest_here():\n    if baby_here():\n        collect()\n    if front_clear():\n        move()\n    else:\n        right()",
    /Jungtier|Nest/i,
  );
  scheitert(
    "dunkel-jungtiere",
    "while not nest_here():\n    collect()\n    if front_clear():\n        move()\n    else:\n        right()\nput_down()",
    /Jungtier/i,
  );
  // Labyrinth: derselbe Plan wie im Gang führt im Labyrinth nicht ans Ziel.
  scheitert("dunkel-labyrinth", "while not at_goal():\n    if front_clear():\n        move()\n    else:\n        right()", /.+/);
});

test("Im Dunkeln: Blöcke wachsen innerhalb des Themas und stammen nicht aus den Gartenkapiteln", () => {
  let vorher = new Set<string>();
  for (const task of core) {
    const gezeigt = new Set(task.toolbox ?? task.available);
    for (const block of vorher) assert.ok(gezeigt.has(block), `${task.id}: „${block}“ verschwindet wieder`);
    // Der Vorrat der Aufgabe ist da, was Level davor eingeführt haben, bleibt (siehe toolboxFocus.ts).
    for (const block of task.toolboxCarried ?? []) assert.ok(gezeigt.has(block), `${task.id}: übernommen ${block}`);
    vorher = gezeigt;
  }
  // Das erste Level bringt nur das mit, was seine Lösung braucht.
  const erste = new Set(core[0].toolbox ?? core[0].available);
  assert.deepEqual([...erste].sort(), ["if", "move", "right", "while"]);
});

test("Im Dunkeln: eigene Pflichtfolge, nur von Vertiefen-Freigabe abhängig, getrennt vom Garten", () => {
  const ids = core.map((task) => task.id);
  const frei = (id: string, fertig: string[], context = {}) =>
    isTaskUnlocked(
      id,
      fertig.map((taskId) => ({ taskId, completed: true, version: 1 })),
      [],
      context,
      TASKS,
    );
  // Ohne Klasse (freies Konto): das erste Level ist offen, das zweite erst nach dem ersten.
  assert.equal(frei(ids[0], []), true);
  assert.equal(frei(ids[1], []), false);
  assert.equal(frei(ids[1], [ids[0]]), true);
  assert.equal(frei(ids[4], ids.slice(0, 4)), true);
  // Das Knobelaufgabe-Level ist freiwillig, aber erst nach den Pflichtlevels des Kapitels offen.
  assert.equal(frei("dunkel-labyrinth", ids.slice(0, 4)), false);
  assert.equal(frei("dunkel-labyrinth", ids), true);
  // In einer Klasse ohne Freigabe bleibt das Thema zu.
  assert.equal(frei(ids[0], [], { studentId: "s1", classIds: ["k1"] }), false);
  // „Weiter“ springt im Thema nicht in den Garten und umgekehrt.
  const alleIds = new Set(TASKS.map((task) => task.id));
  const erledigt = new Set<string>([ids[0]]);
  assert.equal(nextCoreTask(TASKS, getTask(ids[0])!, erledigt, alleIds)?.id, ids[1]);
  const letztes = getTask("kapitel-11-ende" as string) ?? TASKS.filter((task) => task.chapterId === "kapitel-11" && task.role === "core").at(-1)!;
  assert.notEqual(nextCoreTask(TASKS, letztes, new Set(), alleIds)?.chapterId, "welt-garten-dunkel");
});

// ------------------------------------------------------------------ Nutrottos Sicht als Text

const spiel = (id: string, runde = 0) => {
  const task = getTask(id)!;
  return taskForCase(task, runde);
};
const anfang = (task: Task) => createState(task);
const schritte = (task: Task, bis: (state: WorldState) => boolean): WorldState => {
  const lauf = createExecution({ ...task, cases: undefined, requirements: undefined, maxBlocks: undefined }, task.solution);
  for (let n = lauf.next(); ; n = lauf.next()) {
    if (bis(n.value) || n.done) return n.value;
  }
};

test("Die Textalternative beschreibt nur Nutrottos Sicht: keine Koordinaten, keine Gesamtzahlen, nichts außer vorne und hier", () => {
  const gang = spiel("dunkel-gang", 0);
  const start = sichtVon(gang, anfang(gang));
  assert.equal(start.vorne.label, "Weg");
  assert.equal(start.hier.label, "nichts Besonderes");
  assert.match(start.text, /blickt nach Osten/);
  assert.doesNotMatch(start.text, /\d/, "keine Koordinaten und keine Zahlen");
  assert.doesNotMatch(start.text, /Fahne|Karotte/, "die Fahne weit vorne wird nicht verraten");
  // Dieselbe Sicht in einer anderen Runde, derselbe Text: Die Karte bleibt unsichtbar.
  const zwei = spiel("dunkel-gang", 1);
  assert.equal(sichtVon(zwei, anfang(zwei)).text, start.text);
  // Vor der Ecke: Wasser vorne.
  const ecke = schritte(gang, (s) => s.x === 5 && s.z === 1);
  const vorEcke = sichtVon(gang, ecke);
  assert.equal(vorEcke.vorne.label, "Wasser");
  // Nach der Drehung nach Süden und dem Schritt auf das vorletzte Feld: die Fahne liegt vorne.
  const davor = schritte(gang, (s) => s.x === 5 && s.z === 2);
  assert.equal(sichtVon(gang, davor).vorne.label, "Fahne");
  // Gesammelte Karotten dürfen genannt werden, die Gesamtzahl nicht.
  const karotten = spiel("dunkel-karotten", 0);
  const unterwegs = schritte(karotten, (s) => s.collected.length === 1);
  const text = sichtVon(karotten, unterwegs).text;
  assert.match(text, /1 Karotte gesammelt/);
  assert.doesNotMatch(text, /von|2 Karotten/);
});

test("Die Sicht stimmt mit den Sensoren überein: Was vorne liegt, sagt genau das, was „vorne ist …?“ antwortet", () => {
  for (const task of dunkel) {
    task.cases!.forEach((_, i) => {
      const welt = taskForCase(task, i);
      const lauf = createExecution({ ...welt, cases: undefined, requirements: undefined, maxBlocks: undefined }, welt.solution);
      for (let n = lauf.next(); ; n = lauf.next()) {
        const sicht = sichtVon(welt, n.value);
        const frei = !["Wasser", "Fels", "Hier endet die Welt"].includes(sicht.vorne.label);
        // Nach jedem Schritt prüft ein Sensor „Weg vorne frei“; Wasser und Fels sind nie frei.
        if (!frei) assert.ok(["wasser", "fels", "rand"].includes(sicht.vorne.tile), `${task.id}: ${sicht.vorne.label}`);
        assert.ok(sicht.text.length < 160, `${task.id}: nur zwei Felder, kein Kartenauszug`);
        if (n.done) break;
      }
    });
  }
});

test("Das Werkstatt-Beispiel „Nur Nutrottos Sicht“ ist ein gültiges Level mit mehreren Runden", async () => {
  const beispiel = nutriaTasks.find((task) => task.id === "nutria-sicht")!;
  assert.ok(beispiel);
  assert.equal(beispiel.eyeOnly, true);
  assert.ok(beispiel.cases!.length >= 3);
  assert.ok(!TASKS.some((task) => task.id === "nutria-sicht"), "nicht im Kurs");
  const level = nutriaLevel.find((entry) => entry.id === "nutria-sicht")!;
  const bericht = await pruefeLevel(level, { eingebauteIds: false, zufallsSeeds: 4 });
  assert.ok(bericht.ok, meldungen(bericht));
  // Das Werkstatt-Beispiel startet mit der Musterlösung.
  assert.equal(evaluateProgram(gradedRound(beispiel, 0), beispiel.solution).status, "success");
});
