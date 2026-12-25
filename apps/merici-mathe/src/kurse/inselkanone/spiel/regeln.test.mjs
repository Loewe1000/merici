// npx tsx --test src/kurse/inselkanone/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import * as R from "./regeln.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  quote = (level, ich, partien, ab = 1) => {
    let s = 0;
    for (let i = 0; i < partien; i++) s += R.spiele(level, ab + i, ich).sieg;
    return s / partien;
  };

test("Legen: jede Kiste und der Hai nehmen genau eine Karte", () => {
  let l = R.leer(4);
  assert.deepEqual(R.frei(l), [0, 1, 2, 3, 4]);
  l = R.lege(l, 0, 3);
  assert.equal(R.lege(l, 0, 5), null);
  assert.equal(R.lege(l, 9, 5), null);
  l = R.lege(l, 4, 9);
  assert.equal(R.lege(l, 4, 8), null);
  assert.equal(l.weg, 9);
  assert.equal(R.zahlVon(R.lege(R.lege(R.lege(l, 1, 5), 2, 1), 3, 7)), 3517);
});

test("Eine 0 vorn macht die Zahl kürzer", () => {
  assert.equal(R.zahlVon({ platz: [0, 4, 5, 6, 7, 8] }), 45678);
});

test("Bereich enthält jede noch mögliche Zahl und wird von Grenzfällen erreicht", () => {
  assert.deepEqual(R.bereich(R.leer(4), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), [123, 9876]);
  assert.deepEqual(R.bereich(R.lege(R.leer(4), 0, 3), [0, 1, 2, 4, 5, 6, 7, 8, 9]), [3012, 3987]);
  for (let s = 1; s < 60; s++) {
    const { ziel, karten } = R.lage(FEST[s % FEST.length], s, 0),
      n = String(ziel).length < 5 ? 4 : 5;
    let l = R.leer(n);
    const grenzen = [];
    for (let k = 0; k <= n; k++) {
      grenzen.push(R.bereich(l, karten.slice(k)));
      l = R.lege(l, R.frei(l)[(s * 7 + k * 3) % R.frei(l).length], karten[k]);
    }
    for (const [a, b] of grenzen) assert.ok(a <= R.zahlVon(l) && R.zahlVon(l) <= b);
  }
});

test("Näher gewinnt, gleich weit ist unentschieden, auch von beiden Seiten", () => {
  const z = (t) => ({ platz: [...t].map(Number), weg: 0 });
  assert.equal(R.wertung(z("3517"), z("5937"), 3500), 1);
  assert.equal(R.wertung(z("5937"), z("3517"), 3500), -1);
  assert.equal(R.wertung(z("3490"), z("3510"), 3500), 0);
});

test("Bester Tausch und beste Legung stimmen mit vollem Durchprobieren überein", () => {
  assert.deepEqual(R.besterTausch({ platz: [7, 4, 1, 2], weg: 3 }, 3500), { a: 0, b: 4, x: 7, y: 3, d: 88 });
  assert.equal(R.besterTausch({ platz: [3, 5, 0, 1], weg: 9 }, 3501), null);
  const alle = (z) => (z.length < 2 ? [z] : z.flatMap((q, i) => alle(z.toSpliced(i, 1)).map((r) => [q, ...r])));
  for (let s = 1; s <= 25; s++) {
    const level = { stellen: 4 },
      { ziel, karten } = R.lage(level, s, 0),
      hand = karten.slice(0, 5),
      wahr = Math.min(...alle(hand).map((p) => Math.abs(Number(p.slice(0, 4).join("")) - ziel))),
      { d, orte } = R.besteLegung(hand, ziel, 4);
    assert.equal(d, wahr);
    let l = R.leer(4);
    hand.forEach((z, i) => (l = R.lege(l, orte[i], z)));
    assert.equal(R.abstand(l, ziel), d);
  }
});

test("Ursache nennt nur Wahres und nur, was beim Legen zu sehen war", () => {
  const zaehler = {};
  for (const level of FEST)
    for (let s = 1; s <= 60; s++) {
      const n = level.stellen,
        { ziel, karten } = R.lage(level, s, s % 3),
        zufall = wuerfel(s).zahl;
      let ich = R.leer(n),
        sie = ich;
      for (let k = 0; k <= n; k++) {
        const wahl = s % 2 ? R.faustregel : R.aehnlich;
        ich = R.lege(ich, wahl(ich, karten[k], karten.slice(k + 1), ziel), karten[k]);
        sie = R.lege(sie, R.faustregel(sie, karten[k], karten.slice(k + 1), ziel, zufall, null, 0.2), karten[k]);
      }
      const d = R.abstand(ich, ziel),
        u = R.ursache(ich, sie, karten, ziel),
        best = R.besteLegung(karten.slice(0, n + 1), ziel, n).d;
      zaehler[u.art] = (zaehler[u.art] ?? 0) + 1;
      if (u.art === "nah") assert.ok(u.best === best && d <= best * 1.25);
      if (u.art === "moeglich") assert.ok(u.best === best && d > best);
      if (u.art === "tausch") {
        assert.ok(karten.indexOf(u.y) < karten.indexOf(u.x), "die bessere Karte lag schon vor");
        const l = { platz: [...ich.platz], weg: ich.weg };
        l.platz[u.a] = u.y;
        if (u.b < n) l.platz[u.b] = u.x;
        assert.equal(R.abstand(l, ziel), u.d);
        assert.equal(u.ihr, R.abstand(sie, ziel));
      }
      if (u.art === "stelle") {
        // egal, was dahinter liegt: näher als u.d kommt man mit dieser Ziffer nicht
        const vorn = ich.platz.slice(0, u.i + 1).join(""),
          enden = ["0", "9"].map((q) => Math.abs(Number(vorn.padEnd(n, q)) - ziel));
        assert.ok(u.ueber ? Math.min(...enden) > u.d : Math.min(...enden) >= u.d);
        assert.equal(u.z, ich.platz[u.i]);
        assert.equal(u.zuletzt, karten[n] === u.z);
        if (u.zuletzt) assert.equal(u.hinten, false);
        assert.ok(u.d <= d && u.d > 0);
      }
    }
  assert.ok(zaehler.tausch > 20 && zaehler.stelle > 20, JSON.stringify(zaehler));
});

