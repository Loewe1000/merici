import test from "node:test";
import assert from "node:assert/strict";
import { radEingabeFehler, radErgebnis, radHinweis, radRunde, rollstrecke, umfangM, type RadStufe } from "./radrennen";
import { zufall } from "./zufall";

for (const stufe of [1, 2, 3] as RadStufe[]) {
  test(`Rad-Rennen Stufe ${stufe}: 250 Runden lösbar, Lösung trifft, typische Fehler nicht`, () => {
    for (let seed = 1; seed <= 250; seed++) {
      const r = radRunde(stufe, zufall(seed));
      assert.ok(r.s > 0 && r.loesung > 0);
      assert.equal(radErgebnis(r, r.loesung).ok, true, `Lösung ${r.loesung} trifft nicht: ${JSON.stringify(r)}`);
      assert.equal(radEingabeFehler(r, r.loesung), null);
      // typische Fehler: Faktor 2 (Durchmesser/Radius), halbes, Einheiten
      for (const f of [2, 0.5, 100, 0.01, 1.1, 0.9]) {
        const e = radErgebnis(r, r.loesung * f);
        if (stufe === 1) assert.equal(radEingabeFehler(r, r.loesung * 1.5) !== null || Number.isInteger(r.loesung * 1.5), true);
        assert.equal(e.ok, false, `Faktor ${f} darf nicht passen (${JSON.stringify(r)})`);
        const t = radHinweis(r, e);
        assert.ok(!/undefined|NaN|—| – /.test(t), t);
      }
      // Eine Stufe-1-Lösung ist ganzzahlig und im Bereich; Stufe 3: kleines Rad kleiner als großes
      if (stufe === 1) assert.ok(Number.isInteger(r.loesung));
      if (stufe === 3) assert.ok((r.r1 ?? 0) > r.loesung);
      // eine Eingabe, die in die Toleranz fällt, ändert die Lösung höchstens um 1 %
      if (stufe !== 1) assert.equal(radErgebnis(r, r.loesung * 1.005).ok, true);
    }
  });
}

test("Rad-Rennen: Umfang und Fehlereingaben", () => {
  assert.ok(Math.abs(umfangM(50) - Math.PI) < 1e-12);
  assert.ok(Math.abs(rollstrecke(30, 10) - 18.8496) < 1e-3);
  const r = radRunde(2);
  assert.match(radEingabeFehler(r, 0) as string, /größer als 0/);
  assert.match(radEingabeFehler(r, null) as string, /Radius/);
  assert.match(radEingabeFehler(r, 500) as string, /Zentimetern/);
});
