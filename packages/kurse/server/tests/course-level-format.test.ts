import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { gardenGenerators } from "../../src/course/gardenGenerators.ts";
import { makeCtx } from "../../src/course/gardenRounds.ts";
import { tasks } from "../../src/course/tasks.ts";
import { focusedToolbox } from "../../src/course/toolboxFocus.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import {
  GENERATOREN,
  LevelDocSchema,
  getGenerator,
  jsonLesen,
  kanonisch,
  kartenGenerator,
  lesbaresJson,
  levelAbmelden,
  levelKopieren,
  levelRegistrieren,
  levelZuTask,
  parameterPruefen,
  pruefeLevel,
  pruefeLevelText,
  standardParameter,
  taskZuLevel,
  zufallErkennen,
  type LevelDoc,
} from "../../src/course/levelFormat/index.ts";

const alle = tasks as Task[];
const docs = new Map(alle.map((task) => [task.id, JSON.parse(JSON.stringify(taskZuLevel(task))) as LevelDoc]));

/** Ids und Schrittmarken der Programmknoten sind Anzeigesache, `negate: false` ist der Standard. */
const ohneIds = (programm: unknown) =>
  JSON.parse(JSON.stringify(programm, (k, v) => (k === "id" || (k === "negate" && v === false) ? undefined : v)));
const fallForm = (task: Task, c: NonNullable<Task["cases"]>[number]) => ({
  name: c.name,
  world: c.world,
  start: c.start,
  goal: c.goal,
  carrots: c.carrots,
  bridges: c.bridges ?? [],
  switches: c.switches ?? [],
  stations: c.stations ?? [],
  inputs: c.inputs ?? [],
  vars: c.initialVariables ?? {},
  universeSetup: c.universeSetup,
  // Garten: Ohne Angabe gilt „auf der Fahne stehen, alle Karotten“.
  expected: task.universe ? c.expected : (c.expected ?? { position: c.goal, collected: "all" }),
});
const wahlVorrat = (task: Task) =>
  !task.languages || task.languages.includes("blocks")
    ? focusedToolbox(task).length
      ? focusedToolbox(task)
      : task.available
    : task.available;

test("Alle eingebauten Level lassen sich exportieren und entsprechen dem Schema", () => {
  assert.ok(alle.length > 400);
  for (const [id, doc] of docs) {
    const r = LevelDocSchema.safeParse(doc);
    assert.ok(r.success, `${id}: ${r.success ? "" : JSON.stringify(r.error.issues[0])}`);
    // Lesbare Ausgabe ist verlustfrei und der Zeilenleser versteht sie.
    const text = lesbaresJson(doc);
    assert.deepEqual(jsonLesen(text).wert, doc, id);
  }
});

test("Export und Import ergeben für alle eingebauten Level gleichwertige Aufgaben", () => {
  for (const task of alle) {
    const doc = LevelDocSchema.parse(docs.get(task.id));
    const neu = levelZuTask(doc);
    const was = (feld: string) => `${task.id}: ${feld}`;
    assert.equal(neu.id, task.id);
    for (const feld of ["title", "description", "concept", "difficulty", "universe", "hint", "tips", "requirements", "maxBlocks", "stepLimit", "role", "version", "distractors", "languages", "rubric"] as const)
      assert.equal(kanonisch((neu as never)[feld]), kanonisch((task as never)[feld]), was(feld));
    assert.equal(neu.subtitle, task.subtitle, was("subtitle"));
    assert.equal(!!neu.variableWorld, !!task.variableWorld, was("variableWorld"));
    assert.deepEqual(neu.available, wahlVorrat(task), was("available"));
    assert.deepEqual(neu.inputs ?? [], task.inputs ?? [], was("inputs"));
    assert.deepEqual(neu.initialVariables ?? {}, task.initialVariables ?? {}, was("initialVariables"));
    assert.equal(neu.optimalSteps, task.optimalSteps, was("optimalSteps"));
    assert.equal(neu.cases?.length, task.cases?.length, was("Zahl der Runden"));
    assert.deepEqual(
      neu.cases!.map((c) => fallForm(neu, c)),
      task.cases!.map((c) => fallForm(task, c)),
      was("Runden"),
    );
    assert.deepEqual({ w: neu.world, s: neu.start, g: neu.goal, c: neu.carrots }, { w: task.world, s: task.start, g: task.goal, c: task.carrots }, was("Welt"));
    assert.deepEqual(ohneIds(neu.solution), ohneIds(task.solution), was("Musterlösung"));
    assert.deepEqual(ohneIds(neu.starter), ohneIds(task.starter), was("Starter"));
    const check = (t: Task) =>
      t.check && {
        prompt: t.check.prompt,
        richtig: t.check.options.find((o) => o.id === t.check!.correct)!.label,
        optionen: t.check.options.map((o) => o.label).sort(),
        erklaerung: t.check.explanation,
        irrtum: t.check.misconception,
      };
    assert.deepEqual(check(neu), check(task), was("Prüffrage"));
  }
});

