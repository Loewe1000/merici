// Logik-Test Kennwert-Schmiede: jede Stufe liefert über 200 Startwerte lösbare Aufträge ohne entartete Fälle.
import test from "node:test";
import assert from "node:assert/strict";
import { baueAuftrag, kennwerte, mitEinemPunkt, pruefe, ANZAHL, type Stufe } from "./kennwert-schmiede";

function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("Kennwerte: Quartile ohne Median bei ungeradem n", () => {
  const k = kennwerte([2, 4, 5, 9, 10]);
  assert.equal(k.mittel, 6);
  assert.equal(k.median, 5);
  assert.equal(k.spanne, 8);
  assert.equal(k.q1, 3);
  assert.equal(k.q3, 9.5);
  const k7 = kennwerte([1, 2, 3, 4, 5, 6, 7]);
  assert.equal(k7.q1, 2);
  assert.equal(k7.q3, 6);
});

for (const stufe of [1, 2, 3] as Stufe[]) {
  test(`Stufe ${stufe}: 200 Startwerte, lösbar, nicht schon gelöst`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const a = baueAuftrag(stufe, zufall(seed));
      assert.equal(a.start.length, ANZAHL[stufe]);
      assert.ok(pruefe(a, a.beispiel).ok, `Beispiel löst nicht (Seed ${seed})`);
      assert.ok(!pruefe(a, a.start).ok, `Start ist schon die Lösung (Seed ${seed})`);
      for (const p of [...a.start, ...a.beispiel]) assert.ok(p >= a.min && p <= a.max && Number.isInteger(p));
      if (a.verschieden) { assert.equal(new Set(a.beispiel).size, a.beispiel.length); assert.equal(new Set(a.start).size, a.start.length); }
      if (stufe !== 2) { assert.ok(pruefe(a, a.beispiel).veraendert <= 2); assert.ok(!mitEinemPunkt(a), `mit einem Punkt lösbar (Seed ${seed})`); }
      // Zielwerte sind nie ein Ablenker aus dem Start: kein Ziel stimmt am Start schon überein (außer Stufe 3, wo Quartile bleiben)
      if (stufe !== 3) assert.ok(pruefe(a, a.start).zeilen.every((z) => !z.ok));
    }
  });
}
