// Nur Daten. lage: karten (gemischter Satz), saat, minus und bruch: wo diese Karten stehen dürfen (regeln.js, passt).
// weitere: Saaten für neue Karten nach einer Niederlage oder einem Sieg, reihum. klug: Stärke des Marders.
// Die Saaten sind ausgesucht: Rechnen und Schätzen gewinnt, Merksätze ohne Rechnen und Fehlvorstellungen meist nicht (regeln.test.mjs).
const satz = (t) => t.split(" ");
const EINS = satz("1 2 2 3 3 4 4 5 5 6 6"),
  NULL = satz("0 1 2 2 3 3 4 4 5 5 6 6"),
  OBEN = satz("0 1 2 2 3 3 4 4 5 5 6 6 -1 -2 -2 -3"),
  MINUS = satz("0 1 2 2 3 3 4 4 5 5 6 6 -1 -2 -3 -4"),
  VIEL = satz("0 1 2 2 3 3 4 4 5 5 6 6 -1 -2 -2 -3 -3 -4"),
  BRUCH = satz("0 2 2 3 3 4 4 5 5 6 -1 -2 -2 -3 1/2 1/3 1/2 1/3"),
  WURZEL = satz("0 2 2 3 3 4 4 5 6 -1 -2 -2 -3 1/2 1/3 1/2 1/3");

export const KAPITEL = [
  {
    name: "Hoch hinaus",
    ziel: "Du baust Potenzen aus Grundzahl und Hochzahl und vergleichst ihre Werte.",
    level: [
      {
        id: "potenz-1",
        name: "Erster Bau",
        text: "Gewinne mehr Paare als der Marder. In jedem Paar zählt der größere Wert.",
        tipp: "Baue nicht nur deine Türme. Eine kleine Zahl kann auch beim Marder liegen.",
        lage: { karten: EINS, saat: 1637 },
        weitere: [99, 94, 160, 37],
        klug: { patzer: 0.5 },
      },
      {
        id: "potenz-2",
        name: "Hoch null",
        text: "Gewinne mehr Paare als der Marder. Jetzt ist auch die 0 dabei.",
        tipp: "Überlege, welchen Wert eine Potenz mit der Hochzahl 0 hat, und bei wem du sie brauchst.",
        neu: "null",
        lage: { karten: NULL, saat: 974 },
        weitere: [5210, 3478, 1470, 5521],
        klug: { patzer: 0.5 },
      },
      {
        id: "potenz-3",
        name: "Er passt auf",
        text: "Gewinne mehr Paare als der Marder. Er macht jetzt weniger Fehler.",
        tipp: "Zwei Paare reichen. Ein Paar, das kaum noch zu retten ist, brauchst du nicht weiter zu füllen.",
        lage: { karten: NULL, saat: 2248 },
        weitere: [928, 2011, 602, 1297],
        klug: { patzer: 0.35 },
      },
    ],
  },
  {
    name: "Krümel und Schächte",
    ziel: "Negative Hochzahlen machen Werte klein, negative Grundzahlen brauchen die passende Hochzahl.",
    level: [
      {
        id: "potenz-4",
        name: "Krümel",
        text: "Gewinne mehr Paare als der Marder. Negative Zahlen passen hier nur in die Hochzahl.",
        tipp: "Eine negative Hochzahl bedeutet: 1 geteilt durch die Potenz. Bei wem soll das passieren?",
        neu: "oben",
        lage: { karten: OBEN, saat: 2591, minus: "oben" },
        weitere: [2109, 4594, 4085, 4108],
        klug: { patzer: 0.4 },
      },
      {
        id: "potenz-5",
        name: "Schacht",
        text: "Gewinne mehr Paare als der Marder. Negative Zahlen dürfen jetzt auch unten stehen.",
        tipp: "Bei negativer Grundzahl entscheidet die Hochzahl über das Vorzeichen. Achte auf gerade und ungerade.",
        neu: "unten",
        lage: { karten: MINUS, saat: 2937 },
        weitere: [170, 2632, 2566, 1998],
        klug: { patzer: 0.4 },
      },
      {
        id: "potenz-6",
        name: "Vorzeichen",
        text: "Gewinne mehr Paare als der Marder. Es sind mehr negative Zahlen im Stapel.",
        tipp: "Sieh dir die Karten an, die du liegen lässt. Welche davon hilft dem Marder am meisten?",
        lage: { karten: VIEL, saat: 706 },
        weitere: [475, 839, 950, 403],
        klug: { patzer: 0.25 },
      },
    ],
  },
  {
    name: "Brüche und Wurzeln",
    ziel: "Du schätzt Potenzen mit Brüchen als Grundzahl und als Hochzahl ab.",
    level: [
      {
        id: "potenz-7",
        name: "Halb und Drittel",
        text: "Gewinne mehr Paare als der Marder. Brüche sind hier nur Grundzahl, negative Zahlen nur Hochzahl.",
        tipp: "Ein Bruch unter 1 wird mit großer Hochzahl immer kleiner. Mit negativer Hochzahl dreht sich das um.",
        neu: "bruch",
        lage: { karten: BRUCH, saat: 462, minus: "oben", bruch: "unten" },
        weitere: [612, 219, 237, 129],
        klug: { patzer: 0.35 },
      },
      {
        id: "potenz-8",
        name: "Wurzelwerk",
        text: "Gewinne mehr Paare als der Marder. Brüche dürfen jetzt auch in die Hochzahl.",
        tipp: "Die Hochzahl 1/2 ist die Quadratwurzel, 1/3 die dritte Wurzel. Beide halten Türme niedrig.",
        neu: "wurzel",
        lage: { karten: WURZEL, saat: 137, minus: "oben" },
        weitere: [101, 1738, 1822, 614],
        klug: { patzer: 0.35 },
      },
      {
        id: "potenz-9",
        name: "Profi am Bau",
        text: "Gewinne mehr Paare als der Marder. Er macht fast keine Fehler mehr.",
        tipp: "Denke einen Zug weiter: Was macht der Marder mit den Karten, die offen liegen bleiben?",
        lage: { karten: WURZEL, saat: 987, minus: "oben" },
        weitere: [1074, 1250, 966, 818],
        klug: { patzer: 0.2 },
      },
      {
        id: "potenz-zufall",
        name: "Neue Baustelle",
        text: "Gewinne mehr Paare als der Marder. Mit jedem Sieg in Folge spielt er besser.",
        tipp: "Lies zuerst, welche Karten offen liegen. Such dann die Karte, die am meisten bewirkt, bei dir oder bei ihm.",
        zufall: true,
        arten: [{ karten: VIEL }, { karten: BRUCH, minus: "oben", bruch: "unten" }, { karten: WURZEL, minus: "oben" }],
        /** Patzer nach 0, 1, 2 … Siegen in Folge */
        patzer: [0.45, 0.38, 0.3, 0.22, 0.15],
      },
    ],
  },
];
