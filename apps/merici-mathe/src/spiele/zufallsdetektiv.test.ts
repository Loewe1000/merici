import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall } from "./zufallslabor";
import {
  DETEKTIV_FAELLE, BEWEIS_MUENZEN, DETEKTIV_KASSE, KOMPLIZE_AB, PUNKTE_RECHNEN, abstand, anklageHinweis, anteile, anteilText, besteWahl, beweislage,
  detektivFaelle, detektivFall, fallPunkte, haeufigkeiten, nachStrafe, prozentStimmt, reichtFuerFall, restPunkte, sicherheit, summe, zieheKugeln,
  type DetektivStufe,
} from "./zufallsdetektiv";

const STUFEN: DetektivStufe[] = [1, 2, 3];

test("Detektiv: Fälle sind gültig (verschiedene Figuren, Mischungen unterscheidbar, Täter in der Liste)", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 300; seed++) {
    const rnd = zufall(seed);
    const faelle = detektivFaelle(s, rnd);
    assert.equal(faelle.length, DETEKTIV_FAELLE);
    faelle.forEach((f, nr) => {
      assert.equal(f.gross, nr === 4);
      assert.equal(f.verdaechtige.length, (s === 3 ? 4 : 3) + (nr === 4 && s < 3 ? 1 : 0));
      assert.equal(new Set(f.verdaechtige.map((v) => v.figur)).size, f.verdaechtige.length);
      assert.ok(f.taeter >= 0 && f.taeter < f.verdaechtige.length);
      for (const v of f.verdaechtige) {
        assert.equal(v.kugeln.length, f.farben.length);
        assert.ok(v.kugeln.every((k) => Number.isInteger(k) && k >= 1));
        assert.ok(Math.abs(summe(anteile(v.kugeln)) - 1) < 1e-9);
        if (s < 3) assert.equal(summe(v.kugeln), 10);
      }
      assert.equal(f.komplize !== null, nr >= KOMPLIZE_AB);
      for (let i = 0; i < f.verdaechtige.length; i++) for (let j = i + 1; j < f.verdaechtige.length; j++) {
        const d = abstand(f.verdaechtige[i].kugeln, f.verdaechtige[j].kugeln);
        const zwillinge = f.komplize?.includes(i) && f.komplize.includes(j);
        assert.ok(d >= (zwillinge ? 0.12 : 0.2) - 1e-9, `Stufe ${s}: Abstand ${d}`);
        if (zwillinge) assert.ok(d <= 0.2 + 1e-9);
      }
    });
  }
});

test("Detektiv: mehr Kugeln helfen. Mit den Mindestkugeln ist die Anklage riskant, mit vielen sicher", () => {
  for (const s of STUFEN) {
    let wenig = 0, viel = 0, raten = 0;
    const N = 2000;
    for (let seed = 1; seed <= N; seed++) {
      const rnd = zufall(seed * 7919);
      const f = detektivFall(s, rnd, seed % 5);
      const spuren = (k: number) => besteWahl(f, haeufigkeiten(f.farben.length, zieheKugeln(f, k, rnd))) === f.taeter;
      if (spuren(f.minKugeln)) wenig++;
      if (spuren(150)) viel++;
      if (Math.floor(rnd() * f.verdaechtige.length) === f.taeter) raten++;
    }
    assert.ok(wenig / N <= 0.9, `Stufe ${s}: mit den Mindestkugeln schon ${(wenig / N) * 100} %`);
    assert.ok(viel / N >= 0.96, `Stufe ${s}: mit 150 Kugeln nur ${(viel / N) * 100} %`);
    assert.ok(raten / N <= 0.4, `Stufe ${s}: Raten ${(raten / N) * 100} %`);
  }
});

