// Logik-Test Schachtelfabrik (Extremwert-Werkstatt): Zielfunktion, bester Schnitt und Randfall stimmen.
import test from "node:test";
import assert from "node:assert/strict";
import { V, baueRunden, bauen, dV, konkurrenz, optimum, randFall, rundeFehler, urteilKarte, urteilRand, urteilStelle, type Stufe } from "./extremwert-werkstatt";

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

test("Quadratischer Karton: x = a/6", () => {
  const r = bauen(1, [24, 24], false, zufall(1));
  assert.equal(r.xStern, 4);
  assert.equal(V(r, 4), 4 * 16 * 16);
  assert.equal(dV(r, 4), 0);
  assert.ok(urteilStelle(r, 4).ok);
  assert.ok(!urteilStelle(r, 2).text.includes("positiv"));
  assert.ok(urteilStelle(r, 2, 1).text.includes("positiv"));
  assert.ok(urteilStelle(r, 6, 1).text.includes("negativ"));
  assert.ok(urteilStelle(r, 12).text.includes("kein Boden"));
  assert.ok(!urteilKarte(r.karten.find((k) => !k.ok)!).ok);
  assert.ok(konkurrenz(r) < V(r, 4));
});

test("Stanze: Randfall und Innenfall", () => {
  const rand = bauen(3, [16, 10], true, zufall(1));
  assert.equal(rand.xStern, 2);
  assert.equal(rand.xmax, 1);
  assert.ok(randFall(rand));
  assert.equal(optimum(rand), 1);
  assert.ok(urteilRand(rand, V(rand, 1)).ok);
  assert.ok(urteilRand(rand, V(rand, 2)).text.includes("Stanze"));
  assert.ok(urteilRand(rand, 1).text.includes("nicht die Stelle"));
  const innen = bauen(3, [16, 10], false, zufall(1));
  assert.equal(optimum(innen), 2);
  assert.ok(urteilRand(innen, 144).ok);
  assert.ok(urteilRand(innen, V(innen, innen.xmax!)).text.includes("tiefsten Schnitt"));
});

for (const stufe of [1, 2, 3] as Stufe[]) {
  test(`Stufe ${stufe}: 200 Startwerte, lösbar`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const runden = baueRunden(stufe, 3, zufall(seed));
      assert.equal(runden.length, 3);
      assert.equal(new Set(runden.map((r) => `${r.a}x${r.b}`)).size, 3);
      for (const r of runden) assert.equal(rundeFehler(r), null, `Stufe ${stufe} Seed ${seed} ${r.a}x${r.b}`);
      if (stufe === 3) { assert.ok(runden.some((r) => randFall(r))); assert.ok(runden.some((r) => !randFall(r))); }
    }
  });
}
