// Gesprächsbögen (Paket 18, F1) als HTML ohne Browser (react-dom/server), erfundene Daten: Auswahl, Bogen zum Bearbeiten, dazu die Daten des PDFs, alle Zustände,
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
const { bogenDruck, liesBogenEingabe } = await import("../../kennzahlen/druck-daten.ts");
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
  const html = renderToStaticMarkup(createElement(BogenBearbeiten, { antwort: a, namen: new Map([["p9", "Zoe aus der Liste"]]), stand: { ...stand(), ...s }, setStand: () => undefined, nochmal: () => undefined, ...mehr }));
  return { schirm: html, druck: druck(a, s) };
};
/** Was auf dem Papier steht: die Daten der Vorlage, aus derselben Eingabe wie in der Oberfläche */
const druck = (a: GespraechsbogenAntwort, s: Partial<ReturnType<typeof stand>> = {}) => {
  const eingabe = { ...stand(), ...s };
  return bogenDruck(a, liesBogenEingabe({ ...eingabe }, a.boegen.map((b) => b.schluessel), ["mathe", "physik", "informatik", "musik"])) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const alsText = (d: unknown) => JSON.stringify(d);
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

test("Bogen: am Bildschirm Felder für Themen und Texte, Zahlen nie; auf dem Papier Zahlen, Themen, Verlauf und der feste Satz", () => {
  const { schirm, druck } = seite(antwort());
  assert.ok(schirm.includes(NICHTS_GESPEICHERT));
  assert.match(schirm, /Ihr Text steht nicht im Protokoll\. Das Protokoll sieht nur die Plattform-Administration\./);
  assert.match(schirm, /<textarea[^>]*aria-label="Das klappt schon, Mathe, Thema 1"[^>]*>Brüche kürzen<\/textarea>/);
  assert.equal((schirm.match(/type="(number|text|date)"/g) ?? []).length, 1, "nur das Datum des Gesprächs");
  assert.match(schirm, /placeholder="TT\.MM\.JJJJ"/);
  assert.doesNotMatch(alsText(druck), /Nichts wird gespeichert|Vorschlag aus dem Lernstand|Übungen gefunden|Stärken|Lücken|9:30/);
  const [b] = druck.boegen;
  assert.equal(druck.fuss, FUSSZEILE);
  assert.equal(b.name, "Anna Muster");
  assert.deepEqual(b.kopf, [["Klasse", "7a"], ["Zeitraum", "13.08.2026 bis 15.12.2026"], ["Stand", "15.12.2026"], ["Gespräch am", null]]);
  assert.deepEqual([b.uebung.hausaufgaben, b.uebung.kurs], [["pünktlich", "später", "ohne Abgabe", "noch offen"], true]);
  assert.deepEqual(b.uebung.zeilen, [{ fach: "Mathe", werte: ["23", "4", "1", "2", "3", "ohne Kurs"] }, { fach: "Informatik", werte: ["23", "4", "1", "2", "3", "7"] }]);
  assert.deepEqual(b.themen.map((t: { titel: string }) => t.titel), ["Das klappt schon", "Daran weiter üben"]);
  assert.match(alsText(b.verlauf.legende), /Schraffiert: Ferienwoche.*Heller Balken: laufende Woche/);
  assert.deepEqual([b.vereinbarungen, b.kind, b.bemerkung, b.unterschriften], ["", false, "", []], "ohne Text Linien, die übrigen Blöcke fehlen");
  assert.equal(seite(antwort([bogen({ faecher: [fach("mathe")] })])).druck.boegen[0].uebung.kurs, false, "Kurs-Level nur bei Fächern mit Kursen");
});

test("Bearbeiteter Bogen: Texte, Datum und Schalter stehen im Druck", () => {
  const b = bogen({ faecher: [fach("mathe")] });
  let aenderungen = aendereThema({}, b, "klappt", "mathe", 0, "Rechnet sicher mit Brüchen");
  aenderungen = setzeText(aenderungen, "p1", "bemerkung", "Arbeitet gern mit.");
  aenderungen = setzeText(aenderungen, "p1", "vereinbarungen", "Montags üben.\nIm Januar sprechen wir wieder.");
  const { schirm, druck } = seite(antwort([b]), { aenderungen, datum: "20.1.27", bloecke: { ...anfangsBloecke(), verlauf: false, kind: true, unterschriften: true } });
  for (const t of ["Rechnet sicher mit Brüchen", "Arbeitet gern mit.", "Montags üben.\nIm Januar", "20.01.2027", "Lehrkraft"]) assert.ok(alsText(druck).includes(t.replace("\n", "\\n")), t);
  assert.deepEqual([druck.boegen[0].kind, druck.boegen[0].verlauf], [true, null]);
  assert.doesNotMatch(alsText(druck), /Brüche kürzen/);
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

test("Mehrere Bögen: Liste, Zähler und beide Druckknöpfe", () => {
  const { schirm } = seite(antwort([bogen(), bogen({ schluessel: "p9", name: null }), bogen({ schluessel: "x", name: null })]));
  assert.match(schirm, /Bogen 1 von 3/);
  assert.match(schirm, /Diesen Bogen drucken/);
  assert.match(schirm, /Alle 3 Bögen drucken/);
  assert.match(schirm, /Zoe aus der Liste/);
  assert.match(schirm, /Ohne Namen/);
  assert.doesNotMatch(seite(antwort()).schirm, /Alle 1|Zurück|Weiter </);
  const bearbeitet = seite(antwort([bogen(), bogen({ schluessel: "p9", name: null })]), { aenderungen: setzeText({}, "p9", "bemerkung", "Text") }).schirm;
  assert.equal((bearbeitet.match(/>bearbeitet</g) ?? []).length, 1, "die Liste zeigt, welcher Bogen geändert ist");
});

test("Ein Fach rechnet noch: Druck gesperrt mit Grund", () => {
  const a = antwort([bogen()], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "wird-gerechnet" }]);
  const { schirm } = seite(a, {}, { rechnet: true });
  assert.match(schirm, /Physik rechnet noch\. Drucken geht, sobald alle Zahlen da sind\./);
  assert.equal(druckKnoepfe(schirm).length, 1);
  for (const k of druckKnoepfe(schirm)) assert.match(k, /disabled="".*aria-describedby="gb-sperre"/);
  assert.doesNotMatch(schirm, /Erneut versuchen/);
  assert.match(seite(a).schirm, /Erneut versuchen/, "nach der letzten Nachfrage geht es von Hand weiter");
});

test("Ausgefallenes Fach: Hinweis auf der Seite und Satz im Bogen, Druck möglich", () => {
  const { schirm, druck } = seite(antwort([bogen()], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }]));
  assert.match(schirm, /Physik ist gerade nicht erreichbar\./);
  const [b] = druck.boegen;
  assert.deepEqual(b.hinweise, ["Für Physik liegen gerade keine Zahlen vor."]);
  // Reihenfolge der Plattform, hier aus dem Status: Mathe, Physik; Informatik steht dort nicht
  const zeile = (z: { fach: string }) => z.fach === "Physik";
  assert.deepEqual(b.uebung.zeilen.find(zeile), { fach: "Physik", ohne: "zurzeit keine Zahlen" });
  assert.equal(b.verlauf.reihen.find((z: { name: string }) => z.name === "Physik").ohne, "zurzeit keine Zahlen", "auch im Verlauf");
  const alle = seite(antwort([bogen()], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }, { fach: "informatik", status: "ok" }]));
  assert.deepEqual(alle.druck.boegen[0].uebung.zeilen.map((z: { fach: string }) => z.fach), ["Mathe", "Physik", "Informatik"]);
  assert.deepEqual(alle.druck.boegen[0].verlauf.reihen.map((z: { name: string }) => z.name), ["Mathe", "Physik", "Informatik"]);
  assert.match(alle.schirm, /<th scope="row">Mathe<.*<th scope="row">Physik<.*<th scope="row">Informatik</);
  assert.match(schirm, /Neu laden<\/button>/);
  for (const k of druckKnoepfe(schirm)) assert.doesNotMatch(k, /disabled/);
});

