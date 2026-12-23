import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall } from "./zufallslabor";
import { detektivFolge, detektivPruefe, detektivRunde, vernuenftigerSpieler, mitRest, detektivHinweis, type DetektivStufe } from "./zufallsdetektiv";

const STUFEN: DetektivStufe[] = [1, 2, 3];

test("Detektiv: Runden sind gültig (Summe 100, verschiedene Farben, Budget, Toleranz)", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = detektivRunde(s, zufall(seed));
    assert.equal(r.klassen.reduce((a, k) => a + k.gewicht, 0), 100);
    assert.equal(new Set(r.klassen.map((k) => k.name)).size, r.klassen.length);
    assert.equal(r.klassen.length, s === 1 ? 2 : 3);
    assert.ok(r.klassen.every((k) => k.gewicht % r.raster === 0));
    assert.ok(r.budget >= r.minVersuche);
    // die richtige Aufteilung wird immer angenommen, ein Spiegeln der Farben nur bei ungleichen Anteilen nicht
    assert.ok(detektivPruefe(r, r.klassen.map((k) => k.gewicht)));
  }
});

test("Detektiv: wer alle Versuche nutzt und rundet, schafft die Runde fast immer (je Stufe)", () => {
  for (const s of STUFEN) {
    let ok = 0;
    const N = 2000;
    for (let seed = 1; seed <= N; seed++) {
      const rnd = zufall(seed * 7919);
      const r = detektivRunde(s, rnd);
      if (detektivPruefe(r, vernuenftigerSpieler(r, rnd))) ok++;
    }
    assert.ok(ok / N >= 0.9, `Stufe ${s}: nur ${(ok / N * 100).toFixed(1)} % der Runden geschafft`);
    // ganzes Spiel: 5 Runden, 3 Herzen (zwei Fehler erlaubt): fast immer geschafft
    let spiele = 0;
    const M = 500;
    for (let seed = 1; seed <= M; seed++) {
      const rnd = zufall(seed * 104729);
      let fehler = 0, geschafft = 0;
      for (let q = 0; q < 5 && fehler <= 2; q++) {
        const r = detektivRunde(s, rnd);
        // bei einem Fehler darf das Kind weiterziehen und neu schätzen: hier vereinfacht ein zweiter Anlauf mit gleicher Strichliste
        let guter = detektivPruefe(r, vernuenftigerSpieler(r, rnd));
        while (!guter && fehler <= 2) { fehler++; if (fehler <= 2) guter = detektivPruefe(r, vernuenftigerSpieler(r, rnd)); }
        if (guter) geschafft++;
      }
      if (geschafft === 5) spiele++;
    }
    assert.ok(spiele / M >= 0.97, `Stufe ${s}: Spiel nur ${(spiele / M * 100).toFixed(1)} % geschafft`);
  }
});

test("Detektiv: bestes festes Raten ohne Versuche besteht höchstens 60 % der Runden (Stufe 1, nur zwei Farben) bzw. 30 % (Stufe 2, 3)", () => {
  for (const s of STUFEN) {
    const runden = Array.from({ length: 1500 }, (_, i) => detektivRunde(s, zufall(i + 1)));
    const kandidaten: number[][] = [];
    if (s === 1) for (let a = 0; a <= 100; a += 5) kandidaten.push([a, 100 - a]);
    else for (let a = 0; a <= 100; a += 5) for (let b = 0; a + b <= 100; b += 5) kandidaten.push([a, b, 100 - a - b]);
    let best = 0;
    for (const g of kandidaten) {
      const ok = runden.filter((r) => detektivPruefe(r, g)).length / runden.length;
      if (ok > best) best = ok;
    }
    assert.ok(best <= (s === 1 ? 0.6 : 0.3), `Stufe ${s}: bestes Raten besteht ${(best * 100).toFixed(1)} %`);
  }
});

test("Detektiv: Folge ohne gleiche Aufteilung", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const f = detektivFolge(s, zufall(seed));
    assert.equal(f.length, 5);
    assert.equal(new Set(f.map((r) => (s === 1 ? r.klassen.map((k) => k.gewicht) : r.klassen.map((k) => k.gewicht).sort()).join("-"))).size, 5);
  }
});

test("Detektiv: Hinweise nennen die Aufteilung nicht und passen zur Strichliste", () => {
  const r = detektivRunde(2, zufall(3));
  const echt = r.klassen.map((k) => k.gewicht).join("|");
  const text = detektivHinweis(r, mitRest([10, 10]), [200, 200, 200]);
  assert.ok(!text.text.includes(echt));
  assert.equal(text.art, "falsch");
  assert.match(detektivHinweis(r, [0, 0, 100], [0, 0, 0]).text, /noch gar nicht gezogen/);
  // wenige Versuche: nur Hinweis, kein Fehler
  const wenig = detektivHinweis(r, mitRest([10, 10]), [2, 3, 5]);
  assert.equal(wenig.art, "info");
  assert.match(wenig.text, /schwankt.*stark/);
  // ab 100 Versuchen kein „ziehe mehr“ mehr, und der Anteil wird nicht vorgerechnet
  const weit = detektivHinweis(r, mitRest([0, 0]), [40, 30, 40]);
  assert.equal(weit.art, "falsch");
  assert.match(weit.text, /von 110 gezogen/);
  assert.ok(!weit.text.includes("%"));
});

test("Detektiv: nach 10 Versuchen scheitert das Schätzen meistens, nach dem vollen Budget gelingt es fast immer", () => {
  for (const s of STUFEN) {
    let wenig = 0, voll = 0;
    const N = 1500;
    for (let seed = 1; seed <= N; seed++) {
      const rnd = zufall(seed * 53);
      const r = detektivRunde(s, rnd);
      if (detektivPruefe(r, vernuenftigerSpieler(r, rnd, 10))) wenig++;
      if (detektivPruefe(r, vernuenftigerSpieler(r, rnd, r.budget))) voll++;
    }
    assert.ok(wenig / N <= 0.4, `Stufe ${s}: nach 10 Versuchen schon ${(wenig / N) * 100} % richtig`);
    assert.ok(voll / N >= 0.95, `Stufe ${s}: mit vollem Budget nur ${(voll / N) * 100} % richtig`);
  }
});
