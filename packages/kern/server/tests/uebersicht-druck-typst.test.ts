// Druck der Verwaltung mit echtem Typst, erfundene Daten in den Grenzfällen: ein normaler Gesprächsbogen mit vier Fächern und das Blatt für den Elternabend
// bleiben auf einer Seite, viel Text bricht um, 60 Bögen passen in einen Lauf. Aufruf in packages/kern: npx tsx --test server/tests/uebersicht-druck-typst.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ElternabendAntwort, Gespraechsbogen, GespraechsbogenAntwort, KlasseGesamt, MatrixZeile } from "../../src/shared/kennzahlen.ts";
import { bogenDruck, druckDatei, elternabendDruck, klasseDruck, liesBogenEingabe, liesElternabendTexte, liesKlasseEingabe, schuljahrDruck } from "../kennzahlen/druck-daten.ts";
import { druckPdf } from "../kennzahlen/druck.ts";
import { echtesTypst, seitenZahl } from "./typst-attrappe.ts";

const FAECHER = ["mathe", "physik", "informatik", "musik"];
const montag = (i: number) => new Date(Date.UTC(2026, 8, 28 + 7 * i)).toISOString().slice(0, 10);
const status = FAECHER.map((fach) => ({ fach, status: "ok" as const }));
const bogen = (schluessel: string, name = "Mila Beispiel"): Gespraechsbogen => ({
  schluessel, name, nurFach: null, ohneDaten: false,
  faecher: FAECHER.map((fach, i) => ({ fach, uebungstage: 23 - i * 5, hausaufgaben: { puenktlich: 8 - i, spaet: 1, versaeumt: i, offen: 1 }, kursLevel: fach === "physik" ? 12 : null, klappt: ["Brüche kürzen und erweitern", "Brüche addieren", "Winkel messen"], weiter: ["Textaufgaben mit Brüchen", "Runden", "Terme"] })),
  verlauf: Array.from({ length: 12 }, (_, i) => ({ ab: montag(i), ferien: i === 2, tage: Object.fromEntries(FAECHER.map((f, j) => [f, i === 2 ? 0 : (i * 3 + j * 2) % 6])) })),
});
const antwort = (boegen: Gespraechsbogen[]) => ({ klasse: { gruppenKey: "g", name: "7a", jahrgang: 7 }, heute: "2026-12-16", stand: Date.UTC(2026, 11, 16, 9), zeitraum: { von: "2026-08-01", bis: "2026-12-16" }, faecher: status, boegen }) as GespraechsbogenAntwort;
const LANG = "Wir üben täglich kurz. # $x^2$ [a] *b* _c_ @d \\e `f` <g> // /* \"#panic()\" ".repeat(9).slice(0, 500);
const seiten = async (boegen: Gespraechsbogen[], body: Record<string, unknown> = {}) => seitenZahl(await druckPdf("bogen", bogenDruck(antwort(boegen), liesBogenEingabe(body, boegen.map((b) => b.schluessel), FAECHER))));
const opt = { skip: echtesTypst ? false : "typst nicht installiert" };

test("Gesprächsbogen: vier Fächer mit je drei Themen auf einer Seite, viel Text auf mehreren, sehr lange Namen und Wörter brechen um", opt, async () => {
  assert.equal(await seiten([bogen("a")]), 1);
  const voll = { bloecke: { kind: true, unterschriften: true }, aenderungen: { a: { bemerkung: LANG, vereinbarungen: LANG, themen: Object.fromEntries(FAECHER.map((f) => [`klappt:${f}`, [LANG.slice(0, 80), "W".repeat(80), "c", "d"]])) } } };
  assert.equal(await seiten([bogen("a", "Maximiliane-Alexandra von Beispielhausen-Musterstein")], voll), 2);
});

test("60 Bögen in einem PDF, je Kind eine Seite", opt, async () => {
  assert.equal(await seiten(Array.from({ length: 60 }, (_, i) => bogen(`k${i}`, `Kind ${i}`))), 60);
});

test("Elternabend: vier Fächer mit fünf langen Kapiteln, ausgefallenes Fach und voller Elterntext auf genau einer Seite", opt, async () => {
  const stufen = ["keine", "wenige", "mehrere", "haelfte", "fast-alle"];
  const a = {
    klasse: { name: "7a", jahrgang: 7 }, heute: "2026-12-16", stand: Date.UTC(2026, 11, 16, 9), zeitraum: { von: "2026-08-01", bis: "2026-12-16" }, faecher: [...status.slice(1), { fach: "mathe", status: "nicht-erreichbar" }],
    uebung: FAECHER.map((fach, j) => ({ fach, kinder: 26, geuebt28: stufen[4 - j], verlauf: Array.from({ length: 12 }, (_, i) => ({ ab: montag(i), ferien: false, stufe: stufen[(i + j) % 5] })), kapitel: [1, 2, 3, 4, 5].map((n) => `Terme und Gleichungen mit Brüchen und Klammern, Teil ${n}`) })),
  } as ElternabendAntwort;
  assert.equal(seitenZahl(await druckPdf("elternabend", elternabendDruck(a, liesElternabendTexte({ ueberschrift: "W".repeat(60), unterstuetzen: LANG })))), 1);
});

