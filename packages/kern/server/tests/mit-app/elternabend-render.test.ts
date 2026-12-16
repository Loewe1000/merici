// Klassenblatt für den Elternabend (Paket 18, F2) als HTML ohne Browser (react-dom/server), erfundene Daten: Vorschau, die Daten des PDFs und alle Zustände.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/elternabend-render.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ElternabendAntwort, ElternabendFach } from "../../../src/shared/kennzahlen.ts";
registerHooks({ load: (url, kontext, weiter) => (/\.(css|svg|png|webp|woff2)$/.test(url.split("?")[0]!) ? { format: "module", source: "export default \"\";", shortCircuit: true } : weiter(url, kontext)) });
(globalThis as { React?: unknown }).React = React;
const { ElternabendBearbeiten } = await import("../../../src/ui/uebersicht/Elternabend.tsx");
const { NICHTS_GESPEICHERT } = await import("../../../src/ui/uebersicht/BlattHinweis.tsx");
const { UebersichtSeite } = await import("../../../src/ui/uebersicht/UebersichtSeite.tsx");
const { VERWALTUNG_UEBERSICHT_QUELLE } = await import("../../../src/ui/verwaltung/quelle.ts");
const { FACH_UEBERSICHT_QUELLE } = await import("../../../src/ui/quellen.tsx");
const { FACH_FEHLT_SATZ, OHNE_AENDERUNG, UNTERSTUETZEN_TITEL, STUFEN, UNTERSTUETZEN_VORSCHLAG, ZU_WENIGE_KINDER, KEINE_ZAHLEN } = await import("../../../src/ui/uebersicht/elternabend-logik.ts");
const { elternabendDruck, liesElternabendTexte } = await import("../../kennzahlen/druck-daten.ts");
const { FUSSZEILE } = await import("../../../src/ui/uebersicht/text.ts");

const fach = (name: string, o: Partial<ElternabendFach> = {}): ElternabendFach => ({
  fach: name, kinder: 27, geuebt28: "haelfte", kapitel: ["Brüche", "Winkel"],
  verlauf: [{ ab: "2026-11-30", ferien: true, stufe: "keine" }, { ab: "2026-12-07", ferien: false, stufe: "wenige" }, { ab: "2026-12-14", ferien: false, stufe: "fast-alle" }], ...o,
});
const antwort = (uebung = [fach("mathe"), fach("musik", { geuebt28: "wenige", kapitel: [] })], faecher: ElternabendAntwort["faecher"] = [{ fach: "mathe", status: "ok" }, { fach: "musik", status: "ok" }]): ElternabendAntwort => ({
  klasse: { name: "Klasse7a", jahrgang: 7 }, heute: "2026-12-15", stand: new Date(2026, 11, 15, 9, 30).getTime(), zeitraum: uebung.length ? { von: "2026-08-13", bis: "2026-12-15" } : null, faecher, uebung,
});
const seite = (a: ElternabendAntwort, mehr: object = {}) => {
  const html = renderToStaticMarkup(createElement(ElternabendBearbeiten, { antwort: a, texte: OHNE_AENDERUNG, setTexte: () => undefined, nochmal: () => undefined, ...mehr }));
  const texte = (mehr as { texte?: Record<string, unknown> }).texte ?? {};
  return { schirm: html, druck: elternabendDruck(a, liesElternabendTexte(texte)) as any }; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const alsText = (d: unknown) => JSON.stringify(d);
const druckKnopf = (html: string) => html.match(/<button[^>]*>(?:(?!<\/button>).)*Blatt drucken<\/button>/)?.[0];

test("Vorschau mit genau zwei Feldern, auf dem Papier Klasse, Zeitraum, Fächer, Elterntext, fester Satz am Ende", () => {
  const { schirm, druck } = seite(antwort());
  assert.ok(schirm.includes(NICHTS_GESPEICHERT) && !alsText(druck).includes(NICHTS_GESPEICHERT));
  assert.equal((schirm.match(/<(input|textarea|select)\b/g) ?? []).length, 2);
  assert.doesNotMatch(druckKnopf(schirm)!, /disabled/);
  for (const t of ["Elternabend Klasse 7a", "So übt unsere Klasse", "13.08.2026 bis 15.12.2026", "mindestens die Hälfte der 27 Kinder", "weniger als 5 der 27 Kinder", '["Brüche","Winkel"]', "Noch an keinem Kapitel", "Schraffiert: Ferienwoche", UNTERSTUETZEN_TITEL, UNTERSTUETZEN_VORSCHLAG]) assert.ok(alsText(druck).includes(t), t);
  assert.equal(druck.fuss, FUSSZEILE);
  assert.doesNotMatch(alsText(druck), /Hausaufgabe|Aufgaben|Protokoll|Vertraulich|9:30/);
});

test("Diagramm: Stufen in Worten, keine Zahlen und keine Skala", () => {
  const { schirm, druck } = seite(antwort([fach("mathe")]));
  assert.match(schirm, /aria-label="Mathe, Kinder mit Übung je Woche\. KW 49: Ferien; KW 50: weniger als 5 Kinder; KW 51 \(laufend\): die meisten oder alle"/);
  assert.doesNotMatch(schirm, /Skala|ue-balken-zahl/);
  for (const s of STUFEN) assert.ok(schirm.includes(`class="ue-achse-text">${s.achse}</text>`), s.achse);
  assert.deepEqual(druck.stufen, STUFEN.map((s) => s.achse), "auf dem Papier dieselben Stufen");
  assert.match(alsText(druck.legende), /Heller Balken: laufende Woche/);
});

test("Geänderte Texte stehen im Druck, ein leerer Elterntext lässt den Block weg", () => {
  const { schirm, druck } = seite(antwort(), { texte: { ueberschrift: "Unser Halbjahr", unterstuetzen: "" } });
  assert.equal(druck.ueberschrift, "Unser Halbjahr");
  assert.equal(druck.unterstuetzen, "");
  assert.doesNotMatch(schirm.match(/<button[^>]*gb-wieder[^>]*>/)![0], /disabled/);
  assert.match(seite(antwort()).schirm.match(/<button[^>]*gb-wieder[^>]*>/)![0], /disabled/);
});

test("Ein Fach rechnet noch: Druck gesperrt mit Grund", () => {
  const a = antwort([fach("mathe")], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "wird-gerechnet" }]);
  const { schirm } = seite(a, { rechnet: true });
  assert.match(schirm, /Physik rechnet noch\./);
  assert.match(druckKnopf(schirm)!, /disabled="".*aria-describedby="ea-sperre"/);
  assert.doesNotMatch(schirm, /Erneut versuchen/);
  assert.match(seite(a).schirm, /Erneut versuchen/);
  // noch gar kein Fach da: nicht „zu wenige Kinder“
  assert.ok(!seite({ ...a, uebung: [] }, { rechnet: true }).schirm.includes(ZU_WENIGE_KINDER[0]));
});

