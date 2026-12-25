import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import { alleFiguren, gehtNoch, spiele, wuerfe } from "./loeser.js";
import { alleIgel, drin, erzeuge, fertig, figur, grundText, keinViereck, neuePartie, ordne, pfeil, pruefe, schritte, spieleGerade,
  wirf } from "./regeln.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
function spieleMuster(lage) {
  const pa = neuePartie(lage);
  for (const m of lage.muster) {
    const e = wirf(pa, pa.netze.findIndex((n) => n.art === m.art && n.fang === null), m.ecken);
    assert.equal(e.art, "fang");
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
    assert.ok(fertig(pa) && lage.ziel < lage.wuermer.length && lage.ziel >= lage.wuermer.length * 0.5, id);
  }
});

test("nur gerade Vierecke, oder den Pfeil vergessen: das Ziel bleibt fern", () => {
  for (const { id, lage } of FEST.slice(1)) {
    assert.ok(spieleGerade(lage) < lage.ziel, `${id}: gerade ${spieleGerade(lage)}`);
    const liste = wuerfe(lage, alleFiguren(lage.feld, lage.netze));
    assert.ok(spiele(liste) >= lage.ziel, `${id}: gierig`);
    if (lage.pfeile) assert.ok(spiele(liste, { daneben: true }) < lage.ziel, `${id}: ohne Pfeil`);
  }
});

test("Zufallslagen: 60 Saaten schaffbar, gerade Vierecke reichen nicht", () => {
  const v = LEVEL.find((l) => l.zufall).wuerfel;
  for (let saat = 1; saat <= 60; saat++) {
    const lage = erzeuge(saat * 7919, v);
    lageStimmt(lage);
    assert.equal(lage.versteckt.length, v.versteckt);
    assert.equal(spieleMuster(lage).gefangen, lage.wuermer.length);
    assert.ok(spieleGerade(lage) < lage.ziel, `Saat ${saat}`);
  }
  assert.deepEqual(erzeuge(5, v), erzeuge(5, v));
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

test("Rand, Gerade, Delle", () => {
  const e = ordne([[0, 0], [4, 0], [4, 4], [0, 4]]);
  assert.deepEqual([[2, 2], [4, 2], [0, 0], [5, 2]].map((p) => drin(e, p)), [2, 1, 1, 0]);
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
  const lage = { feld: [6, 6], netze: ["quadrat", "rechteck"], ziel: 1, wuermer: [[1, 1], [5, 5]], igel: [[4, 1]], pfeile: [[[1, 0], [-1, 0]]] };
  const pa = neuePartie(lage);
  assert.equal(wirf(pa, 0, [[0, 0], [1, 1], [2, 2], [3, 3]]).art, "kein");
  assert.equal(pa.faden, 3);
  assert.equal(wirf(pa, 0, [[0, 0], [2, 0], [2, 1], [0, 1]]).art, "form");
  assert.deepEqual([pa.faden, pa.zug, pa.wuermer[0].ort], [2, 0, [1, 1]]); // der Schwarm bleibt sitzen
  const i = wirf(pa, 0, [[4, 0], [6, 0], [6, 2], [4, 2]]);
  assert.deepEqual([i.art, i.rand, pa.faden, pa.netze[0].fang], ["igel", true, 1, null]);
  const f = wirf(pa, 0, [[2, 1], [3, 1], [3, 2], [2, 2]]); // dort landet das Würmchen von (1|1)
  assert.deepEqual([f.art, f.nummern, pa.zug, pfeil(pa)], ["fang", [0], 1, [-1, 0]]);
  assert.equal(wirf(pa, 0, [[2, 1], [3, 1], [3, 2], [2, 2]]).art, "kein"); // jedes Netz nur einmal
  assert.equal(wirf(pa, 1, [[0, 0], [1, 0], [1, 1], [0, 1]]).nummern.length, 0);
  assert.ok(fertig(pa));
});

test("Texte: kurz, ohne Gedankenstriche und Sternchen, ids eindeutig", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(LEVEL.at(-1).zufall);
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

test("Kein Ziel mit einem einzigen Wurf, und gehtNoch sagt die Wahrheit", () => {
  for (const { id, lage } of FEST) {
    const w = wuerfe(lage), bits = (n) => n.toString(2).replaceAll("0", "").length;
    assert.ok(w.every((l) => l.every((k) => bits(k.m[0]) < lage.ziel)), id);
  }
  const l4 = FEST[3].lage, pa = neuePartie(l4), leer = [[8, 3], [9, 3], [9, 4], [8, 4]];
  for (const i of [0, 1, 2]) wirf(pa, i, leer);
  assert.equal(gehtNoch(pa), false); // höchstens 6 und 6 bei Ziel 13
  const gut = neuePartie(l4);
  for (const m of l4.muster.slice(0, 3)) wirf(gut, gut.netze.findIndex((n) => n.art === m.art), m.ecken);
  assert.ok(gehtNoch(gut));
});
