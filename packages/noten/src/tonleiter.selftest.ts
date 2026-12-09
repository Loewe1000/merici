import assert from "node:assert/strict";
import { DUR_SCHRITTE, TONARTEN, tonartVon, tonleiterVon, vorzeichenNamen } from "./tonleiter.ts";
import { grundname, midi, type Ton } from "./tonhoehe.ts";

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

/* ---- Moll und Tonarten bis fünf Vorzeichen ---- */
import {
  ALLE_TONARTEN_BIS_5,
  DUR_BIS_5,
  MOLL_BIS_5,
  MOLL_SCHRITTE,
  abstandHalbtoene,
  enharmonisch,
  gebraeuchlich,
  gleichnamige,
  mitGegenvorzeichen,
  paralleltonart,
  quinteHoeher,
  quinteTiefer,
  stufeVon,
  tonartDM,
  tonartText,
  tonleiterDM,
} from "./tonleiter.ts";

const namenDM = (n: string) => tonleiterDM(tonartDM(n)).map((t) => grundname(t.stamm, t.vz)).join(" ");
assert.equal(namenDM("a-Moll"), "a h c d e f g a");
assert.equal(namenDM("b-Moll"), "b c des es f ges as b");
assert.equal(namenDM("gis-Moll"), "gis ais h cis dis e fis gis");
assert.equal(namenDM("fis-Moll"), "fis gis a h cis d e fis");
assert.equal(namenDM("H-Dur"), "h cis dis e fis gis ais h");
assert.equal(namenDM("Des-Dur"), "des es f ges as b c des");
assert.equal(namenDM("E-Dur"), "e fis gis a h cis dis e");
assert.equal(ALLE_TONARTEN_BIS_5.length, 22);
assert.equal(DUR_BIS_5.length, 11);
assert.equal(MOLL_BIS_5.length, 11);

