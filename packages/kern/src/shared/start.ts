/**
 * Gemeinsame Startseite der Apps (Fach wählen); Ziel von „Fach wechseln“ im Kontomenü.
 * Die Adresse kommt beim Bauen aus VITE_START_URL (Deploy: START_URL aus deploy.local.env, siehe deploy.example.env);
 * ohne Angabe führt der Eintrag zur Startseite desselben Servers („/“). Zur Laufzeit gilt START_URL des Servers (GET /api/config → startUrl),
 * sobald die Konfiguration geladen ist: `startUrl()` liefert den gültigen Wert.
 */
export const START_URL: string = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_START_URL || "/";

let laufzeit: string | null = null;
export function setzeStartUrl(url: string | undefined) { laufzeit = url && url.length > 0 ? url : null; }
/** Startseite der Fächer: Wert des Servers (Laufzeit), sonst der vom Bauen */
export const startUrl = (): string => laufzeit ?? START_URL;
