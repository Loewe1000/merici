import test from "node:test";
import assert from "node:assert/strict";
import { KOLLISION_STUFEN, befund, drohne2, geschafft, kollisionHinweis, kollisionsRunde, ort, type KStufe } from "./kollision";
import { seedRnd } from "./zufallslabor";

const STUFEN: KStufe[] = [1, 2, 3];

test("Kollision: jede Stufe erzeugt über 200 Startwerte lösbare, eindeutige Runden", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = kollisionsRunde(s, seedRnd(seed));
    assert.ok(geschafft(r, r.loesung), `Stufe ${s} Seed ${seed}`);
    assert.ok(!geschafft(r, r.start));
    assert.equal(r.werte.filter((w) => geschafft(r, w)).length, 1);
    assert.ok(r.werte.includes(r.loesung) && r.werte.includes(r.start));
    assert.ok(kollisionHinweis(r, r.start).length > 30);
  }
});

test("Kollision: Schnittpunkt ist S; Treffen erst, wenn beide Drohnen zur selben Zeit in S sind", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const r = kollisionsRunde(s, seedRnd(seed));
    const b = befund(r, r.loesung);
    assert.ok(b.schnitt);
    assert.deepEqual(b.schnitt!.punkt.map((x) => Math.round(x * 1e6) / 1e6), r.S);
    if (s >= 2) {
      assert.ok(b.trifft);
      const { B, w } = drohne2(r, r.loesung);
      const p1 = ort(r.A, r.u, r.t0), p2 = ort(B, w, r.t0);
      assert.deepEqual(p1.map((x) => Math.round(x * 1e6) / 1e6), p2.map((x) => Math.round(x * 1e6) / 1e6));
      // falscher Wert: Wege schneiden sich weiter in S, aber die Drohnen treffen sich nicht
      const falsch = r.werte.find((w2) => w2 !== r.loesung)!;
      const bf = befund(r, falsch);
      assert.ok(bf.schnitt !== null && !bf.trifft);
    }
  }
});

test("Kollision: Stufe 1 ist eine Bedingung an die Wege, nicht an die Zeit", () => {
  const r = kollisionsRunde(1, seedRnd(4));
  const b = befund(r, r.loesung);
  assert.ok(b.schnitt && Math.abs(b.schnitt.t - r.t0) < 1e-6);
  assert.equal(KOLLISION_STUFEN[1].runden, 4);
});
