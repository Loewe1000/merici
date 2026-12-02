import test from "node:test";
import assert from "node:assert/strict";
import { algenRunde, algenHinweis, besterPlan, leerPlan, planFehler, plaeneKosten, urteil, verlauf, WOCHEN, type AlgenStufe } from "./algenbluete";
import { zufall } from "./zufall";

const STUFEN: AlgenStufe[] = [1, 2, 3];
const fmt = (n: number) => String(Math.round(n));

test("Algen: Verlauf rechnet Filter, Rate und Wachstum richtig", () => {
  const r = { start: 100, rate: 0.5, filter: 60, sperre: 0.2, segel: 0.1 };
  const v = verlauf(r, leerPlan());
  assert.equal(v[0], 100);
  assert.ok(Math.abs(v[1] - 150) < 1e-9);
  assert.ok(Math.abs(v[WOCHEN] - 100 * 1.5 ** 12) < 1e-6);
  const p = leerPlan(); p[0] = "filter";
  assert.ok(Math.abs(verlauf(r, p)[1] - 60) < 1e-9);
  const q = leerPlan(); q[2] = "sperre";
  assert.ok(Math.abs(verlauf(r, q)[3] - 100 * 1.5 * 1.5 * 1.3) < 1e-9);
  const g = leerPlan(); g[0] = "filter"; g[1] = "filter"; g[2] = "filter";
  assert.ok(verlauf(r, g).every((x) => x >= 0));
});

for (const stufe of STUFEN) {
  test(`Algen Stufe ${stufe}: 200 Runden lösbar, nicht trivial, Budget passt`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = algenRunde(stufe, zufall(seed));
      const ohne = urteil(r, leerPlan());
      assert.equal(ohne.ok, false, "ohne Maßnahmen darf es nicht reichen");
      const best = besterPlan(r);
      assert.ok(best, "es gibt einen Plan");
      assert.equal(best.kosten, r.bestKosten);
      assert.equal(r.einnahme, stufe === 1 ? null : 3);
      if (r.einnahme != null) assert.ok(best.plan.slice(0, 1).every((m) => m === null || r.kosten[m] <= 3), "Woche 1 nur Maßnahmen bis 3 Punkte");
      assert.ok(best.kosten <= r.budget && r.budget - best.kosten <= 4);
      assert.equal(plaeneKosten(r, best.plan), best.kosten);
      assert.equal(urteil(r, best.plan).ok, true);
      assert.equal(planFehler(r, best.plan), null);
      // Stufe 1 hat keine Segel, Stufe 3 hat einen Höchstwert
      assert.equal(r.erlaubt.includes("segel"), stufe !== 1);
      assert.equal(r.hoechst != null, stufe === 3);
      // kein Plan unter dem Optimum (Stichprobe: jede einzelne Maßnahme allein, wenn billiger)
      for (const m of r.erlaubt) for (let w = 0; w < WOCHEN; w++) {
        const p = leerPlan(); p[w] = m;
        if (plaeneKosten(r, p) < best.kosten) assert.equal(urteil(r, p).ok, false);
      }
      // Hinweise sind brauchbar und verraten keinen Plan
      const u = urteil(r, leerPlan());
      if (!u.ok) {
        const t = algenHinweis(r, leerPlan(), u, fmt);
        assert.ok(!/undefined|NaN|—| – /.test(t), t);
      }
    }
  });
}
