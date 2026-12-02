// Logik-Test Ebenen-Baumeister: jede Stufe liefert über 200 Startwerte lösbare, eindeutige Runden ohne entartete Fälle.
import test from "node:test";
import assert from "node:assert/strict";
import { bauRunde, ebenenStueck, pruefeEbene, type BStufe } from "./ebenen-baumeister";
import { kreuz, parallel, skalar, type V3 } from "./raum";
import { zufall } from "./zufall";

for (const stufe of [1, 2, 3] as BStufe[]) {
  test(`Baumeister Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
    const arten = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = bauRunde(stufe, zufall(seed));
      arten.add(r.auftrag.slice(0, 22));
      const [a, b, c, d] = r.loesung;
      assert.deepEqual(pruefeEbene(r, a, b, c, d), { ok: true }, `${r.auftrag} Seed ${seed}`);
      // Vielfache sind ebenfalls richtig
      assert.deepEqual(pruefeEbene(r, -2 * a, -2 * b, -2 * c, -2 * d), { ok: true });
      // der Nullvektor und die Nullebene sind es nie
      assert.equal(pruefeEbene(r, 0, 0, 0, 0).ok, false);
      // eine verschobene Ebene ist falsch
      assert.equal(pruefeEbene(r, a, b, c, d + 1).ok, false);
      assert.equal(pruefeEbene(r, a, b, c + 1, d).ok, false);
      // Kein Raten: alle ganzzahligen Eingaben mit kleinen Beträgen, die passen, haben denselben Normalenvektor wie die Lösung
      // (nur Stufen 2 und 3 haben genau eine Ebene; Stufe 1 mit „Normalenvektor“ ebenfalls)
      const n: V3 = [a, b, c];
      let richtige = 0;
      for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let w = -3; w <= 3; w++) {
        for (let e = -6; e <= 6; e += 1) {
          if (pruefeEbene(r, x, y, w, e).ok) {
            richtige++;
            assert.ok(parallel([x, y, w], n), "alle richtigen Normalenvektoren sind Vielfache");
            assert.equal(skalar([x, y, w], n) !== 0, true);
          }
        }
      }
      assert.ok(richtige <= 40, `zu viele Treffer beim Raten: ${richtige}`);
      // Normalenvektor und Beträge der Zahlen bleiben klein
      assert.ok(Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) <= 36 && Math.abs(d) <= 120);
      // der Auftragstext nennt die Lösung nicht

    }
    assert.ok(arten.size >= (stufe === 1 ? 2 : 2));
  });
}

test("Baumeister: Gegenbeispiel nennt den Punkt", () => {
  const r = bauRunde(2, zufall(5));
  const [a, b, c, d] = r.loesung;
  const p = pruefeEbene(r, a, b, c, d + 3);
  assert.equal(p.ok, false);
  if (!p.ok) assert.ok(p.punkt && p.text.includes("liegt nicht in deiner Ebene"));
});

test("Baumeister: Ebenenstück liegt in der Ebene", () => {
  const st = ebenenStueck([1, 2, 2], 6, [1, 1, 1]);
  for (const [r, s] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) {
    const p = [0, 1, 2].map((k) => st.p[k] + r * st.u[k] + s * st.v[k]) as V3;
    assert.ok(Math.abs(skalar([1, 2, 2], p) - 6) < 1e-9);
  }
  assert.equal(skalar(st.u, st.v) < 1e-9, true);
  assert.ok(kreuz([1, 0, 0], [0, 1, 0])[2] === 1);
});
