/**
 * Stichwörter der Fehlercodes, die nur die Ketten (Format C) und ihre Antwortarten H und V nutzen (3 bis 40 Zeichen).
 * In „Häufige Fehler“ steht davor der Schritt („Schritt 2: …“), siehe zusammenfassung.ts.
 */
export const KETTE_TAGS: Record<string, string> = {
  "start-mitgezaehlt": "erster Ton als Schritt gezählt",
  "stammton-halbtoene": "Halbtöne nach den Tasten gesetzt",
  "zu-viele-markiert": "zu viele Stellen markiert",
  "reihe-zu-kurz": "Reihe mit nur sieben Tönen",
  "startton-falsch": "Reihe beginnt auf anderem Ton",
  "buchstabe-doppelt": "Buchstabe doppelt, einer fehlt",
  "buchstabe-uebersprungen": "Buchstabe in der Reihe übersprungen",
  "oktave-zu-frueh": "Oktavwechsel zu früh",
  "oktave-zu-spaet": "Oktavwechsel zu spät",
  "oktave-nie-gewechselt": "Oktave nie gewechselt",
  "oktave-grundton-oben": "Grundton oben in der falschen Oktave",
};
