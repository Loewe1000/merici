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
  assert.match(html, /12 Schultage ruhig/);
  assert.match(html, /nur in Mathe/);
  assert.match(html, /Ohne Verknüpfung zwischen den Fächern \(1\)/);
  assert.match(html, /evtl\. dasselbe Kind wie in physik/);
  assert.match(html, /nicht erreichbar/);
  assert.match(html, /Verknüpfung vorschlagen/);
  // Aufgaben und Kurs-Level stehen sichtbar in der Zelle (nicht nur im Tooltip), getrennt und nie addiert
  assert.match(html, /<span>40<span class="ue-wort">\u00a0gesamt<\/span><\/span><span>8\u00a0in\u00a04\u00a0Wo\.<\/span>/);
  assert.match(html, /<span class="ue-klein ue-zusatz">Kurs-Level: 3<\/span>/);
  // Zusatzspalten und die Spalte der Anträge mit eigener Überschrift; die Trennzeile überspannt alle Spalten (Kind, 2 Fächer, 3 Zusatzspalten, Hinweise)
  for (const kopf of ["Aktiv in", "Offene Hausaufgaben", "letzte Aktivität", "Hinweise"]) assert.match(html, new RegExp(`<th scope="col"[^>]*>${kopf}`));
  // Der Knopf „Verknüpfung vorschlagen“ steht in der Namenszelle (keine eigene Spalte „Aktion“), damit beide Tabellen dieselben Spalten haben
  assert.doesNotMatch(html, />Aktion</);
  // eine Tabelle mit 7 Spalten (Kind, 2 Fächer, 4 Zusatzspalten); die Konten ohne Verknüpfung stehen darunter als Liste mit dem Knopf je Zeile
  const tabellen = html.match(/<table[\s\S]*?<\/table>/g)!;
  assert.equal(tabellen.length, 1);
  assert.match(html, /<ul class="ue-ohne-liste"/);
  for (const [i, t] of tabellen.entries()) {
    const spaltenKopf = (t.match(/<thead>[\s\S]*?<\/thead>/)![0].replace(/<tr class="ue-druck-zeile">[\s\S]*?<\/tr>/, "").match(/<th /g) ?? []).length;
    const zellen = (t.match(/<tbody>[\s\S]*?<tr[^>]*>([\s\S]*?)<\/tr>/)![1]!.match(/<t[dh][ >]/g) ?? []).length;
    assert.equal(spaltenKopf, 7, `Tabelle ${i}`);
    assert.equal(zellen, spaltenKopf, "jede Zeile hat so viele Zellen wie die Kopfzeile Spalten");
  }
  assert.match(html, /1&nbsp;von&nbsp;2|1\u00a0von\u00a02/);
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
  assert.match(html, /Aufgaben selbst gewählt<\/dt><dd>10/);
  assert.doesNotMatch(html, /<dt>Sicher<\/dt>/, "„sicher“ steht nur in der Kapitel-Tabelle (eine Quelle)");
  assert.match(html, /Wochenziel diese Woche<\/dt><dd>1 von 2 Übungstagen/);
  assert.doesNotMatch(html, /pünktlich/, "Hausaufgaben und Kapitel stehen nur in ihren Tabellen, nicht doppelt in der Karte");
  assert.match(html, /Physik: gerade nicht erreichbar/);
  assert.match(html, /Zahlen fehlen/);
});

test("Matrix: gleiche Namen tragen ihre Fächer, nie eine Nullzeile bei „nie angemeldet“", () => {
  const nie = { ...zelle("mathe", "aktiv"), zustand: "nie-angemeldet" as const, aufgabenJahr: 0, aufgaben4Wochen: 0, wochen: [0, 0, 0, 0] };
  const a = zeile("Amir", "p1", { zellen: [zelle("mathe", "aktiv"), null] });
  const b = zeile("Amir", "p2", { zellen: [nie, null] });
  const html = renderToStaticMarkup(createElement(Matrix, { klasse: klasse(), zeilen: [a, b], ohneKonto: [], onVorschlag: () => undefined }));
  assert.equal((html.match(/gleicher Name, Mathe/g) ?? []).length, 2, "zwei Konten im selben Fach: vermutlich zwei Kinder");
  assert.doesNotMatch(html, /gehört vermutlich zu/);
  assert.equal((html.match(/<span>0<span class="ue-wort">/g) ?? []).length, 0, "bei „nie angemeldet“ keine Zeile „0 Aufgaben“");
});

test("Matrix: „Nur Kinder mit Hinweis“ zeigt keine Kinder, bei denen nur etwas gut läuft", () => {
  const k = { ...klasse(), hinweise: [...klasse().hinweise, { regel: "A3" as const, zeile: "p2", name: "Ben", fach: null, positiv: true, text: "jede Woche geübt" }] };
  const html = renderToStaticMarkup(createElement(Matrix, { klasse: k, zeilen: [zeile("Anna", "p1"), zeile("Ben", "p2")], ohneKonto: [], onVorschlag: () => undefined, nurAuffaellig: true }));
  assert.match(html, /Anna/);
  assert.doesNotMatch(html, /Ben/);
});

test("Matrix: gleicher Name in verschiedenen Fächern verweist auf die Zeile mit den meisten Fächern", () => {
  const a = zeile("Amir", "p1", { zellen: [null, zelle("physik", "aktiv")] });
  const b = zeile("Amir", "p2", { zellen: [zelle("mathe", "aktiv"), null] });
  const html = renderToStaticMarkup(createElement(Matrix, { klasse: klasse(), zeilen: [a, b], ohneKonto: [], onVorschlag: () => undefined }));
  assert.equal((html.match(/gehört vermutlich zu/g) ?? []).length, 1, "nur die zweite Zeile verweist");
  // die zweite Zeile steht nicht in der Tabelle, sondern darunter; die erste nennt das Fach als offen
  assert.match(html, /Vermutlich doppelt \(1\)/);
  const tabelle = html.match(/<table[\s\S]*?<\/table>/)![0];
  assert.equal((tabelle.match(/id="ue-zeile-/g) ?? []).length, 1);
  assert.match(tabelle, />offen</);
  assert.match(html, /Amir \(Physik\)<\/button>/);
  assert.doesNotMatch(html, /gleicher Name,/);
});
