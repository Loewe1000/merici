import assert from "node:assert/strict";
import { test } from "node:test";
import { ANLAGEN } from "./karten.js";
import { laenge, lage } from "./lage.js";
import { KAPITEL } from "./level.js";
import {
  HOEHLE, PLAETZE, abend, baueKarte, beginn, bestes, falterZurueck, fliege, heimwege, messe, nachbarn, restDerNacht, wegZwischen, wendepunkt,
  wo, zufallsLevel,
} from "./regeln.js";
import { rat } from "./tipps.js";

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

/** Kreuzen sich zwei Wege oder kommen sie sich abseits eines gemeinsamen Platzes zu nah? Kleinster Abstand der Mittellinien */
function abstand(a, b, gemeinsam) {
  let d = 9;
  for (const p of a) {
    if (gemeinsam && Math.hypot(p.x - gemeinsam.x, p.y - gemeinsam.y) < 1.1) continue;
    for (const q of b) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y));
  }
  return d;
}
test("Maßstab: Jeder Weg ist so lang gezeichnet, wie sein Schild sagt, quer, hochkant und gespiegelt", () => {
  const zufall = Array.from({ length: 12 }, (_, i) => ({ ...zufallsLevel(i * 313 + 1), id: `Zufall ${i * 313 + 1}` }));
  for (const l of [...feste, ...feste.map((x) => ({ ...x, id: x.id + " gespiegelt", spiegel: !x.spiegel })), ...zufall])
    for (const [hoch, flach] of [[false, 1], [false, 0.92], [true, 1], [true, 0.85]]) {
      const k = baueKarte(l),
        { orte, wege, mass, enge } = lage(k, hoch, flach),
        name = `${l.id} ${hoch ? "hoch" : "quer"} ${flach}`;
      wege.forEach(({ punkte }, i) => {
        const w = k.wege[i],
          ist = laenge(punkte) / (w.d * mass);
        assert.ok(Math.abs(ist - 1) <= 0.04, `${name}: ${w.von}-${w.nach} mit ${w.d} ist um ${((ist - 1) * 100).toFixed(1)} % falsch`);
        // von Platzmitte zu Platzmitte
        for (const [p, o] of [[punkte[0], orte[w.von]], [punkte.at(-1), orte[w.nach]]]) assert.ok(Math.hypot(p.x - o.x, p.y - o.y) < 1e-6, name);
      });
      if (flach < 1 || l.id.endsWith("gespiegelt")) continue; // flacher nimmt die Szene nur, wenn dann nichts eng wird
      assert.ok(enge < 0.6, `${name}: zu eng (${enge.toFixed(2)})`);
      orte.forEach(({ haus: a }, i) => orte.slice(i + 1).forEach(({ haus: b }, j) => {
        const [x, y] = [Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)];
        assert.ok(x <= 0 || y <= 0 || x * y < 0.12, `${name}: Bauwerke ${i} und ${i + 1 + j} stehen ineinander`);
      }));
      wege.forEach(({ punkte }, i) => {
        const w = k.wege[i];
        orte.forEach((o, j) => j === w.von || j === w.nach
          || assert.ok(punkte.every((p) => Math.hypot(p.x - o.x, p.y - o.y) > 0.9), `${name}: ${w.von}-${w.nach} streift Platz ${j}`));
        wege.slice(i + 1).forEach((b, n) => {
          const v = k.wege[i + 1 + n],
            g = [w.von, w.nach].find((x) => x === v.von || x === v.nach);
          assert.ok(abstand(punkte, b.punkte, orte[g]) > 0.36, `${name}: ${w.von}-${w.nach} berührt ${v.von}-${v.nach}`);
        });
      });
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
  const soll = [0.9, 0.7, 0.7];
  KAPITEL.forEach((kap, stufe) => {
    for (const l of kap.level.filter((x) => !x.zufall)) {
      const k = baueKarte(l),
        m = (art) => messe(k, art, { sieht: l.anzeige === "rest" }).sieg;
      assert.ok(m("rechnet") >= soll[stufe], `${l.id} rechnet ${m("rechnet")}`);
      for (const art of ["raet", "naechster", "halbe", "komma", "ueberschlag"]) assert.ok(m(art) <= 0.36, `${l.id} ${art} ${m(art)}`);
      // Die Wege sind maßstäblich, wer gut schaut, kommt am Anfang manchmal durch, aber viel seltener als mit Rechnen
      assert.ok(m("augenmass") <= [0.45, 0.3, 0.35][stufe], `${l.id} augenmass ${m("augenmass")}`);
      assert.ok(m("scharfauge") <= 0.47, `${l.id} scharfauge ${m("scharfauge")}`);
      // Stufe 2 lebt von den Hundertsteln: Runden auf Zehntel genügt nicht
      if (stufe === 1) assert.ok(m("zehntel") <= 0.36, `${l.id} zehntel ${m("zehntel")}`);
    }
  });
});

