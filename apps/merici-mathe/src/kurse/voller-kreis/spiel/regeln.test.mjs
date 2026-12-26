import assert from "node:assert/strict";
import test from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { blattForm, PAARE, skizzenWinkel, startForm, vieleck } from "./form.js";
import { KAPITEL } from "./level.js";
import { baueBuch, vollstaendig } from "./notiz.js";
import * as R from "./regeln.js";
import { HOECHSTENS, tippFuer } from "./tipps.js";
import { benenne, NAME, REGEL, tippLage, tippZug } from "./worte.js";
import { GLAS, GLASHELL, SEITE, TINTE } from "./zeichnung.js";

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
      assert.ok(!/[—*]| – |Strich|Pfeil/.test(t), t);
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

test("Seitenfarben: gleiche Farbe genau bei gleich langen Seiten, in der Skizze und in der Blüte", () => {
  const z = wuerfel(8),
    laengen = (p) => p.map((q, i) => Math.hypot(p[(i + 1) % p.length][0] - q[0], p[(i + 1) % p.length][1] - q[1]));
  for (const art of ARTEN) {
    assert.ok(NAME[art] && REGEL[art], art);
    const paar = PAARE[art];
    if (!paar) continue; // gewöhnliches Dreieck und Viereck: keine Farbe
    for (let i = 0; i < 100; i++) {
      const t = R.erzeugeTeil(z, [art], 5);
      for (const w of [t.w, skizzenWinkel(t)]) {
        const l = laengen(vieleck(art, w));
        paar.forEach((a, m) => paar.forEach((b, n) => m < n && a && a === b && assert.ok(Math.abs(l[m] - l[n]) < 1e-9, `${art} ${w}`)));
      }
      const l = laengen(vieleck(art, skizzenWinkel(t))); // verschiedene Farben sehen auch verschieden lang aus
      paar.forEach((a, m) => paar.forEach((b, n) => a !== b && assert.ok(Math.max(l[m], l[n]) / Math.min(l[m], l[n]) > 1.12, `${art} ${l}`)));
    }
  }
});

test("Seitenfarben: Kontrast zu jedem Glas und zum Platz mindestens 3 : 1", () => {
  const hell = (rgb) => {
      const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    },
    rgb = (h, weiss = 0) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) * (1 - weiss) + weiss);
  for (const s of [...SEITE, TINTE])
    for (const grund of [...GLAS.map((g) => rgb(g, GLASHELL)), rgb("#edf0e1")]) assert.ok(hell(grund) / hell(rgb(s)) >= 3, `${s} auf ${grund}`);
});

/** Partie nach einigen Zügen eines gedachten Kindes, mit Verlauf. null, wenn sie schon zu Ende ist */
function mitten(lage, kind, zuege, saat) {
  const p = R.neuePartie(lage),
    z = wuerfel(saat),
    verlauf = [];
  for (let i = 0; i < zuege; i++) {
    const m = R.KINDER[kind](p, z);
    ziehe(p, m, verlauf);
    if (R.sieger(p)) return null;
  }
  return { p, verlauf };
}
/** Zug des Kindes, dann Rudi und Nachschub */
function ziehe(p, m, verlauf = []) {
  const vor = R.kopie(p);
  verlauf.push({ vor, zug: R.lege(p, "ich", m.platz, m.ecke, m.b) });
  if (R.sieger(p) || p.lage.allein) return;
  const r = R.rudisZug(p);
  if (r) R.lege(p, "rudi", r.platz, r.ecke, r.b);
  if (R.sieger(p)) return;
  R.fuelleAuf(p);
  if (!R.zuege(p).length) R.tausche(p);
}
const pruefeText = (t, p) => {
  for (const text of [tippLage(t), tippZug(t, p.auslage)]) {
    assert.ok(text.length <= 165 && !/undefined|NaN|[—*]| – |Strich|Pfeil/.test(text), text);
    assert.ok(text.split(/[.?] /).length <= 3, text);
  }
  // die offene Rechnung steht da, ihr Ergebnis nicht
  if (t.teil && !t.teil.zeigt.includes(t.ecke) && t.art !== "zu" && !t.satt) assert.ok(!tippZug(t).includes(t.w + "°"), tippZug(t));
};

