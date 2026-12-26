import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import {
  amZiel, anfang, ANTEILE, bedarf, besteFlaeche, bestes, bestesOhneRechnen, einwand, erreichbar, faustregel, grasflaeche, graszellen, kosten,
  luecken, MIN, muster, passt, planPaar, quadrate, rueckblick, rundweg, seiten, sommer, teileGras, zaunlaenge, zaunstuecke, zauntafel, zufallslage,
} from "./regeln.js";
import { gilt, rat, tipp, weidenPassen } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level), FEST = LEVEL.filter((l) => l.lage), EINE = FEST.filter((l) => l.lage.arten.length === 1);
const schaf = (preis = 4, gras = 4, ertrag = 3) => ({ art: "schaf", preis, gras, ertrag });
const WIESE = { b: 12, h: 8, geld: 40, sommer: 2, zaunpreis: 1, arten: [schaf()], ziel: [6], weiden: [{ x: 4, y: 3, b: 3, h: 2 }] };
/** Partie nach einer Strategie (lage, stand) → Zug */
function partie(lage, zug) {
  let stand = anfang(lage);
  const verlauf = [];
  while (stand.nr <= lage.sommer) {
    const z = zug(lage, stand);
    assert.equal(einwand(lage, stand, z), null);
    const e = sommer(lage, stand, z);
    verlauf.push(e.bilanz);
    stand = e.stand;
    if (stand.tiere.every((n) => !n)) break;
  }
  return { tiere: stand.tiere, verlauf };
}
const spielePlan = (lage, plan) => partie(lage, (_, st) => plan[st.nr - 1]);

