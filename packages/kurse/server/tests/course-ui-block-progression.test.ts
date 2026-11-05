import test from "node:test";
import assert from "node:assert/strict";
import { tasks } from "../../src/course/tasks.ts";
import { CHAPTERS } from "../../src/course/course.ts";
import {
  GARTEN_BLOECKE,
  gartenBloeckeBis,
  gartenEinfuehrung,
  worldKind,
} from "../../src/course/toolboxFocus.ts";
import { istAnwenden } from "../../src/course/areas.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { UNIVERSES } from "../../src/course/universes/index.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";

const withBlocks = tasks.filter(
  (task) => !task.languages || task.languages.includes("blocks"),
);
const chapterRank = new Map(CHAPTERS.map((chapter, i) => [chapter.id, i]));
// Anwenden-Welten wachsen entlang der Gartenkapitel (anwendenNach), alle anderen
// Welten entlang ihrer eigenen Kapitel.
function inCourseOrder(list: typeof tasks) {
  const rank = (task: (typeof tasks)[number]) =>
    istAnwenden(task) ? task.anwendenNach! : chapterRank.get(task.chapterId ?? "")!;
  return list
    .map((task, i) => ({ task, i }))
    .sort((a, b) => rank(a.task) - rank(b.task) || a.i - b.i)
    .map((entry) => entry.task);
}
const weltBefehle = (universe: string) => {
  const world = UNIVERSES.find((entry) => entry.id === universe);
  return new Set([...(world?.commands ?? []), ...(world?.queries ?? [])].map((s) => s.name));
};
const worlds = new Map<string, typeof tasks>();
for (const task of withBlocks)
  worlds.set(worldKind(task), [...(worlds.get(worldKind(task)) ?? []), task]);

test("Blöcke werden innerhalb einer Welt nie weniger (Pflichtweg und Kür)", () => {
  const problems: string[] = [];
  for (const [kind, list] of worlds) {
    const introduced = new Set<string>();
    for (const task of inCourseOrder(list)) {
      const shown = new Set(task.toolbox);
      for (const block of introduced)
        if (!shown.has(block)) problems.push(`${kind}: ${task.id} zeigt „${block}“ nicht mehr`);
      for (const block of task.toolbox ?? [])
        if (!task.available.includes(block))
          problems.push(`${kind}: ${task.id} zeigt „${block}“, erlaubt es aber nicht`);
      // Nur der Pflichtweg führt Blöcke ein; Kür nimmt den Stand ihrer Position mit.
      if (task.role === "core") task.toolbox?.forEach((block) => introduced.add(block));
    }
  }
  assert.deepEqual(problems.slice(0, 20), []);
});

test("Kür führt keine Blöcke in den Pflichtweg ein", () => {
  const problems: string[] = [];
  for (const [kind, list] of worlds) {
    const core = list.filter((task) => task.role === "core");
    // In Anwenden-Welten stammen die gemeinsamen Blöcke aus dem Garten (eigener Test unten);
    // hier zählen nur die Befehle und Sensoren der Welt.
    const gemeinsam = (task: (typeof tasks)[number], block: string) =>
      istAnwenden(task) && !weltBefehle(task.universe!).has(block);
    const coreBlocks = new Set(core.flatMap((task) => task.toolbox ?? []));
    for (const task of core)
      for (const block of task.toolbox ?? [])
        if (!coreBlocks.has(block)) problems.push(`${kind}: ${task.id} ${block}`);
    // Ein Pflichtlevel zeigt nichts, was nicht ein Pflichtlevel selbst eingeführt hat.
    const own = new Set<string>();
    for (const task of inCourseOrder(core)) {
      const carried = new Set(task.toolboxCarried ?? []);
      for (const block of carried)
        if (!own.has(block) && !gemeinsam(task, block)) problems.push(`${kind}: ${task.id} übernimmt „${block}“ aus der Kür`);
      task.toolbox?.forEach((block) => own.add(block));
    }
  }
  assert.deepEqual(problems.slice(0, 20), []);
});

