// Logik-Test Rechenpfad: jede Stufe erzeugt über 200 Startwerte Runden mit genau einem Weg zum Ziel.
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { alleWege, amZiel, darfBetreten, erzeugePfad, pruefeWeg, termText, wert, wertLinks, wertPunkt, type Feld } from "./rechenpfad";
import { zufall } from "./zufall";

const f = (op: Feld["op"], n: number): Feld => ({ op, n, text: `${op} ${n}` });

test("Punkt vor Strich und von links nach rechts", () => {
  const fs = [f("+", 3), f("·", 2)];
  assert.deepEqual(wertPunkt(4, fs), { ok: true, wert: 10 });
  assert.deepEqual(wertLinks(4, fs), { ok: true, wert: 14 });
  assert.deepEqual(wertPunkt(20, [f("−", 8), f(":", 2)]), { ok: true, wert: 16 });
  assert.equal(wertPunkt(7, [f(":", 2)]).ok, false);
  assert.equal(wertPunkt(3, [f("−", 5)]).ok, false);
  assert.equal(wertLinks(10, [f("−", 4), f("·", 3), f(":", 2)]).ok, true);
});

for (const stufe of [1, 2, 3] as GegnerStufe[]) {
  test(`Rechenpfad Stufe ${stufe}: 250 Runden mit genau einem Weg`, () => {
    for (let seed = 1; seed <= 250; seed++) {
      const r = erzeugePfad(stufe, zufall(seed * 104729));
      const wege = alleWege(r.zeilen, r.spalten);
      const treffer = wege.filter((w) => { const e = wert(r, w.map(([z, s]) => r.felder[z][s])); return e.ok && e.wert === r.ziel; });
      assert.equal(treffer.length, 1, `Seed ${seed}`);
      assert.deepEqual(treffer[0], r.loesung);
      assert.equal(pruefeWeg(r, r.loesung).ok, true);
      assert.ok(amZiel(r, r.loesung));
      // jeder andere Weg bekommt einen Hinweis, der die Lösung nicht nennt
      for (const w of wege) {
        if (w === treffer[0]) continue;
        const p = pruefeWeg(r, w);
        if (!p.ok) { assert.ok(p.hinweis.length > 15 && !/—| – /.test(p.hinweis), p.hinweis); }
        else assert.fail("zweiter Weg richtig");
      }
      // Zielzahl, Start und Felder sind vernünftig
      assert.ok(r.ziel >= 1 && r.ziel <= 200);
      assert.ok(termText(r, r.loesung).length > 5);
      // keine Gedankenstriche auf den Feldern ( − ist das Minuszeichen und erlaubt )
      for (const z of r.felder) for (const fe of z) assert.ok(!/—| – /.test(fe.text));
    }
  });
}

test("Stufe 3: meistens eine Links-nach-rechts-Falle", () => {
  let mitFalle = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const r = erzeugePfad(3, zufall(seed * 31));
    const wege = alleWege(r.zeilen, r.spalten);
    if (wege.some((w) => w !== r.loesung && !(w.length === r.loesung.length && w.every((p, i) => p[0] === r.loesung[i][0] && p[1] === r.loesung[i][1])) && (() => { const e = wertLinks(r.start, w.map(([z, s]) => r.felder[z][s])); return e.ok && e.wert === r.ziel; })())) mitFalle++;
  }
  assert.ok(mitFalle >= 70, `nur ${mitFalle} mit Falle`);
});

test("Betreten: nur rechts oder unten", () => {
  assert.equal(darfBetreten([], 0, 0), true);
  assert.equal(darfBetreten([], 1, 0), false);
  assert.equal(darfBetreten([[0, 0]], 0, 1), true);
  assert.equal(darfBetreten([[0, 0]], 1, 0), true);
  assert.equal(darfBetreten([[0, 0]], 1, 1), false);
});
