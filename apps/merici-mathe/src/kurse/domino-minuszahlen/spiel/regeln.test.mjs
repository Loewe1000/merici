// npx tsx --test src/kurse/domino-minuszahlen/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { haelftenVon } from "../../maulwurf-domino/spiel/leveldaten.js";
import { naechste, pruefe } from "../../maulwurf-domino/spiel/pruefung.mjs";
import { irrtum, kette, wert } from "../../maulwurf-domino/spiel/thema.js";
import { FORMEN, KAPITEL } from "./level.js";
import { THEMA } from "./thema.js";

pruefe({ thema: THEMA, KAPITEL, kuerzel: "minusdomino", soll: [0.85, 0.83, 0.8, 0.77, 0.74, 0.7, 0.62, 0.56],
  fallen: ["typisch vorn egal", "typisch vorn egal immerPlus", ...Array(6).fill("typisch vorn egal klammer")] });

const fest = KAPITEL.flatMap((k) => k.level).filter((l) => !l.zufall),
  gegen = (v) => (v.startsWith("−") ? v.slice(1) : "−" + v);

test("Rationale Zahlen: Werte, Umformungen und die typischen Irrtümer", () => {
  for (const [t, w] of [["−3+5", "2"], ["2−7", "−5"], ["−3−4", "−7"], ["4−(−2)", "6"], ["−1+(−5)", "−6"], ["−5−(−8)", "3"], ["−2·(−3)", "6"], ["2·(−3)", "−6"],
    ["−12:4", "−3"], ["−12:(−4)", "3"], ["−(−6)", "6"], ["0,2−(−0,3)", "0,5"], ["1−1,5", "−0,5"], ["−2,4:2", "−1,2"], ["−7", "−7"]]) assert.equal(wert(t), w, t);
  assert.deepEqual(kette("4−(−2)"), ["4−(−2)", "4+2", "6"]);
  assert.deepEqual(kette("−1+(−5)", true), ["−1+(−5)", "−1−5", "−6"]);
  assert.deepEqual(kette("2−7"), ["2−7", "−(7−2)", "−5"]);
  assert.deepEqual(kette("−3+5"), ["−3+5", "5−3", "2"]);
  assert.deepEqual(kette("−3−4"), ["−3−4", "−(3+4)", "−7"]);
  assert.deepEqual(kette("2·(−3)"), ["2·(−3)", "−(2·3)", "−6"]);
  assert.deepEqual(kette("−2·(−3)"), ["−2·(−3)", "2·3", "6"]);
  assert.deepEqual(kette("−7"), ["−7"]);
  for (const [t, w] of [["−3−4", "7"], ["−3+5", "−8"], ["2−7", "5"], ["4−(−2)", "2"], ["−2·(−3)", "−6"], ["−(−6)", "−6"], ["−7", "−7"]])
    assert.equal(irrtum(t, "typisch"), w, t);
  assert.equal(irrtum("−2−3", "immerPlus"), "5");
  assert.equal(irrtum("−2·(−3)", "immerPlus"), "6");
  for (const [v, f] of Object.entries(FORMEN)) for (const t of f) assert.equal(wert(t), v, t);
});

test("Schreibweise: echtes Minus, negative Zahlen nach einem Rechenzeichen in Klammern", () => {
  for (const f of Object.values(FORMEN).flat()) assert.ok(!/-|[+−·:][+−·:]/.test(f), f);
});

test("Das Vorzeichen zählt: In jedem festen Level liegt zu jedem Wert die Gegenzahl, auch mit anderen Zahlen", () => {
  for (const l of fest) for (let nr = 0; nr < 4; nr++) {
    const werte = new Set(haelftenVon({ ...naechste(l)(nr), rest: [] }).map(wert));
    // andere Zahlen werden gemischt verteilt, die Paare bleiben, weil jeder Satz genau so viele Werte hat wie die Lage
    for (const v of werte) assert.ok(werte.has(gegen(v)), `${l.id}, Partie ${nr + 1}: ${v} ohne ${gegen(v)}`);
  }
});