test("Schnell gelegt wird erst, wenn die ersten zwei Kisten voll sind", () => {
  const l = (platz) => ({ platz, weg: null });
  assert.equal(R.nurNochHinten(l([3, null, 1, 2, 4, 5])), false);
  assert.equal(R.nurNochHinten(l([3, 5, 1, null, null, null])), true);
  assert.equal(R.nurNochHinten(l([3, 5, null, null, null, null])), false);
});

test("Alle Spielweisen legen nur erlaubt und füllen alles", () => {
  for (const wer of [R.zufaellig, R.derReiheNach, R.aehnlich, R.faustregel, R.GEGNERIN[1], R.GEGNERIN[2], R.GEGNERIN[3]])
    for (let s = 1; s <= 12; s++) assert.ok(R.spiele({ stellen: 4 + (s % 4), gegnerin: 1 }, s, wer).schuesse >= 2);
});

test("Jedes feste Level ist zu gewinnen, wer Stellenwerte beachtet, gewinnt oft", () => {
  for (const l of FEST) {
    const q = quote(l, R.vorausschauend, 40, l.saat);
    assert.ok(q >= 0.4, `${l.id}: ${q}`);
    // auch die Karten des ersten Versuchs reichen für zwei Treffer
    for (let nr = 0; nr < 3; nr++) {
      const { ziel, karten } = R.lage(l, l.saat, nr);
      assert.ok(R.besteLegung(karten.slice(0, l.stellen + 1), ziel, l.stellen).d < 10 ** l.stellen * 0.03, `${l.id} Schuss ${nr + 1}`);
    }
  }
});

test("Keine Wand: gutes Faustregelspiel gewinnt in jedem Level etwa jede zweite Partie", () => {
  for (const l of FEST) assert.ok(quote(l, R.faustregel, 200, 5000) >= 0.48, `${l.id}: ${quote(l, R.faustregel, 200, 5000)}`);
});

test("Ohne Stellenwert klappt es meist nicht", () => {
  for (const l of FEST) {
    for (const [name, wer] of [
      ["zufällig", R.zufaellig],
      ["der Reihe nach", R.derReiheNach],
    ]) {
      const q = quote(l, wer, 150);
      assert.ok(q <= 0.36, `${l.id} ${name}: ${q}`);
    }
    if (l.gegnerin > 1) assert.ok(quote(l, R.aehnlich, 100) <= 0.42, `${l.id} ähnlich`);
  }
});

test("Zufallslevel: 60 Saaten ergeben brauchbare Lagen", () => {
  const z = LEVEL.at(-1);
  let siege = 0;
  for (let s = 1; s <= 60; s++) {
    const l = R.zufallslevel(z, s * 7919);
    assert.ok(l.stellen >= 4 && l.stellen <= 7 && l.schilder.length >= 2 && Math.max(...l.schilder) <= 10);
    const { ziel } = R.lage(l, s, 0);
    assert.ok(ziel > 0 && ziel < 10 ** l.stellen);
    assert.notEqual(ziel % 10 ** (l.stellen - 1), 0);
    // höchstens acht Versuche, dann ist die Lage geschafft
    siege += [1, 2, 3, 4, 5, 6, 7, 8].some((v) => R.spiele(l, s * 100 + v, R.vorausschauend).sieg);
  }
  assert.equal(siege, 60);
});

test("Dieselbe Saat gibt dieselbe Lage, eine andere Saat andere Karten", () => {
  assert.deepEqual(R.lage(FEST[0], 5, 1), R.lage(FEST[0], 5, 1));
  assert.notDeepEqual(R.lage(FEST[0], 5, 1).karten, R.lage(FEST[0], 6, 1).karten);
  assert.equal(R.lage(FEST[0], 5, 1).ziel, R.lage(FEST[0], 6, 1).ziel);
});

test("Level: Namen, Texte und Angaben", () => {
  assert.equal(KAPITEL.length, 3);
  assert.ok(LEVEL.length >= 7 && LEVEL.length <= 10);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(LEVEL.at(-1).zufall && FEST.length === LEVEL.length - 1);
  for (const l of LEVEL) {
    for (const t of [l.name, l.text, l.tipp]) assert.ok(!/[–—*!]|\s-\s/.test(t) && t.length <= 110, `${l.id}: ${t}`);
    if (!l.zufall) assert.ok(l.ziele.length === 3 && l.ziele.every((z) => z % 10 && z > 0 && z < 100));
  }
});