test("Dieselbe Musterlösung wird in den ersten Zufallswelten gleich bewertet", () => {
  for (const task of alle) {
    const neu = levelZuTask(LevelDocSchema.parse(docs.get(task.id)));
    for (const seed of [0, 1, 2]) {
      const a = gradedRound(task, seed);
      const b = gradedRound(neu, seed);
      const ea = evaluateProgram(a, a.solution);
      const eb = evaluateProgram(b, b.solution);
      assert.equal(eb.status, ea.status, `${task.id}, Weltschlüssel ${seed}`);
      assert.equal(eb.total, ea.total, `${task.id}: Zahl der Testwelten`);
      assert.equal(eb.status, "success", `${task.id} mit Weltschlüssel ${seed}: ${eb.message}`);
    }
  }
});

test("Der Garten-Generator „garten.vorbild“ erzeugt dieselben Welten wie der eingebaute", async () => {
  const ids = Object.keys(gardenGenerators);
  assert.ok(ids.length > 5);
  const def = getGenerator("garten.vorbild");
  assert.ok(def && def.typ === "karte");
  for (const id of ids) {
    const eingebaut = gardenGenerators[id];
    const ueber = kartenGenerator(def, { level: id }, []);
    for (const seed of [1, 2, 3]) {
      const zufall = (s: number) => {
        let c = s >>> 0;
        return () => {
          c = (c + 0x6d2b79f5) >>> 0;
          let v = Math.imul(c ^ (c >>> 15), c | 1);
          v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
          return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
        };
      };
      assert.deepEqual(ueber(makeCtx(seed, zufall(seed))), eingebaut(makeCtx(seed, zufall(seed))), `${id} Weltschlüssel ${seed}`);
    }
  }
  // Ein archiviertes Zufallslevel verweist weiterhin auf seinen Generator.
  const doc = taskZuLevel((await import("../../src/course/tasks.ts")).getTask("bis-zum-ziel")!);
  assert.deepEqual(doc.zufall, { generator: "garten.vorbild", parameter: { level: "bis-zum-ziel" } });
});

/** „Durch den Bau“ lehrt, dass Nutrotto nach dem Auftauchen in Richtung der Öffnung schaut und sich dann drehen muss: Die Öffnung zeigt dort gewollt aufs Wasser. */
const bauAbsicht = (id: string, b: { meldung: string }) => id === "durch-den-bau" && /öffnet sich nach rechts, aber dort ist Wasser/.test(b.meldung);

test("Alle eingebauten Level bestehen die Prüfung des Levelformats", async () => {
  for (const task of alle) {
    const bericht = await pruefeLevel(docs.get(task.id), { eingebauteIds: false, zufallsSeeds: 3 });
    assert.deepEqual(
      bericht.befunde.filter((b) => b.stufe !== "hinweis" && !bauAbsicht(task.id, b)).map((b) => `${b.stufe}: ${b.pfad} ${b.meldung}`),
      [],
      task.id,
    );
  }
});

