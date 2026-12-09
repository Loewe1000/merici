import assert from "node:assert/strict";
import { VORZEICHNUNG_POS, vzSpalten } from "./vorzeichnung.ts";
import { positionVon, type Stamm, type Ton } from "./tonhoehe.ts";

// Die Positionen der Vorzeichnung stimmen mit den Tönen der Reihenfolge überein (Oktave wie im Notenbild üblich)
const KREUZE: Stamm[] = ["f", "c", "g", "d", "a", "e", "h"];
const BES: Stamm[] = ["h", "e", "a", "d", "g", "c", "f"];
const t = (stamm: Stamm, oktave: number, vz: Ton["vz"] = 0): Ton => ({ stamm, oktave, vz });
const violinKreuz = [t("f", 5), t("c", 5), t("g", 5), t("d", 5), t("a", 4), t("e", 5), t("h", 4)];
const violinB = [t("h", 4), t("e", 5), t("a", 4), t("d", 5), t("g", 4), t("c", 5), t("f", 4)];
const bassKreuz = [t("f", 3), t("c", 3), t("g", 3), t("d", 3), t("a", 2), t("e", 3), t("h", 2)];
const bassB = [t("h", 2), t("e", 3), t("a", 2), t("d", 3), t("g", 2), t("c", 3), t("f", 2)];
violinKreuz.forEach((x, i) => assert.equal(positionVon(x, "violin"), VORZEICHNUNG_POS.violin.kreuz[i], `violin kreuz ${KREUZE[i]}`));
violinB.forEach((x, i) => assert.equal(positionVon(x, "violin"), VORZEICHNUNG_POS.violin.b[i], `violin b ${BES[i]}`));
bassKreuz.forEach((x, i) => assert.equal(positionVon(x, "bass"), VORZEICHNUNG_POS.bass.kreuz[i], `bass kreuz ${KREUZE[i]}`));
bassB.forEach((x, i) => assert.equal(positionVon(x, "bass"), VORZEICHNUNG_POS.bass.b[i], `bass b ${BES[i]}`));
// alle Positionen innerhalb des Systems samt Zwischenraum darüber und darunter (keine Hilfslinien)
for (const s of ["violin", "bass"] as const) for (const a of ["kreuz", "b"] as const) for (const p of VORZEICHNUNG_POS[s][a]) assert.ok(p >= -1 && p <= 9, `${s} ${a} ${p}`);

// Vorzeichenspalten
assert.deepEqual(vzSpalten([t("a", 4), t("c", 5, 1), t("e", 5)], "violin"), [0, 0, 0], "ein Vorzeichen: Spalte 0");
assert.deepEqual(vzSpalten([t("f", 4, 1), t("a", 4, 1), t("c", 5, 1)], "violin"), [0, 1, 2], "Fis-Dur: drei Spalten");
// gis-Moll (gis h dis), Des-Dur (des f as), b-Moll (b des f)
assert.deepEqual(vzSpalten([t("g", 4, 1), t("h", 4), t("d", 5, 1)], "violin"), [0, 0, 1], "gis h dis: Positionen 2 und 6 liegen weniger als 6 auseinander");
assert.deepEqual(vzSpalten([t("d", 4, -1), t("f", 4), t("a", 4, -1)], "violin"), [0, 0, 1], "des f as");
assert.deepEqual(vzSpalten([t("h", 4, -1), t("d", 5, -1), t("f", 5)], "violin"), [0, 1, 0], "b des f");
console.log("vorzeichnung.selftest: ok");
