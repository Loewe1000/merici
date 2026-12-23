// Logik-Test Lotsen-Spiel: jede Stufe liefert über 200 Startwerte lösbare, eindeutige Runden ohne entartete Fälle.
import test from "node:test";
import assert from "node:assert/strict";
import { abstandZiel, aufZiel, lotsenRunde, pruefeLot, type LStufe, FLUG_GRUND, flugKosten } from "./lotsen";
import { betrag, minus, plus, skalar, type V3 } from "./raum";
import { zufall } from "./zufall";

for (const stufe of [1, 2, 3] as LStufe[]) {
  test(`Lotsen Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = lotsenRunde(stufe, zufall(seed));
      const zl = r.ziele[r.naechstes];
      assert.ok(aufZiel(zl, zl.fuss), "Fußpunkt liegt auf dem Ziel");
      // Lot: S − F steht senkrecht auf dem Ziel
      const w = minus(r.start, zl.fuss);
      if (zl.art === "gerade") assert.ok(skalar(w, zl.u) === 0);
      else assert.ok(betrag(w) > 0);
      assert.ok(abstandZiel(zl, r.start) >= 1, "Abstand mindestens 1");
      // Eingabe des Fußpunkts: richtig
      const wahl = r.wahl ? r.naechstes : null;
      assert.equal(pruefeLot(r, zl.fuss, wahl).art, "ok");
      // anderer Punkt auf dem Ziel: länger, nie ok
      const seit: V3 = zl.art === "ebene" ? ([zl.n[1], -zl.n[0], 0].every((x) => x === 0) ? [0, zl.n[2], -zl.n[1]] : [zl.n[1], -zl.n[0], 0]) as V3 : zl.u;
      const f2 = plus(zl.fuss, seit) as V3;
      const p = pruefeLot(r, f2, wahl);
      assert.equal(p.art, "laenger");
      if (p.art === "laenger") assert.ok(p.zusatz > 0.1 && !p.text.includes("kürzeste Weg ist"));
      // ein Punkt neben dem Ziel
      assert.equal(pruefeLot(r, r.start, wahl).art === "daneben", true);
      if (r.wahl) {
        const falsch = 1 - r.naechstes;
        assert.equal(pruefeLot(r, zl.fuss, falsch).art, "wahl");
        assert.equal(pruefeLot(r, zl.fuss, null).art, "wahl");
        const a = abstandZiel(r.ziele[0], r.start), b = abstandZiel(r.ziele[1], r.start);
        assert.ok(Math.abs(a - b) >= 1.5);
      }
      // Koordinaten bleiben handlich
      assert.ok(r.start.every((x) => Math.abs(x) <= 12));
    }
  });
}

test("Lotsen: die gezeichnete Fläche ist nicht um den Fußpunkt zentriert, enthält ihn aber", () => {
  for (const s of [1, 3] as const) for (let seed = 1; seed <= 200; seed++) {
    let a = seed;
    const rnd = () => ((a = (a * 48271) % 2147483647) / 2147483647);
    for (const z of lotsenRunde(s, rnd).ziele) {
      if (z.art !== "ebene") continue;
      const abstand = Math.hypot(z.mitte[0] - z.fuss[0], z.mitte[1] - z.fuss[1], z.mitte[2] - z.fuss[2]);
      assert.ok(abstand > 1 && abstand < 2.5, String(abstand));
      assert.ok(aufZiel(z, z.mitte, 1e-6));
    }
  }
});

test("Lotsen: Akkukosten", () => {
  assert.equal(flugKosten(3, 3), FLUG_GRUND);
  assert.ok(flugKosten(4, 3) > FLUG_GRUND);
  assert.equal(flugKosten(30, 3), 35);
  assert.ok(5 * FLUG_GRUND < 100);
});
