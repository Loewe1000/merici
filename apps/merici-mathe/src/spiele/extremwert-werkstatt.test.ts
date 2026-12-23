// Logik-Test Extremwert-Werkstatt: jede Stufe liefert lösbare Runden, die Zielfunktion und die Extremstelle stimmen.
import test from "node:test";
import assert from "node:assert/strict";
import { A, baueRunden, bauen, dA, optimum, randFall, rundeFehler, urteilKarte, urteilRand, urteilStelle, type Stufe } from "./extremwert-werkstatt";

function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("Gehege: x = L/4, A = L²/8", () => {
  const r = bauen(1, 40, false, zufall(1));
  assert.equal(r.xStern, 10);
  assert.equal(A(r, 10), 200);
  assert.equal(dA(r, 10), 0);
  assert.ok(urteilStelle(r, 10).ok);
  assert.ok(!urteilStelle(r, 5).text.includes("positiv"));
  assert.ok(urteilStelle(r, 5, 1).text.includes("positiv"));
  assert.ok(urteilStelle(r, 15, 1).text.includes("negativ"));
  assert.ok(!urteilKarte(r.karten.find((k) => !k.ok)!).ok);
});

test("Fenster: r = U/(4+π), zwei Stellen genügen", () => {
  const r = bauen(2, 6, false, zufall(1));
  assert.ok(Math.abs(r.xStern - 0.8403) < 1e-3);
  assert.ok(urteilStelle(r, 0.84).ok);
  assert.ok(urteilStelle(r, 0.8).text.startsWith("Fast"));
});

test("Fenster: Begründung der Karte (1 + π/2) passt zur Rechnung", () => {
  const r = bauen(2, 8, false, zufall(1));
  const k = r.karten.find((q) => q.tex.includes("1 + \\frac"))!;
  assert.ok(k && k.warum.includes("Unterseite"));
  // Zählt die Unterseite nur r statt 2r (U = r + 2h + πr), ergibt sich genau dieser Term
  for (const x of [0.5, 1, 1.3]) {
    const h = (8 - x - Math.PI * x) / 2;
    const flaeche = 2 * x * h + (Math.PI * x * x) / 2;
    assert.ok(Math.abs(flaeche - (8 * x - (1 + Math.PI / 2) * x * x)) < 1e-9);
  }
  // Die richtige Karte ergibt sich mit der Unterseite 2r
  for (const x of [0.5, 1, 1.3]) {
    const h = (8 - 2 * x - Math.PI * x) / 2;
    assert.ok(Math.abs(2 * x * h + (Math.PI * x * x) / 2 - A(r, x)) < 1e-9);
  }
});

test("Parabel: Randfall und Innenfall", () => {
  const rand = bauen(3, 12, true, zufall(1));
  assert.equal(rand.xStern, 2);
  assert.equal(rand.xmax, 1);
  assert.ok(randFall(rand));
  assert.equal(optimum(rand), 1);
  // gefragt ist die größte Fläche: A(1) = 22, A(2) = 32 liegt außerhalb
  assert.ok(urteilRand(rand, 22).ok);
  assert.ok(urteilRand(rand, 32).text.includes("erlaubten Bereich"));
  assert.ok(urteilRand(rand, 1).text.includes("nicht die Stelle"));
  const innen = bauen(3, 12, false, zufall(1));
  assert.equal(optimum(innen), 2);
  assert.ok(urteilRand(innen, 32).ok);
  assert.ok(urteilRand(innen, A(innen, innen.xmax!)).text.includes("am Rand"));
});

test("Alle Szenarien: Zielfunktion stimmt mit der Geometrie überein", () => {
  const w3 = Math.sqrt(3);
  const flaeche: Record<string, (p: number, x: number) => number> = {
    trenn: (p, x) => x * (p - 3 * x),
    ecke: (p, x) => x * (p - x),
    bahn: (u, r) => ((u - 2 * Math.PI * r) / 2) * 2 * r,
    giebel: (u, x) => x * ((u - 3 * x) / 2) + (w3 / 4) * x * x,
  };
  for (const [stufe, art, p] of [[1, 1, 36], [1, 2, 36], [2, 1, 10], [2, 2, 10]] as const) {
    const r = bauen(stufe, p, false, zufall(1), art);
    for (const x of [0.3, 1, 2]) assert.ok(Math.abs(A(r, x) - flaeche[r.szenario](r.szenario === "bahn" ? p * 40 : p, x)) < 1e-9, r.szenario);
    assert.equal(rundeFehler(r), null, r.szenario);
  }
});

for (const stufe of [1, 2, 3] as Stufe[]) {
  test(`Stufe ${stufe}: 200 Startwerte, lösbar`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const runden = baueRunden(stufe, 3, zufall(seed));
      assert.equal(runden.length, 3);
      assert.equal(new Set(runden.map((r) => r.p)).size, 3);
      if (stufe !== 3) assert.equal(new Set(runden.map((r) => r.szenario)).size, 3);
      for (const r of runden) assert.equal(rundeFehler(r), null, `Stufe ${stufe} Seed ${seed} p=${r.p}`);
      if (stufe === 3) { assert.ok(runden.some((r) => randFall(r))); assert.ok(runden.some((r) => !randFall(r))); }
    }
  });
}