test("Beeren werden in jedem Level mit Beeren gebraucht", () => {
  assert.ok(feste.slice(0, feste.findIndex((x) => x.beeren)).some((x) => x.anzeige === "rechnung"), "erst ein Rechenlevel ohne Beeren");
  assert.ok(!feste.find((x) => x.anzeige === "zettel").beeren, "der erste Merkzettel kommt ohne Beeren aus");
  for (const l of feste.filter((x) => x.beeren)) {
    const k = baueKarte(l),
      ohne = { ...k, orte: k.orte.map((o) => ({ ...o, beere: 0 })) };
    assert.ok(bestes(ohne, beginn(ohne), k.naechte).falter < l.ziel, l.id);
  }
});

test("Zufallskarten: schaffbar, gleiche Saat gleiche Karte, Rechnen schlägt Raten", () => {
  let kann = 0,
    raet = 0,
    ueber = 0;
  for (let s = 1; s <= 40; s++) {
    const l = zufallsLevel(s * 7919),
      k = baueKarte(l),
      b = bestes(k, beginn(k), k.naechte);
    if (s < 5) assert.deepEqual(zufallsLevel(s * 7919), l);
    assert.ok(b.falter >= l.ziel && l.ziel >= 4);
    assert.equal(spiele(k, b.runden).daheim, b.falter);
    kann += messe(k, "rechnet", { partien: 40 }).sieg / 40;
    raet += messe(k, "halbe", { partien: 40 }).sieg / 40;
    ueber += messe(k, "ueberschlag", { partien: 40, sieht: false }).sieg / 40;
  }
  assert.ok(kann > 0.6 && raet < 0.2 && ueber < 0.2, `rechnet ${kann}, halbe ${raet}, überschlägt ${ueber}`);
});

const klein = baueKarte({ anlage: "tal", kraft: 100, laengen: [40, 60, 105, 20, 90, 90, 90, 90, 90],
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

test("Tipps: Stufe 3 führt Zug für Zug zum Ziel, ohne Ausweg raten sie zum Neubeginn", () => {
  for (const l of [...feste, ...[1, 2, 3, 4, 5].map((i) => ({ ...zufallsLevel(i * 7919), id: `Zufall ${i}` }))]) {
    const k = baueKarte(l);
    let st = beginn(k);
    for (let zug = 0; zug < 60; zug++) {
      for (const stufe of [2, 3]) {
        const { text, ort } = rat(k, st, stufe);
        assert.ok(text.length <= 112 && text.split(". ").length <= 2 && !/[–—*]|undefined|NaN/.test(text), `${l.id}: ${text}`);
        if (stufe === 2 && ort !== undefined) assert.ok(st.falter[ort] > 0, `${l.id}: ${text}`);
      }
      st = fliege(k, st, rat(k, st, 3).ort);
      assert.ok(st && st.phase !== "schlaeft", `${l.id}: Tipp führt ins Leere`);
      if (st.phase !== "daheim") continue;
      if (st.nacht >= k.naechte) break;
      st = abend(k, st);
    }
    assert.ok(st.phase === "daheim" && st.daheim >= k.ziel, `${l.id}: mit Tipps nur ${st.daheim}`);
  }
  const k = baueKarte(feste[0]),
    st = fliege(k, beginn(k), 1);
  assert.match(rat(k, { ...st, ort: 4, rest: 60 }, 3).text, /reicht die Kraft nicht mehr.*von vorn/);
  assert.match(rat(k, { ...st, ort: 1, rest: 80 }, 2).text, /höchstens noch \d+ Falter, nötig sind 5/);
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
