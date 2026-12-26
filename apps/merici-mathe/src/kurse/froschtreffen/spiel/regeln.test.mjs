import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { folgt, rat } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
const lage = (mehr) => ({ ende: 30, partner: [{ art: "blau", m: 3, b: 2 }], beeren: [], ziel: 0, weiten: [1, 6], starts: [0, 12], ...mehr });

test("Aufbau und Texte der Level", () => {
  assert.equal(KAPITEL.length, 3);
  assert.equal(LEVEL.length, 10);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, 10);
  assert.ok(LEVEL.at(-1).zufall);
  for (const l of LEVEL) {
    assert.match(l.id, /^sprung-(\d+|zufall)$/);
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, l.neu ?? ""]) {
      assert.ok(t.length <= 115, `${l.id}: ${t.length} Zeichen`);
      assert.doesNotMatch(t, /[—–*!]/, t);
    }
  }
});

test("gleich und treffen: alle Fälle", () => {
  const l = lage(),
    p = l.partner[0],
    art = (a, q = p, m = l) => R.treffen(m, a, q).art;
  assert.deepEqual(R.gleich({ m: 2, b: 4 }, p), { x: 2, feld: 8 });
  assert.equal(art({ m: 2, b: 4 }), "treffen");
  assert.equal(art({ m: 5, b: 1 }), "luft"); // x = 0,5
  assert.equal(art({ m: 3, b: 4 }), "nie");
  assert.equal(art({ m: 5, b: 4 }), "auseinander");
  assert.equal(art({ m: 2, b: 12 }), "dahinter"); // Feld 32
  assert.equal(art({ m: 2, b: 11 }), "treffen"); // Feld 29
  assert.equal(art({ m: 2, b: 4 }, { ...p, von: 9, bis: 12 }), "anderswo");
  assert.equal(art({ m: 1, b: 2 }, { m: -2, b: 23 }), "treffen"); // 7 Sprünge, Feld 9
});

test("Beeren zählen am Start und am letzten Feld, mit dem Emu endet der Lauf", () => {
  const l = lage({ beeren: [4, 8, 30], ziel: 3 });
  assert.equal(R.laufe(l, { m: 2, b: 4 }).beeren.length, 3);
  assert.equal(R.laufe(l, { m: 2, b: 4 }).sieg, true);
  const e = R.laufe({ ...l, emu: { m: 1, b: 7 } }, { m: 2, b: 4 }); // nach 3 Sprüngen beide auf 10
  assert.equal(e.n, 3);
  assert.equal(e.sieg, false);
  assert.deepEqual(e.geschafft, [true]); // Blau vorher auf 8
  assert.equal(R.laufe({ ...l, emu: { m: 1, b: 5 } }, { m: 2, b: 4 }).beeren.length, 1);
});

test("Umformung: jede Zeile hat dieselbe Lösung", () => {
  for (let m = 1; m <= 6; m++)
    for (let b = 0; b <= 14; b++)
      for (const p of [{ m: 1, b: 14 }, { m: 3, b: 7 }, { m: -2, b: 25 }, { m: 5, b: 1 }]) {
        const u = R.umformung({ m, b }, p),
          ende = u.zeilen.at(-1);
        if (m === p.m) {
          assert.equal(!!u.falsch, true);
          assert.equal(ende.links.m, 0);
          assert.equal(ende.rechts.m, 0);
          continue;
        }
        const x = R.gleich({ m, b }, p).x;
        for (const z of u.zeilen) assert.ok(Math.abs(R.feld(z.links, x) - R.feld(z.rechts, x)) < 1e-9);
        const [mit, ohne] = ende.links.m ? [ende.links, ende.rechts] : [ende.rechts, ende.links];
        assert.deepEqual([mit.m, mit.b, ohne.m], [1, 0, 0]);
        assert.ok(Math.abs(ohne.b - x) < 1e-9);
      }
});

const LAGEN = FEST.flatMap((l) => R.lagen(l).map((q, i) => ({ q, i, stufe: KAPITEL.findIndex((k) => k.level.includes(l)) })));

test("feste Lagen: mehrere Lösungen, der Anfang gewinnt nicht, kein Start doppelt", () => {
  for (const { q, i } of LAGEN) {
    const s = R.loesungen(q);
    assert.ok(s.length >= 3, `${q.id} Tag ${i + 1}`);
    assert.ok(R.einstellungen(q).some((a) => a.m === q.vor.m && a.b === q.vor.b), q.id + ": Anfang erlaubt");
    assert.equal(R.laufe(q, q.vor).sieg, false, q.id);
    assert.equal(R.messe([q], "plant", { n: 40 }), 1);
    const da = R.alle(q).map((p) => p.b);
    assert.equal(new Set(da).size, da.length);
  }
});

test("Durchdrehen bringt nichts: ab Level 2 keine Lösung mit Start 0 oder 1, keine in den ersten Läufen", () => {
  for (const { q, i } of LAGEN.slice(1)) {
    assert.ok(R.loesungen(q).every((a) => a.b >= 2), `${q.id} Tag ${i + 1}`);
    assert.ok(R.frueh(q) >= (q.id === "sprung-2" ? 4 : R.STUR), `${q.id} Tag ${i + 1}: ${R.frueh(q)}`);
  }
  for (const l of FEST.slice(2)) assert.ok(R.messe(R.lagen(l), "stur", { n: 200, tage: 3 }) <= 0.1, l.id);
});

