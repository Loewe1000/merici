// Logik-Test Glockenkurven-Passer: jede Stufe liefert über 200 Startwerte lösbare, eindeutige Runden ohne entartete Fälle.
import test from "node:test";
import assert from "node:assert/strict";
import { GRUENDE, anteilImBereich, dichte, gRunde, grundHinweis, passung, phi, pruefeGlocke, type GArt, type GStufe } from "./glocke";
import { zufall } from "./zufall";

test("Φ stimmt", () => {
  assert.ok(Math.abs(phi(0) - 0.5) < 1e-7);
  assert.ok(Math.abs(phi(1) - 0.8413447) < 1e-6);
  assert.ok(Math.abs(phi(1.96) - 0.9750021) < 1e-6);
  assert.ok(Math.abs(phi(-1) - 0.1586553) < 1e-6);
  assert.ok(Math.abs(dichte(0, 1, 0) - 0.3989423) < 1e-6);
});

for (const stufe of [1, 2, 3] as GStufe[]) {
  test(`Glocke Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
    const arten = new Set<GArt>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = gRunde(stufe, zufall(seed));
      arten.add(r.art);
      assert.ok(Math.abs(r.haeufig.reduce((a, b) => a + b, 0) - 1) < 1e-9);
      assert.ok(r.haeufig.length >= 8 && r.haeufig.length <= 22, `Klassen ${r.haeufig.length}`);
      if (r.art === "normal") {
        const w = r.wahr!;
        assert.equal(pruefeGlocke(r, w.mu, w.sigma).art, "ok", `wahre Werte Seed ${seed}`);
        assert.equal(pruefeGlocke(r, r.start.mu, r.start.sigma).art, "falsch");
        assert.equal(pruefeGlocke(r, w.mu + 1.2 * w.sigma, w.sigma).art, "falsch");
        assert.equal(pruefeGlocke(r, w.mu - 1.2 * w.sigma, w.sigma).art, "falsch");
        assert.equal(pruefeGlocke(r, w.mu, 2 * w.sigma).art, "falsch");
        assert.equal(pruefeGlocke(r, w.mu, w.sigma / 2).art, "falsch");
        // die Stufenwerte liegen auf dem Raster der Knöpfe
        assert.ok(Math.abs(w.mu / r.muSchritt - Math.round(w.mu / r.muSchritt)) < 1e-9);
        assert.ok(Math.abs(w.sigma / r.sigmaSchritt - Math.round(w.sigma / r.sigmaSchritt)) < 1e-9);
        assert.ok(w.mu >= r.muBereich[0] && w.mu <= r.muBereich[1] && w.sigma >= r.sigmaBereich[0] && w.sigma <= r.sigmaBereich[1]);
        assert.ok(r.schranke > 0.8 && r.schranke < 0.95);
      } else {
        assert.equal(stufe, 3);
        // keine Glocke erreicht die Schranke einer normalen Runde (0,8 und mehr)
        assert.ok(passung(r, r.mittel, r.sd) < 0.88);
      }
      assert.equal(r.live, stufe === 1);
    }
    if (stufe < 3) assert.deepEqual([...arten], ["normal"]);
    else assert.equal(arten.size, 4);
  });
}

test("Glocke: nicht normale Daten sehen wie beschrieben aus", () => {
  const schief = gRunde(3, zufall(1), "schief");
  assert.ok(schief.haeufig[0] > schief.haeufig[schief.haeufig.length - 1] * 5 && schief.mittel > 2 && schief.haeufig[0] === Math.max(...schief.haeufig));
  const zwei = gRunde(3, zufall(1), "zwei");
  const m = Math.floor(zwei.haeufig.length / 2);
  assert.ok(Math.max(...zwei.haeufig.slice(0, m)) > 2 * Math.min(...zwei.haeufig.slice(m - 3, m + 3)));
  assert.ok(Math.max(...zwei.haeufig.slice(m)) > 2 * Math.min(...zwei.haeufig.slice(m - 3, m + 3)));
  const gleich = gRunde(3, zufall(1), "gleich");
  assert.ok(Math.max(...gleich.haeufig) < 2.2 * Math.min(...gleich.haeufig));
});

test("Glocke: Hinweise nennen die Lösung nicht", () => {
  const r = gRunde(2, zufall(4));
  const p = pruefeGlocke(r, r.start.mu, r.start.sigma);
  assert.equal(p.art, "falsch");
  if (p.art === "falsch") assert.ok(!p.text.includes(String(r.wahr!.mu)));
  assert.equal(GRUENDE.length, 3);
  assert.ok(grundHinweis("zwei", "schief").startsWith("Das ist nicht der Grund"));
});

test("Glocke: Anteil der Kugeln zwischen μ − σ und μ + σ liegt bei den wahren Werten nahe 68 %", () => {
  for (let seed = 1; seed <= 100; seed++) {
    const r = gRunde(1, zufall(seed));
    const a = anteilImBereich(r, r.wahr!.mu - r.wahr!.sigma, r.wahr!.mu + r.wahr!.sigma);
    assert.ok(a > 0.6 && a < 0.76, String(a));
    assert.ok(Math.abs(anteilImBereich(r, r.grenzen[0], r.grenzen[r.grenzen.length - 1]) - 1) < 1e-9);
  }
});
