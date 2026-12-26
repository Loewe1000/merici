// npx tsx --test src/kurse/inselkanone/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import * as R from "./regeln.js";
import { bessere, genaue, rat, tipp } from "./tipps.js";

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

/**
 * Spielt einen Schuss nach Stufe 3 und fragt bei jeder Karte: genau die erlaubte Zahl genauer Orte, danach rät das Kind unter den groben.
 * ab: so viele Karten legt es vorher blind. pruefe(lage, tipp der Stufe 2, tipp der Stufe 3)
 */
function schuss(level, saat, nr, { ab = 0, pruefe } = {}) {
  const n = level.stellen,
    { ziel, karten } = R.lage(level, saat, nr),
    w = wuerfel(saat).zahl,
    piratin = (l, q, ich) =>
      R.spielweise(level.gegnerin)(l, karten[q], karten.slice(q + 1), ziel, wuerfel(saat * 7 + nr * 77 + q * 1013).zahl, ich);
  let ich = R.leer(n),
    sie = ich,
    genannt = 0;
  for (let k = 0; k <= n; k++) {
    const z = karten[k];
    let ort = R.frei(ich)[0];
    if (k < ab) ort = R.zufaellig(ich, z, null, ziel, w);
    else if (k < n) {
      const lage = { ich, sie, z, rest: karten.slice(k + 1), ziel, nummer: level.nummer },
        t = tipp(lage, 3, genannt >= genaue(n));
      pruefe?.(lage, tipp(lage, 2), t);
      if (t.art === "zug") genannt++;
      const wahl = t.art === "zug" ? [t.ort] : (t.orte ?? R.frei(ich));
      ort = wahl[Math.floor(w() * wahl.length)];
    }
    sie = R.lege(sie, piratin(sie, k, ich), z);
    ich = R.lege(ich, ort, z);
  }
  return R.wertung(ich, sie, ziel);
}
const ALLE = [...FEST, ...Array.from({ length: 8 }, (_, i) => ({ ...R.zufallslevel(LEVEL.at(-1), i * 71), nummer: false }))];
let lagen = null;
/** pruefe für viele Lagen: nach Tipps, nach blind gelegten Karten, in jedem Level */
function jedeLage(pruefe) {
  if (!lagen) {
    lagen = [];
    for (const l of ALLE)
      for (let s = 1; s <= 3; s++) schuss(l, s * 53, s % 3, { ab: s === 2 ? 2 : 0, pruefe: (lage, a, b) => lagen.push([lage, a, b, rat(lage)]) });
  }
  assert.ok(lagen.length > 200);
  for (const x of lagen) pruefe(...x);
}
test("Tipp kennt nur, was das Kind sieht: Die Reihenfolge der Karten ändert ihn nicht", () => {
  jedeLage((lage, _a, _b, r) => assert.deepEqual(rat({ ...lage, rest: [...lage.rest].reverse() }), r));
});
test("Stufe 3 führt in eine Lage, die noch zu gewinnen ist, und sagt genau dann ab, wenn keine Fortsetzung reicht", () => {
  jedeLage((lage, a, b, r) => {
    assert.equal(b.art === "vorbei", !r.chance);
    assert.equal(a.art === "vorbei", !r.chance);
    if (b.art === "vorbei") return;
    assert.ok(r.chanceDort > 0);
    if (b.art === "zug") assert.equal(b.ort, r.ort);
    else assert.ok(b.orte.includes(r.ort) && b.orte.length > 1 && b.orte.every((o) => R.frei(lage.ich).includes(o)));
  });
});
test("Stufe 3 nennt je Schuss höchstens für die Hälfte der Karten die Kiste", () => {
  for (const n of [4, 5, 6, 7]) assert.ok(genaue(n) <= (n + 1) / 2 && genaue(n) >= 2);
  let grob = 0;
  jedeLage((_l, _a, b) => (grob += b.art === "grob"));
  assert.ok(grob > 50);
});
test("Mit Tipps deutlich leichter, aber nicht geschenkt: Wer nur Stufe 3 folgt, gewinnt nicht jede Partie", () => {
  let mit = 0,
    alle = 0;
  for (const l of FEST)
    for (let s = 0; s < 4; s++) {
      let a = 0,
        b = 0;
      for (let nr = 0; a < 2 && b < 2 && nr < 9; nr++) {
        const e = schuss(l, 4000 + s * 61, nr);
        if (e > 0) a++;
        else if (e < 0) b++;
      }
      alle++;
      mit += a > b;
    }
  assert.ok(mit / alle > 0.55 && mit / alle < 0.95, `${mit} von ${alle}`);
});
test("Gründe stimmen: bessere Karten gibt es wirklich noch, unwahrscheinlich heißt unwahrscheinlich", () => {
  const n = {};
  jedeLage((lage, _a, _b, { ort, grund }) => {
    const N = lage.ich.platz.length,
      i = R.frei(lage.ich)[0],
      b = i < N ? bessere(lage, i) : null,
      art = grund.replace(/\d+|\b(E|Z|H|T|ZT|HT|M)\b/g, "#");
    n[art] = (n[art] ?? 0) + 1;
    if (/hebst du für eine bessere|frei für eine bessere/.test(grund)) assert.ok(b.p >= 0.3 && b.karten.length && ort !== i, grund);
    if (/Keine Karte, die noch kommt/.test(grund)) assert.equal(b.karten.length, 0);
    if (/wahrscheinlich nicht mehr/.test(grund)) assert.ok(b.karten.length && b.p <= 0.35);
    const nur = grund.match(/^Besser pass(?:en|t) dort nur noch (.+), und die/);
    if (nur) assert.ok(b.p < 0.7 && String(nur[1].match(/\d/g)) === String(b.karten));
    if (/schadet sie kaum|wert und schadet kaum/.test(grund)) assert.ok(ort >= N - 2 && ort < N);
    if (/kleine Unterschiede/.test(grund)) assert.ok(i >= N - 2);
    // ist die Karte für die wichtigste Kiste die beste, die noch kommt, wird sie nicht weggeworfen
    if (i < N - 2 && !b.karten.length && !/günstigste/.test(grund)) assert.equal(ort, i, grund);
  });
  if (process.env.ZAHLEN) console.log(n);
});
test("Tipptexte: kurz, wahr, und ein Schiff ohne Zahl bleibt eins", () => {
  jedeLage((lage, a, b) => {
    for (const { text } of [a, b]) {
      assert.doesNotMatch(text, /[*—–!<>]|undefined|NaN/, text);
      assert.ok(text.length <= 150 && text.split(/[.?] /).length <= 2, text);
      const zahlen = [...text.replace(/zwischen .+? und .+?\./g, "").matchAll(/\d+(?:\u202f\d{3})*/g)].map((m) => Number(m[0].replace(/\D/g, "")));
      if (!lage.nummer) assert.ok(!zahlen.includes(lage.ziel), text);
      const bojen = text.match(/Schiff liegt zwischen (.+) und (.+)\.$/);
      if (bojen) {
        const [u, v] = bojen.slice(1).map((x) => Number(x.replace(/\D/g, "")));
        assert.ok(u <= lage.ziel && lage.ziel < v);
      }
    }
  });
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
