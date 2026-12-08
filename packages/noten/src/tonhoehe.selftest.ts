import assert from "node:assert/strict";
import { frequenz, midi, positionVon, tonAn, tonAusMidi, tonName, type Ton } from "./tonhoehe.ts";

const t = (stamm: Ton["stamm"], oktave: number, vz: Ton["vz"] = 0): Ton => ({ stamm, oktave, vz });

assert.equal(midi(t("c", 4)), 60);
assert.equal(Math.round(frequenz(midi(t("a", 4)))), 440);
assert.equal(midi(t("h", 3, -1)), 58);

assert.equal(positionVon(t("e", 4), "violin"), 0);
assert.equal(positionVon(t("c", 4), "violin"), -2);
assert.equal(positionVon(t("f", 5), "violin"), 8);
assert.equal(positionVon(t("g", 2), "bass"), 0);
assert.equal(positionVon(t("a", 3), "bass"), 8);
assert.equal(positionVon(t("c", 4), "bass"), 10);
assert.deepEqual(tonAn(2, "violin"), t("g", 4));
assert.deepEqual(tonAn(6, "bass"), t("f", 3));

assert.equal(tonName(t("c", 4)), "c′");
assert.equal(tonName(t("a", 5)), "a″");
assert.equal(tonName(t("c", 3)), "c");
assert.equal(tonName(t("h", 3, -1)), "b");
assert.equal(tonName(t("e", 4, -1)), "es′");
assert.equal(tonName(t("a", 4, -1)), "as′");
assert.equal(tonName(t("f", 4, 1)), "fis′");
assert.equal(tonName(t("g", 2)), "G");
assert.equal(tonName(t("e", 2, -1)), "Es");
assert.equal(tonName(t("h", 2, -1)), "B");
assert.equal(tonName(t("c", 1)), "C₁");
assert.equal(tonName(t("c", 6)), "c‴");
assert.equal(tonName(t("a", 0)), "A₂");

assert.deepEqual(tonAusMidi(61), t("c", 4, 1));
assert.deepEqual(tonAusMidi(61, -1), t("d", 4, -1));
assert.deepEqual(tonAusMidi(70, -1), t("h", 4, -1));

console.log("tonhoehe: alles richtig");
