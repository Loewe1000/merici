// Level des Monsterlifts, nur Daten. Jedes feste Level hat vier von Hand gewählte Lagen. Nach dem ersten Fehlversuch kommen dieselben
// Monster noch einmal, nach dem zweiten sind ihre Gewichte verraten, und es kommt die nächste Lage.
// Lage: x, y (kg), gold (Tiefen in m), marken [[rot, blau]] = schon gefahren.
// werkzeug: was an der Tafel geht. minus: Zeilen aufeinanderziehen, um: nach x oder y umstellen, mal: vervielfachen.
// rechne: Beim Abziehen trägt das Kind die rechte Seite selbst ein.
const lage = (x, y, gold, marken = []) => ({ x, y, gold, marken });

export const KAPITEL = [
  {
    name: "Wiegen",
    ziel: "Aus den Tiefen von ein oder zwei Fahrten ausrechnen, was die Monster wiegen.",
    level: [
      {
        id: "lift-1",
        name: "Ein Schild",
        text: "Hol 2 Goldstücke mit höchstens 3 Fahrten. Was ein rotes Monster wiegt, steht schon da.",
        tipp: "Setze für x das bekannte Gewicht ein. Dann ist nur noch y offen.",
        regel: { ziel: 2, fahrten: 3, korb: 5, tief: 50, kennt: "x" },
        werkzeug: [],
        lagen: [lage(6, 11, [34, 39]), lage(9, 4, [21, 35]), lage(4, 9, [25, 35]), lage(10, 3, [26, 43])],
      },
      {
        id: "lift-2",
        name: "Zwei Fahrten",
        text: "Jetzt ist kein Gewicht bekannt. Hol 2 Goldstücke mit höchstens 4 Fahrten.",
        tipp: "Ändere von einer Fahrt zur nächsten nur die Zahl der roten oder nur die Zahl der blauen.",
        regel: { ziel: 2, fahrten: 4, korb: 5, tief: 50 },
        werkzeug: ["minus"],
        rechne: true,
        neu: "minus",
        lagen: [lage(10, 4, [22, 38]), lage(5, 8, [23, 34]), lage(9, 5, [24, 41]), lage(4, 9, [21, 35])],
      },
      {
        id: "lift-3",
        name: "Drei Stück",
        text: "Hol 3 Goldstücke mit höchstens 5 Fahrten.",
        tipp: "Stell eine Zeile nach x oder y um und setze sie in die andere ein.",
        regel: { ziel: 3, fahrten: 5, korb: 5, tief: 50 },
        werkzeug: ["minus", "um"],
        rechne: true,
        neu: "um",
        lagen: [lage(6, 10, [28, 34, 42]), lage(10, 3, [22, 29, 43]), lage(4, 9, [21, 35, 40]), lage(8, 5, [23, 31, 37])],
      },
    ],
  },
  {
    name: "Alte Marken",
    ziel: "Nutzen, was schon auf der Tafel steht, und keine Fahrt zu viel machen.",
    level: [
      {
        id: "lift-4",
        name: "Von gestern",
        text: "Eine Fahrt von gestern steht schon auf der Tafel. Hol 2 der 3 Goldstücke mit höchstens 3 Fahrten.",
        tipp: "Eine Messung reicht. Wähle sie so, dass du sie gut mit Zeile I verrechnen kannst.",
        regel: { ziel: 2, fahrten: 3, korb: 6, tief: 60 },
        werkzeug: ["minus", "um"],
        rechne: true,
        lagen: [
          lage(7, 10, [31, 44, 48], [[2, 1]]),
          lage(5, 9, [32, 38, 46], [[3, 1]]),
          lage(10, 4, [30, 42, 54], [[1, 2]]),
          lage(8, 3, [17, 28, 43], [[1, 2]]),
        ],
      },
      {
        id: "lift-5",
        name: "Zwei Zeilen",
        text: "Zwei Fahrten stehen schon auf der Tafel. Hol 3 Goldstücke mit höchstens 4 Fahrten.",
        tipp: "Vergleiche beide Zeilen genau. Verrät die zweite wirklich etwas Neues?",
        regel: { ziel: 3, fahrten: 4, korb: 6, tief: 60 },
        werkzeug: ["minus", "um"],
        lagen: [
          lage(7, 10, [31, 41, 57], [[1, 2], [2, 4]]),
          lage(10, 6, [34, 42, 56], [[2, 1], [4, 2]]),
          lage(9, 5, [24, 33, 50], [[1, 1], [3, 3]]),
          lage(4, 9, [26, 40, 44], [[2, 1], [4, 2]]),
        ],
      },
      {
        id: "lift-6",
        name: "Nur rechnen",
        text: "Zwei Fahrten stehen schon auf der Tafel. Hol 3 Goldstücke, jede der 3 Fahrten muss treffen.",
        tipp: "Rechne zuerst beide Gewichte aus und prüfe sie an beiden Zeilen.",
        regel: { ziel: 3, fahrten: 3, korb: 6, tief: 60 },
        werkzeug: ["minus", "um"],
        lagen: [
          lage(8, 5, [28, 39, 45], [[2, 1], [2, 3]]),
          lage(5, 9, [33, 41, 46], [[1, 2], [4, 2]]),
          lage(9, 5, [28, 46, 50], [[1, 3], [2, 3]]),
          lage(4, 10, [24, 38, 42], [[3, 1], [1, 1]]),
        ],
      },
    ],
  },
  {
    name: "Vorausdenken",
    ziel: "Zeilen vervielfachen, Unerreichbares erkennen und so messen, dass schon Gold dabei ist.",
    level: [
      {
        id: "lift-7",
        name: "Vielfache",
        text: "Hol 3 Goldstücke mit höchstens 4 Fahrten. Die beiden Zeilen passen noch nicht zusammen.",
        tipp: "Vervielfache die Zeilen, bis vor x oder vor y in beiden die gleiche Zahl steht.",
        regel: { ziel: 3, fahrten: 4, korb: 7, tief: 65 },
        werkzeug: ["minus", "um", "mal"],
        neu: "mal",
        lagen: [
          lage(5, 8, [29, 38, 47], [[3, 2], [2, 3]]),
          lage(8, 5, [29, 41, 47], [[2, 3], [3, 4]]),
          lage(9, 4, [25, 44, 58], [[4, 3], [3, 2]]),
          lage(4, 9, [25, 40, 48], [[2, 5], [3, 2]]),
        ],
      },
      {
        id: "lift-8",
        name: "Eins zu viel",
        text: "Ein Goldstück erreicht keine Ladung. Hol die 4 anderen mit höchstens 5 Fahrten.",
        tipp: "Von jeder Art muss eines mit, zusammen höchstens 7. Such für jede Tiefe eine Ladung, bevor du fährst.",
        regel: { ziel: 4, fahrten: 5, korb: 7, tief: 70, niete: true },
        werkzeug: ["minus", "um", "mal"],
        lagen: [
          lage(10, 6, [27, 34, 46, 54, 62], [[2, 1], [1, 3]]),
          lage(8, 3, [19, 31, 38, 43, 61], [[2, 3], [3, 1]]),
          lage(9, 6, [33, 42, 46, 51, 57], [[2, 1], [1, 3]]),
          lage(4, 10, [26, 36, 42, 47, 64], [[2, 1], [1, 3]]),
        ],
      },
      {
        id: "lift-9",
        name: "Goldprobe",
        text: "Hol 3 der 7 Goldstücke mit 3 Fahrten. Schon die erste Messung muss Gold treffen.",
        tipp: "Zu Zeile I passen nur wenige Paare für x und y. Such eine Ladung, die bei jedem davon Gold trifft.",
        regel: { ziel: 3, fahrten: 3, korb: 6, tief: 60 },
        werkzeug: ["minus", "um", "mal"],
        karte: "Jedes Monster wiegt 2 bis 12 ganze Kilogramm. Zu Zeile I passen darum nur wenige Paare für x und y.",
        lagen: [
          lage(4, 11, [19, 23, 27, 30, 37, 45, 48], [[2, 3]]),
          lage(3, 10, [16, 22, 26, 29, 33, 36, 43], [[3, 1]]),
          lage(10, 3, [22, 26, 29, 33, 36, 39, 43], [[1, 3]]),
          lage(6, 10, [22, 26, 32, 36, 42, 46, 52], [[3, 2]]),
        ],
      },
      {
        id: "lift-zufall",
        name: "Neue Schicht",
        text: "Jedes Mal neue Monster, neues Gold und andere alte Marken. Wie viele Schichten schaffst du in Folge?",
        tipp: "Sieh zuerst nach, welche Zeilen schon da sind und wie viele Messungen du dir leisten kannst.",
        zufall: true,
        werkzeug: ["minus", "um", "mal"],
        arten: [
          { ziel: 3, gold: 3, fahrten: 4, korb: 6, tief: 60, marken: [[[2, 1]], [[1, 2]], [[3, 1]], [[1, 3]]] },
          { ziel: 3, gold: 3, fahrten: 3, korb: 6, tief: 60, marken: [[[2, 1], [2, 3]], [[1, 2], [3, 2]], [[3, 2], [2, 3]], [[1, 3], [3, 2]]] },
          { ziel: 3, gold: 7, fahrten: 3, korb: 6, tief: 60, marken: [[[2, 3]], [[3, 1]], [[3, 2]], [[1, 3]], [[1, 2]]], sicher: true },
          { ziel: 4, gold: 5, fahrten: 5, korb: 7, tief: 70, marken: [[[2, 1], [1, 3]], [[1, 2], [3, 1]], [[3, 2], [2, 3]]], niete: true },
          { ziel: 3, gold: 3, fahrten: 4, korb: 6, tief: 60, marken: [[[1, 2], [2, 4]], [[2, 1], [4, 2]], [[1, 1], [2, 2]]] },
        ],
      },
    ],
  },
];
