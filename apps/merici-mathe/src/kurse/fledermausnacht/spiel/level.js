// Level der Fledermausnacht, nur Daten: Kurskatalog und Server lesen sie mit. ids stehen im Lernstand: nie ändern.
//
// anlage    Grundriss aus karten.js, spiegel: seitenverkehrt
// laengen   Hundertstel Kilometer je Weg (80 = 0,8 km), Reihenfolge wie in karten.js. Die Wege werden genau so lang gezeichnet (lage.js),
//           darum passt nicht jede Zahl zu jedem Weg: regeln.test.mjs prüft es, wuerfleLaengen in regeln.js liefert brauchbare
// meter     Nummern der Wege, deren Schild in Metern steht
// plaetze, falter   je Ort ab 1. beeren: { Ort: Kraft in Hundertstel }
// anzeige   "rest": die übrige Kraft steht da, "rechnung": nach jedem Flug steht eine Rechnung da, das Kind trägt den Rest ein und prüft ihn,
//           "zettel": das Kind schreibt den Rest selbst auf, verglichen wird erst am Morgen
// neu       Karte, die beim ersten Mal in diesem Level erscheint
export const KAPITEL = [
  {
    name: "Rest im Blick",
    ziel: "Zwei Strecken mit Zehnteln addieren und mit der übrigen Kraft vergleichen.",
    level: [
      {
        id: "fleder-1", name: "Erste Runde", anzeige: "rest", anlage: "tal", kraft: 400, ziel: 5,
        text: "Bring mindestens 5 Falter heim. Frieda hat Kraft für 4 km.",
        tipp: "Rechne vor jedem Flug: der Weg dorthin plus der Weg von dort zur Höhle. Genau 0 km übrig reicht noch.",
        laengen: [70, 70, 80, 70, 70, 100, 70, 120, 80],
        plaetze: ["laterne", "pilze", "muehle", "zelt", "teich"], falter: [1, 1, 1, 2, 2],
      },
      {
        id: "fleder-2", name: "Volle Plätze", anzeige: "rest", anlage: "tal", spiegel: true, kraft: 450, ziel: 6,
        text: "Bring mindestens 6 Falter heim. An den meisten Plätzen fliegen jetzt zwei oder drei.",
        tipp: "Ein weiter Weg lohnt sich, wenn dort viele Falter fliegen. Vergleiche mehrere Runden.",
        laengen: [80, 70, 100, 70, 90, 100, 100, 140, 80],
        plaetze: ["heu", "scheuche", "eiche", "kirche", "teich"], falter: [2, 1, 2, 3, 3],
      },
      {
        id: "fleder-3", name: "Zwei Nächte", anzeige: "rest", anlage: "kranz", kraft: 300, naechte: 2, ziel: 9,
        text: "Bring in zwei Nächten mindestens 9 Falter heim. Jede Nacht beginnt mit voller Kraft.",
        tipp: "Teile die Karte auf: In der ersten Nacht holst du die eine Seite, in der zweiten die andere.",
        laengen: [50, 60, 50, 70, 80, 60, 60, 70, 100, 70, 70, 80],
        plaetze: ["zelt", "eiche", "teich", "pilze", "heu", "muehle", "laterne"], falter: [2, 1, 2, 2, 2, 1, 2],
      },
    ],
  },
  {
    name: "Selbst rechnen",
    ziel: "Zehntel und Hundertstel gemischt: die übrige Kraft nach jedem Flug berechnen.",
    level: [
      {
        id: "fleder-4", name: "Hundertstel", anzeige: "rechnung", anlage: "kranz", spiegel: true, kraft: 280, ziel: 7,
        text: "Bring mindestens 7 Falter heim. Wie viel Kraft übrig ist, rechnest du jetzt selbst aus.",
        neu: "Nach jedem Flug steht unten eine Rechnung. Trage ein, wie viel Kraft übrig ist, und prüfe mit dem Haken.",
        tipp: "Schreibe in Gedanken Komma unter Komma: 0,8 ist dasselbe wie 0,80. Also ist 0,8 + 0,35 = 1,15.",
        laengen: [45, 55, 60, 50, 70, 60, 50, 60, 85, 60, 50, 65],
        plaetze: ["eiche", "kirche", "muehle", "laterne", "scheuche", "pilze", "teich"], falter: [1, 3, 2, 2, 3, 2, 3],
      },
      {
        id: "fleder-5", name: "Mit Beeren", anzeige: "rechnung", anlage: "wald", kraft: 300, ziel: 9,
        text: "Bring mindestens 9 Falter heim. Frieda hat Kraft für 3 km. Beeren geben ihr neue Kraft.",
        neu: "Am Beerenstrauch bekommt Frieda einmal je Nacht Kraft dazu. Du rechnest dort zweimal: erst minus den Flug, dann plus die Beeren.",
        tipp: "Ein Umweg zu den Beeren lohnt sich, wenn sie mehr Kraft geben, als der Umweg kostet.",
        laengen: [50, 55, 55, 45, 50, 65, 75, 65, 55, 45, 70, 55, 55, 55, 50], beeren: { 6: 40 },
        plaetze: ["scheuche", "heu", "teich", "kirche", "muehle", "", "eiche", "pilze", "laterne"], falter: [3, 3, 1, 3, 3, 0, 3, 1, 2],
      },
      {
        id: "fleder-6", name: "Beerenwahl", anzeige: "rechnung", anlage: "faecher", kraft: 320, naechte: 2, ziel: 11,
        text: "Bring in zwei Nächten mindestens 11 Falter heim. Die Beeren wachsen jede Nacht nach.",
        tipp: "Suche zuerst die Runde mit den meisten Faltern. Prüfe dann, welcher Strauch dabei wirklich hilft.",
        laengen: [60, 70, 65, 55, 70, 70, 65, 90, 55, 55, 80, 65, 60, 60], beeren: { 6: 35, 9: 55 },
        plaetze: ["teich", "pilze", "scheuche", "muehle", "laterne", "", "zelt", "heu", ""], falter: [1, 2, 1, 1, 2, 0, 3, 3, 0],
      },
    ],
  },
  {
    name: "Mit Merkzettel",
    ziel: "Die übrige Kraft selbst mitführen, auch bei Schildern in m und km.",
    level: [
      {
        id: "fleder-7", name: "Merkzettel", anzeige: "zettel", anlage: "stern", kraft: 320, ziel: 9,
        text: "Bring mindestens 9 Falter heim. Schreib nach jedem Flug auf, wie viel Kraft übrig ist.",
        neu: "Jetzt führst du den Zettel allein. Nach jedem Flug kommt ein Feld dazu. Ob alles stimmt, siehst du erst am Morgen.",
        tipp: "Ziehe jede Strecke gleich ab und schreibe den Rest auf den Zettel. Dann rechnest du immer nur einen Schritt.",
        laengen: [55, 65, 95, 55, 55, 40, 55, 55, 90, 60, 55, 50],
        plaetze: ["zelt", "scheuche", "muehle", "teich", "kirche", "laterne", "eiche", "heu"], falter: [3, 2, 2, 1, 3, 1, 3, 1],
      },
      {
        id: "fleder-8", name: "Auch Meter", anzeige: "zettel", anlage: "wald", spiegel: true, kraft: 320, ziel: 8,
        text: "Bring mindestens 8 Falter heim. Frieda hat Kraft für 3,2 km. Manche Schilder zeigen Meter.",
        tipp: "1000 m sind 1 km. Also sind 600 m = 0,6 km und 50 m = 0,05 km.",
        laengen: [65, 65, 65, 55, 50, 60, 65, 55, 45, 45, 70, 70, 55, 60, 45], beeren: { 3: 30 }, meter: [2, 3, 6, 7, 8, 10, 12, 14],
        plaetze: ["muehle", "laterne", "", "heu", "kirche", "teich", "scheuche", "eiche", "zelt"], falter: [2, 3, 0, 3, 3, 1, 3, 2, 3],
      },
      {
        id: "fleder-9", name: "Drei Nächte", anzeige: "zettel", anlage: "faecher", spiegel: true, kraft: 240, naechte: 3, ziel: 13,
        text: "Bring in drei Nächten mindestens 13 Falter heim. Frieda hat jede Nacht Kraft für 2,4 km.",
        tipp: "Verteile die Plätze auf die drei Nächte, bevor du losfliegst. Kurze Runden sind auch gut.",
        laengen: [65, 60, 60, 50, 75, 70, 55, 75, 65, 55, 80, 65, 55, 75], beeren: { 1: 35 }, meter: [1, 4, 5, 6, 7, 12],
        plaetze: ["", "eiche", "laterne", "kirche", "muehle", "zelt", "scheuche", "pilze", "teich"], falter: [0, 3, 3, 1, 2, 1, 3, 2, 3],
      },
      {
        id: "fleder-zufall", name: "Neue Karte", zufall: true, anzeige: "zettel",
        text: "Bring genug Falter heim. Karte, Kraft und Ziel sind jedes Mal andere.",
        tipp: "Suche erst Plätze mit vielen Faltern, die nah beieinander liegen. Rechne den Heimweg immer mit.",
      },
    ],
  },
];