test("Druck: Name aus der Klassenliste, wenn gerade kein Fach einen liefert; lange Titel aus der Werkstatt gehen, Emoji und fremde Schriften fehlen", () => {
  const a = antwort([bogen({ schluessel: "p9", name: null }), bogen({ schluessel: "x" })]);
  const lang = "T".repeat(120);
  const eingabe = liesBogenEingabe({ namen: { p9: "Zoe Beispiel", x: "Falscher Name" }, aenderungen: { x: { bemerkung: "Gut 👩‍👩‍👧 so 👍🏽 ☀️ 你好 5 → 6, č, ©", themen: { "klappt:mathe": [lang, "neu"] } } } }, ["p9", "x"], ["mathe"]);
  const [p9, x] = (bogenDruck(a, eingabe) as any).boegen; // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal(p9.name, "Zoe Beispiel");
  assert.equal(x.name, "Anna Muster", "der Name aus dem Fach geht vor");
  assert.equal(x.bemerkung, "Gut  so    5 → 6, č, ©");
  assert.equal(x.themen[0].faecher[0].themen[0].replaceAll("\u200b", ""), lang);
  const mit = (bemerkung: string) => seite(antwort([bogen()]), { aenderungen: { p1: { themen: {}, bemerkung, vereinbarungen: "" } } }).schirm;
  assert.ok(mit("Schön 👍").includes("stehen nicht im PDF"));
  assert.ok(!mit("Schön „so“ …").includes("stehen nicht im PDF"));
});

