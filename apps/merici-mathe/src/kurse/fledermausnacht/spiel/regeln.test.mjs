import assert from "node:assert/strict";
import { test } from "node:test";
import { ANLAGEN } from "./karten.js";
import { KAPITEL } from "./level.js";
import {
  HOEHLE, PLAETZE, abend, baueKarte, beginn, bestes, falterZurueck, fliege, heimwege, messe, mitAugenmass, nachbarn, restDerNacht, wegZwischen,
    wendepunkt, wo, zufallsLevel,
} from "./regeln.js";

const alle = KAPITEL.flatMap((k) => k.level),
  feste = alle.filter((l) => !l.zufall),
  spiele = (k, runden) => {
    let st = beginn(k);
    runden.forEach((runde, i) => {
      if (i) st = abend(k, st);
      for (const o of runde) st = fliege(k, st, o);
    });
    return st;
  };

test("Karten: Angaben passen zum Grundriss, Wege kreuzen sich nicht", () => {
  for (const l of feste) {
    const a = ANLAGEN[l.anlage];
    assert.equal(l.laengen.length, a.wege.length, l.id);
    assert.equal(l.plaetze.length, a.orte.length - 1, l.id);
    assert.equal(l.falter.length, a.orte.length - 1, l.id);
    for (const [i, o] of baueKarte(l).orte.entries()) {
      assert.ok(PLAETZE[o.platz], `${l.id} Ort ${i}`);
      if (i && !o.beere) assert.ok(o.falter >= 1 && o.falter <= 3);
    }
    assert.equal(new Set(l.plaetze.filter(Boolean)).size, l.plaetze.filter(Boolean).length, `${l.id}: Platz doppelt`);
  }
  const drei = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (const [name, { orte, wege }] of Object.entries(ANLAGEN))
    for (const [i, [a, b]] of wege.entries())
      for (const [c, d] of wege.slice(i + 1)) {
        if ([a, b].includes(c) || [a, b].includes(d)) continue;
        const [A, B, C, D] = [a, b, c, d].map((x) => orte[x]);
        assert.ok(!(drei(A, B, C) * drei(A, B, D) < 0 && drei(C, D, A) * drei(C, D, B) < 0), `${name}: ${a}-${b} kreuzt ${c}-${d}`);
      }
});

test("Jedes feste Level ist schaffbar, das Musterspiel bringt den Bestwert heim", () => {
  for (const l of feste) {
    const k = baueKarte(l),
      b = bestes(k, beginn(k), k.naechte),
      st = spiele(k, b.runden);
    assert.equal(st.phase, "daheim", l.id);
    assert.equal(st.daheim, b.falter, l.id);
    assert.ok(b.falter > l.ziel, `${l.id}: Bestwert ${b.falter} liegt nicht über dem Ziel`);
    if (k.naechte > 1) assert.ok(bestes(k, beginn(k), k.naechte - 1).falter < l.ziel, `${l.id}: eine Nacht ist überflüssig`);
  }
});

test("Rechnen reicht, Raten, Überschlagen und Kommafehler nicht", () => {
  const soll = [0.9, 0.7, 0.5];
  KAPITEL.forEach((kap, stufe) => {
    for (const l of kap.level.filter((x) => !x.zufall)) {
      const k = mitAugenmass(baueKarte(l)),
        m = (art) => messe(k, art, { sieht: l.anzeige === "rest" }).sieg;
      assert.ok(m("rechnet") >= soll[stufe], `${l.id} rechnet ${m("rechnet")}`);
      for (const art of ["raet", "naechster", "halbe", "komma", "augenmass", "ueberschlag"]) assert.ok(m(art) <= 0.36, `${l.id} ${art} ${m(art)}`);
      // Stufe 2 lebt von den Hundertsteln: Runden auf Zehntel genügt nicht
      if (stufe === 1) assert.ok(m("zehntel") <= 0.36, `${l.id} zehntel ${m("zehntel")}`);
    }
  });
});

test("Beeren werden in jedem Level mit Beeren gebraucht", () => {
  for (const l of feste.filter((x) => x.beeren)) {
    const k = baueKarte({ ...l, beeren: l.beeren }),
      ohne = { ...k, orte: k.orte.map((o) => ({ ...o, beere: 0 })) };
    assert.ok(bestes(ohne, beginn(ohne), k.naechte).falter < l.ziel, l.id);
  }
});