test("Klasse, Hinweise: alle Hinweise auf dem Papier, ein Format für das ganze PDF, jedes Zeichen der Matrix gezeichnet", opt, async () => {
  const zustaende = ["aktiv", "gelegentlich", "ruhig", "nie-angemeldet"] as const;
  const zeilen = Array.from({ length: 12 }, (_, i) => ({
    schluessel: `p${i}`, personId: `p${i}`, nurFach: null, name: `Kind ${i}`, aktiveFaecher: 1, eingesetzteFaecher: 4, hausaufgabenOffen: 1, letzteAktivitaet: "2026-12-10", unsicher: false, hinweise: 1, evtlDasselbe: null,
    zellen: FAECHER.map((fach, j) => ({ fach, zustand: zustaende[(i + j) % 4], ruhigSeit: 12, aufgabenJahr: 20, aufgaben4Wochen: 5, kursLevel: null, wochen: [1, 2, 0, 3] })),
  })) as unknown as MatrixZeile[];
  const k = {
    gruppenKey: "g", name: "7a", jahrgang: 7, heute: "2026-12-16", stand: Date.UTC(2026, 11, 16, 9), bekannteKinder: 12, verknuepfungsgrad: 1, vorlaeufig: false, hinweiseSichtbar: 5, hinweiseUnvollstaendig: false,
    faecher: FAECHER.map((fach) => ({ fach, status: "ok", imEinsatz: true, verknuepfungsgrad: 1, kinder: 12, nichtVerknuepft: 0, nichtUeberIserv: 0 })), zeilen, ohneKonto: [], unsichere: 0, nichtVerknuepft: [], reichweite: null,
    hinweise: Array.from({ length: 30 }, (_, i) => ({ regel: "A1", zeile: `p${i % 12}`, name: `Kind ${i % 12}`, fach: "mathe", positiv: false, text: `Hinweis ${i}` })),
    zusammenfassung: [{ fach: "mathe", imEinsatz: true, kinder: 12, aktiveKinder: 5, hausaufgabenPuenktlich: null, wochen: Array.from({ length: 12 }, (_, i) => ({ ab: montag(i), aktiveKinder: i > 2 ? 4 : 0, ferien: i === 1 })) }],
    fristen: [{ woche: "2026-12-14", fach: "mathe", naechste: "2026-12-16", offen: 3 }, { woche: "2026-12-14", fach: "physik", naechste: "2026-12-16", offen: 2 }],
  } as unknown as KlasseGesamt;
  const d = klasseDruck(k, liesKlasseEingabe({ ansicht: "hinweise" }));
  assert.equal(d.seiten.length, 1);
  assert.ok(d.seiten[0]!.quer);
  const text = JSON.stringify(d);
  assert.doesNotMatch(text, /undefined|NaN/);
  for (let i = 0; i < 30; i++) assert.ok(text.includes(`Hinweis ${i}"`), String(i));
  // Hausaufgaben: eine Zeile je Frist, die Fächer nebeneinander
  const fristen = d.seiten[0]!.bloecke.flatMap((b) => (b.art === "tabelle" ? [b] : []))[0]!;
  assert.deepEqual([fristen.spalten.map((x) => x.titel), fristen.zeilen.map((z) => z.zellen)], [["Frist", "Mathe", "Physik"], [["heute", "3 von 12", "2"]]]);
  const pdf = Buffer.from(await druckPdf("ansicht", d));
  assert.ok(seitenZahl(pdf) <= 2);
  // die Legende erklärt nur, was in den Diagrammen steht: Die leere Ferienwoche am Anfang ist abgeschnitten
  assert.doesNotMatch(JSON.stringify(klasseDruck(k, liesKlasseEingabe({ ansicht: "zusammenfassung" }))), /Schraffiert/);
});

test("Schuljahr: auch wenn alles erledigt ist", opt, async () => {
  const d = schuljahrDruck({ schuljahr: 2026, vorlaufTage: 60, punkte: [{ schluessel: "ferien-laufend", stand: "erledigt", zahl: null }] }, Date.UTC(2026, 11, 16));
  assert.equal(seitenZahl(await druckPdf("ansicht", d)), 1);
});

test("Dateiname: Umlaute aufgelöst, nur sichere Zeichen", () => {
  assert.equal(druckDatei("Gespraechsbogen", "7a"), "Gespraechsbogen-7a.pdf");
  assert.equal(druckDatei("Klasse", 'Größe "5"/\r\nX: y'), "Klasse-Groesse-5-X-y.pdf");
});
