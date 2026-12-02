// Logik-Test Faktor-Falle: jede Stufe liefert über 200 Startwerte lösbare, eindeutige Runden.
import test from "node:test";
import assert from "node:assert/strict";
import { auswerten, bauen, istTeiler, polyTex, produkt, rundeFehler, urteil, zerlegungTex, type Stufe } from "./faktor-falle";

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

test("Produkt und Schreibweise", () => {
  const c = produkt([{ p: 1, q: -1 }, { p: 1, q: 2 }, { p: 1, q: -3 }]);
  assert.deepEqual(c, [6, -5, -2, 1]);
  assert.equal(polyTex(c), "x^{3} − 2x^{2} − 5x + 6");
  assert.equal(auswerten(c, 1), 0);
  assert.ok(istTeiler(c, { p: 1, q: -1 }));
  assert.ok(!istTeiler(c, { p: 1, q: 1 }));
  assert.equal(zerlegungTex([{ p: 1, q: -2 }, { p: 1, q: -2 }, { p: 2, q: 1 }]), "(2x + 1) (x − 2)^{2}");
});

for (const stufe of [1, 2, 3] as Stufe[]) {
  test(`Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = bauen(stufe, zufall(seed));
      assert.equal(rundeFehler(r), null, `Stufe ${stufe} Seed ${seed}`);
      assert.equal(r.grad, stufe === 3 ? 4 : 3);
      assert.ok(urteil(r, r.loesung).ok);
      // eine falsche Wahl bekommt eine Rückmeldung ohne die Lösung
      const falsch = r.karten.find((k) => !istTeiler(r.schloss, k));
      if (falsch) {
        const u = urteil(r, [falsch, ...r.loesung.slice(1)]);
        assert.ok(!u.ok && u.text.length > 10);
      }
    }
  });
}
