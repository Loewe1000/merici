import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { tipp } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  DUELL = LEVEL.filter((l) => !l.allein),
  nur = (formen, bis = 6) => ({ formen, bis });
/** Anteil gewonnener Level */
const quote = (l, kind, n = 160) => {
  const w = wuerfel(21);
  let g = 0;
  for (let i = 0; i < n; i++) g += R.spieleLevel(l, kind, w, i).ich;
  return g / n;
};

test("Rechtecke kosten, was beim Ausmultiplizieren herauskommt", () => {
  assert.deepEqual(R.kosten({ a: 1, b: 2, c: 5 }), [1, 7, 10]);
  assert.deepEqual(R.kosten({ a: 2, b: 3, c: 4 }), [2, 11, 12]);
  assert.deepEqual(R.kosten({ a: 0, b: 3, c: 4 }), [0, 3, 12]);
  for (const a of [0, 1, 2]) for (let b = 1; b < 7; b++) for (let c = 1; c < 7; c++) {
    const [q, s, e] = R.kosten({ a, b, c });
    for (const x of [1, 3, 10]) assert.equal(q * x * x + s * x + e, (a * x + b) * (x + c));
  }
});
test("Beispiel aus dem Plan", () => {
  const l = nur([1]);
  assert.ok(!R.fehlt([2, 9, 10], { a: 1, b: 2, c: 5 }));
  assert.ok(R.amEnde([1, 2, 0], l));
  assert.deepEqual(R.fehlt([2, 5, 8], { a: 1, b: 3, c: 4 }), [0, 2, 4]);
});
test("Ende: kein Rechteck heißt wirklich kein Rechteck", () => {
  for (const f of [[0], [1], [1, 2]]) for (let q = 0; q < 4; q++) for (let s = 0; s < 9; s++) for (let e = 0; e < 9; e++)
    assert.equal(R.amEnde([q, s, e], nur(f)), !R.zuege([q, s, e], nur(f)).length, [f, q, s, e].join());
});
test("Fehlende Fliesen: Vorrat bleibt, der Zug ist weg", () => {
  const p = R.neuerSaal([1, 4, 4], nur([1]));
  const e = R.lege(p, { a: 1, b: 3, c: 3 });
  assert.deepEqual(e.fehlt, [0, 2, 5]);
  assert.deepEqual(p.v, [1, 4, 4]);
  assert.equal(p.dran, "sie");
  R.lege(p, { a: 1, b: 2, c: 2 });
  assert.equal(R.sieger(p), "sie");
});
test("Allein: nur ein ganz leerer Boden zählt", () => {
  const l = { ...nur([1]), allein: 2 };
  let p = R.neuerSaal([1, 5, 6], l);
  R.lege(p, { a: 1, b: 2, c: 3 });
  assert.equal(R.sieger(p), "ich");
  p = R.neuerSaal([2, 9, 9], l);
  R.lege(p, { a: 1, b: 1, c: 1 });
  assert.equal(R.sieger(p), null);
  R.lege(p, { a: 1, b: 1, c: 1 });
  assert.equal(R.sieger(p), "sie");
});
test("Jeder feste Saal ist zu gewinnen, wenn man anfängt", () => {
  for (const l of LEVEL) for (const v of l.lagen ?? []) {
    if (l.allein) assert.ok(R.raeumeAus(v, l), l.id + " " + v);
    else assert.ok(R.gewinnbar(v, l), l.id + " " + v);
  }
});
test("Allein: raten gelingt selten, es gibt aber mehr als einen Anfang", () => {
  const l = LEVEL.find((x) => x.allein);
  for (const v of l.lagen) {
    const alle = R.zuege(v, l),
      gut = alle.filter((z) => R.raeumeAus(R.minus(v, R.kosten(z)), l, 1));
    assert.ok(gut.length >= 2 && gut.length / alle.length < 0.4, `${v}: ${gut.length} von ${alle.length}`);
  }
});
test("Rechnen lohnt sich, ohne Rechnen gewinnt man selten", () => {
  const mindest = { "fliesen-1": 0.8, "fliesen-2": 0.7, "fliesen-3": 0.65 };
  for (const l of DUELL) {
    const rechnet = quote(l, "rechnet"),
      naiv = Math.max(quote(l, "raet"), quote(l, "klein"), quote(l, "falsch"), quote(l, "addiert"));
    assert.ok(rechnet > (mindest[l.id] ?? 0.5), `${l.id} rechnet ${rechnet}`);
    assert.ok(naiv < 0.55 && naiv < rechnet - 0.2, `${l.id} ohne Rechnen ${naiv}`);
    assert.ok(quote(l, "plant", 100) > 0.85, l.id + " plant");
  }
});
test("Ohne Produkte kommt man selten durch: Quadrate zählen, nur Einsen, erst groß und dann addieren, absichtlich aussetzen", () => {
  const hoechstens = { quadrate: 0.36, dick: 0.36, setztAus: 0.55 }; // Kapitel 1 kennt keine Quadrate, siehe oben
  for (const l of DUELL.filter((x) => x.formen[0])) {
    for (const [kind, h] of Object.entries(hoechstens)) assert.ok(quote(l, kind) < h, `${l.id} ${kind} ${quote(l, kind)}`);
    assert.ok(quote(l, "einsen") < 0.55, `${l.id} einsen`);
    assert.ok(quote(l, "verrechnet") > 0.45, `${l.id}: ein Fehler in fünf Zügen darf nicht alles kosten`);
  }
  for (const l of DUELL.filter((x) => x.formen.includes(2) && !x.zufall)) assert.ok(quote(l, "addiert") < 0.36, `${l.id} addiert`);
});
test("Kein Schlusszug im ersten Zug, außer im geführten Saal", () => {
  for (const l of DUELL) for (const v of l.lagen ?? []) if (String(v) !== "0,5,8") assert.equal(R.schlusszuege(v, l).length, 0, `${l.id} ${v}`);
});
test("Rückblick zeigt eine Rechnung: Streifen oder Einer leer, wenn es so einen Zug gab", () => {
  const p = R.neuerSaal([1, 5, 6], nur([1]));
  R.lege(p, { a: 1, b: 6, c: 6 });
  R.lege(p, { a: 1, b: 1, c: 1 });
  assert.ok(R.rueckblick(p).nach.slice(1).includes(0)); // nicht (x + 1)(x + 1), das nur das letzte Quadrat nimmt
});
test("Zufall: 60 Saaten, gewinnbar, ohne Schlusszug am Anfang, gleiche Saat gleicher Saal", () => {
  const l = LEVEL.find((x) => x.zufall);
  for (let s = 1; s <= 60; s++) {
    const v = R.zufallsVorrat(l, s * 7919);
    assert.ok(R.gewinnbar(v, l) && !R.schlusszuege(v, l).length, String(v));
    assert.deepEqual(v, R.zufallsVorrat(l, s * 7919));
  }
});
test("Die Räuberin legt nur, was da ist", () => {
  for (const l of DUELL) for (let i = 0; i < 40; i++) {
    const w = wuerfel(i),
      p = R.neuerSaal(l.lagen?.[i % 5] ?? R.zufallsVorrat(l, i), l);
    while (!R.sieger(p)) {
      const z = p.dran === "sie" ? R.ihrZug(p, w) : R.KINDER.rechnet(p.v, l, w);
      assert.equal(R.lege(p, z).fehlt, null);
    }
  }
});
test("Rückblick nach jeder Niederlage: der gezeigte Zug hätte wirklich gewonnen", () => {
  for (const l of DUELL) for (let i = 0; i < 60; i++) {
    const w = wuerfel(i + 5),
      p = R.neuerSaal(l.lagen?.[i % 5] ?? R.zufallsVorrat(l, i), l);
    while (!R.sieger(p)) R.lege(p, p.dran === "sie" ? R.ihrZug(p, w) : R.KINDER[i % 2 ? "raet" : "rechnet"](p.v, l, w));
    if (R.sieger(p) === "ich") continue;
    const e = R.rueckblick(p);
    assert.ok(e && !R.fehlt(e.vor, e.z));
    if (e.sofort) assert.ok(R.amEnde(e.nach, l));
    else assert.ok(!R.schlusszuege(e.nach, l).length && !R.gewinnbar(e.nach, l));
  }
});
test("Texte: kurz, ohne Gedankenstriche und Sternchen, ids eindeutig", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL) {
    assert.match(l.id, /^fliesen-(\d+|zufall)$/);
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 115 && !/[—*]| – /.test(t), t);
  }
});
test("Tipps: Die verratene Zahl gehört zu einem gewinnenden Zug, und es bleibt etwas zu rechnen", () => {
  const w = wuerfel(8),
    arten = new Set(),
    danach = (v, z) => R.minus(v, R.kosten(z));
  for (const l of LEVEL)
    for (const v of l.lagen ?? [1, 2, 3, 4, 5, 6].map((i) => R.zufallsVorrat(l, i * 977)))
      for (const kind of ["plant", "rechnet", "klein"]) {
        const p = R.neuerSaal(v, l);
        let buch = null;
        while (!R.sieger(p)) {
          if (p.dran === "sie") {
            const vor = [...p.v],
              z = R.ihrZug(p, w);
            R.lege(p, z);
            buch = l.dunkel ? { v: vor, z } : null;
            continue;
          }
          const [zwei, drei] = [2, 3].map((n) => tipp(p, n, buch));
          for (const t of [zwei, drei]) {
            arten.add(t.art);
            assert.ok(!/undefined|NaN|null|[—–]/.test(t.text) && t.text.replace(/<[^>]+>/g, "").length < 165, t.text);
          }
          assert.equal(zwei.wert, undefined, "Stufe 2 verrät keine Zahl");
          for (const t of [zwei, drei]) assert.doesNotMatch(t.text, /sind den|sind das|alle [12] |letzten? \S+ auf einmal/, t.text);
          if (l.allein) {
            const vor = p.zuege.length && drei.art === "zurueck" ? p.zuege[0].vor : p.v,
              n = p.zuege.length && drei.art !== "zurueck" ? 1 : 2;
            assert.ok(R.zuege(vor, l).some((z) => [z.b, z.c].includes(drei.wert) && R.raeumeAus(danach(vor, z), l, n - 1)), l.id);
          } else if (drei.art !== "schlecht") {
            const passt = R.zuege(p.v, l).filter((z) => z[drei.feld] === drei.wert && !R.gewinnbar(danach(p.v, z), l));
            assert.ok(R.gewinnbar(p.v, l) && passt.length, `${l.id} ${p.v}: ${drei.text}`);
            if (drei.art === "schluss") assert.ok(passt.some((z) => R.amEnde(danach(p.v, z), l)), drei.text);
          } else assert.ok(!R.gewinnbar(p.v, l));
          // Licht aus: Der Vorrat bleibt geheim
          if (buch) assert.ok(!drei.text.replace(/<[^>]+>/g, "").match(/\d+ (Streifen|Einer)/), drei.text);
          R.lege(p, R.KINDER[kind](p.v, l, w));
          buch = null;
        }
      }
  for (const a of ["schluss", "rest", "schlecht", "allein", "zurueck", "dunkel"]) assert.ok(arten.has(a), a);
});
