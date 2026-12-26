import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import { nacht, neueLage, spiegele } from "./erzeuger.js";
import { alleFiguren, bits, gehtNoch, guterWurf, spiele, wuerfe } from "./loeser.js";
import { NAECHTE } from "./naechte.js";
import {
  NAH, abstand, alleIgel, drin, fertig, figur, grundText, imNetz, keinViereck, neuePartie, ordne, pfeil, pruefe, schritte, wirf,
} from "./regeln.js";
import { rutsche } from "./rutschen.js";
import { rat, tippGruppe, tippPfosten } from "./tipps.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
const ZUFALL = LEVEL.find((l) => l.zufall).wuerfel,
  NACHT = NAECHTE.map((z) => nacht(z, ZUFALL));
/** Um die Schnur ist Platz: Kein Tier wird von ihr berührt, weder innen noch außen */
function schnurFrei(pa, e) {
  assert.deepEqual([e.rand, e.knapp], [[], []]);
  for (const n of e.nummern) assert.ok(abstand(e.ecken, pa.wuermer[n].ort) >= NAH);
}
function spieleMuster(lage) {
  const pa = neuePartie(lage);
  for (const m of lage.muster) {
    const e = wirf(pa, pa.netze.findIndex((n) => n.art === m.art && n.fang === null), m.ecken);
    assert.equal(e.art, "fang");
    assert.ok(e.nummern.length >= 3); // deutlich etwas im Netz
    schnurFrei(pa, e);
    assert.ok(alleIgel(lage).every((g) => !drin(m.ecken, g) && abstand(m.ecken, g) >= NAH));
  }
  return pa;
}
function lageStimmt(lage) {
  const [X, Y] = lage.feld,
    im = (p) => p[0] >= 0 && p[1] >= 0 && p[0] <= X && p[1] <= Y;
  for (let zug = 0; zug < 2; zug++) {
    // vor und nach dem Weiterziehen: im Feld, keine zwei am selben Ort, nie auf einem Igel
    const orte = lage.wuermer.map(([x, y, s = 0]) => (zug && lage.pfeile ? [x + lage.pfeile[s][0][0], y + lage.pfeile[s][0][1]] : [x, y]));
    assert.ok(orte.every(im));
    assert.equal(new Set(orte.map(String)).size, orte.length);
    assert.ok(!alleIgel(lage).some((g) => orte.some((o) => String(o) === String(g))));
  }
  for (const l of lage.pfeile ?? []) assert.deepEqual([l[0][0] + l[1][0], l[0][1] + l[1][1]], [0, 0]);
}

test("jedes feste Level: das Muster fängt alle, das Ziel liegt darunter", () => {
  for (const { id, lage } of FEST) {
    lageStimmt(lage);
    const pa = spieleMuster(lage);
    assert.equal(pa.gefangen, lage.wuermer.length, id);
    assert.ok(fertig(pa) && lage.ziel < lage.wuermer.length && lage.ziel >= lage.wuermer.length * 0.6, id);
  }
});

/** Erreicht nie das Ziel: das beste Spiel mit lauter geraden Netzen, ein einziger Wurf, den Pfeil vergessen. Wer gut hinsieht, schafft es */
function brauchtMathe(lage, name) {
  assert.equal(gehtNoch(neuePartie(lage), true), false, `${name}: gerade Netze reichen`);
  const liste = wuerfe(lage);
  assert.ok(spiele(liste) >= lage.ziel, `${name}: gierig`);
  assert.ok(liste.every((l) => l.every((k) => Math.max(...k.m.map(bits)) < lage.ziel * 0.75)), `${name}: ein Wurf`);
  if (lage.pfeile) assert.ok(spiele(liste, { daneben: true }) < lage.ziel, `${name}: ohne Pfeil`);
}
test("ab Level 2 führt kein Weg nur mit geraden Netzen zum Ziel, auch kein leerer Wurf zwischendurch", () => {
  assert.ok(gehtNoch(neuePartie(FEST[0].lage), true)); // Level 1 ist gerade gemeint
  for (const { id, lage } of FEST.slice(1)) brauchtMathe(lage, id);
});

test("Neue Nacht: jede Lage im Vorrat ist schaffbar, gerade Netze reichen nicht", () => {
  assert.ok(NAECHTE.length >= 30 && new Set(NAECHTE).size === NAECHTE.length);
  NACHT.forEach((lage, i) => {
    for (const l of [lage, spiegele(lage, true, true)]) {
      lageStimmt(l);
      assert.equal(spieleMuster(l).gefangen, l.wuermer.length);
    }
    brauchtMathe(lage, `Nacht ${i}`);
    assert.ok(lage.ziel <= lage.wuermer.length - 2 && lage.versteckt.length === 2);
  });
  for (let saat = 1; saat <= 200; saat++) {
    const l = neueLage(saat * 7919, ZUFALL);
    lageStimmt(l);
    assert.equal(spieleMuster(l).gefangen, l.wuermer.length);
  }
  assert.deepEqual(neueLage(5, ZUFALL), neueLage(5, ZUFALL));
});

