// Texte, Adressen und Sortierung der fachübergreifenden Ansichten (Paket 11, src/ui/uebersicht): reine Funktionen, ohne Browser und ohne React.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALLE_FAECHER_PFAD, erzeugeUebersichtHref, teilAusPfad, uebersichtHref, zeilenHref, zielAusTeil } from "../../src/ui/uebersicht/adressen.ts";
import { FUSSZEILE, datumKurz, kalenderwoche, klasseUnterzeile, klassenAnzeige, prozentpunkte, sortiereKlassen, standText, tagMitWochentag, unterschiedZahl, fehlerText, fussnoten, hausaufgabenText, sortiere, statusHinweis, teilstatus, vergleichsZeitraum, wochentageKurz, hinweiseZaehlung, unterschiedProzent, wocheLaeuft, zeitraumKurz, zelleAufgaben, zustandKurz, zustandText } from "../../src/ui/uebersicht/text.ts";

const HIER = path.dirname(fileURLToPath(import.meta.url));

test("fester Satz unter jeder Ansicht und eine Fußnote: zusammen höchstens zwei feste Fußzeilen", () => {
  assert.equal(FUSSZEILE, "Die Zahlen zeigen die Nutzung der Plattform, keine Note und keine Leistung im Unterricht.");
  const a = fussnoten({ stand: Date.UTC(2026, 11, 14, 8, 30), bekannteKinder: 27, verknuepfungsgrad: 0.95, vorlaeufig: false });
  assert.equal(a.length, 1);
  assert.match(a[0]!, /27 Kinder sind die Kinder des Fachs mit den meisten/);
  assert.doesNotMatch(fussnoten({ stand: Date.now(), bekannteKinder: 27, verknuepfungsgrad: 1, vorlaeufig: false }, false)[0]!, /27 Kinder/, "ohne Konten ohne Verbindung steht der Satz nicht da");
  const b = fussnoten({ stand: Date.now(), bekannteKinder: 20, verknuepfungsgrad: 0.5, vorlaeufig: true });
  assert.equal(b.length, 1, "auch bei „vorläufig“ bleibt es bei einer Fußnote, damit mit dem festen Satz nur zwei Zeilen stehen");
  assert.match(b[0]!, /20 Kinder.*50 %.*vorläufig/);
});

test("Zustände: ruhig nennt die Schultage, nie ein Urteil; nichts zugewiesen und nie angemeldet sind eigene Worte", () => {
  assert.equal(zustandText("ruhig", 12), "ruhig seit 12 Schultagen");
  assert.equal(zustandText("ruhig", 1), "ruhig seit 1 Schultag");
  assert.equal(zustandText("nichts-zugewiesen", null), "nichts zugewiesen");
  assert.equal(zustandText("nie-angemeldet", null), "noch nie angemeldet");
  assert.equal(zustandText("nicht-im-einsatz", null), "nicht im Einsatz");
  assert.equal(zustandKurz("aktiv", null), "aktiv");
});

test("Teilstatus: nur Fächer mit Problem werden genannt, „keine Daten“ ist keines", () => {
  const t = teilstatus([{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }, { fach: "musik", status: "keine-daten" }, { fach: "informatik", status: "wird-gerechnet" }]);
  assert.deepEqual(t, ["Physik: gerade nicht erreichbar, die Zahlen fehlen", "Informatik: wird noch gerechnet"]);
  assert.equal(statusHinweis("mathe", "ok"), null);
});

test("Sortierung nur nach Name, zuletzt aktiv oder Hinweisen; ohne Eingabeänderung", () => {
  const z = [
    { name: "Cleo", letzteAktivitaet: "2026-12-10", hinweise: 0 },
    { name: "Anna", letzteAktivitaet: null, hinweise: 2 },
    { name: "Ben", letzteAktivitaet: "2026-12-01", hinweise: 2 },
  ];
  assert.deepEqual(sortiere(z, "name").map((x) => x.name), ["Anna", "Ben", "Cleo"]);
  assert.deepEqual(sortiere(z, "hinweise").map((x) => x.name), ["Anna", "Ben", "Cleo"]);
  assert.deepEqual(sortiere(z, "zuletzt").map((x) => x.name), ["Anna", "Ben", "Cleo"], "am längsten ohne Aktivität zuerst");
  assert.equal(z[0]!.name, "Cleo");
});

