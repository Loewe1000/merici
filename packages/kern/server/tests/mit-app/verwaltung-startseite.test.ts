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
const { FachKachel, Inhalt, MENUE_TEXT, menueDesZiels, menueGruppen, menueText, rollenSatz } = await import("../../../src/ui/verwaltung/VerwaltungsApp.tsx");
const { verwaltungsZiel } = await import("../../../src/ui/verwaltung/adressen.ts");
const { offeneZeilen } = await import("../../../src/ui/verwaltung/offen-logik.ts");
const { angabenNebenVerwaltung, fachReiter } = await import("../../../src/ui/verwaltung/fachReiter.ts");
const { nachSchuljahren, zusammengefasst } = await import("../../../src/ui/AdminFerien.tsx");
const { endeText } = await import("../../../src/ui/AdminKlassenleitung.tsx");
const { eigeneRechte } = await import("../../../src/ui/verwaltung/MeinZugang.tsx");
const { einstellungsTeile } = await import("../../../src/ui/verwaltung/Einstellungen.tsx");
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

test("Menü im Kopf: Gruppen und Reihenfolge der Startseite, die Version nur in den Einstellungen; Protokoll als eigene Seite nur für Plattform-Admins", () => {
  const admin: VerwaltungIch = { ...lehrkraft, plattformAdmin: true, menue: ["konten", "klassenleitung", "uebersicht", "fach", "schuljahr", "einstellungen", "mein-zugang", "version"] };
  assert.deepEqual(menueGruppen(admin), [["uebersicht", "fach"], ["konten", "klassenleitung", "zugriffe"], ["schuljahr", "einstellungen"], ["mein-zugang"]]);
  assert.deepEqual(menueGruppen(fachAdmin), [["fach"], ["konten"], ["einstellungen"], ["mein-zugang"]]);
  const html = seite(admin);
  assert.match(html, /Klassen und Kinder/);
  assert.match(html, /href="#\/zugriffe"/);
  assert.doesNotMatch(html, /href="#\/version"/);
  assert.doesNotMatch(seite(fachAdmin), /#\/zugriffe/);
  assert.match(seite(fachAdmin), /Ihr Fach Physik/);
  assert.equal(menueDesZiels(verwaltungsZiel("#/zugriffe")), "zugriffe");
  assert.match(seite(admin, "#/zugriffe"), /<h1[^>]*>Protokolle<\/h1>/);
  assert.match(seite(fachAdmin, "#/zugriffe"), /Kein Zugriff/);
  // zwei Reiter mit eigener Adresse, der aktive ist markiert
  for (const [hash, titel] of [["#/zugriffe", "Zugriffe"], ["#/zugriffe/aenderungen", "Änderungen"]] as const) {
    assert.match(seite(admin, hash), new RegExp(`aria-(?:current|selected)="(?:page|true)"[^>]*>(?:<[^>]*>)*${titel}<`), hash);
    assert.equal(menueDesZiels(verwaltungsZiel(hash)), "zugriffe");
  }
  assert.match(seite(fachAdmin, "#/zugriffe/aenderungen"), /Kein Zugriff/);
  assert.equal(menueDesZiels(verwaltungsZiel("#/schuljahr")), "schuljahr");
  assert.match(seite(admin, "#/schuljahr"), /<h1[^>]*>Schuljahr<\/h1>/);
  assert.match(seite(fachAdmin, "#/schuljahr"), /Kein Zugriff/);
  assert.doesNotMatch(seite(fachAdmin), /#\/schuljahr/);
});

test("Block „Offen“: Zeilen nur mit Zahl, Fach-Admins nur ihre Fächer, ein einzelnes Fach direkt verlinkt", () => {
  const zahlen = { meldungen: 3, vorschlaege: 1, feedback: 0, pruefungen: 2 };
  const ich = { ...fachAdmin, faecher: fachAdmin.faecher.map((f) => ({ ...f, zahlen })) };
  assert.deepEqual(offeneZeilen(ich, null), [
    { zahl: 4, text: "neue Rückmeldungen", ziel: { fach: "physik" }, faecher: [{ fach: "physik", zahl: 4 }] },
    { zahl: 2, text: "Prüfungen mit Problem", ziel: { fach: "physik" }, faecher: [{ fach: "physik", zahl: 2 }] },
  ]);
  const admin = { ...ich, plattformAdmin: true };
  const zeilen = offeneZeilen(admin, { konten: 12, klassenleitung: 2, rollen: 1, vollstaendig: true });
  assert.deepEqual(zeilen.map((z) => [z.zahl, z.text]), [[12, "offene Fälle in Konten"], [2, "Anträge auf Klassenleitung"], [1, "Freigabe wartet in Rollen"], [8, "neue Rückmeldungen"], [4, "Prüfungen mit Problem"]]);
  assert.deepEqual(zeilen[1]!.ziel, { seite: "klassenleitung" });
  assert.deepEqual(zeilen[3]!.faecher, [{ fach: "mathe", zahl: 4 }, { fach: "physik", zahl: 4 }]);
  assert.deepEqual(offeneZeilen(lehrkraft, { konten: 0, klassenleitung: 0, rollen: 0, vollstaendig: true }), []);
  assert.doesNotMatch(seite(lehrkraft), />Offen</);
  assert.match(seite(ich), /neue Rückmeldungen/);
  assert.match(seite(admin), /href="#\/fach\/mathe">Mathe 4</);
});

test("Fach-Teil: „Zu bearbeiten“ und „Einrichten“, ohne Offenes ein graues „keine“, Name des Fachs nur einmal als Überschrift", () => {
  const mit = (n: number): VerwaltungIch => ({ ...fachAdmin, faecher: fachAdmin.faecher.map((f) => ({ ...f, zahlen: { meldungen: n, vorschlaege: 0, feedback: 0, pruefungen: 0 } })) });
  const html = seite(mit(2), "#/fach/physik");
  assert.match(html, /Zu bearbeiten.*2 neu.*Einrichten/);
  assert.equal(html.match(/<h[12][^>]*>Physik<\/h[12]>/g)?.length, 1);
  assert.equal(html.match(/>keine</g)?.length, 3);
  assert.equal(seite(mit(0), "#/fach/physik").match(/>keine</g)?.length, 4);
  // ohne Admin-Recht im Fach: kurze Kachel ohne Links
  const ohne = renderToStaticMarkup(createElement(FachKachel, { f: { ...fachAdmin.faecher[0]!, zahlen: { meldungen: 2, vorschlaege: 0, feedback: 0, pruefungen: 1 } }, plattformAdmin: true }));
  assert.match(ohne, /Kein Zugriff, Rolle Fach-Admin nötig.*3 offen/);
  assert.doesNotMatch(ohne, /<a /);
});

test("Fach-Verwaltung neben der Verwaltung an der Wurzel: Texte nennen dieses Fach, ohne sie bleibt alles wie vorher", () => {
  const { angaben } = fachReiter<"schule" | "meldungen" | "anmeldung">(["schule", "meldungen", "anmeldung"]);
  const neu = angabenNebenVerwaltung(angaben);
  assert.equal(neu.schule.label, "Zahlen dieses Fachs");
  assert.equal(neu.anmeldung.text, "Anmeldeanbieter und Adressen für Anmeldecodes dieses Fachs");
  // Der Überblick der Anmeldung steht nur Plattform-Admins offen, deshalb führt der Link „Alle Fächer“ nur sie dorthin
  assert.equal(neu.anmeldung.link, undefined);
  assert.deepEqual(angabenNebenVerwaltung(angaben, true).anmeldung.link, { label: "Alle Fächer", href: "/verwaltung/#/einstellungen/anmeldung" });
  assert.equal(angaben.anmeldung.link, undefined);
  assert.equal(neu.meldungen, angaben.meldungen);
  assert.equal(angaben.schule.label, "Schulüberblick");
  assert.deepEqual(Object.keys(neu), Object.keys(angaben));
});

test("Mein Zugang: Plattform-Admins lesen kein „nein“ bei Rechten, die sie durch die Rolle haben", () => {
  const html = seite({ ...lehrkraft, plattformAdmin: true, menue: ["klassenleitung", "mein-zugang"] }, "#/mein-zugang");
  assert.equal(html.match(/ja, als Plattform-Admin/g)?.length, 2);
  assert.doesNotMatch(html, /Diese Rechte vergibt/);
  assert.match(seite({ ...lehrkraft, klassenleitungen: ["g"] }, "#/mein-zugang"), /Diese Rechte vergibt ein Plattform-Admin/);
  // nur Rechte, die es gibt; ohne Rechte ein Satz und wen man fragt
  assert.deepEqual(eigeneRechte({ ...lehrkraft, klassenleitungen: ["g"] }), [["Klassenleitung", "1 Klasse"]]);
  assert.match(seite(lehrkraft, "#/mein-zugang"), /Keine Sonderrechte\..*Fragen Sie die Schulleitung/);
});

test("Mein Zugang: Lehrkräfte ohne Klassenleitung kommen direkt zum Antrag in „Mein Konto“ eines Fachs, in dem sie Lehrkraft sind (nur mit den Übersichten)", async () => {
  assert.doesNotMatch(seite(lehrkraft, "#/mein-zugang"), /Leiten Sie eine Klasse/, "ohne den Schalter gibt es den Antrag nicht");
  const { configLaden } = await import("../../../src/api-basis.ts");
  const altesFetch = globalThis.fetch;
  const laden = async (kontoUebersicht: boolean) => { globalThis.fetch = (async () => Response.json({ kontoUebersicht })) as typeof fetch; try { await configLaden(); } finally { globalThis.fetch = altesFetch; } };
  await laden(true);
  try {
    const nurPhysik = { ...lehrkraft, faecher: lehrkraft.faecher.map((f) => ({ ...f, lehrkraft: f.fach === "physik" })) };
    assert.match(seite(nurPhysik, "#/mein-zugang"), /Leiten Sie eine Klasse\? Beantragen Sie die Klassenleitung in <a href="\/physik\/#\/konto">„Mein Konto“<\/a>\./);
    const ohneSatz: VerwaltungIch[] = [{ ...lehrkraft, plattformAdmin: true }, { ...lehrkraft, klassenleitungen: ["g"] }, { ...lehrkraft, antragOffen: true }, { ...lehrkraft, faecher: lehrkraft.faecher.map((f) => ({ ...f, lehrkraft: false })) }];
    for (const ich of ohneSatz) assert.doesNotMatch(seite(ich, "#/mein-zugang"), /Leiten Sie eine Klasse/);
  } finally { await laden(false); }
});

test("Klassenleitung: Das Ende steht als 30.9. da, auch wenn es in Ortszeit schon der 1.10. ist", () => {
  assert.equal(endeText("2027-09-30T23:59:59.999Z"), "30.09.2027");
  assert.equal(endeText(null), "");
});

test("Schulkalender der Verwaltung: kommende Ferien dieses und des nächsten Schuljahres, sonst alle", () => {
  const f = (from: string, to: string) => ({ from, to });
  const alle = [f("2025-07-03", "2025-08-13"), f("2026-10-12", "2026-10-24"), f("2026-12-23", "2027-01-09"), f("2027-07-22", "2027-09-01"), f("2028-01-31", "2028-02-01"), f("2028-10-23", "2028-11-04")];
  assert.deepEqual(nachSchuljahren(alle, "2026-12-30").map(([j, r]) => [j, r.length]), [[2026, 2], [2027, 1]]);
  assert.equal(nachSchuljahren(alle, null).reduce((n, [, r]) => n + r.length, 0), alle.length);
});

test("Schulkalender: gleichnamige einzelne Tage stehen in einer Zeile, mehrtägige Ferien nie", () => {
  const z = (id: number, name: string, from: string, to = from) => ({ id, name, from, to }) as unknown as Parameters<typeof zusammengefasst>[0][number];
  assert.deepEqual(
    zusammengefasst([z(1, "osterferien", "2027-03-22", "2027-04-03"), z(2, "Schulfreier Tag", "2027-05-07"), z(3, "Schulfreier Tag", "2027-05-18")]).map((r) => [r.name, r.zeitraeume.length]),
    [["Osterferien", 1], ["Schulfreie Tage", 2]],
  );
});

test("Einstellungen: der Schulname steht unter „Anmeldung“, die alte Adresse des Reiters „Schule“ führt dorthin", () => {
  const d = { plattformAdmin: true, schulname: { wert: null }, ferien: {}, anmeldung: {} } as unknown as Parameters<typeof einstellungsTeile>[0];
  assert.deepEqual(einstellungsTeile(d), ["kalender", "mitteilungen", "email", "anmeldung", "betrieb"]);
  assert.deepEqual(verwaltungsZiel("#/einstellungen/schule"), { art: "einstellungen", teil: "anmeldung" });
});

test("Ein Fach antwortet nicht: Hinweis über „Offen“ und in den Zeilen, gleicher Hinweis in „Mein Zugang“ und im Fach-Teil", () => {
  const zahlen = { meldungen: 3, vorschlaege: 0, feedback: 0, pruefungen: 0 };
  const aus: VerwaltungIch = { ...fachAdmin, plattformAdmin: true, faecher: [{ ...fachAdmin.faecher[0]!, admin: true, zahlen }, { ...fachAdmin.faecher[1]!, status: "nicht-erreichbar" }] };
  assert.deepEqual(offeneZeilen(aus, null), [{ zahl: 3, text: "neue Rückmeldungen", ziel: { fach: "mathe" }, faecher: [{ fach: "mathe", zahl: 3 }], fehlt: ["physik"] }]);
  const html = seite(aus);
  assert.match(html, /Physik ist gerade nicht erreichbar\.<\/strong> Die Zahlen unten enthalten Physik nicht\..*>Offen</);
  assert.match(html, /Physik: nicht erreichbar/);
  for (const ort of ["#/mein-zugang", "#/fach"]) assert.match(seite(aus, ort), /vw-ausfall.*Physik ist gerade nicht erreichbar/, ort);
  assert.doesNotMatch(seite({ ...aus, faecher: [aus.faecher[0]!] }), /nicht erreichbar/);
});

test("Startseite: Satz zur Rolle für alle, Plattform-Admins bekommen die Bereiche als kurze Reihe ohne Beschreibungen", () => {
  const admin: VerwaltungIch = { ...lehrkraft, plattformAdmin: true, menue: ["konten", "klassenleitung", "uebersicht", "fach", "schuljahr", "einstellungen", "mein-zugang", "version"] };
  assert.match(seite(admin), /Angemeldet als Plattform-Admin/);
  assert.doesNotMatch(seite(admin), new RegExp(MENUE_TEXT.konten.text));
  assert.equal(rollenSatz(fachAdmin), "Angemeldet als Fach-Admin. Sie sehen hier den Teil für Ihr Fach Physik.");
  assert.equal(rollenSatz({ ...lehrkraft, klassenleitungen: ["g"] }), "Angemeldet als Klassenlehrkraft.");
  assert.equal(rollenSatz({ ...lehrkraft, schulzahlen: true }), "Angemeldet als Lehrkraft mit Einblick in die Zahlen der Schule.");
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
  for (const ort of ["#/uebersicht", "#/mein-zugang"]) assert.match(seite(offen, ort), /<a href="\/mathe\/#\/konto">„Mein Konto“<\/a>/, ort);
});

test("Einstellungen in „Mein Konto“: Kinder in Du-Form, Lehrkräfte ohne Du, keine Gedankenstriche", () => {
  const alle = (student: boolean) => { const t = einstellungenTexte(student); return [t.einleitung, t.offen, t.ohneKonto("Musik")]; };
  for (const t of alle(true)) assert.match(t, /\bdu\b|stellst du/i);
  for (const t of alle(false)) assert.doesNotMatch(t, /\b(du|dir|dich|dein\w*)\b/i);
  for (const t of [...alle(true), ...alle(false)]) assert.doesNotMatch(t, /[–—]/);
});