test("Figuren erkennen, auch schräg, in jeder Reihenfolge der Pfosten", () => {
  const F = {
    quadrat: [[1, 0], [4, 1], [3, 4], [0, 3]], rechteck: [[1, 0], [5, 2], [4, 4], [0, 2]], raute: [[0, 0], [3, 1], [4, 4], [1, 3]],
    parallelogramm: [[0, 0], [3, 1], [4, 3], [1, 2]], drachen: [[2, 0], [4, 3], [2, 4], [0, 3]], trapez: [[0, 0], [4, 2], [3, 3], [1, 2]],
  };
  for (const [art, e] of Object.entries(F)) for (const r of [[0, 1, 2, 3], [2, 0, 3, 1],
    [3, 2, 1, 0]]) assert.equal(figur(ordne(r.map((i) => e[i]))), art);
  const passt = (e) => Object.keys(F).filter((a) => !pruefe(a, ordne(e)));
  assert.deepEqual(passt(F.quadrat), ["quadrat", "rechteck", "raute", "parallelogramm", "drachen", "trapez"]);
  assert.deepEqual(passt(F.raute), ["raute", "parallelogramm", "drachen", "trapez"]);
  assert.deepEqual(passt(F.rechteck), ["rechteck", "parallelogramm", "trapez"]);
  assert.deepEqual(passt([[0, 0], [5, 0], [8, 4], [3, 4]]), ["raute", "parallelogramm", "drachen", "trapez"]); // 5 = Diagonale im 3-4-Kasten
  assert.equal(figur(ordne([[0, 0], [4, 1], [3, 4], [1, 2]])), null);
});

test("Gefangen ist nur, was wirklich im Netz liegt", () => {
  const lage = { feld: [6, 6], netze: ["quadrat", "raute"], ziel: 1, wuermer: [[2, 2], [4, 2], [2, 0], [0, 0], [6, 6]], igel: [[4, 1], [6, 2]] },
    pa = neuePartie(lage), e = wirf(pa, 0, [[0, 0], [4, 0], [4, 4], [0, 4]]); // Igel bei (4|1) liegt auf dem Rand
  assert.deepEqual([e.art, e.nummern, e.rand, pa.faden], ["fang", [0], [1, 2, 3], 3]);
  assert.ok(pa.wuermer.slice(1).every((w) => !w.weg));
  // schräge Schnur mitten durch einen Gitterpunkt
  const r = wirf(pa, 1, [[3, 1], [5, 3], [3, 5], [1, 3]]);
  assert.deepEqual([r.art, r.nummern, r.rand], ["fang", [], [1]]);
});

test("Neben der Schnur: gefangene Tiere rücken hinein, freie hinaus, bis die Schnur keinen Körper mehr schneidet", () => {
  const w = wuerfel(21), KOERPER = [[0.24, 0.37], [0.35, 0.37]];
  let alle = 0, sauber = 0;
  for (const { lage } of [FEST[2], FEST[3], FEST[6], FEST[8]]) for (const l of Object.values(alleFiguren(lage.feld, lage.netze))) for (let n = 0; n < 25; n++) {
    const pa = neuePartie(lage), ecken = w.wahl(l), tiere = pa.wuermer.map((v) => ({ ...v, innen: imNetz(ecken, v.ort) })),
      neu = new Map(rutsche(ecken, tiere, lage.igel).map((r) => [r.nr, r]));
    for (const t of tiere) {
      const { ort, gross } = neu.get(t.nr) ?? { ort: t.ort, gross: 1 };
      assert.equal(drin(ecken, ort), t.innen ? 2 : 0); // nie auf der falschen Seite, nie auf der Schnur
      assert.ok(Math.hypot(ort[0] - t.ort[0], ort[1] - t.ort[1]) < 0.62);
      if (abstand(ecken, t.ort) >= NAH) assert.ok(!neu.has(t.nr)); // wer Platz hat, bleibt sitzen
      const [b, h] = KOERPER[t.s].map((z) => z * gross);
      alle++;
      if (Array.from({ length: 24 }, (_, i) => [ort[0] + b * Math.cos((i * Math.PI) / 12), ort[1] + h * Math.sin((i * Math.PI) / 12)])
        .every((p) => drin(ecken, p) === (t.innen ? 2 : 0))) sauber++;
    }
  }
  assert.ok(sauber / alle > 0.99, `${sauber} von ${alle}`);
});