test("Tipps im Rätsel: von jedem lösbaren Stand zum Ziel, sonst ehrlich", () => {
  let aus = 0;
  for (const l of raetsel)
    for (const kind of ["raet", "rechnet", "gedruckt"])
      for (let n = 0; n < 4; n++)
        for (let s = 1; s <= 25; s++) {
          const x = mitten(l, kind, n, s * 13);
          if (!x) continue;
          const { p, verlauf } = x,
            vorher = JSON.stringify(p),
            offen = !!R.loese(p, l.allein - p.gebraucht);
          let t = tippFuer(p, verlauf);
          assert.equal(JSON.stringify(p), vorher, "Tipp ändert die Partie");
          pruefeText(t, p);
          assert.equal(t.art === "aus", !offen);
          if (!offen) {
            aus++;
            assert.ok(R.loese(verlauf[t.nr - 1].vor, l.allein - t.nr + 1), "vor dem genannten Zug ging es noch auf");
            assert.equal(verlauf[t.nr - 1].zug.w, t.w);
            continue;
          }
          const verraten = [];
          while (!R.sieger(p)) {
            t = tippFuer(p, verlauf, verraten);
            assert.equal(t.art, "raetsel");
            if (!t.satt && !verraten.includes(t.kennung)) verraten.push(t.kennung);
            pruefeText(t, p);
            ziehe(p, t, verlauf);
          }
          assert.equal(R.sieger(p), "ich");
          assert.ok(verraten.length <= HOECHSTENS && HOECHSTENS <= l.allein / 2, "höchstens die Hälfte verraten");
        }
  assert.ok(aus > 20);
});

test("Tipps gegen Rudi: guter Zug aus jedem Stand, schnell und ohne die Partie zu ändern", () => {
  let gewonnen = 0,
    partien = 0,
    laengste = 0;
  const arten = {};
  for (const l of [...duelle, zufall])
    for (const kind of ["raet", "rechnet", "gedruckt"])
      for (let n = 0; n < 4; n++)
        for (let s = 1; s <= 8; s++) {
          const x = mitten(l.zufall ? R.zufallsLage(l, s * 17) : l, kind, n, s * 13);
          if (!x) continue;
          const { p } = x;
          partien++;
          for (let i = 0; i < 40 && !R.sieger(p); i++) {
            const vorher = JSON.stringify(p),
              start = performance.now(),
              t = tippFuer(p);
            laengste = Math.max(laengste, performance.now() - start);
            assert.equal(JSON.stringify(p), vorher);
            pruefeText(t, p);
            pruefeHilfe(p);
            arten[t.art] = (arten[t.art] ?? 0) + 1;
            const alle = R.zuege(p),
              art = R.folge(t.frei, t.w);
            assert.equal(t.teil.w[t.ecke], t.w);
            assert.equal(t.art === "zu", alle.some((m) => m.art === "zu"));
            assert.equal(t.art === "zu", art === "zu");
            const q = R.kopie(p);
            R.lege(q, "ich", t.platz, t.ecke, t.b);
            const rudi = R.zuege(q).some((m) => m.art === "zu");
            if (t.art === "sicher" || t.art === "baut") assert.ok(!rudi, "Rudi könnte schließen");
            if (t.art === "baut") assert.ok(p.naechstes.w.includes(q.blueten[t.b].frei));
            if (t.art === "heikel") for (const m of alle) {
              const y = R.kopie(p);
              R.lege(y, "ich", m.platz, m.ecke, m.b);
              assert.ok(R.zuege(y).some((o) => o.art === "zu"), "es gab doch einen sicheren Zug");
            }
            ziehe(p, t);
          }
          gewonnen += R.sieger(p) === "ich";
        }
  assert.ok(gewonnen / partien > 0.97, `${gewonnen} von ${partien}`);
  assert.ok(laengste < 1000, laengste + " ms");
  console.log(`Tipps gegen Rudi: ${gewonnen} von ${partien} gewonnen, ${JSON.stringify(arten)}, längste Rechnung ${laengste.toFixed(1)} ms`);
});

