// Welle 0, gemeinsame Grundlagen der Kodierungen: Unterkapitel-Zuordnung, Zeichen-Tafeln, Zahlen mit Tausenderpunkten, Hex lesen
// npx tsx --test server/tests/kodier-grundlagen-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { books, getBlockDef, locateBlock, taskFromSeed } from "../../src/content/index.ts";
import { kodierAbschnitt, kodierAufgabeVon } from "../../src/content/kodier/defs.ts";
import { KATALOG, KATALOG_THEMEN } from "../../src/content/kodier/katalog.ts";
import type { Aufgabe, AufgabeR, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { ohneTausenderpunkte, hexLesenSoll, pruefeRStellen, pruefeT, stellenSoll } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { ASCII_TAFEL, BRAILLE_ZAHLZEICHEN, BRAILLE_ZIFFERN, MORSE_ZIFFERN, TAFEL_TITEL, asciiNummer, asciiZeichen, brailleZahl } from "../../src/content/kodier/tafeln.ts";
import { BRAILLE, MORSE, punktNummern } from "../../src/content/kodier/codes.ts";
import { zuBasis } from "../../src/content/kodier/zahlen.ts";

const kompetenzen = KATALOG_THEMEN.flatMap((t) => t.kompetenzen.map((k) => [k.id, k.titel] as const));

test("Neue Kompetenzen im Katalog, HX2 heißt „Dezimal nach hex“", () => {
  const titel = new Map(kompetenzen);
  assert.equal(titel.get("ZC3"), "Den Aufbau eines Codes verstehen");
  assert.equal(titel.get("BI4"), "Wie viele Muster passen in n Bit?");
  assert.equal(titel.get("HX2"), "Dezimal nach hex");
  assert.equal(titel.get("HX3"), "Hex nach dezimal");
  assert.ok(titel.get("CK3")?.includes("ASCII"));
  assert.equal(titel.get("CK4"), "Fehler erkennen");
  const ids = kompetenzen.map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length, "jede Kompetenz nur einmal");
  // innerhalb eines Themas stehen die Kompetenzen in Zahlenreihenfolge (BK kommt vom Bildkodierungs-Agenten)
  assert.ok(ids.indexOf("BI3") < ids.indexOf("BI4") && ids.indexOf("HX2") < ids.indexOf("HX3") && ids.indexOf("CK2") < ids.indexOf("CK3"));
});

