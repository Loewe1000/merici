// Klassenblatt für den Elternabend (Paket 18, F2) als HTML ohne Browser (react-dom/server), erfundene Daten: Vorschau, Druck und alle Zustände.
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
const { FUSSZEILE } = await import("../../../src/ui/uebersicht/text.ts");

const fach = (name: string, o: Partial<ElternabendFach> = {}): ElternabendFach => ({
  fach: name, kinder: 27, geuebt28: "haelfte", kapitel: ["Brüche", "Winkel"],
  verlauf: [{ ab: "2026-11-30", ferien: true, stufe: "keine" }, { ab: "2026-12-07", ferien: false, stufe: "wenige" }, { ab: "2026-12-14", ferien: false, stufe: "fast-alle" }], ...o,
});
const antwort = (uebung = [fach("mathe"), fach("musik", { geuebt28: "wenige", kapitel: [] })], faecher: ElternabendAntwort["faecher"] = [{ fach: "mathe", status: "ok" }, { fach: "musik", status: "ok" }]): ElternabendAntwort => ({
  klasse: { name: "Klasse7a", jahrgang: 7 }, heute: "2026-12-15", stand: new Date(2026, 11, 15, 9, 30).getTime(), zeitraum: uebung.length ? { von: "2026-08-13", bis: "2026-12-15" } : null, faecher, uebung,
});
const seite = (a: ElternabendAntwort, mehr: object = {}) => {
  const html = renderToStaticMarkup(createElement(ElternabendBearbeiten, { antwort: a, texte: OHNE_AENDERUNG, setTexte: () => undefined, nochmal: () => undefined, druckZaehlen: () => undefined, ...mehr }));
  const [schirm, druck] = html.split('<div class="gb-druck"');
  return { schirm: schirm!, druck: druck! };
};
const druckKnopf = (html: string) => html.match(/<button[^>]*>(?:(?!<\/button>).)*Blatt drucken<\/button>/)?.[0];

test("Vorschau mit genau zwei Feldern, Druck nur Text: Klasse, Zeitraum, Fächer, Elterntext, fester Satz am Ende", () => {
  const { schirm, druck } = seite(antwort());
  assert.ok(schirm.includes(NICHTS_GESPEICHERT) && !druck.includes(NICHTS_GESPEICHERT));
  assert.equal((schirm.match(/<(input|textarea|select)\b/g) ?? []).length, 2);
  assert.doesNotMatch(druckKnopf(schirm)!, /disabled/);
  assert.doesNotMatch(druck, /<(textarea|input|button|select|a) /);
  for (const t of ["Elternabend Klasse 7a", "So übt unsere Klasse", "13.08.2026 bis 15.12.2026", "mindestens die Hälfte der 27 Kinder", "weniger als 5 der 27 Kinder", "<li>Brüche</li><li>Winkel</li>", "Noch an keinem Kapitel", "Schraffiert: Ferienwoche", UNTERSTUETZEN_TITEL, UNTERSTUETZEN_VORSCHLAG]) assert.ok(druck.includes(t), t);
  assert.match(druck, new RegExp(`${FUSSZEILE}</footer></article></div>$`));
  assert.doesNotMatch(druck, /Hausaufgabe|Aufgaben|Protokoll|Vertraulich|9:30/);
});

test("Diagramm: Stufen in Worten, keine Zahlen und keine Skala", () => {
  const { druck } = seite(antwort([fach("mathe")]));
  assert.match(druck, /aria-label="Mathe, Kinder mit Übung je Woche\. KW 49: Ferien; KW 50: weniger als 5 Kinder; KW 51 \(laufend\): die meisten oder alle"/);
  assert.doesNotMatch(druck, /Skala|ue-balken-zahl/);
  for (const s of STUFEN) assert.ok(druck.includes(`class="ue-achse-text">${s.achse}</text>`), s.achse);
  assert.match(druck, /Heller Balken: laufende Woche/);
});

test("Geänderte Texte stehen im Druck, ein leerer Elterntext lässt den Block weg", () => {
  const { schirm, druck } = seite(antwort(), { texte: { ueberschrift: "Unser Halbjahr", unterstuetzen: "" } });
  assert.match(druck, /<h2>Unser Halbjahr<\/h2>/);
  assert.ok(!druck.includes(UNTERSTUETZEN_TITEL));
  assert.doesNotMatch(schirm.match(/<button[^>]*gb-wieder[^>]*>/)![0], /disabled/);
  assert.match(seite(antwort()).schirm.match(/<button[^>]*gb-wieder[^>]*>/)![0], /disabled/);
});

test("Ein Fach rechnet noch: Druck gesperrt mit Grund, auch Strg+P druckt kein Blatt", () => {
  const a = antwort([fach("mathe")], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "wird-gerechnet" }]);
  const { schirm, druck } = seite(a, { rechnet: true });
  assert.match(schirm, /Physik rechnet noch\./);
  assert.match(druckKnopf(schirm)!, /disabled="".*aria-describedby="ea-sperre"/);
  assert.doesNotMatch(druck, /<article/);
  assert.doesNotMatch(schirm, /Erneut versuchen/);
  assert.match(seite(a).schirm, /Erneut versuchen/);
  // noch gar kein Fach da: nicht „zu wenige Kinder“
  assert.ok(!seite({ ...a, uebung: [] }, { rechnet: true }).schirm.includes(ZU_WENIGE_KINDER[0]));
});

test("Ausgefallenes Fach: Hinweis auf der Seite und auf dem Blatt, Druck möglich", () => {
  const { schirm, druck } = seite(antwort([fach("mathe")], [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }]));
  assert.match(schirm, /Physik ist gerade nicht erreichbar\..*Neu laden<\/button>/);
  assert.match(druck, /Für Physik liegen gerade keine Zahlen vor\./);
  assert.doesNotMatch(druckKnopf(schirm)!, /disabled/);
});

test("Fach mit Auskunft, aber nicht auf dem Blatt: Satz nur auf der Seite, nie im Druck", () => {
  const { schirm, druck } = seite(antwort([fach("mathe")]));
  assert.ok(schirm.includes(FACH_FEHLT_SATZ) && !druck.includes(FACH_FEHLT_SATZ));
  assert.ok(!seite(antwort()).schirm.includes(FACH_FEHLT_SATZ));
});

test("Kein Fach mit genug Kindern: Satz statt Blatt, kein Druckknopf; mit ausgefallenem Fach ein anderer Satz", () => {
  const wenige = seite(antwort([]));
  assert.ok(wenige.schirm.includes(ZU_WENIGE_KINDER[0]) && wenige.druck.includes(ZU_WENIGE_KINDER[0]));
  assert.equal(druckKnopf(wenige.schirm), undefined);
  assert.match(wenige.schirm, /Zurück zur Klasse<\/a>/);
  assert.doesNotMatch(wenige.schirm + wenige.druck, /<article|Erneut versuchen/);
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
  assert.match(quelltext("Elternabend.tsx"), /api\.druck\(\{ gegenstand: "klasse", gruppenKey \}\)/);
  for (const datei of ["Elternabend.tsx", "ElternabendBlatt.tsx", "elternabend-logik.ts", "druckTitel.ts"]) assert.doesNotMatch(quelltext(datei).replace(/\/\/.*$/gm, ""), /localStorage|sessionStorage|indexedDB|document\.cookie/, datei);
});
