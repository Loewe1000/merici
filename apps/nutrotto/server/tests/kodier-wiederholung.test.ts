// Wiederholungssperre in einer Runde: die Sitzung nutzt den contentKey der Übung (ohne Seed) – npx tsx --test server/tests/kodier-wiederholung.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { BlockSession, contentKey, getBlockDef } from "../../src/content/index.ts";

// Übungen mit kleinem Vorrat, bei denen Kinder am 02.11.2026 denselben Inhalt zweimal in einer Runde bekamen
const IDS = ["zc2-morse-satz-lesen", "zc1-morse-schreiben", "zc1-braille-namen-schreiben", "bk2-stufen-und-bit", "bk1-breite-waehlen"];

test("kein Inhalt zweimal in einer Runde", () => {
  for (const id of IDS) {
    const def = getBlockDef(id);
    assert.ok(def, id);
    for (let seed = 1; seed <= 100; seed++) {
      const session = new BlockSession({ block: def, startLevel: def.levels[0], seed });
      const keys: string[] = [];
      while (!session.finished) {
        keys.push(contentKey(session.next()!.task, def));
        session.record("first");
      }
      assert.equal(new Set(keys).size, keys.length, `${id}, Seed ${seed}`);
    }
  }
});
