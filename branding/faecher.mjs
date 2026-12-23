// Die eine Liste der Fächer: Schlüssel, Name, Kürzel und Fachfarbe (hell und dunkel). Daraus baut branding/icons-bauen.mjs die
// Zeichen aller Apps; der Test packages/kern/server/tests/fach-zeichen.test.ts prüft, dass Dateien und theme.css dazu passen.
// Die Fachfarbe ist nur Wegweiser (Zeichen, getönte Kopfzeile, Kachel der Startseite); Bedienelemente sind überall Merici-Blau.

export const FAECHER = [
  { key: "mathe", name: "Mathe", kuerzel: "Ma", hell: "#2b8c72", dunkel: "#2aba9c" },
  { key: "physik", name: "Physik", kuerzel: "Ph", hell: "#b8541a", dunkel: "#f09042" },
  { key: "informatik", name: "Informatik", kuerzel: "If", hell: "#606c6c", dunkel: "#b0bcbc" },
  { key: "musik", name: "Musik", kuerzel: "Mu", hell: "#6a3fa6", dunkel: "#908acc" },
  { key: "deutsch", name: "Deutsch", kuerzel: "De", hell: "#900642", dunkel: "#fcaec6" },
  { key: "englisch", name: "Englisch", kuerzel: "En", hell: "#0084a8", dunkel: "#6cb4d2" },
  { key: "franzoesisch", name: "Französisch", kuerzel: "Fr", hell: "#8a6084", dunkel: "#b484a8" },
  { key: "spanisch", name: "Spanisch", kuerzel: "Es", hell: "#c08a00", dunkel: "#fccc24" },
  { key: "latein", name: "Latein", kuerzel: "La", hell: "#364e00", dunkel: "#b4de84" },
  // Vorgemerkt, noch ohne App (hell / dunkel):
  // Biologie #7e9c60 / #789c66, Chemie #4e6ce4 / #ccc0fc, Erdkunde #18544e / #96ded8, Geschichte #786c4e / #c0b484
];

/** Farbe der Bedienelemente in allen Fächern (packages/kern/src/ui/thema.css) */
export const BEDIENUNG = { hell: "#27509b", dunkel: "#8fb0f0" };
