import assert from "node:assert/strict";
import { DUR_SCHRITTE, TONARTEN, tonartVon, tonleiterVon, vorzeichenNamen } from "./tonleiter.ts";
import { grundname, midi } from "./tonhoehe.ts";

const namen = (n: string) => tonleiterVon(tonartVon(n)).map((t) => grundname(t.stamm, t.vz)).join(" ");

assert.equal(namen("C-Dur"), "c d e f g a h c");
assert.equal(namen("G-Dur"), "g a h c d e fis g");
assert.equal(namen("D-Dur"), "d e fis g a h cis d");
assert.equal(namen("A-Dur"), "a h cis d e fis gis a");
assert.equal(namen("F-Dur"), "f g a b c d e f");
assert.equal(namen("B-Dur"), "b c d es f g a b");
assert.equal(namen("Es-Dur"), "es f g as b c d es");

for (const t of TONARTEN) {
  const ton = tonleiterVon(t);
  assert.equal(ton.length, 8);
  // jeder Buchstabe genau einmal (Stufe 8 wiederholt Stufe 1)
  assert.equal(new Set(ton.slice(0, 7).map((x) => x.stamm)).size, 7, t.name);
  // Schritte
  ton.slice(1).forEach((x, i) => assert.equal(midi(x) - midi(ton[i]), DUR_SCHRITTE[i], `${t.name} Stufe ${i + 1}`));
  // Vorzeichen der Tonleiter stimmen mit der Tonart überein
  const vz = ton.slice(0, 7).filter((x) => x.vz !== 0).map((x) => grundname(x.stamm, x.vz));
  assert.deepEqual([...vz].sort(), [...vorzeichenNamen(t)].sort(), t.name);
}
assert.deepEqual(vorzeichenNamen(tonartVon("Es-Dur")), ["b", "es", "as"]);
assert.deepEqual(vorzeichenNamen(tonartVon("A-Dur")), ["fis", "cis", "gis"]);

console.log("tonleiter: alles richtig");
