// Welle 3: ck3-ascii-schreiben, ck4-dreifach-lesen, ck2-programm-alphabetnummer
// npx tsx --test server/tests/kodier-ck-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import type { AufgabeP, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { pruefeProgramm } from "../../src/content/kodier/programm.ts";
import { ASCII_KLEIN_TAFEL, ASCII_TAFEL, asciiNummer } from "../../src/content/kodier/tafeln.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { alphabetnummernCode } from "../../src/content/kodier/alphabetnummerProgramm.ts";

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7 + 1);
const ein = (id: string) => KATALOG.find((e) => e.id === id)!;
const gen = (id: string, seed: number) => ein(id).generator(seed) as AufgabeT;
const pruefe = (a: AufgabeT, text: string) => pruefeAufgabe(a, { text });
const reizText = (a: AufgabeT) => (a.reiz[0].art === "text" ? a.reiz[0].text : "");
const IDS = ["ck3-ascii-schreiben", "ck4-dreifach-lesen"];

test("Einträge: Format, Kompetenz, Unterkapitel", () => {
  assert.deepEqual(IDS.map((id) => [ein(id).format, ein(id).kompetenz]), [["T", "CK3"], ["T", "CK4"]]);
  assert.equal(kodierAbschnitt(ein("ck3-ascii-schreiben")), "ASCII");
  assert.equal(kodierAbschnitt(ein("ck4-dreifach-lesen")), "Fehler erkennen");
  assert.equal(ein("ck2-programm-alphabetnummer").format, "P");
  assert.equal(kodierAbschnitt(ein("ck2-programm-alphabetnummer")), "Unbekannte Kodierungen anwenden");
});

test("Lösung richtig, wiederholbar, keine undefined-Felder, keine Gedankenstriche, kein Verschlüsseln", () => {
  for (const id of IDS)
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      assert.deepEqual(a, gen(id, seed));
      assert.equal(pruefe(a, a.erwartet[0]).richtig, true, `${id} ${seed}`);
      assert.equal(new Set(a.tipps).size, 3);
      for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
      const alles = [a.auftrag, ...a.tipps, a.erklaerung, a.hinweis ?? ""].join(" ");
      assert.ok(!/[—–]| – /.test(alles), `Gedankenstrich ${id}`);
      assert.ok(!/geheim|verschlüssel|Chiffre/i.test(alles), `Verschlüsselung ${id}`);
    }
});

test("Tafeln: ASCII lesen unverändert, Kleinbuchstaben 97 bis 122", () => {
  assert.equal(ASCII_TAFEL.length, 37);
  assert.deepEqual([ASCII_KLEIN_TAFEL[0], ASCII_KLEIN_TAFEL[25]], [["a", 97], ["z", 122]]);
  assert.equal(gen("ck3-ascii-lesen", 3).tafel, "ascii");
});

test("ck3-ascii-schreiben: Nummern stimmen, Groß und klein kommen vor, Vielfalt", () => {
  const woerter = new Set<string>();
  let gemischt = 0, klein = 0, gross = 0;
  for (const seed of SEEDS) {
    const a = gen("ck3-ascii-schreiben", seed);
    const wort = /^Wort: (\S+)$/.exec(reizText(a))![1];
    woerter.add(wort);
    assert.equal(a.erwartet[0], [...wort].map((c) => asciiNummer(c)).join(" "));
    assert.equal(a.tafel, "asciiKlein");
    assert.equal(a.tafelOffen, true);
    if (wort === wort.toLowerCase()) klein++;
    else if (wort === wort.toUpperCase()) gross++;
    else gemischt++;
  }
  assert.ok(woerter.size >= 40 && gemischt > 0 && klein > 0 && gross > 0);
});

test("ck3-ascii-schreiben: typische Fehler", () => {
  const a = gen("ck3-ascii-schreiben", 1);
  const wort = /^Wort: (\S+)$/.exec(reizText(a))![1];
  const nr = [...wort].map((c) => asciiNummer(c));
  const fc = (teile: (number | string)[] | string) => pruefe(a, Array.isArray(teile) ? teile.join(" ") : teile).fehlercode;
  assert.equal(pruefe(a, nr.join("")).richtig, true, "ohne Leerzeichen gilt auch");
  assert.equal(fc(wort), "wort-abgeschrieben");
  assert.equal(fc(nr.slice(1)), "zahlenanzahl-falsch");
  assert.equal(fc("abc def"), "ascii-keine-nummer");
  // eine Nummer um eins daneben
  const nachbar = nr.map((n, i) => (i === 0 ? n + 1 : n));
  assert.equal(fc(nachbar), "ascii-nachbar");
  // Alphabetnummer statt ASCII
  assert.equal(fc([...wort].map((c) => c.toUpperCase().charCodeAt(0) - 64)), "alphabetnummer-statt-ascii");
  // Groß und klein: ein Wort mit gemischter Schreibweise suchen
  const b = SEEDS.map((s) => gen("ck3-ascii-schreiben", s)).find((x) => /^Wort: [A-Z][a-z]+$/.test(reizText(x)))!;
  const wb = /^Wort: (\S+)$/.exec(reizText(b))![1];
  const grossNr = [...wb].map((c) => c.toUpperCase().charCodeAt(0));
  const r = pruefe(b, grossNr.join(" "));
  assert.equal(r.fehlercode, "gross-klein");
  assert.match(r.hinweis!, /von \d+ Nummern stimmen/);
  assert.match(r.hinweis!, /kleinen Buchstaben/);
  const kleinNr = [...wb].map((c) => c.toLowerCase().charCodeAt(0));
  const r2 = pruefe(b, kleinNr.join(" "));
  assert.equal(r2.fehlercode, "gross-klein");
  assert.match(r2.hinweis!, /großen Buchstaben/);
  for (const code of ["gross-klein", "alphabetnummer-statt-ascii", "ascii-keine-nummer", "wort-abgeschrieben"]) assert.ok(fehlerArt(a, { richtig: false, fehlercode: code })?.tag.includes(" "), code);
});

