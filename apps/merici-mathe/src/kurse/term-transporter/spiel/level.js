// Die dreizehn Hallen in vier Kapiteln.
//
// maschinen: [Rechnung, Spalte, Reihe]; "+" allein ist ein Zusammenzähler.
// ausgaenge: `ziel` ist die Ladung a·x + b, `zeige` sagt, ob der Auftrag als
// Zahlen, in Worten (dann steht er im Text) oder als Term dasteht.
// dach: Vor dem Tor steht eine fertige Fabrik. `term` ist ihre Rechnung a·x + b.
// wege: So viele wirklich verschiedene Lösungen gibt es; nach der ersten wird gefragt.
// heft: der Satz danach; beim Rückweg die Umformung als [Gleichung, Rechenschritt].
// zuege: eine Lösung als Folge von Zügen, Feld für Feld gezeigt — für die Prüfung.

const HALLE = { tor: [0, 3], maschinen: [["+3", 3, 1], ["+4", 3, 5], ["*2", 6, 3]] };

export const LEVEL = [
  {
    id: "1", name: "Erste Fahrt", tor: [0, 3], maschinen: [["*4", 4, 1], ["+3", 4, 5]],
    ausgaenge: [{ name: "A", ort: [8, 3], ziel: [1, 3], zeige: "zahlen", schild: "x + 3" }],
    text: "Zieh ein Band vom Tor durch die richtige Maschine zum Ausgang.",
    proben: [1, 2, 5], letztes: 10,
    tipp: "Aus 1 wird 4. Aber was macht dieselbe Maschine aus der 2?",
    heft: "Für x = 10: x + 3 = 10 + 3 = 13",
    zuege: [[[0, 3], [4, 5], [8, 3]]],
  },
  {
    id: "2", name: "Erst verdoppeln", ...HALLE,
    ausgaenge: [{ name: "A", ort: [8, 1], ziel: [2, 3], zeige: "worte", schild: "2 · x + 3" }],
    text: "Auftrag: Erst verdoppeln, dann 3 dazu.",
    proben: [1, 2, 5], letztes: 10,
    tipp: "Welche Maschine muss als erste rechnen, auch wenn sie weiter hinten steht?",
    heft: "Für x = 10: 2 · x + 3 = 2 · 10 + 3 = 23",
    zuege: [[[0, 3], [6, 3], [6, 2], [3, 1], [3, 0], [8, 1]]],
  },
  {
    id: "3", name: "Erst drei dazu", ...HALLE,
    ausgaenge: [{ name: "A", ort: [8, 1], ziel: [2, 6], zeige: "worte", schild: "2 · (x + 3)" }],
    text: "Neuer Auftrag, dieselbe Halle: Erst 3 dazu, dann alles verdoppeln.",
    proben: [1, 2, 5], letztes: 10,
    tipp: "Was passiert mit der 3, wenn sie schon vor dem Verdoppeln dabei ist?",
    heft: "2 · (x + 3) liefert immer 3 mehr als 2 · x + 3, weil die 3 mitverdoppelt wird.",
    zuege: [[[0, 3], [3, 1], [6, 3], [8, 1]]],
  },
  {
    id: "4", name: "Noch einmal dieselbe Zahl", ...HALLE, kopierer: true,
    ausgaenge: [
      { name: "A", ort: [8, 1], ziel: [1, 3], zeige: "term", schild: "x + 3" },
      { name: "B", ort: [8, 4], ziel: [2, 6], zeige: "term", schild: "2 · (x + 3)" },
    ],
    text: "Zwei Ausgänge! Neu: Zieh aus einem Band ein zweites heraus. Dort sitzt dann ein Kopierer.",
    proben: [1, 2, 5], letztes: 10, frage: "B",
    tipp: "Beide Ausgänge brauchen die + 3, es gibt aber nur eine. Wo muss kopiert werden?",
    heft: "x + 3 steckt in 2 · (x + 3).",
    zuege: [[[0, 3], [3, 1], [8, 1]], [[5, 1], [6, 3], [8, 4]]],
  },
  {
    id: "5", name: "Kein Mal in der Halle", kopierer: true, tor: [0, 3], maschinen: [["+2", 3, 1], ["+", 4, 4], ["+", 6, 3]],
    ausgaenge: [{ name: "A", ort: [8, 3], ziel: [3, 0], zeige: "zahlen", schild: "x + x + x" }],
    text: "Neu: der Zusammenzähler. Zwei Zahlen hinein, die Summe heraus.",
    proben: [1, 2, 5], letztes: 10,
    tipp: "Aus 5 wird 15. Wie oft steckt die 5 darin?",
    heft: "x + x + x = 3 · x",
    zuege: [[[0, 3], [3, 3], [4, 4], [6, 3], [8, 3]], [[1, 3], [1, 4], [2, 5], [4, 5], [4, 4]], [[2, 3], [2, 2], [6, 2], [6, 3]]],
  },
  {
    id: "6", name: "Klassenfahrt", kopierer: true, tor: [0, 3], maschinen: [["*4", 3, 1], ["*3", 3, 3], ["*7", 3, 5], ["+", 5, 2], ["+50", 6, 4]],
    ausgaenge: [{ name: "A", ort: [8, 3], ziel: [7, 50], zeige: "worte", schild: "7 · x + 50" }],
    text: "x Kinder fahren mit. Jedes zahlt 4 € Eintritt und 3 € für Essen. Der Bus kostet einmal 50 €. Was kostet alles zusammen?",
    proben: [1, 10, 20], letztes: 30, wege: 2,
    tipp: "Was hängt an der Zahl der Kinder, was zahlt man nur einmal?",
    heft: "4 · x + 3 · x + 50 = 7 · x + 50",
    zuege: [[[0, 3], [3, 5], [6, 4], [8, 3]]],
  },
  {
    id: "7", name: "Nur eine Fünf", kopierer: true, tor: [0, 3], maschinen: [["*2", 3, 4], ["+5", 3, 1], ["+", 6, 3]],
    ausgaenge: [
      { name: "A", ort: [8, 1], ziel: [1, 5], zeige: "term", schild: "x + 5" },
      { name: "B", ort: [8, 4], ziel: [3, 5], zeige: "term", schild: "3 · x + 5" },
    ],
    text: "Beide Ausgänge brauchen eine 5, aber es gibt nur eine Maschine + 5.",
    proben: [1, 2, 5], letztes: 10, frage: "B",
    tipp: "x + 5 steckt in 3 · x + 5. Was fehlt dann noch?",
    heft: "3 · x + 5 = 2 · x + (x + 5)",
    zuege: [[[0, 3], [3, 1], [8, 1]], [[1, 3], [1, 4], [3, 4], [6, 3], [8, 4]], [[5, 1], [5, 2], [6, 3]]],
  },

  // --- Kapitel 3: anders gebaut, gleich geliefert
  {
    id: "8", name: "Ohne Mal", kopierer: true, tor: [0, 3], maschinen: [["+3", 3, 1], ["+6", 3, 5], ["+", 5, 3]],
    ausgaenge: [{ name: "A", ort: [8, 3], ziel: [2, 6], zeige: "beides", schild: "2 · (x + 3)" }],
    text: "Die Mal-Maschine ist kaputt. Bau etwas, das trotzdem dasselbe liefert.",
    proben: [1, 2, 5], letztes: 10, wege: 2,
    tipp: "Verdoppeln heißt: zweimal dasselbe zusammenzählen. Was wird hier verdoppelt, nur x oder auch die 3?",
    heft: "Alle drei liefern dasselbe, kurz 2 · x + 6: Verdoppelt wird die ganze Klammer, auch die 3.",
    zuege: [[[0, 3], [3, 1], [5, 1], [5, 3], [8, 3]], [[4, 1], [4, 3], [5, 3]]],
  },
  {
    id: "9", name: "Ein Mal für zwei", kopierer: true, tor: [0, 3], maschinen: [["*2", 3, 4], ["+3", 4, 1], ["+3", 6, 2]],
    ausgaenge: [
      { name: "A", ort: [8, 1], ziel: [2, 6], zeige: "term", schild: "2 · (x + 3)" },
      { name: "B", ort: [8, 4], ziel: [2, 0], zeige: "term", schild: "2 · x" },
    ],
    text: "Beide Ausgänge brauchen das Doppelte, aber es gibt nur eine Maschine · 2.",
    proben: [1, 2, 5], letztes: 10, frage: "A",
    tipp: "Für B muss zuerst verdoppelt werden. Wie viel fehlt danach noch bis A?",
    heft: "Also ist 2 · (x + 3) = 2 · x + 6. Die 3 wird mitverdoppelt.",
    zuege: [[[0, 3], [0, 4], [3, 4], [8, 4]], [[5, 4], [5, 3], [4, 3], [4, 1], [6, 1], [6, 2], [8, 2], [8, 1]]],
  },
  {
    id: "10", name: "Einmal vervierfachen", kopierer: true, tor: [0, 3], maschinen: [["+5", 2, 1], ["*4", 6, 3], ["+", 4, 3]],
    ausgaenge: [{ name: "A", ort: [8, 3], ziel: [8, 20], zeige: "beides", schild: "4 · x + 4 · (x + 5)" }],
    text: "Hier wird zweimal vervierfacht, es gibt aber nur eine Maschine · 4. Schaffst du es trotzdem?",
    proben: [1, 2, 5], letztes: 10,
    tipp: "Kann die Maschine · 4 beides auf einmal erledigen? Was muss dann vorher schon beisammen sein?",
    heft: "4 · x + 4 · (x + 5) = 4 · (2 · x + 5) = 8 · x + 20",
    zuege: [[[0, 3], [2, 3], [4, 3], [6, 3], [8, 3]], [[1, 3], [1, 1], [2, 1], [4, 1], [4, 3]]],
  },

  // --- Kapitel 4: Rückweg
  {
    id: "11", name: "Hin und zurück", kopierer: true, tor: [1, 3], dach: { term: [2, 3], schild: "2 · x + 3" },
    maschinen: [[":2", 3, 2], ["-2", 3, 5], ["-3", 6, 3]],
    ausgaenge: [{ name: "A", ort: [8, 1], ziel: [1, 0], zeige: "term", schild: "x" }],
    text: "Unter dem Dach wird 2 · x + 3 gerechnet. Bau den Rückweg: Am Ausgang soll wieder x ankommen.",
    proben: [1, 2, 5], letztes: 7,
    tipp: "Unter dem Dach kam die 3 zuletzt dazu. Was muss also zuerst wieder weg?",
    heft: [["2 · x + 3 = 17", "− 3"], ["2 · x = 14", ": 2"], ["x = 7"]], probe: "Probe: 2 · 7 + 3 = 17",
    zuege: [[[1, 3], [6, 3], [6, 2], [3, 2], [3, 1], [8, 1]]],
  },
  {
    id: "12", name: "Unter null", kopierer: true, tor: [1, 3], dach: { term: [4, -6], schild: "4 · x − 6" },
    maschinen: [[":4", 3, 2], ["-6", 3, 5], ["+6", 6, 3]],
    ausgaenge: [{ name: "A", ort: [8, 1], ziel: [1, 0], zeige: "term", schild: "x" }],
    text: "Jetzt kommen auch Zahlen unter null heraus. Bau wieder den Rückweg zu x.",
    proben: [1, 2, 5], letztes: -5,
    tipp: "Unter dem Dach wurden zuletzt 6 weggenommen. Wie macht man das rückgängig?",
    heft: [["4 · x − 6 = −26", "+ 6"], ["4 · x = −20", ": 4"], ["x = −5"]], probe: "Probe: 4 · (−5) − 6 = −26",
    zuege: [[[1, 3], [6, 3], [6, 2], [3, 2], [3, 1], [8, 1]]],
  },
  {
    id: "13", name: "Halt auf halbem Weg", kopierer: true, tor: [1, 3], dach: { term: [4, 8], schild: "3 · x + x + 8" },
    maschinen: [[":2", 3, 3], ["-8", 3, 5], ["-4", 4, 1], [":2", 6, 1]],
    ausgaenge: [
      { name: "A", ort: [8, 1], ziel: [1, 0], zeige: "term", schild: "x" },
      { name: "B", ort: [8, 4], ziel: [2, 4], zeige: "term", schild: "2 · x + 4" },
    ],
    text: "Bei A soll x ankommen, bei B unterwegs 2 · x + 4.",
    proben: [1, 2, 5], letztes: 9, frage: "A",
    tipp: "3 · x + x sind 4 · x. Und 2 · x + 4 ist die Hälfte von 4 · x + 8.",
    heft: [["4 · x + 8 = 44", ": 2"], ["2 · x + 4 = 22", "− 4"], ["2 · x = 18", ": 2"], ["x = 9"]], probe: "Probe: 3 · 9 + 9 + 8 = 44",
    zuege: [[[1, 3], [3, 3], [5, 3], [5, 4], [8, 4]], [[4, 3], [4, 1], [6, 1], [8, 1]]],
  },
];

export const KAPITEL = [
  { name: "Ein Band", ziel: "Der Weg ist der Term", ab: 0 },
  { name: "Kopierer", ziel: "Was wird mehrmals gebraucht?", ab: 3 },
  { name: "Anders gebaut, gleich geliefert", ziel: "Gleichwertige Terme", ab: 7 },
  { name: "Rückweg", ziel: "Gleichungen lösen", ab: 10 },
].map((k, i, alle) => ({ ...k, hallen: LEVEL.slice(k.ab, alle[i + 1]?.ab) }));
