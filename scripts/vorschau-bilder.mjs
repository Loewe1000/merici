// Screenshots der neuen Seiten der einheitlichen Anmeldung aus der lokalen Vorschau (scripts/vorschau-konto.sh start), mit erfundenen Daten.
//   node scripts/vorschau-bilder.mjs --ziel <ordner> [--satz verwaltung|anmeldung|abmelden|druck|alle] [--nur <muster>] [--breiten 1280,1024,768]
// Sätze: „verwaltung“ (Standard: Verwaltung an der Wurzel und was sich dafür in den Fächern, der Startseite und „Mein Konto“ ändert) und
// „anmeldung“ (Anmeldeseiten, Anmeldecodes, Mitteilungen); --satz alle nimmt beide. „abmelden“ ist der Teil von „verwaltung“ zum Abmelden nach
// Inaktivität (Paket 19) allein, „druck“ der Teil mit einem PDF vom Server (`pdf`).
// Je Rolle (personen.json der Vorschau, dazu abgemeldet) wird neu angemeldet (ohne Passwort, über den Steuer-Port der Vorschau), dann entstehen
// ganzseitige PNGs in 1280 (Laptop), 1024 (iPad quer) und 768 (iPad hoch), ohne --breiten die Seiten der Kinder (Rolle „kind“ oder `schmal`) dazu in
// 390 (Telefon). `server` wählt einen der Vergleiche der Vorschau: „ausfall“ (Physik
// antwortet nicht) oder „einzel“ (Mathe als Einzel-Container ohne Konto-Schalter).
// Druckansichten (`druck`) kommen als PDF (A4 quer, mit `druck: "hoch"` A4 hoch; eine eigene @page-Größe der Seite gilt wie im Browser) und als PNG
// (Druckmedium), mit „hoch“ oder `druckSchritt` nach `schritt`. Hochformat zusätzlich je Druckseite in Graustufen (pdftoppm, wenn vorhanden).
// `pdf` (Gesprächsbögen, Elternabend, Kind, Klasse, Schule, Schuljahr) klickt nach `schritt` auf den Druckknopf der Seite und sichert das PDF, das der
// Server setzt (Typst), dazu jede Seite in Farbe und in Graustufen; `pdf: /…/` wählt den Knopf. Nachgestellte Antworten kennt der Server nicht, solche
// Bilder haben kein PDF. `seitenzahl` prüft die Zahl der Druckseiten. `erwartet` nennt einen gewollten Zustand („kein-zugriff“, „rechnet“): Er gilt nicht als Fehler, sein
// Fehlen schon. `antworten` ersetzt Antworten des Servers, als Objekt oder als Funktion der Route. Am Ende steht index.md im Zielordner.
// Abmelden nach Inaktivität (Paket 19): Die Frist ist echt, der Steuer-Port der Vorschau kürzt nur die verbleibende Zeit (`bald`); vor jeder Seite gilt
// wieder die volle Frist. Nach einem abgelaufenen Bild (`erwartet: "abgelaufen"`) meldet sich die Rolle neu an. `zeigt` nennt Text, der im Bild stehen muss.
// Seiten mit `schritt` öffnen vorher etwas (Reiter, Hauptmenü, Dialog Anmeldecodes); `ansicht` nimmt nur den sichtbaren Bereich (Menü, Dialog),
// `hoehe` setzt dafür die Fensterhöhe, `element` nimmt nur einen Bereich der Seite, `ua` lädt die Seite als anderes Gerät (iPad in Safari).
// `druckkarte` holt die Karten der Anmeldecodes als PDF vom Server (Typst) und legt die erste Seite als PNG daneben (sips).
// Achtung: „klasse-codes-ausstellen“ und „klasse-codes-zurueckgezogen“ ändern die Daten der Vorschau (Codes ausstellen und zurückziehen).
// Playwright liegt nicht im Repo: es wird aus einem vorhandenen Ordner geladen (PLAYWRIGHT_MODUL, sonst das erste in einem Repo unter ~/Documents/GitHub mit geladenem Browser),
// die Browser kommen aus ~/Library/Caches/ms-playwright. Nur Zugriffe auf 127.0.0.1 und localhost.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const argumente = process.argv.slice(2);
const wert = (name) => { const i = argumente.indexOf(name); return i >= 0 ? argumente[i + 1] : undefined; };
const ziel = wert("--ziel");
if (!ziel) { console.error("Aufruf: node scripts/vorschau-bilder.mjs --ziel <ordner> [--satz verwaltung|anmeldung|abmelden|druck|alle] [--nur <muster>] [--breiten 1280,1024,768]"); process.exit(2); }
const nur = wert("--nur") ? new RegExp(wert("--nur"), "i") : null;
const satz = wert("--satz") ?? "verwaltung";
const BREITEN = (wert("--breiten") ?? "1280,1024,768").split(",").map(Number).filter(Boolean);
const SCHMAL = 390;
/** Kinder üben auch am Telefon: ihre Seiten zusätzlich schmal, außer die Breiten sind vorgegeben */
const breitenVon = (s) => (!wert("--breiten") && (s.rolle === "kind" || s.schmal) ? [...BREITEN, SCHMAL] : BREITEN);
const HOEHEN = { 1280: 800, 1024: 768, 768: 1024, 390: 844 };
const MAX_HOEHE = 9000;
const BREITEN_NAMEN = { 1280: "Laptop", 1024: "iPad quer", 768: "iPad hoch", 390: "Telefon, nur Seiten der Kinder" };

const ordner = path.resolve(process.env.VORSCHAU_ORDNER?.trim() || path.join(os.tmpdir(), "merici-vorschau-konto"));
const bereitDatei = path.join(ordner, "bereit.json");
if (!fs.existsSync(bereitDatei)) { console.error(`Die Vorschau läuft nicht (${bereitDatei} fehlt). Zuerst: scripts/vorschau-konto.sh start`); process.exit(1); }
const bereit = JSON.parse(fs.readFileSync(bereitDatei, "utf8"));
const personen = JSON.parse(fs.readFileSync(path.join(ordner, "personen.json"), "utf8"));

const require = createRequire(import.meta.url);
/** vorhandenes Playwright in einem Nachbar-Repo (<repo>/node_modules oder eine Ebene tiefer), dessen Browser schon geladen ist */
const nachbarPlaywright = () => {
  const wurzel = path.join(os.homedir(), "Documents/GitHub");
  const ordnerIn = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules").map((e) => path.join(d, e.name)); } catch { return []; } };
  const repos = ordnerIn(wurzel);
  return [...repos, ...repos.flatMap(ordnerIn)].map((d) => path.join(d, "node_modules/playwright"))
    .find((d) => { try { return fs.existsSync(require(d).chromium.executablePath()); } catch { return false; } });
};
const playwrightPfad = process.env.PLAYWRIGHT_MODUL?.trim() || nachbarPlaywright();
if (!playwrightPfad) { console.error("Playwright nicht gefunden. PLAYWRIGHT_MODUL=<ordner>/node_modules/playwright angeben."); process.exit(1); }
const { chromium } = require(playwrightPfad);

const ADRESSEN = { haupt: bereit.adresse, ausfall: bereit.ausfall, einzel: bereit.einzel }; // http://localhost:<port>
/** Adresse des gerade fotografierten Servers (je Gruppe aus Server und Rolle) */
let ADRESSE = ADRESSEN.haupt;
const enc = encodeURIComponent;
const klasseVorschau = personen.klasseVorschau; // Klasse7c
const klasseKey = (name) => personen.klassen.find((k) => k.name === name).key;
const hash = (teil) => `/mathe/#${teil}`;

// ---------------------------------------------------------------------------------------------------------------------------------
// Seiten: id, Rolle, Adresse, Beschreibung, optional ein Schritt vor dem Bild (Reiter öffnen) und Druck

const wartenAufReiter = (name) => async (seite) => { await seite.getByRole("tab", { name }).first().click(); await seite.waitForTimeout(500); };
/** Hauptmenü (Avatar oben rechts) öffnen */
const menueOeffnen = async (seite) => { await seite.locator(".user-menu .pop-button").first().click(); await seite.locator(".user-menu .pop").first().waitFor(); await seite.waitForTimeout(300); };
/** Hauptmenü öffnen und einen Eintrag wählen (Dialog) */
const menueEintrag = (name) => async (seite) => {
  await menueOeffnen(seite);
  await seite.locator(".user-menu .pop").getByText(name, { exact: true }).first().click();
  await seite.getByRole("dialog").first().waitFor();
  await ruhe(seite);
};
/** Klasse → Einstellungen → „Anmeldecodes …“ */
const codesOeffnen = async (seite) => {
  await seite.getByRole("button", { name: /Anmeldecodes/ }).first().click();
  await seite.locator(".lc-list").first().waitFor({ timeout: 15000 });
  await seite.waitForTimeout(400);
};
/** Eintrag eines Kindes in der Liste der Anmeldecodes */
const codeZeile = (seite, name) => seite.locator(".lc-item").filter({ has: seite.locator(".lc-name", { hasText: name }) }).first();
/** Kinder, denen die Bilder selbst einen Code ausstellen (beim ersten Mal aus der Liste gewählt: ohne Code, mit Konto) */
let ausgestellt = null;
const codesAusstellen = async (seite) => {
  await codesOeffnen(seite);
  // keine Vorauswahl der Gültigkeit: „Bis Schuljahresende“ (für alle Fächer) wählen, erst dann zeigt die Liste, wer noch keinen solchen Code bekommen kann
  await seite.locator(".lc-vorgabe").filter({ hasText: "Bis Schuljahresende" }).first().click();
  if (!ausgestellt) {
    const zeilen = await seite.locator(".lc-item").evaluateAll((li) => li.map((e) => ({ name: e.querySelector(".lc-name")?.textContent ?? "", offen: !!e.querySelector(".lc-open-actions"), text: e.textContent ?? "" })));
    ausgestellt = zeilen.filter((z) => !z.offen && !/erst nach der ersten Anmeldung/.test(z.text) && !personen.klasseVorschau.codeKinder?.includes(z.name)).slice(1, 3).map((z) => z.name);
  }
  for (const name of ausgestellt) await codeZeile(seite, name).locator("input[type=checkbox]").check();
  await seite.getByRole("button", { name: /Codes? erzeugen/ }).click();
  await seite.locator(".lc-table").first().waitFor({ timeout: 15000 });
  await seite.waitForTimeout(400);
};
const codeKind = () => personen.klasseVorschau.codeKinder?.[0] ?? "";
/** Verwaltung, Konten: Personenliste nach dem Kind mit zwei Codes filtern */
const personSuchen = async (seite) => {
  await seite.locator(".ka-reiter").getByRole("tab", { name: /^Personen/ }).first().click();
  await seite.locator("section[aria-labelledby=ka-personen] input[type=search]").first().waitFor({ timeout: 15000 });
  await seite.locator("section[aria-labelledby=ka-personen] input[type=search]").first().fill(codeKind());
  await seite.waitForTimeout(1200);
  await ruhe(seite);
};
// iPad in Safari (nicht vom Home-Bildschirm): ohne Push, damit die Startseite den Hinweis zum Installieren zeigt
const IPAD = () => {
  Object.defineProperty(Navigator.prototype, "userAgent", { get: () => "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" });
  Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 5 });
  delete window.PushManager;
};
const matheKlasse = (teil) => hash(`/lehrkraft/klasse/${enc(personen.klasseVorschau.matheId ?? "")}/${teil}`);