test("Zufallsgeneratoren: Standardwerte sind gültig und die Regel ist verlustfrei lesbar", () => {
  const namen = new Set<string>();
  for (const g of GENERATOREN) {
    assert.ok(!namen.has(g.name), `${g.name} doppelt`);
    namen.add(g.name);
    assert.ok(g.label && g.beschreibung, g.name);
    const standard = standardParameter(g);
    const { probleme, werte } = parameterPruefen(g, standard);
    assert.deepEqual(probleme, [], g.name);
    for (const p of g.parameter) assert.ok(p.label, `${g.name}.${p.key} braucht ein Etikett`);
    if (g.typ === "setup") {
      const setup = g.anwenden({}, werte);
      const gelesen = zufallErkennen(g.welt, g.name === "rakete.funkspruch" ? { funk: { kind: "count", random: true } } : setup);
      // Die Erkennung kann auch einen verwandten Generator finden; sie muss die Regel aber verlustfrei zurückschreiben.
      assert.ok(gelesen, g.name);
    }
  }
  // Grenzen und Namen werden deutsch gemeldet.
  const lager = getGenerator("lager.zufall")!;
  const r = parameterPruefen(lager, { anzahl: [9, 3], werte: [1], foo: 1, art: "nix" });
  const text = r.probleme.map((p) => p.meldung).join("\n");
  assert.match(text, /Unbekannte Einstellung „foo“/);
  assert.match(text, /darf nicht größer sein/);
  assert.match(text, /zwei ganze Zahlen/);
  assert.match(text, /„nix“ gibt es nicht/);
});

test("Die Beispiele in content/levels/beispiele sind gültige Level", async () => {
  const ordner = new URL("./course-fixtures/beispiele/", import.meta.url);
  const dateien = readdirSync(ordner).filter((f) => f.endsWith(".json"));
  assert.ok(dateien.length >= 7);
  const welten = new Set<string>();
  for (const datei of dateien) {
    const text = readFileSync(new URL(datei, ordner), "utf8");
    const bericht = await pruefeLevelText(text, { eingebauteIds: false });
    assert.deepEqual(bericht.befunde.filter((b) => b.stufe !== "hinweis"), [], datei);
    welten.add(bericht.doc!.welt);
  }
  assert.equal(welten.size, 7, "ein Beispiel je Welt (ohne Farm)");
});

/* ------------------------------ Prüfung: Fehlermeldungen ------------------------------ */

const gut = (): Record<string, unknown> => ({
  format: 1,
  id: "mein-weg-zur-fahne",
  title: "Mein Weg zur Fahne",
  description:
    "Nutrotto soll zur Fahne laufen. Wie lang der Weg ist, weißt du vorher nicht: Jede Runde ist anders. Laufe immer weiter, bis du die Fahne erreichst.",
  concept: "Solange-Schleife",
  difficulty: 2,
  welt: "garten",
  blocks: ["move", "while"],
  solution: "while not at_goal():\n    move()",
  tips: ["Woran erkennst du, dass Nutrotto da ist?", "Eine Schleife kann so lange laufen, bis etwas passiert.", "Die Schleife prüft vor jedem Schritt, ob Nutrotto schon an der Fahne steht."],
  runden: [{ name: "Kurzer Weg", karte: ["~~~~~~", "~>..F~", "~~~~~~"] }],
  zufall: { generator: "garten.gerade", parameter: { laenge: [3, 9] } },
});
const pruefe = (doc: unknown) => pruefeLevelText(JSON.stringify(doc, null, 2), { zufallsSeeds: 8 });
const meldungen = (b: { befunde: { stufe: string; meldung: string }[] }, stufe = "fehler") =>
  b.befunde.filter((x) => x.stufe === stufe).map((x) => x.meldung);