/** Haben die Tipps schon zwei Ecken gezeigt, stimmt auch die Rechenhilfe */
function pruefeHilfe(p) {
  const t = tippFuer(p, [], ["a", "b"]),
    danach = (m) => {
      const q = R.kopie(p);
      R.lege(q, "ich", m.platz, m.ecke, m.b);
      return R.zuege(q).some((o) => o.art === "zu");
    },
    dort = R.zuege(p).filter((m) => m.b === t.b);
  pruefeText(t, p);
  assert.ok(t.satt && !/blau markierte/.test(tippZug(t, p.auslage)), "zeigt die Ecke doch");
  if (t.art === "zu") assert.ok(t.paar.includes(t.platz) && t.paar.every((i) => p.auslage[i]) && t.paar[0] !== t.paar[1]);
  if (t.soll) assert.ok(p.naechstes.w.includes(t.soll) && dort.some((m) => m.frei === t.soll));
  if (t.warnung) assert.ok(t.warnung.teil.w.includes(t.warnung.w) && dort.some((m) => m.frei === t.warnung.w && danach(m)));
  if (t.frei30 === false) assert.ok(!dort.some(danach), "jede Ecke sicher");
  if (t.frei30) assert.ok(dort.every((m) => m.frei < R.KLEINSTER || !danach(m)));
  if (t.art === "sicher") assert.ok(t.warnung || t.frei30 !== undefined);
}
test("Wer den Tipps folgt, muss trotzdem rechnen", () => {
  // liest ab und rät, sobald der Tipp keine Ecke mehr zeigt
  for (const [id, hoechstens] of [["voll-7", 60], ["voll-9", 45]]) {
    const l = level.find((x) => x.id === id);
    let gewonnen = 0;
    for (let s = 1; s <= 100; s++) {
      const p = R.neuePartie(l),
        z = wuerfel(s * 5),
        verraten = [];
      p.hand = wuerfel(s * 13 + 3);
      for (let i = 0; i < 40 && !R.sieger(p); i++) {
        const t = tippFuer(p, [], verraten);
        if (!t.satt) {
          if (!verraten.includes(t.kennung)) verraten.push(t.kennung);
          ziehe(p, t);
          continue;
        }
        const alle = p.auslage.flatMap((x, platz) => (x ? x.w.map((w, ecke) => ({ platz, ecke, b: t.b, w, da: x.zeigt.includes(ecke) })) : [])),
          da = alle.filter((m) => m.da && t.frei - m.w >= R.KLEINSTER && t.frei - m.w !== t.warnung?.w),
          paar = t.paar && alle.filter((m) => t.paar.includes(m.platz) && !m.da);
        ziehe(p, z.wahl(paar?.length ? paar : da.length ? da : alle));
      }
      gewonnen += R.sieger(p) === "ich";
    }
    assert.ok(gewonnen <= hoechstens, `${id}: ${gewonnen}`);
  }
});

test("Notizen: Zahl ist fertig, bleibt am selben Teil, lässt sich streichen", () => {
  assert.deepEqual(["8", "80", "1", "11", "110", "35"].map(vollstaendig), [false, true, false, false, true, true]);
  const b = baueBuch(),
    t = level[1].teile[0];
  assert.ok(b.leer());
  b.schreib(t, 0, 80);
  b.schreib(level[1].teile[1], 0, 90);
  assert.deepEqual(b.lies(R.trageEin(t, 0)), { 0: 80 }); // auch nachdem die Zahl aufgedruckt wurde
  assert.deepEqual(b.lies(level[1].teile[2]), {});
  b.streiche(t, 0);
  assert.deepEqual(b.lies(t), {});
  assert.ok(!b.leer());
  b.leere();
  assert.ok(b.leer());
});

test("Namen der Teile im Satz", () => {
  assert.equal(benenne({ art: "gleichschenklig", farbe: 2 }), "das rote gleichschenklige Dreieck");
  assert.equal(benenne({ art: "gleichschenklig", farbe: 2 }, true), "am roten gleichschenkligen Dreieck");
  assert.equal(benenne({ art: "raute", farbe: 6 }, true), "an der rosa Raute");
  assert.equal(benenne({ art: "trapez", farbe: 0 }), "das blaue gleichschenklige Trapez");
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
    const nur = R.neuePartie(l); // nur die aufgedruckten Zahlen
    nur.auslage = nur.auslage.map((t) => ({ ...t, w: t.zeigt.map((e) => t.w[e]) }));
    assert.equal(R.loese(nur, l.allein), null, `${l.id} geht ohne Rechnen auf`);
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
