import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall, binomKenn } from "./zufallslabor";
import { sigmaFolge, sigmaHinweis, sigmaOk, sigmaRunde, vernuenftigeZone, zoneP, type SigmaStufe, schmalerKorb, tippPunkte } from "./sigmawanderung";

const STUFEN: SigmaStufe[] = [1, 2, 3];

test("Sigma: Runden sind gültig und die Zone um μ ± kσ passt immer (bekanntes p)", () => {
  for (const s of [1, 2] as SigmaStufe[]) for (let seed = 1; seed <= 200; seed++) {
    const r = sigmaRunde(s, zufall(seed));
    assert.ok(!r.verdeckt);
    assert.ok(r.n >= 64 && r.p > 0 && r.p < 1);
    for (const art of ["runden", "aussen"] as const) {
      const [von, bis] = vernuenftigeZone(r, zufall(seed), art);
      assert.ok(sigmaOk(r, von, bis), `Stufe ${s}, n=${r.n}, p=${r.p}, ziel=${r.ziel}, Zone ${von}..${bis}: P=${zoneP(r, von, bis)}`);
    }
  }
});

test("Sigma: typische Fehler werden abgelehnt (falsche Sigma-Regel, Varianz statt σ, ganze Stichprobe)", () => {
  for (const s of [1, 2] as SigmaStufe[]) {
    let falsch = 0, N = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = sigmaRunde(s, zufall(seed));
      const { mu, sigma } = binomKenn(r.n, r.p);
      const andereRegel = r.ziel === 0.68 ? 2 : 1;
      N++;
      let abgelehnt = 0, versuche = 0;
      for (const [von, bis] of [
        [Math.round(mu - andereRegel * sigma), Math.round(mu + andereRegel * sigma)],
        [Math.round(mu - sigma * sigma), Math.round(mu + sigma * sigma)],
        [0, r.n],
        [Math.round(mu), Math.round(mu)],
      ]) { versuche++; if (!sigmaOk(r, von, bis)) abgelehnt++; }
      if (abgelehnt === versuche) falsch++;
    }
    assert.ok(falsch / N >= 0.95, `Stufe ${s}: Fehler werden nur zu ${falsch / N} abgelehnt`);
  }
});

test("Sigma Stufe 3 (verdecktes p): wer die Stichproben auswertet, schafft die Runde fast immer", () => {
  let ok = 0;
  const N = 600;
  for (let seed = 1; seed <= N; seed++) {
    const rnd = zufall(seed * 977);
    const r = sigmaRunde(3, rnd);
    assert.ok(r.verdeckt && r.ziel === 0.95);
    const [von, bis] = vernuenftigeZone(r, rnd);
    if (sigmaOk(r, von, bis)) ok++;
  }
  assert.ok(ok / N >= 0.9, `Stufe 3: Runde nur zu ${(ok / N) * 100} % geschafft`);
});

test("Sigma: ganzes Spiel (5 Runden, 3 Herzen) wird mit richtiger Rechnung fast immer geschafft", () => {
  for (const s of STUFEN) {
    let ok = 0;
    const M = 300;
    for (let seed = 1; seed <= M; seed++) {
      const rnd = zufall(seed * 4001);
      let fehler = 0, geschafft = 0;
      for (let q = 0; q < 5 && fehler <= 2; q++) {
        const r = sigmaRunde(s, rnd);
        let gut = sigmaOk(r, ...vernuenftigeZone(r, rnd));
        while (!gut && fehler <= 2) { fehler++; if (fehler <= 2) gut = sigmaOk(r, ...vernuenftigeZone(r, rnd)); }
        if (gut) geschafft++;
      }
      if (geschafft === 5) ok++;
    }
    assert.ok(ok / M >= 0.97, `Stufe ${s}: Spiel nur zu ${(ok / M) * 100} % geschafft`);
  }
});

test("Sigma: Hinweise nennen Zonengrenzen und μ, σ nicht", () => {
  const r = sigmaRunde(1, zufall(5));
  const { mu, sigma } = binomKenn(r.n, r.p);
  const text = sigmaHinweis(r, 0, r.n);
  assert.ok(!text.includes(String(Math.round(mu - sigma))) || r.n < 20);
  assert.match(text, /zu breit/);
  assert.doesNotMatch(text, /deutlich|viel mehr/);
  assert.match(sigmaHinweis(r, Math.round(mu), Math.round(mu)), /zu schmal/);
});

test("Sigma: einseitige oder schiefe Zonen mit passender Menge werden abgelehnt, Folge ohne Wiederholung", () => {
  for (const s of [1, 2] as SigmaStufe[]) for (let seed = 1; seed <= 100; seed++) {
    const r = sigmaRunde(s, zufall(seed));
    const { mu, sigma } = binomKenn(r.n, r.p);
    // einseitige Zone [0, bis] mit passender Wahrscheinlichkeit
    let bis = Math.round(mu);
    while (zoneP(r, 0, bis) < (r.band[0] + r.band[1]) / 2 && bis < r.n) bis++;
    assert.ok(!sigmaOk(r, 0, bis), `einseitige Zone 0..${bis} angenommen (n=${r.n}, p=${r.p})`);
    assert.ok(sigma > 0);
    const f = sigmaFolge(s, zufall(seed));
    assert.equal(new Set(f.map((x) => `${x.n}|${x.p}|${x.ziel}`)).size, 5);
  }
});

test("Sigma: Punkte für den Tipp und Bonus für den schmalen Korb", () => {
  assert.equal(tippPunkte(136, 136), 100);
  assert.equal(tippPunkte(130, 136), 76);
  assert.equal(tippPunkte(0, 136), 0);
  const r = { n: 100, p: 0.5, verdeckt: false, ziel: 0.68 as const, band: [0.645, 0.79] as [number, number], budget: 10 };
  assert.ok(schmalerKorb(r, 45, 55));
  assert.ok(!schmalerKorb(r, 43, 57));
});
