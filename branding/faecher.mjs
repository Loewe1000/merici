// Die eine Liste der Fächer: Schlüssel, Name, Kürzel, Fachfarbe (hell und dunkel) und Knopffarbe der Startseite (feld). Daraus baut branding/icons-bauen.mjs die
// Zeichen aller Apps; der Test packages/kern/server/tests/fach-zeichen.test.ts prüft, dass Dateien und theme.css dazu passen.
// Bedienelemente (Knöpfe, Links, Auswahl, Fokus, Fortschritt) tragen in jedem Fach dessen Farbe: BEDIENUNG unten, abgeleitet aus der Fachfarbe und
// so weit abgedunkelt (im Dunkelmodus aufgehellt), dass Schrift darauf und darin mindestens 4,5:1 hat. Dieselben Werte stehen in src/theme.css je App.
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

/** Farben der Bedienelemente je Fach: accent (Fläche, Link), strong (Text auf soft), soft (helle Fläche), on (Schrift auf accent).
    Informatik: Blau statt des Graus von Zeichen und Kopfzeile, Grau wirkt bei Knöpfen wie abgeschaltet. */
export const BEDIENUNG = {
  mathe: { hell: { accent: "#257c66", strong: "#1b5c4b", soft: "#e4f7f2", on: "#ffffff" }, dunkel: { accent: "#45c09c", strong: "#8cd8c2", soft: "#183f33", on: "#091914" } },
  physik: { hell: { accent: "#ac4e19", strong: "#7f3a13", soft: "#fbeae1", on: "#ffffff" }, dunkel: { accent: "#f0904f", strong: "#f6ba92", soft: "#3f2818", on: "#1f130a" } },
  informatik: { hell: { accent: "#27509b", strong: "#1d3d78", soft: "#e7edf8", on: "#ffffff" }, dunkel: { accent: "#8fb0f0", strong: "#b7cbf6", soft: "#22304d", on: "#0d1a33" } },
  musik: { hell: { accent: "#6a3fa6", strong: "#4e2f7b", soft: "#ece6f5", on: "#ffffff" }, dunkel: { accent: "#b494e8", strong: "#d1bdf1", soft: "#27183f", on: "#17131e" } },
  deutsch: { hell: { accent: "#900642", strong: "#6b0431", soft: "#fbe1ec", on: "#ffffff" }, dunkel: { accent: "#fcaec6", strong: "#fdcddc", soft: "#3f1824", on: "#21171a" } },
  englisch: { hell: { accent: "#007696", strong: "#00576f", soft: "#e1f5fb", on: "#ffffff" }, dunkel: { accent: "#6cb4d2", strong: "#a4d1e3", soft: "#18333f", on: "#0e171b" } },
  franzoesisch: { hell: { accent: "#845c7e", strong: "#62445d", soft: "#f5e6f3", on: "#ffffff" }, dunkel: { accent: "#b688ab", strong: "#d2b5cb", soft: "#362131", on: "#181216" } },
  spanisch: { hell: { accent: "#916700", strong: "#6b4c00", soft: "#fbf3e1", on: "#ffffff" }, dunkel: { accent: "#fccc24", strong: "#fddf77", soft: "#3f3618", on: "#211b05" } },
  latein: { hell: { accent: "#364e00", strong: "#283a00", soft: "#f3fbe1", on: "#ffffff" }, dunkel: { accent: "#b4de84", strong: "#d1ebb3", soft: "#2d3f18", on: "#171d11" } },
};

/** Merici-Blau: Startseite, „Alle Fächer“ und Standard im Thema (packages/kern/src/ui/thema.css), solange eine App keine eigene Farbe setzt */
export const MERICI_BLAU = { hell: "#27509b", dunkel: "#8fb0f0" };
