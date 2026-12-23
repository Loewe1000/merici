// Inhaltstest der Übungs-Registry (Katalog, Block-Definitionen, Aufgabenerzeugung, Runde) – npx tsx --test server/tests/content.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BlockSession, blockDefs, books, createRng, generateTask, getBlockDef, isDraftBlockId, isReady, locateBlock, taskFromSeed, taskKey,
  type Task,
} from "../../src/content/index.ts";
import { spracheAufgabeVon } from "../../src/content/sprache/defs.ts";
import { protokollAus, teile } from "../../src/content/sprache/luecken.ts";
import { falscheAntwort, richtigeAntwort } from "../../src/content/sprache/antworten.ts";
import { pruefeAufgabe } from "../../src/content/sprache/pruefen.ts";
import { KATALOG } from "../../src/content/sprache/katalog.ts";

/** Solange der Katalog leer ist, gibt es keine Übung zum Prüfen: die Tests, die eine Übung brauchen, werden übersprungen */
const LEER = KATALOG.length === 0 ? "Katalog noch leer" : false;

const SEEDS = [0, 1, 2, 7, 42, 1234, 99999, 4294967295];

const catalogIds = books.flatMap((book) => book.chapters.flatMap((chapter) => chapter.sections.filter((section) => !section.knobeln).flatMap((section) => section.blocks.map((block) => block.id))));

test("Katalog und Registry stimmen überein, Block-IDs sind eindeutig", () => {
  if (KATALOG.length > 0) assert.ok(catalogIds.length > 0);
  assert.equal(new Set(catalogIds).size, catalogIds.length, "Block-IDs im Katalog eindeutig");
  const defIds = blockDefs.map((def) => def.id);
  assert.equal(new Set(defIds).size, defIds.length, "Übungs-IDs eindeutig");
  for (const id of catalogIds) {
    assert.ok(getBlockDef(id), `${id}: Katalog-Eintrag ohne Übung`);
    // Entwürfe (src/content/catalog.ts) sind bis zum Veröffentlichen nicht übbar, haben aber eine Übung
    assert.equal(isReady(id), !isDraftBlockId(id), `${id}: isReady`);
    assert.equal(locateBlock(id)?.block.id, id);
  }
  for (const id of defIds) assert.ok(locateBlock(id), `${id}: Übung ohne Katalog-Eintrag`);
  assert.equal(getBlockDef("gibts-nicht"), undefined);
  assert.equal(isReady("gibts-nicht"), false);
  assert.equal(locateBlock("gibts-nicht"), undefined);
  // Stufen im Katalog = Stufen der Übung
  for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections.filter((s) => !s.knobeln)) for (const info of section.blocks) {
    const def = getBlockDef(info.id)!;
    assert.deepEqual(Object.keys(info.levels).map(Number).sort(), [...def.levels].sort(), `${info.id}: Stufen`);
    assert.equal(locateBlock(info.id)?.section.id, section.id);
  }
});

test("taskFromSeed ist deterministisch, der Fingerabdruck stabil", { skip: LEER }, () => {
  for (const def of blockDefs) {
    for (const level of def.levels) {
      for (const seed of SEEDS) {
        const a = taskFromSeed(def, level, seed);
        const b = taskFromSeed(def, level, seed);
        assert.deepEqual(a, b, `${def.id} L${level} seed ${seed}`);
        assert.equal(JSON.stringify(a), JSON.stringify(b));
        assert.equal(a.key, b.key);
        assert.equal(taskKey(a, def), a.key);
        assert.equal(a.blockId, def.id);
        assert.equal(a.kind, def.kind);
        assert.equal(a.level, level);
        assert.equal(a.seed, seed);
        assert.ok(a.key.length > 0 && a.key.length <= 80);
      }
    }
  }
});

test("Stufen außerhalb der Übung werden begrenzt", { skip: LEER }, () => {
  for (const def of blockDefs) {
    assert.ok(def.levels.includes(taskFromSeed(def, 3, 5).level));
    assert.ok(def.levels.includes(taskFromSeed(def, 1, 5).level));
  }
});

test("Unterschiedliche Seeds ergeben meist unterschiedliche Fingerabdrücke", { skip: LEER }, () => {
  for (const def of blockDefs) {
    for (const level of def.levels) {
      const keys = new Set(Array.from({ length: 40 }, (_, seed) => taskFromSeed(def, level, seed + 1).key));
      assert.ok(keys.size >= 4, `${def.id} L${level}: nur ${keys.size} verschiedene Aufgaben in 40`);
    }
  }
});

test("generateTask meidet Fingerabdrücke aus avoid", { skip: LEER }, () => {
  for (const def of blockDefs) {
    for (const level of def.levels) {
      // die ersten Aufgaben der Folge sperren: die nächste darf keine davon sein
      const rng = createRng(7);
      const blocked = new Set<string>();
      for (let i = 0; i < 5; i++) blocked.add(generateTask(def, level, rng).key);
      for (let i = 0; i < 20; i++) {
        const task = generateTask(def, level, createRng(100 + i), blocked);
        assert.ok(!blocked.has(task.key), `${def.id} L${level}: gesperrte Aufgabe erneut gestellt`);
      }
      // gleiche Folge ohne Sperre ist reproduzierbar
      assert.equal(generateTask(def, level, createRng(7)).key, generateTask(def, level, createRng(7)).key);
    }
  }
  // ist alles gesperrt, kommt trotzdem eine Aufgabe (keine Endlosschleife, keine Ausnahme)
  const def = blockDefs[0];
  if (!def) return;
  const all = { has: () => true } as unknown as ReadonlySet<string>;
  assert.equal(generateTask(def, 1, createRng(3), all).blockId, def.id);
});

