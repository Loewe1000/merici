import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { druecke, KINDER, spiele } from "./kinder.js";
import { KAPITEL, PLAENE } from "./level.js";
import * as R from "./regeln.js";
import { aussichtslos, daneben, LAENGSTER, nachLauf, tippStufen } from "./worte.js";

const alle = KAPITEL.flatMap((k) => k.level),
  fest = alle.filter((l) => !l.zufall),
  BEST = [1, 1, 2, 2, 1, 2, 3, 1, 2];
const quote = (lage, kind, n = 150) => {
  const z = wuerfel(3);
  let g = 0;
  for (let i = 0; i < n; i++) g += spiele(lage, kind, z);
  return (g / n) * 100;
};
function spieleFolge(lage, folge) {
  let stand = R.anfang(lage);
  for (const e of folge) {
    const q = R.rolle(lage, stand, e);
    assert.equal(q.tiere.length, 0);
    stand = q.stand;
  }
  return stand;
}

test("Abdrücke: Kreisgeometrie", () => {
  const xs = (e) => R.drucke(e).map((p) => +p.x.toFixed(2));
  assert.deepEqual(xs({ r: 1, winkel: [180] }), [3.14, 9.42]);
  assert.deepEqual(xs({ r: 1, winkel: [0] }), [0, 6.28, 12.57]);
  assert.deepEqual(xs({ r: 2, winkel: [90, 180] }), [3.14, 6.28]);
  assert.ok(R.drucke({ r: 0.5, winkel: [350] }).every((p) => p.x <= R.LANG));
});
test("Treffen heißt berühren", () => {
  assert.ok(R.trifftStein(4.45, { x: 4 }) && !R.trifftStein(4.55, { x: 4 }));
  assert.ok(R.trifftTier(4.35, { von: 4.5, bis: 6 }) && !R.trifftTier(4.25, { von: 4.5, bis: 6 }) && R.trifftTier(6.15, { von: 4.5, bis: 6 }));
});
test("Tier getroffen: Lauf verbraucht, nichts gefärbt", () => {
  const lage = R.lageVon({ steine: [3.1], tiere: [{ art: "katze", von: 9, bis: 10 }], laeufe: 2 }),
    q = R.rolle(lage, R.anfang(lage), { r: 1, winkel: [180] });
  assert.deepEqual([q.tiere, q.neu, q.stand.lauf, q.stand.farben], [[0], [], 1, [[]]]);
});
test("Geteilter Stein braucht zwei Läufe, zwei Kleckse im selben Lauf zählen einmal", () => {
  const lage = R.lageVon({ steine: ["3.1*"], laeufe: 3, kleckse: 2 }),
    a = R.rolle(lage, R.anfang(lage), { r: 0.5, winkel: [340, 10] }).stand;
  assert.deepEqual(a.farben, [[0]]);
  assert.ok(!R.gewonnen(lage, a));
  assert.ok(R.gewonnen(lage, R.rolle(lage, a, { r: 1, winkel: [180] }).stand));
});
test("feste Level: schaffbar, Bestwerte stimmen, Ziel ist erreichbar", () => {
  fest.forEach((l, i) => {
    const lage = R.lageVon(l),
      f = R.loese(lage);
    assert.ok(f, l.id);
    assert.equal(f.length, BEST[i], l.id);
    assert.ok(f.length <= l.laeufe && R.gewonnen(lage, spieleFolge(lage, f)), l.id);
    assert.ok(lage.steine.every((s) => s.x > 0.8 && s.x <= R.LANG - 0.4), l.id);
    for (const t of lage.tiere) assert.ok(lage.steine.every((s) => s.x + R.STEIN <= t.von || s.x - R.STEIN >= t.bis), l.id + " Stein an der Decke");
  });
});
test("ohne Mathematik klappt es selten, mit Rechnen meistens", () => {
  fest.forEach((l, i) => {
    const lage = R.lageVon(l),
      q = Object.fromEntries(["raet", "klein", "peilt", "rechnet"].map((k) => [k, quote(lage, k)]));
    assert.ok(q.raet <= 20, `${l.id} rät ${q.raet}`);
    assert.ok(q.klein <= (l.rad ? 75 : 20), `${l.id} klein ${q.klein}`);
    assert.ok(q.peilt <= (i < 5 ? 70 : 28), `${l.id} peilt ${q.peilt}`);
    assert.ok(q.rechnet >= 75, `${l.id} rechnet ${q.rechnet}`);
  });
});
test("nach jedem Lauf einmal Plus oder Minus: dauert viele Partien", () => {
  for (const l of fest.filter((x) => x.nurRad || x.rad))
    for (const um of [1, -1]) {
      const n = druecke(R.lageVon(l), um);
      assert.ok(n >= 6, `${l.id} ${um} nach ${n} Partien`);
    }
});
test("U = π · r gerechnet: nur dort egal, wo U schon dasteht", () => {
  for (const l of fest) if (!l.rad) assert.ok(quote(R.lageVon(l), "irrt") <= 5, l.id);
});

