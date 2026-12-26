// npx tsx --test src/kurse/domino-brueche/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { termeVon } from "../../maulwurf-domino/spiel/leveldaten.js";
import { pruefe } from "../../maulwurf-domino/spiel/pruefung.mjs";
import { irrtum, kette, setzeBrueche, sichtbar, wert } from "../../maulwurf-domino/spiel/thema.js";
import { KAPITEL } from "./level.js";
import { THEMA } from "./thema.js";

pruefe({ thema: THEMA, KAPITEL, kuerzel: "bruchdomino", soll: [0.9, 0.86, 0.85, 0.8, 0.74, 0.7, 0.63, 0.58],
  fallen: ["minus", "komma", "stelle", "stelle", "komma", "vertauscht", "vertauscht", "abgebrochen"] });

const alle = KAPITEL.flatMap((k) => k.level);

test("Umformungen: ein Schritt, den man in Klasse 6 kennt", () => {
  assert.deepEqual(kette("6/8"), ["6/8", "(6:2)/(8:2)", "3/4"]);
  assert.deepEqual(kette("6/8", true), ["6/8", "3/4"]);
  assert.deepEqual(kette("0,4"), ["0,4", "4/10", "2/5"]);
  assert.deepEqual(kette("0,50"), ["0,50", "0,5", "5/10", "1/2"]);
  assert.deepEqual(kette("0,50", true), ["0,50", "0,5", "1/2"]);
  assert.deepEqual(kette("0,05"), ["0,05", "5/100", "1/20"]);
  assert.deepEqual(kette("40%"), ["40%", "40/100", "4/10", "2/5"]);
  assert.deepEqual(kette("40%", true), ["40%", "4/10", "2/5"]);
  assert.deepEqual(kette("25%", true), ["25%", "25/100", "1/4"]);
  assert.deepEqual(kette("6:8"), ["6:8", "6/8", "3/4"]);
  assert.deepEqual(kette("0,(3)"), ["0,(3)", "1:3", "1/3"]);
  assert.deepEqual(kette("1,25"), ["1,25", "1 25/100", "1 1/4"]);
  assert.deepEqual(kette("150%", true), ["150%", "1 5/10", "1 1/2"]);
  assert.deepEqual(kette("5:4"), ["5:4", "5/4", "1 1/4"]);
  assert.deepEqual(kette("8/6"), ["8/6", "4/3", "1 1/3"]);
  assert.deepEqual(kette("1,(3)"), ["1,(3)", "4:3", "4/3", "1 1/3"]);
  assert.deepEqual(kette("200%"), ["200%", "200/100", "2"]);
});

test("Typische Irrtümer: was dabei herauskommt", () => {
  assert.equal(irrtum("6/8", "minus"), irrtum("4/6", "minus"));
  assert.equal(irrtum("2/5", "komma"), wert("0,25"));
  assert.equal(irrtum("1/5", "komma"), wert("0,5"));
  assert.equal(irrtum("1 1/4", "komma"), wert("1,4"));
  assert.equal(irrtum("0,5", "stelle"), wert("5%"));
  assert.equal(irrtum("0,05", "stelle"), wert("50%"));
  assert.equal(irrtum("5%", "prozent"), wert("0,5"));
  assert.equal(irrtum("4:5", "vertauscht"), wert("5:4"));
  assert.equal(irrtum("0,(3)", "abgebrochen"), wert("0,3"));
  assert.equal(irrtum("1:3", "abgebrochen"), wert("30%"));
});

test("Nur Stoff aus dem Kapitel: kein Plus, Minus oder Mal auf den Steinen", () => {
  for (const l of alle) for (const t of termeVon(l)) assert.match(t, /^(\d+|\d+\/\d+|\d+ \d+\/\d+|\d+,\d+|\d+,\(\d\)|\d+%|\d+:\d+)$/, `${l.id}: ${t}`);
});

test("Unechte Brüche oder gemischte Zahlen: Zwei Schreibweisen eines Werts sehen auch nach dem Umschalten verschieden aus", () => {
  for (const art of ["unecht", "gemischt"]) {
    setzeBrueche(art);
    for (const l of alle) for (const f of [...(l.saetze ?? []).map((s) => s.formen), l.formen ?? {}]) for (const [v, t] of Object.entries(f))
      assert.equal(new Set(t.map(sichtbar)).size, t.length, `${l.id} ${art}: ${v}`);
  }
  setzeBrueche(undefined);
});
