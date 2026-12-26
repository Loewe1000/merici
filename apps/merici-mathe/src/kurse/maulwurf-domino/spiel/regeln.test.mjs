// npx tsx --test src/kurse/maulwurf-domino/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { gesprochen, lies, stuecke, zahlwert } from "./formel.js";
import { partie } from "./kinder.js";
import { FORMEN, KAPITEL } from "./level.js";
import { pruefe } from "./pruefung.mjs";
import * as R from "./regeln.js";
import { satzHtml, term } from "./schrift.js";
import { irrtum, kette, wert } from "./thema.js";
import { verbinde } from "./worte.js";
import { THEMA } from "./wurzeln.js";

pruefe({ thema: THEMA, KAPITEL, kuerzel: "domino", soll: [0.85, 0.83, 0.8, 0.77, 0.74, 0.7, 0.62, 0.56],
  fallen: Array(8).fill("vermischt") });

const fest = KAPITEL.flatMap((k) => k.level).filter((l) => !l.zufall),
  lage = (start, ich, er, rest = []) => R.neuePartie({ start, ich, er, rest });

test("Wurzeln: Werte, Umformungen und die typischen Irrtümer", () => {
  assert.equal(wert("√18"), "3√2");
  assert.equal(wert("2√18"), "6√2");
  assert.equal(wert("√72"), "6√2");
  assert.equal(wert("√2+√8"), "3√2");
  assert.equal(wert("√75−√27"), "2√3");
  assert.equal(wert("√6·√8"), "4√3");
  assert.deepEqual(kette("√18"), ["√18", "√(9·2)", "3√2"]);
  assert.deepEqual(kette("√3·√6"), ["√3·√6", "√18", "3√2"]);
  assert.deepEqual(kette("2√18"), ["2√18", "2·3√2", "6√2"]);
  assert.deepEqual(kette("3√2"), ["3√2"]);
  assert.equal(irrtum("√2+√8"), "√10");
  assert.equal(irrtum("2√6"), wert("√12"));
  for (const [v, f] of Object.entries(FORMEN)) for (const t of f) assert.equal(wert(t), v);
});

test("Terme lesen: Zahlenwert, gesprochen, Fehler", () => {
  for (const [t, w] of [["0,1(6)", 1 / 6], ["0,(3)", 1 / 3], ["75%", 0.75], ["−3−(−5)", 2], ["(−3)·(−2)", 6], ["12:4·3", 9], ["1 1/2", 1.5],
    ["−1 1/2", -1.5], ["(3·4)/6", 2], ["3/4:1/2", 1.5], ["2^3", 8], ["2⁻³", 1 / 8], ["2^−3", 1 / 8], ["−2^2", -4], ["(−2)²", 4], ["8^(1/3)", 2],
    ["√[3]8", 2], ["1/2^3", 1 / 8], ["(2/3)^−2", 2.25], ["√(9·4)", 6]]) assert.ok(Math.abs(zahlwert(t) - w) < 1e-12, t);
  assert.ok(Math.abs(zahlwert("3(x+2)") - zahlwert("3x+6")) < 1e-12);
  assert.equal(zahlwert("2x²", { x: 3 }), 18);
  assert.equal(gesprochen("√2+√8"), "Wurzel aus 2 plus Wurzel aus 8");
  assert.equal(gesprochen("1 3/4"), "1 und 3 Viertel");
  assert.equal(gesprochen("2⁻³"), "2 hoch minus 3");
  for (const t of ["", "3+", "3 4", "2^", "(3", "3//4", "a|b"]) assert.throws(() => lies(t), /Term/, t);
});

