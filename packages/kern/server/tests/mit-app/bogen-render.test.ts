// Gesprächsbögen (Paket 18, F1) als HTML ohne Browser (react-dom/server), erfundene Daten: Auswahl, Bogen zum Bearbeiten und im Druck, alle Zustände,
// Sichtbarkeit der Wege nur mit der Quelle der Verwaltung, keine Speicherung im Browser.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/bogen-render.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Gespraechsbogen, GespraechsbogenAntwort, GespraechsbogenFach } from "../../../src/shared/kennzahlen.ts";
registerHooks({ load: (url, kontext, weiter) => (/\.(css|svg|png|webp|woff2)$/.test(url.split("?")[0]!) ? { format: "module", source: "export default \"\";", shortCircuit: true } : weiter(url, kontext)) });
(globalThis as { React?: unknown }).React = React;
const { BogenAuswahl, BogenBearbeiten } = await import("../../../src/ui/uebersicht/Bogen.tsx");
const { NICHTS_GESPEICHERT } = await import("../../../src/ui/uebersicht/BlattHinweis.tsx");
const { UebersichtQuelleRahmen } = await import("../../../src/ui/quellen.tsx");
const { KindAktionen } = await import("../../../src/ui/uebersicht/KindGesamt.tsx");
const { UebersichtSeite } = await import("../../../src/ui/uebersicht/UebersichtSeite.tsx");
const { VERWALTUNG_UEBERSICHT_QUELLE, VERWALTUNG_UEBERSICHT_QUELLE_ADMIN } = await import("../../../src/ui/verwaltung/quelle.ts");
const { FACH_UEBERSICHT_QUELLE } = await import("../../../src/ui/quellen.tsx");
const { anfangsBloecke, setzeText, aendereThema } = await import("../../../src/ui/uebersicht/bogen-logik.ts");
const { FUSSZEILE } = await import("../../../src/ui/uebersicht/text.ts");

const fach = (name: string, o: Partial<GespraechsbogenFach> = {}): GespraechsbogenFach => ({ fach: name, uebungstage: 23, hausaufgaben: { puenktlich: 4, spaet: 1, versaeumt: 2, offen: 3 }, kursLevel: null, klappt: ["Brüche kürzen"], weiter: ["Terme"], ...o });
const bogen = (o: Partial<Gespraechsbogen> = {}): Gespraechsbogen => {
  const faecher = o.faecher ?? [fach("mathe"), fach("informatik", { kursLevel: 7 })];
  return { schluessel: "p1", name: "Anna Muster", nurFach: null, faecher, verlauf: [{ ab: "2026-12-07", ferien: true, tage: Object.fromEntries(faecher.map((f) => [f.fach, 0])) }, { ab: "2026-12-14", ferien: false, tage: Object.fromEntries(faecher.map((f) => [f.fach, 1])) }], ohneDaten: false, ...o };
};
const antwort = (boegen: Gespraechsbogen[] = [bogen()], status: GespraechsbogenAntwort["faecher"] = [{ fach: "mathe", status: "ok" }, { fach: "informatik", status: "ok" }]): GespraechsbogenAntwort => ({
  klasse: { gruppenKey: "g", name: "Klasse7a", jahrgang: 7 }, heute: "2026-12-15", stand: new Date(2026, 11, 15, 9, 30).getTime(), zeitraum: { von: "2026-08-13", bis: "2026-12-15" } as GespraechsbogenAntwort["zeitraum"], faecher: status, boegen,
});
const stand = () => ({ aenderungen: {}, bloecke: anfangsBloecke(), datum: "" });
const seite = (a: GespraechsbogenAntwort, s: Partial<ReturnType<typeof stand>> = {}, mehr: object = {}) => {
  const html = renderToStaticMarkup(createElement(BogenBearbeiten, { antwort: a, namen: new Map([["p9", "Zoe aus der Liste"]]), stand: { ...stand(), ...s }, setStand: () => undefined, nochmal: () => undefined, druckZaehlen: () => undefined, ...mehr }));
  const [schirm, druck] = html.split('<div class="gb-druck"');
  return { schirm: schirm!, druck: druck! };
};
const druckKnoepfe = (html: string) => html.match(/<button[^>]*>(?:(?!<\/button>).)*drucken<\/button>/g) ?? [];

