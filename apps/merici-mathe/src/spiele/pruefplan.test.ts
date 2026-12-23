// Logik-Test Prüfplan-Planer: jede Stufe liefert über 200 Startwerte lösbare, eindeutige Runden ohne entartete Fälle.
import test from "node:test";
import assert from "node:assert/strict";
import { LOHN, STRAFE, annahme, bewerte, binomKum, gewinn, vorhersagePasst, optimum, pruefHinweis, pruefRunde, type PStufe } from "./pruefplan";
import { binomBereich } from "./zufallslabor";
import { zufall } from "./zufall";

test("binomKum stimmt mit der Summe der Einzelwahrscheinlichkeiten überein", () => {
  for (const [n, p, c] of [[10, 0.3, 4], [50, 0.02, 2], [100, 0.1, 15], [200, 0.05, 6]] as [number, number, number][]) {
    assert.ok(Math.abs(binomKum(n, p, c) - binomBereich(n, p, 0, c)) < 1e-9);
  }
  assert.equal(binomKum(10, 0.5, 10), 1);
  assert.equal(binomKum(10, 0.5, -1), 0);
});

test("Optimum der Schraubenaufgabe", () => {
  const o = optimum(0.02, 0.1, 0.05, 0.1);
  assert.ok(o && o.n > 20 && o.n < 120);
  // n − 1 geht nicht, n geht
  const alle = (n: number) => { for (let c = 0; c <= n; c++) if (annahme(n, c, 0.02) >= 0.95 && annahme(n, c, 0.1) <= 0.1) return true; return false; };
  assert.ok(alle(o!.n) && !alle(o!.n - 1));
});

for (const stufe of [1, 2, 3] as PStufe[]) {
  test(`Prüfplan Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = pruefRunde(stufe, zufall(seed));
      const o = optimum(r.pGut, r.pSchlecht, r.alpha, r.beta)!;
      assert.equal(o.n, r.nMin);
      assert.ok(r.nMin >= 15 && r.nMin <= 150, `nMin ${r.nMin}`);
      assert.ok(r.budget >= r.nMin && r.budget <= 200 && r.budget > r.nMin);
      const b = bewerte(r, o.n, o.c);
      assert.ok(b.gutOk && b.schlechtOk && b.billigGenug);
      // ein kleineres n als das Minimum schafft es nie
      for (let c = 0; c <= r.nMin - 1; c++) { const k = bewerte(r, r.nMin - 1, c); assert.ok(!(k.gutOk && k.schlechtOk)); }
      // das Budget lässt nur wenige Lösungen zu (kein Raten): Anzahl der Paare (n, c) mit Erfolg
      let treffer = 0;
      for (let n = 1; n <= r.budget; n++) for (let c = 0; c <= Math.min(n, 40); c++) { const k = bewerte(r, n, c); if (k.gutOk && k.schlechtOk) treffer++; }
      assert.ok(treffer >= 1);
      if (stufe === 3) assert.ok(treffer <= 30, `Stufe 3: ${treffer} Treffer`);
      // Hinweise nennen die Lösung nicht
      const schlecht = bewerte(r, r.nMin - 1, 0);
      const t = pruefHinweis(r, schlecht, r.nMin - 1, 0, stufe < 3);
      assert.ok(!t.includes(`c = ${o.c}`));
    }
  });
}

test("Prüfplan: Gewinn und Vorhersage", () => {
  assert.equal(gewinn(50, 2), LOHN - 50 - 2 * STRAFE);
  assert.ok(vorhersagePasst(95, 0.92) && !vorhersagePasst(80, 0.92) && vorhersagePasst(8, 0.035));
});
