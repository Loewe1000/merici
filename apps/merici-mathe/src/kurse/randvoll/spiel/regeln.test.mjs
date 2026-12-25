// npx tsx --test src/kurse/randvoll/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { satz, verloren } from "./worte.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);

/** Gedachte Kinder ohne die Mathematik */
const OHNE = {
  raet: (q, w) => ({ krug: w.ganz(0, q.kruege.length - 1) }),
  stopft: (q) => ({ krug: q.kruege.reduce((b, k, i) => (k.inhalt.length > q.kruege[b].inhalt.length ? i : b), 0) }),
  leerster: (q) => ({ krug: q.kruege.reduce((b, k, i) => (k.inhalt.length < q.kruege[b].inhalt.length ? i : b), 0) }),
  /** Zähler plus Zähler, Nenner plus Nenner */
  falsch(q) {
    const k = R.dran(q),
      v = q.kruege.map((x) => x.inhalt.reduce((s, y) => s + y.z, k.z) / x.inhalt.reduce((s, y) => s + y.n, k.n));
    return { krug: v.indexOf(Math.max(...v)) };
  },
};
function quote(level, kind, n = 60) {
  let siege = 0;
  for (let s = 0; s < n; s++) {
    const q = R.neuePartie(level), w = wuerfel(s * 11 + 3);
    while (R.stand(q) === "laeuft") {
      const z = kind(q, w);
      R.spieleZug(q, R.dran(q) ? z : { ...z, vomHaken: true });
    }
    if (R.stand(q) === "gewonnen") siege++;
  }
  return siege / n;
}
function spielePlan(level) {
  const q = R.neuePartie(level);
  while (R.stand(q) === "laeuft") R.spieleZug(q, R.plane(q, { tiefe: q.sicht + 1, breite: 60 }).zuege[0]);
  return q;
}

