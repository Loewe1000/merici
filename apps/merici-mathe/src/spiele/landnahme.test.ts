// Läuft mit: npx tsx --test src/spiele/landnahme.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { SCHATZ_WERT, erlaubteDreiecke, flaecheVon, genommen, landspiel, schliesstEin, ueberlappt, wertung, type LandStand, type Tri } from "./landnahme";
import { zufall } from "./zufall";

test("Überlappung: Berühren ist erlaubt, Eindringen nicht", () => {
  const a: Tri = [[0, 0], [4, 0], [0, 4]];
  assert.equal(ueberlappt(a, [[4, 0], [4, 4], [0, 4]]), false, "gemeinsame lange Seite");
  assert.equal(ueberlappt(a, [[1, 1], [5, 1], [1, 5]]), true);
  assert.equal(ueberlappt(a, [[4, 0], [8, 0], [4, 4]]), false, "nur eine Ecke");
  assert.equal(ueberlappt(a, [[0, 0], [2, 0], [0, 2]]), true, "innen");
  assert.equal(flaecheVon([[0, 0], [5, 0], [1, 3]]), 7.5);
});

test("Zug: falsche Fläche lässt den Zug verfallen, falsche Geometrie wird abgelehnt", () => {
  const s0 = landspiel.start("waagerecht", Math.random, 0) as LandStand;
  assert.equal(typeof landspiel.zug(s0, 0, { punkte: [[0, 0], [4, 1], [2, 3]], flaeche: 6 }), "string", "keine waagerechte Seite");
  assert.equal(typeof landspiel.zug(s0, 1, { punkte: [[0, 0], [4, 0], [2, 3]], flaeche: 6 }), "string", "nicht dran");
  const v = landspiel.zug(s0, 0, { punkte: [[0, 0], [4, 0], [2, 3]], flaeche: 5 }) as LandStand;
  assert.equal(v.dreiecke.length, 0);
  assert.equal(v.amZug, 1);
  assert.equal(v.verlauf[0].richtig, false);
  const ok = landspiel.zug(v, 1, { punkte: [[0, 0], [4, 0], [2, 3]], flaeche: 6 }) as LandStand;
  assert.equal(ok.flaechen[1], 6);
  assert.equal(typeof landspiel.zug(ok, 0, { punkte: [[1, 0], [5, 0], [3, 1]], flaeche: 2 }), "string", "überlappt");
});

for (const variante of ["waagerecht", "beliebig"]) {
  test(`Partien ${variante}: App gegen App endet immer mit einem Sieger`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const rnd = zufall(seed);
      let s = landspiel.start(variante, rnd, (seed % 2) as 0 | 1) as LandStand;
      let zuege = 0;
      while (landspiel.sieger(s) === null) {
        const sitz = landspiel.amZug(s)!;
        const z = landspiel.appZug(s, sitz, (1 + (seed % 3)) as 1 | 2 | 3, rnd);
        const neu = landspiel.zug(s, sitz, z);
        assert.ok(typeof neu !== "string", String(neu));
        s = neu as LandStand;
        assert.ok(++zuege < 60, "Partie endet");
      }
      for (const [i, d] of s.dreiecke.entries()) for (const e of s.dreiecke.slice(i + 1)) assert.equal(ueberlappt(d.tri, e.tri), false);
      assert.ok(s.flaechen[0] + s.flaechen[1] <= 64);
      assert.ok(s.flaechen[s.sieger!] >= Math.min(...s.flaechen));
    }
  });
}

test("Am Anfang gibt es erlaubte Dreiecke in beiden Varianten", () => {
  for (const v of ["waagerecht", "beliebig"]) {
    const s = landspiel.start(v, Math.random, 0) as LandStand;
    assert.ok(erlaubteDreiecke(s, true).length === 1);
  }
});

