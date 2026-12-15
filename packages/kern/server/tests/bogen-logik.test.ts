// Gesprächsbögen (Paket 18, F1), reine Logik der Bearbeitung: ändern, entfernen, ergänzen, wiederherstellen, Nachladen ohne Überschreiben, Blockschalter,
// Auswahl, Sperre des Drucks und Sätze auf dem Bogen. Ohne Browser und ohne React, erfundene Daten.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Gespraechsbogen, MatrixZeile } from "../../src/shared/kennzahlen.ts";
import {
  BOGEN_BLOECKE, TEXT_MAX_ZEICHEN, TEXT_MAX_ZEILEN, THEMEN_MAX, aenderungVon, aendereThema, anfangsBloecke, begrenzeText, cssText, druckSperre, druckTitel, entferneThema, ergaenzeThema, etwasGeaendert,
  fehlendeFaecher, gedruckteThemen, istGeaendert, schalteBlock, setzeText, stelleWiederHer, themenJeFach, vorbereitenText, wahlListe, zuVieleKinder, type Aenderungen,
} from "../../src/ui/uebersicht/bogen-logik.ts";

const fach = (name: string, klappt: string[], weiter: string[] = []) => ({ fach: name, uebungstage: 5, hausaufgaben: { puenktlich: 1, spaet: 0, versaeumt: 0, offen: 0 }, kursLevel: null, klappt, weiter });
const bogen = (o: Partial<Gespraechsbogen> = {}): Gespraechsbogen => ({ schluessel: "p1", name: "Anna", nurFach: null, faecher: [fach("mathe", ["Brüche", "Winkel"], ["Terme"])], verlauf: [], ohneDaten: false, ...o });
const themen = (b: Gespraechsbogen, a: Aenderungen, block: "klappt" | "weiter" = "klappt") => gedruckteThemen(b, aenderungVon(a, b.schluessel), block);

test("Themen ändern, entfernen und ergänzen: nur dieses Kind, dieser Block und dieses Fach", () => {
  const b = bogen();
  let a = aendereThema({}, b, "klappt", "mathe", 0, "Brüche\nkürzen");
  assert.deepEqual(themen(b, a), [{ fach: "mathe", themen: ["Brüche kürzen", "Winkel"] }], "ein Umbruch wird zum Leerzeichen");
  a = entferneThema(a, b, "klappt", "mathe", 1);
  a = ergaenzeThema(a, b, "klappt", "mathe");
  assert.deepEqual(themen(b, a), [{ fach: "mathe", themen: ["Brüche kürzen"] }], "leere Felder stehen nicht im Druck");
  a = aendereThema(a, b, "klappt", "mathe", 1, "Kopfrechnen");
  assert.deepEqual(themen(b, a), [{ fach: "mathe", themen: ["Brüche kürzen", "Kopfrechnen"] }]);
  assert.deepEqual(themen(b, a, "weiter"), [{ fach: "mathe", themen: ["Terme"] }]);
  assert.deepEqual(themen(bogen({ schluessel: "p2" }), a), [{ fach: "mathe", themen: ["Brüche", "Winkel"] }]);
  for (let i = 0; i < 9; i++) a = ergaenzeThema(a, b, "klappt", "mathe");
  assert.equal(themenJeFach(b, aenderungVon(a, "p1"), "klappt")[0]!.themen.length, THEMEN_MAX);
  a = entferneThema({}, b, "weiter", "mathe", 0);
  assert.deepEqual(themen(b, a, "weiter"), [], "ohne Themen entfällt der Block");
  assert.ok(istGeaendert(a, "p1", b), "auch das Entfernen ist eine Änderung");
});

test("Geändert oder nicht: leeres Zusatzfeld und zurückgetippter Text zählen nicht", () => {
  const b = bogen();
  assert.equal(istGeaendert({}, "p1", b), false);
  assert.equal(istGeaendert(ergaenzeThema({}, b, "klappt", "mathe"), "p1", b), false);
  const hin = aendereThema({}, b, "klappt", "mathe", 0, "X");
  assert.equal(istGeaendert(hin, "p1", b), true);
  const her = aendereThema(hin, b, "klappt", "mathe", 0, "Brüche");
  assert.equal(istGeaendert(her, "p1", b), false);
  assert.deepEqual(aenderungVon(her, "p1").themen, {}, "die Abweichung entfällt, neue Vorschläge kommen wieder an");
  assert.equal(istGeaendert(setzeText({}, "p1", "bemerkung", "  \n"), "p1", b), false);
  assert.equal(etwasGeaendert(setzeText({}, "p1", "vereinbarungen", "Jeden Montag üben"), [b]), true);
  assert.equal(etwasGeaendert(hin, []), true, "auch ohne geladenen Bogen geht nichts still verloren");
});

test("Vorschlag wiederherstellen: alle Texte dieses Kindes, die anderen bleiben", () => {
  const b = bogen(), c = bogen({ schluessel: "p2" });
  let a = setzeText(aendereThema({}, b, "klappt", "mathe", 0, "X"), "p1", "bemerkung", "B");
  a = setzeText(a, "p2", "vereinbarungen", "V");
  a = stelleWiederHer(a, "p1");
  assert.equal(istGeaendert(a, "p1", b), false);
  assert.deepEqual(themen(b, a), [{ fach: "mathe", themen: ["Brüche", "Winkel"] }]);
  assert.equal(istGeaendert(a, "p2", c), true);
});