const ohneVz = (t: (typeof ALLE_TONARTEN_BIS_5)[number]) => tonleiterDM(t).slice(0, 7).filter((x) => x.vz !== 0).map((x) => x.stamm).sort().join("");
for (const t of ALLE_TONARTEN_BIS_5) {
  const ton = tonleiterDM(t);
  assert.equal(ton.length, 8, t.name);
  assert.equal(new Set(ton.slice(0, 7).map((x) => x.stamm)).size, 7, `${t.name}: jeder Buchstabe einmal`);
  assert.equal(ton[7].stamm, ton[0].stamm);
  assert.equal(ton[7].vz, ton[0].vz);
  assert.ok(ton.every((x) => gebraeuchlich(x)), `${t.name}: nur gebräuchliche Namen`);
  // Töne mit Vorzeichen stimmen mit dem Feld vorzeichen überein
  assert.equal(ohneVz(t), [...t.vorzeichen].sort().join(""), t.name);
  assert.equal(t.vorzeichen.length, t.anzahl, t.name);
  if (t.geschlecht === "moll") ton.slice(1).forEach((x, i) => assert.equal(midi(x) - midi(ton[i]), MOLL_SCHRITTE[i], `${t.name} Schritt ${i + 1}`));
  // Parallele
  const p = paralleltonart(t);
  assert.equal(paralleltonart(p).name, t.name);
  assert.notEqual(p.geschlecht, t.geschlecht);
  const klassen = (x: typeof t) => [...new Set(tonleiterDM(x).slice(0, 7).map((y) => ((midi(y) % 12) + 12) % 12))].sort((a, b) => a - b).join();
  assert.equal(klassen(p), klassen(t), `${t.name} und ${p.name} haben die gleichen Tonhöhenklassen`);
  // Quinten
  const h = quinteHoeher(t);
  const ti = quinteTiefer(t);
  if (h) {
    assert.equal(h.geschlecht, t.geschlecht);
    assert.equal((midi({ ...h.grundton, oktave: 4 }) - midi({ ...t.grundton, oktave: 4 }) + 120) % 12, 7, `${t.name} zu ${h.name}`);
    // Kreuz-Tonarten: ein Kreuz mehr; b-Tonarten: ein b weniger (C-Dur zählt als Kreuz-Seite)
    assert.equal(h.art === "b" ? -h.anzahl : h.anzahl, (t.art === "b" ? -t.anzahl : t.anzahl) + 1, `${t.name}: Vorzeichenzahl`);
    assert.equal(quinteTiefer(h)?.name, t.name);
  }
  if (ti) assert.equal(quinteHoeher(ti)?.name, t.name);
}
assert.equal(quinteHoeher(tonartDM("H-Dur")), undefined);
assert.equal(quinteHoeher(tonartDM("gis-Moll")), undefined);
assert.equal(quinteTiefer(tonartDM("Des-Dur")), undefined);
assert.equal(quinteTiefer(tonartDM("b-Moll")), undefined);
assert.equal(quinteHoeher(tonartDM("C-Dur"))?.name, "G-Dur");
assert.equal(quinteTiefer(tonartDM("C-Dur"))?.name, "F-Dur");
assert.equal(quinteHoeher(tonartDM("F-Dur"))?.name, "C-Dur");
assert.equal(quinteHoeher(tonartDM("Es-Dur"))?.name, "B-Dur");
assert.equal(quinteTiefer(tonartDM("a-Moll"))?.name, "d-Moll");
assert.equal(paralleltonart(tonartDM("C-Dur")).name, "a-Moll");
assert.equal(paralleltonart(tonartDM("Es-Dur")).name, "c-Moll");
assert.equal(paralleltonart(tonartDM("b-Moll")).name, "Des-Dur");
assert.equal(gleichnamige(tonartDM("C-Dur"))?.name, "c-Moll");
assert.equal(gleichnamige(tonartDM("H-Dur"))?.name, "h-Moll");
assert.equal(gleichnamige(tonartDM("B-Dur"))?.name, "b-Moll");
assert.equal(gleichnamige(tonartDM("Es-Dur")), undefined);
assert.equal(gleichnamige(tonartDM("fis-Moll")), undefined);
assert.equal(tonartText("es", "moll"), "es-Moll");
assert.equal(tonartText("es", "dur"), "Es-Dur");

// Ton-Hilfen
const ton = (stamm: Ton["stamm"], vz: Ton["vz"] = 0, oktave = 4): Ton => ({ stamm, oktave, vz });
assert.equal(mitGegenvorzeichen(ton("g", 1))?.vz, -1);
assert.equal(mitGegenvorzeichen(ton("a", -1))?.vz, 1);
assert.equal(mitGegenvorzeichen(ton("h", -1)), undefined);
assert.equal(mitGegenvorzeichen(ton("c")), undefined);
assert.deepEqual(enharmonisch(ton("c", 1)), ton("d", -1));
assert.deepEqual(enharmonisch(ton("g", 1)), ton("a", -1));
assert.deepEqual(enharmonisch(ton("h", -1)), ton("a", 1));
assert.equal(enharmonisch(ton("c")), undefined);
assert.equal(enharmonisch(ton("h")), undefined);
for (const n of ["ces", "his", "eis", "fes", "cisis", "deses", "heses", "eses", "asas"]) assert.equal(gebraeuchlich(n), false, n);
for (const n of ["c", "cis", "des", "es", "as", "b", "h", "fis", "gis", "ais"]) assert.equal(gebraeuchlich(n), true, n);
assert.equal(abstandHalbtoene(ton("c"), ton("g")), 7);
assert.equal(stufeVon(tonleiterDM(tonartDM("G-Dur")), 7).stamm, "f");
// bestehende Dur-Tonleitern und Namen unverändert
assert.equal(TONARTEN.length, 7);

console.log("tonleiter (Moll, Tonarten bis fünf Vorzeichen): alles richtig");
