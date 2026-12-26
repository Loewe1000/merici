import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { LIEBLING, plant, raet, rechnet } from "./kinder.js";
import { KAPITEL } from "./level.js";
import { KOFFER, alleAnlagen, bestes, enden, erlaubt, fracht, grund, istHund, laeufe, leer,
  nimm, plaetze, rangliste, rechne, schluessel, setze, sichtbar, tafel,
  tageVon } from "./regeln.js";
import { ergaenze } from "./tafel.js";
import { tipp, unterschied, vorbild } from "./tipps.js";
import { abrechnung, anteil, astName, woran } from "./worte.js";
import { aushang, neueLage } from "./zufallslage.js";

const level = KAPITEL.flatMap((k) => k.level),
  grund0 = level.filter((l) => !l.zufall),
  // jedes feste Level mit allen Frachten, die nach verbrauchten Läufen kommen
  feste = grund0.flatMap((l) => Array.from({ length: 1 + l.frachten.length }, (_, i) => ({ ...fracht(l, i), nr: i }))),
  saaten = Array.from({ length: 60 }, (_, i) => i * 37 + 1),
  lagen = saaten.map(neueLage),
  holt = (l, f) => tageVon(l).reduce((s, t) => s + rechne(t, f(t)).summe, 0),
  ohne = (html) => html.replace(/<[^>]*>/g, "");

