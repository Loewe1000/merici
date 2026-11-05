import test from "node:test";
import assert from "node:assert/strict";
import { tasks, archivedTasks } from "../../src/course/tasks.ts";
import { chapters } from "../../src/course/course.ts";
import { ANWENDEN_NACH } from "../../src/course/anwendenMapping.ts";
import { BRUECKEN } from "../../src/course/bruecken.ts";
import { benoetigtesGartenKapitel, gartenEinfuehrung } from "../../src/course/anwendenRegeln.ts";
import {
  ANWENDEN_WELTEN,
  BEREICHE,
  bereichVon,
  bereichVonKapitel,
  bereichVonWelt,
  istAnwenden,
} from "../../src/course/areas.ts";
import { isPrerequisite, isTaskUnlocked, nextCoreTask } from "../../src/course/access.ts";
import {
  anwendenFuer,
  angewandtFortschritt,
  angewandtFortschrittWelt,
  angewandtText,
  anwendenAufgaben,
  brueckenSatz,
  gartenKapitelGeschafft,
  istKapitelAngewandt,
  istKnobel,
  kapitelMitAnwenden,
  knobelAufgaben,
} from "../../src/course/anwenden.ts";

const anwenden = tasks.filter(istAnwenden);
const done = (list: { id: string; version?: number }[]) =>
  list.map((task) => ({ taskId: task.id, completed: true, version: task.version ?? 1 }));
const gardenCore = (n: number) =>
  tasks.filter((t) => !t.universe && t.chapterId === `kapitel-${n}` && isPrerequisite(t));

test("jede Anwenden-Aufgabe hat ein Gartenkapitel in den Daten, und umgekehrt", () => {
  assert.ok(anwenden.length >= 90);
  for (const task of anwenden) {
    const n = ANWENDEN_NACH[task.id];
    assert.ok(Number.isInteger(n) && n >= 1 && n <= 11, `${task.id}: ${n}`);
    assert.equal(task.anwendenNach, n, task.id);
  }
  for (const id of Object.keys(ANWENDEN_NACH))
    assert.ok(
      anwenden.some((task) => task.id === id) || archivedTasks.some((task) => task.id === id),
      `${id} ist keine Anwenden-Aufgabe`,
    );
  // Nur Anwenden-Aufgaben tragen das Feld.
  for (const task of tasks)
    if (!istAnwenden(task)) assert.equal(task.anwendenNach, undefined, task.id);
});

test("deklariertes Gartenkapitel ist nie früher als die Musterlösung und der Vorrat verlangen", () => {
  const intro = gartenEinfuehrung(tasks);
  const problems: string[] = [];
  for (const task of anwenden) {
    const needed = benoetigtesGartenKapitel(task, intro);
    if (task.anwendenNach! < needed.kapitel)
      problems.push(
        `${task.id}: deklariert ${task.anwendenNach}, braucht ${needed.kapitel} (${needed.grund})`,
      );
  }
  assert.deepEqual(problems, []);
});

test("Gartenkapitel-Einführung stimmt mit dem Garten überein (Blöcke der Regeln sind eingeführt)", () => {
  const intro = gartenEinfuehrung(tasks);
  for (const [block, chapter] of [
    ["repeat", 3],
    ["if", 5],
    ["while", 6],
    ["set", 7],
    ["for", 8],
    ["define", 9],
    ["read", 10],
    ["item", 11],
  ] as const)
    assert.equal(intro.get(block), chapter, block);
});