test("Auswahl: anfangs nichts gewählt, Knopf gesperrt, Hinweis zum Protokoll, nicht verknüpfte Kinder mit Fach", () => {
  const kinder = [{ schluessel: "p1", name: "Anna", nurFach: null }, { schluessel: "mathe:u1", name: "Ben", nurFach: "mathe" }];
  const html = (gewaehlt: string[]) => renderToStaticMarkup(createElement(BogenAuswahl, { kinder, gewaehlt: new Set(gewaehlt), setGewaehlt: () => undefined, vorbereiten: () => undefined }));
  const leer = html([]);
  assert.doesNotMatch(leer, /checked/);
  assert.match(leer, /disabled=""[^>]*>Bögen vorbereiten/);
  assert.match(leer, /Eintrag im Zugriffsprotokoll/);
  assert.match(leer, /Ben<small>nur in Mathe<\/small>/);
  assert.match(leer, />Alle<\/button>.*>Keine<\/button>/);
  assert.match(leer, /Wählen Sie mindestens ein Kind\./);
  assert.match(html(["p1"]), /1 Bogen vorbereiten/);
  assert.doesNotMatch(html(["p1"]), /Wählen Sie/);
  assert.doesNotMatch(html(["p1", "fremd"]), /2 Bögen/, "gezählt werden nur Kinder der Liste");
});

test("Bogen: am Bildschirm Felder für Themen und Texte, Zahlen nie; im Druck nur Text, mit festem Satz, ohne Bedienelemente", () => {
  const { schirm, druck } = seite(antwort());
  assert.ok(schirm.includes(NICHTS_GESPEICHERT));
  assert.match(schirm, /Ihr Text steht nicht im Protokoll\. Das Protokoll sieht nur die Plattform-Administration\./);
  assert.doesNotMatch(druck, /Nichts wird gespeichert|Vorschlag aus dem Lernstand|Übungen gefunden/);
  assert.match(schirm, /<textarea[^>]*aria-label="Das klappt schon, Mathe, Thema 1"[^>]*>Brüche kürzen<\/textarea>/);
  assert.equal((schirm.match(/type="(number|text|date)"/g) ?? []).length, 1, "nur das Datum des Gesprächs");
  assert.match(schirm, /placeholder="TT\.MM\.JJJJ"/);
  assert.doesNotMatch(druck, /<(textarea|input|button|select|a) /);
  for (const t of ["Anna Muster", "13.08.2026 bis 15.12.2026", "ohne Abgabe", "Die Zahlen sind keine Note.", "Brüche kürzen", "Das klappt schon", "Daran weiter üben", "Tage mit Übung", "Kurs-Level gelöst", "ohne Kurs", FUSSZEILE]) assert.ok(druck.includes(t), t);
  assert.match(druck, /<th scope="row">Mathe<\/th><td>23<\/td><td>4<\/td><td>1<\/td><td>2<\/td><td>3<\/td>/);
  assert.match(druck, /Schraffiert: Ferienwoche.*Heller Balken: laufende Woche/);
  assert.doesNotMatch(druck, /Stärken|Lücken|Bemerkung|Das sagt das Kind|Unterschriften|09:30|9:30/);
  assert.match(druck, /Vereinbarungen<\/h3><div class="gb-linien"/, "ohne Text Linien");
  assert.doesNotMatch(seite(antwort([bogen({ faecher: [fach("mathe")] })])).druck, /Kurs-Level/, "nur bei Fächern mit Kursen");
});

test("Bearbeiteter Bogen: Texte, Datum und Schalter stehen im Druck", () => {
  const b = bogen({ faecher: [fach("mathe")] });
  let aenderungen = aendereThema({}, b, "klappt", "mathe", 0, "Rechnet sicher mit Brüchen");
  aenderungen = setzeText(aenderungen, "p1", "bemerkung", "Arbeitet gern mit.");
  aenderungen = setzeText(aenderungen, "p1", "vereinbarungen", "Montags üben.\nIm Januar sprechen wir wieder.");
  const { schirm, druck } = seite(antwort([b]), { aenderungen, datum: "20.1.27", bloecke: { ...anfangsBloecke(), verlauf: false, kind: true, unterschriften: true } });
  for (const t of ["Rechnet sicher mit Brüchen", "Arbeitet gern mit.", "Montags üben.\nIm Januar", "20.01.2027", "Das sagt das Kind", "Unterschriften"]) assert.ok(druck.includes(t), t);
  assert.doesNotMatch(druck, /Brüche kürzen|>Verlauf</);
  assert.doesNotMatch(schirm.match(/<button[^>]*gb-wieder[^>]*>/)![0], /disabled/);
  assert.match(seite(antwort()).schirm.match(/<button[^>]*gb-wieder[^>]*>/)![0], /disabled/, "ohne Änderung nichts wiederherzustellen");
});

