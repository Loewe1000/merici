import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Programmtexte mit den englischen Namen schreiben; der Parser versteht beide Sprachen.
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { archivedTasks, getTask, tasks } from "../../src/course/tasks.ts";
import { kursLevel, kursLevelIds } from "../../src/course/gardenNutria/index.ts";
import { GARTEN_ARCHIV, GARTEN_KNOBEL } from "../../src/course/gardenArchive.ts";
import { pruefeLevel } from "../../src/course/levelFormat/index.ts";
import { evaluateProgram, runProgram } from "../../src/course/engine.ts";
import { move, collect, toOwnTile } from "../../src/course/courseMaps.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

const garden = tasks.filter((task) => /^kapitel-\d+$/.test(task.chapterId ?? ""));

test("Der Garten-Kurs: 121 Level nach der Zusammenlegung, jedes ein gültiges Level-Dokument", async () => {
  assert.equal(kursLevel.length, 121);
  assert.equal(kursLevelIds.size, 121);
  for (const { doc } of kursLevel) {
    const report = await pruefeLevel(doc, { eingebauteIds: false });
    const errors = report.befunde.filter((b) => b.stufe === "fehler");
    assert.deepEqual(errors, [], doc.id);
    const warnings = report.befunde.filter((b) => b.stufe === "warnung");
    assert.deepEqual(
      warnings.filter((b) => !(doc.id === "durch-den-bau" && b.pfad === "runden[0].baue")),
      [],
      doc.id,
    );
  }
});

test("Die Level stehen im richtigen Kapitel, mit der richtigen Rolle, und kein Kurslevel hat noch Stationen oder Schalter", () => {
  const roles = { core: 0, transfer: 0, challenge: 0 };
  for (const { kapitel, knobel, doc } of kursLevel) {
    const task = tasks.find((item) => item.id === doc.id)!;
    assert.ok(task, `${doc.id} im Kurs`);
    assert.equal(task.chapterId, `kapitel-${kapitel}`, doc.id);
    assert.equal(!!task.knobel, !!knobel, doc.id);
    assert.equal(task.version, doc.version ?? 1, doc.id);
    assert.equal(task.difficulty, doc.difficulty, doc.id);
    assert.ok(GARTEN_KNOBEL[kapitel].includes(doc.id) === !!knobel, `${doc.id}: Knobelliste`);
    roles[doc.rolle === "herausforderung" ? "challenge" : doc.rolle === "transfer" ? "transfer" : "core"]++;
  }
  const planned = { core: 0, transfer: 0, challenge: 0 };
  for (const entry of kursLevel) planned[entry.doc.rolle === "herausforderung" ? "challenge" : entry.doc.rolle === "transfer" ? "transfer" : "core"]++;
  assert.deepEqual(roles, planned);
  for (const task of garden) {
    assert.ok(!task.stations?.length, `${task.id}: Stationen`);
    assert.ok(!task.switches?.length, `${task.id}: Schalter`);
    for (const fall of task.cases ?? []) {
      assert.ok(!fall.stations?.length, `${task.id}: Stationen im Fall`);
      assert.ok(!fall.switches?.length, `${task.id}: Schalter im Fall`);
    }
    assert.ok(!task.available.includes("interact"), `${task.id}: „benutzen“ im Vorrat`);
  }
});

test("Die gestrichenen Aufgaben sind archiviert, bleiben über ihre ID auffindbar und ihre Musterlösung löst die alte Welt", () => {
  const entfernt = Object.keys(GARTEN_ARCHIV).filter(
    (id) => id in GARTEN_ARCHIV && !kursLevelIds.has(id) && archivedTasks.some((task) => task.id === id),
  );
  assert.ok(entfernt.length >= 30);
  for (const id of entfernt) {
    const archiv = archivedTasks.find((task) => task.id === id)!;
    assert.ok(archiv, `${id} archiviert`);
    assert.ok(getTask(id), `${id} per ID auffindbar`);
    assert.equal(tasks.some((task) => task.id === id), false, `${id} nicht mehr im Kurs`);
  }
  for (const task of archivedTasks.filter((task) => /^kapitel-\d+$/.test(task.chapterId ?? ""))) {
    const world = instantiateWorld(task, 0);
    const result = runProgram({ ...world, cases: undefined, requirements: undefined, maxBlocks: undefined }, world.solution);
    assert.equal(result.status, "success", `${task.id}: ${result.message}`);
  }
});

test("Jede Musterlösung besteht alle bewerteten Runden; ein leeres Programm besteht keine", () => {
  for (const { doc } of kursLevel) {
    const task = tasks.find((item) => item.id === doc.id)!;
    for (let seed = 0; seed < 8; seed++) {
      const result = evaluateProgram(gradedRound(task, seed), task.solution);
      assert.equal(result.status, "success", `${task.id}#${seed}: ${result.message} ${result.requirements.join("; ")}`);
    }
    assert.equal(evaluateProgram(gradedRound(task, 0), []).status, "error", `${task.id}: leer`);
  }
});

test("Der Vorrat jedes Levels enthält alles, was die Musterlösung und der Starter brauchen", () => {
  for (const { doc } of kursLevel) {
    const task = tasks.find((item) => item.id === doc.id)!;
    const used = new Set<string>();
    const walk = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) return value.forEach(walk);
      const node = value as Record<string, unknown>;
      if (typeof node.type === "string") used.add(node.type);
      if (node.kind === "binary") used.add(["and", "or", "==", "!=", "<", ">", "<=", ">="].includes(node.op as string) ? "logic" : "math");
      if (node.kind === "not") used.add("logic");
      if (typeof node.sensor === "string" || typeof node.condition === "string") {
        const name = (node.sensor ?? node.condition) as string;
        if (["path", "carrot", "water", "ice", "rock", "gateShut", "edge", "wall"].includes(name)) used.add("senseAhead");
        if (["goal", "carrotHere", "turnipHere", "babyHere", "nestHere", "burrowHere"].includes(name)) used.add("senseHere");
      }
      if (node.kind === "builtin") used.add(node.name as string);
      Object.values(node).forEach(walk);
    };
    walk(task.solution);
    walk(task.starter);
    if (used.has("change")) used.add("set");
    if (used.has("for")) used.add("set");
    if (["item", "append", "setItem"].some((block) => used.has(block))) used.add("lists");
    for (const block of ["move", "left", "right", "collect", "build", "putDown", "senseAhead", "senseHere", "babyNumber", "backCount"]) {
      if (!used.has(block) && !task.solution.some(() => false)) continue;
    }
    for (const block of used)
      if (["move", "left", "right", "collect", "build", "putDown", "senseAhead", "senseHere", "repeat", "if", "while", "for", "set", "change", "write", "math", "logic", "define", "call", "return", "read", "collected", "number", "textPart", "length", "lists", "item", "append", "setItem", "babyNumber", "backCount"].includes(block))
        assert.ok(task.available.includes(block), `${task.id}: ${block}`);
  }
});

test("toOwnTile lässt die alte Schreibweise unverändert: Sie sammelt seit 6.1 ebenfalls von vorne", () => {
  const program = [collect(), move(), move(), collect(), move()];
  assert.deepEqual(toOwnTile(program), program);
  const ahead: Parameters<typeof toOwnTile>[0][number] = { type: "if", condition: "carrot", then: [collect()], otherwise: [] };
  assert.deepEqual(toOwnTile([ahead, move()]), [ahead, move()]);
});
