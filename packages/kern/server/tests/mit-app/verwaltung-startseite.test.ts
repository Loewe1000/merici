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
const { Inhalt, MENUE_TEXT, menueGruppen, menueText } = await import("../../../src/ui/verwaltung/VerwaltungsApp.tsx");
const { verwaltungsZiel } = await import("../../../src/ui/verwaltung/adressen.ts");
const { offeneZeilen } = await import("../../../src/ui/verwaltung/offen-logik.ts");
const { nachSchuljahren } = await import("../../../src/ui/AdminFerien.tsx");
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

test("Menü im Kopf: Gruppen und Reihenfolge der Startseite, die Version nur in den Einstellungen; Protokoll nur für Plattform-Admins", () => {
  const admin: VerwaltungIch = { ...lehrkraft, plattformAdmin: true, menue: ["konten", "klassenleitung", "uebersicht", "fach", "einstellungen", "mein-zugang", "version"] };
  assert.deepEqual(menueGruppen(admin), [["uebersicht", "fach"], ["konten", "klassenleitung"], ["einstellungen"], ["mein-zugang"]]);
  assert.deepEqual(menueGruppen(fachAdmin), [["fach"], ["konten"], ["einstellungen"], ["mein-zugang"]]);
  const html = seite(admin);
  assert.match(html, /Klassen und Kinder/);
  assert.match(html, /href="#\/zugriffe"/);
  assert.doesNotMatch(html, /href="#\/version"/);
  assert.doesNotMatch(seite(fachAdmin), /#\/zugriffe/);
  assert.match(seite(fachAdmin), /Ihr Fach Physik/);
});

test("Block „Offen“: Zeilen nur mit Zahl, Fach-Admins nur ihre Fächer, ein einzelnes Fach direkt verlinkt", () => {
  const zahlen = { meldungen: 3, vorschlaege: 1, feedback: 0, pruefungen: 0 };
  const ich = { ...fachAdmin, faecher: fachAdmin.faecher.map((f) => ({ ...f, zahlen })) };
  assert.deepEqual(offeneZeilen(ich, null, (f) => f), [{ zahl: 4, text: "Rückmeldungen und Prüfungen in den Fächern", meta: "physik 4", ziel: { fach: "physik" } }]);
  const admin = { ...ich, plattformAdmin: true };
  const zeilen = offeneZeilen(admin, { konten: 14, rollen: 1, vollstaendig: true }, (f) => f);
  assert.deepEqual(zeilen.map((z) => [z.zahl, z.text]), [[14, "offene Fälle in Konten"], [1, "Freigabe wartet in Rollen"], [8, "Rückmeldungen und Prüfungen in den Fächern"]]);
  assert.deepEqual(offeneZeilen(lehrkraft, { konten: 0, rollen: 0, vollstaendig: true }, (f) => f), []);
  assert.doesNotMatch(seite(lehrkraft), />Offen</);
  assert.match(seite(ich), /Rückmeldungen und Prüfungen/);
});

test("Fach-Teil: „Zu bearbeiten“ und „Einrichten“, ohne Offenes „Alles erledigt“, Name des Fachs nur einmal als Überschrift", () => {
  const mit = (n: number): VerwaltungIch => ({ ...fachAdmin, faecher: fachAdmin.faecher.map((f) => ({ ...f, zahlen: { meldungen: n, vorschlaege: 0, feedback: 0, pruefungen: 0 } })) });
  const html = seite(mit(2), "#/fach/physik");
  assert.match(html, /Zu bearbeiten.*2 neu.*Einrichten/);
  assert.equal(html.match(/<h[12][^>]*>Physik<\/h[12]>/g)?.length, 1);
  assert.doesNotMatch(html, /Alles erledigt/);
  assert.match(seite(mit(0), "#/fach/physik"), /Alles erledigt/);
});

test("Schulkalender der Verwaltung: kommende Ferien dieses und des nächsten Schuljahres, sonst alle", () => {
  const f = (from: string, to: string) => ({ from, to });
  const alle = [f("2025-07-03", "2025-08-13"), f("2026-10-12", "2026-10-24"), f("2026-12-23", "2027-01-09"), f("2027-07-22", "2027-09-01"), f("2028-01-31", "2028-02-01"), f("2028-10-23", "2028-11-04")];
  assert.deepEqual(nachSchuljahren(alle, "2026-12-30").map(([j, r]) => [j, r.length]), [[2026, 2], [2027, 1]]);
  assert.equal(nachSchuljahren(alle, null).reduce((n, [, r]) => n + r.length, 0), alle.length);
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
  assert.doesNotMatch(html, /Klassen und Kinder|Konten|Einstellungen/);
  assert.match(seite(lehrkraft, "#/uebersicht"), /Kein Zugriff/);
  const offen = { ...lehrkraft, antragOffen: true };
  assert.doesNotMatch(seite(offen), /Klassen und Kinder/);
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