test("Fächer ohne Thema stehen in der Reihenfolge der Tabelle mit ihrem Grund und einem Knopf", () => {
  const b = bogen({ faecher: [fach("physik", { klappt: [] }), fach("mathe"), fach("musik", { klappt: [], uebungstage: 0 })] });
  const klappt = (html: string) => html.match(/<h3>Das klappt schon<\/h3>.*?<\/section>/)![0];
  const schirm = klappt(seite(antwort([b])).schirm);
  assert.match(schirm, /Physik.*Keine sicheren Übungen gefunden.*Mathe.*Brüche kürzen.*Musik.*Im Zeitraum nicht geübt/);
  assert.equal((schirm.match(/eigenes Thema hinzufügen/g) ?? []).length, 3);
  assert.match(klappt(seite(antwort([b]), { aenderungen: { p1: { themen: { "klappt:mathe": [] }, bemerkung: "", vereinbarungen: "" } } }).schirm), /Thema entfernt/);
});

test("Mehrere Bögen: Liste, Zähler und beide Druckknöpfe; Strg+P druckt den aktuellen Bogen", () => {
  const { schirm, druck } = seite(antwort([bogen(), bogen({ schluessel: "p9", name: null }), bogen({ schluessel: "x", name: null })]));
  assert.match(schirm, /Bogen 1 von 3/);
  assert.match(schirm, /Diesen Bogen drucken/);
  assert.match(schirm, /Alle 3 Bögen drucken/);
  assert.match(schirm, /Zoe aus der Liste/);
  assert.match(schirm, /Ohne Namen/);
  assert.equal((druck.match(/<article/g) ?? []).length, 1);
  assert.doesNotMatch(seite(antwort()).schirm, /Alle 1|Zurück|Weiter </);
  const bearbeitet = seite(antwort([bogen(), bogen({ schluessel: "p9", name: null })]), { aenderungen: setzeText({}, "p9", "bemerkung", "Text") }).schirm;
  assert.equal((bearbeitet.match(/>bearbeitet</g) ?? []).length, 1, "die Liste zeigt, welcher Bogen geändert ist");
});

test("Ein Fach rechnet noch: Druck gesperrt mit Grund, auch Strg+P druckt keinen unvollständigen Bogen", () => {
  const a = antwort([bogen()], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "wird-gerechnet" }]);
  const { schirm, druck } = seite(a, {}, { rechnet: true });
  assert.match(schirm, /Physik rechnet noch\. Drucken geht, sobald alle Zahlen da sind\./);
  assert.equal(druckKnoepfe(schirm).length, 1);
  for (const k of druckKnoepfe(schirm)) assert.match(k, /disabled="".*aria-describedby="gb-sperre"/);
  assert.doesNotMatch(druck, /<article/);
  assert.doesNotMatch(schirm, /Erneut versuchen/);
  assert.match(seite(a).schirm, /Erneut versuchen/, "nach der letzten Nachfrage geht es von Hand weiter");
});

test("Ausgefallenes Fach: Hinweis auf der Seite und Satz im Bogen, Druck möglich", () => {
  const { schirm, druck } = seite(antwort([bogen()], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }]));
  assert.match(schirm, /Physik ist gerade nicht erreichbar\./);
  assert.match(druck, /Für Physik liegen gerade keine Zahlen vor\./);
  assert.match(druck, /<th scope="row">Physik<\/th><td colSpan="6"[^>]*>zurzeit keine Zahlen</);
  assert.match(druck, /<strong>Physik<\/strong><span class="gb-keine-zahlen">zurzeit keine Zahlen</, "auch im Verlauf");
  assert.match(schirm, /Neu laden<\/button>/);
  for (const k of druckKnoepfe(schirm)) assert.doesNotMatch(k, /disabled/);
});

