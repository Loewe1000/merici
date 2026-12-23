import test from "node:test";
import assert from "node:assert/strict";
import { ARTEN, GAUSS_STUFEN, MAX_FAKTOR, artVon, gaussArten, gaussRunde, gaussWeg, prognoseSpalten, istStufenform, tausche, wende, type Art, type GStufe } from "./gauss";
import { seedRnd } from "./zufallslabor";

const STUFEN: GStufe[] = [1, 2, 3];

test("Gauß: Runden sind lösbar, Art stimmt, Gauß-Weg passt ins Budget und braucht kleine Faktoren", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const rnd = seedRnd(seed);
    for (const art of gaussArten(s, rnd)) {
      const r = gaussRunde(s, rnd, art);
      assert.equal(artVon(r.start), art);
      assert.ok(!istStufenform(r.start));
      const w = gaussWeg(r.start);
      assert.ok(istStufenform(w.ende));
      assert.ok(w.maxFaktor <= MAX_FAKTOR);
      assert.equal(w.zuege, r.par);
      assert.equal(r.budget, r.par + GAUSS_STUFEN[s].luft);
      assert.ok(r.start.flat().every((x) => Number.isInteger(x) && Math.abs(x) <= 40));
      if (art === "eindeutig") {
        const [x, y, z] = r.loesung!;
        for (const zl of r.start) assert.equal(zl[0] * x + zl[1] * y + zl[2] * z, zl[3]);
      } else assert.equal(r.loesung, null);
    }
  }
});

test("Gauß: Stufen 2 und 3 mischen alle drei Lösbarkeitsarten", () => {
  for (const s of [2, 3] as GStufe[]) for (let seed = 1; seed <= 100; seed++) {
    const arten = new Set<Art>(gaussArten(s, seedRnd(seed)));
    assert.ok(arten.has("keine") && arten.has("unendlich") && arten.has("eindeutig"), String([...arten]));
  }
  assert.equal(Object.keys(ARTEN).length, 3);
});

test("Gauß: Zeilenoperationen erhalten die Lösung, Stufe 3 braucht manchmal einen Tausch", () => {
  const r = gaussRunde(1, seedRnd(5));
  const [x, y, z] = r.loesung!;
  const m = tausche(wende(r.start, 1, 2, 0, -3), 0, 2);
  for (const zl of m) assert.equal(zl[0] * x + zl[1] * y + zl[2] * z, zl[3]);
  let tausch = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const q = gaussRunde(3, seedRnd(seed), "eindeutig");
    if (q.start[0][0] === 0) tausch++;
  }
  assert.ok(tausch > 0);
});

test("Gauß: vorhergesagt werden Zielzahl und rechte Seite, in Stufe 2 auch die Nachbarspalte, in Stufe 3 die ganze Zeile", () => {
  const m = [[1, 1, 1, 6], [2, 1, 1, 7], [1, 2, 3, 14]];
  const neu = wende(m, 1, 1, 0, -2);
  assert.deepEqual(prognoseSpalten(1, m, neu, 1, 0), [0, 3]);
  assert.deepEqual(prognoseSpalten(1, m, neu, 1, null), [0, 3]);
  assert.deepEqual(prognoseSpalten(2, m, neu, 1, 0), [0, 1, 3]);
  assert.deepEqual(prognoseSpalten(3, m, neu, 1, 0), [0, 1, 2, 3]);
});
