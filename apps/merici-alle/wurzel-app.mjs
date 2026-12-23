// Die Merici-App als Ganzes (Plan einheitliche Anmeldung, Paket 16): Manifest und Service Worker an der Wurzel, damit sich „Merici“ von der
// Startseite ohne Fach auf den Home-Bildschirm legen lässt. Die Fachseiten /mathe/, /physik/ … liegen im Bereich „/“: Ein Fachwechsel bleibt
// in der installierten App. Von einer Fachseite aus installiert man weiter die Fach-App (eigenes Manifest mit Fach-Bereich).
//
// Nur im gemeinsamen Container mit Konto-Schicht und mindestens einem Fach mit KONTO_SITZUNG=an (wurzelAppFach). Sonst gibt es weder
// /manifest.webmanifest noch /sw.js, und die Startseite bleibt eine reine Übersicht.
//
// Der Service Worker an der Wurzel zeigt die Mitteilungen aller Fächer (Push-Abo der Konto-Person, packages/kern/server/konto/push-konto.ts),
// öffnet beim Antippen die Fachseite /<fach>/#/… und zeigt, wo der Browser es kann, die Summe offener Hausaufgaben aller Fächer am Symbol
// (Badging API). Ohne Zwischenspeicher für Seiten: Die Startseite und die Fächer kommen immer frisch vom Server.
// Ohne Abhängigkeiten (nur Node), wie der Verteiler.

import { kontoSitzungFaecher } from "./faecher.mjs";

const AN = ["an", "ein", "ja", "true", "1", "on"];
const istAn = (wert) => AN.includes(String(wert ?? "").trim().toLowerCase());

export const WURZEL_MANIFEST = "/manifest.webmanifest";
export const WURZEL_SW = "/sw.js";

/**
 * Fach, über das die Startseite die Mitteilungen der Merici-App anmeldet (/<fach>/api/konto/push), oder null: dann gibt es die Merici-App als
 * Ganzes nicht. Verlangt Konto-Schicht, mindestens zwei Fächer und ein Fach mit Konto-Sitzung (KONTO_SITZUNG an, je Fach vor gemeinsam);
 * zuerst das Standardfach, sonst das erste solche Fach.
 */
export function wurzelAppFach(env, faecher, standard, gesperrt = []) {
  if (!istAn(env.KONTO_SCHICHT) || faecher.length < 2) return null;
  // ein Fach nur für Plattform-Admins (FAECHER_NUR_ADMIN) ist nie das Wurzel-Fach
  const mitSitzung = kontoSitzungFaecher(env, faecher).filter((f) => !gesperrt.includes(f));
  if (!mitSitzung.length) return null;
  return mitSitzung.includes(standard) ? standard : mitSitzung[0];
}