test("für einen Partner rechnen reicht oft, ohne Rechnen klappt es selten", () => {
  FEST.forEach((l, i) => {
    const mess = (kind) => R.messe(R.lagen(l), kind, { n: 300 });
    assert.ok(R.messe(R.lagen(l), "alle", { n: 100 }) >= 0.8, l.id + " alle");
    // Stufe 3: etwa die Hälfte. Bei drei Partnern (Level 8, Tag 2) sind es 49,9 %, darum 0,45 wie im Erzeuger
    for (const { q, stufe } of LAGEN.filter((x) => x.q.id === l.id))
      assert.ok(R.einerReicht(q) >= [0.8, 0.55, 0.45][stufe], `${l.id} einer ${R.einerReicht(q)}`);
    if (i > 1) for (const k of ["raet", "gleicheWeite", "einSprung", "beeren", "tastet"]) assert.ok(mess(k) <= 0.3, `${l.id} ${k} ${mess(k)}`);
  });
});

test("der Emu verdirbt mindestens eine sonst gute Einstellung", () => {
  for (const { q } of LAGEN.filter((x) => x.q.emu)) {
    const ohne = R.einstellungen(q).filter((a) => R.laufe({ ...q, emu: null, ziel: 0 }, a).sieg);
    assert.ok(ohne.some((a) => R.laufe(q, a).emu), q.id);
  }
});

test("Zufall: 60 Saaten je Art schaffbar, gleiche Saat gibt gleiche Lage", () => {
  for (const art of R.ARTEN)
    for (let s = 0; s < 60; s++) {
      const l = R.erzeuge(s * 7919 + 3, art),
        g = R.loesungen(l),
        n = `${art.name} ${s}`;
      assert.ok(g.length >= 3 && g.length <= 5, n);
      assert.ok(g.every((a) => a.b >= 2) && R.frueh(l) >= R.STUR, n);
      assert.ok(R.einerReicht(l) >= art.einer, n);
      assert.ok(l.vor && !R.laufe(l, l.vor).sieg);
      assert.equal(R.besetzt(l, l.vor.b), null);
      if (!s) assert.deepEqual(l, R.erzeuge(3, art));
    }
});

test("Tippstufen: Stufe 3 führt aus jedem Stand zu einer Lösung und lässt eine Entscheidung offen", () => {
  const zufall = R.ARTEN.flatMap((art) => Array.from({ length: 6 }, (_, s) => ({ q: R.erzeuge(s * 71 + 9, art) })));
  for (const { q } of [...LAGEN, ...zufall])
    for (const ein of R.einstellungen(q))
      for (const gelaufen of [false, true]) {
        const zwei = rat(q, ein, 2, gelaufen),
          drei = rat(q, ein, 3, gelaufen);
        for (const { text } of [zwei, drei]) {
          assert.ok(text.length <= 160, `${text.length}: ${text}`);
          assert.doesNotMatch(text, /[—–*!]|undefined|NaN/, text);
          assert.doesNotMatch(text, /Weite|Startfeld|Sprungweite|· x/, "nennt keine Einstellung: " + text);
        }
        assert.ok(drei.hilft, drei.text);
        const passt = R.einstellungen(q).filter((a) => folgt(q, a, drei.hilft, ein));
        assert.ok(passt.some((a) => R.laufe(q, a).sieg), `${q.id} ${ein.m}x + ${ein.b}: ${drei.text}`);
        if (!R.laufe(q, ein).sieg) assert.ok(!passt.some((a) => a.m === ein.m && a.b === ein.b), "der Tipp ändert etwas: " + drei.text);
        assert.ok(zwei.wer.every((i) => R.alle(q)[i]) && drei.felder.every((f) => f >= 0 && f <= q.ende));
        // Stufe 2 und 3 meinen dasselbe Känguru
        if (drei.wer.length) assert.deepEqual(zwei.wer, drei.wer, zwei.text + " / " + drei.text);
        const zusammen = R.loesungen(q).some((a) => new Set(q.partner.map((p) => R.treffen(q, a, p).x)).size === 1);
        if (/klappt es diesmal aber nicht/.test(zwei.text)) assert.ok(!zusammen, `${q.id} ${ein.m}x + ${ein.b}: ${zwei.text}`);
        // Führt der gemeinsame Punkt zum Ziel, kommt er vor dem ersten Lauf zuerst
        if (zusammen && q.partner.length > 1 && !gelaufen && drei.wer.length) assert.equal(drei.wer.length, q.partner.length, drei.text);
        // Nur Texte, die von der Stellung der Räder sprechen, hängen daran
        assert.equal(zwei.haengt === "b", /vor dir|hinter dir/.test(zwei.text), zwei.text);
      }
  assert.match(rat(LAGEN.find(({ q }) => q.id === "sprung-3").q, { m: 4, b: 4 }, 2).text, /Bis zum Wasserloch sind es 6 Felder/);
});