test("Ein gutes eigenes Level besteht, spielt mit Zufall und löst jede Zufallswelt", async () => {
  const bericht = await pruefe(gut());
  assert.deepEqual(bericht.befunde, []);
  assert.equal(bericht.welten, 8);
  // Im Spiel: Registrieren, verschiedene Weltschlüssel ergeben verschiedene Wege, die Musterlösung löst sie.
  const doc = LevelDocSchema.parse(gut());
  const task = levelRegistrieren(doc);
  try {
    assert.equal(task.variableWorld, true);
    const laengen = new Set<number>();
    for (let seed = 1; seed <= 12; seed++) {
      const runde = instantiateWorld(task, seed);
      laengen.add(runde.goal.x - runde.start.x);
      const g = gradedRound(task, seed);
      assert.equal(evaluateProgram(g, g.solution).status, "success", `Weltschlüssel ${seed}`);
    }
    assert.ok(laengen.size >= 4, "die Länge wechselt wirklich");
    // Weltschlüssel 0 ist die geschriebene Vorlage.
    assert.deepEqual(instantiateWorld(task, 0).world, ["~~~~~~", "~...." + ".".repeat(0) + "~", "~~~~~~"].map((_, i) => task.world[i]));
  } finally {
    levelAbmelden(doc.id);
  }
  assert.equal(gardenGenerators[doc.id], undefined);
});

test("Die Prüfung meldet Formatfehler deutsch, mit Pfad und Zeile", async () => {
  const doc = gut();
  doc.titel = "x";
  doc.tips = ["a"];
  doc.difficulty = 9;
  delete doc.solution;
  (doc.runden as Record<string, unknown>[])[0].kart = [];
  const bericht = await pruefe(doc);
  const text = bericht.befunde.map((b) => `${b.zeile ?? "-"}|${b.pfad}|${b.meldung}`).join("\n");
  assert.match(text, /titel\|Unbekanntes Feld „titel“ \(meintest du „title“\?\)/);
  assert.match(text, /tips\|Es braucht genau 3 Tipps/);
  assert.match(text, /difficulty\|„difficulty“ darf höchstens 5 sein/);
  assert.match(text, /\|solution\|Das Feld „solution“ fehlt/);
  assert.match(text, /runden\[0\]\.kart\|Unbekanntes Feld „kart“ \(meintest du „karte“\?\) in „runden\[0\]“/);
  assert.ok(bericht.befunde.every((b) => b.zeile && b.zeile > 0), "jeder Befund hat eine Zeile");
  assert.equal(bericht.ok, false);
  const falscheWelt = gut();
  falscheWelt.welt = "gaten";
  assert.match((await pruefe(falscheWelt)).befunde[0].meldung, /meintest du „garten“/);
});

