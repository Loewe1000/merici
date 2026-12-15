// Screenshots der neuen Seiten der einheitlichen Anmeldung aus der lokalen Vorschau (scripts/vorschau-konto.sh start), mit erfundenen Daten.
//   node scripts/vorschau-bilder.mjs --ziel <ordner> [--nur <muster>] [--breiten 1280,1024,768]
// Je Rolle (Admin und Klassenlehrkraft, Lehrkraft ohne Klassenleitung, Lehrkraft mit offenem Antrag, Kind, abgemeldet) wird neu angemeldet
// (ohne Passwort, über den Steuer-Port der Vorschau), dann entstehen ganzseitige PNGs in 1280 (Laptop), 1024 (iPad quer) und 768 (iPad hoch).
// Die Druckansicht der Klasse kommt als PDF (A4 quer) und als PNG (Druckmedium). Am Ende steht index.md im Zielordner.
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

const SEITEN = [
  // abgemeldet
  { id: "start-ohne-fach-abgemeldet", rolle: "abgemeldet", pfad: "/", seite: "Startseite ohne Fach, abgemeldet" },
  { id: "login-mathe", rolle: "abgemeldet", pfad: "/mathe/", seite: "Anmeldeseite" },
  { id: "login-anmeldecode", rolle: "abgemeldet", pfad: "/mathe/#code=ACDEFH34", seite: "Anmeldeseite mit Anmeldecode aus dem QR-Link" },
  // Admin und Klassenlehrkraft
  { id: "start-ohne-fach", rolle: "admin", pfad: "/", seite: "Startseite ohne Fach, angemeldet" },
  { id: "lehrkraft-start", rolle: "admin", pfad: hash("/lehrkraft/klassen"), seite: "Startseite der Lehrkraft mit Banner Testsystem" },
  { id: "mein-konto", rolle: "admin", pfad: hash("/konto"), seite: "Mein Konto (Zuordnungen, Klassenleitung, Antrag)" },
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
  { id: "verwaltung-konten-plattform", rolle: "admin", pfad: hash("/lehrkraft/verwaltung/konto"), seite: "Verwaltung, Reiter Konten, ab dem Bereich Plattform (Zweifelsfälle, Klassenleitung, Anträge, Auskunft)", ab: "Plattform" },
  // Lehrkraft ohne Klassenleitung
  { id: "lehrkraft-start", rolle: "lehrkraft", pfad: hash("/lehrkraft/klassen"), seite: "Startseite der Lehrkraft ohne Klassenleitung" },
  { id: "mein-konto", rolle: "lehrkraft", pfad: hash("/konto"), seite: "Mein Konto einer Lehrkraft ohne Klassenleitung (Antrag stellen)" },
  { id: "alle-faecher-start", rolle: "lehrkraft", pfad: hash("/lehrkraft/alle-faecher"), seite: "Alle Fächer ohne Klassenleitung" },
  // Lehrkraft mit offenem Antrag
  { id: "mein-konto", rolle: "antrag", pfad: hash("/konto"), seite: "Mein Konto mit offenem Antrag auf Klassenleitung" },
  { id: "alle-faecher-start", rolle: "antrag", pfad: hash("/lehrkraft/alle-faecher"), seite: "Alle Fächer mit offenem Antrag" },
  // Kind
  { id: "start", rolle: "kind", pfad: "/mathe/", seite: "Startseite des Kindes" },
  { id: "mein-konto", rolle: "kind", pfad: hash("/konto"), seite: "Mein Konto eines Kindes (Fächer verknüpft)" },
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
  await kontext.route((url) => !["localhost", "127.0.0.1"].includes(url.hostname), (route) => route.abort());
  try {
    if (rolle !== "abgemeldet") await anmelden(kontext, rolle);
  } catch (e) {
    console.error(`Anmeldung als ${rolle} fehlgeschlagen: ${e.message}`);
    fehler++;
    await kontext.close();
    continue;
  }
  const seite = await kontext.newPage();
  seite.on("pageerror", (e) => console.error(`  Seitenfehler (${rolle}): ${e.message}`));
  for (const s of seiten) {
    for (const breite of BREITEN) {
      await seite.setViewportSize({ width: breite, height: HOEHEN[breite] ?? 900 });
      await seite.emulateMedia({ media: "screen" });
      await seite.goto("about:blank");
      await seite.goto(`${ADRESSE}${s.pfad}`, { waitUntil: "load" });
      await ruhe(seite);
      // Einführungstour (Kinder, Lehrkräfte) würde die Seite verdecken
      const keineTour = seite.getByRole("button", { name: "Nicht mehr fragen" });
      if (await keineTour.count()) { await keineTour.first().click().catch(() => {}); await seite.waitForTimeout(300); }
      if (s.schritt) await s.schritt(seite);
      const dir = path.join(ziel, rolle);
      fs.mkdirSync(dir, { recursive: true });
      const datei = path.join(dir, `${s.id}-${breite}.png`);
      // sehr lange Seiten (Listen über die ganze Schule) bei MAX_HOEHE abschneiden, damit die Bilder lesbar bleiben
      const gesamt = await seite.evaluate(() => document.documentElement.scrollHeight);
      // „ab“: erst ab der Überschrift mit diesem Text zeigen (lange Seiten, deren interessanter Teil weit unten liegt)
      const start = s.ab ? Math.max(0, (await seite.evaluate((t) => { const h = [...document.querySelectorAll("h2,h3")].find((e) => e.textContent?.trim().startsWith(t)); return h ? h.getBoundingClientRect().top + window.scrollY : 0; }, s.ab)) - 24) : 0;
      const hoehe = gesamt - start;
      await seite.screenshot({ path: datei, fullPage: true, ...(hoehe > MAX_HOEHE || start ? { clip: { x: 0, y: start, width: breite, height: Math.min(hoehe, MAX_HOEHE) } } : {}) });
      const hinweise = await pruefe(seite, rolle);
      if (hoehe > MAX_HOEHE) hinweise.push(`gekürzt (Seite ${Math.round(hoehe)} px hoch, Bild ${MAX_HOEHE} px)`);
      zeilen.push({ seite: s.seite, rolle, breite, datei: path.relative(ziel, datei), hinweise });
      console.log(`${rolle}/${s.id} ${breite}${hinweise.length ? `  ACHTUNG: ${hinweise.join(", ")}` : ""}`);
      if (hinweise.some((h) => !h.startsWith("gekürzt"))) fehler++;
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
