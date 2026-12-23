// Blockvorrat: Befehle der Welt nach Tätigkeit, darunter die Sprache mit überall gleichen Namen und Farben.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hiddenTasks, TASKS } from "../../src/course/tasks.ts";
import { blockColors } from "../../src/course/theme.ts";
import { UNIVERSES } from "../../src/course/universes/index.ts";
import { gruppenVon } from "../../src/course/universes/types.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";

test("Jeder Weltbefehl steht in genau einer Kategorie", () => {
  for (const u of UNIVERSES) {
    const alle = [...u.commands, ...u.queries].map((x) => x.name).sort();
    assert.deepEqual(gruppenVon(u).flatMap((g) => [...g.befehle]).sort(), alle, u.id);
    assert.ok(!gruppenVon(u).some((g) => g.name === u.title), `${u.id}: Kategorie heißt nach der Tätigkeit, nicht nach dem Kurs`);
  }
});

test("Sprachkategorien heißen in allen Kursen gleich, und gleicher Name heißt gleiche Farbe", () => {
  const farbe = new Map<string, string>();
  const sprache = new Set<string>();
  for (const task of [...TASKS, ...hiddenTasks]) {
    const bereiche = taskToolbox(task).contents.map((c) => {
      assert.equal(farbe.get(c.name) ?? c.colour, c.colour, `${task.id}: ${c.name}`);
      farbe.set(c.name, c.colour);
      if (c.bereich === "Programmieren") sprache.add(c.name);
      return c.bereich;
    });
    assert.ok(!bereiche.join(" ").includes("Programmieren Welt"), `${task.id}: erst die Welt, dann die Sprache`);
  }
  assert.deepEqual([...sprache].sort(), ["Bedingungen", "Eigene Befehle", "Listen", "Rechnen", "Schleifen", "Text und Ausgabe", "Variablen"]);
});

test("Weiße Schrift ist auf jeder Blockfarbe lesbar", () => {
  const hell = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const [name, hex] of Object.entries(blockColors)) assert.ok(1.05 / (hell(hex) + 0.05) >= 4.4, `${name} ${hex}`);
});