test("Bereiche: jedes Kapitel hat genau einen, Fraktale/Funk/Krypto sind Vertiefen", () => {
  const ids = BEREICHE.map((b) => b.id);
  assert.deepEqual(ids, ["erarbeiten", "anwenden", "vertiefen"]);
  for (const b of BEREICHE) assert.ok(b.label && b.kurz && b.beschreibung);
  for (const chapter of chapters)
    assert.ok(ids.includes(bereichVonKapitel(chapter.id, chapter.universe)), chapter.id);
  for (const id of ["welt-turtle-fraktale", "welt-rakete-funk", "welt-rakete-krypto"])
    assert.equal(bereichVonKapitel(id), "vertiefen", id);
  for (const id of ["welt-rakete", "welt-rakete-ausweichen", "welt-turtle", "welt-turtle-funktionen",
    "welt-turtle-muster", "welt-pixel", "welt-pixel-bedingt", "welt-pixel-daten", "welt-pixel-codierung"])
    assert.equal(bereichVonKapitel(id), "anwenden", id);
  assert.equal(bereichVonWelt("lager"), "vertiefen");
  assert.equal(bereichVonWelt(undefined), "erarbeiten");
  const counts = new Map<string, number>();
  for (const task of tasks) counts.set(bereichVon(task), (counts.get(bereichVon(task)) ?? 0) + 1);
  // Garten-Level im Thema „Im Dunkeln“ gehören zu Vertiefen, nicht zu Erarbeiten.
  assert.equal(bereichVonKapitel("welt-garten-dunkel"), "vertiefen");
  assert.equal(counts.get("erarbeiten"), tasks.filter((t) => !t.universe && t.chapterId !== "welt-garten-dunkel").length);
  assert.equal(counts.get("anwenden"), anwenden.length);
});

