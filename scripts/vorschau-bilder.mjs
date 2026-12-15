// Screenshots der neuen Seiten der einheitlichen Anmeldung aus der lokalen Vorschau (scripts/vorschau-konto.sh start), mit erfundenen Daten.
//   node scripts/vorschau-bilder.mjs --ziel <ordner> [--nur <muster>] [--breiten 1280,1024,768]
// Je Rolle (Admin und Klassenlehrkraft, Lehrkraft ohne Klassenleitung, Lehrkraft mit offenem Antrag, Kind, abgemeldet) wird neu angemeldet
// (ohne Passwort, über den Steuer-Port der Vorschau), dann entstehen ganzseitige PNGs in 1280 (Laptop), 1024 (iPad quer) und 768 (iPad hoch).
// Die Druckansicht der Klasse kommt als PDF (A4 quer) und als PNG (Druckmedium). Am Ende steht index.md im Zielordner.
// Seiten mit `schritt` öffnen vorher etwas (Reiter, Hauptmenü, Dialog Anmeldecodes); `ansicht` nimmt nur den sichtbaren Bereich (Menü, Dialog),
// `hoehe` setzt dafür die Fensterhöhe, `element` nimmt nur einen Bereich der Seite, `ua` lädt die Seite als anderes Gerät (iPad in Safari).
// `druckkarte` holt die Karten der Anmeldecodes als PDF vom Server (Typst) und legt die erste Seite als PNG daneben (sips).
// Achtung: „klasse-codes-ausstellen“ und „klasse-codes-zurueckgezogen“ ändern die Daten der Vorschau (Codes ausstellen und zurückziehen).
// Playwright liegt nicht im Repo: es wird aus einem vorhandenen Ordner geladen (PLAYWRIGHT_MODUL, Standard ~/Documents/GitHub/nutrotto/node_modules/playwright),
// die Browser kommen aus ~/Library/Caches/ms-playwright. Nur Zugriffe auf 127.0.0.1 und localhost.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const argumente = process.argv.slice(2);
const wert = (name) => { const i = argumente.indexOf(name); return i >= 0 ? argumente[i + 1] : undefined; };
const ziel = wert("--ziel");
if (!ziel) { console.error("Aufruf: node scripts/vorschau-bilder.mjs --ziel <ordner> [--nur <muster>] [--breiten 1280,1024,768]"); process.exit(2); }
const nur = wert("--nur") ? new RegExp(wert("--nur"), "i") : null;
const BREITEN = (wert("--breiten") ?? "1280,1024,768").split(",").map(Number).filter(Boolean);
const HOEHEN = { 1280: 800, 1024: 768, 768: 1024 };
const MAX_HOEHE = 9000;
const BREITEN_NAMEN = { 1280: "Laptop", 1024: "iPad quer", 768: "iPad hoch" };

const ordner = path.resolve(process.env.VORSCHAU_ORDNER?.trim() || path.join(os.tmpdir(), "merici-vorschau-konto"));
const bereitDatei = path.join(ordner, "bereit.json");
if (!fs.existsSync(bereitDatei)) { console.error(`Die Vorschau läuft nicht (${bereitDatei} fehlt). Zuerst: scripts/vorschau-konto.sh start`); process.exit(1); }
const bereit = JSON.parse(fs.readFileSync(bereitDatei, "utf8"));
const personen = JSON.parse(fs.readFileSync(path.join(ordner, "personen.json"), "utf8"));

const require = createRequire(import.meta.url);
const playwrightPfad = process.env.PLAYWRIGHT_MODUL?.trim() || path.join(os.homedir(), "Documents/GitHub/nutrotto/node_modules/playwright");
const { chromium } = require(playwrightPfad);

const ADRESSE = bereit.adresse; // http://localhost:<port>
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