test("jedes feste Level ist schaffbar, auch nur mit den sichtbaren Kellen", () => {
  for (const l of FEST) {
    const best = R.bestwert(l);
    assert.ok(best && best <= l.folge.length - 2, `${l.id}: ${best}`);
    assert.equal(R.stand(spielePlan(l)), "gewonnen", l.id);
  }
});
test("der Bestwert ist mit dem Plan des Lösers erreichbar oder besser als er", () => {
  for (const l of FEST) assert.ok(R.plane(R.neuePartie(l)).kellen >= R.bestwert(l), l.id);
});
test("ohne Mathematik klappt es fast nie, mit Rechnen meistens", () => {
  FEST.forEach((l, i) => {
    for (const [name, kind] of Object.entries(OHNE)) assert.ok(quote(l, kind) <= 0.15, `${l.id} ${name}`);
    assert.ok(R.rechnerQuote(l, 80) >= [0.85, 0.7, 0.45][Math.floor(i / 3)], `${l.id} rechnet ${R.rechnerQuote(l, 80)}`);
  });
});
/** Rechnet nur, wenn alle angeschriebenen Nenner zur Kelle passen, sonst schätzt es auf ±0,3 Liter */
function nurGleiche(q, w, modus) {
  const alle = q.kruege.map((_, i) => i), nenner = (k) => (k.dezimal ? 10 : k.n),
    urteil = (krug, k) => {
      const a = R.anschrieb(krug.inhalt, modus), x = R.fuellung(krug) + k.w,
        da = a.summe ? [R.hauptnenner(krug.inhalt)] : a.glieder.map((g) => (g.length > 1 ? R.hauptnenner(g) : nenner(g[0])));
      if (da.every((n) => n === nenner(k))) return Math.sign(x - krug.fasst);
      return x + (w.zahl() + w.zahl() - 1) * 36 > krug.fasst ? 1 : -1;
    },
    k = R.dran(q), wie = (v, x) => alle.filter((i) => urteil(q.kruege[i], v) === x);
  if (q.haken) {
    const i = wie(q.haken, 0)[0];
    if (i !== undefined || !k) return { krug: i ?? w.wahl(wie(q.haken, -1).concat(alle)), vomHaken: true };
  }
  const genau = wie(k, 0), geht = wie(k, -1);
  if (genau.length || geht.length) return { krug: genau[0] ?? w.wahl(geht) };
  return R.hakenFrei(q) ? { haken: true } : { krug: w.wahl(alle) };
}
test("ab Vier Krüge reicht es nicht, nur mit gleichen Nennern zu rechnen", () => {
  for (const l of FEST.slice(4)) assert.ok(quote(l, (q, w) => nurGleiche(q, w, l.summe), 100) <= 0.3, l.id);
});
test("kein Krug bleibt für immer blockiert, das Ende kommt spätestens drei Züge nach dem Kippen", () => {
  for (const l of FEST) {
    const klein = Math.min(...l.folge.map((k) => R.kelle(k).w));
    if (l.id !== "krug-9") assert.equal(klein, R.GANZ / R.hauptnenner(l.folge.map(R.kelle)), l.id);
    for (let s = 0; s < 12; s++) {
      const q = R.neuePartie(l), w = wuerfel(s * 5 + 2);
      let aus = false;
      while (!aus && R.stand(q) === "laeuft") R.spieleZug(q, R.rechnerZug(q, w)), (aus = R.pruefeZiel(q));
      if (R.stand(q) === "gewonnen") assert.equal(q.tot, 0);
      else {
        assert.ok(q.tot > 0 && q.zuege.length - q.tot <= 3, l.id);
        assert.match(verloren(q).join(" "), /Zu schaffen war es, bis/);
      }
    }
  }
});
test("Anschrieb auf dem Krug", () => {
  const k = ["1/2", "1/6", "1/12"].map(R.kelle), form = (l, m) => R.anschrieb(l, m).glieder.map((g) => g.length).join();
  assert.equal(form(k), "2,1");
  assert.equal(R.anschrieb(k).summe, true);
  assert.equal(R.anschrieb(k, "spaeter").summe, false);
  assert.equal(form(k, "nie"), "1,1,1");
  const e = R.neuePartie({ kruege: [1], folge: ["0,7", "0,2", "1/5"], ziel: 1 });
  R.giesse(e, 0);
  assert.match(satz.gegossen(R.giesse(e, 0)), /0,9/);
  assert.match(satz.ueber(R.giesse(e, 0)), /ist .* zu viel/);
});
test("50 Zufallsabende sind schaffbar und nicht geschenkt", () => {
  for (let s = 1; s <= 50; s++) {
    const l = R.zufallsabend(s * 97);
    assert.equal(R.plane(R.neuePartie(l), { breite: 60 }).geschafft, true, String(s));
    assert.ok(quote(l, OHNE.raet, 20) <= 0.2);
  }
  assert.deepEqual(R.zufallsabend(5), R.zufallsabend(5));
  for (let s = 0; s < 12; s++) assert.notEqual(R.zufallsabend(s, 2).art, 2);
});
test("genau voll, zu viel, Haken und Ende", () => {
  const q = R.neuePartie({ kruege: [1, "3/4"], folge: ["1/2", "0,5", "3/4", "1/3", "5/6", "1/4"], ziel: 3, haken: true });
  assert.equal(R.giesse(q, 0).art, "passt");
  assert.equal(R.giesse(q, 0).art, "voll");
  assert.equal(q.kruege[0].inhalt.length, 0);
  assert.equal(R.giesse(q, 1).art, "voll");
  assert.equal(R.giesse(q, 0, true), null); // Haken leer
  assert.equal(R.haenge(q), true);
  assert.equal(R.haenge(q), false); // schon besetzt
  assert.equal(R.rest(q), 3);
  assert.equal(R.giesse(q, 0).art, "passt");
  const e = R.giesse(q, 0, true);
  assert.deepEqual([e.art, e.summe - e.fasst, q.kaputt], ["ueber", 20, 1]);
  assert.equal(R.stand(q), "verloren"); // 1/4 allein füllt nichts mehr
  assert.equal(q.voll, 2);
});
test("Rechnen in Bruchteilen geht auf", () => {
  for (const t of Object.values(R.VORRAT).flatMap((v) => Object.keys(v))) assert.ok(Number.isInteger(R.kelle(t).w), t);
  const k = ["1/2", "1/3", "1/4"].map(R.kelle);
  assert.equal(R.hauptnenner(k), 12);
  assert.deepEqual(R.alsBruch(R.summe(k), 12), { z: 13, n: 12 });
  assert.deepEqual(R.gekuerzt(90), { z: 3, n: 4 });
  assert.equal(R.kelle("0,4").w, R.kelle("2/5").w);
});
test("Texte: kurz, ohne Gedankenstriche und Sternchen, ids eindeutig", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, l.neu ?? ""]) assert.ok(!/[—–*]/.test(t) && t.length <= 125, `${t.length}: ${t}`);
    assert.ok(l.text.length <= 110 && l.tipp.length <= 110, l.id);
    if (!l.zufall) assert.ok(l.text.includes(String(l.ziel)) && l.text.includes(String(l.folge.length)), l.id);
  }
  const e = R.giesse(R.neuePartie({ kruege: ["3/4"], folge: ["7/8"], ziel: 1 }), 0);
  assert.match(satz.ueber(e), /passen, .* zu viel/);
});
