// Startseite der Verwaltung an der Wurzel (Paket 17) als HTML je Rolle: Jede Beschreibung nennt nur, was die Person dort auch sieht. Dazu der Hinweis
// bei offenem Antrag und die Anrede der neuen Texte in „Mein Konto“. Ohne Browser (react-dom/server), erfundene Daten.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/verwaltung-startseite.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { VerwaltungIch } from "../../../src/shared/verwaltung-types.ts";
// Die Seiten laden Stylesheets, Bilder und Schriften mit; hier zählt nur das HTML
registerHooks({ load: (url, kontext, weiter) => (/\.(css|svg|png|webp|woff2)$/.test(url.split("?")[0]!) ? { format: "module", source: "export default \"\";", shortCircuit: true } : weiter(url, kontext)) });
(globalThis as { React?: unknown }).React = React;
const { Inhalt, MENUE_TEXT, menueText } = await import("../../../src/ui/verwaltung/VerwaltungsApp.tsx");
const { verwaltungsZiel } = await import("../../../src/ui/verwaltung/adressen.ts");
const { einstellungenTexte } = await import("../../../src/ui/KontoEinstellungen.tsx");

const lehrkraft: VerwaltungIch = {
  angemeldet: true, lehrkraft: true, plattformAdmin: false, ansichtAdmin: false, schulzahlen: false, klassenleitungen: [], einzelkinder: 0,
  frisch: true, zweitbestaetigung: false, menue: ["mein-zugang"],
  faecher: [{ fach: "mathe", status: "ok", zugeordnet: true, lehrkraft: true, admin: false }, { fach: "physik", status: "ok", zugeordnet: true, lehrkraft: true, admin: false }],
};
const fachAdmin: VerwaltungIch = { ...lehrkraft, menue: ["konten", "fach", "einstellungen", "mein-zugang"], faecher: lehrkraft.faecher.map((f) => ({ ...f, admin: f.fach === "physik" })) };
const seite = (ich: VerwaltungIch, hash = "#/") => renderToStaticMarkup(createElement(Inhalt, { ich, ziel: verwaltungsZiel(hash) }));

test("Startseite des Fach-Admins: nur der Teil seines Fachs, keine Versprechen über Schulname, Ferien, Anmeldung und Version", () => {
  const html = seite(fachAdmin);
  for (const m of ["konten", "fach", "einstellungen"] as const) {
    assert.ok(html.includes(menueText(m, fachAdmin)), m);
    assert.ok(!html.includes(MENUE_TEXT[m].text), m);
  }
  assert.doesNotMatch(html, /Schulname|Ferien|Version|über alle Fächer|für alle Fächer/);
  const faecher = seite(fachAdmin, "#/fach");
  assert.match(faecher, /Physik/);
  assert.match(faecher, /Rollen Ihrer Fächer/);
  assert.doesNotMatch(faecher, /Mathe|Rollen aller Fächer/);
});

test("Plattform-Admin behält die vollen Beschreibungen", () => {
  const ich = { ...lehrkraft, plattformAdmin: true };
  for (const m of Object.keys(MENUE_TEXT) as (keyof typeof MENUE_TEXT)[]) assert.equal(menueText(m, ich), MENUE_TEXT[m].text);
});

test("„Alle Fächer“: Zahlen der Schule nur mit dem Recht dazu genannt", () => {
  assert.doesNotMatch(menueText("uebersicht", { ...lehrkraft, klassenleitungen: ["g"] }), /Schule/);
  assert.match(menueText("uebersicht", { ...lehrkraft, klassenleitungen: ["g"], schulzahlen: true }), /Klassen.*Schule/);
  assert.equal(menueText("uebersicht", { ...lehrkraft, schulzahlen: true }), "Zahlen der ganzen Schule");
  assert.equal(menueText("uebersicht", { ...lehrkraft, ansichtAdmin: true }), MENUE_TEXT.uebersicht.text);
});

test("Lehrkraft: Startseite nur mit „Mein Zugang“; offener Antrag als Hinweis unter der alten Adresse und in „Mein Zugang“", () => {
  const html = seite(lehrkraft);
  assert.match(html, /Mein Zugang/);
  assert.doesNotMatch(html, /Alle Fächer|Konten|Einstellungen/);
  assert.match(seite(lehrkraft, "#/uebersicht"), /Kein Zugriff/);
  const offen = { ...lehrkraft, antragOffen: true };
  assert.doesNotMatch(seite(offen), /Alle Fächer/);
  assert.match(seite(offen, "#/uebersicht"), /Der Antrag ist eingegangen/);
  assert.match(seite(offen, "#/mein-zugang"), /Offener Antrag/);
  assert.doesNotMatch(seite(lehrkraft, "#/mein-zugang"), /Offener Antrag/);
  assert.match(seite(offen, "#/konten"), /Kein Zugriff/);
});

test("Einstellungen in „Mein Konto“: Kinder in Du-Form, Lehrkräfte ohne Du, keine Gedankenstriche", () => {
  const alle = (student: boolean) => { const t = einstellungenTexte(student); return [t.einleitung, t.offen, t.ohneKonto("Musik"), t.ton]; };
  for (const t of alle(true)) assert.match(t, /\bdu\b|stellst du/i);
  for (const t of alle(false)) assert.doesNotMatch(t, /\b(du|dir|dich|dein\w*)\b/i);
  for (const t of [...alle(true), ...alle(false)]) assert.doesNotMatch(t, /[–—]/);
});