test("Ausgefallenes Fach: Hinweis auf der Seite und auf dem Blatt, Druck möglich", () => {
  const { schirm, druck } = seite(antwort([fach("mathe")], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }]));
  assert.match(schirm, /Physik ist gerade nicht erreichbar\..*Neu laden<\/button>/);
  assert.deepEqual(druck.hinweise, ["Für Physik liegen gerade keine Zahlen vor."]);
  assert.deepEqual(druck.faecher.at(-1), { name: "Physik", ohne: "zurzeit keine Zahlen" });
  const vorn = seite(antwort([fach("mathe")], [{ fach: "physik", status: "nicht-erreichbar" }, { fach: "mathe", status: "ok" }])).druck;
  assert.deepEqual(vorn.faecher.map((f: { name: string }) => f.name), ["Physik", "Mathe"], "an seiner Stelle in der Reihenfolge der Fächer");
  assert.doesNotMatch(druckKnopf(schirm)!, /disabled/);
});

test("Fach mit Auskunft, aber nicht auf dem Blatt: Satz nur auf der Seite, nie im Druck", () => {
  const { schirm, druck } = seite(antwort([fach("mathe")]));
  assert.ok(schirm.includes(FACH_FEHLT_SATZ) && !alsText(druck).includes(FACH_FEHLT_SATZ));
  assert.ok(!seite(antwort()).schirm.includes(FACH_FEHLT_SATZ));
});

test("Kein Fach mit genug Kindern: Satz statt Blatt, kein Druckknopf; mit ausgefallenem Fach ein anderer Satz", () => {
  const wenige = seite(antwort([]));
  assert.ok(wenige.schirm.includes(ZU_WENIGE_KINDER[0]));
  assert.equal(druckKnopf(wenige.schirm), undefined);
  assert.match(wenige.schirm, /Zurück zur Klasse<\/a>/);
  assert.doesNotMatch(wenige.schirm, /<article|Erneut versuchen/);
  const ausfall = seite(antwort([], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }])).schirm;
  assert.ok(ausfall.includes(KEINE_ZAHLEN) && !ausfall.includes(ZU_WENIGE_KINDER[0]));
  assert.match(ausfall, /Erneut versuchen/);
});

test("Nur mit der Quelle der Verwaltung, nichts wird gespeichert", () => {
  const html = (quelle: typeof FACH_UEBERSICHT_QUELLE) => renderToStaticMarkup(createElement(UebersichtSeite, { teil: ["elternabend", "g"], quelle }));
  assert.match(html(VERWALTUNG_UEBERSICHT_QUELLE), /Blatt für den Elternabend/);
  assert.doesNotMatch(html(FACH_UEBERSICHT_QUELLE), /Elternabend/);
  const quelltext = (datei: string) => fs.readFileSync(new URL(`../../../src/ui/uebersicht/${datei}`, import.meta.url), "utf8");
  assert.match(quelltext("KlasseGesamt.tsx"), /\{quelle\.verwaltung && !leer && <a [^\n]*uebersichtHref\.elternabend\(gruppenKey\)/);
  assert.match(quelltext("Elternabend.tsx"), /usePdfDruck\(\(\) => \(\{ gruppenKey, \.\.\.texte \}\)\)/);
  for (const datei of ["Elternabend.tsx", "ElternabendBlatt.tsx", "elternabend-logik.ts"]) assert.doesNotMatch(quelltext(datei).replace(/\/\/.*$/gm, ""), /localStorage|sessionStorage|indexedDB|document\.cookie/, datei);
});
