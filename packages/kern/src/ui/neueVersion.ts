// Neue Version der App erkennen: Ein vorher geöffneter Tab (oder die App auf dem iPad) kennt nach einem Deploy neue Übungen noch
// nicht, bekommt sie aber schon in Plänen vom Server. Er zeigte sie dann als „gerade nicht verfügbar“ (Meldung einer Schülerin
// vom 15.12.2026). Deshalb: Taucht eine unbekannte Übung auf, die Startseite der App frisch holen und ihr Startskript mit dem
// eigenen vergleichen. Nur wenn es ein anderes ist, gibt es eine neue Version, und die Seite lädt einmal neu.

import { useEffect } from "react";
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

const ABSTAND_MS = 60_000;
let zuletzt = -Infinity;

async function pruefeNeueVersion(): Promise<void> {
  if (!import.meta.env?.PROD || Date.now() - zuletzt < ABSTAND_MS) return;
  zuletzt = Date.now();
  try {
    const eigenes = startskript([...document.querySelectorAll("script[src]")].map((script) => script.outerHTML).join(""));
    const antwort = await fetch(mitBasis("/"), { cache: "no-store" });
    if (antwort.ok && istNeueVersion(eigenes, startskript(await antwort.text()))) reloadForNewVersion();
  } catch {
    /* offline: die Anzeige „gerade nicht verfügbar“ bleibt */
  }
}

/** Seite neu laden, wenn `unbekannt` (Übung fehlt im Katalog dieses Stands) und der Server schon eine neue Version ausliefert */
export function useNeueVersionBei(unbekannt: boolean): void {
  useEffect(() => {
    if (unbekannt) void pruefeNeueVersion();
  }, [unbekannt]);
}
