// Die Level der Inselkanone, nur Daten. ids stehen im Lernstand der Kinder: nie ändern, nur ergänzen.
//
// stellen    so viele Kisten hat die Zahl, der Zahlenstrahl geht von 0 bis 10 hoch stellen
// ziele      Lage des Schiffs je Schuss, in Prozent des Zahlenstrahls (35 heißt 3 500 von 10 000)
// nummer     das Schiff trägt seine Zahl. Sonst liest man sie am Zahlenstrahl ab
// schilder   diese Bojen (0 bis 10) sind beschriftet
// streifen   der Bereich, in dem die eigene Kugel noch landen kann: "immer", "wunsch" (Knopf) oder "nie"
// gegnerin   so gut spielt die Piratin: 1 legt nach Ähnlichkeit, 2 meist nach guter Faustregel, 3 rechnet manchmal voraus.
//            1.5 heißt: jeder zweite Zug wie 1, die anderen wie 2
// saat       Kartenfolge beim allerersten Öffnen (alle drei Schiffe gut zu treffen), danach ist sie immer neu
const ALLE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const kapitel = (name, ziel, gemeinsam, level) => ({ name, ziel, level: level.map((l) => ({ ...gemeinsam, ...l })) });

export const KAPITEL = [
  kapitel(
    "Am Strand",
    "Eine Zahl aus Ziffernkarten möglichst nah an das Schiff bringen.",
    { gegnerin: 1, streifen: "immer", nummer: true, schilder: ALLE },
    [
      {
        id: "insel-1",
        name: "Vier Kisten",
        text: "Gewinne zwei Schüsse. Wessen Zahl näher am Schiff liegt, der trifft.",
        tipp: "Frage dich bei jeder Karte, wie viel sie in der Kiste wert wäre. Hinten schadet eine schlechte Karte kaum.",
        stellen: 4,
        ziele: [35, 62, 78],
        saat: 11,
      },
      {
        id: "insel-2",
        name: "Fünf Kisten",
        text: "Der Zahlenstrahl geht jetzt bis 100 000. Gewinne zwei Schüsse.",
        tipp: "Zuerst zählen die Zehntausender. Für sie lohnt es sich, auf eine passende Karte zu warten.",
        stellen: 5,
        ziele: [47, 23, 81],
        saat: 34,
      },
      {
        id: "insel-3",
        name: "Ohne Zahl",
        text: "Lies am Zahlenstrahl ab, wo das Schiff liegt. Gewinne zwei Schüsse.",
        tipp: "Zwischen zwei Bojen sind zehn kleine Schritte. Zähle sie von der Boje links neben dem goldenen Strich.",
        stellen: 5,
        nummer: false,
        ziele: [65, 34, 57],
        saat: 35,
      },
    ],
  ),
  kapitel(
    "In der Bucht",
    "Bis eine Million abschätzen, welche Ziffer vorn passt.",
    { gegnerin: 2, streifen: "wunsch", nummer: false, schilder: ALLE },
    [
      {
        id: "insel-4",
        name: "Eine Million",
        text: "Sechs Kisten, und die Piratin spielt besser. Gewinne zwei Schüsse.",
        tipp: "Schau, welche Ziffern noch kommen können. Passt keine besser, dann lege die Karte vorn hin.",
        stellen: 6,
        gegnerin: 1.5,
        nummer: true,
        ziele: [58, 26, 73],
        saat: 42,
      },
      {
        id: "insel-5",
        name: "Neben der Boje",
        text: "Das Schiff liegt knapp neben einer Boje. Gewinne zwei Schüsse.",
        tipp: "Bei 390 000 passt vorn die 3 oder die 4. Danach brauchst du eine große oder eine kleine Ziffer.",
        stellen: 6,
        gegnerin: 1.75,
        ziele: [39, 71, 52],
        saat: 52,
      },
      {
        id: "insel-6",
        name: "Am Rand",
        text: "Das Schiff liegt weit außen am Zahlenstrahl. Gewinne zwei Schüsse.",
        tipp: "Auch die 0 kann vorn stehen. Dann ist 045 678 die Zahl 45 678.",
        stellen: 6,
        ziele: [5, 94, 13],
        saat: 61,
      },
    ],
  ),
  kapitel("Auf dem Meer", "Große Zahlen einordnen, auch wenn nur wenige Bojen beschriftet sind.", { gegnerin: 3, streifen: "nie", nummer: false }, [
    {
      id: "insel-7",
      name: "Zehn Millionen",
      text: "Sieben Kisten, und nur drei Bojen sind beschriftet. Gewinne zwei Schüsse.",
      tipp: "Von 0 bis 5 000 000 sind es fünf Bojen. Also ist es von Boje zu Boje 1 000 000.",
      stellen: 7,
      gegnerin: 2,
      schilder: [0, 5, 10],
      ziele: [44, 67, 28],
      saat: 74,
    },
    {
      id: "insel-8",
      name: "Zwei Schilder",
      text: "Nur zwei Bojen tragen ein Schild. Gewinne zwei Schüsse.",
      tipp: "Bestimme zuerst, wie weit es von einer Boje zur nächsten ist. Zähle dann bis zum Schiff.",
      stellen: 6,
      gegnerin: 2,
      schilder: [2, 4],
      ziele: [63, 77, 27],
      saat: 95,
    },
    {
      id: "insel-9",
      name: "Nur die Enden",
      text: "Beschriftet sind nur die erste und die letzte Boje. Gewinne zwei Schüsse.",
      tipp: "Der ganze Zahlenstrahl hat zehn gleiche Teile. Jeder kleine Strich ist ein Hundertstel davon.",
      stellen: 7,
      gegnerin: 2.5,
      schilder: [0, 10],
      ziele: [36, 72, 49],
      saat: 91,
    },
    {
      id: "insel-zufall",
      name: "Freie Fahrt",
      text: "Jede Partie hat einen anderen Zahlenstrahl. Gewinne zwei Schüsse.",
      tipp: "Lies zuerst die Bojen. Die Zahl der Kisten verrät dir, wie weit der Zahlenstrahl geht.",
      zufall: true,
      stellen: 6,
      schilder: [0, 10],
      saat: 0,
    },
  ]),
];
