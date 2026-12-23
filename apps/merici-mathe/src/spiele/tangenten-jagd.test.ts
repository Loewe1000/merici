// Logik-Test Tangenten-Jagd: jede Stufe liefert über 200 Startwerte lösbare Runden mit drei verschiedenen Zielen.
import test from "node:test";
import assert from "node:assert/strict";
import { bauen, f, f1, rundeFehler, termTex, urteil, type Stufe, trefferPunkte } from "./tangenten-jagd";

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

test("Ableitung und Term", () => {
  assert.equal(f1([0, -3, 0, 1], 2), 9);
  assert.equal(f([0, -3, 0, 1], 2), 2);
  assert.equal(termTex([0, -3, 0, 1]), "x^{3} − 3x");
  assert.equal(termTex([-1.5, 0, 0.25, 0]), "0{,}25x^{2} − 1{,}5");
});

for (const stufe of [1, 2, 3] as Stufe[]) {
  test(`Stufe ${stufe}: 200 Startwerte, lösbar`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = bauen(stufe, zufall(seed));
      assert.equal(rundeFehler(r), null, `Stufe ${stufe} Seed ${seed}`);
      r.ziele.forEach((z, i) => {
        assert.ok(urteil(r, i, z.steigung).ok);
        assert.ok(!urteil(r, i, z.steigung + 1).ok);
        const u = urteil(r, i, z.steigung - 1);
        assert.ok(!u.ok && u.text.includes("zu klein"));
      });
    }
  });
}

test("Tangenten-Jagd: Punkte nach Genauigkeit und Fehlschüssen", () => {
  assert.equal(trefferPunkte(0, 0.3, 0), 100);
  assert.equal(trefferPunkte(0.25, 0.3, 0), 60);
  assert.equal(trefferPunkte(-0.3, 0.3, 0), 50);
  assert.equal(trefferPunkte(0, 0.3, 2), 60);
  assert.equal(trefferPunkte(0.3, 0.3, 4), 10);
});