test("Nicht verknüpftes Kind und Kind ohne Daten", () => {
  const a = antwort([bogen({ schluessel: "mathe:u1", nurFach: "mathe", faecher: [fach("mathe")] })], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }]);
  const { schirm, druck: daten } = seite(a);
  const nur = alsText(daten);
  assert.match(nur, /In diesem Bogen sind nur Zahlen aus Mathe enthalten\./);
  assert.doesNotMatch(nur, /Physik|Verbindung/, "der Grund steht nicht vor den Eltern");
  assert.match(schirm, /Die Verbindung zu den anderen Fächern fehlt noch\. Bitte der Administration melden\./);
  const admin = renderToStaticMarkup(createElement(UebersichtQuelleRahmen, { quelle: VERWALTUNG_UEBERSICHT_QUELLE_ADMIN, children: createElement(BogenBearbeiten, { antwort: a, namen: new Map(), stand: stand(), setStand: () => undefined, nochmal: () => undefined }) }));
  assert.match(admin, /<a href="#\/konten">Konten verbinden<\/a>/);
  assert.match(admin, /<a href="#\/zugriffe">Zugriffsprotokoll öffnen<\/a>/);
  const ohne = seite(antwort([bogen({ faecher: [], verlauf: [], ohneDaten: true })])).druck;
  assert.deepEqual(ohne.boegen[0].hinweise, ["In diesem Zeitraum gibt es keine Übungsdaten."]);
  assert.deepEqual([ohne.boegen[0].uebung, ohne.boegen[0].themen, ohne.boegen[0].verlauf], [null, [], null]);
});

test("Nur ein Teil der Fächer: derselbe Satz auf jedem Bogen, auch bei einem verknüpften Kind (zwei Konten mit gleichem Namen)", () => {
  const faecher: GespraechsbogenAntwort["faecher"] = [{ fach: "mathe", status: "ok", imEinsatz: true }, { fach: "physik", status: "ok", imEinsatz: true }, { fach: "informatik", status: "ok", imEinsatz: true }, { fach: "musik", status: "ok", imEinsatz: false }];
  const { schirm, druck: d } = seite(antwort([bogen({ faecher: [fach("mathe")] }), bogen({ schluessel: "p2" }), bogen({ schluessel: "p3", faecher: ["mathe", "physik", "informatik"].map((f) => fach(f)) })], faecher));
  assert.deepEqual(d.boegen.map((b: { hinweise: string[] }) => b.hinweise), [["In diesem Bogen sind nur Zahlen aus Mathe enthalten."], ["In diesem Bogen sind nur Zahlen aus Mathe und Informatik enthalten."], []], "Musik nutzt die Klasse nicht");
  assert.match(schirm, /In diesem Bogen sind nur Zahlen aus Mathe enthalten\./);
});

test("Zeichenerklärung: die laufende Woche steht nur da, wenn es einen hellen Balken gibt", () => {
  const ohne = bogen({ verlauf: [{ ab: "2026-12-07", ferien: false, tage: { mathe: 2, informatik: 0 } }, { ab: "2026-12-14", ferien: false, tage: { mathe: 0, informatik: 0 } }] });
  const { schirm, druck: d } = seite(antwort([ohne]));
  assert.doesNotMatch(alsText(d.boegen[0].verlauf.legende), /Heller Balken/);
  assert.doesNotMatch(schirm, /Heller Balken/);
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
  assert.doesNotMatch(alsText(ohne), /Hausaufgaben|pünktlich|ohne Abgabe/);
  assert.deepEqual(ohne.boegen[0].uebung.zeilen[0], { fach: "Mathe", werte: ["23", "ohne Kurs"] });
  const schalter = (html: string) => html.match(/<input[^>]*aria-label="Hausaufgaben"[^>]*>/)![0];
  assert.match(schalter(seite(antwort()).schirm), /checked/);
  assert.match(schalter(seite(antwort(), { bloecke: { ...anfangsBloecke(), uebung: false } }).schirm), /disabled=""/);
});

test("Nichts wird gespeichert: kein Browser-Speicher in den Dateien des Bogens", () => {
  for (const datei of ["Bogen.tsx", "BogenBlatt.tsx", "bogen-logik.ts", "verlassenSchutz.tsx", "../pdfDruck.tsx"]) {
    const q = fs.readFileSync(new URL(`../../../src/ui/uebersicht/${datei}`, import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(q, /localStorage|sessionStorage|indexedDB|document\.cookie/, datei);
  }
});