test("ck4-dreifach-lesen: Mehrheit eindeutig, nie zwei Fehler in einer Gruppe, Abschreib-Strategie scheitert", () => {
  const laengen = new Set<number>();
  for (const seed of SEEDS) {
    const a = gen("ck4-dreifach-lesen", seed);
    const gruppen = /^Empfangen: ([01 ]+)$/.exec(reizText(a))![1].split(" ");
    const soll = a.erwartet[0];
    laengen.add(gruppen.length);
    assert.ok(gruppen.length >= 4 && gruppen.length <= 6);
    assert.ok(soll.includes("0") && soll.includes("1"));
    const gestoert = gruppen.filter((g, i) => g !== soll[i].repeat(3));
    assert.ok(gestoert.length >= 1 && gestoert.length <= 2);
    for (const g of gruppen) assert.equal([...g].filter((c) => c === (g.split("1").length - 1 >= 2 ? "1" : "0")).length >= 2, true);
    assert.equal(gruppen.map((g) => g.split("1").length - 1 >= 2 ? "1" : "0").join(""), soll);
    assert.notEqual(gruppen.map((g) => g[0]).join(""), soll, `erstes Bit ${seed}`);
    assert.equal(a.eingabe.art, "text");
  }
  assert.deepEqual([...laengen].sort(), [4, 5, 6]);
});

test("ck4-dreifach-lesen: typische Fehler", () => {
  const a = gen("ck4-dreifach-lesen", 8);
  const gruppen = /^Empfangen: ([01 ]+)$/.exec(reizText(a))![1].split(" ");
  const soll = a.erwartet[0];
  assert.equal(pruefe(a, gruppen.join("")).fehlercode, "nicht-zusammengefasst");
  assert.equal(pruefe(a, gruppen.join(" ")).fehlercode, "nicht-zusammengefasst");
  assert.equal(pruefe(a, gruppen.map((g) => g[0]).join("")).fehlercode, "erstes-bit");
  const kurz = pruefe(a, soll.slice(1));
  assert.equal(kurz.fehlercode, "laenge-falsch");
  assert.match(kurz.hinweis!, /Gruppen/);
  const kipp = soll.replace(/./, (c) => (c === "1" ? "0" : "1"));
  assert.equal(pruefe(a, kipp).fehlercode, "zeichen-falsch");
  assert.equal(pruefe(a, "abc").fehlercode, "zeichen-falsch");
  for (const code of ["nicht-zusammengefasst", "erstes-bit"]) assert.ok(fehlerArt(a, { richtig: false, fehlercode: code })?.tag.includes(" "), code);
});

// ---------- ck2-programm-alphabetnummer ----------

test("ck2-programm-alphabetnummer: Aufgabe, Muster besteht, Gerüst nicht, typische Programmfehler", () => {
  const codes = new Set<string>();
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const a = ein("ck2-programm-alphabetnummer").generator(seed) as AufgabeP;
    const setup = a.setup as { art: string; code: string; zielText: string; klar: string };
    assert.equal(setup.art, "alphabetnummer");
    assert.equal(setup.code, alphabetnummernCode(setup.zielText));
    assert.equal(setup.code.length, 2 * setup.zielText.length);
    codes.add(setup.zielText);
    assert.equal(a.welt, "werkstatt");
    assert.equal(a.taskId, "ck2-programm-alphabetnummer");
    assert.equal(pruefeProgramm(a, a.loesung).richtig, true, `Muster ${seed}`);
    assert.equal(pruefeProgramm(a, a.starter).richtig, false);
    for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
    assert.ok(!/[—–]| – /.test([a.auftrag, ...a.tipps, a.erklaerung].join(" ")));
  }
  assert.ok(codes.size >= 5);
  const a = ein("ck2-programm-alphabetnummer").generator(3) as AufgabeP;
  // Off-by-one: Stelle n statt n - 1
  const offBy = a.loesung.replace("n - 1, n)", "n, n + 1)");
  assert.equal(pruefeProgramm(a, offBy).richtig, false);
  // Nur eine feste Antwort ausgeben besteht nicht
  const wort = (a.setup as { zielText: string }).zielText;
  assert.equal(pruefeProgramm(a, `gib_aus("${wort}")\n`).richtig, false);
  assert.equal(pruefeProgramm(a, "while while").syntax, true);
});

test("alphabetnummernCode: WELT, ZUG, HUT", () => {
  assert.equal(alphabetnummernCode("WELT"), "23051220");
  assert.equal(alphabetnummernCode("ZUG"), "262107");
  assert.equal(alphabetnummernCode("BAD"), "020104");
});
