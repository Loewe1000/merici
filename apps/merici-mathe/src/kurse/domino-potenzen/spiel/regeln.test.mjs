// npx tsx --test src/kurse/domino-potenzen/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { termeVon } from "../../maulwurf-domino/spiel/leveldaten.js";
import { pruefe } from "../../maulwurf-domino/spiel/pruefung.mjs";
import { irrtum, kette, wert } from "../../maulwurf-domino/spiel/thema.js";
import { KAPITEL } from "./level.js";
import { THEMA } from "./thema.js";

pruefe({ thema: THEMA, KAPITEL, kuerzel: "potenzdomino", soll: [0.9, 0.85, 0.85, 0.81, 0.76, 0.75, 0.62, 0.6],
  fallen: ["mal", "mal", "gesetz mal", "gesetz", "mal", "gedreht mal", "gesetz mal", "gesetz gedreht"] });

const alle = KAPITEL.flatMap((k) => k.level);

test("Potenzen: Werte und Umformungen", () => {
  for (const [t, w] of [["2^3", "8"], ["2^0", "1"], ["2^−3", "1/8"], ["(1/2)^−3", "8"], ["−2^2", "−4"], ["(−2)^2", "4"], ["2^3·2^2", "32"],
    ["(2^2)^3", "64"], ["10^3·10^2", "10^5"], ["10^−3", "1/1000"], ["8^(2/3)", "4"], ["4^(−1/2)", "1/2"], ["√[3]27", "3"], ["a^3·a^2", "a^5"],
    ["a^2:a^2", "1"], ["a^3:a^5", "a^−2"], ["a^2:a", "a"], ["a^3+a^3", "2a^3"], ["1/√a", "a^(−1/2)"], ["a·√a", "a^(3/2)"],
    ["√[3](a^2)", "a^(2/3)"],
    ["0,5a", "a/2"]]) assert.equal(wert(t), w, t);
  assert.deepEqual(kette("2^3·2^2"), ["2^3·2^2", "2^(3+2)", "2^5", "32"]);
  assert.deepEqual(kette("2^3·2^2", true), ["2^3·2^2", "2^5", "32"]);
  assert.deepEqual(kette("(a^2)^3"), ["(a^2)^3", "a^(2·3)", "a^6"]);
  assert.deepEqual(kette("2^−3"), ["2^−3", "1/2^3", "1/8"]);
  assert.deepEqual(kette("2^3+2^2"), ["2^3+2^2", "8+4", "12"]);
  assert.deepEqual(kette("4^(−1/2)", true), ["4^(−1/2)", "1/√4", "1/2"]);
  assert.deepEqual(kette("a^(1/2)"), ["a^(1/2)"]);
});

test("Umformungen: Jeder Term, den man rechnen muss, zeigt einen Zwischenschritt, sonst geht es in einem Blick", () => {
  const zahlen = /^(\d+\^\d+|\d+\^−1|0,\d+|\d+·\(−\d+\)|−\d+\^\d|\d+·\d+|√(\[\d\])?\d+)$/,
    mitA = /^(0,\d+a|a:\d|√(\[\d\])?a|√(\[\d\])?\(a\^\d\)|1\/(a|√(\[\d\])?a)(\^\d)?|a\^\d\+a\^\d)$/,
    ohneSchritt = (t) => zahlen.test(t) || mitA.test(t) || /^(10|\d*a)\^/.test(wert(t));
  for (const l of alle) for (const t of termeVon(l))
    if (wert(t) !== t) assert.ok(kette(t, true).length > 2 || ohneSchritt(t), `${l.id}: ${kette(t, true).join(" = ")}`);
  for (const l of alle) for (const t of termeVon(l)) for (const k of [true, false]) assert.ok(kette(t, k).length <= 4, t);
});

test("Fehlvorstellungen: genau die Werte, die Kinder herausbekommen", () => {
  for (const [name, t, w] of [["mal", "2^3", "6"], ["mal", "2^−2", "−4"], ["mal", "2^0", "0"], ["mal", "a^(1/2)", "a/2"],
    ["mal", "√[3]27", "9"],
    ["minus", "2^−3", "−8"], ["minus", "2^3", "8"], ["gesetz", "2^3·2^2", "64"], ["gesetz", "(2^2)^3", "32"], ["gesetz", "2^3+2^2", "32"],
    ["gesetz", "a^6:a^2", "a^3"], ["gesetz", "a^3+a^3", "a^6"], ["gedreht", "√[3](a^2)", "a^(3/2)"], ["gedreht", "(√a)^3", "a^(2/3)"],
    ["gedreht", "√a", "a^(1/2)"]]) assert.equal(irrtum(t, name), w, `${name}: ${t}`);
  // Jeder Irrtum trifft im Spiel auf Steine, die er für gleich hält, obwohl sie es nicht sind
  for (const name of Object.keys(THEMA.irrtuemer)) {
    const paare = alle.flatMap((l) => {
      const t = termeVon(l);
      return t.flatMap((a) => t.filter((b) => wert(a) !== wert(b) && irrtum(a, name) === irrtum(b, name)));
    });
    assert.ok(paare.length >= 10, `${name}: ${paare.length}`);
  }
});
