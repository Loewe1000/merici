import assert from "node:assert/strict";
import test from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { blattForm, skizzenWinkel, startForm, vieleck } from "./form.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";

const level = KAPITEL.flatMap((k) => k.level),
  duelle = level.filter((l) => !l.allein && !l.zufall),
  raetsel = level.filter((l) => l.allein),
  zufall = level.at(-1);
const quote = (lage, kind, n = 120) => {
  let s = 0;
  for (let i = 0; i < n; i++) s += R.spiele(typeof lage === "function" ? lage(i) : lage, R.KINDER[kind], i * 7 + 1).wer === "ich";
  return Math.round((s / n) * 100);
};
const ARTEN = ["dreieck", "rechteck", "gleichseitig", "gleichschenklig", "raute", "parallelogramm", "drachen", "trapez", "viereck"];

test("Leveldaten", () => {
  assert.equal(KAPITEL.length, 3);
  assert.equal(level.length, 10);
  assert.equal(new Set(level.map((l) => l.id)).size, 10);
  assert.ok(zufall.zufall && zufall.id === "voll-zufall");
  for (const l of level) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, l.karte ?? ""]) {
      assert.ok(t.length <= 115, `${l.id}: ${t.length} Zeichen`);
      assert.ok(!/[—*]| – /.test(t), t);
    }
    for (const t of [...(l.teile ?? []), ...(l.bild ?? [])]) assert.equal(t.w.reduce((a, b) => a + b), t.w.length === 3 ? 180 : 360, l.id);
  }
});

test("Teile: Winkelsumme, Symmetrie und Rechenweg stimmen", () => {
  const z = wuerfel(3);
  for (const art of ARTEN)
    for (let i = 0; i < 200; i++) {
      const t = R.erzeugeTeil(z, [art], i % 2 ? 5 : 10),
        { w } = t;
      assert.equal(w.reduce((a, b) => a + b), w.length === 3 ? 180 : 360);
      assert.ok(Math.min(...w) >= R.KLEINSTER, art + w);
      if (["raute", "parallelogramm"].includes(art)) assert.ok(w[0] === w[2] && w[1] === w[3] && w[0] + w[1] === 180);
      if (art === "drachen") assert.equal(w[1], w[3]);
      if (art === "trapez") assert.ok(w[0] === w[1] && w[2] === w[3] && w[1] + w[2] === 180);
      w.forEach((x, e) => {
        const r = R.rechnung(t, e);
        if (t.zeigt.includes(e)) return assert.equal(r, null);
        if (r.gleich) assert.ok(t.zeigt.some((k) => w[k] === x));
        else assert.equal((r.von - r.minus.reduce((a, b) => a + b, 0)) / (r.durch ?? 1), x, `${art} ${w} Ecke ${e}`);
      });
    }
});

test("Formen: jede Ecke hat an der Blüte ihren wahren Winkel", () => {
  const z = wuerfel(4),
    winkel = (p, i) => {
      const n = p.length,
        a = Math.atan2(p[(i + 1) % n][1] - p[i][1], p[(i + 1) % n][0] - p[i][0]),
        b = Math.atan2(p[(i + n - 1) % n][1] - p[i][1], p[(i + n - 1) % n][0] - p[i][0]);
      return (((b - a) * 180) / Math.PI + 720) % 360;
    };
  for (const art of ARTEN)
    for (let i = 0; i < 200; i++) {
      const t = R.erzeugeTeil(z, [art], 5);
      for (const w of [t.w, skizzenWinkel(t)]) vieleck(art, w).forEach((_, k, p) => assert.ok(Math.abs(winkel(p, k) - w[k]) < 1e-6, `${art} ${w}`));
      t.w.forEach((x, e) => {
        const p = blattForm(art, t.w, e);
        assert.ok(Math.abs(winkel(p, 0) - x) < 1e-6 && Math.abs(p[1][1]) < 1e-9 && p[1][0] > 0);
        assert.ok(p.every((q) => Math.hypot(...q) <= 1 + 1e-9));
      });
      // spitz bleibt spitz, stumpf bleibt stumpf
      skizzenWinkel(t).forEach((s, k) => assert.ok(t.w[k] > 90 ? s > 90 : s <= 90.001 || art === "drachen", `${art} ${t.w} ${skizzenWinkel(t)}`));
    }
  for (let w = 30; w <= 120; w += 5) assert.ok(Math.abs(winkel(startForm(w), 0) - w) < 1e-6);
});

test("Zugregeln: voll, liegt, welkt, klemmt", () => {
  assert.deepEqual([[80, 80], [80, 50], [80, 60], [80, 90]].map(([f, w]) => R.folge(f, w)), ["zu", "liegt", "welkt", "klemmt"]);
  const lage = { frei: [80, 120, 200],
    teile: [R.teil("dreieck", [40, 80, 60], [0, 2]), R.teil("dreieck", [100, 30, 50], [1, 2]), R.teil("dreieck", [100, 50, 30], [1, 2])],
      allein: 9, saat: 1 };
  let p = R.neuePartie(lage);
  assert.equal(R.lege(p, "ich", 0, 1, 0).art, "zu");
  assert.equal(p.punkte.ich, 1);
  assert.equal(p.auslage[0], null);
  p = R.neuePartie(lage);
  const k = R.lege(p, "ich", 1, 0, 0);
  assert.equal(k.art, "klemmt");
  assert.ok(p.auslage[1].zeigt.includes(0) && p.blueten[0].frei === 80 && p.gebraucht === 1);
  p = R.neuePartie(lage);
  const n = p.blueten[0].blaetter.length;
  assert.equal(R.lege(p, "ich", 0, 2, 0).art, "welkt");
  assert.ok(p.blueten[0].frei === 80 && p.blueten[0].blaetter.length === n);
});