test("Welten mischen ihre Blöcke nicht: Weltbefehle stammen aus der eigenen Welt", () => {
  const problems: string[] = [];
  const commandsOf = (id: string) => {
    const universe = UNIVERSES.find((entry) => entry.id === id);
    return new Set([...(universe?.commands ?? []), ...(universe?.queries ?? [])].map((s) => s.name));
  };
  const allWorld = new Set(UNIVERSES.flatMap((u) => [...commandsOf(u.id)]));
  for (const task of withBlocks) {
    const own = commandsOf(task.universe ?? "");
    for (const block of task.toolbox ?? [])
      if (allWorld.has(block) && !own.has(block))
        problems.push(`${task.id}: „${block}“ gehört zu einer anderen Welt`);
  }
  assert.deepEqual(problems.slice(0, 20), []);
});

test("Funkraum und Sortierturm behalten ihre eigene Blockfamilie", () => {
  const rocket = withBlocks.filter((task) => task.universe === "rakete");
  const funk = rocket.filter((task) => worldKind(task) === "rakete:funk");
  assert.ok(funk.length > 0 && funk.length < rocket.length);
  for (const task of funk)
    for (const block of ["fly", "steerLeft", "steerRight", "asteroidAhead", "docked"])
      assert.ok(!task.available.includes(block), `${task.id}: ${block}`);
  for (const task of rocket.filter((entry) => worldKind(entry) === "rakete"))
    assert.ok(!task.available.includes("alphabet"), task.id);
});

test("eine instanziierte Welt mit eigener Musterlösung verliert keinen übernommenen Block", () => {
  const problems: string[] = [];
  for (const task of withBlocks)
    for (const seed of [1, 7]) {
      const world = instantiateWorld(task, seed);
      for (const block of task.toolboxCarried ?? [])
        if (!world.toolbox?.includes(block))
          problems.push(`${task.id}@${seed}: „${block}“ fehlt`);
    }
  assert.deepEqual(problems.slice(0, 20), []);
});

test("Blockly zeigt Pflichtlevel für Pflichtlevel mindestens dieselben Blöcke", () => {
  const types = (task: (typeof tasks)[number]) =>
    new Set(taskToolbox(task).contents.flatMap((c) => c.contents.map((item: any) => item.type as string)));
  for (const [kind, list] of worlds) {
    let previous = new Set<string>();
    for (const task of inCourseOrder(list).filter((entry) => entry.role === "core")) {
      const now = types(task);
      // Einzige weltabhängige Ausnahme: der Stationssensor fragt Stationen ab und
      // wird nur gezeigt, wenn die Welt wirklich welche hat (blockDefinitions.ts).
      const lost = [...previous].filter(
        (type) => !now.has(type) && type !== "nut_stationSensor",
      );
      assert.deepEqual(lost, [], `${kind}: ${task.id}`);
      previous = now;
    }
  }
});

test("Anwenden: der Vorrat folgt den Gartenkapiteln (Garten bis anwendenNach plus Weltbefehle)", () => {
  const intro = gartenEinfuehrung(tasks);
  const problems: string[] = [];
  const anwenden = withBlocks.filter(istAnwenden);
  assert.ok(anwenden.length > 50);
  for (const task of anwenden) {
    const n = task.anwendenNach!;
    const erlaubt = new Set(gartenBloeckeBis(intro, n));
    const welt = weltBefehle(task.universe!);
    const shown = new Set(task.toolbox);
    for (const block of shown) {
      if (welt.has(block)) continue;
      if (GARTEN_BLOECKE.has(block)) problems.push(`${task.id}: Gartenbefehl „${block}“`);
      else if (!erlaubt.has(block))
        problems.push(`${task.id} (nach Kapitel ${n}) zeigt „${block}“ (Kapitel ${intro.get(block)})`);
    }
    for (const block of erlaubt)
      if (!shown.has(block))
        problems.push(`${task.id} (nach Kapitel ${n}) zeigt „${block}“ nicht`);
  }
  assert.deepEqual(problems.slice(0, 20), []);
});

test("Vertiefen-Kapitel von Rakete und Schildkröte (Fraktale) haben einen eigenen Vorrat", () => {
  const fraktale = withBlocks.filter((task) => task.chapterId === "welt-turtle-fraktale");
  assert.ok(fraktale.length > 0);
  for (const task of fraktale) {
    assert.equal(worldKind(task), "turtle:vertiefen");
    assert.equal(task.anwendenNach, undefined);
  }
  assert.ok(
    withBlocks.filter((t) => t.universe === "turtle" && istAnwenden(t)).every((t) => worldKind(t) === "turtle"),
  );
});
