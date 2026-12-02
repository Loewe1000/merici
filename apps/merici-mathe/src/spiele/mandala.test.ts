// Logik-Test Mandala-Maler: Jede Stufe erzeugt über 200 Vorbilder, die genau mit der besten Symmetrie und den erlaubten Tipps
// nachbaubar sind, mit keiner gröberen Symmetrie in der Tippzahl.
// Läuft mit: npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/spiele/mandala.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { ALLE_MODI, bahn, bahnenZahl, besteSymmetrie, gleichZellen, mandalaRunde, tippe, type Modus } from "./mandala";
import { zufall } from "./zufall";

test("Bilder: Achsen, Punkt, Drehung im 6×6-Feld", () => {
  assert.deepEqual(bahn("V", 6, 0), [0, 5]);
  assert.deepEqual(bahn("H", 6, 0), [0, 30]);
  assert.deepEqual(bahn("VH", 6, 1).sort((a, b) => a - b), [1, 4, 31, 34]);
  assert.deepEqual(bahn("P", 6, 1).sort((a, b) => a - b), [1, 34]);
  assert.equal(bahn("R4", 8, 1).length, 4);
  assert.deepEqual(bahn("D", 8, 1).sort((a, b) => a - b), [1, 8]);
  assert.deepEqual(bahn("D", 8, 9), [9]);
});

test("Tippen färbt die ganze Bahn, Löschen ist frei", () => {
  const a = tippe("V", 6, new Set(), 7);
  assert.equal(a.zaehlt, true);
  assert.deepEqual([...a.zellen].sort((x, y) => x - y), [7, 10]);
  const b = tippe("V", 6, a.zellen, 10);
  assert.equal(b.zaehlt, false);
  assert.equal(b.zellen.size, 0);
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: Vorbilder nachbaubar`, () => {
    const gesehen = new Set<Modus>();
    for (let s = 1; s <= 220; s++) {
      const r = mandalaRunde(stufe, zufall(s * 31337 + stufe));
      gesehen.add(r.modus);
      assert.ok(r.tipps >= 2 && r.tipps <= 5, `Tipps ${r.tipps}`);
      assert.ok(r.zellen.size >= 6 && r.zellen.size <= r.n * r.n * 0.6);
      // mit der besten Symmetrie: genau r.tipps Tipps
      let stand: ReadonlySet<number> = new Set();
      let tipps = 0;
      for (const i of r.zellen) {
        if (stand.has(i)) continue;
        const t = tippe(r.modus, r.n, stand, i);
        stand = t.zellen; if (t.zaehlt) tipps++;
      }
      assert.ok(gleichZellen(stand, r.zellen));
      assert.equal(tipps, r.tipps);
      // jede andere Symmetrie, die das Vorbild trifft, braucht mehr Tipps (sonst wäre die Aufgabe nicht eindeutig)
      for (const m of ALLE_MODI) {
        if (m === r.modus) continue;
        const k = bahnenZahl(m, r.n, r.zellen);
        if (k !== null) assert.ok(k >= r.tipps, `${m} braucht ${k} < ${r.tipps}`);
      }
      assert.equal(besteSymmetrie(r.n, r.zellen, r.modus).bausteine, r.tipps);
    }
    if (stufe === 3) assert.ok(gesehen.has("D") && gesehen.has("R4"));
    if (stufe === 1) assert.ok(gesehen.size >= 3);
  });
}
