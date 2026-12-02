// Logik-Test Bruch-Labyrinth: jede Stufe erzeugt über 200 Runden mit lösbarem (Stufe 1 und 2: eindeutigem) Weg, schöne Zahlen.
// Läuft mit: npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/spiele/bruch-labyrinth.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { alleWege, anwenden, labyrinthRueckmeldung, labyrinthRunde, rat, ratText, wegWert } from "./bruch-labyrinth";
import { zufall } from "./zufall";

test("Rechnen mit Brüchen stimmt", () => {
  assert.deepEqual(anwenden(rat(8), { art: "durch", w: rat(1, 2), text: "" }), rat(16));
  assert.deepEqual(anwenden(rat(12), { art: "mal", w: rat(3, 2), text: "" }), rat(18));
  assert.deepEqual(anwenden(rat(3), { art: "durch", w: rat(1, 10), text: "" }), rat(30));
  assert.equal(ratText(rat(3, 4)), "0,75");
  assert.equal(ratText(rat(5, 6)), "5/6");
  assert.equal(ratText(rat(7, 3)), "2 1/3");
});

test("Wege: 3×3 nach rechts und unten sind 6, 4×4 sind 20, frei 184", () => {
  assert.equal(alleWege(3, false).length, 6);
  assert.equal(alleWege(4, false).length, 20);
  assert.equal(alleWege(4, true).length, 184);
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: Runden lösbar, eindeutig, schön`, () => {
    for (let s = 1; s <= 220; s++) {
      const rnd = zufall(s * 7919 + stufe);
      const r = labyrinthRunde(stufe, rnd);
      assert.ok(r.loesungen.length >= 1);
      if (stufe < 3) assert.equal(r.loesungen.length, 1);
      for (const w of r.loesungen) {
        const q = wegWert(r, w);
        assert.deepEqual(q, r.ziel);
      }
      assert.ok(r.ziel.n * r.start.d !== r.start.n * r.ziel.d, "Ziel verschieden vom Start");
      // falscher Weg: Rückmeldung nennt die Zielzahl, aber keinen Weg
      const falsch = alleWege(r.groesse, r.frei).find((w) => wegWert(r, w).n * r.ziel.d !== r.ziel.n * wegWert(r, w).d)!;
      const t = labyrinthRueckmeldung(r, falsch);
      assert.ok(!/—| – |NaN|undefined/.test(t), t);
      assert.ok(t.split(/\s+/).length < 60);
    }
  });
}
