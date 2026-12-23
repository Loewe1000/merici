import test from "node:test";
import assert from "node:assert/strict";
import {
  aufloesung, bahnMit, befund, flugEnde, kollisionsSpiel, ort1, ort2, pruefeFix, pruefeUrteil, hoehe2, schritte, urteilSoll,
  schrittPunkte, flucht, type KRunde, type KStufe, type Urteil,
} from "./kollision";
import { seedRnd } from "./zufallslabor";

const STUFEN: KStufe[] = [1, 2, 3];
const rund = (p: number[]) => p.map((x) => Math.round(x * 1e6) / 1e6);
const alle = (s: KStufe, n: number) => Array.from({ length: n }, (_, i) => kollisionsSpiel(s, seedRnd(i + 1))).flat();

test("Kollision: jede Stufe erzeugt lösbare Runden im Luftraum", () => {
  for (const s of STUFEN) for (const r of alle(s, 200)) {
    const ende = flugEnde(r, null);
    for (let tau = 0; tau <= ende; tau += 0.5) assert.ok(ort1(r, tau)[2] >= -1e-9);
    if (schritte(r).includes("fix")) {
      const p = pruefeFix(r, r.soll);
      assert.ok(p.ok, `${s} ${r.art}`);
      assert.deepEqual(rund(ort2(p.bahn, p.befund.treff!)), ort1(r, r.T));
      assert.ok(!pruefeFix(r, r.soll.map((x, i) => (i === 0 ? x + 1 : x))).ok);
      assert.ok(aufloesung(r, "fix").length > 10);
    }
  }
});

const angaben = (r: KRunde) => ({ t: r.t1, s: r.t2, h1: r.S[2], h2: hoehe2(r) });

test("Kollision: Urteil passt zur Geometrie und braucht die Rechnung", () => {
  for (const s of [1, 2] as KStufe[]) for (const r of alle(s, 150)) {
    const b = befund(r, { B: r.B, w: r.v, d: 0 }, flugEnde(r, null));
    if (r.art === "treffen") assert.equal(b.treff, r.t1);
    else assert.equal(b.treff, null);
    assert.ok(pruefeUrteil(r, urteilSoll(r), angaben(r)).ok);
    for (const w of ["treffen", "verpasst", "nie"] as Urteil[]) if (w !== urteilSoll(r)) assert.ok(!pruefeUrteil(r, w, angaben(r)).ok);
    // ohne Zahlen kommt man in keiner Lage weiter
    assert.ok(!pruefeUrteil(r, urteilSoll(r), { t: null, s: null, h1: null, h2: null }).ok);
    if (r.art === "nie") assert.notEqual(hoehe2(r), r.S[2]);
    else assert.equal(hoehe2(r), r.S[2]);
  }
});

test("Kollision: der neue Start folgt nicht allein aus den Zeiten", () => {
  for (const r of alle(1, 100).filter((x) => x.art === "verpasst")) {
    assert.equal(r.soll.length, 3);
    assert.deepEqual(rund(ort2(bahnMit(r, r.soll), r.T)), ort1(r, r.T));
  }
});

test("Kollision: Arten je Stufe, Stufe 3 gemischt", () => {
  const arten = (s: KStufe, seed = 7) => kollisionsSpiel(s, seedRnd(seed)).map((r) => r.art);
  assert.deepEqual(arten(1).sort(), ["treffen", "verpasst", "verpasst"]);
  assert.deepEqual(arten(2).sort(), ["nie", "treffen", "verpasst"]);
  assert.deepEqual(arten(3).sort(), ["richtung", "spaeter", "start"]);
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => arten(3, i + 1).join())).size > 2);
});

test("Kollision: Startverzögerung zählt beim Befund", () => {
  for (const r of alle(3, 60).filter((x) => x.art !== "richtung")) {
    const b = bahnMit(r, r.soll);
    assert.ok(r.d > 0);
    assert.deepEqual(rund(ort2(b, r.d)), rund(b.B));
    assert.deepEqual(rund(ort2(b, r.t1)), r.S);
  }
});

test("Kollision: Punkte belohnen den ersten Versuch, die Flucht endet beim Fehler zu viel", () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => schrittPunkte(true, n)), [100, 150, 200, 200]);
  assert.equal(schrittPunkte(false, 0), 40);
  assert.equal(flucht(0, 3), 0);
  assert.ok(flucht(3, 3) < 1);
  assert.equal(flucht(4, 3), 1);
});