test("Nicht verknüpftes Kind und Kind ohne Daten", () => {
  const a = antwort([bogen({ schluessel: "mathe:u1", nurFach: "mathe", faecher: [fach("mathe")] })], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }]);
  const { schirm, druck: nur } = seite(a);
  assert.match(nur, /In diesem Bogen sind nur Zahlen aus Mathe enthalten\./);
  assert.doesNotMatch(nur, /Physik|Verbindung/, "der Grund steht nicht vor den Eltern");
  assert.match(schirm, /Die Verbindung zu den anderen Fächern fehlt noch\. Bitte der Administration melden\./);
  const admin = renderToStaticMarkup(createElement(UebersichtQuelleRahmen, { quelle: VERWALTUNG_UEBERSICHT_QUELLE_ADMIN, children: createElement(BogenBearbeiten, { antwort: a, namen: new Map(), stand: stand(), setStand: () => undefined, nochmal: () => undefined, druckZaehlen: () => undefined }) }));
  assert.match(admin, /<a href="#\/konten">Konten verbinden<\/a>/);
  assert.match(admin, /<a href="#\/zugriffe">Zugriffsprotokoll öffnen<\/a>/);
  const ohne = seite(antwort([bogen({ faecher: [], verlauf: [], ohneDaten: true })])).druck;
  assert.match(ohne, /In diesem Zeitraum gibt es keine Übungsdaten\./);
  assert.doesNotMatch(ohne, /<table|<svg|Das klappt schon/);
  assert.ok(ohne.includes(FUSSZEILE));
});

test("Wege zum Bogen nur mit der Quelle der Verwaltung; der Druck der Kind-Ansicht heißt „Ansicht drucken“", () => {
  const ohne = renderToStaticMarkup(createElement(KindAktionen, { bogen: null, drucken: () => undefined }));
  assert.match(ohne, /Ansicht drucken/);
  assert.doesNotMatch(ohne, /Gesprächsbogen/);
  assert.match(renderToStaticMarkup(createElement(KindAktionen, { bogen: VERWALTUNG_UEBERSICHT_QUELLE.href.bogen("g", "p1"), drucken: () => undefined })), /href="#\/uebersicht\/bogen\/g\/p1"[^>]*>.*Gesprächsbogen<\/a>/);
  const inVerwaltung = renderToStaticMarkup(createElement(UebersichtSeite, { teil: ["bogen", "g"], quelle: VERWALTUNG_UEBERSICHT_QUELLE }));
  assert.match(inVerwaltung, /Gesprächsbögen/);
  const imFach = renderToStaticMarkup(createElement(UebersichtSeite, { teil: ["bogen", "g"], quelle: FACH_UEBERSICHT_QUELLE }));
  assert.doesNotMatch(imFach, /Gesprächsb/);
  assert.match(imFach, /Alle Fächer/);
  // Klasse und Kind laden erst im Browser: Die Bedingung steht im Quelltext
  const quelltext = (datei: string) => fs.readFileSync(new URL(`../../../src/ui/uebersicht/${datei}`, import.meta.url), "utf8");
  assert.match(quelltext("KlasseGesamt.tsx"), /\{quelle\.verwaltung && !leer && <a [^\n]*uebersichtHref\.bogen\(gruppenKey\)/);
  assert.match(quelltext("KindGesamt.tsx"), /bogen=\{quelle\.verwaltung && rueck \?/);
});

test("Hausaufgaben lassen sich ausblenden, ohne Übung je Fach ist der Schalter gesperrt", () => {
  const ohne = seite(antwort(), { bloecke: { ...anfangsBloecke(), hausaufgaben: false } }).druck;
  assert.doesNotMatch(ohne, /Hausaufgaben|pünktlich|ohne Abgabe/);
  assert.match(ohne, /<th scope="row">Mathe<\/th><td>23<\/td><td>ohne Kurs<\/td>/);
  const schalter = (html: string) => html.match(/<input[^>]*aria-label="Hausaufgaben"[^>]*>/)![0];
  assert.match(schalter(seite(antwort()).schirm), /checked/);
  assert.match(schalter(seite(antwort(), { bloecke: { ...anfangsBloecke(), uebung: false } }).schirm), /disabled=""/);
});

test("Druck: je Kind eine eigene Fußzeile mit Namen, Sonderzeichen maskiert, Seitenzahl nur bei einem Bogen", () => {
  const { druck } = seite(antwort([bogen({ name: 'O\'Neil "Jo" </style>' })]));
  assert.match(druck, /@page gb-kind-0 \{[^\n]*@bottom-left \{ content: "O\\27 Neil \\22 Jo\\22 {2}\\3c \\2f style\\3e , Klasse 7a"; [^\n]*"Seite " counter\(page\)/);
  assert.match(druck, /<article class="gb-blatt" style="page:gb-kind-0"/);
});

test("Nichts wird gespeichert: kein Browser-Speicher in den Dateien des Bogens", () => {
  for (const datei of ["Bogen.tsx", "BogenBlatt.tsx", "bogen-logik.ts", "verlassenSchutz.tsx"]) {
    const q = fs.readFileSync(new URL(`../../../src/ui/uebersicht/${datei}`, import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(q, /localStorage|sessionStorage|indexedDB|document\.cookie/, datei);
  }
});