test("Datum, Hausaufgaben, Fehlertexte", () => {
  assert.equal(datumKurz("2026-12-04"), "4.12.");
  assert.equal(datumKurz("2026-12-04", true), "4.12.2026");
  assert.equal(datumKurz(null), "");
  assert.equal(hausaufgabenText({ faellig: 4, puenktlich: 3 }), "3 von 4 pünktlich");
  assert.equal(hausaufgabenText({ faellig: 0, puenktlich: 0 }), "keine fällig");
  assert.equal(fehlerText("nicht-gefunden"), "Dazu gibt es nichts zu sehen.");
});

test("Adressen: Klassenschlüssel mit Doppelpunkt, Kinder ohne Verknüpfung, Rückweg aus der Route", () => {
  assert.equal(uebersichtHref.klasse("uuid:ab/c"), `#/lehrkraft/${ALLE_FAECHER_PFAD}/klasse/uuid%3Aab%2Fc`);
  assert.deepEqual(zielAusTeil([]), { art: "start" });
  assert.deepEqual(zielAusTeil(["klasse", "uuid:ab/c"]), { art: "klasse", gruppenKey: "uuid:ab/c" });
  assert.deepEqual(zielAusTeil(["kind", "p1"]), { art: "kind", personId: "p1" });
  assert.deepEqual(zielAusTeil(["kind-fach", "mathe", "u1"]), { art: "kind-fach", fach: "mathe", userId: "u1" });
  assert.deepEqual(zielAusTeil(["kind-fach", "mathe"]), { art: "start" }, "Unvollständiges führt zur Auswahl");
  assert.deepEqual(zielAusTeil(["klasse", "a", "b"]), { art: "start" });
  // Gesprächsbögen: nur in der Verwaltung, im Fach führt die Adresse zur Startseite der Ansichten
  const vw = erzeugeUebersichtHref("#/uebersicht");
  assert.equal(vw.bogen("uuid:ab/c"), "#/uebersicht/bogen/uuid%3Aab%2Fc");
  assert.equal(vw.bogen("uuid:a", "mathe:u-1"), "#/uebersicht/bogen/uuid%3Aa/mathe%3Au-1");
  assert.deepEqual(zielAusTeil(["bogen", "uuid:a"], true), { art: "bogen", gruppenKey: "uuid:a", schluessel: null });
  assert.deepEqual(zielAusTeil(["bogen", "uuid:a", "mathe:u-1"], true), { art: "bogen", gruppenKey: "uuid:a", schluessel: "mathe:u-1" });
  for (const teil of [["bogen"], ["bogen", "a", "b", "c"]]) assert.deepEqual(zielAusTeil(teil, true), { art: "start" });
  assert.deepEqual(zielAusTeil(["bogen", "uuid:a"]), { art: "start" });
  // Blatt für den Elternabend: ebenso nur in der Verwaltung
  assert.equal(vw.elternabend("uuid:ab/c"), "#/uebersicht/elternabend/uuid%3Aab%2Fc");
  assert.deepEqual(zielAusTeil(["elternabend", "uuid:a"], true), { art: "elternabend", gruppenKey: "uuid:a" });
  for (const teil of [["elternabend"], ["elternabend", "a", "b"]]) assert.deepEqual(zielAusTeil(teil, true), { art: "start" });
  assert.deepEqual(zielAusTeil(["elternabend", "uuid:a"]), { art: "start" });
  assert.deepEqual(zielAusTeil(["klasse", "uuid:a"], true), { art: "klasse", gruppenKey: "uuid:a" });
  assert.deepEqual(teilAusPfad(["lehrkraft", ALLE_FAECHER_PFAD, "klasse", "x"]), ["klasse", "x"]);
  assert.equal(teilAusPfad(["lehrkraft", "klasse", "x"]), null);
  assert.equal(zeilenHref("mathe:u-1"), uebersichtHref.kindEinesFachs("mathe", "u-1"));
  assert.equal(zeilenHref("936872fb-add9-4a24-b719-8026bcdd604c"), uebersichtHref.kind("936872fb-add9-4a24-b719-8026bcdd604c"));
});