const SEITEN = [
  // abgemeldet
  { id: "start-ohne-fach-abgemeldet", rolle: "abgemeldet", pfad: "/", seite: "Startseite ohne Fach, abgemeldet" },
  { id: "login-mathe", rolle: "abgemeldet", pfad: "/mathe/", seite: "Anmeldeseite" },
  { id: "login-anmeldecode", rolle: "abgemeldet", pfad: "/mathe/#code=ACDEFH34", seite: "Anmeldeseite mit Anmeldecode aus dem QR-Link" },
  { id: "start-ohne-fach-code", rolle: "abgemeldet", pfad: "/anmelden", seite: "Startseite ohne Fach mit Code-Eingabe (/anmelden)" },
  { id: "start-ohne-fach-code-qr", rolle: "abgemeldet", pfad: "/anmelden#code=ACDE-FH34-KMNP", seite: "Startseite ohne Fach mit Code aus dem QR-Code der Karte „Merici“" },
  // Admin und Klassenlehrkraft
  { id: "start-ohne-fach", rolle: "admin", pfad: "/", seite: "Startseite ohne Fach, angemeldet" },
  { id: "lehrkraft-start", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "Startseite der Lehrkraft mit Banner Testsystem" },
  { id: "mein-konto", rolle: "admin", pfad: hash("/konto"), seite: "Mein Konto (Zuordnungen, Klassenleitung, Antrag)" },
  { id: "mein-konto-benachrichtigungen", rolle: "admin", pfad: hash("/konto"), seite: "Mein Konto der Lehrkraft, ab dem Abschnitt Benachrichtigungen", ab: "Benachrichtigungen" },
  { id: "hauptmenue", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "Hauptmenü der Lehrkraft mit „Alle Fächer“", schritt: menueOeffnen, ansicht: true },
  { id: "benachrichtigungen-fach", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "Benachrichtigungen in der Fach-App (Lehrkraft, Mathe)", schritt: menueEintrag("Benachrichtigungen"), ansicht: true, hoehe: 1100 },
  { id: "klasse-codes", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Mathe, Klasse 7c, Einstellungen: Anmeldecodes (offene Codes, weitere Codes)", schritt: codesOeffnen, ansicht: true, hoehe: 1800 },
  { id: "klasse-codes-neu-ausstellen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: Rückfrage „neu ausstellen“", schritt: async (seite) => { await codesOeffnen(seite); await codeZeile(seite, codeKind()).getByRole("button", { name: /neu ausstellen/ }).first().click(); await seite.waitForTimeout(300); }, ansicht: true, hoehe: 1800 },
  { id: "klasse-codes-alle-zurueckziehen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: Rückfrage „alle offenen Codes zurückziehen“", schritt: async (seite) => { await codesOeffnen(seite); await seite.locator(".lc-offen").getByRole("button", { name: /zurückziehen/ }).first().click(); await seite.waitForTimeout(300); }, ansicht: true, hoehe: 1800 },
  { id: "klasse-codes-nachdruck", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: Code anzeigen und nachdrucken", schritt: async (seite) => { await codesOeffnen(seite); await codeZeile(seite, codeKind()).getByRole("button", { name: /anzeigen/ }).first().click(); await seite.locator(".lc-table").first().waitFor(); await seite.waitForTimeout(400); }, ansicht: true, hoehe: 1400, druckkarte: true },
  { id: "klasse-codes-ausstellen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: zwei Codes für alle Fächer ausgestellt", schritt: codesAusstellen, ansicht: true, hoehe: 1400 },
  { id: "klasse-codes-zurueckgezogen", rolle: "admin", pfad: matheKlasse("einstellungen"), seite: "Anmeldecodes: einen eigenen Code zurückgezogen (zweites Kind aus dem Ausstellen)", schritt: async (seite) => { await codesOeffnen(seite); const z = codeZeile(seite, ausgestellt?.[1] ?? ""); if (await z.getByRole("button", { name: "zurückziehen" }).count()) { await z.getByRole("button", { name: "zurückziehen" }).first().click(); await seite.waitForTimeout(1000); await ruhe(seite); } }, ansicht: true, hoehe: 1800 },
  { id: "alle-faecher-start", rolle: "admin", pfad: hash("/lehrkraft/alle-faecher"), seite: "Alle Fächer, Start" },
  { id: "alle-faecher-schule", rolle: "admin", pfad: hash("/lehrkraft/alle-faecher/schule"), seite: "Alle Fächer, Schule" },
  { id: "klasse-hinweise", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(klasseVorschau.key)}`), seite: "Klasse 7c, Reiter Hinweise der Woche" },
  { id: "klasse-matrix", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(klasseVorschau.key)}`), seite: "Klasse 7c, Reiter Matrix", schritt: wartenAufReiter("Matrix") },
  { id: "klasse-zusammenfassung", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(klasseVorschau.key)}`), seite: "Klasse 7c, Reiter Zusammenfassung", schritt: wartenAufReiter("Zusammenfassung") },
  { id: "klasse-11a-hinweise", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(klasseKey("Klasse11a"))}`), seite: "Klasse 11a (kleine Klasse), Hinweise der Woche" },
  { id: "klasse-10c-matrix", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(klasseKey("Klasse10c"))}`), seite: "Klasse 10c (zwei Fächer, eines ohne Zuweisung), Matrix", schritt: wartenAufReiter("Matrix") },
  { id: "kind", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/kind/${enc(personen.kindMitKonto)}`), seite: "Ein Kind über alle Fächer" },
  { id: "kind-fach", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/kind-fach/${enc(personen.kindOhneKonto.fach)}/${enc(personen.kindOhneKonto.userId)}`), seite: "Ein Kind ohne Verknüpfung, nur ein Fach" },
  { id: "klasse-druck", rolle: "admin", pfad: hash(`/lehrkraft/alle-faecher/klasse/${enc(klasseVorschau.key)}`), seite: "Druckansicht der Klasse 7c", druck: true },
  { id: "verwaltung-konten", rolle: "admin", pfad: hash("/lehrkraft/verwaltung/konto"), seite: "Verwaltung, Reiter Konten (Vorschläge, Sperre, Auskunft, Klassenleitung)" },
  { id: "verwaltung-konten-codes", rolle: "admin", pfad: hash("/lehrkraft/verwaltung/konto"), seite: "Verwaltung, Konten, Personen: Kind mit zwei Anmeldecodes (alle Codes einer Person)", schritt: personSuchen, element: "section[aria-labelledby=ka-personen]" },
  { id: "verwaltung-konten-codes-zurueckziehen", rolle: "admin", pfad: hash("/lehrkraft/verwaltung/konto"), seite: "Verwaltung, Konten: Rückfrage „Codes zurückziehen“ (alle Codes einer Person)", schritt: async (seite) => { await personSuchen(seite); await seite.locator("section[aria-labelledby=ka-personen]").getByRole("button", { name: /Codes? zurückziehen/ }).first().click({ timeout: 5000 }); await seite.getByRole("dialog").first().waitFor(); await seite.waitForTimeout(300); }, ansicht: true },
  { id: "verwaltung-konten-plattform", rolle: "admin", pfad: hash("/lehrkraft/verwaltung/konto"), seite: "Verwaltung, Reiter Konten, ab dem Bereich Plattform (Zweifelsfälle, Klassenleitung, Anträge, Auskunft)", ab: "Plattform" },
  // Lehrkraft ohne Klassenleitung
  { id: "lehrkraft-start", rolle: "lehrkraft", pfad: hash("/lehrkraft/klassen"), seite: "Startseite der Lehrkraft ohne Klassenleitung" },
  { id: "mein-konto", rolle: "lehrkraft", pfad: hash("/konto"), seite: "Mein Konto einer Lehrkraft ohne Klassenleitung (Antrag stellen)" },
  { id: "mein-konto-benachrichtigungen", rolle: "lehrkraft", pfad: hash("/konto"), seite: "Mein Konto einer Lehrkraft ohne Klassenleitung, ab dem Abschnitt Benachrichtigungen", ab: "Benachrichtigungen" },
  { id: "alle-faecher-start", rolle: "lehrkraft", pfad: hash("/lehrkraft/alle-faecher"), seite: "Alle Fächer ohne Klassenleitung" },
  // Lehrkraft mit offenem Antrag
  { id: "mein-konto", rolle: "antrag", pfad: hash("/konto"), seite: "Mein Konto mit offenem Antrag auf Klassenleitung" },
  { id: "alle-faecher-start", rolle: "antrag", pfad: hash("/lehrkraft/alle-faecher"), seite: "Alle Fächer mit offenem Antrag" },
  // Kind
  { id: "start", rolle: "kind", pfad: "/mathe/", seite: "Startseite des Kindes" },
  { id: "mein-konto", rolle: "kind", pfad: hash("/konto"), seite: "Mein Konto eines Kindes (Fächer verknüpft)" },
  { id: "mein-konto-benachrichtigungen", rolle: "kind", pfad: hash("/konto"), seite: "Mein Konto eines Kindes, ab dem Abschnitt Benachrichtigungen", ab: "Benachrichtigungen" },
  { id: "hauptmenue", rolle: "kind", pfad: "/mathe/", seite: "Hauptmenü des Kindes", schritt: menueOeffnen, ansicht: true },
  { id: "benachrichtigungen-fach", rolle: "kind", pfad: "/mathe/", seite: "Benachrichtigungen in der Fach-App (Kind, Mathe)", schritt: menueEintrag("Benachrichtigungen"), ansicht: true, hoehe: 1100 },
  { id: "start-ohne-fach", rolle: "kind", pfad: "/", seite: "Startseite ohne Fach, Kind angemeldet (Mitteilungen der Merici-App)" },
  { id: "start-ohne-fach-ipad", rolle: "kind", pfad: "/", seite: "Startseite ohne Fach auf dem iPad in Safari: Hinweis zum Installieren der Merici-App", ua: IPAD },
];

// ---------------------------------------------------------------------------------------------------------------------------------

fs.mkdirSync(ziel, { recursive: true });
const browser = await chromium.launch();
const zeilen = [];
let fehler = 0;

async function ruhe(seite) {
  await seite.waitForLoadState("networkidle").catch(() => {});
  // Ladeanzeigen abwarten (bis zu 8 s), dann kurz setzen lassen
  for (let i = 0; i < 32; i++) {
    const laedt = await seite.evaluate(() => /Lädt|wird geladen|wird gerechnet|gefragt|Moment/i.test(document.body.innerText) && document.body.innerText.length < 4000).catch(() => false);
    if (!laedt) break;
    await seite.waitForTimeout(250);
  }
  await seite.waitForTimeout(600);
}

/** Prüft grob, ob die Seite wirklich Inhalt zeigt (nicht die Anmeldeseite, nicht leer, kein Fehler) */
async function pruefe(seite, rolle) {
  const text = (await seite.evaluate(() => document.body.innerText).catch(() => "")) ?? "";
  const hinweise = [];
  if (text.trim().length < 80) hinweise.push("fast leer");
  if (rolle !== "abgemeldet" && /Mit IServ anmelden/.test(text) && !/Überall abmelden|Abmelden/.test(text)) hinweise.push("zeigt die Anmeldeseite");
  if (/nicht gefunden|404|Etwas ist schiefgelaufen|Fehler beim Laden|Unerwarteter Fehler/i.test(text)) hinweise.push("zeigt eine Fehlermeldung");
  return hinweise;
}

async function anmelden(kontext, rolle) {
  const antwort = await fetch(`${bereit.steuer}/als/${rolle}`);
  if (!antwort.ok) throw new Error(`Steuer-Port kennt die Rolle ${rolle} nicht`);
  const seite = await kontext.newPage();
  await seite.goto(`${ADRESSE}/mathe/auth/iserv/login`, { waitUntil: "load" });
  await seite.waitForURL((u) => u.href.startsWith(`${ADRESSE}/mathe/`) && !u.pathname.includes("/auth/"), { timeout: 20000 });
  await ruhe(seite);
  await seite.close();
}

const rollen = [...new Set(SEITEN.map((s) => s.rolle))];
for (const rolle of rollen) {
  const seiten = SEITEN.filter((s) => s.rolle === rolle && (!nur || nur.test(`${rolle}/${s.id}`) || nur.test(s.seite)));
  if (!seiten.length) continue;
  const kontext = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", timezoneId: "Europe/Berlin", reducedMotion: "reduce", acceptDownloads: false, ignoreHTTPSErrors: true });
  // nichts außerhalb des eigenen Rechners: jede Anfrage an eine fremde Adresse bricht ab
  // Mitteilungen gelten als erlaubt (sonst zeigt Chromium ohne Fenster „blockiert“, das sähe man auf einem echten Gerät erst nach einer Ablehnung)
  await kontext.grantPermissions(["notifications"], { origin: ADRESSE }).catch(() => {});
  await kontext.route((url) => !["localhost", "127.0.0.1"].includes(url.hostname), (route) => route.abort());
  try {
    if (rolle !== "abgemeldet") await anmelden(kontext, rolle);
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
    for (const breite of BREITEN) {
      await seite.setViewportSize({ width: breite, height: s.hoehe ?? HOEHEN[breite] ?? 900 });
      await seite.emulateMedia({ media: "screen" });
      await seite.goto("about:blank");
      await seite.goto(`${ADRESSE}${s.pfad}`, { waitUntil: "load" });
      await ruhe(seite);
      // Einführungstour (Kinder, Lehrkräfte) würde die Seite verdecken
      const keineTour = seite.getByRole("button", { name: "Nicht mehr fragen" });
      if (await keineTour.count()) { await keineTour.first().click().catch(() => {}); await seite.waitForTimeout(300); }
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
      if (hoehe > MAX_HOEHE && !s.ansicht && !s.element) hinweise.push(`gekürzt (Seite ${Math.round(hoehe)} px hoch, Bild ${MAX_HOEHE} px)`);
      zeilen.push({ seite: s.seite, rolle, breite, datei: path.relative(ziel, datei), hinweise });
      console.log(`${rolle}/${s.id} ${breite}${hinweise.length ? `  ACHTUNG: ${hinweise.join(", ")}` : ""}`);
      if (hinweise.some((h) => !h.startsWith("gekürzt"))) fehler++;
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
          const { spawnSync } = await import("node:child_process");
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
    if (s.druck) {
      // Druckansicht: A4 quer, Druckmedium wie beim Drucken aus dem Browser
      await seite.setViewportSize({ width: 1123, height: 794 });
      await seite.goto("about:blank");
      await seite.goto(`${ADRESSE}${s.pfad}`, { waitUntil: "load" });
      await ruhe(seite);
      await seite.emulateMedia({ media: "print" });
      await seite.waitForTimeout(400);
      const dir = path.join(ziel, rolle);
      const png = path.join(dir, `${s.id}-druck.png`);
      const pdf = path.join(dir, `${s.id}-druck.pdf`);
      await seite.screenshot({ path: png, fullPage: true });
      await seite.pdf({ path: pdf, format: "A4", landscape: true, printBackground: true, margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" } });
      zeilen.push({ seite: `${s.seite} (Druckmedium, PNG)`, rolle, breite: "A4 quer", datei: path.relative(ziel, png), hinweise: [] });
      zeilen.push({ seite: `${s.seite} (PDF)`, rolle, breite: "A4 quer", datei: path.relative(ziel, pdf), hinweise: [] });
      console.log(`${rolle}/${s.id} Druck`);
      await seite.emulateMedia({ media: "screen" });
    }
    if (seite !== hauptseite) await seite.close();
  }
  await kontext.close();
}
await browser.close();

const md = [
  "# Bilder der Vorschau der einheitlichen Anmeldung",
  "",
  `Erzeugt mit erfundenen Daten. Breiten: ${BREITEN.map((b) => `${b} (${BREITEN_NAMEN[b] ?? "frei"})`).join(", ")}.`,
  "",
  "| Seite | Rolle | Breite | Pfad | Hinweis |",
  "| --- | --- | --- | --- | --- |",
  ...zeilen.map((z) => `| ${z.seite} | ${z.rolle} | ${z.breite} | ${path.resolve(ziel, z.datei)} | ${z.hinweise.join(", ") || ""} |`),
  "",
];
fs.writeFileSync(path.join(ziel, "index.md"), md.join("\n"));
console.log(`${zeilen.length} Bilder und Dateien in ${path.resolve(ziel)}, Hinweise: ${fehler}`);
process.exit(fehler ? 3 : 0);
