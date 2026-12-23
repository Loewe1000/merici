// Logik-Test Konfidenz-Fänger: jede Stufe liefert über 200 Startwerte lösbare, eindeutige Runden ohne entartete Fälle.
import test from "node:test";
import assert from "node:assert/strict";
import { N_MAX, NIVEAUS, Z, halbeBreite, konfHinweis, konfRunde, kleinstesN, pruefeKonf, simuliereUmfragen, type KStufe } from "./konfidenz";
import { zufall } from "./zufall";

for (const stufe of [1, 2, 3] as KStufe[]) {
  test(`Konfidenz Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = konfRunde(stufe, zufall(seed));
      assert.ok(Number.isInteger(r.nMin) && r.nMin > 100 && r.nMin <= N_MAX);
      // das gerechnete n selbst wird angenommen, eins darunter nicht
      const nv0 = r.niveauFest ?? r.niveauMin;
      assert.equal(pruefeKonf(r, nv0, r.nMin).art, "ok");
      assert.equal(pruefeKonf(r, nv0, r.nMin - 1).art, "breit");
      let ok = 0;
      for (const nv of NIVEAUS) {
        if (r.niveauFest != null && nv !== r.niveauFest) continue;
        for (let n = r.nMin - 40; n <= r.nMin + 200; n++) {
          const p = pruefeKonf(r, nv, n);
          if (p.art === "ok") ok++;
          // Breite und Kosten sind widerspruchsfrei
          if (nv >= r.niveauMin && n < r.nMin) assert.notEqual(p.art, "ok");
        }
      }
      assert.ok(ok >= 1 && ok <= Math.ceil(r.nMin * 0.01) + 1, `richtige Eingaben: ${ok}`);
      assert.equal(kleinstesN(r.pPlan, r.niveauMin, r.ziel, r.niveauFest), r.nMin);
            // die Texte nennen die Lösung nicht
      for (const art of ["niveau", "breit", "billiger"] as const) assert.ok(!konfHinweis(r, art, 90, 100).includes(String(r.nMin)) || r.nMin === 100);
      assert.ok(r.geschichte.includes("Prozentpunkte"));
    }
  });
}

test("Konfidenz: Breite nimmt mit n ab und mit dem Niveau zu", () => {
  assert.ok(halbeBreite(95, 400, 0.5) < halbeBreite(95, 100, 0.5));
  assert.ok(Math.abs(halbeBreite(95, 400, 0.5) - 0.049) < 0.001);
  assert.ok(halbeBreite(99, 400, 0.5) > halbeBreite(90, 400, 0.5));
  assert.equal(Z[95], 1.96);
});

test("Konfidenz: etwa 95 % der Intervalle fangen den wahren Anteil", () => {
  const u = simuliereUmfragen(0.5, 400, 95, 2000, zufall(11));
  const anteil = u.filter((x) => x.faengt).length / u.length;
  assert.ok(anteil > 0.93 && anteil < 0.97, String(anteil));
  const u99 = simuliereUmfragen(0.3, 300, 99, 2000, zufall(12));
  assert.ok(u99.filter((x) => x.faengt).length / u99.length > 0.975);
});