test("Zaun: Umfang, Fels, Wasser und gemeinsame Seite", () => {
  assert.equal(zaunlaenge(WIESE, [{ x: 1, y: 1, b: 5, h: 4 }]), 18);
  const wand = { ...WIESE, wand: { oben: [2, 10] } };
  assert.equal(zaunlaenge(wand, [{ x: 2, y: 0, b: 8, h: 4 }]), 16);
  assert.equal(zaunlaenge(wand, [{ x: 1, y: 0, b: 8, h: 4 }]), 17, "1 m ragt über die Wand hinaus");
  assert.equal(zaunlaenge(wand, [{ x: 2, y: 1, b: 8, h: 4 }]), 24, "nicht an der Wand");
  assert.equal(zaunlaenge(WIESE, [{ x: 0, y: 0, b: 4, h: 3 }]), 14, "Rand der Wiese ohne Fels braucht Zaun");
  assert.equal(zaunlaenge(WIESE, [{ x: 0, y: 0, b: 4, h: 3 }, { x: 4, y: 0, b: 5, h: 3 }]), 14 + 16 - 3);
  const teich = { ...WIESE, hindernis: [{ art: "teich", x: 3, y: 0, b: 4, h: 3 }] };
  assert.equal(zaunlaenge(teich, [{ x: 3, y: 3, b: 4, h: 3 }]), 10, "am Ufer");
  assert.equal(zaunlaenge(teich, [{ x: 1, y: 1, b: 4, h: 4 }]), 16 - 2 - 2, "Zaun endet am Wasser");
  assert.equal(grasflaeche(teich, { x: 1, y: 1, b: 4, h: 4 }), 12);
  assert.deepEqual(luecken(teich, { x: 1, y: 1, b: 4, h: 4 }), [{ x: 3, y: 1, b: 2, h: 2, art: "teich" }]);
});
test("Grasfläche und Kästchen stimmen überall überein", () => {
  for (const { lage } of FEST)
    for (let y = 0; y + 3 <= lage.h; y++) for (let x = 0; x + 4 <= lage.b;
      x++) assert.equal(grasflaeche(lage, { x, y, b: 4, h: 3 }), graszellen(lage, { x, y, b: 4, h: 3 }).length);
});
test("Geld: alter Zaun zählt, zu viel Zaun bleibt als Vorrat", () => {
  const st = { ...anfang(WIESE), zaun: 18, tiere: [5], geld: 20 };
  const k = kosten(WIESE, st, { weiden: [{ x: 0, y: 0, b: 6, h: 5 }], kauf: [2] });
  assert.deepEqual([k.zaun, k.neu, k.zaungeld, k.summe, k.rest], [22, 4, 4, 12, 8]);
  const klein = { weiden: [{ x: 0, y: 0, b: 4, h: 2 }], kauf: [0] };
  assert.equal(kosten(WIESE, st, klein).zaungeld, 0);
  assert.equal(sommer(WIESE, st, klein).stand.zaun, 18);
});
test("Bestellter Zaun: Lücke, Vorrat, volle Weide", () => {
  const lage = { ...WIESE, messen: true, extra: 7 }, w = [{ x: 0, y: 0, b: 4, h: 3 }];
  const e = (zaun, k) => sommer(lage, anfang(lage), { weiden: w, kauf: [k], zaun });
  const passend = e(14, 3);
  assert.deepEqual([passend.bilanz.extra, passend.bilanz.fehlt, passend.stand.geld, passend.stand.zaun], [7, 0, 40 - 14 - 12 + 9 + 7, 14]);
  const kurz = e(12, 4);
  assert.deepEqual((({ durch, satt, weg, frei, voll }) => [durch, satt, weg, frei, voll])(kurz.bilanz.arten[0]), [2, 2, 0, 1, false]);
  assert.deepEqual([kurz.bilanz.extra, kurz.bilanz.fehlt, kurz.stand.zaun], [0, 2, 12]);
  assert.deepEqual([e(4, 3).stand.tiere[0], e(16, 3).stand.zaun, e(16, 3).bilanz.extra], [0, 16, 7]);
  assert.equal(einwand(lage, anfang(lage), { weiden: w, kauf: [1], zaun: 0 }), "zaun");
  // zwei Herden: die größere verliert zuerst
  const zwei = { ...LEVEL.find((l) => l.id === "schaefer-7").lage }, z = [{ x: 2, y: 0, b: 4, h: 4 }, { x: 6, y: 0, b: 3, h: 4 }];
  assert.deepEqual(sommer(zwei, anfang(zwei), { weiden: z, kauf: [4, 1], zaun: 17 }).bilanz.arten.map((a) => a.durch), [2, 0]);
});
test("Zaun der Reihe nach: Seitenlängen, jedes Stück einmal", () => {
  const l = (id) => LEVEL.find((q) => q.id === "schaefer-" + id).lage, s = (lage, ...w) => seiten(zaunstuecke(lage, w));
  assert.deepEqual(s(WIESE, { x: 2, y: 2, b: 5, h: 4 }), [4, 5, 4, 5]);
  assert.deepEqual(s(l(2), { x: 2, y: 0, b: 8, h: 3 }), [3, 8, 3]);
  assert.deepEqual(s(l(4), { x: 0, y: 0, b: 5, h: 4 }), [5, 4]);
  assert.deepEqual(s(l(6), { x: 3, y: 0, b: 4, h: 5 }), [5, 4, 2]);
  assert.deepEqual(s(l(7), { x: 2, y: 0, b: 4, h: 4 }, { x: 6, y: 0, b: 4, h: 4 }), [4, 8, 4, 4]);
  for (const { lage } of FEST) for (let x = 0; x + 5 <= lage.b; x++) for (let y = 0; y + 4 <= lage.h; y++) {
    const st = zaunstuecke(lage, [{ x, y, b: 5, h: 4 }]), weg = rundweg(st);
    assert.equal(new Set(weg.map((q) => [q.x, q.y, q.quer].join())).size, st.length);
    assert.equal(seiten(st).reduce((a, b) => a + b, 0), st.length);
  }
});
test("Gras wird vollständig und meist zusammenhängend aufgeteilt", () => {
  let getrennt = 0, alle = 0;
  for (const { lage } of FEST) for (let x = 0; x < lage.b - 3; x++) for (let b = 2; x + b <= lage.b; b++) for (const h of [2, 3, 5, 6]) {
    const k = graszellen(lage, { x, y: 0, b, h }), je = lage.arten[0].gras, n = Math.floor(k.length / je), { stuecke, rest } = teileGras(k, je, n);
    assert.equal(stuecke.length, n);
    assert.equal(new Set([...stuecke.flat(), ...rest].map(String)).size, k.length);
    for (const s of stuecke) {
      alle++;
      const offen = new Map(s.map((q) => [q.join(), q])), liste = [s[0]];
      offen.delete(s[0].join());
      while (liste.length) {
        const [a, c] = liste.pop();
        for (const q of [[a + 1, c], [a - 1, c], [a, c + 1], [a, c - 1]]) if (offen.delete(q.join())) liste.push(q);
      }
      if (offen.size) getrennt++;
    }
  }
  assert.ok(getrennt < alle * 0.02, `${getrennt} von ${alle}`);
});
test("Sommer: satt, frei, hungrig, Rest", () => {
  const w = [{ x: 0, y: 0, b: 5, h: 3 }], e = (k) => sommer(WIESE, anfang(WIESE), { weiden: w, kauf: [k] });
  assert.deepEqual((({ gras, platz, satt, weg, frei }) => [gras, platz, satt, weg, frei])(e(5).bilanz.arten[0]), [15, 3, 3, 2, 0]);
  assert.deepEqual((({ satt, weg, frei, ertrag }) => [satt, weg, frei, ertrag])(e(2).bilanz.arten[0]), [2, 0, 1, 6]);
  assert.equal(e(5).stand.geld, 40 - 16 - 20 + 9);
  assert.equal(einwand(WIESE, anfang(WIESE), { weiden: w, kauf: [0] }), "tiere");
  assert.equal(einwand(WIESE, anfang(WIESE), { weiden: w, kauf: [7] }), "geld");
  assert.equal(passt(WIESE, [{ x: 0, y: 0, b: 1, h: 3 }]), false);
  assert.equal(passt(WIESE, [{ x: 0, y: 0, b: 3, h: 3 }, { x: 2, y: 2, b: 3, h: 3 }]), false);
});
test("Löser stimmt mit vollständigem Durchprobieren überein", () => {
  // kleine Wiesen: jede Weide, jede Tierzahl
  for (let i = 0; i < 14; i++) {
    const z = wuerfel(i), lage = {
      b: 4, h: 4, wand: i % 2 ? { oben: [0, 3] } : {}, hindernis: i % 3 ? [] : [{ art: "fels", x: 1, y: 0, b: 2, h: 1 }], geld: z.ganz(12, 22),
        sommer: 3, zaunpreis: z.ganz(1, 2),
      arten: [schaf(z.ganz(2, 4), z.ganz(2, 4), z.ganz(2, 4))], ziel: [1], ...(i % 4 ? {} : { duerre: { sommer: 2, gras: 5 } }),
    };
    if (i % 2) lage.extra = z.ganz(2, 8);
    if (i % 3 === 1) Object.assign(lage, { messen: true, sommer: 2 });
    if (lage.arten[0].preis < lage.zaunpreis) lage.arten[0].preis = lage.zaunpreis; // so ist es in allen Lagen
    const weiden = [];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let h = MIN; y + h <= 4; h++) for (let b = MIN; x + b <= 4;
      b++) weiden.push({ x, y, b, h });
    const merk = new Map();
    const tief = (st) => {
      if (st.nr > lage.sommer) return st.tiere[0];
      const key = [st.nr, st.geld, st.zaun, st.tiere[0]].join();
      if (merk.has(key)) return merk.get(key);
      let best = 0;
      for (const w of weiden)
        for (let zaun = 0; zaun <= (lage.messen ? 16 : 0); zaun++)
          for (let k = 0; ; k++) {
            const zug = { weiden: [w], kauf: [k], zaun };
            if (kosten(lage, st, zug).rest < 0) break;
            if (k + st.tiere[0]) best = Math.max(best, tief(sommer(lage, st, zug).stand));
          }
      merk.set(key, best);
      return best;
    };
    assert.equal(bestes(lage).tiere, tief({ ...anfang(lage), weiden: [] }), "Lage " + i);
  }
});
test("jedes feste Level ist schaffbar, das Ziel lässt Luft für kleine Fehler", () => {
  for (const l of FEST) {
    const plan = muster(l.lage), e = spielePlan(l.lage, plan);
    assert.ok(amZiel(l.lage, e.tiere), l.id);
    assert.ok(erreichbar(l.lage, anfang(l.lage)));
    assert.ok(passt(l.lage, l.lage.weiden) &&
      einwand(l.lage, anfang(l.lage), { weiden: l.lage.weiden, kauf: l.lage.arten.map(() => 1), zaun: 9 }) === null,
      "Anfang " + l.id);
    if (l.lage.arten.length === 1) {
      const b = bestes(l.lage).tiere;
      assert.equal(e.tiere[0], b);
      assert.ok(l.lage.ziel[0] / b >= 0.55 && l.lage.ziel[0] / b <= 0.75, `${l.id}: ${l.lage.ziel[0]} von ${b}`);
      assert.ok(l.lage.arten[0].preis >= l.lage.zaunpreis, "sonst lohnt sich eine Lücke");
    }
  }
});
test("Löser für zwei Herden stimmt mit vollständigem Durchprobieren überein", () => {
  for (let i = 0; i < 4; i++) {
    const lage = { b: 5, h: 3, wand: i % 2 ? { oben: [0, 4] } : {}, geld: 20 + i, sommer: 2, zaunpreis: 1, extra: i * 2, messen: true,
      arten: [schaf(2, 2, 2), { art: "ziege", preis: 3, gras: 3, ertrag: 4 }], ziel: [1, 1] };
    const weiden = [], paare = [], ergebnis = new Set(), da = new Set();
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++)
      for (let h = MIN; y + h <= 3; h++) for (let b = MIN; x + b <= 5; b++) weiden.push({ x, y, b, h });
    for (const p of weiden) for (const q of weiden) if (passt(lage, [p, q])) paare.push([p, q]);
    const tief = (st) => {
      const key = [st.nr, st.geld, st.zaun, ...st.tiere].join();
      if (da.has(key)) return;
      da.add(key);
      if (st.nr > lage.sommer) return void ergebnis.add(st.tiere.join());
      for (const w of paare) {
        const zaun = Math.max(0, zaunlaenge(lage, w) - st.zaun), geht = (kauf) => kosten(lage, st, { weiden: w, kauf, zaun }).rest >= 0;
        for (let a = 0; geht([a, 0]); a++) for (let b = 0; geht([a, b]); b++)
          if (a + b + st.tiere[0] + st.tiere[1]) tief(sommer(lage, st, { weiden: w, kauf: [a, b], zaun }).stand);
      }
    };
    tief({ ...anfang(lage), weiden: [] });
    const alle = [...ergebnis].map((e) => e.split(",").map(Number));
    for (let s = 1; s < 6; s++) for (let z = 1; z < 5; z++)
      assert.equal(!!planPaar(lage, anfang(lage), [s, z]), alle.some(([a, b]) => a >= s && b >= z), `Lage ${i}: ${s} und ${z}`);
  }
});
test("Ziegen: etwas Luft über dem Ziel, gemeinsamer Zaun zählt einmal", () => {
  const { lage } = LEVEL.find((l) => l.id === "schaefer-7");
  assert.ok(planPaar(lage, anfang(lage), lage.ziel.map((z) => z + 1)), "ein Tier Luft je Herde");
  assert.equal(planPaar(lage, anfang(lage), lage.ziel.map((z) => z * 2)), null);
  const plan = planPaar(lage);
  for (const z of plan) assert.equal(zaunstuecke(lage, z.weiden).length, zaunlaenge(lage, z.weiden));
});
test("Faustregel „fester Anteil in Zaun, Rest in Schafe“ gewinnt höchstens Level 1", () => {
  assert.ok(ANTEILE.includes(0.3) && ANTEILE.includes(0.55));
  for (const l of EINE.slice(1)) for (const p of ANTEILE)
    assert.ok(faustregel(l.lage, p) < l.lage.ziel[0], `${l.id} mit ${p}: ${faustregel(l.lage, p)}`);
});
test("richtig gerechnet bleibt die Partie nach dem ersten Sommer fast immer offen", () => {
  for (const l of EINE) {
    const { lage } = l, st = anfang(lage), a = lage.arten[0];
    let offen = 0, alle = 0;
    for (let f = 7; f * lage.zaunpreis < lage.geld; f++) {
      const { zaun, w } = zauntafel(lage)[besteFlaeche(lage, f)], platz = Math.floor(grasflaeche(lage, w) / bedarf(lage, 0, 1));
      if (zaun !== f || !platz || f * lage.zaunpreis + platz * a.preis > lage.geld) continue; // volle Weide, die man bezahlen kann
      alle++;
      if (erreichbar(lage, sommer(lage, st, { weiden: [w], kauf: [platz], zaun: f }).stand)) offen++;
    }
    assert.ok(alle && offen >= alle * 0.7, `${l.id}: ${offen} von ${alle}`);
  }
});
test("ohne die Mathematik wird das Ziel meist verfehlt", () => {
  for (const l of EINE.slice(1)) assert.ok(quadrate(l.lage) < l.lage.ziel[0], `${l.id}: Quadrate schaffen ${quadrate(l.lage)}`);
  // Weide nach Gefühl, Geld nach Gefühl geteilt, vom Rest Schafe
  for (const l of EINE) {
    let gut = 0;
    for (let i = 0; i < 200; i++) {
      const w = wuerfel(i), e = partie(l.lage, (lage, st) => {
        const soll = st.zaun + Math.floor((st.geld * (0.25 + 0.4 * w.zahl())) / lage.zaunpreis);
        let best = st.weiden[0], d = 1e9;
        for (let k = 0; k < 60; k++) {
          const b = w.ganz(2, lage.b), h = w.ganz(2, lage.h), q = { x: w.ganz(0, lage.b - b), y: w.ganz(0, lage.h - h), b, h },
            f = zaunlaenge(lage, [q]);
          if (f <= soll && soll - f < d && b <= 3 * h && h <= 3 * b) (d = soll - f), (best = q);
        }
        const zaun = Math.min(Math.max(st.zaun ? 0 : 1, zaunlaenge(lage, [best]) - st.zaun),
          Math.floor((st.geld - lage.arten[0].preis) / lage.zaunpreis));
        const rest = kosten(lage, st, { weiden: [best], kauf: [0], zaun }).rest;
        return { weiden: [best], zaun, kauf: [Math.max(st.tiere[0] ? 0 : 1, Math.floor(rest / lage.arten[0].preis))] };
      });
      if (amZiel(l.lage, e.tiere)) gut++;
    }
    assert.ok(gut <= (l.id === "schaefer-1" ? 70 : 10), `${l.id}: ${gut} von 200`);
  }
});
test("Dürre übersehen kostet das Ziel", () => {
  const { lage } = LEVEL.find((l) => l.id === "schaefer-8"), ohne = { ...lage, duerre: undefined }, t = zauntafel(ohne);
  const e = partie(lage, (_, st) => {
    let zug = { weiden: st.weiden, kauf: [0], zaun: 0 };
    for (let s = 1; t[s * 4]; s++) {
      const e2 = t[s * 4], z = { weiden: [e2.w], kauf: [Math.max(0, s - st.tiere[0])], zaun: Math.max(0, e2.zaun - st.zaun) };
      if (kosten(lage, st, z).rest >= 0) zug = z;
    }
    return zug;
  });
  assert.ok(e.tiere[0] < lage.ziel[0], String(e.tiere));
});
test("Zufallslagen: schaffbar, nicht mit Quadraten oder Faustregel, schnell genug", () => {
  let laengste = 0;
  for (let i = 0; i < 80; i++) {
    const t = performance.now(), lage = zufallslage(i * 7919 + 3);
    laengste = Math.max(laengste, performance.now() - t);
    assert.ok(passt(lage, lage.weiden) && !luecken(lage, lage.weiden[0]).length, "Anfang " + i);
    assert.equal(einwand(lage, anfang(lage), { weiden: lage.weiden, kauf: [1], zaun: 9 }), null);
    const e = spielePlan(lage, muster(lage));
    assert.equal(e.tiere[0], lage.best);
    assert.ok(amZiel(lage, e.tiere) && lage.ziel[0] < lage.best && quadrate(lage) < lage.ziel[0] && bestesOhneRechnen(lage) < lage.ziel[0]);
    assert.deepEqual(zufallslage(i * 7919 + 3), lage);
  }
  assert.ok(laengste < 1500, laengste + " ms");
});
test("Rückblick nennt einen wahren Grund", () => {
  const l = LEVEL.find((q) => q.id === "schaefer-2").lage;
  const zuViele = sommer(l, anfang(l), { weiden: [{ x: 2, y: 0, b: 4, h: 3 }], kauf: [7] }).bilanz;
  assert.equal(rueckblick(l, [zuViele]).was, "weg");
  const streifen = sommer(l, anfang(l), { weiden: [{ x: 0, y: 6, b: 10, h: 2 }], kauf: [4] }).bilanz;
  assert.equal(rueckblick(l, [streifen]).was, "form");
  assert.ok(besteFlaeche(l, streifen.zaun) > streifen.arten[0].gras);
  const leer = sommer(l, anfang(l), { weiden: [{ x: 2, y: 0, b: 8, h: 6 }], kauf: [1] }).bilanz;
  assert.equal(rueckblick(l, [leer]).was, "frei");
  const m = LEVEL.find((q) => q.id === "schaefer-4").lage;
  const kurz = sommer(m, anfang(m), { weiden: [{ x: 0, y: 0, b: 5, h: 2 }], kauf: [2], zaun: 5 }).bilanz;
  assert.equal(rueckblick(m, [kurz]).was, "luecke");
  const lang = sommer(m, anfang(m), { weiden: [{ x: 0, y: 0, b: 5, h: 1 + 1 }], kauf: [2], zaun: 8 }).bilanz;
  assert.equal(rueckblick(m, [lang]).was, "vorrat");
  assert.equal(rueckblick(l, spielePlan(l, muster(l)).verlauf)?.was ?? "frei", "frei");
});
/** Kind, das Stufe 3 folgt: Weide wie gezeigt, Zaun und Tiere nach den Rechnungen im Tipp. Zählt, was es dabei selbst entscheiden muss */
function folgt(lage, stand = anfang(lage)) {
  const arten = [];
  while (stand.nr <= lage.sommer) {
    let zug = { weiden: stand.weiden, kauf: lage.arten.map(() => 0), zaun: 0 };
    for (let i = 0; ; i++) {
      assert.ok(i < 9, "Tipps drehen sich im Kreis");
      const zwei = tipp(lage, stand, zug, 2), drei = tipp(lage, stand, zug, 3);
      assert.equal(zwei.art, drei.art);
      for (const t of [zwei, drei]) {
        const text = t.text.replace(/<[^>]+>/g, "");
        assert.ok(text.length < 175 && !/[—–*!]|undefined|NaN| {2}\S*undefined/.test(text), text);
        assert.ok((text.match(/[.:](\s|$)/g) ?? []).length <= 3, "mehr als zwei Sätze: " + text);
      }
      if (zwei.art === "weide") assert.ok(!zwei.weide && drei.weide && passt(lage, [drei.weide]));
      arten.push(drei.art);
      if (drei.art === "vorbei") return { arten, stand };
      if (drei.art === "gut") break;
      const soll = rat(lage, stand, zug.weiden);
      if (drei.art === "weide") zug = { ...zug, weiden: soll };
      if (drei.art === "weide") assert.ok(weidenPassen(lage, stand, soll), "Stufe 3 zeigt eine Weide, die passt");
      if (drei.art === "zaun") zug = { ...zug, zaun: Math.max(0, zaunlaenge(lage, zug.weiden) - stand.zaun) };
      if (drei.art === "herde") {
        const k = drei.knopf, platz = Math.floor(grasflaeche(lage, zug.weiden[k]) / bedarf(lage, k, stand.nr)), ohne = zug.kauf.map((n, j) => (j === k ? 0 : n));
        const geld = Math.floor(kosten(lage, stand, { ...zug, kauf: ohne }).rest / lage.arten[k].preis);
        zug = { ...zug, kauf: ohne.map((n, j) => (j === k ? Math.max(0, Math.min(platz - stand.tiere[k], geld)) : n)) };
      }
    }
    assert.equal(einwand(lage, stand, zug), null);
    stand = sommer(lage, stand, zug).stand;
    assert.ok(stand.nr > lage.sommer || erreichbar(lage, stand), "nach dem Tipp noch zu gewinnen");
  }
  return { arten, stand };
}
test("Tipps in Stufen: Wer Stufe 3 folgt und rechnet, gewinnt jedes Level, auch nach einem schwachen Anfang", () => {
  const lagen = [...FEST.map((l) => l.lage), ...Array.from({ length: 25 }, (_, i) => zufallslage(i * 131 + 9))];
  for (const [nr, lage] of lagen.entries()) {
    const { stand, arten } = folgt(lage);
    assert.ok(amZiel(lage, stand.tiere), `${nr}: ${stand.tiere} von ${lage.ziel}`);
    assert.ok(arten.includes("weide") && arten.includes("herde"), "Weide und Herde bleiben zwei Schritte");
    // erster Sommer mit einem einzigen Tier auf der Anfangsweide
    const zug = { weiden: lage.weiden, kauf: lage.arten.map((_, i) => (i ? 0 : 1)), zaun: zaunlaenge(lage, lage.weiden) };
    const spaeter = sommer(lage, anfang(lage), zug).stand, e = folgt(lage, spaeter);
    assert.equal(e.arten[0] === "vorbei", !erreichbar(lage, spaeter));
    if (e.arten[0] !== "vorbei") assert.ok(amZiel(lage, e.stand.tiere), `${nr} nach schwachem Anfang: ${e.stand.tiere}`);
  }
});
test("Tipps: hoffnungsloser Stand, zu viel Zaun, zu viele Tiere, zwei Herden", () => {
  const l = LEVEL.find((q) => q.id === "schaefer-4").lage, st = { ...anfang(l), nr: 4, geld: 3 };
  assert.equal(tipp(l, st, { weiden: l.weiden, kauf: [0], zaun: 0 }, 3).art, "vorbei");
  const gut = rat(l, anfang(l), l.weiden), f = zaunlaenge(l, gut), platz = Math.floor(grasflaeche(l, gut[0]) / 5);
  assert.match(tipp(l, anfang(l), { weiden: gut, kauf: [0], zaun: f + 1 }, 2).text, /mehr Zaun/);
  assert.match(tipp(l, anfang(l), { weiden: gut, kauf: [platz + 1], zaun: f }, 2).text, /reicht nicht/);
  const z = LEVEL.find((q) => q.id === "schaefer-7").lage, eins = tipp(z, { ...anfang(z), nr: 3, geld: 44, zaun: 20, tiere: [1, 1] },
    { weiden: z.weiden, kauf: [0, 0], zaun: 0 }, 3);
  assert.ok(eins.weide && !Array.isArray(eins.weide), "nur eine der beiden Weiden");
});
test("Tipps: Getrennte Weiden sollen zusammenrücken, solange das Zaun spart", () => {
  const z = LEVEL.find((q) => q.id === "schaefer-7").lage, st = anfang(z), zug = { weiden: z.weiden, kauf: [0, 0], zaun: 0 };
  const zwei = tipp(z, st, zug, 2), drei = tipp(z, st, zug, 3);
  assert.equal(zwei.art, "weide");
  assert.match(zwei.text, /zusammen/);
  assert.match(drei.text, /direkt daneben/);
  const soll = rat(z, st, z.weiden);
  assert.ok(zaunlaenge(z, soll) < zaunlaenge(z, [soll[0]]) + zaunlaenge(z, [soll[1]]) && weidenPassen(z, st, soll));
});
test("Tipps: Bleibt viel Geld übrig, geht es ums Sparen, und Stufe 2 sagt nicht dasselbe wie Stufe 3", () => {
  const l = LEVEL.find((q) => q.id === "schaefer-7").lage, st = { ...anfang(l), nr: 2, geld: 30, zaun: 16, tiere: [2, 2] };
  const zug = { weiden: rat(l, { ...st, nr: 1, geld: 48, zaun: 0, tiere: [0, 0] }, l.weiden), kauf: [0, 0], zaun: 0 };
  assert.equal(tipp(l, st, zug, 3).art, "gut");
  assert.match(tipp(l, st, zug, 3).text, /^Spare die übrigen/);
  assert.match(tipp(l, st, zug, 2).text, /für den nächsten Sommer sparst/);
});
test("Offener Tipp: bleibt, bis er befolgt ist, und geht zu, wenn er nicht mehr stimmt", () => {
  const l = LEVEL.find((q) => q.id === "schaefer-4").lage, st = anfang(l), leer = { weiden: l.weiden, kauf: [0], zaun: 0 };
  const w3 = tipp(l, st, leer, 3), da = { ...leer, weiden: [w3.weide] }, f = zaunlaenge(l, da.weiden);
  assert.ok(gilt(w3, l, st, leer, 3) && gilt(w3, l, st, { ...leer, kauf: [1] }, 3) && !gilt(w3, l, st, da, 3), "bis die Weide steht");
  const z3 = tipp(l, st, da, 3);
  assert.equal(z3.art, "zaun");
  assert.ok(gilt(z3, l, st, { ...da, zaun: f - 1 }, 3) && !gilt(z3, l, st, { ...da, zaun: f }, 3), "bis der Zaun reicht");
  const mit = { ...da, zaun: f }, h3 = tipp(l, st, mit, 3), platz = Math.floor(grasflaeche(l, w3.weide) / 5);
  assert.equal(h3.art, "herde");
  assert.ok(gilt(h3, l, st, { ...mit, kauf: [1] }, 3) && !gilt(h3, l, st, { ...mit, kauf: [platz] }, 3), "bis die Weide voll ist");
});
test("Texte: kurz, ohne Gedankenstrich und Sternchen, ids fest", () => {
  assert.deepEqual(LEVEL.map((l) => l.id), [...Array.from({ length: 8 }, (_, i) => `schaefer-${i + 1}`), "schaefer-zufall"]);
  for (const l of LEVEL) for (const t of [l.text, l.tipp, l.neu ?? ""])
    assert.ok(t.length <= 115 && !/[—–*!]/.test(t), `${l.id}: ${t.length} ${t}`);
  assert.ok(LEVEL.at(-1).zufall);
  assert.equal(bedarf(FEST.at(-1).lage, 0, 4), 8);
});