/** Manifest der Merici-App: Bereich und Start „/“, damit alle Fächer darin liegen. PNG-Symbole mit 192 und 512 px braucht Chrome (Android) zum Installieren. */
export function wurzelManifest() {
  return JSON.stringify({
    id: "/",
    name: "Merici",
    short_name: "Merici",
    description: "Alle Fächer in einer App, mit allen Mitteilungen.",
    lang: "de",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f6f5f2",
    theme_color: "#f6f5f2",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
      { src: "/merici-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  }, null, 2);
}

/**
 * Ziel beim Antippen einer Mitteilung: nur Adressen desselben Ursprungs (Pfade wie /physik/#/hausaufgaben), alles andere führt auf die
 * Startseite. Steht als Text im Service Worker (gleiche Funktion, hier testbar).
 */
export function wurzelZiel(url, origin) {
  const start = origin + "/";
  if (typeof url !== "string" || !url) return start;
  let u;
  try { u = new URL(url, start); } catch (e) { return start; }
  if (u.origin !== origin || (u.protocol !== "https:" && u.protocol !== "http:")) return start;
  return u.href;
}

/** Summe offener Hausaufgaben aus dem Stand je Fach (ungültige Werte zählen nicht) */
export function badgeSumme(stand) {
  let n = 0;
  if (!stand || typeof stand !== "object") return 0;
  for (const fach of Object.keys(stand)) {
    const wert = stand[fach];
    if (/^[a-z-]+$/.test(fach) && typeof wert === "number" && Number.isFinite(wert) && wert > 0) n += Math.floor(wert);
  }
  return n;
}

/** Skript des Service Workers an der Wurzel (Bereich /) */
export function wurzelServiceWorker() {
  return `// Merici: Hintergrunddienst an der Wurzel (apps/merici-alle/wurzel-app.mjs). Mitteilungen aller Fächer, Zähler am Symbol.
const wurzelZiel = ${wurzelZiel.toString()};
const badgeSumme = ${badgeSumme.toString()};
const STAND_SPEICHER = "merici-stand";
const STAND_ADRESSE = "/__merici-stand";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

async function liesStand() {
  try {
    const speicher = await caches.open(STAND_SPEICHER);
    const antwort = await speicher.match(STAND_ADRESSE);
    return antwort ? await antwort.json() : {};
  } catch (e) { return {}; }
}

/** offene Hausaufgaben je Fach merken und die Summe am Symbol zeigen (wo der Browser es kann) */
async function setzeStand(teil) {
  const stand = Object.assign(await liesStand(), teil);
  try {
    const speicher = await caches.open(STAND_SPEICHER);
    await speicher.put(STAND_ADRESSE, new Response(JSON.stringify(stand), { headers: { "Content-Type": "application/json" } }));
  } catch (e) { /* ohne Speicher nur die Anzeige */ }
  const n = badgeSumme(stand);
  try {
    if ("setAppBadge" in self.navigator) { if (n > 0) await self.navigator.setAppBadge(n); else await self.navigator.clearAppBadge(); }
  } catch (e) { /* Zähler am Symbol gibt es hier nicht */ }
}

const gueltigerStand = (offen) => {
  const aus = {};
  if (!offen || typeof offen !== "object") return aus;
  for (const fach of Object.keys(offen)) if (/^[a-z-]+$/.test(fach) && typeof offen[fach] === "number") aus[fach] = offen[fach];
  return aus;
};

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : "" }; }
  const aufgaben = [self.registration.showNotification(data.title || "Merici", {
    body: data.body || "",
    icon: "/apple-touch-icon.png",
    badge: "/apple-touch-icon.png",
    tag: data.tag || undefined,
    data: { url: wurzelZiel(data.url, self.location.origin) },
  })];
  if (typeof data.fach === "string" && typeof data.offen === "number") aufgaben.push(setzeStand(gueltigerStand({ [data.fach]: data.offen })));
  event.waitUntil(Promise.all(aufgaben));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = wurzelZiel(event.notification.data && event.notification.data.url, self.location.origin);
  event.waitUntil((async () => {
    const offen = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of offen) {
      try {
        // navigate gelingt nur bei Fenstern dieses Dienstes; sonst öffnet openWindow die Seite (in der installierten App im Bereich „/“)
        const neu = "navigate" in client ? await client.navigate(url) : null;
        if (neu) { await neu.focus(); return; }
      } catch (e) { /* nächstes Fenster */ }
    }
    await self.clients.openWindow(url);
  })());
});

// Stand von der Startseite (offene Hausaufgaben je Fach, beim Öffnen frisch gelesen)
self.addEventListener("message", (event) => {
  const daten = event.data;
  if (daten && daten.art === "stand") event.waitUntil(setzeStand(gueltigerStand(daten.offen)));
});
`;
}

/**
 * Startseite mit oder ohne die Teile der Merici-App: mit `apiFach` der Verweis auf das Manifest und das Fach der Anmeldung (Meta
 * „merici-push-fach“ für mitteilungen.js); ohne ihn verschwinden Skript und Abschnitt „Mitteilungen“ (der Knopf dazu bleibt versteckt).
 */
export function startseiteWurzelTeile(html, apiFach) {
  if (apiFach) {
    return html
      .replace(/(<link rel="apple-touch-icon"[^>]*>)/, `$1\n    <link rel="manifest" href="manifest.webmanifest" />`)
      .replace(/(<meta name="merici-standard"[^>]*>)/, `$1\n    <meta name="merici-push-fach" content="${apiFach}" />`);
  }
  return html
    .replace(/\s*<script src="mitteilungen\.js" defer><\/script>/, "")
    .replace(/\s*<section id="mitteilungen"[\s\S]*?<\/section>/, "");
}

/** Abmelden nach Inaktivität (Paket 19): Skript, Stil, Haken und Hinweis nur, wenn ein laufendes Fach Konto-Sitzungen annimmt; sonst ist die Seite wie vorher */
export function startseiteSitzungTeile(html, an) {
  if (an) return html;
  return html
    .replace(/\s*<link rel="stylesheet" href="leerlauf\.css" \/>/, "")
    .replace(/\s*<script src="sitzung\.js" type="module"><\/script>/, "")
    .replace(/\s*<p id="leerlauf-hinweis"[\s\S]*?<\/p>/, "")
    .replace(/\s*<label class="geraet-haken"[\s\S]*?<\/label>/g, "");
}

// ---------- Fachunabhängige Verwaltung (Paket 17) ----------
// <PUBLIC_URL>/verwaltung/ zeigt die Schale „Merici Verwaltung“ aus dem Bundle des Wurzel-Fachs (wurzelAppFach): Der Verteiler reicht /verwaltung/…
// ohne das Präfix an dessen Worker weiter, die Seite erkennt den Modus am Pfad und an der Marke „merici-verwaltung“ (die nur der Verteiler setzt).
// Nur mit KONTO_VERWALTUNG (Standard aus) und den Bedingungen der Merici-App; sonst antwortet /verwaltung wie vorher (404).

export const VERWALTUNG = "/verwaltung";

/** Wurzel-Fach der Verwaltung oder null (Schalter aus, keine Konto-Schicht, kein Fach mit Konto-Sitzung, nur ein Fach) */
export function verwaltungAn(env, faecher, standard, gesperrt = []) {
  if (!istAn(env.KONTO_VERWALTUNG)) return null;
  return wurzelAppFach(env, faecher, standard, gesperrt);
}

/**
 * Weg einer Anfrage unter /verwaltung: `umleiten` für /verwaltung ohne Schrägstrich (301 auf /verwaltung/), `weiter` mit dem Pfad im Wurzel-Fach
 * ohne das Präfix (`seite`: die Antwort ist die index.html), `unbekannt` für andere Seiten-Pfade (404 statt der Fach-App über den SPA-Rückfall des
 * Fachs), sonst null. Weiter gehen nur die Seite selbst, /api/… und /auth/… (Anmeldung mit Rückkehr) und Dateien (letztes Segment mit Punkt).
 */
export function verwaltungsWeg(pfad) {
  if (pfad === VERWALTUNG) return { art: "umleiten" };
  if (!pfad.startsWith(VERWALTUNG + "/")) return null;
  const rest = pfad.slice(VERWALTUNG.length) || "/";
  const seite = rest === "/" || rest === "/index.html";
  const letztes = rest.split("/").pop() ?? "";
  if (seite || rest.startsWith("/api/") || rest.startsWith("/auth/") || letztes.includes(".")) return { art: "weiter", pfad: rest, seite };
  return { art: "unbekannt" };
}

/** Kommt eine Anfrage (Referer-Pfad) von einer Seite der Verwaltung? Dann gehören absolute Pfade wie /api/… zum Wurzel-Fach. */
export const istVerwaltungsHerkunft = (pathname) => pathname === VERWALTUNG || String(pathname ?? "").startsWith(VERWALTUNG + "/");

/**
 * Symbole der Verwaltung: eigene Adressen unter /verwaltung/, die der Verteiler aus dem Ordner der Startseite beantwortet. /apple-touch-icon.png ginge
 * nicht: Aus einer Seite der Verwaltung gehören absolute Pfade zum Wurzel-Fach (Referer-Rückfall), das sein eigenes Symbol lieferte.
 */
const VERWALTUNG_SYMBOLE = { [`${VERWALTUNG}/merici-icon.svg`]: "/merici-icon.svg", [`${VERWALTUNG}/merici-touch-icon.png`]: "/apple-touch-icon.png" };
/** Datei der Startseite zu einem Symbol der Verwaltung, sonst null */
export const verwaltungsSymbol = (pfad) => (Object.hasOwn(VERWALTUNG_SYMBOLE, pfad) ? VERWALTUNG_SYMBOLE[pfad] : null);

/**
 * index.html des Wurzel-Fachs unter /verwaltung/, ohne Kennzeichen des Fachs: Titel, Name auf dem Home-Bildschirm, Beschreibung, Farbe der Browserleiste und
 * Symbole werden die der Verwaltung, der Manifest-Link zeigt auf die Merici-App (/manifest.webmanifest, Bereich „/“). Die Marke „merici-verwaltung“ schaltet
 * die Seite in den Verwaltungsmodus (ohne sie bleibt die Seite die Fach-App, etwa im Einzel-Container), data-verwaltung an <html> die neutralen Farben
 * (packages/kern/src/ui/verwaltung/verwaltung.css; dieselben Hintergrundfarben wie hier in theme-color).
 */
export function verwaltungSeite(html) {
  // erst alles Fach-Eigene heraus (Reihenfolge und Schreibweise der Attribute egal), dann ein fester Kopf
  const ohne = String(html)
    .replace(/\s*<title>[\s\S]*?<\/title>/gi, "")
    .replace(/\s*<meta\b[^>]*\bname="(?:theme-color|description|apple-mobile-web-app-title|application-name)"[^>]*>/gi, "")
    .replace(/\s*<link\b[^>]*\brel="(?:manifest|icon|shortcut icon|mask-icon|apple-touch-icon)"[^>]*>/gi, "");
  const kopf = [
    '<meta name="merici-verwaltung" content="an" />',
    "<title>Merici Verwaltung</title>",
    '<meta name="description" content="Merici Verwaltung. Konten, Rollen und Einstellungen für alle Fächer." />',
    '<meta name="apple-mobile-web-app-title" content="Merici" />',
    '<meta name="theme-color" content="#f6f5f2" media="(prefers-color-scheme: light)" />',
    '<meta name="theme-color" content="#171917" media="(prefers-color-scheme: dark)" />',
    `<link rel="manifest" href="${WURZEL_MANIFEST}" />`,
    `<link rel="icon" href="${VERWALTUNG}/merici-icon.svg" type="image/svg+xml" />`,
    `<link rel="apple-touch-icon" href="${VERWALTUNG}/merici-touch-icon.png" />`,
  ];
  return ohne
    .replace(/<html\b([^>]*)>/i, '<html$1 data-verwaltung="an">')
    .replace(/(<meta charset[^>]*>)|<head\b[^>]*>(?![\s\S]*<meta charset)/i, (treffer) => `${treffer}\n    ${kopf.join("\n    ")}`);
}