test("Beispiel: 100 Käse, Bello 80 und 10 Prozent ergibt 80 von 170", () => {
  const e = rechne({ kaese: 100, lohn: 10, auf: 2, hunde: { bello: [80, 10] } }, { "": "bello", b: "auf", s: "zu" });
  assert.deepEqual(tafel([80, 10], 100, 900), { bk: 80, ba: 90, sk: 20, sa: 810 });
  assert.equal(e.summe, 800 - 340);
  assert.equal(e.funde, 80);
  assert.match(ohne(anteil(80, 170)), /47/);
});
test("Kein Koffer geht verloren: Alle Enden zusammen sind 1000, in jeder Anlage", () => {
  for (const l of feste) for (const t of tageVon(l)) for (const an of alleAnlagen(t)) {
    const e = rechne(t, an);
    assert.ok(Math.abs(e.aeste.reduce((s, a) => s + a.n, 0) - KOFFER) < 1e-6);
    assert.ok(Math.abs(e.aeste.reduce((s, a) => s + a.k, 0) - t.kaese) < 1e-6);
    assert.deepEqual(e.aeste.map((a) => a.platz), enden(an));
    for (const a of e.aeste) assert.ok(Math.abs(a.n - Math.round(a.n)) < 1e-6, `${l.id}: ganze Koffer`);
  }
});
test("Das schnelle Suchen findet den Bestwert der ganzen Liste", () => {
  for (const l of [...feste, ...lagen.slice(0, 20)]) for (const t of tageVon(l)) {
    const b = bestes(t);
    assert.equal(b.wert, rangliste(t)[0].wert);
    assert.equal(rechne(t, b.anlage).summe, b.wert);
  }
});
test("Jedes feste Level ist zu schaffen, mit Rechnen und mit Plan", () => {
  for (const l of feste) {
    assert.ok(holt(l, plant) >= l.ziel, l.id);
    assert.ok(holt(l, rechnet) >= l.ziel, l.id);
  }
});
test("Lieblingsanlagen reichen fast nie, Raten auch nicht", () => {
  for (const l of feste) {
    const reicht = Object.values(LIEBLING).filter((f) => holt(l, f) >= l.ziel).length,
      z = wuerfel(5);
    // Beim ersten Schiff reicht nur im ersten Level eine Lieblingsanlage
    if (!l.nr) assert.ok(reicht <= (l.id === "kaese-1" ? 2 : 0), `${l.id}: ${reicht}`);
    let gut = 0;
    for (let i = 0; i < 300; i++) gut += holt(l, (t) => raet(t, z)) >= l.ziel;
    assert.ok(gut <= 45, `${l.id}: raten ${gut} von 300`);
  }
});
test("Keine Lieblingsanlage gewinnt mehr als die Hälfte der Schiffe eines Levels", () => {
  for (const l of grund0) for (const [n, f] of Object.entries(LIEBLING))
    assert.ok(feste.filter((x) => x.id === l.id && holt(x, f) >= x.ziel).length <= 2, `${l.id} ${n}`);
});
test("Zufallstage: schaffbar, abwechslungsreich, keine Lieblingsanlage", () => {
  const oft = {};
  for (const l of lagen) {
    assert.ok(holt(l, plant) >= l.ziel);
    assert.ok(l.ziel > 100);
    for (const [n, f] of Object.entries(LIEBLING)) oft[n] = (oft[n] ?? 0) + (holt(l, f) >= l.ziel);
    if (l.geheim) assert.ok(l.gestern);
  }
  for (const [n, x] of Object.entries(oft)) assert.ok(x <= 9, `${n} reicht ${x} von 60`);
  assert.deepEqual(neueLage(7), neueLage(7));
});
test("Der Aushang von gestern legt die Käsezahl eindeutig fest", () => {
  for (const l of [...feste, ...lagen]) {
    if (!l.gestern) continue;
    const t = tageVon(l)[0],
      a = aushang(l, t),
      gleich = Array.from({ length: 19 }, (_, i) => 50 * i + 50).filter((k) => aushang(l, { ...t, kaese: k }).b === a.b && aushang(l, { ...t, kaese: k }).bk === a.bk);
    assert.deepEqual(gleich, [t.kaese]);
  }
});
test("Bauen: Ein Hund steht nur einmal, tauscht den Platz und nimmt seine Äste mit weg", () => {
  const t = tageVon(level.find((l) => l.id === "kaese-6"))[0];
  let an = setze(t, leer(), "b", "bello");
  assert.deepEqual(an, leer(), "ohne ersten Hund kein zweiter");
  an = setze(t, leer(), "", "bello");
  an = setze(t, an, "b", "mimi");
  assert.deepEqual(plaetze(an), ["", "b", "bb", "bs", "s"]);
  an = setze(t, an, "", "mimi");
  assert.deepEqual([an[""], an.b], ["mimi", "bello"]);
  an = setze(t, an, "bb", "auf");
  an = nimm(an, "b");
  assert.deepEqual(an, { "": "mimi", b: "zu", s: "zu" });
  assert.equal(erlaubt(t, an, "bb", "auf"), false);
  assert.equal(erlaubt(tageVon(level[0])[0], { "": "mimi", b: "zu", s: "zu" }, "b", "bello"), false, "erst ab Level 4 zwei Hunde");
  for (const p of ["", "b", "s"]) assert.equal(Object.values(setze(t, setze(t, an, "s", "rosi"), p, "rosi")).filter((x) => x === "rosi").length, 1);
});
test("Geheim bleibt geheim: Ungeöffnete Äste zeigen keine Käsezahl", () => {
  const t = tageVon(level.find((l) => l.id === "kaese-8"))[0],
    an = bestes(t).anlage,
    s = sichtbar(t, an);
  for (const a of rechne(t, an).aeste) {
    const x = s[schluessel(an, a.platz.slice(0, -1))][a.platz.at(-1) + "k"];
    assert.equal(x === null, a.art === "zu", a.platz);
  }
  assert.equal(s[an[""]].b, rechne(t, an).hunde[0].bk + rechne(t, an).hunde[0].ba);
});
test("Tafel ergänzt nur, was folgt", () => {
  const e = ergaenze({ K: 100, A: 900, N: 1000, ba: 90 });
  assert.equal(e.sa, 810);
  assert.equal(e.bk ?? null, null);
  assert.equal(ergaenze({ K: 100, A: 900, N: 1000, ba: 90, bk: 80 }).b, 170);
  assert.equal(ergaenze({ K: 100, bk: 120 }).sk ?? null, null, "keine negativen Koffer");
});
test("Tipps führen von jeder Anlage in wenigen Schritten zum Ziel", () => {
  for (const l of feste) for (const t of tageVon(l)) {
    const best = bestes(t).wert,
      noetig = l.tage.length > 1 ? best : l.ziel;
    for (const start of [leer(), ...alleAnlagen(t).filter((_, i) => i % 17 === 0)]) {
      let an = start;
      for (let i = 0; i < 9; i++) {
        const p = unterschied(vorbild(t, an, noetig), an);
        if (p === null) break;
        for (const s of [2, 3]) assert.ok(ohne(tipp(s, { tag: { ...t, geheim: false }, anlage: an, noetig }).text).length > 20);
        an = setze(t, an, p, vorbild(t, an, noetig)[p]);
      }
      assert.ok(rechne(t, an).summe >= Math.min(noetig, best), `${l.id}`);
    }
  }
});
test("Grund und Abrechnung gibt es für jede schlechte Anlage, geheime Zahlen stehen nicht darin", () => {
  for (const l of feste) for (const t of tageVon(l)) for (const an of alleAnlagen(t)) {
    if (rechne(t, an).summe >= bestes(t).wert) continue;
    const text = woran(t, an, grund(t, an));
    assert.ok(!/undefined|NaN|null/.test(text), text);
    assert.ok(ohne(text).length < 190, `${ohne(text).length}: ${ohne(text)}`);
    for (const a of rechne(t, an).aeste) assert.ok(!/undefined|NaN/.test(JSON.stringify(abrechnung(a, false))));
    if (t.geheim) for (const a of rechne(t, an).aeste) if (a.art === "zu" && a.k > 9 && text.includes(astName(an, a.platz)))
      assert.ok(!ohne(text).includes(` ${a.k} Käse`), ohne(text));
  }
});
test("Texte: kurz, ohne Gedankenstriche, Sternchen und Ausrufezeichen", () => {
  const ids = new Set();
  for (const l of level) {
    assert.ok(!ids.has(l.id) && ids.add(l.id));
    assert.ok(l.name.length <= 16, l.name);
    assert.ok(l.text.length <= 112 && l.tipp.length <= 126, `${l.id}: ${l.text.length} ${l.tipp.length}`);
    for (const t of [l.name, l.text, l.tipp, l.neu ?? ""]) assert.ok(!/[—*!]| – /.test(t), t);
  }
  for (const k of KAPITEL) assert.ok(!/[—*!]| – /.test(k.ziel + k.name));
});
test("Neue Fracht: wirklich anders, Text nennt das neue Ziel, die beste Anlage vom ersten Schiff reicht beim zweiten nicht", () => {
  for (const l of grund0) {
    assert.ok(laeufe(l) >= 2);
    assert.equal(fracht(l, 0).ziel, l.ziel);
    for (let i = 1; i <= l.frachten.length + 2; i++) {
      const f = fracht(l, i),
        davor = fracht(l, i - 1);
      assert.equal(f.id, l.id);
      assert.ok(f.text.includes(`${f.ziel} Taler`), f.text);
      assert.notDeepEqual(tageVon(f), tageVon(davor));
      if (i === 1 && tageVon(l).length === 1) assert.ok(rechne(tageVon(f)[0], bestes(tageVon(l)[0]).anlage).summe < f.ziel, l.id);
    }
  }
});
test("Leere Äste heißen „keine Koffer“, der Rat führt nie zu weniger Geld", () => {
  const t = { kaese: 200, lohn: 20, auf: 5, hunde: { rosi: [0, 60] } };
  assert.match(JSON.stringify(abrechnung({ platz: "b", n: 0, k: 0, art: "zu", wert: 0, kosten: 0 }, false)), /keine Koffer/);
  assert.ok(!/NaN/.test(woran(t, { "": "rosi", b: "auf", s: "zu" }, grund(t, { "": "rosi", b: "auf", s: "zu" }))));
  for (const l of feste) for (const tg of tageVon(l)) for (const an of alleAnlagen(tg)) {
    const g = grund(tg, an);
    if (g.art === "umsonst") assert.ok(rechne(tg, { ...an, [g.ast.platz]: "zu" }).summe > rechne(tg, an).summe);
  }
});
test("istHund kennt nur Hunde", () => assert.deepEqual(["bello", "auf", "zu", null, undefined].map(istHund), [true, false, false, false, false]));
