import assert from "node:assert/strict";
import test from "node:test";
import { KAPITEL } from "./level.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import * as R from "./regeln.js";
import { tipp, weiterPlan } from "./tipps.js";

const alle = KAPITEL.flatMap((k) => k.level),
  feste = alle.filter((l) => !l.zufall);
const lage = (o) => ({ punkte: 5, ziel: 1, sterne: [], kraehen: [], ...o });
const OHNE = ["raet", "berg", "zickzack", "bild", "vertauscht", "nurHoehe", "ohneKraehen"];
const n = (k) => (["raet", "zickzack", "nurHoehe"].includes(k) ? 200 : 1);

test("Level: Form, Kürzel, Texte", () => {
  assert.equal(KAPITEL.length, 3);
  assert.equal(new Set(alle.map((l) => l.id)).size, alle.length);
  assert.ok(alle.at(-1).zufall);
  for (const l of alle) {
    assert.match(l.id, /^ballon-(\d+|zufall)$/);
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.name, l.text, l.tipp]) assert.doesNotMatch(t, /[–—*]/);
    assert.ok(l.text.length <= 115 && l.tipp.length <= 125, l.id + " " + l.text.length + " " + l.tipp.length);
  }
});
test("Jedes feste Level ist schaffbar, der Plan des Lösers hält der Fahrt stand", () => {
  for (const l of feste) {
    const g = R.lageAus(l),
      b = R.loese(g);
    assert.ok(b && b.sterne >= g.ziel, l.id);
    assert.ok(b.plan.length <= g.punkte);
    assert.equal(R.zuSteil(R.fahrplan(b.plan)).length, 0);
    const f = R.fahre(g, R.fahrplan(b.plan));
    assert.ok(f.geschafft, l.id);
    assert.equal(f.sterne.length, b.sterne, l.id);
  }
});
test("Feste Level: ohne Übertragen in den Graphen kommt man nicht durch, mit Rechnen in Stufe 1 und 2 immer", () => {
  for (const l of feste) {
    const g = R.lageAus(l);
    for (const k of OHNE) if (k !== "berg" || l !== feste[0]) assert.ok(R.erfolg(g, k, n(k)) <= 0.1, l.id + " " + k + " " + R.erfolg(g, k, n(k)));
  }
  for (const l of [...KAPITEL[0].level, ...KAPITEL[1].level]) assert.equal(R.erfolg(R.lageAus(l), "rechnet", 1), 1, l.id);
});
test("Einmal hoch und runter reicht ab Level 2 nie, ab Level 3 braucht man mindestens 3 Punkte", () => {
  feste.forEach((l, i) => {
    const g = R.lageAus(l);
    if (i > 0) assert.ok((R.loese(g, 1)?.sterne ?? 0) < g.ziel, l.id);
    if (i > 1) assert.ok((R.loese(g, 2)?.sterne ?? 0) < g.ziel, l.id);
  });
});
test("Die Tabelle wird gebraucht: der beste Plan ohne die graue Krähe geht schief", () => {
  for (const l of feste.filter((q) => q.tabelle !== undefined)) {
    const g = R.lageAus(l);
    assert.ok(!R.fahre(g, R.fahrplan(R.loese({ ...g, kraehen: g.kraehen.filter((k) => !k.tabelle) }).plan)).heil, l.id);
  }
});
test("Zufall: 60 Türme schaffbar, Können lohnt sich", () => {
  const sum = {};
  for (let s = 1; s <= 60; s++) {
    const g = R.neuerTurm(s * 7919),
      b = R.loese(g);
    assert.ok(b.sterne >= g.ziel && g.ziel >= 3, "Saat " + s);
    assert.ok((R.loese(g, 2)?.sterne ?? 0) < g.ziel, "zwei Punkte reichen, Saat " + s);
    assert.ok(R.fahre(g, R.fahrplan(b.plan)).geschafft);
    for (const k of g.kraehen) for (const [, h] of k.weg) assert.ok(h >= 1 && h <= 8);
    for (const k of Object.keys(R.KINDER)) sum[k] = (sum[k] ?? 0) + R.erfolg(g, k, n(k) > 1 ? 10 : 1, s) / 60;
  }
  assert.ok(sum.rechnet >= 0.5, "rechnet " + sum.rechnet);
  for (const k of OHNE) assert.ok(sum[k] < 0.1, k + " " + sum[k]);
});
test("Krähe: genau 1 m Abstand reicht, weniger nicht", () => {
  const g = lage({ kraehen: [{ weg: [[3, 4], [5, 4]] }], sterne: [{ h: 6, von: 6, bis: 7 }] });
  assert.ok(R.fahre(g, R.fahrplan([[3, 5], [5, 5], [6, 6]])).heil);
  assert.ok(R.fahre(g, R.fahrplan([[3, 3], [5, 3]])).heil);
  const f = R.fahre(g, R.fahrplan([[6, 6]]));
  assert.ok(Math.abs(f.treffer.t - 3) < 1e-9);
  assert.equal(f.sterne.length, 0);
  // das Beispiel aus dem Plan
  assert.ok(R.fahre(g, R.fahrplan([[3, 6], [7, 6]])).geschafft);
  // mitten im Stück: Abstand unterschritten bei t = 3,5
  assert.ok(Math.abs(R.fahre(lage({ kraehen: [{ weg: [[2, 5], [6, 5]] }] }), R.fahrplan([[2, 1], [5, 7]])).treffer.t - 3.5) < 1e-9);
});
test("Unfallstelle: sichtbar näher als 1 m, nie vor dem Unfall und nie nach der Krähe", () => {
  const g = lage({ kraehen: [{ weg: [[3, 4], [5, 4]] }] }),
    p = R.fahrplan([[6, 6]]),
    u = R.unfallStelle(g, p, R.fahre(g, p).treffer);
  assert.ok(Math.abs(u.t - 3.2) < 1e-9 && Math.abs(u.h - 3.2) < 1e-9 && u.kh === 4);
  const z = wuerfel(4);
  for (let i = 0; i < 400; i++) {
    const l = R.lageAus(z.wahl(feste)),
      plan = R.fahrplan(R.KINDER.raet(l, z)),
      T = R.fahre(l, plan).treffer;
    if (!T) continue;
    const s = R.unfallStelle(l, plan, T);
    assert.ok(s.t >= T.t - 1e-9 && s.t <= l.kraehen[T.kraehe].weg.at(-1)[0] + 1e-9 && Math.abs(s.h - s.kh) < 1);
  }
});
test("Krähe, die mitsteigt, stört auf der Parallelen nicht", () => {
  const g = lage({ kraehen: [{ weg: [[4, 4], [8, 8]] }] });
  assert.ok(R.fahre(g, R.fahrplan([[4, 3], [8, 7]])).heil);
  assert.ok(!R.fahre(g, R.fahrplan([[4, 3], [6, 6]])).heil);
});
test("Stern: nur bei offenem Fenster, auch im Vorbeifahren und genau am Rand", () => {
  const g = lage({ sterne: [{ h: 4, von: 4, bis: 5 }] });
  assert.equal(R.fahre(g, R.fahrplan([[6, 6]])).sterne[0].t, 4);
  assert.equal(R.fahre(g, R.fahrplan([[3, 6], [5, 4], [6, 2]])).sterne[0].t, 5);
  assert.equal(R.fahre(g, R.fahrplan([[2, 4], [3, 2]])).sterne.length, 0);
});
test("Maus: Treffen zählt erst nach dem ersten Stern", () => {
  const g = lage({ sterne: [{ h: 1, von: 6, bis: 7 }], maus: { weg: [[0, 0], [12, 6]] } });
  assert.equal(R.fahre(g, R.fahrplan([[2, 4], [6, 1]])).maus, null);
  const f = R.fahre(g, R.fahrplan([[6, 1], [8, 5]]));
  assert.ok(f.maus && f.maus.t > 6 && f.geschafft);
});
test("Zu steil: höchstens 2 m je Sekunde", () => {
  assert.equal(R.zuSteil(R.fahrplan([[3, 6]])).length, 0);
  assert.deepEqual(R.zuSteil(R.fahrplan([[3, 7]])).map((q) => [q.dt, q.dh]), [[3, 7]]);
  assert.equal(R.zuSteil(R.fahrplan([[11, 3]])).length, 1);
});
test("Tabelle und Rückmeldung", () => {
  assert.deepEqual(R.tabelle([[4, 6], [6, 6], [9, 3]]), [[4, 6], [5, 6], [6, 6], [7, 5], [8, 4], [9, 3]]);
  assert.deepEqual(R.dabei(R.fahrplan([[4, 4], [8, 4]]), { von: 2, bis: 5 }), [2, 4]);
});
test("Tipps: Was Stufe 3 verrät, gehört zu einem Plan, der das Ziel erreicht und die übrigen Punkte behält", () => {
  const schreib = { m: (x) => x + " m", punkt: ([t, h]) => `(${t} | ${h})` },
    w = wuerfel(12),
    arten = new Set(),
    mausIn = new Set(),
    trifft = (g, k, p) => !!R.fahre({ ...g, kraehen: [k] }, R.fahrplan(p)).treffer;
  for (const l of alle)
    for (const s of l.zufall ? [1, 2, 3, 4, 5, 6, 7, 8] : [1]) {
      const g = R.lageAus(l, s * 77),
        ganz = R.KINDER.plant(g),
        plaene = [[], R.KINDER.ohneKraehen(g), R.KINDER.rechnet(g), ...ganz.map((q) => ganz.filter((x) => x !== q))];
      for (let i = 0; i < 12; i++) plaene.push(R.KINDER.raet(g, w).slice(0, w.ganz(1, g.punkte)));
      for (const p of plaene) {
        const vorher = JSON.stringify(p),
          [zwei, drei] = [2, 3].map((n) => tipp(g, p, n, schreib)),
          sicher = R.fahre(g, R.fahrplan(p)).geschafft && !R.zuSteil(R.fahrplan(p)).length;
        assert.equal(JSON.stringify(p), vorher);
        for (const t of [zwei, drei]) {
          arten.add(t.art);
          if (t.grund?.maus) mausIn.add(l.id);
          assert.ok(!/undefined|NaN|null|[–—]/.test(t.text) && t.text.length < 130, t.text);
        }
        assert.equal(drei.art === "fertig", sicher, l.id + vorher);
        if (sicher) continue;
        assert.equal(zwei.ziel ?? zwei.hoehe, undefined, "Stufe 2 nennt keine neue Stelle");
        const { weg, neu, plan } = weiterPlan(g, R.ordne(p)),
          bleibt = p.filter((q) => !weg.includes(q)),
          mit = (q) => (R.loese(g, g.punkte, null, [...bleibt, q])?.sterne ?? 0) >= g.ziel;
        assert.ok(plan.length <= g.punkte && R.fahre(g, R.fahrplan(plan)).geschafft && !R.zuSteil(R.fahrplan(plan)).length);
        // Die Begründung stimmt: Ohne den Punkt gibt es diesen Unfall wirklich, und versprochener Abstand ist schon da
        for (const t of [zwei, drei]) {
          const { q, kraehe, maus, stern, dort } = t.grund ?? {},
            ohne = plan.filter((x) => String(x) !== String(q));
          if (kraehe) assert.ok(trifft(g, kraehe, ohne) && !trifft(g, kraehe, plan), `${l.id} ${vorher}: ${t.text}`);
          if (maus) assert.ok(!R.fahre({ ...g, kraehen: [] }, R.fahrplan(ohne)).maus && R.fahre(g, R.fahrplan(plan)).maus);
          if (maus && dort) assert.ok(Math.abs(R.hoehe(g.maus.weg, q[0]) - q[1]) < 1e-6);
          if (stern && dort) assert.ok(stern.h === q[1] && stern.von <= q[0] && stern.bis >= q[0]);
          if (/So hält der Ballon Abstand/.test(t.text)) {
            const danach = [...p.filter((x) => String(x) !== String(t.weg)), t.ziel];
            assert.ok(!trifft(g, kraehe, danach) && !R.zuSteil(R.fahrplan(danach)).length, `${l.id} ${vorher}: ${t.text}`);
          }
        }
        if (drei.ziel) assert.ok(mit(drei.ziel), `${l.id} ${vorher}: ${drei.text}`);
        else if (drei.hoehe !== undefined) assert.ok(neu.some((q) => q[1] === drei.hoehe && mit(q)), drei.text);
        // Mit leerem Papier bleibt mindestens die Hälfte zu tun
        if (!p.length) assert.ok(drei.ziel ? plan.length > 1 : drei.hoehe !== undefined, l.id);
      }
      // Wer den Tipps folgt, kommt an
      let p = [];
      if (!l.zufall) assert.ok(tipp(g, p, 3, schreib).grund.dort, `${l.id}: Der erste Punkt liegt an einem offenen Fenster`);
      for (let i = 0; i < 9 && !(p.length && R.fahre(g, R.fahrplan(p)).geschafft); i++) {
        const t = tipp(g, p, 3, schreib);
        p = p.filter((q) => String(q) !== String(t.weg));
        p.push(t.ziel ?? weiterPlan(g, R.ordne(p)).neu.find((q) => q[1] === t.hoehe));
      }
      assert.ok(R.fahre(g, R.fahrplan(p)).geschafft, l.id);
    }
  for (const a of ["stern", "kraehe", "tabelle", "stoert", "ziehen", "punkt", "hoehe", "fertig", "maus"]) assert.ok(arten.has(a), a);
  assert.ok(mausIn.has("ballon-8"), "Wo es um die Maus geht, kommt sie in den Tipps vor");
});
