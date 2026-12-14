// Matrix und Fächerstreifen der Ansichten (Paket 11) als HTML gerendert: Zustände mit Wort und Symbol, Kinder ohne Verknüpfung mit Vermerk, Teilausfall,
// keine Rang-Wörter. Ohne Browser (react-dom/server). tsx übersetzt JSX ohne die Einstellung der App (klassisch): Der Test stellt React global bereit.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { FachKennzahlen, KindFachZeile, KlasseGesamt, MatrixZeile } from "../../src/shared/kennzahlen.ts";
(globalThis as { React?: unknown }).React = React;
const { FaecherStreifen } = await import("../../src/ui/uebersicht/FaecherStreifen.tsx");
const { Matrix } = await import("../../src/ui/uebersicht/Matrix.tsx");

const zelle = (fach: string, zustand: "aktiv" | "ruhig" | "nicht-im-einsatz") => ({ fach, zustand, ruhigSeit: zustand === "ruhig" ? 12 : null, aufgabenJahr: 40, aufgaben4Wochen: 8, kursLevel: 3, spieltage: 0, wochen: [1, 2, 0, 5], letzteAktivitaet: "2026-12-10", hausaufgabenOffen: 1 });
const zeile = (name: string, schluessel: string, o: Partial<MatrixZeile> = {}): MatrixZeile => ({ schluessel, personId: schluessel, nurFach: null, name, zellen: [zelle("mathe", "aktiv"), zelle("physik", "ruhig")], aktiveFaecher: 1, eingesetzteFaecher: 2, hausaufgabenOffen: 2, letzteAktivitaet: "2026-12-10", unsicher: false, hinweise: 1, evtlDasselbe: null, ...o });
const klasse = (): KlasseGesamt => ({
  gruppenKey: "g", name: "5a", jahrgang: 5, heute: "2026-12-14", stand: 1,
  faecher: [
    { fach: "mathe", status: "ok", imEinsatz: true, verknuepfungsgrad: 0.5, kinder: 2, nichtVerknuepft: 1, nichtUeberIserv: 0 },
    { fach: "physik", status: "nicht-erreichbar", imEinsatz: false, verknuepfungsgrad: null, kinder: 0, nichtVerknuepft: 0, nichtUeberIserv: 0 },
  ],
  zeilen: [], ohneKonto: [], bekannteKinder: 2, verknuepfungsgrad: 0.5, vorlaeufig: true, reichweite: null,
  hinweise: [{ regel: "A3", zeile: "p1", name: "Anna", fach: "mathe", positiv: false, text: "seit 12 Schultagen ruhig" }], hinweiseSichtbar: 1, hinweiseUnvollstaendig: false, zusammenfassung: [], fristen: [], nichtVerknuepft: [], unsichere: 0,
});

test("Matrix: Zustand als Wort und Symbol, Kind ohne Verknüpfung mit Vermerk, ausgefallenes Fach bleibt als Spalte", () => {
  const k = klasse();
  const ohne = zeile("Ben", "mathe:u1", { personId: null, nurFach: { fach: "mathe", kindId: "u1" }, zellen: [zelle("mathe", "aktiv"), null], evtlDasselbe: "evtl. dasselbe Kind wie in physik" });
  const html = renderToStaticMarkup(createElement(Matrix, { klasse: k, zeilen: [zeile("Anna", "p1")], ohneKonto: [ohne], onVorschlag: () => undefined }));
  assert.match(html, /Anna/);
  assert.match(html, /aktiv/);
  assert.match(html, /ruhig, 12 Tage/);
  assert.match(html, /nur dieses Fach \(Mathe\), nicht verknüpft/);
  assert.match(html, /evtl\. dasselbe Kind wie in physik/);
  assert.match(html, /nicht erreichbar/);
  assert.match(html, /Verknüpfung vorschlagen/);
  // Aufgaben und Kurs-Level stehen sichtbar in der Zelle (nicht nur im Tooltip), getrennt und nie addiert
  assert.match(html, /<span class="ue-klein ue-zusatz">Aufgaben: 40, in 4 Wochen 8<\/span>/);
  assert.match(html, /<span class="ue-klein ue-zusatz">Kurs-Level: 3<\/span>/);
  // Zusatzspalten und die Spalte der Anträge mit eigener Überschrift; die Trennzeile überspannt alle Spalten (Kind, 2 Fächer, 3 Zusatzspalten, Hinweise, Verknüpfung)
  for (const kopf of ["aktive Fächer", "Hausaufgaben offen", "letzte Aktivität", "Hinweise"]) assert.match(html, new RegExp(`<th scope="col">${kopf}`));
  assert.match(html, /<th scope="col" class="no-print"><span class="sr-only">Verknüpfung<\/span><\/th>/);
  assert.match(html, /colSpan="8"/);
  const spaltenKopf = (html.match(/<thead>[\s\S]*?<\/thead>/)![0].match(/<th /g) ?? []).length;
  const zellen = (html.match(/<tbody>[\s\S]*?<tr>([\s\S]*?)<\/tr>/)![1]!.match(/<t[dh][ >]/g) ?? []).length;
  assert.equal(spaltenKopf, 8);
  assert.equal(zellen, 8, "jede Zeile hat so viele Zellen wie die Kopfzeile Spalten");
  assert.match(html, /1 von 2/);
  assert.match(html, /#\/lehrkraft\/alle-faecher\/kind-fach\/mathe\/u1/);
  assert.doesNotMatch(html, /Rang|Platz/i);
});

test("Matrix ohne Kinder: ruhiger Text statt leerer Tabelle", () => {
  const html = renderToStaticMarkup(createElement(Matrix, { klasse: klasse(), zeilen: [], ohneKonto: [], onVorschlag: () => undefined }));
  assert.match(html, /noch keine Daten/);
});

test("Fächerstreifen: Aufgaben zugewiesen und frei getrennt, Kurs-Level nicht addiert, ausgefallenes Fach ohne Zahlen", () => {
  const kz = { fach: "mathe", aufgaben: { zugewiesen: 30, frei: 10 }, lerneinheiten: { aufgaben: 40, kursLevel: 3 }, themen: { geuebt: 8, sicher: 5, hilfe: 1, offen: 2 }, wochenziel: { ziel: 2, erreicht: 1, serie: 3 }, hausaufgaben: { faellig: 4, puenktlich: 3, spaet: 1, versaeumt: 0, laufend: 1, naechsteFrist: null }, kapitel: [{ schluessel: "k1", titel: "Brüche", sicher: 2, gesamt: 6, geuebt: 4, stand: "sicher" }] } as unknown as FachKennzahlen;
  const faecher: KindFachZeile[] = [
    { fach: "mathe", status: "ok", imEinsatz: true, zustand: "aktiv", ruhigSeit: null, kennzahlen: kz },
    { fach: "physik", status: "nicht-erreichbar", imEinsatz: false, zustand: "nicht-im-einsatz", ruhigSeit: null, kennzahlen: null },
  ];
  const html = renderToStaticMarkup(createElement(FaecherStreifen, { faecher }));
  assert.match(html, /Aufgaben zugewiesen<\/dt><dd>30/);
  assert.match(html, /Aufgaben frei<\/dt><dd>10/);
  assert.match(html, /sicher<\/dt><dd>5 von 8 geübten/);
  assert.match(html, /3 von 4 pünktlich/);
  assert.match(html, /Brüche/);
  assert.match(html, /Physik: gerade nicht erreichbar/);
  assert.match(html, /Zahlen fehlen/);
});