test("Rand, Gerade, Delle", () => {
  const e = ordne([[0, 0], [4, 0], [4, 4], [0, 4]]);
  assert.deepEqual([[2, 2], [4, 2], [0, 0], [5, 2]].map((p) => drin(e, p)), [2, 1, 1, 0]);
  assert.deepEqual([[2, 2], [4, 2], [0, 0]].map((p) => imNetz(e, p)), [true, false, false]);
  assert.equal(keinViereck([[0, 0], [1, 1], [2, 2], [0, 3]]).art, "reihe");
  assert.deepEqual(keinViereck([[0, 0], [4, 0], [2, 1], [2, 5]]), { art: "innen", punkte: [[2, 1]] });
  assert.equal(keinViereck([[0, 0], [1, 1]]).art, "zuwenig");
});

test("Der genannte Grund ist wahr", () => {
  const w = wuerfel(3), D = (e, [a, b]) => [e[b][0] - e[a][0], e[b][1] - e[a][1]];
  let n = 0;
  while (n < 3000) {
    const p = Array.from({ length: 4 }, () => [w.ganz(0, 6), w.ganz(0, 6)]);
    if (keinViereck(p)) continue;
    n++;
    const e = ordne(p);
    for (const art of ["quadrat", "rechteck", "raute", "parallelogramm", "drachen", "trapez"]) {
      const g = pruefe(art, e);
      if (!g) continue;
      const [u, v] = g.seiten.map((s) => D(e, s));
      if (g.art === "laenge") assert.notEqual(u[0] ** 2 + u[1] ** 2, v[0] ** 2 + v[1] ** 2);
      if (g.art === "parallel") assert.notEqual(u[0] * v[1], u[1] * v[0]);
      if (g.art === "winkel") assert.notEqual(u[0] * v[0] + u[1] * v[1], 0);
      assert.ok(!/[—–*]|undefined/.test(grundText(g, e)));
    }
  }
  assert.equal(schritte([-3, 1]), "3 nach links und 1 nach oben");
});

test("Ein Wurf: Faden, Igel, Weiterziehen", () => {
  const lage = { feld: [6, 6], netze: ["quadrat", "rechteck"], ziel: 1, wuermer: [[1, 2], [5, 5]], igel: [[5, 1]], pfeile: [[[1, 0], [-1, 0]]] };
  const pa = neuePartie(lage);
  assert.equal(wirf(pa, 0, [[0, 0], [1, 1], [2, 2], [3, 3]]).art, "kein");
  assert.equal(pa.faden, 3);
  assert.equal(wirf(pa, 0, [[0, 0], [2, 0], [2, 1], [0, 1]]).art, "form");
  assert.deepEqual([pa.faden, pa.zug, pa.wuermer[0].ort], [2, 0, [1, 2]]); // der Schwarm bleibt sitzen
  const i = wirf(pa, 0, [[4, 0], [6, 0], [6, 2], [4, 2]]);
  assert.deepEqual([i.art, pa.faden, pa.netze[0].fang], ["igel", 1, null]);
  const f = wirf(pa, 0, [[1, 1], [3, 1], [3, 3], [1, 3]]); // nach (2|2) fliegt das Würmchen von (1|2)
  assert.deepEqual([f.art, f.nummern, pa.zug, pfeil(pa)], ["fang", [0], 1, [-1, 0]]);
  assert.equal(wirf(pa, 0, [[1, 1], [3, 1], [3, 3], [1, 3]]).art, "kein"); // jedes Netz nur einmal
  assert.equal(wirf(pa, 1, [[0, 0], [1, 0], [1, 1], [0, 1]]).nummern.length, 0);
  assert.ok(fertig(pa));
});

test("Texte: kurz, ohne Gedankenstriche und Sternchen, ids eindeutig", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(LEVEL.at(-1).zufall);
  for (const l of FEST) assert.ok(l.text.includes(`mindestens ${l.lage.ziel}`), l.id);
  for (const l of LEVEL)
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 115 && !/[—–*]/.test(t), `${l.id}: ${t.length} ${t}`);
});

test("Drachen: Der Grund meint die richtige Achse, egal welcher Pfosten zuerst stand", () => {
  const f = [[2, 0], [5, 3], [2, 5], [0, 3]]; // Spitzen (2|0) und (2|5), die Ecke (5|3) gehört nach (4|3)
  for (let i = 0; i < 4; i++) {
    const e = ordne([0, 1, 2, 3].map((j) => f[(i + j) % 4])), g = pruefe("drachen", e);
    assert.ok(["2,0", "2,5"].includes(String(e[g.seiten[0][0]])), `ab Pfosten ${i}`);
  }
});

test("gehtNoch sagt die Wahrheit", () => {
  const l4 = FEST[3].lage, pa = neuePartie(l4), leer = [[8, 6], [9, 6], [9, 7], [8, 7]];
  for (const i of [0, 1, 2]) wirf(pa, i, leer);
  assert.equal(gehtNoch(pa), false); // zwei Netze fangen keine 13
  assert.equal(rat(pa).art, "verloren");
  const gut = neuePartie(l4);
  for (const m of l4.muster.slice(0, 3)) wirf(gut, gut.netze.findIndex((n) => n.art === m.art), m.ecken);
  assert.ok(gehtNoch(gut));
});

