import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall, verteilung, rundungsToleranz, binomBereich } from "./zufallslabor";
import { alleWege, bahnFolge, rechnung, bahnHinweis, bahnOk, bahnRunde, ereignisP, erwartet, imKorb, koerbe, pokale, wegRechnung, wegText, type BahnStufe } from "./kugelbahn";

const STUFEN: BahnStufe[] = [1, 2, 3];

test("Kugelbahn: Verteilung stimmt mit der Summe über alle Wege überein", () => {
  for (let seed = 1; seed <= 200; seed++) for (const s of STUFEN) {
    const r = bahnRunde(s, zufall(seed));
    const v = verteilung({ art: "bahn", reihen: r.reihen });
    const summe = v.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(summe - 1) < 1e-9);
    const wege = alleWege(r.reihen);
    for (let k = 0; k < v.length; k++) {
      const aus = wege.filter((w) => w.fach === k).reduce((a, w) => a + w.p, 0);
      assert.ok(Math.abs(aus - v[k]) < 1e-9);
    }
  }
});

test("Kugelbahn: erwartete Anzahl ist ganz, Prognose wird angenommen, sie ist nicht entartet", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = bahnRunde(s, zufall(seed * 13));
    const e = r.n * r.p;
    assert.ok(Math.abs(e - Math.round(e)) < 1e-9, `n·P nicht ganz: Stufe ${s}, ${r.reihen}, ${r.faecher}`);
    assert.ok(bahnOk(r, erwartet(r)));
    assert.ok(r.p > 0.04 && r.p < 0.96, "Ereignis zu unwahrscheinlich oder zu sicher");
    assert.ok(Math.abs(ereignisP(r.reihen, r.faecher) - r.p) < 1e-12);
  }
});

test("Kugelbahn: wer richtig rechnet (auch gerundet), schafft jede Runde; typische Fehler werden meist abgelehnt", () => {
  for (const s of STUFEN) {
    let rechner = 0, gerundet = 0, gleich = 0, einWeg = 0, mehrere = 0;
    const N = 600;
    for (let seed = 1; seed <= N; seed++) {
      const r = bahnRunde(s, zufall(seed * 31));
      if (bahnOk(r, erwartet(r))) rechner++;
      if (bahnOk(r, Math.round(r.n * (Math.round(r.p * 100) / 100)))) gerundet++;
      const R = r.reihen.length;
      if (bahnOk(r, Math.round((r.n / (R + 1)) * r.faecher.length))) gleich++;
      const wege = alleWege(r.reihen).filter((w) => r.faecher.includes(w.fach));
      if (wege.length > 1) {
        mehrere++;
        if (bahnOk(r, Math.round(r.n * Math.max(...wege.map((w) => w.p))))) einWeg++;
      }
    }
    assert.equal(rechner, N);
    assert.ok(gerundet / N >= 0.99, `Stufe ${s}: gerundete Prozentwerte nur ${gerundet / N}`);
    assert.ok(gleich / N <= 0.1, `Stufe ${s}: „alle Fächer gleich“ zu oft richtig (${gleich / N})`);
    assert.ok(einWeg / mehrere <= 0.1, `Stufe ${s}: „nur ein Weg“ zu oft richtig (${einWeg / mehrere})`);
  }
});

test("Kugelbahn: Toleranz ist klein gegenüber n und Hinweise nennen die Lösung nicht", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const r = bahnRunde(s, zufall(seed));
    assert.ok(rundungsToleranz(r.n) <= 2);
    const h = bahnHinweis(r, 1);
    const e = erwartet(r);
    if (e > 12 && e !== r.n) assert.ok(!new RegExp(`(^|\\D)${e}(\\D|$)`).test(h.text), h.text);
  }
});

test("Kugelbahn: Stufe 1 mit drei Reihen hat ganze Anzahlen und typische Fehler fallen durch", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = bahnRunde(1, zufall(seed * 17), 3);
    assert.ok(Math.abs(r.n * r.p - erwartet(r)) < 1e-9);
    assert.ok(!bahnOk(r, Math.round((r.n / 4) * r.faecher.length)));
  }
});

test("Kugelbahn: Folge ohne Wiederholung, Rechnung stimmt, Schwankung der Antwort um 3 wird abgelehnt", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const f = bahnFolge(s, zufall(seed));
    assert.equal(f.length, 5);
    assert.equal(new Set(f.map((r) => JSON.stringify([r.reihen, r.faecher]))).size, 5);
    if (s === 1) assert.deepEqual(f.map((r) => r.reihen.length), [2, 2, 2, 3, 3]);
    for (const r of f) {
      assert.ok(rechnung(r).endsWith(`= ${erwartet(r)}`));
      assert.ok(!bahnOk(r, erwartet(r) + 3 + rundungsToleranz(r.n)));
    }
  }
});

test("Kugelbahn: Fangkorb wird weiter und bringt weniger Punkte, die Trefferchance steigt", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const r = bahnRunde(s, zufall(seed * 7));
    const [eng, mittel, weit] = koerbe(r);
    assert.ok(eng.breite < weit.breite && eng.breite <= mittel.breite && mittel.breite <= weit.breite);
    assert.ok(eng.punkte > mittel.punkte && mittel.punkte > weit.punkte);
    assert.equal(koerbe(r, true)[0].punkte, 2 * eng.punkte);
    const e = erwartet(r);
    const chance = (b: number) => binomBereich(r.n, r.p, e - b, e + b);
    assert.ok(chance(eng.breite) < 0.6, `eng ${chance(eng.breite)}`);
    assert.ok(chance(weit.breite) > 0.9, `weit ${chance(weit.breite)}`);
    assert.ok(imKorb(e, e + eng.breite, eng));
    assert.ok(!imKorb(e, e + eng.breite + 1, eng));
  }
});

test("Kugelbahn: Weg als Rechnung", () => {
  assert.equal(wegRechnung([1 / 3, 1 / 3], [0, 1]), "1/3 · 2/3 = 2/9");
  assert.equal(wegText([0, 1]), "links, rechts");
});

test("Kugelbahn: Pokale nach Punkten, mit lauter weiten Körben höchstens Bronze", () => {
  assert.equal(pokale(0), 0);
  assert.equal(pokale(60), 1);
  assert.equal(pokale(100), 2);
  assert.equal(pokale(300), 3);
  const nurWeit = [0, 1, 2, 3].reduce((a) => a + koerbe(bahnRunde(1, zufall(1)))[2].punkte, koerbe(bahnRunde(1, zufall(1)), true)[2].punkte);
  assert.equal(pokale(nurWeit), 1);
});
