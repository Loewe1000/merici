// Logik-Test Fairness-Labor: jede Stufe liefert über 200 Startwerte lösbare, eindeutige Runden ohne entartete Fälle.
import test from "node:test";
import assert from "node:assert/strict";
import { erwartung, fairHinweis, fairRunde, pruefe, simuliere, summeCent, type FStufe } from "./fairness";
import { zufall } from "./zufall";

for (const stufe of [1, 2, 3] as FStufe[]) {
  test(`Fairness Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = fairRunde(stufe, zufall(seed));
      assert.equal(r.faelle.reduce((a, f) => a + f.k, 0), r.nenner, "Wahrscheinlichkeiten ergeben 1");
      assert.ok(r.faelle.every((f) => f.k > 0));
      assert.equal(r.frei.length, stufe === 2 ? 2 : 1);
      assert.deepEqual(pruefe(r, r.loesung), { art: "ok" }, `Seed ${seed}`);
      assert.equal(Math.abs(erwartung(r, r.loesung)) < 1e-9, true);
      // Startwert 0 ist nie die Lösung
      assert.notEqual(summeCent(r, r.frei.map(() => 0)), 0);
      if (stufe !== 2) {
        // eindeutig: jede andere Zahl ist falsch
        for (const d of [-1, -0.5, 0.5, 1, 2]) {
          assert.notEqual(pruefe(r, [r.loesung[0] + d]).art, "ok");
        }
        // Gewinne gemischt (mindestens ein Plus und ein Minus)
        const alle = r.faelle.map((f, i) => (r.frei.includes(i) ? r.loesung[0] : f.wert as number));
        assert.ok(alle.some((x) => x > 0) && alle.some((x) => x < 0));
      } else {
        assert.ok(r.loesung.every((x) => x > 0), "Gewinne positiv");
        assert.equal(pruefe(r, [-1, r.loesung[1] + 6]).art, "negativ");
        // genau eine Lösung: kein anderes Paar mit kleinen Gewinnen besteht
        let n = 0;
        for (let a = 0; a <= 60; a++) for (let b = 0; b <= 60 * 5; b++) if (pruefe(r, [a, b]).art === "ok") n++;
        assert.equal(n, 1);
      }
    }
  });
}

test("Fairness: Rückmeldungen nennen die Lösung nicht", () => {
  for (let seed = 1; seed <= 50; seed++) {
    for (const stufe of [1, 2, 3] as FStufe[]) {
      const r = fairRunde(stufe, zufall(seed));
      const falsch = r.frei.map(() => 0);
      const p = pruefe(r, falsch);
      const t = fairHinweis(r, p);
      for (const l of r.loesung) assert.ok(!t.includes(String(l).replace(".", ",") + " "), t);
    }
  }
});

test("Fairness: Simulation läuft auf den Erwartungswert zu", () => {
  const r = fairRunde(1, zufall(7));
  const v = simuliere(r, r.loesung, 1000, zufall(3));
  assert.equal(v.length, 1000);
  assert.ok(Math.abs(v[999]) < 1.0);
});

test("Fairness: Eingaben mit zu vielen Nachkommastellen und leere", () => {
  const r = fairRunde(1, zufall(1));
  assert.equal(pruefe(r, [1.234]).art, "cent");
  assert.equal(pruefe(r, [null]).art, "leer");
});