test("Quelltexte der Ansichten: keine Gedankenstriche, keine Rang-Wörter, kein natives select", () => {
  const dateien = [
    ...fs.readdirSync(path.join(HIER, "../../src/ui/uebersicht")).map((f) => path.join(HIER, "../../src/ui/uebersicht", f)),
    path.join(HIER, "../../src/uebersicht-api.ts"),
    path.join(HIER, "../kennzahlen/koordinator.ts"),
    path.join(HIER, "../kennzahlen/uebersicht-routen.ts"),
    path.join(HIER, "../kennzahlen/zusammenfuehren.ts"),
    path.join(HIER, "../kennzahlen/elternabend.ts"),
  ];
  assert.ok(dateien.length >= 12);
  for (const d of dateien) {
    const q = fs.readFileSync(d, "utf8");
    assert.doesNotMatch(q, /—| – /, `${path.basename(d)}: Gedankenstrich`);
    assert.doesNotMatch(q, /<select[\s>]/, `${path.basename(d)}: natives select`);
  }
  for (const d of dateien.filter((f) => /ui[\\/]uebersicht/.test(f) && /\.(tsx|ts)$/.test(f))) {
    const q = fs.readFileSync(d, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(q, /\b(Rang|Ranking|Platz\s?\d|Bestenliste)\b/i, `${path.basename(d)}: Rang`);
  }
});

test("Klassennamen, Kalenderwoche, Vorzeichen und Stand: lesbar und mit Leerzeichen", () => {
  assert.equal(klassenAnzeige("Klasse10c", 10), "Klasse 10c");
  assert.equal(klassenAnzeige("Klasse 7c", 7), "Klasse 7c");
  assert.equal(klassenAnzeige("7c", 7), "Klasse 7c");
  assert.equal(klassenAnzeige("", 9), "Klasse (Jahrgang 9)");
  assert.equal(klassenAnzeige(null), "Klasse");
  assert.equal(klassenAnzeige("Mathe-Kurs 9"), "Mathe-Kurs 9", "andere Namen bleiben");
  assert.deepEqual(sortiereKlassen([{ name: "Klasse10c", jahrgang: 10 }, { name: "Klasse5a", jahrgang: 5 }, { name: "Klasse7c", jahrgang: 7 }, { name: "Klasse7a", jahrgang: 7 }]).map((k) => k.name), ["Klasse5a", "Klasse7a", "Klasse7c", "Klasse10c"]);
  assert.equal(kalenderwoche("2026-12-14"), "KW 51");
  assert.equal(tagMitWochentag("2026-12-14"), "Mo 14.12.");
  assert.equal(unterschiedZahl(105, 95), "+10");
  assert.equal(unterschiedZahl(3, 6), "−3");
  assert.equal(unterschiedZahl(3, 3), "±0");
  assert.equal(unterschiedZahl(3, null), "");
  assert.equal(prozentpunkte(-57), "−57");
  assert.equal(prozentpunkte(3), "+3");
  assert.match(standText(new Date(2026, 11, 15, 1, 54).getTime()), /^Stand 15\.12\.2026, 01:54 Uhr$/);
});

test("Wochenvergleich: kein doppelter Schlusspunkt, Datumsangaben bleiben zusammen", () => {
  const t = vergleichsZeitraum({ diese: { von: "2026-12-14", bis: "2026-12-15" }, vorher: { von: "2026-12-07", bis: "2026-12-08" } });
  assert.equal(t, "Mo\u00a014.12. bis Di\u00a015.12. gegen Mo\u00a07.12. bis Di\u00a08.12.");
  assert.ok(!t.includes(".."));
  assert.equal(vergleichsZeitraum({ diese: { von: "2026-12-14", bis: "2026-12-14" }, vorher: null }), "Mo\u00a014.12.");
  assert.equal(wochentageKurz({ von: "2026-12-14", bis: "2026-12-15" }), "Mo bis Di");
  assert.equal(wochentageKurz(null), "");
});

test("Hinweise zählen Kinder, Matrix-Zellen nennen Tage ausgeschrieben", () => {
  assert.equal(hinweiseZaehlung([{ zeile: "a" }, { zeile: "a" }, { zeile: "b" }, { zeile: null }]), "4 Hinweise zu 2 Kindern");
  assert.equal(hinweiseZaehlung([{ zeile: null }]), "1 Hinweis");
  assert.equal(zustandKurz("gelegentlich", 12), "vor 12 Schultagen");
  assert.equal(zustandKurz("ruhig", 23), "23 Schultage ruhig");
  const z = { zustand: "aktiv", aufgabenJahr: 228, aufgaben4Wochen: 78 } as Parameters<typeof zelleAufgaben>[0];
  assert.deepEqual(zelleAufgaben(z), ["228\u00a0gesamt", "78\u00a0in\u00a04\u00a0Wo."]);
});

test("Zeiträume, laufende Woche, Prozent beim Unterschied und Hinweiszahl über der Klassengröße", () => {
  assert.equal(zeitraumKurz({ von: "2026-12-14", bis: "2026-12-15" }), "14. bis 15.12.");
  assert.equal(zeitraumKurz({ von: "2026-11-30", bis: "2026-12-01" }), "30.11. bis 1.12.");
  assert.equal(zeitraumKurz({ von: "2026-12-14", bis: "2026-12-14" }), "14.12.");
  assert.equal(zeitraumKurz(null), "");
  assert.equal(wocheLaeuft("2026-12-14", "2026-12-15"), true);
  assert.equal(wocheLaeuft("2026-12-07", "2026-12-15"), false);
  assert.equal(unterschiedProzent(12, 10), "", "bei kleinen Ausgangswerten keine Prozente");
  assert.equal(unterschiedProzent(50, 25), "+100 %");
  assert.equal(unterschiedProzent(20, 40), "−50 %");
  assert.equal(hinweiseZaehlung([{ zeile: "a" }, { zeile: "b" }, { zeile: "c" }], 2), "3 Hinweise. Ein Name kann mehrmals vorkommen: Konten, die noch nicht verbunden sind, zählen einzeln, jeweils mit den Zahlen des genannten Fachs");
  assert.match(hinweiseZaehlung([{ zeile: "a", name: "Mila Beispiel" }, { zeile: "b", name: "Mila Beispiel" }], 26), /^2 Hinweise\. Ein Name kann mehrmals/);
  assert.equal(hinweiseZaehlung([{ zeile: "a" }, { zeile: "b" }], 26), "2 Hinweise zu 2 Kindern");
});

test("Unterzeile einer Klasse in der Auswahl: Kinder und Fächer, wenn der Server sie meldet, sonst der Jahrgang", () => {
  assert.equal(klasseUnterzeile({ jahrgang: 7, kinder: 24, faecher: ["mathe", "physik"] }), "24 Kinder · Mathe, Physik");
  assert.equal(klasseUnterzeile({ jahrgang: 7, kinder: 1, faecher: [] }), "1 Kind");
  assert.equal(klasseUnterzeile({ jahrgang: 7, kinder: null }), "Jahrgang 7");
  assert.equal(klasseUnterzeile({ jahrgang: null }), "");
});