test("Unterkapitel: ASCII (1.8) und Fehler erkennen (1.9) hinten, leere werden nicht gezeigt, bestehende Übungen bleiben", () => {
  const abschnitte = books.find((b) => b.id === "codier")!.chapters[0].sections;
  const titel = abschnitte.map((s) => s.title);
  assert.deepEqual(titel.slice(0, 7), ["Morsecode", "Winkeralphabet", "Brailleschrift", "Binärkodierung", "Hexadezimalkodierung", "Farbkodierung (RGB und Hex-Farbcodes)", "Unbekannte Kodierungen anwenden"]);
  for (const s of abschnitte) assert.ok(s.blocks.length > 0, `${s.title}: kein leeres Unterkapitel`);
  const nummern = abschnitte.map((s) => s.number);
  assert.equal(new Set(nummern).size, nummern.length);
  // Nummern folgen der festen Stelle: 1.1 bis 1.7 unverändert, „Fehler erkennen“ ist 1.9, auch solange es kein ASCII gibt
  assert.deepEqual(nummern.slice(0, 7), ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7"]);
  const fehler = abschnitte.find((s) => s.title === "Fehler erkennen");
  assert.ok(fehler, "Fehler erkennen hat eine Übung");
  assert.equal(fehler.number, "1.9");
  const ascii = abschnitte.find((s) => s.title === "ASCII");
  if (ascii) assert.equal(ascii.number, "1.8");
  // Kennungen und Nummern gehören zusammen
  for (const s of abschnitte) assert.equal(s.id, `codier-1-${s.number.split(".")[1]}`);
});

test("ck2-programm-verdoppeln: Kompetenz CK4, Unterkapitel Fehler erkennen, Fingerabdruck wie vorher, Texte ohne Gedankenstrich", () => {
  const eintrag = KATALOG.find((e) => e.id === "ck2-programm-verdoppeln")!;
  assert.equal(eintrag.kompetenz, "CK4");
  assert.equal(locateBlock("ck2-programm-verdoppeln")?.section.title, "Fehler erkennen");
  assert.equal(kodierAbschnitt(eintrag), "Fehler erkennen");
  const a = kodierAufgabeVon(taskFromSeed(getBlockDef("ck2-programm-verdoppeln")!, 1, 5)) as Aufgabe;
  assert.equal(a.kompetenz, "CK4");
  const text = [a.titel, a.auftrag, ...a.tipps, a.erklaerung].join(" ");
  assert.ok(!/—| – /.test(text));
  assert.ok(/Fehler/.test(a.auftrag) && /Fehler/.test(a.erklaerung));
  assert.ok(!/geheim|verschlüssel/i.test(text));
});

test("erste Passung gewinnt: CK1 und CK2 bleiben bei den Unbekannten, CK3 und CK4 haben eigene Unterkapitel", () => {
  const e = (id: string, kompetenz: string) => kodierAbschnitt({ id, kompetenz });
  assert.equal(e("ck1-x", "CK1"), "Unbekannte Kodierungen anwenden");
  assert.equal(e("ck2-x", "CK2"), "Unbekannte Kodierungen anwenden");
  assert.equal(e("ck3-ascii-lesen", "CK3"), "ASCII");
  assert.equal(e("ck3-x", "CK3"), "ASCII");
  assert.equal(e("ck4-x", "CK4"), "Fehler erkennen");
  assert.equal(e("zc2-morse-ziffern-lesen", "ZC2"), "Morsecode");
  assert.equal(e("hx3-hex-nach-dezimal", "HX3"), "Hexadezimalkodierung");
  assert.equal(e("bi4-muster-zaehlen", "BI4"), "Binärkodierung");
  // jede Übung von Kapitel 1 steht genau einmal im Buch: die bestehenden (ohne `ort`) und die neuen Unterkapitel ab 1.11
  const ids = books.find((b) => b.id === "codier")!.chapters[0].sections.flatMap((s) => s.blocks.map((b) => b.id));
  assert.deepEqual([...ids].sort(), KATALOG.filter((x) => !x.ort || x.ort.startsWith("codier-1-")).map((x) => x.id).sort());
});

test("Zeichen-Tafeln als Daten: Morse-Ziffern, Braille-Zahlzeichen, ASCII", () => {
  assert.equal(MORSE_ZIFFERN.length, 10);
  for (const [z, code] of MORSE_ZIFFERN) assert.equal(code, MORSE[z]);
  assert.deepEqual(MORSE_ZIFFERN.map(([z]) => z), "0123456789".split(""));
  assert.deepEqual(punktNummern(BRAILLE_ZAHLZEICHEN), [3, 4, 5, 6]);
  assert.equal(BRAILLE_ZIFFERN.length, 10);
  const buchstabe: Record<string, string> = { "1": "A", "2": "B", "3": "C", "4": "D", "5": "E", "6": "F", "7": "G", "8": "H", "9": "I", "0": "J" };
  for (const [z, punkte] of BRAILLE_ZIFFERN) assert.deepEqual(punkte, BRAILLE[buchstabe[z]]);
  assert.equal(brailleZahl("205").length, 4);
  assert.deepEqual(brailleZahl("205")[0], BRAILLE_ZAHLZEICHEN);
  assert.deepEqual(brailleZahl("205")[1], BRAILLE.B);
  assert.deepEqual(brailleZahl("205")[2], BRAILLE.J);
  assert.equal(ASCII_TAFEL.length, 1 + 10 + 26);
  assert.equal(asciiNummer("A"), 65);
  assert.equal(asciiNummer("0"), 48);
  assert.equal(asciiNummer(" "), 32);
  assert.equal(asciiZeichen(90), "Z");
  assert.equal(asciiZeichen(5), undefined);
  assert.equal(new Set(ASCII_TAFEL.map(([, n]) => n)).size, ASCII_TAFEL.length);
  for (const art of ["morse", "winker", "braille", "hex", "morse-ziffern", "brailleZahl", "ascii", "asciiKlein", "asciiHex"] as const) assert.ok(TAFEL_TITEL[art].length > 3, art);
});

test("pruefeT mit art „zahl“: Leerzeichen und Tausenderpunkte bei großen Zahlen", () => {
  const a = (erwartet: string, art: AufgabeT["eingabe"]["art"] = "zahl"): AufgabeT => ({
    id: "test", seed: 1, format: "T", station: "Test", kompetenz: "BI4", titel: "Test", auftrag: "Test", tipps: ["a", "b", "c"], erklaerung: "e",
    reiz: [{ art: "text", text: "x" }],
    eingabe: { label: "Zahl", platzhalter: "Zahl", art },
    erwartet: [erwartet],
  });
  const gross = a("16777216");
  for (const e of ["16777216", "16 777 216", "16.777.216", " 16.777.216. ", "16 777 216", "16 777 216", "016777216", "16'777'216"]) assert.ok(pruefeT(gross, e).richtig, e);
  for (const e of ["16.777.21", "16.77.216", "1677721", "16777217", "16.777.217"]) assert.ok(!pruefeT(gross, e).richtig, e);
  assert.ok(pruefeT(a("65536"), "65.536").richtig);
  assert.ok(pruefeT(a("1024"), "1 024").richtig);
  assert.ok(pruefeT(a("1024"), "1.024").richtig);
  // ein Punkt, der keine Dreiergruppe abtrennt, ist keine Tausendertrennung
  assert.ok(!pruefeT(a("15"), "1.5").richtig);
  assert.ok(!pruefeT(a("1024"), "10.24").richtig);
  assert.equal(ohneTausenderpunkte("1.234.567"), "1234567");
  assert.equal(ohneTausenderpunkte("1.5"), "1.5");
  assert.equal(ohneTausenderpunkte("12.3456"), "12.3456");
  assert.equal(ohneTausenderpunkte("1234"), "1234");
  // Bitfolgen: Leerzeichen trennen nur, Punkte gehören nicht dazu
  const bits = a("10110110", "bits");
  assert.ok(pruefeT(bits, "1011 0110").richtig);
  assert.ok(!pruefeT(bits, "1.011.0110").richtig);
});

function hexLesen(zahl: number, summe = true): AufgabeR {
  return {
    id: "test-hex-lesen", seed: 1, format: "R", art: "stellen", station: "Hexpult", kompetenz: "HX3", titel: "Test", auftrag: "Test",
    tipps: ["a", "b", "c"], erklaerung: "e", zahl, basis: 16, stellen: 2, modus: "lesen", summe, tafel: "hex",
  };
}

test("StellenFeld Basis 16, Modus lesen: Sollwerte, Prüfung und Fehlerarten", () => {
  // B7 = 183: Wert 11, Beitrag 176, Wert 7, Beitrag 7
  assert.deepEqual(hexLesenSoll(0xb7), [11, 176, 7, 7]);
  assert.deepEqual(hexLesenSoll(0x4c), [4, 64, 12, 12]);
  assert.deepEqual(hexLesenSoll(0xa0), [10, 160, 0, 0]);
  for (const zahl of [16, 0x4c, 0xb7, 0xa0, 0xff, 0x77, 0x9c]) {
    const a = hexLesen(zahl);
    const soll = stellenSoll(a);
    assert.equal(soll.length, 4);
    assert.equal(Number(soll[1]) + Number(soll[3]), zahl, "die Beiträge ergeben die Zahl");
    assert.ok(pruefeRStellen(a, soll, String(zahl)).richtig, String(zahl));
    // Kleinbuchstaben und Leerzeichen sind für Zahlen egal, die Summe muss stimmen
    assert.equal(pruefeRStellen(a, soll, String(zahl + 1)).fehlercode, "summe-falsch");
    assert.equal(pruefeRStellen(a, soll, "").fehlercode, "zeilen-offen");
    assert.equal(pruefeRStellen(a, ["", ...soll.slice(1)], String(zahl)).fehlercode, "zeilen-offen");
    // ohne Summenfeld zählen nur die vier Felder
    assert.ok(pruefeRStellen(hexLesen(zahl, false), soll).richtig);
  }
  const a = hexLesen(0xb7);
  const f = (werte: string[], summe = "183") => pruefeRStellen(a, werte, summe);
  assert.equal(f(["12", "192", "7", "7"]).fehlercode, "ziffernwert-falsch");
  assert.match(f(["12", "192", "7", "7"]).hinweis ?? "", /Ziffer B/);
  assert.match(f(["12", "192", "6", "6"]).hinweis ?? "", /Ziffern B und 7/);
  assert.match(f(["12", "192", "7", "7"]).hinweis ?? "", /passt zu deinem Wert/, "Folgefehler: Beitrag passt zum eigenen Wert");
  assert.ok(!/176|183/.test(f(["12", "192", "7", "7"]).hinweis ?? ""), "der Hinweis verrät die Lösung nicht");
  assert.equal(f(["11", "11", "7", "7"]).fehlercode, "gewicht-vergessen");
  assert.equal(f(["11", "11", "7", "112"]).fehlercode, "gewicht-vertauscht");
  assert.equal(f(["11", "170", "7", "7"]).fehlercode, "beitrag-falsch");
  assert.equal(f(["11", "176", "7", "7"], "18").fehlercode, "summe-quersumme");
  assert.equal(f(["11", "176", "7", "7"], "100").fehlercode, "summe-falsch");
  assert.equal(f(["x", "176", "7", "7"]).fehlercode, "ziffernwert-falsch");
  // die Fehlercodes haben ein Stichwort (nicht „Antwort falsch“)
  for (const code of ["ziffernwert-falsch", "gewicht-vergessen", "gewicht-vertauscht", "beitrag-falsch", "summe-quersumme", "summe-falsch"])
    assert.notEqual(fehlerArt({ kompetenz: "HX3" }, { richtig: false, fehlercode: code })?.tag, "Antwort falsch", code);
  // Antworten-Hilfen der Tests (richtigeAntwort, falscheAntwort) kommen mit Hex lesen zurecht
  for (const zahl of [0x4c, 0xb7, 0xa0]) {
    const t = hexLesen(zahl);
    assert.ok(pruefeEingaben(t, richtigeAntwort(t)).richtig);
    for (let v = 0; v < 6; v++) assert.ok(!pruefeEingaben(t, falscheAntwort(t, v)).richtig);
  }
  // die bestehenden Tabellen sind unverändert: Viererblöcke (Basis 16, schreiben) und Bitreihe (Basis 2)
  assert.deepEqual(stellenSoll({ ...a, modus: "schreiben" }), [zuBasis(0xb7, 2, 8).slice(0, 4), zuBasis(0xb7, 2, 8).slice(4)]);
  assert.equal(stellenSoll({ ...a, basis: 2, modus: "lesen", stellen: 8, zahl: 5 }).length, 8);
});
