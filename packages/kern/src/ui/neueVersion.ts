// Neue Version der App erkennen, für alle Fächer (eingerichtet in pwa.ts beim Start, die Apps müssen nichts tun): Ein vorher
// geöffneter Tab (oder die App auf dem iPad) kennt nach einem Deploy neue Übungen noch nicht, bekommt sie aber schon in Plänen vom
// Server und zeigte sie als „gerade nicht verfügbar“ (Meldung einer Schülerin vom 15.12.2026).
//
// Beim Zurückkehren in den Tab und beim Seitenwechsel wird deshalb die Startseite der App frisch geholt und ihr Startskript mit dem
// eigenen verglichen (höchstens einmal je Minute). Ist es ein anderes, lädt die Seite neu, aber nur auf Übersichtsseiten: nie in
// einer Runde, einem Test, einem Editor, bei offenem Dialog oder ausgefülltem Feld. Sonst wartet das Neuladen auf die nächste Übersicht.

import { mitBasis } from "../basis";
import { reloadForNewVersion } from "./ErrorBoundary";

/** Dateiname des Startskripts in einer gebauten index.html („index-BEAQ6GNc.js“); null = keins gefunden (z. B. unter Vite, Fehlerseite) */
export function startskript(html: string): string | null {
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    if (!/\btype=["']?module\b/i.test(tag)) continue;
    const name = /\bsrc=["']?[^"'\s>]*\/assets\/([^"'\s>/?#]+\.js)/i.exec(tag)?.[1];
    if (name) return name;
  }
  return null;
}

/** Gibt es eine neue Version? Nur wenn beide Startskripte bekannt und verschieden sind. */
export const istNeueVersion = (eigenes: string | null, aktuelles: string | null): boolean =>
  eigenes !== null && aktuelles !== null && eigenes !== aktuelles;

/**
 * Übersichtsseite, auf der Neuladen nichts verliert? Adressen wie in src/ui/router.ts der Apps (in allen Fächern gleich): Startseite,
 * Hausaufgaben, Trainingsplan, Hausaufgabe mit mehreren Teilen. Einträge und Runden darunter (…/e/4-0/5/l2) zählen nicht dazu.
 */
export function istUebersicht(hash: string): boolean {
  const pfad = hash.replace(/^#?\/?/, "").replace(/\?.*$/, "").replace(/\/$/, "");
  return pfad === "" || pfad === "hausaufgaben" || /^(klasse-seite|tp|uebungsseite|hausaufgabe)\/[^/]+$/.test(pfad);
}

/** Offener Dialog oder ausgefülltes Textfeld: hier ginge beim Neuladen etwas verloren */
function etwasOffen(): boolean {
  if (document.querySelector("dialog[open], [role=dialog]")) return true;
  return [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea")]
    .some((feld) => feld.value !== "");
}

const ABSTAND_MS = 60_000;
let zuletzt = 0;
let neu = false;

const ladeWennSicher = () => {
  if (neu && document.visibilityState === "visible" && istUebersicht(location.hash) && !etwasOffen()) reloadForNewVersion();
};

async function pruefe(): Promise<void> {
  if (document.visibilityState !== "visible") return;
  if (!neu && Date.now() - zuletzt >= ABSTAND_MS) {
    zuletzt = Date.now();
    try {
      const eigenes = startskript([...document.querySelectorAll("script[src]")].map((script) => script.outerHTML).join(""));
      const antwort = await fetch(mitBasis("/"), { cache: "no-store" });
      if (antwort.ok) neu = istNeueVersion(eigenes, startskript(await antwort.text()));
    } catch {
      /* offline: beim nächsten Mal */
    }
  }
  ladeWennSicher();
}

let eingerichtet = false;
/** Einmal beim Start (registerServiceWorker in pwa.ts, nur im gebauten Stand) */
export function watchNeueVersion(): void {
  if (eingerichtet) return;
  eingerichtet = true;
  zuletzt = Date.now(); // gerade frisch geladen
  const los = () => void pruefe();
  document.addEventListener("visibilitychange", los);
  window.addEventListener("focus", los);
  window.addEventListener("hashchange", los);
}