test("Erstes Level: das blaue Dreieck macht die erste Blüte voll", () => {
  const p = R.neuePartie(level[0]);
  assert.equal(p.auslage[0].w[1], p.blueten[0].frei);
  assert.ok(!p.auslage[0].zeigt.includes(1));
});

test("Duelle: Rechnen und Planen gewinnt, Raten und nur Ablesen meist nicht", () => {
  const mindestens = [85, 75, 70, 65, 50, 50], // rechnet ohne Plan
    hoechstens = [50, 30, 35, 35, 12, 12]; // liest nur ab, auch mit der Faustregel „große Lücken groß lassen“
  duelle.forEach((l, i) => {
    assert.ok(quote(l, "plant") >= 95, l.id);
    assert.ok(quote(l, "raet") <= 10, l.id);
    assert.ok(quote(l, "groesster") <= 15, l.id);
    const r = quote(l, "rechnet"),
      g = quote(l, "gedruckt");
    assert.ok(r >= mindestens[i], `${l.id} rechnet ${r}`);
    assert.ok(g <= hoechstens[i], `${l.id} gedruckt ${g}, rechnet ${r}`);
    const s = quote(l, "schlau");
    assert.ok(s <= hoechstens[i], `${l.id} schlau ohne Rechnen ${s}`);
  });
});

test("Neue Teile verraten keinen Schlusszug, das angekündigte Teil kommt wirklich", () => {
  let verraten = 0,
    neue = 0;
  for (const l of [...duelle, zufall])
    for (let s = 1; s <= 40; s++) {
      const p = R.neuePartie(l.zufall ? R.zufallsLage(l, s) : l),
        z = wuerfel(s);
      assert.equal(!!p.naechstes, !!l.voraus);
      while (!R.sieger(p)) {
        if (!R.zuege(p).length) R.tausche(p);
        const m = R.KINDER.plant(p, z);
        R.lege(p, "ich", m.platz, m.ecke, m.b);
        const r = !R.sieger(p) && R.rudisZug(p);
        if (r) R.lege(p, "rudi", r.platz, r.ecke, r.b);
        if (R.sieger(p)) break;
        const kommt = p.naechstes,
          nr = R.fuelleAuf(p);
        if (l.voraus) assert.ok(p.auslage.includes(kommt) && p.naechstes && p.naechstes !== kommt);
        for (const t of nr.map((i) => p.auslage[i]).filter((t) => t !== kommt)) {
          neue++;
          verraten += t.zeigt.some((e) => p.blueten.some((b) => !b.wem && b.frei === t.w[e]));
        }
      }
    }
  assert.ok(neue > 500 && verraten / neue < 0.04, `${verraten} von ${neue}`);
});

test("Rätsel: lösbar, nicht mit weniger Mathematik", () => {
  for (const l of raetsel) {
    const s = R.loese(R.neuePartie(l), l.allein);
    assert.ok(s, l.id);
    const p = R.neuePartie(l);
    for (const z of s) R.lege(p, "ich", z.platz, z.ecke, z.b);
    assert.equal(R.sieger(p), "ich");
    assert.ok(quote(l, "raet") <= 5 && quote(l, "gedruckt") <= 5, l.id);
  }
});

test("Zufall: 60 Saaten gewinnbar, jede Partie endet", () => {
  let schnitt = 0;
  for (let s = 0; s < 60; s++) {
    const lage = R.zufallsLage(zufall, s * 977 + 5);
    let gewonnen = false;
    for (let i = 0; i < 6 && !gewonnen; i++) {
      const e = R.spiele(lage, R.KINDER.plant, i + 1);
      assert.notEqual(e.wer, "aus");
      gewonnen = e.wer === "ich";
      if (!i) schnitt += e.zuege / 60;
    }
    assert.ok(gewonnen, "Saat " + s);
  }
  assert.ok(schnitt > 4 && schnitt < 11, "Züge " + schnitt);
  for (const [kind, von, bis] of [["raet", 0, 10], ["gedruckt", 0, 15], ["schlau", 0, 35], ["rechnet", 55, 100]]) {
    const q = quote((i) => R.zufallsLage(zufall, i * 31 + 3), kind);
    assert.ok(q >= von && q <= bis, `${kind} ${q}`);
  }
});

test("Rückblick nennt einen Zug, nach dem Rudi wirklich schließen konnte", () => {
  let gefunden = 0,
    verloren = 0;
  for (let s = 0; s < 150; s++) {
    const lage = duelle[s % duelle.length],
      p = R.neuePartie(lage),
      z = wuerfel(s),
      verlauf = [];
    const zug = (wer, m) => {
      const vor = R.kopie(p);
      verlauf.push({ vor, zug: R.lege(p, wer, m.platz, m.ecke, m.b) });
    };
    while (!R.sieger(p)) {
      if (!R.zuege(p).length) R.tausche(p);
      zug("ich", R.KINDER.rechnet(p, z));
      if (R.sieger(p)) break;
      const r = R.rudisZug(p);
      if (r) zug("rudi", r);
      if (!R.sieger(p)) R.fuelleAuf(p);
    }
    if (R.sieger(p) !== "rudi") continue;
    verloren++;
    const e = R.entscheidend(verlauf);
    if (!e) continue;
    gefunden++;
    assert.equal(e.rudi.w, verlauf[e.nr + 1].vor.blueten[e.rudi.b].frei);
    assert.ok(e.selbst || e.sichere > 0);
  }
  assert.ok(verloren > 10 && gefunden / verloren > 0.9, `${gefunden} von ${verloren}`);
});