/** Adresse in der Verwaltung an der Wurzel */
const vw = (teil = "/") => `/verwaltung/#${teil}`;
const klasseIn = (key) => vw(`/uebersicht/klasse/${enc(key)}`);
/** Reiter im Bereich „Konten“ öffnen */
const kontenReiter = (name) => async (seite) => { await seite.locator(".ka-reiter").getByRole("tab", { name }).first().click(); await ruhe(seite); };
/** Verwaltung, Rollen: Dialog einer Zelle */
const rollenDialog = (person, fach) => async (seite) => {
  await seite.getByRole("button", { name: `Rollen von ${person} in ${fach} bearbeiten` }).click();
  await seite.getByRole("dialog").first().waitFor();
  await seite.waitForTimeout(300);
};
const knopf = (name) => async (seite) => { await seite.getByRole("button", { name }).first().click(); await ruhe(seite); };
/** Antwort des Ferien-Abrufs (sonst fragt der Server bei OpenHolidays nach, die Vorschau bleibt ohne Netz): erfundene Termine */
const FERIEN_VORSCHAU = {
  "**/api/verwaltung/einstellungen/ferien/vorschau": {
    range: { from: "2026-01-01", to: "2028-12-31" }, fetched: 14, unchanged: 11,
    changes: {
      added: [{ from: "2028-10-23", to: "2028-11-04", name: "Herbstferien" }, { from: "2028-12-27", to: "2028-12-31", name: "Weihnachtsferien" }],
      changed: [{ old: { id: "vorschau", from: "2028-01-31", to: "2028-01-31", name: "Halbjahresferien", source: "builtin", updatedAt: "2026-08-01T00:00:00.000Z" }, new: { from: "2028-01-31", to: "2028-02-01", name: "Halbjahresferien" } }],
      removed: [],
    },
  },
};
const SCHLUESSEL_NAME = "Vorschau";
const schluesselAnlegen = async (seite) => {
  await seite.locator(".mcp-form input[maxlength='60']").fill(SCHLUESSEL_NAME);
  await knopf("Schlüssel erstellen")(seite);
  await seite.locator(".mcp-created").waitFor();
};
/** angelegten Schlüssel wieder widerrufen (höchstens 5 je Person, sonst scheiterte ein zweiter Lauf) */
const schluesselWeg = (seite) => seite.evaluate(async (name) => {
  const liste = await (await fetch("/api/verwaltung/mcp/schluessel")).json();
  for (const s of liste.schluessel.filter((x) => x.name === name)) await fetch(`/api/verwaltung/mcp/schluessel/${s.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" } });
}, SCHLUESSEL_NAME);
/** Einstellungen im Fach (Kind oder Lehrkraft), auf Wunsch mit anderem Reiter */
const fachEinstellungen = (reiter, eintrag = "Einstellungen") => async (seite) => {
  await menueEintrag(eintrag)(seite);
  if (reiter) { await seite.locator(".padset-tabs").getByRole("tab", { name: reiter }).click(); await seite.waitForTimeout(300); }
};
const leitung = personen.klasseLeitung;

/** Gesprächsbögen (Paket 18): Auswahl, ein Bogen, bearbeiteter Bogen, mehrere Bögen und die Sonderfälle, je Rolle mit ihrer Klasse */
const bogenIn = (key, schluessel) => vw(`/uebersicht/bogen/${enc(key)}${schluessel ? `/${enc(schluessel)}` : ""}`);
// Wartezeit mit Reserve: 20 Ansichten je Minute und Person, darüber wartet die Seite bis zu 60 Sekunden von selbst
const bogenDa = async (seite) => {
  await seite.locator(".gb-mitte .gb-blatt").waitFor({ timeout: 90000 });
  await seite.waitForFunction(() => !document.querySelector("#gb-sperre"), null, { timeout: 60000 });
  await seite.waitForTimeout(300);
};
const alleBloecke = async (seite) => { for (const name of ["Das sagt das Kind", "Unterschriften"]) await seite.getByLabel(name, { exact: true }).check(); };
const bogenAlleBloecke = async (seite) => { await bogenDa(seite); await alleBloecke(seite); await seite.waitForTimeout(300); };
const bogenAnpassen = async (seite) => {
  await bogenDa(seite);
  await seite.getByLabel("Datum des Gesprächs").fill("20.01.2027");
  await alleBloecke(seite);
  // ein Thema entfernen, eines ändern, ein eigenes ergänzen
  const weg = seite.locator(".gb-mitte .gb-weg");
  if (await weg.count() > 1) await weg.last().click();
  const thema = seite.locator(".gb-mitte .gb-thema textarea").first();
  if (await thema.count()) await thema.fill("Rechnet sicher im Kopf und erklärt den eigenen Weg");
  const neu = seite.locator(".gb-mitte .gb-neu:not([aria-disabled])").last();
  if (await neu.count()) { await neu.click(); await seite.keyboard.type("Aufgaben in Ruhe zu Ende lesen"); }
  await seite.locator(".gb-textfeld textarea").nth(0).fill("Arbeitet in der Gruppe gern mit und fragt nach, wenn etwas unklar ist.");
  await seite.locator(".gb-textfeld textarea").nth(1).fill("Jeden Montag eine Übung in Mathe.\nIm Februar sprechen wir noch einmal.");
  await seite.waitForTimeout(300);
};
/** Alle Blöcke und lange Texte (Bemerkung und Vereinbarungen nahe an der Grenze von 500 Zeichen und 5 Zeilen, je Fach und Block ein langes eigenes Thema) */
const bogenLang = async (seite) => {
  await bogenAlleBloecke(seite);
  await seite.getByLabel("Datum des Gesprächs").fill("20.01.2027");
  const neu = seite.locator(".gb-mitte .gb-neu");
  for (let i = 0; i < await neu.count(); i++) {
    if (await neu.nth(i).getAttribute("aria-disabled")) continue;
    await neu.nth(i).click();
    await seite.keyboard.type("Bei längeren Aufgaben zuerst die Angaben ordnen und dann den Rechenweg planen");
  }
  await seite.locator(".gb-textfeld textarea").nth(0).fill("Arbeitet in der Gruppe gern mit, hört anderen zu und fragt nach, wenn etwas unklar ist. Erklärt den eigenen Weg an der Tafel in ganzen Sätzen.\nBei neuen Themen hilft ein Beispiel aus dem Alltag, danach gelingen die ersten Aufgaben meist allein.\nIn den letzten Wochen war die Mappe vollständig, Überschriften und Datum stehen auf jedem Blatt. In Partnerarbeit verteilt das Kind die Aufgaben und achtet auf die Zeit. Für längere Texte braucht es manchmal eine ruhige Ecke.");
  await seite.locator(".gb-textfeld textarea").nth(1).fill("Jeden Montag und jeden Donnerstag eine kurze Übung in Mathe, am besten vor dem Abendessen und ohne Handy auf dem Tisch.\nBei Fragen schreibt das Kind sie auf einen Zettel und bringt ihn in die nächste Stunde mit.\nDie Eltern schauen am Wochenende gemeinsam mit dem Kind in den Wochenplan.\nDie Lehrkraft gibt nach vier Wochen eine kurze Rückmeldung.\nIm Februar sprechen wir noch einmal darüber, was geholfen hat und was sich ändern soll.");
  await seite.waitForTimeout(300);
};
/** Geänderter Bogen, dann ein Klick auf den Weg zurück zur Klasse: Rückfrage vor dem Verlassen */
const bogenVerlassen = async (seite) => {
  await bogenAnpassen(seite);
  await seite.locator(".crumbs a").last().click();
  await seite.getByRole("dialog").first().waitFor();
  await seite.waitForTimeout(300);
};
const kinderAnkreuzen = (n) => async (seite) => {
  await seite.locator(".gb-kinder input").first().waitFor({ timeout: 90000 });
  for (let i = 0; i < n; i++) await seite.locator(".gb-kinder input").nth(i).check();
};
/** Drei Kinder auswählen, Bögen laden, zum zweiten blättern (das PDF aller drei holt `pdf`) */
const bogenMehrere = async (seite) => {
  await kinderAnkreuzen(3)(seite);
  await seite.getByRole("button", { name: /Bögen vorbereiten/ }).click();
  await bogenDa(seite);
  // breit steht die Liste der Kinder da, schmal „Weiter“
  const weiter = seite.getByRole("button", { name: "Weiter", exact: true });
  await (await weiter.isVisible() ? weiter : seite.locator(".gb-liste button").nth(1)).click();
  await seite.waitForTimeout(300);
};
/**
 * Ein Fach „rechnet noch“: die echte Antwort, in der das Fach noch keine Zahlen liefert. Nachfragen der Seite bekommen dieselbe Antwort (der Server zählte sie
 * sonst als neue Ansichten).
 */
const rechnetNoch = (fach) => {
  let letzte = null;
  return async (route) => {
    if (letzte && route.request().url().includes("nachfrage=1")) return route.fulfill({ json: letzte });
    const echt = await route.fetch();
    if (!echt.ok()) return route.fulfill({ response: echt });
    const d = await echt.json();
    d.faecher = d.faecher.map((f) => (f.fach === fach ? { fach, status: "wird-gerechnet" } : f));
    for (const b of d.boegen ?? []) {
      b.faecher = b.faecher.filter((f) => f.fach !== fach);
      for (const w of b.verlauf) delete w.tage[fach];
      b.ohneDaten = false;
    }
    if (d.uebung) d.uebung = d.uebung.filter((u) => u.fach !== fach);
    letzte = d;
    return route.fulfill({ json: d });
  };
};
const BOGEN_API = "**/api/verwaltung/uebersicht/bogen*";
const sperreDa = (blatt, sperre) => async (seite) => { await seite.locator(blatt).waitFor({ timeout: 90000 }); await seite.locator(sperre).waitFor(); await seite.waitForTimeout(300); };
/** Ein Kind mit genau so vielen Fächern öffnen (die Schlüssel wechseln je Vorschau): einmal alle Bögen der Klasse laden, dann den Bogen dieses Kindes */
const kindMitFaechern = {};
const bogenMitFaechern = (anzahl, danach = bogenDa) => async (seite) => {
  if (!kindMitFaechern[anzahl]) {
    const felder = seite.locator(".gb-kinder input");
    await felder.first().waitFor({ timeout: 90000 });
    await kinderAnkreuzen(await felder.count())(seite);
    const antwort = seite.waitForResponse((r) => r.ok() && r.request().method() === "POST" && new URL(r.url()).pathname.endsWith("/uebersicht/bogen"), { timeout: 90000 });
    await seite.getByRole("button", { name: /Bögen vorbereiten/ }).click();
    for (const b of (await (await antwort).json()).boegen) if (!b.ohneDaten) kindMitFaechern[b.faecher.length] ??= b.schluessel;
    if (!kindMitFaechern[anzahl]) throw new Error(`kein Kind mit ${anzahl} Fächern`);
  }
  await seite.goto("about:blank");
  await seite.goto(`${ADRESSE}${bogenIn(leitung.key, kindMitFaechern[anzahl])}`, { waitUntil: "load" });
  await danach(seite);
};
const boegenVorbereiten = (n) => async (seite) => { await kinderAnkreuzen(n)(seite); await seite.getByRole("button", { name: /Bögen vorbereiten/ }).click(); await bogenDa(seite); };
const BOEGEN = [["klassenleitung", leitung, leitung.kind], ["admin", klasseVorschau, personen.kindMitKonto]].flatMap(([rolle, klasse, kind]) => [
  { id: "bogen-auswahl", rolle, pfad: bogenIn(klasse.key), seite: "18 Gesprächsbögen, Auswahl der Kinder (leer)" },
  { id: "bogen-auswahl-gewaehlt", rolle, pfad: bogenIn(klasse.key), seite: "18 Gesprächsbögen, fünf Kinder gewählt", schritt: kinderAnkreuzen(5) },
  { id: "bogen-kind", rolle, pfad: bogenIn(klasse.key, kind), seite: "18 Gesprächsbogen eines Kindes, unverändert", schritt: bogenDa, pdf: true, seitenzahl: 1 },
  { id: "bogen-bearbeitet", rolle, pfad: bogenIn(klasse.key, kind), seite: "18 Gesprächsbogen, bearbeitet (Thema entfernt, Texte ausgefüllt)", schritt: bogenAnpassen, pdf: true, seitenzahl: 1 },
  { id: "bogen-mehrere", rolle, pfad: bogenIn(klasse.key), seite: "18 Gesprächsbögen für drei Kinder, zweiter Bogen", schritt: bogenMehrere, pdf: /^Alle \d+ Bögen drucken/, seitenzahl: 3 },
  ...(klasse.ohneVerknuepfung ? [{ id: "bogen-nicht-verknuepft", rolle, pfad: bogenIn(klasse.key, klasse.ohneVerknuepfung), seite: "18 Gesprächsbogen eines nicht verknüpften Kindes", schritt: bogenDa, pdf: true, seitenzahl: 1 }] : []),
  // das Kind ohne Daten gibt es nur in Klasse 7a (Plattform-Admins sehen alle Klassen)
  { id: "bogen-ohne-daten", rolle, pfad: bogenIn(leitung.key, leitung.ohneDaten), seite: "18 Gesprächsbogen eines Kindes ohne Daten", schritt: bogenDa, pdf: true, seitenzahl: 1 },
  { id: "bogen-ausfall", server: "ausfall", rolle, pfad: bogenIn(klasse.key, kind), seite: "18 Gesprächsbogen, Physik nicht erreichbar", schritt: bogenDa, pdf: true, seitenzahl: 1 },
]).concat([
  { id: "bogen-alle-bloecke", rolle: "klassenleitung", pfad: bogenIn(leitung.key, leitung.kind), seite: "18 Gesprächsbogen, alle Blöcke an, sonst unverändert", schritt: bogenAlleBloecke, pdf: true },
  { id: "bogen-lang", rolle: "klassenleitung", pfad: bogenIn(leitung.key, leitung.kind), seite: "18 Gesprächsbogen, alle Blöcke und lange Texte", schritt: bogenLang, pdf: true },
  ...[2, 3, 4].map((n) => ({ id: `bogen-${n}-faecher`, rolle: "klassenleitung", pfad: bogenIn(leitung.key), seite: `18 Gesprächsbogen eines Kindes mit ${n} Fächern, unverändert`, schritt: bogenMitFaechern(n), pdf: true, seitenzahl: 1 })),
  { id: "bogen-4-faecher-lang", rolle: "klassenleitung", pfad: bogenIn(leitung.key), seite: "18 Gesprächsbogen mit 4 Fächern, alle Blöcke und lange Texte", schritt: bogenMitFaechern(4, (seite) => bogenLang(seite)), pdf: true },
  { id: "bogen-28-kinder", rolle: "klassenleitung", pfad: bogenIn(leitung.key), seite: "18 Gesprächsbögen für 28 Kinder", schritt: boegenVorbereiten(28), pdf: /^Alle \d+ Bögen drucken/, seitenzahl: 28 },
  { id: "bogen-verlassen", rolle: "klassenleitung", pfad: bogenIn(leitung.key, leitung.kind), seite: "18 Gesprächsbogen, Rückfrage vor dem Verlassen mit Änderungen", schritt: bogenVerlassen, ansicht: true },
  { id: "bogen-rechnet", rolle: "admin", pfad: bogenIn(klasseVorschau.key, personen.kindMitKonto), seite: "18 Gesprächsbogen, Informatik rechnet noch (nachgestellt)", antworten: () => ({ [BOGEN_API]: rechnetNoch("informatik") }), schritt: sperreDa(".gb-mitte .gb-blatt", "#gb-sperre"), erwartet: "rechnet" },
]);

/** Klassenblatt für den Elternabend (Paket 18): Vorschau, bearbeitet, mit ausgefallenem und mit rechnendem Fach, ein Fach, zu wenige Kinder */
const elternabendDa = async (seite) => {
  await seite.locator(".gb-mitte .ea-blatt").waitFor({ timeout: 90000 });
  await seite.waitForFunction(() => !document.querySelector("#ea-sperre"), null, { timeout: 60000 });
  await seite.waitForTimeout(300);
};
const elternabendAnpassen = async (seite) => {
  await elternabendDa(seite);
  await seite.getByLabel("Überschrift").fill("Unser erstes Halbjahr");
  await seite.locator(".ea-blatt textarea").fill("Kurze Übungszeiten an mehreren Tagen passen gut in den Alltag.\nFragen Sie gern nach, woran Ihr Kind gerade arbeitet.\nDie Fachlehrkräfte erreichen Sie über die Schule.");
  await seite.waitForTimeout(300);
};
/** Grenzfall für die eine Druckseite: je Fach fünf lange Kapitel, ein ausgefallenes Fach, Elterntext bis zur Grenze */
const langeKapitel = async (route) => {
  const echt = await route.fetch();
  // Fehler des Servers (etwa 429 der Drosselung) unverändert weitergeben, sonst bekäme die Seite sie als Daten
  if (!echt.ok()) return route.fulfill({ response: echt });
  const d = await echt.json();
  for (const f of d.uebung ?? []) f.kapitel = [1, 2, 3, 4, 5].map((n) => `Terme und Gleichungen mit Brüchen und Klammern, Teil ${n}`);
  while (d.uebung?.length && d.uebung.length < 4) d.uebung.push({ ...d.uebung[0], fach: ["mathe", "physik", "informatik", "musik"].find((f) => !d.uebung.some((u) => u.fach === f)) });
  return route.fulfill({ json: d });
};
const elternabendVoll = async (seite) => {
  await elternabendDa(seite);
  await seite.locator(".ea-blatt textarea").fill("Kurze Übungszeiten an mehreren Tagen passen gut in den Alltag.\n".repeat(4) + "Fragen Sie gern nach, woran Ihr Kind gerade arbeitet und was schon gut gelingt. ".repeat(3));
  await seite.waitForTimeout(300);
};
const elternabendIn = (key) => vw(`/uebersicht/elternabend/${enc(key)}`);
const ELTERNABEND = [["klassenleitung", leitung], ["admin", klasseVorschau]].flatMap(([rolle, klasse]) => [
  { id: "elternabend", rolle, pfad: elternabendIn(klasse.key), seite: "18 Blatt für den Elternabend, vier Fächer, unverändert", schritt: elternabendDa, pdf: true, seitenzahl: 1 },
  { id: "elternabend-bearbeitet", rolle, pfad: elternabendIn(klasse.key), seite: "18 Blatt für den Elternabend, bearbeitet", schritt: elternabendAnpassen, pdf: true, seitenzahl: 1 },
  { id: "elternabend-ausfall", server: "ausfall", rolle, pfad: elternabendIn(klasse.key), seite: "18 Blatt für den Elternabend, Physik nicht erreichbar", schritt: elternabendDa, pdf: true, seitenzahl: 1 },
]).concat([
  { id: "elternabend-lang", rolle: "admin", pfad: elternabendIn(klasseVorschau.key), seite: "18 Blatt für den Elternabend, vier Fächer mit fünf langen Kapiteln und vollem Elterntext (nachgestellt)", antworten: () => ({ "**/api/verwaltung/uebersicht/klasse/*/elternabend*": langeKapitel }), schritt: elternabendVoll },
  { id: "elternabend-text-lang", rolle: "admin", pfad: elternabendIn(klasseVorschau.key), seite: "18 Blatt für den Elternabend, vier Fächer und voller Elterntext", schritt: elternabendVoll, pdf: true, seitenzahl: 1 },
  { id: "elternabend-ein-fach", rolle: "admin", pfad: elternabendIn(klasseKey("Klasse5b")), seite: "18 Blatt für den Elternabend, Klasse 5b mit einem Fach", schritt: elternabendDa, pdf: true, seitenzahl: 1 },
  { id: "elternabend-zu-wenige", rolle: "admin", pfad: elternabendIn(klasseKey("Klasse6d")), seite: "18 Blatt für den Elternabend, Klasse 6d mit zu wenigen Kindern", schritt: (seite) => seite.getByText(/zu wenige Kinder/).first().waitFor({ timeout: 90000 }) },
  { id: "elternabend-rechnet", rolle: "admin", pfad: elternabendIn(klasseVorschau.key), seite: "18 Blatt für den Elternabend, Musik rechnet noch (nachgestellt)", antworten: () => ({ "**/api/verwaltung/uebersicht/klasse/*/elternabend*": rechnetNoch("musik") }), schritt: sperreDa(".gb-mitte .ea-blatt", "#ea-sperre"), erwartet: "rechnet" },
]);

/** Gesprächsbögen und Elternabend ohne Recht: fremde Klasse, Schulleitung, Lehrkraft ohne Klassenleitung */
const KEIN_ZUGRIFF = [["klassenleitung", klasseVorschau.key, personen.kindMitKonto, "fremde Klasse"], ["schulleitung", leitung.key, leitung.kind, "Schulleitung"], ["lehrkraft", leitung.key, leitung.kind, "Lehrkraft ohne Klassenleitung"]].flatMap(([rolle, key, kind, wer]) => [
  { id: "kein-zugriff-bogen-auswahl", rolle, pfad: bogenIn(key), seite: `18 Gesprächsbögen ohne Recht, Auswahl (${wer})`, erwartet: "kein-zugriff" },
  { id: "kein-zugriff-bogen", rolle, pfad: bogenIn(key, kind), seite: `18 Gesprächsbogen eines Kindes ohne Recht (${wer})`, erwartet: "kein-zugriff" },
  { id: "kein-zugriff-elternabend", rolle, pfad: elternabendIn(key), seite: `18 Blatt für den Elternabend ohne Recht (${wer})`, erwartet: "kein-zugriff" },
]);

/** Auswahlfeld (kein natives select) mit dieser Beschriftung auf einen Eintrag stellen */
const waehle = async (seite, feld, eintrag) => {
  await seite.locator("label.field").filter({ hasText: feld }).getByRole("combobox").click();
  await seite.getByRole("option", { name: eintrag, exact: true }).click();
  await ruhe(seite);
};
/** Antwort der Seite „Schuljahr“, wenn alles erledigt ist (in der Vorschau sind immer Punkte offen) */
const SCHULJAHR_ERLEDIGT = async (route) => {
  const echt = await route.fetch();
  if (!echt.ok()) return route.fulfill({ response: echt });
  const d = await echt.json();
  d.punkte = d.punkte.map((p) => ({ schluessel: p.schluessel, ...(p.schuljahr ? { schuljahr: p.schuljahr } : {}), stand: "erledigt", zahl: 0 }));
  return route.fulfill({ json: d });
};

/** Den laufenden Anmeldungen bleiben nur noch so viele Sekunden (ohne Zahl: die volle Frist) */
const setzeRest = async (sekunden) => { const r = await fetch(`${bereit.steuer}/rest${sekunden === undefined ? "" : `/${sekunden}`}`); if (!r.ok) throw new Error(`Frist nicht gesetzt (${r.status})`); };
/** Restzeit kürzen und die Seite nachsehen lassen, wie wenn der Tab wieder in den Vordergrund kommt, bis `da` sichtbar ist */
const bald = async (seite, sekunden, da) => {
  await setzeRest(sekunden);
  const ziel = seite.locator(da).first();
  for (let i = 0; i < 40 && !(await ziel.isVisible().catch(() => false)); i++) {
    await seite.evaluate(() => window.dispatchEvent(new Event("focus"))).catch(() => {});
    await seite.waitForTimeout(500);
  }
  await ziel.waitFor({ timeout: 5000 });
  await seite.waitForTimeout(400);
};
const FRAGE = "dialog.leerlauf-frage[open]";
const frageDa = (vorher) => async (seite) => { if (vorher) await vorher(seite); await bald(seite, 106, FRAGE); };
/** Frist ganz verstreichen lassen: Frage erscheint kurz, danach räumt die Seite von selbst */
const abgelaufen = (vorher) => async (seite) => {
  if (vorher) await vorher(seite);
  await bald(seite, 3, FRAGE);
  await seite.locator(FRAGE).waitFor({ state: "detached", timeout: 20000 });
  await seite.getByText(ABGELAUFEN).first().waitFor({ timeout: 20000 });
  await ruhe(seite);
};
const ABGELAUFEN = /(?:wurdest|wurden) abgemeldet|abgemeldet, weil|automatisch abgemeldet|Anmeldung (?:ist|wurde).*beendet/;
const hakenSetzen = async (seite) => { await seite.locator(".geraet-haken input:visible").first().check(); await seite.waitForTimeout(200); };
const hakenDa = async (seite) => { await seite.locator(".geraet-haken:visible").first().waitFor({ timeout: 15000 }); };
const insBild = (seite, ort) => seite.locator(ort).first().evaluate((e) => e.scrollIntoView({ block: "center" }));
/** „Überall abmelden“ anklicken, nur bis zur Rückfrage */
const ueberallFragen = (bereich) => async (seite) => { await seite.locator(bereich).getByText("Überall abmelden", { exact: true }).first().click(); await seite.locator("dialog.leerlauf-ueberall").waitFor({ timeout: 10000 }); await seite.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await seite.waitForTimeout(600); };
/** Text der gemeinsamen Rückfrage (frageUeberall in leerlauf-kern.mjs) */
const RUECKFRAGE = /Überall abmelden\?[\s\S]*auf allen Geräten/;
/** Menü neben „Abmelden“ im Kopf der Verwaltung */
const mehrOeffnen = (seite) => seite.locator(".vw-kopf .vw-mehr .pop-button").click();
const menueUeberall = async (seite) => { await menueOeffnen(seite); await ueberallFragen(".user-menu .pop")(seite); };
const beideKnoepfe = /Abmelden[\s\S]*Überall abmelden/;
/** angefangene Übung (Runde mit Stufe 1) mit einer Eingabe, die noch nicht geprüft ist */
const UEBUNG = hash("/ueben/dreisatz-anti-berechnen/1");
const angefangen = async (seite) => {
  // eigenes Tastenfeld der App, das Feld der Aufgabe ist schon aktiv
  const eins = seite.getByRole("button", { name: "1", exact: true });
  // nach einer neuen Anmeldung bietet die Übung die gesicherte Runde an
  const weiter = seite.getByRole("button", { name: /^Weiter, wo du aufgehört hast/ });
  await eins.or(weiter).first().waitFor({ timeout: 20000 });
  if (await weiter.count()) await weiter.click();
  await eins.waitFor({ timeout: 20000 });
  await seite.waitForTimeout(500);
  // die Runde des vorigen Bildes kommt samt Eingabe zurück: erst leeren
  for (let i = 0; i < 8; i++) await seite.keyboard.press("Backspace");
  for (const ziffer of ["1", "2"]) await seite.getByRole("button", { name: ziffer, exact: true }).click({ timeout: 20000 });
  await seite.waitForTimeout(300);
};

/** Abmelden nach Inaktivität (Paket 19): Haken, Frage, Hinweis nach dem Ablauf, beide Abmelde-Knöpfe */
const ABMELDEN = [
  // Abgemeldet: Anmeldeseite und Startseite sind für Kinder und Lehrkräfte dieselbe Seite, die Verwaltung hat ihre eigene
  { id: "haken-login-fach", rolle: "abgemeldet", schmal: true, pfad: "/mathe/", seite: "19 Anmeldeseite eines Fachs mit Haken (Kind und Lehrkraft)", schritt: hakenDa, zeigt: /Auf diesem Gerät angemeldet bleiben/ },
  { id: "haken-login-fach-gesetzt", rolle: "abgemeldet", schmal: true, pfad: "/mathe/", seite: "19 Anmeldeseite eines Fachs, Haken gesetzt", schritt: hakenSetzen, zeigt: /Auf diesem Gerät angemeldet bleiben/ },
  { id: "haken-login-code", rolle: "abgemeldet", schmal: true, pfad: "/mathe/", seite: "19 Anmeldeseite eines Fachs, Code-Eingabe mit Haken", schritt: async (seite) => { await seite.getByRole("button", { name: /Mit Code anmelden/ }).click(); await hakenDa(seite); }, zeigt: /Auf diesem Gerät angemeldet bleiben/ },
  { id: "haken-startseite", rolle: "abgemeldet", schmal: true, pfad: "/", seite: "19 Startseite mit Haken (Kind und Lehrkraft)", schritt: hakenDa, zeigt: /Auf diesem Gerät angemeldet bleiben/ },
  { id: "haken-startseite-gesetzt", rolle: "abgemeldet", schmal: true, pfad: "/", seite: "19 Startseite, Haken gesetzt", schritt: hakenSetzen, zeigt: /Auf diesem Gerät angemeldet bleiben/ },
  { id: "haken-startseite-code", rolle: "abgemeldet", schmal: true, pfad: "/anmelden", seite: "19 Startseite mit Code-Eingabe und Haken", schritt: hakenDa, zeigt: /Auf diesem Gerät angemeldet bleiben/ },
  { id: "haken-verwaltung", rolle: "abgemeldet", pfad: vw(), seite: "19 Anmeldung der Verwaltung mit Haken (Lehrkraft)", schritt: hakenDa, zeigt: /Auf diesem Gerät angemeldet bleiben/ },
  // Kind
  { id: "frage-uebung", rolle: "kind", pfad: UEBUNG, seite: "19 „Bist du noch da?“ in einer laufenden Übung", schritt: frageDa(angefangen), ansicht: true, zeigt: /Bist du noch da\?/ },
  { id: "frage-startseite", rolle: "kind", pfad: "/", seite: "19 „Bist du noch da?“ auf der Startseite (Kind)", schritt: frageDa(), ansicht: true, zeigt: /Bist du noch da\?/ },
  { id: "abgelaufen-uebung", rolle: "kind", pfad: UEBUNG, seite: "19 Hinweis nach dem Ablauf, aus einer laufenden Übung", schritt: abgelaufen(angefangen), erwartet: "abgelaufen" },
  { id: "abgelaufen-startseite", rolle: "kind", pfad: "/", seite: "19 Hinweis nach dem Ablauf auf der Startseite", schritt: abgelaufen(), erwartet: "abgelaufen" },
  { id: "abmelden-menue", rolle: "kind", pfad: "/mathe/", seite: "19 Menü des Kindes mit „Abmelden“ und „Überall abmelden“", schritt: menueOeffnen, ansicht: true, zeigt: beideKnoepfe },
  { id: "abmelden-menue-frage", rolle: "kind", pfad: "/mathe/", seite: "19 Menü des Kindes, Rückfrage „Überall abmelden“", schritt: menueUeberall, ansicht: true, zeigt: RUECKFRAGE },
  { id: "abmelden-konto", rolle: "kind", pfad: hash("/konto"), seite: "19 Mein Konto eines Kindes, beide Abmelde-Knöpfe", schritt: (seite) => insBild(seite, ".konto-aktionen"), ansicht: true, zeigt: beideKnoepfe },
  { id: "abmelden-konto-frage", rolle: "kind", pfad: hash("/konto"), seite: "19 Mein Konto eines Kindes, Rückfrage „Überall abmelden“", schritt: async (seite) => { await ueberallFragen(".konto-aktionen")(seite); await insBild(seite, ".konto-aktionen"); }, ansicht: true, zeigt: RUECKFRAGE },
  { id: "abmelden-startseite", rolle: "kind", pfad: "/", seite: "19 Startseite eines Kindes, beide Abmelde-Knöpfe", zeigt: beideKnoepfe },
  { id: "abmelden-startseite-frage", rolle: "kind", pfad: "/", seite: "19 Startseite eines Kindes, Rückfrage „Überall abmelden“", schritt: ueberallFragen(".anmeldezustand"), ansicht: true, zeigt: RUECKFRAGE },
  // Lehrkraft
  { id: "frage-lehrkraft", rolle: "lehrkraft", pfad: hash("/lehrkraft/klassen"), seite: "19 „Bist du noch da?“ auf der Lehrkraft-Seite", schritt: frageDa(), ansicht: true, zeigt: /Bist du noch da\?/ },
  { id: "abgelaufen-lehrkraft", rolle: "lehrkraft", pfad: hash("/lehrkraft/klassen"), seite: "19 Hinweis nach dem Ablauf, von der Lehrkraft-Seite", schritt: abgelaufen(), erwartet: "abgelaufen" },
  { id: "abmelden-menue", rolle: "lehrkraft", pfad: hash("/lehrkraft/klassen"), seite: "19 Menü der Lehrkraft mit „Abmelden“ und „Überall abmelden“", schritt: menueOeffnen, ansicht: true, zeigt: beideKnoepfe },
  { id: "abmelden-menue-frage", rolle: "lehrkraft", pfad: hash("/lehrkraft/klassen"), seite: "19 Menü der Lehrkraft, Rückfrage „Überall abmelden“", schritt: menueUeberall, ansicht: true, zeigt: RUECKFRAGE },
  { id: "abmelden-konto", rolle: "lehrkraft", pfad: hash("/konto"), seite: "19 Mein Konto einer Lehrkraft, beide Abmelde-Knöpfe", schritt: (seite) => insBild(seite, ".konto-aktionen"), ansicht: true, zeigt: beideKnoepfe },
  { id: "abmelden-startseite", rolle: "lehrkraft", pfad: "/", seite: "19 Startseite einer Lehrkraft, beide Abmelde-Knöpfe", zeigt: beideKnoepfe },
  // Verwaltung
  { id: "frage-verwaltung", rolle: "admin", pfad: vw(), seite: "19 „Sind Sie noch da?“ in der Verwaltung", schritt: frageDa(), ansicht: true, zeigt: /Sind Sie noch da\?/ },
  { id: "abgelaufen-verwaltung", rolle: "admin", pfad: vw(), seite: "19 Hinweis nach dem Ablauf in der Verwaltung", schritt: abgelaufen(), erwartet: "abgelaufen" },
  { id: "abmelden-verwaltung", rolle: "admin", pfad: vw(), seite: "19 Verwaltung, „Abmelden“ im Kopf und „Überall abmelden“ im Menü daneben", schritt: mehrOeffnen, ansicht: true, zeigt: beideKnoepfe },
  { id: "abmelden-verwaltung-frage", rolle: "admin", pfad: vw(), seite: "19 Verwaltung, Rückfrage „Überall abmelden“", schritt: async (seite) => { await mehrOeffnen(seite); await ueberallFragen(".vw-mehr .pop")(seite); }, ansicht: true, zeigt: RUECKFRAGE },
  { id: "mitteilungen-ohne-kinder", rolle: "admin", pfad: vw("/einstellungen/mitteilungen"), seite: "19 Einstellungen, Mitteilungen ohne die Arten der Kinder", zeigt: /schalten nur die Kinder selbst ein/ },
];

const VERWALTUNG = [
  ...ABMELDEN,
  // abgemeldet
  { id: "verwaltung", rolle: "abgemeldet", pfad: vw(), seite: "1 Verwaltung ohne Konto-Sitzung („Mit IServ anmelden“)" },
  { id: "startseite", rolle: "abgemeldet", pfad: "/", seite: "16 Startseite, nicht angemeldet" },
  // Plattform-Admin
  { id: "verwaltung", rolle: "admin", pfad: vw(), seite: "1 Verwaltung, Startansicht des Plattform-Admins" },
  { id: "konten-offen", rolle: "admin", pfad: vw("/konten"), seite: "2 Konten, Reiter Offen" },
  { id: "konten-personen", rolle: "admin", pfad: vw("/konten"), seite: "2 Konten, Reiter Personen", schritt: kontenReiter(/^Personen/) },
  { id: "konten-person-codes", rolle: "admin", pfad: vw("/konten"), seite: "2 Konten, Personen: ein Kind gesucht (zwei Anmeldecodes)", schritt: personSuchen, element: "section[aria-labelledby=ka-personen]" },
  { id: "klassenleitung", rolle: "admin", pfad: vw("/klassenleitung"), seite: "3 Klassenleitung (Anträge, Eintragen, Rechte)" },
  { id: "uebersicht", rolle: "admin", pfad: vw("/uebersicht"), seite: "4 Klassen und Kinder, Start" },
  { id: "uebersicht-schule", rolle: "admin", pfad: vw("/uebersicht/schule"), seite: "4 Klassen und Kinder, Schule", pdf: true },
  { id: "uebersicht-klasse-hinweise", rolle: "admin", pfad: klasseIn(klasseVorschau.key), seite: "4 Klasse 7c, Hinweise der Woche", pdf: true },
  { id: "uebersicht-klasse-matrix", rolle: "admin", pfad: klasseIn(klasseVorschau.key), seite: "4 Klasse 7c, Matrix", schritt: wartenAufReiter("Matrix"), pdf: true },
  { id: "uebersicht-klasse-matrix-offen", rolle: "admin", pfad: klasseIn(klasseVorschau.key), seite: "4 Klasse 7c, Matrix: schmal mit einem aufgeklappten Kind, nach dem Sprung zu den Konten ohne Verknüpfung", schritt: async (p) => {
    await wartenAufReiter("Matrix")(p);
    const klappe = p.locator(".ue-klappe").first();
    if (await klappe.isVisible()) await klappe.click();
    await p.locator(".ue-sprungmarke").click();
  } },
  { id: "uebersicht-klasse-zusammenfassung", rolle: "admin", pfad: klasseIn(klasseVorschau.key), seite: "4 Klasse 7c, Zusammenfassung", schritt: wartenAufReiter("Zusammenfassung"), pdf: true },
  { id: "uebersicht-klasse-10c-matrix", rolle: "admin", pfad: klasseIn(klasseKey("Klasse10c")), seite: "4 Klasse 10c (zwei Fächer, eines ohne Zuweisung), Matrix", schritt: wartenAufReiter("Matrix") },
  { id: "uebersicht-kind", rolle: "admin", pfad: vw(`/uebersicht/kind/${enc(personen.kindMitKonto)}`), seite: "4 Ein Kind über alle Fächer", pdf: true },
  { id: "uebersicht-kind-aus-klasse", rolle: "admin", pfad: klasseIn(klasseVorschau.key), seite: "4 Ein Kind, über die Klasse geöffnet (Knopf „Gesprächsbogen“)", schritt: async (seite) => {
    await wartenAufReiter("Matrix")(seite);
    await seite.locator("a[href*='/uebersicht/kind/']:visible").first().click();
    await seite.getByRole("link", { name: "Gesprächsbogen", exact: true }).waitFor({ timeout: 90000 });
    await ruhe(seite);
    await seite.evaluate(() => window.scrollTo(0, 0));
  } },
  { id: "uebersicht-kind-fach", rolle: "admin", pfad: vw(`/uebersicht/kind-fach/${enc(personen.kindOhneKonto.fach)}/${enc(personen.kindOhneKonto.userId)}`), seite: "4 Ein Kind ohne Verknüpfung, nur ein Fach" },
  { id: "rollen", rolle: "admin", pfad: vw("/rollen"), seite: "5 Rollen aller Fächer mit offener Freigabe einer Selbstvergabe", druck: true },
  { id: "rollen-dialog", rolle: "admin", pfad: vw("/rollen"), seite: "5 Rollen bearbeiten (Lehrkraft in Mathe)", schritt: rollenDialog("Nils Amberg", "Mathe"), ansicht: true },
  { id: "rollen-dialog-selbst", rolle: "admin", pfad: vw("/rollen"), seite: "5 Eigene Rollen bearbeiten (Betreibereinstellung, Hinweis zur zweiten Person)", schritt: rollenDialog("Ada Weidenfeld", "Mathe"), ansicht: true },
  { id: "zugriffe", rolle: "admin", pfad: vw("/zugriffe"), seite: "9 Protokolle, Reiter Zugriffe", druck: true },
  { id: "zugriffe-boegen", rolle: "admin", pfad: vw("/zugriffe"), seite: "9 Protokolle, Reiter Zugriffe, nur Gesprächsbögen", schritt: (seite) => waehle(seite, "Art", "Gesprächsbogen") },
  { id: "aenderungen", rolle: "admin", pfad: vw("/zugriffe/aenderungen"), seite: "9 Protokolle, Reiter Änderungen (mit Person, automatisch, nicht erfasst)", druck: "hoch" },
  { id: "aenderungen-gefiltert", rolle: "admin", pfad: vw("/zugriffe/aenderungen"), seite: "9 Protokolle, Reiter Änderungen, nach einem Vorgang gefiltert", schritt: (seite) => waehle(seite, "Vorgang", "Rolle im Fach vergeben") },
  { id: "aenderungen-leer", rolle: "admin", pfad: vw("/zugriffe/aenderungen"), seite: "9 Protokolle, Reiter Änderungen ohne Einträge", schritt: async (seite) => { await waehle(seite, "Vorgang", "Person in allen Fächern gelöscht"); await waehle(seite, "Vorgang", "Ohne zweite Bestätigung ausgeführt"); await seite.getByText("Keine Änderungen in diesem Zeitraum.").waitFor(); } },
  { id: "schuljahr", rolle: "admin", pfad: vw("/schuljahr"), seite: "6 Schuljahr, offene Punkte zuerst", pdf: true },
  { id: "schuljahr-erledigt", rolle: "admin", pfad: vw("/schuljahr"), seite: "6 Schuljahr, alles erledigt (nachgestellt)", antworten: { "**/api/verwaltung/schuljahr": SCHULJAHR_ERLEDIGT } },
  ...[["/kalender", "Schulkalender"], ["/mitteilungen", "Mitteilungen"], ["/email", "E-Mails"], ["/anmeldung", "Anmeldung mit Schulname"], ["/betrieb", "Betrieb"]]
    .map(([teil, name]) => ({ id: `einstellungen${teil.replace("/", "-")}`, rolle: "admin", pfad: vw(`/einstellungen${teil}`), seite: `6 Einstellungen, Reiter ${name}` })),
  { id: "einstellungen-ferien-vorschau", rolle: "admin", pfad: vw("/einstellungen/kalender"), seite: "6 Einstellungen, Schulkalender mit Vorschau des Ferien-Abrufs", antworten: FERIEN_VORSCHAU, schritt: knopf(/abrufen|OpenHolidays/i), element: "section[aria-labelledby=vw-kalender]" },
  { id: "faecher", rolle: "admin", pfad: vw("/fach"), seite: "7 Fach-Verwaltung, alle Kacheln" },
  { id: "fach-mathe", rolle: "admin", pfad: vw("/fach/mathe"), seite: "7 Fach-Teil Mathe" },
  { id: "mein-zugang", rolle: "admin", pfad: vw("/mein-zugang"), seite: "8 Mein Zugang des Plattform-Admins" },
  { id: "version", rolle: "admin", pfad: vw("/version"), seite: "6 Version (Hinweis auf neue Versionen aus, die Vorschau bleibt ohne Netz)" },
  { id: "fach-verwaltung", rolle: "admin", pfad: hash("/lehrkraft/verwaltung"), seite: "10 Fach-Verwaltung Mathe mit Konto-Sitzung" },
  { id: "umleitung-alle-faecher", rolle: "admin", pfad: hash("/lehrkraft/alle-faecher"), seite: "17 Alte Adresse „Alle Fächer“" },
  { id: "umleitung-klasse", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(klasseVorschau.key)}`), seite: "17 Alte Adresse einer Klasse in „Alle Fächer“" },
  { id: "umleitung-konten", rolle: "admin", pfad: hash("/lehrkraft/verwaltung/konto"), seite: "17 Alte Adresse des Reiters „Konten“" },
  // Fach-Admin (Informatik)
  { id: "verwaltung", rolle: "fachadmin", pfad: vw(), seite: "1 Verwaltung, Startansicht eines Fach-Admins" },
  { id: "konten", rolle: "fachadmin", pfad: vw("/konten"), seite: "2 Konten eines Fach-Admins (nur Zuordnungen des Fachs)" },
  { id: "konten-suche", rolle: "fachadmin", pfad: vw("/konten"), seite: "2 Konten eines Fach-Admins, ein Kind gesucht (Zuordnungen des Fachs)", schritt: async (seite) => {
    await seite.getByPlaceholder("Name der Person").first().fill("Wiesinger");
    await seite.getByText(/Wiesinger/).first().waitFor({ timeout: 15000 });
    await ruhe(seite);
  } },
  { id: "rollen", rolle: "fachadmin", pfad: vw("/rollen"), seite: "5 Rollen eines Fach-Admins (nur das eigene Fach)" },
  { id: "rollen-dialog", rolle: "fachadmin", pfad: vw("/rollen"), seite: "5 Rollen bearbeiten als Fach-Admin (ohne „Fach-Admin“)", schritt: rollenDialog("Kai Brinkhoff", "Informatik"), ansicht: true },
  { id: "einstellungen", rolle: "fachadmin", pfad: vw("/einstellungen"), seite: "6 Einstellungen eines Fach-Admins (nur Abweichungen)" },
  { id: "fach", rolle: "fachadmin", pfad: vw("/fach/informatik"), seite: "7 Fach-Teil Informatik" },
  { id: "mein-zugang", rolle: "fachadmin", pfad: vw("/mein-zugang"), seite: "8 Mein Zugang eines Fach-Admins" },
  { id: "fach-verwaltung", rolle: "fachadmin", pfad: "/informatik/#/lehrkraft/verwaltung", seite: "10 Fach-Verwaltung Informatik mit Konto-Sitzung" },
  { id: "fach-schule", rolle: "fachadmin", pfad: "/informatik/#/lehrkraft/verwaltung/schule", seite: "10 Fach-Verwaltung Informatik, Reiter Schulüberblick" },
  { id: "fach-rollen", rolle: "fachadmin", pfad: "/informatik/#/lehrkraft/verwaltung/rollen", seite: "11 Fach-Seite Rollen mit Link in die Verwaltung" },
  // Klassenlehrkraft
  { id: "verwaltung", rolle: "klassenleitung", pfad: vw(), seite: "1 Verwaltung, Startansicht einer Klassenlehrkraft" },
  { id: "uebersicht", rolle: "klassenleitung", pfad: vw("/uebersicht"), seite: "4 Klassen und Kinder, Start einer Klassenlehrkraft" },
  { id: "uebersicht-klasse", rolle: "klassenleitung", pfad: klasseIn(leitung.key), seite: "4 Eigene Klasse 7a, Hinweise der Woche", pdf: true },
  { id: "uebersicht-klasse-matrix", rolle: "klassenleitung", pfad: klasseIn(leitung.key), seite: "4 Eigene Klasse 7a, Matrix", schritt: wartenAufReiter("Matrix") },
  { id: "uebersicht-kind", rolle: "klassenleitung", pfad: vw(`/uebersicht/kind/${enc(leitung.kind)}`), seite: "4 Ein Kind der eigenen Klasse" },
  { id: "klasse-im-fach", rolle: "klassenleitung", pfad: hash(`/lehrkraft/klasse/${enc(leitung.matheId)}/uebersicht`), seite: "15 Klassenseite in Mathe mit „Diese Klasse in allen Fächern“" },
  { id: "umleitung-klasse", rolle: "klassenleitung", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(leitung.key)}`), seite: "17 Alte Adresse der eigenen Klasse" },
  { id: "umleitung-konten", rolle: "klassenleitung", pfad: hash("/lehrkraft/verwaltung/konto"), seite: "17 Alte Adresse des Reiters „Konten“ ohne Admin-Recht" },
  // Schulleitung
  { id: "verwaltung", rolle: "schulleitung", pfad: vw(), seite: "1 Verwaltung, Startansicht der Schulleitung" },
  { id: "uebersicht", rolle: "schulleitung", pfad: vw("/uebersicht"), seite: "4 Klassen und Kinder, Start der Schulleitung" },
  { id: "uebersicht-schule", rolle: "schulleitung", pfad: vw("/uebersicht/schule"), seite: "4 Schulübersicht in der engen Fassung", pdf: true },
  // Lehrkraft ohne Sonderrecht
  { id: "verwaltung", rolle: "lehrkraft", pfad: vw(), seite: "1 Verwaltung einer Lehrkraft ohne Sonderrecht" },
  { id: "startseite", rolle: "lehrkraft", pfad: "/", seite: "16 Startseite einer Lehrkraft mit Link „Verwaltung“" },
  { id: "mein-konto", rolle: "lehrkraft", pfad: hash("/konto"), seite: "13 Mein Konto einer Lehrkraft" },
  { id: "fach-einstellungen-formeln", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "14 Einstellungen im Fach, Formel-Schreibweise (nur Lehrkräfte mit Werkstatt)", schritt: fachEinstellungen(/Werkstatt/, "Tastenfeld und Anzeige"), ansicht: true, hoehe: 1000 },
  // Lehrkraft mit der Rolle „MCP“
  { id: "mein-zugang", rolle: "mcp", pfad: vw("/mein-zugang"), seite: "8 Mein Zugang mit MCP-Schlüsseln" },
  { id: "mein-zugang-angelegt", rolle: "mcp", pfad: vw("/mein-zugang"), seite: "8 Neuer MCP-Schlüssel, einmalige Anzeige des Befehls", schritt: schluesselAnlegen, danach: schluesselWeg },
  { id: "mein-zugang-alle-widerrufen", rolle: "mcp", pfad: vw("/mein-zugang"), seite: "8 Rückfrage „Alle widerrufen“", danach: schluesselWeg, schritt: async (seite) => { await schluesselAnlegen(seite); await seite.locator(".mcp-created").getByRole("button", { name: "Fertig" }).click(); await seite.getByRole("button", { name: /^Alle .*widerrufen/ }).first().click(); await seite.getByRole("dialog").first().waitFor(); await seite.waitForTimeout(300); }, ansicht: true },
  { id: "fach-mcp", rolle: "mcp", pfad: hash("/lehrkraft/verwaltung/mcp"), seite: "12 MCP-Zugang im Fach mit Hinweis auf den gemeinsamen Zugang" },
  { id: "mein-konto", rolle: "mcp", pfad: hash("/konto"), seite: "13 Mein Konto einer Lehrkraft mit Rollen in zwei Fächern" },
  // Kind
  { id: "startseite", rolle: "kind", pfad: "/", seite: "16 Startseite eines Kindes (ohne Link „Verwaltung“)" },
  { id: "verwaltung", rolle: "kind", pfad: vw(), seite: "1 Verwaltung, als Kind geöffnet" },
  { id: "mein-konto", rolle: "kind", pfad: hash("/konto"), seite: "13 Mein Konto eines Kindes" },
  { id: "mein-konto-einstellungen", rolle: "kind", pfad: hash("/konto"), seite: "13 Mein Konto eines Kindes, Abschnitt Einstellungen", element: ".konto-einstellungen" },
  { id: "fach-einstellungen-tasten", rolle: "kind", pfad: "/mathe/", seite: "14 Einstellungen im Fach, Tastenfeld", schritt: fachEinstellungen(), ansicht: true, hoehe: 1000 },
  { id: "fach-einstellungen-schrift", rolle: "kind", pfad: "/mathe/", seite: "14 Einstellungen im Fach, Schrift", schritt: fachEinstellungen(/Schrift/), ansicht: true, hoehe: 1000 },
  ...BOEGEN,
  ...ELTERNABEND,
  ...KEIN_ZUGRIFF,
  // Ein Fach (Physik) antwortet nicht
  { id: "ausfall-verwaltung", server: "ausfall", rolle: "admin", pfad: vw(), seite: "1 Verwaltung, Physik nicht erreichbar" },
  { id: "ausfall-faecher", server: "ausfall", rolle: "admin", pfad: vw("/fach"), seite: "1 und 7 Fächer, Physik nicht erreichbar" },
  { id: "ausfall-rollen", server: "ausfall", rolle: "admin", pfad: vw("/rollen"), seite: "1 und 5 Rollen, Physik nicht erreichbar" },
  { id: "ausfall-klasse", server: "ausfall", rolle: "admin", pfad: klasseIn(klasseVorschau.key), seite: "1 und 4 Klasse 7c, Physik nicht erreichbar" },
  { id: "ausfall-mein-zugang", server: "ausfall", rolle: "mcp", pfad: vw("/mein-zugang"), seite: "1 und 8 Mein Zugang, Physik nicht erreichbar" },
  // Einzel-Container ohne Konto-Schalter (bleibt unverändert)
  { id: "einzel-verwaltung", server: "einzel", rolle: "admin", pfad: "/#/lehrkraft/verwaltung", seite: "10 Zum Vergleich: Fach-Verwaltung im Einzel-Container ohne Konto" },
  { id: "einzel-rollen", server: "einzel", rolle: "admin", pfad: "/#/lehrkraft/verwaltung/rollen", seite: "11 Zum Vergleich: Rollen im Einzel-Container ohne Konto" },
];

const ANMELDUNG = [
  { id: "start-ohne-fach-abgemeldet", rolle: "abgemeldet", pfad: "/", seite: "Startseite ohne Fach, abgemeldet" },
  { id: "login-mathe", rolle: "abgemeldet", pfad: "/mathe/", seite: "Anmeldeseite" },
  { id: "login-anmeldecode", rolle: "abgemeldet", pfad: "/mathe/#code=ACDEFH34KMNP", seite: "Anmeldeseite mit Anmeldecode aus dem QR-Link" },
  { id: "start-ohne-fach-code", rolle: "abgemeldet", pfad: "/anmelden", seite: "Startseite ohne Fach mit Code-Eingabe (/anmelden)" },
  { id: "start-ohne-fach-code-qr", rolle: "abgemeldet", pfad: "/anmelden#code=ACDE-FH34-KMNP", seite: "Startseite ohne Fach mit Code aus dem QR-Code der Karte „Merici“" },
  { id: "start-ohne-fach", rolle: "admin", pfad: "/", seite: "Startseite ohne Fach, angemeldet" },
  { id: "lehrkraft-start", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "Startseite der Lehrkraft mit Banner Testsystem" },
  { id: "mein-konto", rolle: "admin", pfad: hash("/konto"), seite: "Mein Konto (Zuordnungen, Klassenleitung, Antrag)" },
  { id: "mein-konto-benachrichtigungen", rolle: "admin", pfad: hash("/konto"), seite: "Mein Konto der Lehrkraft, ab dem Abschnitt Mitteilungen", ab: "Mitteilungen" },
  { id: "hauptmenue", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "Hauptmenü der Lehrkraft mit „Alle Fächer“", schritt: menueOeffnen, ansicht: true },
  { id: "benachrichtigungen-fach", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "Benachrichtigungen in der Fach-App (Lehrkraft, Mathe)", schritt: menueEintrag("Mitteilungen und E-Mails"), ansicht: true, hoehe: 1100 },
  { id: "klasse-codes", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Mathe, Klasse 7c, Einstellungen: Anmeldecodes (offene Codes, weitere Codes)", schritt: codesOeffnen, ansicht: true, hoehe: 1800 },
  { id: "klasse-codes-neu-ausstellen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: Rückfrage „neu ausstellen“", schritt: async (seite) => { await codesOeffnen(seite); await codeZeile(seite, codeKind()).getByRole("button", { name: /neu ausstellen/ }).first().click(); await seite.waitForTimeout(300); }, ansicht: true, hoehe: 1800 },
  { id: "klasse-codes-alle-zurueckziehen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: Rückfrage „alle offenen Codes zurückziehen“", schritt: async (seite) => { await codesOeffnen(seite); await seite.locator(".lc-offen").getByRole("button", { name: /zurückziehen/ }).first().click(); await seite.waitForTimeout(300); }, ansicht: true, hoehe: 1800 },
  { id: "klasse-codes-nachdruck", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: Code anzeigen und nachdrucken", schritt: async (seite) => { await codesOeffnen(seite); await codeZeile(seite, codeKind()).getByRole("button", { name: /anzeigen/ }).first().click(); await seite.locator(".lc-table").first().waitFor(); await seite.waitForTimeout(400); }, ansicht: true, hoehe: 1400, druckkarte: true },
  { id: "klasse-codes-ausstellen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: zwei Codes für alle Fächer ausgestellt", schritt: codesAusstellen, ansicht: true, hoehe: 1400 },
  { id: "klasse-codes-zurueckgezogen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: einen eigenen Code zurückgezogen (zweites Kind aus dem Ausstellen)", schritt: async (seite) => { await codesOeffnen(seite); const z = codeZeile(seite, ausgestellt?.[1] ?? ""); if (await z.getByRole("button", { name: "zurückziehen" }).count()) { await z.getByRole("button", { name: "zurückziehen" }).first().click(); await seite.waitForTimeout(1000); await ruhe(seite); } }, ansicht: true, hoehe: 1800 },
  { id: "lehrkraft-start", rolle: "lehrkraft", pfad: hash("/lehrkraft/klassen"), seite: "Startseite der Lehrkraft ohne Klassenleitung" },
  { id: "mein-konto", rolle: "lehrkraft", pfad: hash("/konto"), seite: "Mein Konto einer Lehrkraft ohne Klassenleitung (Antrag stellen)" },
  { id: "mein-konto-benachrichtigungen", rolle: "lehrkraft", pfad: hash("/konto"), seite: "Mein Konto einer Lehrkraft ohne Klassenleitung, ab dem Abschnitt Mitteilungen", ab: "Mitteilungen" },
  { id: "mein-konto", rolle: "antrag", pfad: hash("/konto"), seite: "Mein Konto mit offenem Antrag auf Klassenleitung" },
  { id: "start", rolle: "kind", pfad: "/mathe/", seite: "Startseite des Kindes" },
  { id: "mein-konto", rolle: "kind", pfad: hash("/konto"), seite: "Mein Konto eines Kindes (Fächer verknüpft)" },
  { id: "mein-konto-benachrichtigungen", rolle: "kind", pfad: hash("/konto"), seite: "Mein Konto eines Kindes, ab dem Abschnitt Mitteilungen", ab: "Mitteilungen" },
  { id: "hauptmenue", rolle: "kind", pfad: "/mathe/", seite: "Hauptmenü des Kindes", schritt: menueOeffnen, ansicht: true },
  { id: "benachrichtigungen-fach", rolle: "kind", pfad: "/mathe/", seite: "Benachrichtigungen in der Fach-App (Kind, Mathe)", schritt: menueEintrag("Mitteilungen und E-Mails"), ansicht: true, hoehe: 1100 },
  { id: "start-ohne-fach", rolle: "kind", pfad: "/", seite: "Startseite ohne Fach, Kind angemeldet (Mitteilungen der Merici-App)" },
  { id: "start-ohne-fach-ipad", rolle: "kind", pfad: "/", seite: "Startseite ohne Fach auf dem iPad in Safari: Hinweis zum Installieren der Merici-App", ua: IPAD },
];

const SEITEN = satz === "abmelden" ? ABMELDEN : satz === "druck" ? VERWALTUNG.filter((s) => s.pdf) : satz === "alle" ? [...VERWALTUNG, ...ANMELDUNG] : satz === "anmeldung" ? ANMELDUNG : VERWALTUNG;

// ---------------------------------------------------------------------------------------------------------------------------------

fs.mkdirSync(ziel, { recursive: true });
const browser = await chromium.launch();
const zeilen = [];
let fehler = 0;

/** gewollter Zustand der Seite, die gerade entsteht (`erwartet`) */
let erwartet = null;

async function ruhe(seite) {
  await seite.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  if (erwartet === "rechnet") { await seite.waitForTimeout(600); return; }
  // Ladeanzeigen abwarten (bis zu 8 s), dann kurz setzen lassen
  for (let i = 0; i < 32; i++) {
    const laedt = await seite.evaluate(() => /Lädt|wird geladen|wird gerechnet|gefragt|Moment/i.test(document.body.innerText) && document.body.innerText.length < 4000).catch(() => false);
    if (!laedt) break;
    await seite.waitForTimeout(250);
  }
  // Schulübersicht: die Zahlen kommen nach und nach, auch auf langen Seiten abwarten (bis zu 30 s)
  for (let i = 0; i < 120 && await seite.evaluate(() => /werden noch gerechnet/.test(document.body.innerText)).catch(() => false); i++) await seite.waitForTimeout(250);
  await seite.waitForTimeout(600);
}

/** Prüft grob, ob die Seite wirklich Inhalt zeigt (nicht die Anmeldeseite, nicht leer, kein Fehler) */
async function pruefe(seite, rolle) {
  const text = (await seite.evaluate(() => document.body.innerText).catch(() => "")) ?? "";
  const hinweise = [];
  if (text.trim().length < 80) hinweise.push("fast leer");
  if (erwartet === "abgelaufen") return ABGELAUFEN.test(text) ? hinweise : [...hinweise, "zeigt keinen Hinweis auf das Abmelden"];
  if (rolle !== "abgemeldet" && /Mit IServ anmelden/.test(text) && !/Überall abmelden|Abmelden/.test(text)) hinweise.push("zeigt die Anmeldeseite");
  if (/werden noch gerechnet|wird geladen|werden vorbereitet|wird vorbereitet|Lädt …/.test(text)) hinweise.push("lädt noch");
  if (erwartet === "rechnet") return /rechnet noch/.test(text) ? hinweise : [...hinweise, "zeigt kein rechnendes Fach"];
  if (/ein Fach rechnet noch|rechne[nt] noch\. Drucken/i.test(text)) hinweise.push("ein Fach rechnet noch");
  const ohneZugriff = /fehlt die Berechtigung|fehlt Ihnen das Recht|gibt es nur für die Klassenleitung der Klasse|Dazu gibt es nichts zu sehen|Zu viele Anfragen|konnte nicht geladen werden|Fächer sind gerade nicht erreichbar/.exec(text)?.[0];
  if (erwartet === "kein-zugriff") return /Berechtigung|fehlt Ihnen das Recht|nichts zu sehen|nur für die Klassenleitung/.test(ohneZugriff ?? "") ? hinweise : [...hinweise, "zeigt nicht, dass das Recht fehlt"];
  if (ohneZugriff) hinweise.push(`zeigt „${ohneZugriff}“`);
  if (/nicht gefunden|404|(?:Etwas ist|ist etwas) schiefgelaufen|Fehler beim Laden|Unerwarteter Fehler/i.test(text)) hinweise.push("zeigt eine Fehlermeldung");
  return hinweise;
}

async function anmelden(kontext, rolle, server) {
  const antwort = await fetch(`${bereit.steuer}/als/${rolle}`);
  if (!antwort.ok) throw new Error(`Steuer-Port kennt die Rolle ${rolle} nicht`);
  const seite = await kontext.newPage();
  const basis = server === "einzel" ? `${ADRESSE}/` : `${ADRESSE}/${personen.rollen[rolle].anmeldeFach}/`;
  await seite.goto(`${basis}auth/iserv/login`, { waitUntil: "load" });
  await seite.waitForURL((u) => u.href.startsWith(basis) && !u.pathname.includes("/auth/"), { timeout: 20000 });
  await ruhe(seite);
  await seite.close();
}

/** jede Druckseite als PNG, in Farbe oder in Graustufen wie aus einem Schwarzweißdrucker */
function seitenBilder(pdf, s, rolle, format, art) {
  const dir = path.dirname(pdf);
  const stamm = `${s.id}-druck-${art}`;
  for (const alt of fs.readdirSync(dir)) if (alt.startsWith(`${stamm}-`)) fs.rmSync(path.join(dir, alt));
  const r = spawnSync("pdftoppm", ["-r", "100", ...(art === "grau" ? ["-gray"] : []), "-png", pdf, path.join(dir, stamm)], { encoding: "utf8" });
  if (r.status !== 0) { console.log("  ohne Seitenbilder (pdftoppm fehlt oder scheitert)"); return; }
  for (const n of fs.readdirSync(dir).filter((x) => x.startsWith(`${stamm}-`)).sort()) zeilen.push({ seite: `${s.seite} (${art === "grau" ? "Graustufen" : "Farbe"}, Seite ${/(\d+)\.png$/.exec(n)[1]})`, rolle, breite: format, datei: path.relative(ziel, path.join(dir, n)), hinweise: [] });
}

const gruppen = [...new Set(SEITEN.map((s) => `${s.server ?? "haupt"} ${s.rolle}`))].map((g) => g.split(" "));
for (const [server, rolle] of gruppen) {
  ADRESSE = ADRESSEN[server];
  const seiten = SEITEN.filter((s) => s.rolle === rolle && (s.server ?? "haupt") === server && (!nur || nur.test(`${rolle}/${s.id}`) || nur.test(s.seite)));
  if (!seiten.length) continue;
  const kontext = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", timezoneId: "Europe/Berlin", reducedMotion: "reduce", acceptDownloads: false, ignoreHTTPSErrors: true });
  // nichts außerhalb des eigenen Rechners: jede Anfrage an eine fremde Adresse bricht ab
  // Mitteilungen: noch nicht gefragt, wie beim ersten Besuch (Chromium ohne Fenster meldet sonst „blockiert“, auf einem Gerät erst nach einer Ablehnung)
  await kontext.addInitScript(() => { if (typeof Notification !== "undefined") Object.defineProperty(Notification, "permission", { configurable: true, get: () => "default" }); });
  await kontext.route((url) => !["localhost", "127.0.0.1"].includes(url.hostname), (route) => route.abort());
  try {
    if (rolle !== "abgemeldet") await anmelden(kontext, rolle, server);
  } catch (e) {
    console.error(`Anmeldung als ${rolle} fehlgeschlagen: ${e.message}`);
    fehler++;
    await kontext.close();
    continue;
  }
  const hauptseite = await kontext.newPage();
  hauptseite.on("pageerror", (e) => console.error(`  Seitenfehler (${rolle}): ${e.message}`));
  for (const s of seiten) {
    // eigene Seite mit anderem Gerät (ua): Skript vor dem Laden, gleiche Anmeldung (Kontext)
    let seite = hauptseite;
    if (s.ua) {
      seite = await kontext.newPage();
      seite.on("pageerror", (e) => console.error(`  Seitenfehler (${rolle}): ${e.message}`));
      await seite.addInitScript(s.ua);
    }
    erwartet = s.erwartet ?? null;
    const antworten = typeof s.antworten === "function" ? s.antworten() : s.antworten ?? {};
    for (const [muster, antwort] of Object.entries(antworten)) await seite.route(muster, typeof antwort === "function" ? antwort : (route) => route.fulfill({ json: antwort }));
    for (const breite of breitenVon(s)) {
      // Frist wieder voll: Ohne echte Eingaben liefe sie während langer Läufe ab
      await setzeRest();
      await seite.setViewportSize({ width: breite, height: s.hoehe ?? HOEHEN[breite] ?? 900 });
      await seite.emulateMedia({ media: "screen" });
      await seite.goto("about:blank");
      await seite.goto(`${ADRESSE}${s.pfad}`, { waitUntil: "load" });
      await ruhe(seite);
      // Einführungstour (Kinder, Lehrkräfte) würde die Seite verdecken
      const keineTour = seite.getByRole("button", { name: "Nicht mehr fragen" });
      if (await keineTour.count()) { await keineTour.first().click().catch(() => {}); await seite.waitForTimeout(300); }
      // Das angeheftete Band „Testsystem“ läge bei gescrollten Seiten mitten im Bild
      // (nur das klebende der Apps, auf der Startseite ist es fest und braucht seine Lage)
      await seite.evaluate(() => { for (const e of document.querySelectorAll(".testsystem-hinweis")) if (getComputedStyle(e).position === "sticky") e.style.position = "static"; }).catch(() => {});
      if (s.schritt) {
        try { await s.schritt(seite); } catch (e) { console.error(`  Schritt ${rolle}/${s.id} ${breite}: ${e.message.split("\n")[0]}`); fehler++; }
      }
      const dir = path.join(ziel, rolle);
      fs.mkdirSync(dir, { recursive: true });
      const datei = path.join(dir, `${s.id}-${breite}.png`);
      // sehr lange Seiten (Listen über die ganze Schule) bei MAX_HOEHE abschneiden, damit die Bilder lesbar bleiben
      const gesamt = await seite.evaluate(() => document.documentElement.scrollHeight);
      // „ab“: erst ab der Überschrift mit diesem Text zeigen (lange Seiten, deren interessanter Teil weit unten liegt)
      const start = s.ab ? Math.max(0, (await seite.evaluate((t) => { const h = [...document.querySelectorAll("h2,h3")].find((e) => e.textContent?.trim().startsWith(t)); return h ? h.getBoundingClientRect().top + window.scrollY : 0; }, s.ab)) - 24) : 0;
      const hoehe = gesamt - start;
      if (s.element && await seite.locator(s.element).count()) await seite.locator(s.element).first().screenshot({ path: datei });
      // „ansicht“: nur der sichtbare Bereich (offenes Menü, Dialog)
      else if (s.ansicht) await seite.screenshot({ path: datei });
      else await seite.screenshot({ path: datei, fullPage: true, ...(hoehe > MAX_HOEHE || start ? { clip: { x: 0, y: start, width: breite, height: Math.min(hoehe, MAX_HOEHE) } } : {}) });
      const hinweise = await pruefe(seite, rolle);
      if (s.zeigt && !s.zeigt.test(await seite.evaluate(() => document.body.innerText).catch(() => ""))) hinweise.push(`zeigt nicht ${s.zeigt}`);
      if (erwartet) hinweise.push(`gewollt: ${{ rechnet: "ein Fach rechnet noch", "kein-zugriff": "kein Zugriff", abgelaufen: "nach dem Ablauf abgemeldet" }[erwartet]}`);
      if (hoehe > MAX_HOEHE && !s.ansicht && !s.element) hinweise.push(`gekürzt (Seite ${Math.round(hoehe)} px hoch, Bild ${MAX_HOEHE} px)`);
      // Umleitung in eine andere Seite (alte Adressen)
      const jetzt = seite.url().replace(ADRESSE, "");
      if (decodeURIComponent(jetzt.split("#")[0]) !== s.pfad.split("#")[0]) hinweise.push(`umgeleitet von ${s.pfad} nach ${jetzt}`);
      if (s.danach) await s.danach(seite).catch((e) => { console.error(`  Aufräumen ${rolle}/${s.id}: ${e.message.split("\n")[0]}`); fehler++; });
      if (erwartet === "abgelaufen") await anmelden(kontext, rolle, server);
      zeilen.push({ seite: s.seite, rolle, breite, datei: path.relative(ziel, datei), hinweise });
      console.log(`${rolle}/${s.id} ${breite}${hinweise.length ? `  ACHTUNG: ${hinweise.join(", ")}` : ""}`);
      if (hinweise.some((h) => !/^(gekürzt|umgeleitet|gewollt)/.test(h))) fehler++;
    }
    if (s.druckkarte) {
      // Druckkarten als PDF, wie sie der Server erzeugt (Typst): Antwort von /api/login-codes/cards.pdf abfangen; dazu die erste Seite als PNG (sips)
      for (const [layout, name] of [["a6", "Karten A6"], ["karten10", "Kleine Kärtchen"], ["uebersicht", "Übersicht für dich"]]) {
        try {
          await seite.setViewportSize({ width: 1280, height: 1400 });
          await seite.goto("about:blank");
          await seite.goto(`${ADRESSE}${s.pfad}`, { waitUntil: "load" });
          await ruhe(seite);
          await s.schritt(seite);
          const [antwort] = await Promise.all([
            seite.waitForResponse((r) => r.url().includes("/api/login-codes/cards.pdf"), { timeout: 30000 }),
            seite.locator(".lc-print-choice").filter({ hasText: name }).first().click(),
          ]);
          const dir = path.join(ziel, rolle);
          const pdf = path.join(dir, `druckkarte-${layout}.pdf`);
          if (!antwort.ok()) throw new Error(`Antwort ${antwort.status()}: ${(await antwort.text()).slice(0, 200)}`);
          fs.writeFileSync(pdf, await antwort.body());
          for (const p of kontext.pages()) if (p !== hauptseite && p !== seite) await p.close().catch(() => {});
          const png = pdf.replace(/\.pdf$/, ".png");
          const r = spawnSync("sips", ["-s", "format", "png", "-Z", "1600", pdf, "--out", png], { encoding: "utf8" });
          zeilen.push({ seite: `Druckkarte „${name}“ (PDF vom Server)`, rolle, breite: "A4", datei: path.relative(ziel, pdf), hinweise: [] });
          if (r.status === 0) zeilen.push({ seite: `Druckkarte „${name}“ (erste Seite als PNG)`, rolle, breite: "A4", datei: path.relative(ziel, png), hinweise: [] });
          console.log(`${rolle}/druckkarte-${layout}`);
        } catch (e) {
          console.error(`  Druckkarte ${layout}: ${e.message.split("\n")[0]}`);
          fehler++;
        }
      }
    }
    if (s.pdf) {
      // PDF vom Server: Knopf der Seite, Antwort der Druckroute abfangen. Die Seite öffnet dafür einen Tab, er wird gleich wieder geschlossen.
      try {
        await setzeRest();
        await seite.setViewportSize({ width: 1280, height: 800 });
        await seite.goto("about:blank");
        await seite.goto(`${ADRESSE}${s.pfad}`, { waitUntil: "load" });
        await ruhe(seite);
        if (s.schritt) await s.schritt(seite);
        const drucke = async () => (await Promise.all([
          seite.waitForResponse((r) => r.request().method() === "POST" && /\/druck(\/|$)/.test(new URL(r.url()).pathname), { timeout: 60000 }),
          seite.getByRole("button", { name: s.pdf === true ? /drucken$/i : s.pdf }).first().click({ timeout: 10000 }),
        ]))[0];
        let antwort = await drucke();
        // viele Bilder in kurzer Zeit: die Drosselung der Ansichten abwarten
        for (let i = 0; i < 4 && antwort.status() === 429; i++) { await seite.waitForTimeout(16000); antwort = await drucke(); }
        if (!antwort.ok()) throw new Error(`Antwort ${antwort.status()}: ${(await antwort.text()).slice(0, 200)}`);
        const dir = path.join(ziel, rolle);
        const pdf = path.join(dir, `${s.id}-druck.pdf`);
        fs.writeFileSync(pdf, await antwort.body());
        await seite.getByText(/Das PDF ist/).first().waitFor({ timeout: 10000 });
        for (const p of kontext.pages()) if (p !== hauptseite && p !== seite) await p.close().catch(() => {});
        const anzahl = (fs.readFileSync(pdf, "latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
        const name = /filename="([^"]+)"/.exec(antwort.headers()["content-disposition"] ?? "")?.[1] ?? "ohne Namen";
        const pdfHinweise = [name, `${anzahl} ${anzahl === 1 ? "Seite" : "Seiten"}`];
        if (s.seitenzahl && anzahl !== s.seitenzahl) { pdfHinweise.push(`erwartet: ${s.seitenzahl}`); fehler++; }
        zeilen.push({ seite: `${s.seite} (PDF vom Server)`, rolle, breite: "A4", datei: path.relative(ziel, pdf), hinweise: pdfHinweise });
        console.log(`${rolle}/${s.id} PDF (${pdfHinweise.join(", ")})`);
        seitenBilder(pdf, s, rolle, "A4", "farbe");
        seitenBilder(pdf, s, rolle, "A4", "grau");
      } catch (e) {
        console.error(`  PDF ${rolle}/${s.id}: ${e.message.split("\n")[0]}`);
        fehler++;
      }
    }
    if (s.druck) {
      // Druckansicht: A4 quer oder hoch, Druckmedium wie beim Drucken aus dem Browser
      const hoch = s.druck === "hoch";
      const format = hoch ? "A4 hoch" : "A4 quer";
      await seite.setViewportSize(hoch ? { width: 794, height: 1123 } : { width: 1123, height: 794 });
      await seite.goto("about:blank");
      await seite.goto(`${ADRESSE}${s.pfad}`, { waitUntil: "load" });
      await ruhe(seite);
      if ((hoch || s.druckSchritt) && s.schritt) await s.schritt(seite).catch((e) => { console.error(`  Druck ${rolle}/${s.id}: ${e.message.split("\n")[0]}`); fehler++; });
      await seite.emulateMedia({ media: "print" });
      await seite.waitForTimeout(400);
      const dir = path.join(ziel, rolle);
      const png = path.join(dir, `${s.id}-druck.png`);
      const pdf = path.join(dir, `${s.id}-druck.pdf`);
      await seite.screenshot({ path: png, fullPage: true });
      await seite.pdf({ path: pdf, format: "A4", landscape: !hoch, preferCSSPageSize: true, printBackground: true, margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" } });
      const seitenAnzahl = (fs.readFileSync(pdf, "latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
      const druckHinweise = [`${seitenAnzahl} ${seitenAnzahl === 1 ? "Seite" : "Seiten"}`];
      if (s.seitenzahl && seitenAnzahl !== s.seitenzahl) { druckHinweise.push(`erwartet: ${s.seitenzahl}`); fehler++; }
      zeilen.push({ seite: `${s.seite} (Druckmedium, PNG)`, rolle, breite: format, datei: path.relative(ziel, png), hinweise: [] });
      zeilen.push({ seite: `${s.seite} (PDF)`, rolle, breite: format, datei: path.relative(ziel, pdf), hinweise: druckHinweise });
      console.log(`${rolle}/${s.id} Druck (${druckHinweise.join(", ")})`);
      if (hoch) seitenBilder(pdf, s, rolle, format, "grau");
      await seite.emulateMedia({ media: "screen" });
    }
    for (const muster of Object.keys(antworten)) await seite.unroute(muster);
    if (seite !== hauptseite) await seite.close();
  }
  await kontext.close();
}
await browser.close();

const md = [
  "# Bilder der Vorschau der einheitlichen Anmeldung",
  "",
  `Erzeugt mit erfundenen Daten. Breiten: ${[...new Set(SEITEN.flatMap(breitenVon))].map((b) => `${b} (${BREITEN_NAMEN[b] ?? "frei"})`).join(", ")}.`,
  "",
  "| Seite | Rolle | Breite | Pfad | Hinweis |",
  "| --- | --- | --- | --- | --- |",
  ...zeilen.map((z) => `| ${z.seite} | ${z.rolle} | ${z.breite} | ${path.resolve(ziel, z.datei)} | ${z.hinweise.join(", ") || ""} |`),
  "",
];
fs.writeFileSync(path.join(ziel, "index.md"), md.join("\n"));
console.log(`${zeilen.length} Bilder und Dateien in ${path.resolve(ziel)}, Hinweise: ${fehler}`);
process.exit(fehler ? 3 : 0);
