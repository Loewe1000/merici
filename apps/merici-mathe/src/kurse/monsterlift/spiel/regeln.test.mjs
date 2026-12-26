import assert from "node:assert/strict";
import test from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KINDER, spiele } from "./kinder.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { gleiche, loesung, minus, umstellbar, verbinde, vielfach } from "./tafel.js";
import { rueckblick } from "./rueckblick.js";
import { tipp } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ZUFALL = LEVEL.find((l) => l.zufall),
  lagen = (l) => l.lagen.map((x) => ({ ...l.regel, ...x }));
const quote = (lage, kind, n) => {
  let s = 0;
  for (let i = 0; i < n; i++) s += spiele(lage, kind, wuerfel(i * 7 + 3)).sieg;
  return (100 * s) / n;
};
const mittel = (l, kind, n = 150) => lagen(l).reduce((s, x) => s + quote(x, kind, n), 0) / l.lagen.length;

test("Level: Form, Texte, Zahlen", () => {
  assert.equal(KAPITEL.length, 3);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(LEVEL.at(-1).zufall && LEVEL.length >= 7 && LEVEL.length <= 10);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 112 && !/[—*]| – /.test(t), t);
  }
});
test("feste Lagen: im Schacht, unterscheidbar, schaffbar", () => {
  for (const l of FEST) for (const x of lagen(l)) {
    const wo = `${l.id} x=${x.x} y=${x.y}`, alt = x.marken.map(([r, b]) => R.tiefe(x, r, b));
    for (const [r, b] of R.ladungen(x.korb)) assert.ok(R.tiefe(x, r, b) <= x.tief, wo + " zu tief");
    for (const g of [x.x, x.y]) assert.ok(g >= R.LEICHT && g <= R.SCHWER, wo);
    assert.ok(Math.abs(x.x - x.y) >= 3, wo);
    x.gold.forEach((g, i) => assert.ok(!i || g - x.gold[i - 1] >= 3, wo + " Gold zu dicht bei " + g));
    assert.ok(!x.gold.some((g) => alt.includes(g)), wo + " Marke auf Gold");
    const leer = x.gold.filter((g) => !R.wege(x, g).length);
    assert.equal(leer.length, x.niete ? 1 : 0, wo + " unerreichbar: " + leer);
    assert.ok(quote(x, "plant", 6) > 0, wo + " nie geschafft");
    if (l.id !== "lift-9") assert.equal(quote(x, "rechnet", 60), 100, wo + ": Rechnen muss reichen");
  }
});
test("Lernkurve: Mit gelegentlichem Rechenfehler fällt die Quote von Level zu Level um höchstens 20 Punkte", () => {
  const q = FEST.map((l) => mittel(l, "verrechnet", 500));
  q.forEach((x, i) => assert.ok(!i || x > q[i - 1] - 20, `${FEST[i].id}: ${q[i - 1]} auf ${x}`));
});
test("ohne Mathematik klappt es selten, mit Planen auch in Level 9 immer", () => {
  for (const l of FEST) for (const k of ["raet", "gleich", "tastet"]) {
    const q = mittel(l, k);
    assert.ok(q <= 20, `${l.id} ${k} ${q}`);
  }
  const neun = FEST.at(-1), rechnet = mittel(neun, "rechnet"), plant = mittel(neun, "plant", 25);
  assert.ok(rechnet >= 55 && rechnet <= 85, "rechnet " + rechnet);
  assert.equal(plant, 100);
});
test("Zufallslagen: 60 Saaten je Art schaffbar, Raten hilft nicht", () => {
  for (const [nr, art] of ZUFALL.arten.entries()) {
    let geraten = 0;
    const gewichte = new Set();
    for (let s = 0; s < 60; s++) {
      const l = R.erzeuge(art, s * 91 + nr);
      gewichte.add(l.x + "|" + l.y);
      assert.deepEqual(l, R.erzeuge(art, s * 91 + nr));
      assert.equal(l.gold.filter((g) => !R.wege(l, g).length).length, art.niete ? 1 : 0);
      for (const [r, b] of R.ladungen(l.korb)) assert.ok(R.tiefe(l, r, b) <= l.tief);
      assert.ok(quote(l, "rechnet", 25) > 0, `Art ${nr} Saat ${s}`);
      if (art.sicher) assert.ok(R.planeWeiter(R.neuePartie(l)).wert > 0.999, `Saat ${s}: Goldprobe ohne sichere Ladung`);
      geraten += quote(l, "raet", 10);
    }
    assert.ok(geraten / 60 < 20, `Art ${nr} geraten ${geraten / 60}`);
    assert.ok(gewichte.size >= 6, `Art ${nr}: nur ${gewichte.size} Gewichtspaare`);
  }
});
test("Fahrt: Gold, nächstes Gold, nichts Neues, Ende", () => {
  const l = { x: 7, y: 11, gold: [32, 43], marken: [[2, 1]], ziel: 2, fahrten: 3, korb: 6, tief: 70 }, p = R.neuePartie(l);
  assert.equal(R.schonGefahren(p, 2, 1), 0);
  assert.ok(!R.eindeutig(p));
  const a = R.fahre(p, 4, 2);
  assert.deepEqual([a.d, a.gold, a.neu, a.nah], [50, false, false, { g: 43, diff: -7 }]);
  assert.ok(!R.eindeutig(p) && R.ausgang(p) === null);
  const b = R.fahre(p, 3, 2);
  assert.ok(b.gold && b.neu && R.eindeutig(p));
  assert.deepEqual(R.paare(p), [[7, 11]]);
  assert.equal(R.ausgang(p), null);
  R.fahre(p, 1, 1);
  assert.equal(R.ausgang(p), "aus");
  const q = R.neuePartie({ ...l, fahrten: 2 });
  R.fahre(q, 1, 1);
  assert.equal(R.ausgang(q), "aus", "eine Fahrt für zwei Goldstücke reicht nicht");
  assert.ok(R.ladungen(6).every(([r, b]) => r > 0 && b > 0 && r + b <= 6));
});
test("Tafel: Abziehen, Einsetzen und Gleichsetzen führen immer zum richtigen Gewicht", () => {
  for (let x = 2; x <= 12; x++) for (let y = 2; y <= 12;
    y++) for (const [a, b, c, d] of [[2, 1, 2, 3], [1, 2, 3, 2], [3, 1, 1, 1], [1, 3, 2, 1], [2, 1, 4, 2]]) {
    const p = { a, b, c: a * x + b * y, nr: 0, her: {} }, q = { a: c, b: d, c: c * x + d * y, nr: 1, her: {} }, m = minus(p, q), ab = a * d === b * c;
    assert.equal(m.a * x + m.b * y, m.c);
    assert.ok(!!verbinde(p, q).nichts === ab);
    if (ab) continue;
    for (const f of ["x", "y"]) if (umstellbar(p, f)) {
      const e = verbinde({ ...p, form: f }, q);
      assert.equal(e.art, "ein");
      assert.equal(loesung(e.zeile), e.zeile.eine === "x" ? x : y);
      if (umstellbar(q, f)) {
        const g = verbinde({ ...p, form: f }, { ...q, form: f });
        assert.equal(g.art, "gleich");
        assert.equal(loesung(g.zeile), g.zeile.eine === "x" ? x : y);
      }
    }
  }
  assert.ok(gleiche(vielfach({ a: 1, b: 2, c: 9, nr: 0 }, 2), { a: 2, b: 4, c: 18 }));
});
test("Tipps: immer ein Text ohne Lücken, nie die ganze Ladung zu einem Gold", () => {
  for (const l of FEST) for (const x of lagen(l)) for (let s = 0; s < 4; s++) {
    const p = R.neuePartie(x), z = wuerfel(s + 5);
    let nr = 0;
    const zeilen = p.gefahren.map((f) => ({ a: f.r, b: f.b, c: f.d, nr: nr++, her: { art: "alt" } }));
    while (!R.ausgang(p)) {
      for (const n of [{ x: x.kennt ? x.x : null, y: null }, { x: x.x, y: x.y }, { x: x.x, y: x.y === 12 ? 11 : x.y + 1 }]) for (const stufe of [2,
        3]) {
        const t = tipp(p, zeilen, n, stufe, l.werkzeug), wo = `${l.id} Stufe ${stufe}: ${t.text}`;
        assert.ok(!/undefined|NaN|null|—|\*/.test(t.text), wo);
        assert.ok(t.text.replace(/<[^>]*>/g, "").length < 215, wo);
      }
      const [r, b] = KINDER[s % 2 ? "rechnet" : "raet"](p, z), f = R.fahre(p, r, b);
      zeilen.push({ a: r, b, c: f.d, nr: nr++, her: { art: "fahrt" } });
    }
  }
});
/** Was auf der Tafel steht: Fahrten und, was schon gerechnet wurde */
const tafel = (...l) => l.map(([a, b, c, art = "fahrt", mehr = {}], nr) => ({ a, b, c, nr, her: { art, von: [0, 1], c: [0, 0] }, ...mehr }));
const text = (t) => t.text.replace(/<br>/g, " | ").replace(/<[^>]*>/g, "");
test("Tipps gehen von der Tafel aus und nennen nur Schritte, die es dort gibt", () => {
  const sieben = LEVEL.find((l) => l.id === "lift-7"), alle = ["minus", "um", "mal"], leer = { x: null, y: null };
  for (const x of lagen(sieben)) {
    const p = R.neuePartie(x), Z = tafel(...p.gefahren.map((f) => [f.r, f.b, f.d]));
    for (const stufe of [2, 3]) assert.ok(!/ mal [4-9]/.test(text(tipp(p, Z, leer, stufe, alle))), text(tipp(p, Z, leer, stufe, alle)));
  }
  const l = { x: 5, y: 8, gold: [29, 38, 47], marken: [[3, 2], [2, 3]], ziel: 3, fahrten: 4, korb: 7, tief: 65 }, p = R.neuePartie(l),
    zwei = [[3, 2, 31], [2, 3, 34]], sage = (Z, n, s) => text(tipp(p, tafel(...Z), n, s, alle));
  assert.match(sage([...zwei, [6, 4, 62, "mal"], [6, 9, 102, "mal"]], leer, 2), /Zeile III und IV steht gleich oft x/);
  assert.match(sage([...zwei, [6, 4, 62, "mal"]], leer, 2), /Zeile II mal 3\. .*genauso oft x wie in Zeile III/);
  assert.match(sage([...zwei, [0, 5, 40, "minus"]], leer, 2), /Zeile III steht nur noch y/);
  assert.match(sage([...zwei, [0, 5, 40, "minus"]], leer, 3), /durch 5/);
  assert.match(sage([...zwei, [0, 5, 40, "minus"]], { x: null, y: 8 }, 2), /Setze dein y in Zeile/);
  assert.match(sage([...zwei, [0, 5, 40, "minus", { frage: true }]], leer, 2), /rechte Seite/);
});
test("Tipps: in Zufallslagen gibt es nach jeder eindeutigen Messung einen Weg über die Tafel", () => {
  for (const [nr, art] of ZUFALL.arten.entries()) for (let s = 0; s < 80; s++) {
    const l = R.erzeuge(art, s * 7 + nr), p = R.neuePartie(l), z = wuerfel(s), Z = tafel(...p.gefahren.map((f) => [f.r, f.b, f.d, "alt"]));
    while (!R.ausgang(p) && !R.eindeutig(p)) {
      const f = R.fahre(p, ...KINDER.rechnet(p, z));
      Z.push({ a: f.r, b: f.b, c: f.d, nr: Z.length, her: { art: "fahrt" } });
    }
    if (R.ausgang(p)) continue;
    for (const stufe of [2, 3]) {
      const t = text(tipp(p, Z, { x: null, y: null }, stufe, ZUFALL.werkzeug));
      assert.ok(!/passen diese Paare|Such Paare/.test(t) && !/ mal [4-9]/.test(t), t);
    }
  }
});
test("Rückblick nennt die eigene Notiz, wahre Zahlen und nie unbekannte Gewichte", () => {
  const l = { x: 8, y: 5, gold: [28, 39, 45], marken: [[2, 1], [2, 3]], ziel: 3, fahrten: 3, korb: 6, tief: 60 },
    nach = (glaubt, ...ladung) => {
      const p = R.neuePartie(l);
      R.fahre(p, ...ladung);
      p.gefahren.at(-1).glaubt = glaubt;
      return rueckblick(p, [0, 1, 2]);
    };
  const a = nach({ x: 8, y: 6 }, 2, 2);
  assert.match(text(a), /x=8 und y=6\. Probe in Zeile I: \| 2·8\+6=22 \| Gemessen waren es 21/);
  assert.deepEqual(a.zeilen, [0]);
  assert.match(text(nach({ x: 8, y: 5 }, 2, 2)), /Notizen stimmen.*2·8\+2·5=26/);
  assert.match(text(nach({ x: null, y: null }, 1, 1)), /Aus Zeile I und Zeile II/);
  for (const lv of LEVEL.filter((v) => !v.zufall)) for (const x of lagen(lv)) for (let s = 0; s < 12; s++) {
    const p = R.neuePartie(x), z = wuerfel(s * 3 + 1);
    while (!R.ausgang(p)) {
      R.fahre(p, ...KINDER.raet(p, z));
      p.gefahren.at(-1).glaubt = { x: x.kennt ? x.x : null, y: null };
    }
    if (R.ausgang(p) === "sieg") continue;
    const t = text(rueckblick(p, p.gefahren.map((f, i) => i)));
    assert.ok(t.length > 20 && t.length < 190 && !/undefined|NaN|null|—/.test(t), t);
  }
});