/** alle Stände, die rechnende, schusselige und ratende Kinder erreichen: [lage, stand, letzter Lauf] */
function* staende(partien) {
  const z = wuerfel(11),
    lagen = [...fest.map((l) => R.lageVon(l)), ...Array.from({ length: 25 }, (_, i) => R.neueStrasse(i + 1, PLAENE[i % PLAENE.length]))];
  for (const lage of lagen)
    for (const kind of ["rechnet", "schusselt", "raet", "peilt"])
      for (let i = 0; i < partien; i++) {
        let stand = R.anfang(lage);
        yield [lage, stand, null];
        while (stand.lauf < lage.laeufe && !R.gewonnen(lage, stand)) {
          const q = R.rolle(lage, stand, KINDER[kind](lage, stand, z));
          stand = q.stand;
          if (!R.gewonnen(lage, stand)) yield [lage, stand, q];
        }
      }
}
const nackt = (h) => h.replace(/<[^>]+>/g, "").replace(/\u202f|\u00a0/g, " ");
const zahl = (s) => parseFloat(s.replace(",", "."));
test("Tipp 3 rechnet richtig: Wer ihm folgt, trifft den Stein", () => {
  let geprueft = 0;
  for (const [lage, stand] of staende(12)) {
    if (stand.lauf >= lage.laeufe) continue;
    const { teil } = tippStufen(lage, stand),
      t = nackt(teil);
    if (/Beginne neu/.test(t)) continue;
    const ort = t.match(/Stein bei ([\d,]+)/),
      r = lage.rad ?? (t.match(/r=([\d,]+)/) && zahl(t.match(/r=([\d,]+)/)[1]));
    if (r) {
      const x = zahl(ort[1]),
        U = R.umfang(r),
        n = /zweimal/.test(t) ? 2 : /dreimal/.test(t) ? 3 : /viermal/.test(t) ? 4 : /Zieh/.test(t) ? 1 : 0,
        b = /fast 0/.test(t) ? 0 : x - n * U,
        w = Math.round(((b / U) * 360) / 10) * 10;
      assert.ok(b >= 0 && b <= U, `${t} b = ${b}`);
      const d = R.drucke({ r, winkel: [w % 360] });
      assert.ok(d.some((p) => R.trifftStein(p.x, { x })), t);
    } else {
      // Abstand durch Zahl der Umdrehungen gibt den Radius: auf Zehntel gerundet passt er für diese Steine
      const zwei = t.match(/Von ([\d,]+) m bis ([\d,]+)/),
        n = +(t.match(/durch (\d)/)?.[1] ?? 1),
        [x, y] = zwei ? [zahl(zwei[1]), zahl(zwei[2])] : [0, zahl(ort[1])],
        rad = Math.round(((y - x) / n / 2 / Math.PI) * 10) / 10;
      assert.ok(R.RADIEN.includes(rad), `${t} r = ${rad}`);
      const w = lage.nurRad ? [0] : R.WINKEL;
      assert.ok(w.some((a) => [x, y].every((s) => !s || R.drucke({ r: rad, winkel: [a] }).some((p) => R.trifftStein(p.x, { x: s })))), t);
    }
    geprueft++;
  }
  assert.ok(geprueft > 1000);
});
test("Rückmeldungen: passen in den freigehaltenen Platz, nennen den Lauf und den Grund", () => {
  for (const [lage, stand, q] of staende(12)) {
    if (!q || stand.lauf >= lage.laeufe) continue;
    const grau = lage.steine.filter((_, i) => !R.fertig(lage, stand, i)).length,
      geht = R.loese(lage, stand),
      s = nackt(geht ? nachLauf(lage, q, grau, R.knapp(lage, stand, q.drucke)) : aussichtslos(lage, q));
    assert.ok(s.length <= LAENGSTER.length, `${s.length} ${s}`);
    assert.ok(!/undefined|NaN|—| – /.test(s), s);
    if (!geht) assert.ok(/getroffen|trifft|neu gefärbt/.test(s) && /Beginne neu/.test(s), s);
  }
  assert.equal(daneben(null, null), "");
});
test("neue Straßen: 200 Saaten schaffbar, Steine und Decken getrennt", () => {
  for (let saat = 1; saat <= 200; saat++) {
    const plan = PLAENE[saat % PLAENE.length],
      lage = R.neueStrasse(saat, plan),
      f = R.loese(lage);
    assert.equal(f.length, plan.rollen.length);
    assert.ok(R.gewonnen(lage, spieleFolge(lage, f)));
    assert.equal(lage.steine.length, plan.steine);
    lage.steine.forEach((s, i) => assert.ok(!i || s.x - lage.steine[i - 1].x > 1.25));
    for (const t of lage.tiere) assert.ok(lage.steine.every((s) => s.x + R.STEIN < t.von || s.x - R.STEIN > t.bis));
  }
});
test("Tipps: kurz, passend, auch wenn nichts mehr geht", () => {
  for (const l of fest) {
    const lage = R.lageVon(l),
      t = tippStufen(lage, R.anfang(lage));
    assert.ok(t.gemeint.length >= 1, l.id);
    for (const s of [t.blick, t.teil]) assert.ok(nackt(s).length < 175 && !/undefined|NaN|—| – /.test(s), l.id + nackt(s));
  }
  const lage = R.lageVon(fest[8]);
  assert.match(tippStufen(lage, { lauf: 2, farben: lage.steine.map(() => []) }).blick, /Beginne neu/);
});
test("Texte", () => {
  assert.deepEqual(alle.map((l) => l.id), ["rad-1", "rad-2", "rad-3", "rad-4", "rad-5", "rad-6", "rad-7", "rad-8", "rad-9", "rad-zufall"]);
  for (const l of alle) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 116 && !/[—*]| – /.test(t), `${l.id} ${t.length} ${t}`);
    if (l.neu) assert.ok(l.neu.length <= 140 && !/[—*]| – /.test(l.neu), `${l.id} neu ${l.neu.length}`);
  }
});