test("Rechnungen im Satz finden, einfache Zahlen und Wörter bleiben Text", () => {
  const f = (s) => stuecke(s).flatMap((x) => x.formel ?? []);
  assert.deepEqual(f("Eine Quadratzahl: 12 ist 4 · 3, also ist √12 = 2√3."), ["4 · 3", "√12 = 2√3"]);
  assert.deepEqual(f("Lege 5 Steine an (siehe 3), z. B. 3/4 oder 0,75."), ["3/4", "0,75"]);
  assert.deepEqual(f("Löse 3(x + 2) = 3x + 6 auf, 2ab ist 2 · a · b."), ["3(x + 2) = 3x + 6", "2ab", "2 · a · b"]);
  assert.deepEqual(f("Es ist 75 % von 1 1/2 oder 2⁻³ = 1/8, nicht −8."), ["75 %", "1 1/2", "2⁻³ = 1/8", "−8"]);
  assert.match(satzHtml("Zieh heraus: √12 = 2√3."), /heraus:<br><span/);
  assert.match(term("3√2"), /aria-label="3 Wurzel aus 2"/);
});

test("Anlegen an beiden Seiten, Reihe bleibt stimmig", () => {
  const p = lage("√8|√12", ["2√3|√18", "√27|2√2"], ["√2|√3"]);
  assert.equal(R.ende(p, "links"), "√8");
  assert.equal(R.ende(p, "rechts"), "√12");
  assert.ok(R.lege(p, 1, "rechts").ok);
  assert.equal(R.ende(p, "rechts"), "√18");
  assert.equal(p.dran, "er");
  R.passe(p);
  assert.ok(R.lege(p, 2, "links").ok);
  assert.equal(R.ende(p, "links"), "√27");
  assert.deepEqual(p.fertig, { sieger: "ich", grund: "leer" });
});

test("falsch angelegt: Stein bleibt, einer kommt dazu, man bleibt dran. Leerer Rest: Zug vorbei", () => {
  const p = lage("√8|√12", ["√27|√27", "√8|√8"], ["√2|√3"], ["√18|√18"]),
    e = R.lege(p, 1, "links");
  assert.equal(e.ok, false);
  assert.equal(e.gezogen, 4);
  assert.deepEqual(p.hand.ich, [1, 2, 4]);
  assert.equal(p.dran, "ich");
  const f = R.lege(p, 1, "links");
  assert.equal(f.vorbei, true);
  assert.equal(p.dran, "er");
  assert.equal(p.reihe.length, 1);
});

test("Verbundene Umformungen: vom einen Term zum anderen", () => {
  assert.deepEqual(verbinde("√20", "√2·√10", true), ["√20", "√2·√10"]);
  assert.deepEqual(verbinde("√6·√8", "√48", true), ["√6·√8", "√48"]);
  assert.deepEqual(verbinde("√12", "√75−√27", true), ["√12", "2√3", "5√3−3√3", "√75−√27"]);
});

test("Passen: ein Irrtum kostet einen Stein wie falsches Anlegen, bei gleich vielen gewinnt das Kind", () => {
  const p = lage("√8|√12", ["√8|√27", "√27|√27"], ["√2|√2", "√3|√3"], ["√18|√18"]),
    e = R.passe(p);
  assert.deepEqual(e, { verpasst: { i: 1, seite: "links" }, gezogen: 5, vorbei: false });
  assert.deepEqual(p.hand.ich, [1, 2, 5]);
  assert.equal(p.dran, "ich");
  assert.equal(R.passe(p).vorbei, true); // Rest leer
  assert.equal(p.dran, "er");
  R.passe(p);
  assert.equal(p.fertig, null);
  const q = lage("√8|√12", ["√27|√27"], ["√2|√2"]);
  assert.equal(R.passe(q).verpasst, null);
  R.passe(q);
  assert.deepEqual(q.fertig, { sieger: "ich", grund: "fest" });
  const s = lage("√8|√12", ["√27|√27", "√3|√3"], ["√2|√2"]);
  R.passe(s);
  R.passe(s);
  assert.equal(s.fertig.sieger, "er");
});

test("Rückblick kennt alle drei Arten: ungünstiger Zug, falsch angelegt, zu Unrecht gepasst", () => {
  const arten = { legen: 0, fehler: 0, passen: 0 };
  for (const l of fest) for (const kind of ["uebersieht", "schaetzt", "raet"]) for (let s = 1; s < 25; s++) {
    const { p, sieg } = partie(l, l.lage, kind, s);
    if (!sieg) arten[R.rueckblick(p).art]++;
  }
  assert.ok(Math.min(...Object.values(arten)) > 10, JSON.stringify(arten));
});