test("Gierig gegen gierig: kein Sitz gewinnt viel mehr als die Hälfte (Ausgleich für den Zweiten)", () => {
  const gierig = (s: LandStand, rnd: () => number) => {
    let bf = -1, bs: Tri[] = [];
    for (const t of erlaubteDreiecke(s, false, genommen(s, landspiel.amZug(s)!))) { const f = flaecheVon(t); if (f > bf) { bf = f; bs = [t]; } else if (f === bf) bs.push(t); }
    return { punkte: bs[Math.floor(rnd() * bs.length)], flaeche: bf };
  };
  for (const variante of ["waagerecht", "beliebig"]) {
    let anfaenger = 0;
    const N = 40;
    for (let i = 1; i <= N; i++) {
      const rnd = zufall(i * 77);
      let s = landspiel.start(variante, rnd, 0) as LandStand;
      while (landspiel.sieger(s) === null) s = landspiel.zug(s, landspiel.amZug(s)!, gierig(s, rnd) as never) as LandStand;
      if (landspiel.sieger(s) === 0) anfaenger++;
    }
    assert.ok(anfaenger / N >= 0.35 && anfaenger / N <= 0.65, `${variante}: Anfänger gewinnt ${anfaenger} von ${N}`);
  }
});

test("Jede Größe nur einmal, und die Ablehnung kommt erst nach richtiger Rechnung", () => {
  let s = landspiel.start("waagerecht", Math.random, 0) as LandStand;
  s = landspiel.zug(s, 0, { punkte: [[0, 0], [4, 0], [2, 3]], flaeche: 6 }) as LandStand;
  s = landspiel.zug(s, 1, { punkte: [[4, 0], [8, 0], [6, 3]], flaeche: 6 }) as LandStand;
  assert.match(landspiel.zug(s, 0, { punkte: [[0, 8], [4, 8], [2, 5]], flaeche: 6 }) as string, /schon/);
  const falsch = landspiel.zug(s, 0, { punkte: [[0, 8], [4, 8], [2, 5]], flaeche: 12 }) as LandStand;
  assert.equal(falsch.amZug, 1);
  for (const variante of ["waagerecht", "beliebig"]) for (let seed = 1; seed <= 20; seed++) {
    const rnd = zufall(seed);
    let p = landspiel.start(variante, rnd, 0) as LandStand;
    while (landspiel.sieger(p) === null) p = landspiel.zug(p, landspiel.amZug(p)!, landspiel.appZug(p, landspiel.amZug(p)!, 3, rnd)) as LandStand;
    for (const sitz of [0, 1] as const) assert.equal(new Set(genommen(p, sitz)).size, genommen(p, sitz).length);
  }
});

test("Schätze und Serie: nur wer die Kästchenmitte einschließt, bekommt Punkte; richtige Züge in Folge zählen extra", () => {
  assert.equal(schliesstEin([[0, 0], [4, 0], [0, 4]], 1, 1), true);
  assert.equal(schliesstEin([[0, 0], [4, 0], [0, 4]], 3, 3), false, "außerhalb");
  assert.equal(schliesstEin([[0, 0], [4, 0], [0, 4]], 2, 1), false, "Mitte auf der Seite zählt nicht");
  let s = landspiel.start("waagerecht", zufall(3), 0) as LandStand;
  assert.equal(s.schaetze.length, 4);
  for (const a of s.schaetze) assert.ok(s.schaetze.some((b) => b.x === 7 - a.x && b.y === 7 - a.y), "punktsymmetrisch");
  s = { ...s, schaetze: [{ x: 1, y: 0, sitz: null }, { x: 6, y: 7, sitz: null }] };
  s = landspiel.zug(s, 0, { punkte: [[0, 0], [4, 0], [2, 3]], flaeche: 6 }) as LandStand;
  assert.equal(s.schaetze[0].sitz, 0);
  assert.equal(wertung(s, 0), 6 + SCHATZ_WERT);
  s = landspiel.zug(s, 1, { punkte: [[4, 0], [8, 0], [6, 3]], flaeche: 6 }) as LandStand;
  s = landspiel.zug(s, 0, { punkte: [[0, 8], [4, 8], [2, 4]], flaeche: 8 }) as LandStand;
  assert.equal(wertung(s, 0), 6 + SCHATZ_WERT + 8 + 1, "zweiter richtiger Zug: Serie +1");
});