test("Brückensätze: jede Kombination aus Welt und Gartenkapitel mit Aufgaben hat einen eigenen Satz", () => {
  const problems: string[] = [];
  for (const task of anwenden) {
    const text = BRUECKEN[task.universe as keyof typeof BRUECKEN]?.[task.anwendenNach!];
    if (!text) problems.push(`${task.universe} nach Kapitel ${task.anwendenNach}`);
  }
  assert.deepEqual([...new Set(problems)], []);
  for (const welt of ANWENDEN_WELTEN)
    for (const [n, text] of Object.entries(BRUECKEN[welt])) {
      assert.match(text!, /^(Im|Wie im) Garten /, `${welt} ${n}`);
      assert.ok(text!.length <= 220, `${welt} ${n}: zu lang`);
      assert.ok(!/\b(Python|move\(|forward\()/.test(text!), `${welt} ${n}`);
    }
  assert.match(brueckenSatz("turtle", 3), /Im Garten/);
});

test("Anwenden-Aufgaben zu Kapitel n sind frei, sobald alle Pflichtaufgaben des Gartenkapitels n gelöst sind", () => {
  for (const n of kapitelMitAnwenden()) {
    const probe = anwendenAufgaben().find((t) => t.anwendenNach === n)!;
    const rows = done(gardenCore(n));
    assert.ok(rows.length > 0);
    assert.equal(isTaskUnlocked(probe.id, [], [], {}, tasks), false, `${probe.id} ohne Fortschritt`);
    assert.equal(
      isTaskUnlocked(probe.id, rows.slice(1), [], {}, tasks),
      false,
      `${probe.id} mit fehlender Pflichtaufgabe`,
    );
    assert.equal(isTaskUnlocked(probe.id, rows, [], {}, tasks), true, probe.id);
    // alle Aufgaben des Kapitels gleichzeitig frei, auch Transfer und Kür
    for (const t of anwendenAufgaben().filter((x) => x.anwendenNach === n))
      assert.equal(isTaskUnlocked(t.id, rows, [], {}, tasks), true, t.id);
  }
  // Lehrkraft und Freigabe bleiben stärker
  const probe = anwendenAufgaben()[0];
  assert.equal(isTaskUnlocked(probe.id, [], [], { teacher: true }, tasks), true);
  assert.equal(
    isTaskUnlocked(
      probe.id,
      [],
      [{ scope: "task", scopeId: probe.id, mode: "open", target: "all" }],
      {},
      tasks,
    ),
    true,
  );
});

test("Vertiefen bleibt wie bisher gestaffelt, Spielplatz ist offen", () => {
  const lager = tasks.filter((t) => t.chapterId === "welt-lager" && t.role === "core");
  assert.equal(isTaskUnlocked(lager[0].id, [], [], {}, tasks), true);
  assert.equal(isTaskUnlocked(lager[1].id, [], [], {}, tasks), false);
  const fraktale = tasks.filter((t) => t.chapterId === "welt-turtle-fraktale" && t.role === "core");
  assert.equal(isTaskUnlocked(fraktale[0].id, [], [], {}, tasks), true);
  assert.equal(isTaskUnlocked(fraktale[1].id, [], [], {}, tasks), false);
  assert.equal(isTaskUnlocked(fraktale[1].id, done([fraktale[0]]), [], {}, tasks), true);
});

test("Knobelaufgaben sind nie Voraussetzung", () => {
  const sample = tasks.filter((t) => t.universe === "lager" && t.chapterId === "welt-lager");
  const first = sample.find((t) => t.role === "core")!;
  const second = sample.filter((t) => t.role === "core")[1];
  // Eine markierte Knobelaufgabe vor second blockiert nichts.
  const knobel = { ...first, id: "knobel-test", knobel: true } as typeof first;
  const course = [first, knobel, second, ...tasks.filter((t) => t.id !== first.id && t.id !== second.id)];
  assert.equal(istKnobel(knobel), true);
  assert.equal(isPrerequisite(knobel), false);
  assert.equal(isTaskUnlocked(second.id, done([first]), [], {}, course), true);
  // Knobel selbst ist erst nach den Pflichtaufgaben des Kapitels offen.
  assert.equal(isTaskUnlocked("knobel-test", done([first]), [], {}, course), false);
  // „Weiter“ springt nie auf eine Knobelaufgabe.
  const all = new Set(course.map((t) => t.id));
  assert.notEqual(nextCoreTask(course, first, new Set([first.id]), all)?.id, "knobel-test");
  assert.deepEqual(knobelAufgaben("kapitel-1"), tasks.filter((t) => t.chapterId === "kapitel-1" && t.knobel));
});

test("Helfer: anwendenFuer gruppiert nach Welt, Fortschritt zählt gelöste Anwenden-Aufgaben", () => {
  const groups = anwendenFuer(4);
  // Reihenfolge wie in ANWENDEN_WELTEN; jede Welt mit Aufgaben zu Kapitel 4 ist dabei.
  const welten4 = groups.map((g) => g.welt);
  assert.deepEqual(welten4, ANWENDEN_WELTEN.filter((w) => welten4.includes(w)));
  assert.deepEqual(welten4.slice(0, 3), ["rakete", "turtle", "pixel"]);
  assert.ok(!welten4.includes("backstube" as never));
  for (const group of groups)
    for (const t of group.tasks) {
      assert.equal(t.universe, group.welt);
      assert.equal(t.anwendenNach, 4);
    }
  // Kapitel 3: Rakete und Malroboter (weitere Welten kommen mit neuen Aufgaben dazu, die Reihenfolge bleibt).
  const welten3 = anwendenFuer(3).map((g) => g.welt);
  assert.ok(welten3.includes("rakete") && welten3.includes("pixel"));
  assert.deepEqual(welten3, ANWENDEN_WELTEN.filter((w) => welten3.includes(w)));
  const total = groups.reduce((sum, g) => sum + g.tasks.length, 0);
  assert.deepEqual(angewandtFortschritt(4, []), { geloest: 0, gesamt: total });
  const one = groups[1].tasks[0];
  assert.deepEqual(angewandtFortschritt(4, done([one])), { geloest: 1, gesamt: total });
  assert.deepEqual(angewandtFortschritt(4, done([one]), "turtle").geloest, 1);
  assert.deepEqual(angewandtFortschritt(4, done([one]), "rakete").geloest, 0);
  assert.equal(angewandtText({ geloest: 3, gesamt: 5 }), "3 von 5 angewandt");
  assert.equal(istKapitelAngewandt(4, []), false);
  assert.equal(istKapitelAngewandt(4, done([one])), true);
  // Fortschritt einer alten Version zählt nicht
  assert.equal(istKapitelAngewandt(4, [{ taskId: one.id, completed: true, version: 99 }]), false);
  const turtleAll = anwendenAufgaben().filter((t) => t.universe === "turtle");
  assert.equal(angewandtFortschrittWelt("turtle", []).gesamt, turtleAll.length);
  assert.equal(gartenKapitelGeschafft(4, []), false);
  assert.equal(gartenKapitelGeschafft(4, done(gardenCore(4))), true);
});
