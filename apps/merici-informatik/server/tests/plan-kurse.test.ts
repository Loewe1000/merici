// Tests: Kurse im Trainingsplan in Merici Informatik (Kurse nur mit Anmeldung) – npx tsx --test server/tests/plan-kurse.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../db.ts";
import { catalog } from "../course-catalog.app.ts";
import { mitKursen } from "@schule/kern/server/plan-kurse.ts";
import type { PracticeSheet, SheetItem } from "../../src/shared/api-types.ts";

const db = openDatabase(":memory:");
const level = catalog.levels.find((entry) => entry.chapterId)!;
const plan = (kurs: SheetItem["kurs"]) => ({ sections: [{ title: "", items: [{ text: "Kurs", blockIds: [], kurs }] }] }) as unknown as PracticeSheet;
const item = (sheet: PracticeSheet) => sheet.sections[0]!.items[0]!;

test("Öffentlicher Plan: Level ist ein Link mit Anmeldung, für Kinder mit Stand", () => {
  const sheet = plan({ art: "level", id: level.id });
  const gast = item(mitKursen(db, sheet, "gast")).kursInfo!;
  assert.equal(gast.adresse, `#/kurs/level/${level.id}`);
  assert.equal(gast.nurAngemeldet, true);
  assert.equal(item(mitKursen(db, sheet, "kind")).kursInfo!.nurAngemeldet, undefined);
});

test("Ziel weg: Platzhalter für Kinder und Gäste, die Lehrkraft behält den Eintrag", () => {
  const sheet = plan({ art: "kapitel", id: "gibt-es-nicht" });
  assert.equal(item(mitKursen(db, sheet, "gast")).unavailable, true);
  assert.equal(item(mitKursen(db, sheet, "kind")).unavailable, true);
  assert.deepEqual(item(mitKursen(db, sheet, "lehrkraft")).kurs, { art: "kapitel", id: "gibt-es-nicht" });
});
