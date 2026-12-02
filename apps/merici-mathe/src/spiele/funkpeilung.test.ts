import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall } from "./zufallslabor";
import { dreieck, istRichtig, peilRunde, peilungVonA, peilungVonB, pruefeAntwort, type Stufe } from "./funkpeilung";

const STUFEN: Stufe[] = [1, 2, 3];

test("Funkpeilung: Runden sind lösbar, das Schiff liegt nördlich, Entfernungen sinnvoll", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 300; seed++) {
    const r = peilRunde(s, zufall(seed));
    assert.ok(r.alpha + r.beta < 180 && r.alpha + r.beta > 50);
    assert.ok(r.loesung >= 3 && r.loesung <= 24);
    assert.ok(r.ort.y > 0);
    // Ort passt zu beiden Peilstrahlen (Probe über B)
    const vonB = Math.hypot(r.ort.x - r.d, r.ort.y);
    assert.ok(Math.abs(vonB - r.rB) < 1e-9);
    assert.ok(Math.abs(Math.hypot(r.ort.x, r.ort.y) - r.rA) < 1e-9);
    assert.ok(istRichtig(r, r.loesung));
    assert.ok(!istRichtig(r, r.loesung + 1));
    // die beiden Entfernungen unterscheiden sich, Verwechslung fällt auf
    assert.ok(Math.abs(r.rA - r.rB) >= 1.5);
    if (s === 1) assert.ok(r.alpha < 90 && r.beta < 90 && [8, 10, 12].includes(r.d));
    if (s === 2) assert.ok(r.alpha > 90 || r.beta > 90);
    if (s === 3) {
      assert.ok(r.peilA != null && r.peilB != null);
      // Rückrechnung der Peilung ergibt den Winkel
      assert.equal(r.peilA, peilungVonA(r.alpha));
      assert.equal(r.peilB, peilungVonB(r.beta));
    }
  }
});

test("Funkpeilung: Sinussatz stimmt mit Koordinatenrechnung überein", () => {
  const t = dreieck(10, 60, 60);
  assert.ok(Math.abs(t.rA - 10) < 1e-9 && Math.abs(t.rB - 10) < 1e-9);
});

test("Funkpeilung: typische Fehler werden erkannt, ohne die Lösung zu nennen", () => {
  for (let seed = 1; seed <= 100; seed++) {
    const r = peilRunde(2, zufall(seed));
    const andere = r.von === "A" ? r.rB : r.rA;
    const u = pruefeAntwort(r, andere, 0);
    assert.ok(!u.ok);
    assert.ok(u.hinweis.includes("anderen Turm") || u.hinweis.includes("Boot"));
    assert.ok(!u.hinweis.includes(String(r.loesung.toFixed(1))));
  }
});

test("Funkpeilung Stufe 3: Kompasskurs als Dreieckswinkel wird erkannt", () => {
  let gefunden = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const r = peilRunde(3, zufall(seed));
    if (r.peilA! + r.peilB! >= 180) continue;
    const f = (r.d * Math.sin(((r.von === "A" ? r.peilB! : r.peilA!) * Math.PI) / 180)) / Math.sin(((r.peilA! + r.peilB!) * Math.PI) / 180);
    if (f < 0 || Math.abs(f - r.loesung) <= r.tol) continue;
    const u = pruefeAntwort(r, f, 0);
    assert.ok(!u.ok && u.hinweis.includes("Peilung zählt von Norden"));
    gefunden++;
  }
  assert.ok(gefunden > 5);
});
