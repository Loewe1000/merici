import test from "node:test";
import assert from "node:assert/strict";
import { EINGABE_TOLERANZ, FORMEN, bewerte, mantel, oberflaeche, rund, teile, verpackungBonus, verpackungHinweis, verpackungLob, verpackungRunden, volumen, type Form, type VerpackungStufe } from "./verpackung";
import { zufall } from "./zufall";

test("Verpackung: Formeln", () => {
  const P = Math.PI;
  assert.ok(Math.abs(volumen("zylinder", 3, 10) - P * 90) < 1e-9);
  assert.ok(Math.abs(oberflaeche("zylinder", 3, 10) - (2 * P * 9 + 2 * P * 30)) < 1e-9);
  assert.ok(Math.abs(oberflaeche("eimer", 3, 10) - (P * 9 + 2 * P * 30)) < 1e-9);
  assert.ok(Math.abs(volumen("kegel", 3, 4) - 12 * P) < 1e-9);
  assert.ok(Math.abs(oberflaeche("kegel", 3, 4) - (9 * P + 15 * P)) < 1e-9);
  assert.ok(Math.abs(volumen("pyramide", 6, 4) - 48) < 1e-9);
  assert.ok(Math.abs(mantel("pyramide", 6, 4) - 5) < 1e-9);
  assert.ok(Math.abs(oberflaeche("pyramide", 6, 4) - (36 + 60)) < 1e-9);
  assert.ok(Math.abs(volumen("kapsel", 3, 5) - (45 * P + 18 * P)) < 1e-9);
  assert.ok(Math.abs(oberflaeche("kapsel", 3, 5) - (9 * P + 30 * P + 18 * P)) < 1e-9);
  assert.ok(Math.abs(volumen("silo", 3, 5) - (45 * P + 9 * P)) < 1e-9);
  assert.ok(Math.abs(oberflaeche("silo", 3, 5) - (9 * P + 30 * P + P * 3 * 3 * Math.SQRT2)) < 1e-9);
  assert.ok(Math.abs(volumen("eistuete", 3, 6) - (18 * P + 18 * P)) < 1e-9);
});

for (const stufe of [1, 2, 3] as VerpackungStufe[]) {
  test(`Verpackung Stufe ${stufe}: 200 Starts, lösbar, Rechnung geprüft, Hinweise ohne Lösung`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const runden = verpackungRunden(stufe, zufall(seed));
      assert.equal(runden.length, 3);
      assert.equal(new Set(runden.map((r) => r.form)).size, 3);
      for (const r of runden) {
        const f = FORMEN[r.form as Form];
        // Es gibt Rasterwerte (0,1), die den Auftrag erfüllen; der Start tut es nicht
        let gut = 0;
        let probe: [number, number] | null = null;
        for (let p1 = f.p1.min; p1 <= f.p1.max + 1e-9; p1 = rund(p1 + 0.1)) for (let p2 = f.p2.min; p2 <= f.p2.max + 1e-9; p2 = rund(p2 + 0.1)) {
          if (Math.abs(volumen(r.form, p1, p2) / r.v - 1) <= 0.05) { gut++; if (!probe && p1 > f.p1.min + 1 && p2 > f.p2.min + 1) probe = [p1, p2]; }
        }
        assert.ok(gut >= 50 && probe, `${r.form} ${r.v}: ${gut} Rasterpunkte`);
        const [a, h] = probe as [number, number];
        const startOk = Math.abs(volumen(r.form, f.p1.start, f.p2.start) / r.v - 1) <= 0.05;
        assert.equal(startOk, false);
        const v = volumen(r.form, a, h), o = oberflaeche(r.form, a, h);
        assert.equal(bewerte(r, a, h, v, o).ok, true);
        assert.equal(bewerte(r, a, h, v * (1 + EINGABE_TOLERANZ * 1.5), o).vRichtig, false);
        assert.equal(bewerte(r, a, h, v, o * 1.05).oRichtig, false);
        // typische Fehler
        const fehler: [number, number][] = [[v * 1000, o], [v * 4, o], [v / 3, o], [v, o - teile(r.form, a, h)[0]], [v, o + teile(r.form, a, h)[0]], [v, o * 0.6]];
        for (const [ve, oe] of fehler) {
          const e = bewerte(r, a, h, ve, oe);
          if (e.ok) continue;
          const t = verpackungHinweis(r, e, a, h, ve, oe);
          assert.ok(!/undefined|NaN|—| – /.test(t), t);
          // der Hinweis nennt weder die richtigen Werte noch eine Richtung für die Maße
          assert.ok(!/zu hoch|zu flach|größer machen|kleiner machen/.test(t), t);
          assert.ok(!t.includes(String(Math.round(e.o))) || /ml/.test(t), t);
        }
        // Rechnung richtig, aber Volumen weit vom Auftrag
        const falscheMasse = bewerte(r, f.p1.start, f.p2.start, volumen(r.form, f.p1.start, f.p2.start), oberflaeche(r.form, f.p1.start, f.p2.start));
        assert.equal(falscheMasse.ok, false);
        assert.match(verpackungHinweis(r, falscheMasse, f.p1.start, f.p2.start, falscheMasse.v, falscheMasse.o), /Rechnung stimmt/);
        const lob = verpackungLob(r, bewerte(r, a, h, v, o));
        assert.ok(!/undefined|NaN|—| – /.test(lob), lob);
      }
    }
  });
}

test("Verpackung: Bonus nur bei Dose und Karton, Optimum erst nach Erfolg", () => {
  const r = { stufe: 1 as const, form: "zylinder" as const, v: 1000 };
  const rr = Math.cbrt(1000 / (2 * Math.PI));
  const e = bewerte(r, rr, 2 * rr, volumen("zylinder", rr, 2 * rr), oberflaeche("zylinder", rr, 2 * rr));
  assert.match(verpackungBonus(r, e), /Besser geht es kaum/);
  const e2 = bewerte(r, 4, 1000 / (Math.PI * 16), 1000, oberflaeche("zylinder", 4, 1000 / (Math.PI * 16)));
  assert.match(verpackungBonus(r, e2), /sparsamer/);
  assert.match(verpackungBonus({ stufe: 2, form: "kegel", v: 300 }, e2), /Deine Oberfläche/);
});