test("Zufallskarten: schaffbar, gleiche Saat gleiche Karte, Rechnen schlägt Raten", () => {
  let kann = 0,
    raet = 0,
    ueber = 0;
  for (let s = 1; s <= 60; s++) {
    const l = zufallsLevel(s * 7919),
      k = baueKarte(l),
      b = bestes(k, beginn(k), k.naechte);
    assert.deepEqual(zufallsLevel(s * 7919), l);
    assert.ok(b.falter >= l.ziel && l.ziel >= 4);
    assert.equal(spiele(k, b.runden).daheim, b.falter);
    kann += messe(k, "rechnet", { partien: 40 }).sieg / 60;
    raet += messe(k, "halbe", { partien: 40 }).sieg / 60;
    ueber += messe(k, "ueberschlag", { partien: 40, sieht: false }).sieg / 60;
  }
  assert.ok(kann > 0.6 && raet < 0.2 && ueber < 0.2, `rechnet ${kann}, halbe ${raet}, überschlägt ${ueber}`);
});

const klein = baueKarte({ anlage: "tal", kraft: 100, laengen: [40, 60, 105, 20, 90, 90, 90, 90, 90, 90],
  plaetze: ["laterne", "pilze", "muehle", "zelt", "teich"], falter: [2, 1, 1, 1, 1], beeren: { 3: 45 }, ziel: 2 });
test("Fliegen: genau 0 reicht, 0,05 km zu wenig nicht", () => {
  let st = fliege(klein, beginn(klein), 1);
  assert.deepEqual([st.rest, st.beutel, st.falter[1]], [60, 2, 0]);
  assert.equal(fliege(klein, st, 5), null, "kein Weg");
  const beere = fliege(klein, st, 3);
  assert.equal(beere.rest, 85);
  const zurueck = fliege(klein, beere, 1);
  assert.equal(fliege(klein, zurueck, 3).rest, 45, "Beeren gibt es je Nacht einmal");
  const zuWeit = fliege(klein, beginn(klein), 3);
  assert.deepEqual([zuWeit.phase, zuWeit.fehlt], ["schlaeft", 5]);
  st = fliege(klein, fliege(klein, beginn(klein), 2), 0);
  assert.equal(st.phase, "schlaeft");
  const genau = { ...klein, kraft: 80 };
  st = fliege(genau, fliege(genau, beginn(genau), 1), HOEHLE);
  assert.deepEqual([st.phase, st.rest, st.daheim], ["daheim", 0, 2]);
  assert.equal(fliege(genau, st, 1), null, "nach der Heimkehr ist die Nacht vorbei");
});
test("Einschlafen: Fang weg, Falter zurück, Wendepunkt stimmt", () => {
  const start = beginn(klein),
    a = fliege(klein, start, 1),
    b = fliege(klein, a, 4);
  assert.deepEqual([b.phase, b.verloren, b.beutel, b.daheim, b.fehlt], ["schlaeft", 2, 0, 0, 30]);
  assert.deepEqual(falterZurueck(klein, start), start.falter);
  const w = wendepunkt(klein, start)(b.flug);
  assert.equal(w.gut.ort, 1);
  assert.equal(w.schlecht.phase, "schlaeft");
  assert.equal(restDerNacht(klein, a).falter, 0);
  assert.deepEqual(heimwege(klein).slice(0, 4), [0, 40, 60, 60]);
});
test("Zweite Nacht: volle Kraft, neue Beeren, geholte Falter fehlen", () => {
  const n = abend(klein, spiele(klein, [[1, 0]]));
  assert.deepEqual([n.nacht, n.daheim, n.rest, n.falter[1], n.beeren[3]], [2, 2, 100, 0, 45]);
  assert.equal(nachbarn(klein, 0).length, 3);
  assert.equal(wegZwischen(klein, 4, 0), -1);
});

test("Texte: kurz, ohne Gedankenstriche und Sternchen", () => {
  assert.equal(new Set(alle.map((l) => l.id)).size, alle.length);
  assert.ok(alle.at(-1).zufall);
  for (const l of alle) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, ...(l.neu ? [l.neu] : [])]) {
      assert.ok(t.length <= (t === l.neu ? 135 : 112), `${l.id}: ${t.length} Zeichen`);
      assert.ok(!/[–—*]/.test(t), t);
    }
    if (!l.zufall) assert.ok(l.text.includes(`mindestens ${l.ziel} Falter`), l.id);
  }
  for (const p of Object.keys(PLAETZE)) for (const w of ["bei", "von", "zu"]) assert.ok(!wo(p, w).includes("undefined"), p);
  assert.deepEqual([wo("muehle", "zu"), wo("teich"), wo("pilze", "von"), wo("zelt", "zu")],
    ["zur Mühle", "beim Teich", "von den Pilzen", "zum Zelt"]);
});
