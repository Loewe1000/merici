// Die eine Liste der Fächer: Schlüssel, Name, Kürzel, Fachfarbe (hell und dunkel) und Knopffarbe der Startseite (feld). Daraus baut branding/icons-bauen.mjs die
// Zeichen aller Apps; der Test packages/kern/server/tests/fach-zeichen.test.ts prüft, dass Dateien und theme.css dazu passen.
// Die Fachfarbe ist nur Wegweiser (Zeichen, getönte Kopfzeile, Fachknopf der Startseite); Bedienelemente sind überall Merici-Blau.
// feld trägt weiße Schrift (mindestens 4,5:1) und steht auch am Knopf in apps/merici-alle/start/index.html.

export const FAECHER = [
  { key: "mathe", name: "Mathe", kuerzel: "Ma", hell: "#2b8c72", dunkel: "#2aba9c", feld: "#27826a" },
  { key: "physik", name: "Physik", kuerzel: "Ph", hell: "#b8541a", dunkel: "#f09042", feld: "#b8541a" },
  { key: "informatik", name: "Informatik", kuerzel: "If", hell: "#606c6c", dunkel: "#b0bcbc", feld: "#606c6c" },
  { key: "musik", name: "Musik", kuerzel: "Mu", hell: "#6a3fa6", dunkel: "#908acc", feld: "#6a3fa6" },
  { key: "deutsch", name: "Deutsch", kuerzel: "De", hell: "#900642", dunkel: "#fcaec6", feld: "#900642" },
  { key: "englisch", name: "Englisch", kuerzel: "En", hell: "#0084a8", dunkel: "#6cb4d2", feld: "#007a9c" },
  { key: "franzoesisch", name: "Französisch", kuerzel: "Fr", hell: "#8a6084", dunkel: "#b484a8", feld: "#8a6084" },
  { key: "spanisch", name: "Spanisch", kuerzel: "Es", hell: "#c08a00", dunkel: "#fccc24", feld: "#9a6d00" },
  { key: "latein", name: "Latein", kuerzel: "La", hell: "#364e00", dunkel: "#b4de84", feld: "#364e00" },
  // Vorgemerkt, noch ohne App (hell / dunkel):
  // Biologie #7e9c60 / #789c66 (feld #5e7a44), Chemie #4e6ce4 / #ccc0fc (feld #4a66dc), Erdkunde #18544e / #96ded8, Geschichte #786c4e / #c0b484
];

/** Farbe der Bedienelemente in allen Fächern (packages/kern/src/ui/thema.css) */
export const BEDIENUNG = { hell: "#27509b", dunkel: "#8fb0f0" };