/** spielt alle 5 Fälle mit gemeinsamer Kasse (richtig gerechnet); `weiter` entscheidet, ob noch gezogen wird; Punkte oder null = verloren */
function spiele(s: DetektivStufe, seed: number, weiter: (gezogen: number, sicher: number) => number): number | null {
  const rnd = zufall(seed * 7919);
  const rechnungen = s === 1 ? 1 : 2;
  let kasse = DETEKTIV_KASSE[s], fehler = 0, punkte = 0;
  for (let nr = 0; nr < DETEKTIV_FAELLE; nr++) {
    if (!reichtFuerFall(s, kasse)) return null;
    const f = detektivFall(s, rnd, nr);
    const folge: number[] = [], alibi: number[] = [];
    let gerechnet = false;
    for (;;) {
      const h = haeufigkeiten(f.farben.length, folge);
      const wahl = besteWahl(f, h, alibi);
      const sicher = sicherheit(f, h, wahl, alibi);
      const k = Math.min(kasse, folge.length < f.minKugeln ? f.minKugeln - folge.length : weiter(folge.length, sicher));
      if (k > 0) { folge.push(...zieheKugeln(f, k, rnd)); kasse -= k; continue; }
      if (!gerechnet) { gerechnet = true; kasse += BEWEIS_MUENZEN * rechnungen; punkte += PUNKTE_RECHNEN[0] * rechnungen; }
      if (wahl === f.taeter) { punkte += fallPunkte(beweislage(sicher), alibi.length > 0, f.gross); break; }
      alibi.push(wahl);
      kasse = nachStrafe(s, kasse);
      if (++fehler > 2) return null;
    }
  }
  return punkte + restPunkte(kasse);
}

test("Detektiv: Sichere Beweise bringen mehr Punkte als wenig ziehen; blind viel ziehen geht nicht auf", () => {
  for (const s of STUFEN) {
    const N = 800;
    let viel = 0;
    const wenig: number[] = [], klug: number[] = [];
    for (let seed = 1; seed <= N; seed++) {
      if (spiele(s, seed, (n) => (n < 150 ? 20 : 0)) !== null) viel++;
      const a = spiele(s, seed, () => 0), b = spiele(s, seed, (n, sicher) => (sicher < 0.95 && n < 80 ? 5 : 0));
      if (a !== null) wenig.push(a);
      if (b !== null) klug.push(b);
    }
    const mittel = (xs: number[]) => summe(xs) / xs.length;
    assert.ok(viel / N <= 0.05, `Stufe ${s}: viel ziehen gewinnt zu ${(viel / N) * 100} %`);
    assert.ok(klug.length / N >= 0.95, `Stufe ${s}: mit Augenmaß nur ${(klug.length / N) * 100} %`);
    assert.ok(mittel(klug) >= mittel(wenig) * 1.15, `Stufe ${s}: ${mittel(klug)} gegen ${mittel(wenig)}`);
  }
});

test("Detektiv: „=“ steht nur beim genauen Anteil, Eingaben sind auf ganze Prozent gerundet richtig", () => {
  assert.equal(anteilText(5, 8), "= 62,5 %");
  assert.equal(anteilText(1, 8), "= 12,5 %");
  assert.equal(anteilText(4, 5), "= 80 %");
  assert.equal(anteilText(2, 3), "≈ 67 %");
  assert.ok(prozentStimmt(5, 8, 62) && prozentStimmt(5, 8, 63) && prozentStimmt(5, 8, 62.5));
  assert.ok(prozentStimmt(2, 3, 67) && !prozentStimmt(2, 3, 66) && !prozentStimmt(4, 5, 81));
});

test("Detektiv: Hinweis nennt nur die angeklagte Mischung und rechnet den gezogenen Anteil nicht vor", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const rnd = zufall(seed * 31);
    const f = detektivFall(s, rnd);
    const h = haeufigkeiten(f.farben.length, zieheKugeln(f, 40, rnd));
    const falsch = (f.taeter + 1) % f.verdaechtige.length;
    const text = anklageHinweis(f, falsch, h);
    assert.ok(text.startsWith(f.verdaechtige[falsch].name));
    assert.ok(!text.includes(f.verdaechtige[f.taeter].name));
    if (s > 1) assert.ok(!text.includes("%"), text);
  }
});
