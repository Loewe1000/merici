// Seiten „Schuljahr“ und „Protokolle → Änderungen“ (Paket 18.5 und 18.6) als HTML ohne Browser (react-dom/server), erfundene Daten: Offenes zuerst, je Punkt ein
// Satz und ein Link, „nicht prüfbar“ ohne Zahl, Tabelle mit Beschriftungen für die Karten, Druckregeln.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/verwaltung-schuljahr.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { AenderungsZeile } from "../../../src/shared/konto-admin-types.ts";
import type { SchuljahrPunkt, SchuljahrStand } from "../../../src/shared/verwaltung-types.ts";
registerHooks({ load: (url, kontext, weiter) => (/\.(css|svg|png|webp|woff2)$/.test(url.split("?")[0]!) ? { format: "module", source: "export default \"\";", shortCircuit: true } : weiter(url, kontext)) });
(globalThis as { React?: unknown }).React = React;
const { SchuljahrListe } = await import("../../../src/ui/verwaltung/Schuljahr.tsx");
const { geordnet, punktSatz, PUNKT_TITEL, PUNKT_ZIEL } = await import("../../../src/ui/verwaltung/schuljahr-text.ts");
const { verwaltungsZiel } = await import("../../../src/ui/verwaltung/adressen.ts");
const { AenderungsTabelle } = await import("../../../src/ui/Aenderungsprotokoll.tsx");

const punkte: SchuljahrPunkt[] = [
  { schluessel: "ferien-laufend", stand: "erledigt", zahl: 0, schuljahr: 2026 },
  { schluessel: "ferien-naechstes", stand: "offen", zahl: 1, schuljahr: 2027 },
  { schluessel: "antraege", stand: "offen", zahl: 3, verlaengerungen: 1 },
  { schluessel: "klassenleitung-endet", stand: "erledigt", zahl: 0, klassen: [] },
  { schluessel: "klassen-ohne-leitung", stand: "offen", zahl: 1, klassen: ["Klasse8b"] },
  { schluessel: "einzelkind-endet", stand: "nicht-pruefbar", zahl: null },
  { schluessel: "ohne-anmeldung", stand: "offen", zahl: 5, rollen: { lehrkraefte: 1, kinder: 4 } },
];
const stand: SchuljahrStand = { schuljahr: 2026, vorlaufTage: 60, punkte };

test("Schuljahr: Offenes zuerst, dann nicht Prüfbares, dann Erledigtes; je Punkt ein Link auf eine vorhandene Seite, keine Knöpfe", () => {
  assert.deepEqual(geordnet(punkte).map((p) => p.schluessel), ["ferien-naechstes", "antraege", "klassen-ohne-leitung", "ohne-anmeldung", "einzelkind-endet", "ferien-laufend", "klassenleitung-endet"]);
  const html = renderToStaticMarkup(createElement(SchuljahrListe, { stand }));
  assert.match(html, /Schuljahr 2026\/27/);
  assert.match(html, /4 Punkte sind offen\..*Klassen und Versetzung kommen aus dem Schulkonto/);
  for (const p of punkte) {
    assert.ok(html.includes(PUNKT_TITEL[p.schluessel]) && html.includes(punktSatz(p, stand)), p.schluessel);
    assert.notEqual(verwaltungsZiel(PUNKT_ZIEL[p.schluessel].href).art, "start");
  }
  assert.equal(html.match(/<a [^>]*class="vw-sj-link no-print"/g)?.length, 7, "Links fehlen im Druck");
  assert.doesNotMatch(html, /<button|[–—]/);
});

test("Schuljahr, Sätze: Einzahl und Mehrzahl, erledigt und offen, nicht prüfbar nennt nie eine Zahl", () => {
  const satz = (p: Partial<SchuljahrPunkt>) => punktSatz({ ...punkte[2]!, verlaengerungen: 0, ...p } as SchuljahrPunkt, stand);
  assert.equal(punktSatz(punkte[1]!, stand), "Die Ferien für 2027/28 fehlen oder sind unvollständig.");
  assert.equal(punktSatz(punkte[2]!, stand), "3 Anträge warten auf eine Entscheidung, davon 1 Verlängerung.");
  assert.equal(satz({ zahl: 1 }), "1 Antrag wartet auf eine Entscheidung.");
  assert.equal(punktSatz(punkte[6]!, stand), "1 Lehrkraft und 4 Kinder waren seit dem 01.08.2026 nicht angemeldet.");
  assert.equal(satz({ schluessel: "ohne-anmeldung", zahl: 1, rollen: { lehrkraefte: 0, kinder: 1 } }), "1 Kind war seit dem 01.08.2026 nicht angemeldet.");
  for (const p of punkte) for (const grund of [undefined, "keine-klassen"] as const) assert.doesNotMatch(punktSatz({ ...p, stand: "nicht-pruefbar", zahl: null, grund }, stand), /\d|null/);
});

test("Änderungen: Tabelle mit sechs Spalten, Beschriftung je Zelle für die Karten, automatisch und nicht erfasst", () => {
  const z = (id: number, o: Partial<AenderungsZeile>): AenderungsZeile => ({ id, zeit: "2026-12-10T08:00:00.000Z", art: "gesperrt", person: { name: "Kim Kind" }, fach: null, zahl: 2, rolle: null, von: { art: "person", name: "Anna Admin" }, ...o });
  const html = renderToStaticMarkup(createElement(AenderungsTabelle, { zeilen: [z(1, {}), z(2, { art: "bereinigt", person: null, von: { art: "system", name: "" } }), z(3, { art: "getrennt", person: null, fach: "physik", von: { art: "unbekannt", name: "" } })] }));
  assert.deepEqual([...html.matchAll(/<th [^>]*>([^<]+)</g)].map((m) => m[1]), ["Zeit", "Vorgang", "Betroffene Person", "Fach", "Einzelheit", "Wer"]);
  assert.equal(html.match(/data-label=/g)?.length, 18);
  for (const t of ["Konto gesperrt", "in 2 Fächern", "Anna Admin", ">ohne Person<", "gelöschte Person oder ohne Person", "automatisch", "nicht erfasst", "Physik"]) assert.ok(html.includes(t), t);
  // leere Zellen tragen eine eigene Klasse: „ka-leer“ gehört den leeren Bereichen (display: flex) und würde die Spalten verschieben
  assert.equal(html.match(/class="ka-ohne-angabe"/g)?.length, 3);
  assert.doesNotMatch(html, /"ka-leer"/);
});

test("Druck: Links und Knöpfe der Verwaltung ausgeblendet, die Änderungen bleiben im Druck eine Tabelle", () => {
  const css = (d: string) => fs.readFileSync(new URL(`../../../src/ui/${d}`, import.meta.url), "utf8");
  assert.match(css("verwaltung/verwaltung.css"), /@media print \{[^}]*\.vw \.no-print[^}]*display: none !important/);
  assert.match(css("konto-admin.css"), /@media screen and \(max-width: 899px\) \{\s*\.ka-tabelle--karten/);
  // die Klasse leerer Zellen kommt nur in den Karten vor, in Tabelle und Druck bleibt die Zelle eine Tabellenzelle
  assert.deepEqual(css("konto-admin.css").match(/^.*ka-ohne-angabe.*$/gm), ["  .ka-tabelle--karten td.ka-ohne-angabe { display: none; }"]);
});