test("gehtNoch gegen eine Suche ohne Abkürzungen", () => {
  const w = wuerfel(11);
  for (const { lage } of [FEST[1], FEST[4], FEST[2]]) {
    const liste = wuerfe(lage);
    for (let n = 0; n < 6; n++) {
      const pa = neuePartie(lage), nr = w.ganz(0, 2), k = w.wahl(liste[nr]);
      wirf(pa, nr, k.ecken);
      const weg = pa.wuermer.reduce((b, v) => b | (v.weg ? 1 << v.nr : 0), 0), offen = [0, 1, 2].filter((i) => i !== nr);
      const masken = (i, z) => [...new Set(liste[i].map((q) => q.m[z % 2] & ~weg))];
      const best = Math.max(...[offen, [...offen].reverse()].map(([a, b]) => {
        const zweite = masken(b, 2);
        return Math.max(...masken(a, 1).map((p) => Math.max(...zweite.map((q) => bits(p | q)))));
      }));
      assert.equal(gehtNoch(pa), pa.gefangen + best >= lage.ziel);
    }
  }
});

test("Tippstufen: jeder Rat führt zu einem Stand, der noch zu gewinnen ist, und verrät nur zwei Pfosten", () => {
  const w = wuerfel(8), lagen = [...FEST.map((l) => l.lage), ...NACHT.slice(0, 10)];
  let langsam = 0, zahl = 0;
  for (const lage of lagen) {
    const alle = wuerfe(lage);
    // Wer nur den Tipps folgt, gewinnt
    const brav = neuePartie(lage);
    for (let n = 0; brav.gefangen < lage.ziel; n++) {
      const g = guterWurf(brav);
      assert.ok(g && n < lage.netze.length);
      const e = wirf(brav, g.nr, g.ecken);
      assert.equal(e.art, "fang");
      schnurFrei(brav, e);
      assert.ok(gehtNoch(brav));
    }
    assert.equal(rat(brav).art, "fertig");
    // Nach zufälligen Würfen und Fehlwürfen
    for (let n = 0; n < 6; n++) {
      const pa = neuePartie(lage);
      while (!fertig(pa) && pa.gefangen < lage.ziel) {
        const offen = pa.netze.flatMap((x, i) => (x.fang === null ? [i] : [])), hand = w.wahl([-1, ...offen]), t0 = performance.now(),
          t = rat(pa, hand);
        langsam = Math.max(langsam, performance.now() - t0);
        zahl++;
        const texte = [tippGruppe(pa, t), tippPfosten(pa, t)];
        assert.ok(!texte.some((x) => x.includes("Pfosten weg")) && (t.art !== "verloren" || tippGruppe(pa, t, true).includes("Pfosten weg")));
        for (const x of texte) assert.ok(!/[—–*]|undefined/.test(x) && x.replace(/<[^>]*>/g, "").length <= 150, x);
        if (t.art === "verloren") {
          assert.ok(!gehtNoch(pa));
          break;
        }
        if (t.art === "wurf") {
          const g = guterWurf(pa, hand), danach = structuredClone(pa), e = wirf(danach, g.nr, g.ecken);
          assert.deepEqual([e.art, e.nummern, g.nr], ["fang", t.nummern, t.nr]);
          assert.ok(gehtNoch(danach));
          assert.equal(t.pfosten.length, 2);
          assert.ok(t.pfosten.every((p) => g.ecken.some((q) => String(p) === String(q))));
          assert.equal(texte[1].match(/\(\d\|\d\)/g).length, 2); // die anderen beiden Ecken stehen nirgends
          assert.ok(!/\(\d\|\d\)/.test(texte[0]));
        }
        const nr = w.wahl(offen);
        if (alle[nr].length) wirf(pa, nr, w.wahl(alle[nr]).ecken);
        else break;
      }
    }
  }
  assert.ok(zahl > 100);
  assert.ok(langsam < 1000, `${langsam.toFixed(0)} ms`);
});

test("Level 1: Der Tipp nennt Ecken gerader Netze", () => {
  for (const wahl of [-1, 0, 1]) {
    const pa = neuePartie(FEST[0].lage);
    for (let g; (g = pa.gefangen < pa.lage.ziel && guterWurf(pa, pa.zug ? -1 : wahl)); wirf(pa, g.nr, g.ecken))
      assert.ok(g.ecken.every((p, i) => p[0] === g.ecken[(i + 1) % 4][0] || p[1] === g.ecken[(i + 1) % 4][1]), JSON.stringify(g));
  }
});