test("Sprach-Aufgaben sind gültig: Art, Kennung, Lösung besteht, falsche Antworten fallen durch", { skip: LEER }, () => {
  for (const def of blockDefs) {
    assert.equal(def.kind, "luecken", `${def.id}: gemeinsames Aufgabenformat`);
    assert.ok(def.levels.length > 0 && def.levels.every((level) => [1, 2, 3].includes(level)), `${def.id}: Stufen`);
    for (const level of def.levels) {
      for (let seed = 1; seed <= 30; seed++) {
        const task = taskFromSeed(def, level, seed);
        const aufgabe = spracheAufgabeVon(task)!;
        const where = `${def.id} L${level} seed ${seed}`;
        assert.equal(aufgabe.id, def.id, where);
        assert.equal(aufgabe.seed, seed, where);
        assert.ok(aufgabe.auftrag.length > 10 && aufgabe.tipps.length === 3 && aufgabe.erklaerung.length > 0, where);
        assert.ok(pruefeAufgabe(aufgabe, richtigeAntwort(aufgabe)).richtig, `${where}: richtige Antwort besteht`);
        for (let variante = 0; variante < 4; variante++) {
          assert.ok(!pruefeAufgabe(aufgabe, falscheAntwort(aufgabe, variante)).richtig, `${where}: falsche Antwort ${variante} fällt durch`);
        }
      }
    }
  }
});

test("BlockSession: sechs Aufgaben nacheinander, nie direkt dieselbe", { skip: LEER }, () => {
  for (const def of blockDefs) {
    for (const level of def.levels) {
      for (const seed of [1, 2, 3]) {
        const session = new BlockSession({ block: def, startLevel: level, seed });
        const keys: string[] = [];
        while (!session.finished) {
          const current = session.next()!;
          assert.equal(current.index, keys.length);
          assert.equal(current.task.blockId, def.id);
          keys.push(current.task.key);
          assert.equal(session.next(), current, "next() liefert bis record() dieselbe Aufgabe");
          session.record(keys.length % 2 ? "first" : "second");
        }
        assert.equal(keys.length, 6);
        assert.equal(session.next(), null);
        for (let i = 1; i < keys.length; i++) assert.notEqual(keys[i], keys[i - 1], `${def.id} L${level}: Aufgabe ${i + 1} wie die davor`);
        assert.deepEqual(session.askedKeys(), keys);
      }
    }
  }
});

test("BlockSession: snapshot und restore liefern dieselbe laufende Aufgabe", { skip: LEER }, () => {
  const def = blockDefs[0];
  const session = new BlockSession({ block: def, startLevel: def.levels[0], seed: 11 });
  session.next();
  session.record("first");
  session.next();
  session.record("failed");
  const running = session.next()!;
  const snapshot = JSON.parse(JSON.stringify(session.snapshot()));
  const restored = BlockSession.restore(def, snapshot);
  assert.deepEqual(restored.next(), running, "dieselbe Aufgabe, nicht neu gewürfelt");
  assert.deepEqual(restored.items, session.items);
  assert.deepEqual(restored.currentState, session.currentState);
  assert.deepEqual(restored.askedKeys(), session.askedKeys());
  // beide laufen gleich weiter
  session.record("first");
  restored.record("first");
  assert.equal(restored.items.length, 3);
  assert.deepEqual(restored.items, session.items);
  assert.notEqual(restored.next()!.task.key, running.task.key);
});

test("summarize liefert nicht leeren Text und nennt Antwort und Ergebnis", { skip: LEER }, () => {
  for (const def of blockDefs) {
    for (const level of def.levels) {
      const task = taskFromSeed(def, level, 5);
      const aufgabe = spracheAufgabeVon(task)!;
      const text = def.summarize?.(task);
      assert.ok(typeof text === "string" && text.includes(aufgabe.auftrag), `${def.id}: Text ohne Protokoll nennt den Auftrag`);
      const liste = teile(aufgabe);
      const richtig = protokollAus(aufgabe, liste.map((teil) => [richtigeAntwort(teil)]));
      const falsch = protokollAus(aufgabe, liste.map((teil) => [falscheAntwort(teil, 0), falscheAntwort(teil, 1)]));
      falsch.steps[0].hintLevel = 2;
      assert.ok(def.summarize!(task, richtig).includes("1. Versuch richtig"), `${def.id}: richtig`);
      const failed = def.summarize!(task, falsch);
      assert.ok(failed.includes("nicht gelöst") && failed.includes("Tipps: 2") && failed.length > text.length, `${def.id}: nicht gelöst`);
    }
  }
});

test("Task übersteht den JSON-Roundtrip verlustfrei", { skip: LEER }, () => {
  for (const def of blockDefs) {
    for (const level of def.levels) {
      for (const seed of SEEDS) {
        const task = taskFromSeed(def, level, seed);
        const back = JSON.parse(JSON.stringify(task)) as Task;
        assert.deepEqual(back, task);
        assert.equal(taskKey(back, def), task.key, "Fingerabdruck nach dem Roundtrip gleich");
        assert.deepEqual(taskFromSeed(def, level, seed), back, "neu erzeugt = gespeichert");
      }
    }
  }
});