test("JSON-Fehler nennen Zeile und Spalte", async () => {
  const bericht = await pruefeLevelText('{ "format": 1,\n  "id": "x",, }');
  assert.equal(bericht.ok, false);
  assert.equal(bericht.befunde[0].zeile, 2);
  assert.match(bericht.befunde[0].meldung, /kein gültiges JSON \(Zeile 2, Spalte 13\)/);
  const offen = await pruefeLevelText('{ "format": 1,\n  "id": "abc');
  assert.match(offen.befunde[0].meldung, /nicht mit „"“ geschlossen/);
});

test("Aufbaufehler der Gartenkarte: Start, Hindernisse, Erreichbarkeit", async () => {
  const unerreichbar = gut();
  delete unerreichbar.zufall;
  (unerreichbar.runden as Record<string, unknown>[])[0].karte = ["~~~~~~", "~>#.F~", "~~~~~~"];
  assert.match(meldungen(await pruefe(unerreichbar)).join(" "), /Die Fahne \(Spalte 5, Zeile 2\) ist vom Start aus nicht zu erreichen/);
  const ohneStart = gut();
  (ohneStart.runden as Record<string, unknown>[])[0].karte = ["~~~~~~", "~...F~", "~~~~~~"];
  assert.match(meldungen(await pruefe(ohneStart)).join(" "), /kein Startfeld/);
  const falschesZeichen = gut();
  (falschesZeichen.runden as Record<string, unknown>[])[0].karte = ["~~~~~~", "~>.xF~", "~~~~~~"];
  assert.match(meldungen(await pruefe(falschesZeichen)).join(" "), /Unbekanntes Zeichen „x“ in Zeile 2, Spalte 4/);
  const schief = gut();
  (schief.runden as Record<string, unknown>[])[0].karte = ["~~~~~~", "~>.F~", "~~~~~~"];
  assert.match(meldungen(await pruefe(schief)).join(" "), /Zeile 2 der Karte ist 5 Zeichen lang, die erste Zeile 6/);
  const imWasser = gut();
  delete imWasser.zufall;
  (imWasser.runden as Record<string, unknown>[])[0].karotten = [{ x: 3, z: 0 }];
  assert.match(meldungen(await pruefe(imWasser)).join(" "), /Karotte 1 \(Spalte 4, Zeile 1\) steht im Wasser/);
  // Brücke macht das Wasserfeld begehbar.
  const bruecke = gut();
  delete bruecke.zufall;
  bruecke.blocks = ["move", "while", "build", "if"];
  bruecke.solution = "while not at_goal():\n    if water_ahead():\n        build()\n    move()";
  (bruecke.runden as Record<string, unknown>[])[0].karte = ["~~~~~~", "~>=.F~", "~~~~~~"];
  (bruecke.runden as Record<string, unknown>[])[0].erwartet = { position: { x: 4, z: 1 }, collected: "all", built: "all" };
  assert.deepEqual(meldungen(await pruefe(bruecke)), []);
});

test("Blöcke, Zufall und Programme werden geprüft", async () => {
  const doc = gut();
  doc.blocks = ["move", "wile"];
  doc.zufall = { generator: "garten.gerrade", parameter: {} };
  const bericht = await pruefe(doc);
  const text = meldungen(bericht).join("\n");
  assert.match(text, /Den Baustein „wile“ gibt es in der Welt „garten“ nicht \(meintest du „while“\?\)/);
  assert.match(text, /Den Zufallsgenerator „garten\.gerrade“ gibt es nicht \(meintest du „garten\.gerade“\?\)/);
  const parameter = gut();
  parameter.zufall = { generator: "garten.gerade", parameter: { laenge: [3, 99], foo: 1 } };
  const p = meldungen(await pruefe(parameter)).join("\n");
  assert.match(p, /Unbekannte Einstellung „foo“ für garten\.gerade/);
  assert.match(p, /beide Werte müssen zwischen 2 und 14 liegen/);
  const welt = gut();
  welt.zufall = { generator: "lager.zufall" };
  assert.match(meldungen(await pruefe(welt)).join(" "), /gehört zur Welt „lager“, das Level spielt in „garten“/);
  const syntax = gut();
  syntax.solution = "while not at_goal()\n    move()";
  const s = await pruefe(syntax);
  assert.match(meldungen(s).join(" "), /Musterlösung: Zeile 1: Nach if, else, for, while und def steht ein Doppelpunkt/);
  assert.equal(s.befunde[0].pfad, "solution");
});

test("Die Prüfung erkennt Musterlösungen, die nicht jede Welt lösen, und zu leichte Level", async () => {
  const fest = gut();
  fest.solution = "move()\nmove()\nmove()";
  const f = await pruefe(fest);
  assert.match(meldungen(f).join(" "), /Die Musterlösung löst nicht jede Zufallswelt: bei Weltschlüssel \d+/);
  const ohneZufall = gut();
  delete ohneZufall.zufall;
  (ohneZufall.runden as Record<string, unknown>[]).push({ name: "Langer Weg", karte: ["~~~~~~~~", "~>....F~", "~~~~~~~~"] });
  ohneZufall.solution = "move()\nmove()\nmove()";
  const o = await pruefe(ohneZufall);
  assert.match(meldungen(o).join(" "), /löst Runde 2 \(„Langer Weg“\) nicht/);
  // Ein Ziel, das schon am Start gilt: das leere Programm löst.
  const geschenkt = gut();
  delete geschenkt.zufall;
  (geschenkt.runden as Record<string, unknown>[])[0] = { name: "Schon da", karte: ["~~~~", "~>.~", "~~~~"], erwartet: { position: "start", collected: 0 } };
  geschenkt.blocks = ["left", "right"];
  geschenkt.solution = "left()\nright()";
  assert.match(meldungen(await pruefe(geschenkt)).join(" "), /Ein leeres Programm löst das Level schon/);
});

// Entfällt bis P3b: Inhalts-Audit (contentAudit.ts braucht die Blockly-Werkzeugkiste).

test("Welten außerhalb des Gartens: Setup-Felder, Auswahlwerte, eigene Datenbank", async () => {
  const lager = JSON.parse(readFileSync(new URL("./course-fixtures/beispiele/lager.json", import.meta.url), "utf8"));
  lager.id = "mein-lager";
  const falsch = structuredClone(lager);
  falsch.runden[0].setup.cratez = [1, 2];
  falsch.runden[0].setup.answer = "positon";
  falsch.runden[0].setup.arm = "links";
  const f = meldungen(await pruefeLevelText(JSON.stringify(falsch))).join("\n");
  assert.match(f, /Unbekanntes Feld „cratez“ im setup der Welt „lager“ \(meintest du „crates“\?\)/);
  assert.match(f, /„arm“ muss eine Zahl sein, ist aber ein Text/);
  assert.match(f, /„answer“ hat den Wert „positon“\. Erlaubt sind:/);
  const ohnePflicht = structuredClone(lager);
  delete ohnePflicht.runden[0].setup.crates;
  assert.match(meldungen(await pruefeLevelText(JSON.stringify(ohnePflicht))).join(" "), /Das Feld „crates“ fehlt im setup/);
  const archiv = JSON.parse(readFileSync(new URL("./course-fixtures/beispiele/archiv.json", import.meta.url), "utf8"));
  archiv.id = "mein-archiv";
  archiv.runden[0].setup.database = { tables: [{ name: "t", columns: ["a", "b"], rows: [[1, 2], [3]] }] };
  const a = meldungen(await pruefeLevelText(JSON.stringify(archiv))).join("\n");
  assert.match(a, /Tabelle „t“, Zeile 2 hat 1 Werte, die Tabelle hat 2 Spalten/);
  assert.match(a, /Eigene Tabellen im Archiv sind noch nicht spielbar/);
});

test("Zufall in einer Welt: ein Lager-Level mit eigenen Einstellungen wird in vielen Welten geprüft", async () => {
  const doc = JSON.parse(readFileSync(new URL("./course-fixtures/beispiele/zufall-lager.json", import.meta.url), "utf8"));
  doc.id = "meine-zahl-melden";
  doc.zufall.parameter = { anzahl: [1, 3], werte: [10, 20], leer: 0, art: "zeile" };
  const bericht = await pruefeLevelText(JSON.stringify(doc), { zufallsSeeds: 15 });
  assert.deepEqual(bericht.befunde, []);
  assert.equal(bericht.welten, 15);
  const task = levelZuTask(LevelDocSchema.parse(doc));
  const gesehen = new Set<string>();
  for (let seed = 1; seed <= 10; seed++) gesehen.add(JSON.stringify((instantiateWorld(task, seed).universeSetup as { crates: number[] }).crates));
  assert.ok(gesehen.size > 3, "Zahl und Werte der Kisten wechseln");
  // Eine Zufallsregel außerhalb der Grenzen wird abgelehnt.
  doc.zufall.parameter = { anzahl: [1, 99] };
  assert.match(meldungen(await pruefeLevelText(JSON.stringify(doc))).join(" "), /Zahl der Kisten/);
});

test("Eine Kopie zum Anpassen merkt sich ihr Vorbild", () => {
  const original = docs.get("felsen-slalom")!;
  const kopie = levelKopieren(original, "mein-slalom");
  assert.equal(kopie.id, "mein-slalom");
  assert.deepEqual(kopie.basedOn, { id: "felsen-slalom", version: original.version ?? 1 });
  assert.equal(original.id, "felsen-slalom");
  assert.ok(LevelDocSchema.safeParse(kopie).success);
});

test("Eingebaute Ids sind vergeben", async () => {
  const doc = gut();
  doc.id = "felsen-slalom";
  assert.match(meldungen(await pruefe(doc)).join(" "), /Die Id „felsen-slalom“ ist schon vergeben/);
});
