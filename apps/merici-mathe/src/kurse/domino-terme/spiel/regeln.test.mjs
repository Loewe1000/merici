// npx tsx --test src/kurse/domino-terme/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { lies, zahlwert } from "../../maulwurf-domino/spiel/formel.js";
import { quote } from "../../maulwurf-domino/spiel/kinder.js";
import { haelftenVon, termeVon } from "../../maulwurf-domino/spiel/leveldaten.js";
import { naechste, pruefe } from "../../maulwurf-domino/spiel/pruefung.mjs";
import { zufallsLage } from "../../maulwurf-domino/spiel/regeln.js";
import { irrtum, kette, setzeThema, wert } from "../../maulwurf-domino/spiel/thema.js";
import { FORMEN, KAPITEL } from "./level.js";
import { THEMA } from "./thema.js";

// zufall.naiv: Nicht jede Lage enthält Terme zu jeder Fehlvorstellung. Wer nur bei einer Klammer mit Faktor irrt, gewinnt in Endlos darum etwa 24 %,
// wer alle Klammern falsch auflöst („typisch“), unter 10 %
pruefe({ thema: THEMA, KAPITEL, kuerzel: "termdomino", soll: [0.85, 0.85, 0.78, 0.78, 0.74, 0.69, 0.64, 0.56], zufall: { naiv: 0.3 },
  fallen: ["klammer", "klammer", "klammer minus", "klammer typisch", "quadrat", "quadrat", "typisch quadrat", "typisch klammer minus"] });

const alle = KAPITEL.flatMap((k) => k.level),
  fest = alle.filter((l) => !l.zufall);

test("Terme: Werte, Umformungen und die typischen Irrtümer", () => {
  for (const [t, w] of [["2(x+3)", "2x+6"], ["(x+3)·2", "2x+6"], ["5x+6−3x", "2x+6"], ["3(2x+4)", "6x+12"], ["5−(x−2)", "7−x"], ["−(x−7)", "7−x"],
    ["−2(x−3)", "6−2x"], ["−2(x+3)", "−2x−6"], ["(x+2)(x+3)", "x²+5x+6"], ["(x−1)(x+4)", "x²+3x−4"], ["(x+3)²", "x²+6x+9"], ["(3−x)²", "x²−6x+9"],
    ["(x+3)(x−3)", "x²−9"], ["x²−3²", "x²−9"], ["x·x+9", "x²+9"], ["x(x+6)+9", "x²+6x+9"], ["(x+1)²−x²", "2x+1"], ["x−x", "0"]]) assert.equal(wert(t), w, t);
  assert.deepEqual(kette("2(x+3)"), ["2(x+3)", "2·x+2·3", "2x+6"]);
  assert.deepEqual(kette("5−(x−2)"), ["5−(x−2)", "5−x+2", "7−x"]);
  assert.deepEqual(kette("(x+2)(x+3)"), ["(x+2)(x+3)", "x²+3x+2x+6", "x²+5x+6"]);
  assert.deepEqual(kette("(3−x)²"), ["(3−x)²", "9−6x+x²", "x²−6x+9"]);
  assert.deepEqual(kette("(x+3)(x−3)"), ["(x+3)(x−3)", "x²−3²", "x²−9"]);
  assert.deepEqual(kette("(x+3)²", true), ["(x+3)²", "x²+6x+9"]);
  for (const [t, n, w] of [["2(x+3)", "klammer", "2x+3"], ["5−(x−2)", "minus", "3−x"], ["−2(x−3)", "minus", "−2x−6"], ["(x+3)²", "quadrat", "x²+9"],
    ["(x−3)²", "quadrat", "x²−9"], ["(x+2)(x+3)", "quadrat", "x²+6"]]) assert.equal(irrtum(t, n), w, t);
  for (const [v, f] of Object.entries(FORMEN)) for (const t of f) assert.equal(wert(t), v, t);
  assert.throws(() => wert("x²·x"), /höher/);
});

test("Gleich heißt gleich für jedes x: Gleiche Werte stimmen an vielen Stellen überein, verschiedene nicht überall", () => {
  const stellen = [-3, -1, 0, 1, 2, 5];
  for (const l of alle) {
    const t = termeVon(l);
    for (const a of t) for (const b of t)
      assert.equal(stellen.every((x) => Math.abs(zahlwert(a, { x }) - zahlwert(b, { x })) < 1e-9), wert(a) === wert(b), `${l.id}: ${a} und ${b}`);
  }
});

test("Lesbar: kein Term länger als (x+2)(x+3), echtes Minus, nur x", () => {
  for (const l of alle) for (const t of termeVon(l)) {
    assert.ok(t.length <= 10 && !/-|[a-wyz]/.test(t), `${l.id}: ${t}`);
    lies(t);
  }
});

test("Wer alle Klammern falsch auflöst, verliert auch in Endlos fast immer", () => {
  const l = alle.at(-1),
    lagen = Array.from({ length: 40 }, (_, i) => ({ ...zufallsLage(l, l.formen, i + 101), saat: i + 101 })),
    q = quote(l, (i) => lagen[i % 40], "irrt:typisch", 120);
  assert.ok(q <= 0.15, `${q}`);
});

test("Glieder mit x² und mit x zusammenzählen (x²+5x+6 = 6x+6) verliert im Level mit zwei Klammern", () => {
  const mischt = (t) => {
    const m = /^x²([+−]\d*)x([+−]\d+)?$/.exec(wert(t));
    return m ? `${1 + +(m[1].replace("−", "-") + (/\d/.test(m[1]) ? "" : "1"))}x${m[2] ?? ""}` : wert(t);
  };
  assert.equal(mischt("(x+3)²"), "7x+9");
  setzeThema({ ...THEMA, irrtuemer: { mischt } });
  try {
    const l = fest[3];
    for (let nr = 0; nr < 5; nr++) {
      const lage = naechste(l)(nr);
      assert.ok(haelftenVon({ ...lage, rest: [] }).filter((t) => mischt(t) !== wert(t)).length >= 6);
      const q = quote(l, lage, "irrt:mischt", 60);
      assert.ok(q <= 0.3, `Partie ${nr + 1}: ${q}`);
    }
  } finally {
    setzeThema(THEMA);
  }
});

test("Eine einzige Zahl für x einsetzen genügt nicht: Verschiedene Terme stimmen bei x = 0 und bei x = 1 manchmal überein", () => {
  const setzt = (x) => (t) => String(zahlwert(t, { x }));
  setzeThema({ ...THEMA, irrtuemer: { null: setzt(0), eins: setzt(1) } });
  try {
    for (const l of fest) for (const name of ["null", "eins"]) {
      const q = [0, 1, 2, 3, 4, 5, 6].map((nr) => quote(l, naechste(l)(nr), "irrt:" + name, 80));
      // Das Einstiegslevel hat nur vier Terme und einen Maulwurf, der irgendetwas legt. Dort gewinnt man damit öfter.
      const [hoechst, mittel] = l === fest[0] ? [0.6, 0.36] : [0.4, 0.3];
      assert.ok(Math.max(...q) <= hoechst && q.reduce((a, b) => a + b) / 7 <= mittel, `${l.id}, ${name}: ${q.join(" ")}`);
    }
  } finally {
    setzeThema(THEMA);
  }
});