test("Nachladen: geänderte Texte bleiben, unveränderte Vorschläge werden neu, ein neues Fach kommt dazu", () => {
  const vorher = bogen();
  let a = aendereThema({}, vorher, "klappt", "mathe", 0, "Mein Text");
  a = setzeText(a, "p1", "bemerkung", "Bleibt");
  const nachher = bogen({ faecher: [fach("mathe", ["Neu"], ["Neue Lücke"]), fach("physik", ["Optik"])] });
  assert.deepEqual(themen(nachher, a), [{ fach: "mathe", themen: ["Mein Text", "Winkel"] }, { fach: "physik", themen: ["Optik"] }]);
  assert.deepEqual(themen(nachher, a, "weiter"), [{ fach: "mathe", themen: ["Neue Lücke"] }]);
  assert.equal(aenderungVon(a, "p1").bemerkung, "Bleibt");
  // fällt das Fach beim Nachladen aus, bleibt der geänderte Text trotzdem stehen
  assert.deepEqual(themen(bogen({ faecher: [] }), a), [{ fach: "mathe", themen: ["Mein Text", "Winkel"] }]);
  assert.deepEqual(vorher.faecher[0]!.klappt, ["Brüche", "Winkel"], "die geladenen Daten bleiben unberührt");
});

test("Texte in Grenzen: Höchstlänge und Zeilen, ohne Wörter zu verlieren", () => {
  const viele = Array.from({ length: 12 }, (_, i) => `Zeile${i}`).join("\n");
  const t = begrenzeText(viele);
  assert.equal(t.split("\n").length, TEXT_MAX_ZEILEN);
  assert.match(t, /Zeile11/);
  assert.equal(begrenzeText("x".repeat(5000)).length, TEXT_MAX_ZEICHEN);
  assert.equal(aenderungVon(setzeText({}, "p1", "bemerkung", "a\r\nb"), "p1").bemerkung, "a\nb");
});

test("Blockschalter: anfangs an und aus wie im Plan, jeder schaltet nur sich", () => {
  const wahl = anfangsBloecke();
  assert.deepEqual(BOGEN_BLOECKE.filter((b) => wahl[b.id]).map((b) => b.id), ["uebung", "hausaufgaben", "klappt", "weiter", "verlauf", "vereinbarungen"]);
  assert.deepEqual(BOGEN_BLOECKE.filter((b) => !wahl[b.id]).map((b) => b.id), ["kind", "unterschriften"]);
  assert.deepEqual(schalteBlock(wahl, "kind", true), { ...wahl, kind: true });
  assert.equal(wahl.kind, false);
});

test("Fußzeile des Drucks: Namen als Zeichenkette in CSS, alles Verdächtige maskiert", () => {
  assert.equal(cssText("Zoë Müller-Lüdenscheidt, Klasse 7a"), '"Zoë Müller-Lüdenscheidt, Klasse 7a"');
  assert.equal(cssText('a"\\}\n<'), '"a\\22 \\5c \\7d \\a \\3c "');
});

test("Auswahl: alphabetisch, nicht verknüpfte Kinder mit ihrem Fach, höchstens 60", () => {
  const z = (schluessel: string, name: string, nurFach: MatrixZeile["nurFach"] = null) => ({ schluessel, name, nurFach }) as MatrixZeile;
  const liste = wahlListe({ zeilen: [z("p2", "Zoe"), z("p1", "Ödön")], ohneKonto: [z("mathe:u1", "Ben", { fach: "mathe", kindId: "u1" })] });
  assert.deepEqual(liste.map((k) => [k.schluessel, k.nurFach]), [["mathe:u1", "mathe"], ["p1", null], ["p2", null]]);
  const zelle = (fach: string) => ({ fach, zustand: "aktiv" }) as MatrixZeile["zellen"][number];
  const doppelt = wahlListe({ zeilen: [{ ...z("p1", "Amir"), zellen: [zelle("mathe"), null] }, { ...z("p2", "Amir"), zellen: [null, zelle("musik")] }], ohneKonto: [] });
  assert.deepEqual(doppelt.map((k) => k.faecher), [["mathe"], ["musik"]], "gleiche Namen lassen sich unterscheiden");
  assert.equal(vorbereitenText(1), "1 Bogen vorbereiten");
  assert.equal(vorbereitenText(12), "12 Bögen vorbereiten");
  assert.equal(zuVieleKinder(60), false);
  assert.equal(zuVieleKinder(61), true);
});

test("Druck gesperrt nur, solange ein Fach rechnet; ausgefallene Fächer betreffen ein nicht verknüpftes Kind nur im eigenen Fach", () => {
  const a = { faecher: [{ fach: "mathe", status: "wird-gerechnet" as const }, { fach: "physik", status: "nicht-erreichbar" as const }, { fach: "musik", status: "keine-daten" as const }] };
  assert.match(druckSperre(a)!, /^Mathe rechnet noch\./);
  assert.equal(druckSperre({ faecher: a.faecher.slice(1) }), null);
  assert.deepEqual(fehlendeFaecher(a, bogen()), ["physik"]);
  assert.deepEqual(fehlendeFaecher(a, bogen({ nurFach: "mathe" })), []);
  assert.equal(druckTitel("Klasse 7a"), "Gesprächsbogen Klasse 7a");
});
