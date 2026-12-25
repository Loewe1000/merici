// Level der Fledermausnacht, nur Daten: Kurskatalog und Server lesen sie mit. ids stehen im Lernstand: nie ändern.
//
// anlage    Grundriss aus karten.js, spiegel: seitenverkehrt
// laengen   Hundertstel Kilometer je Weg (80 = 0,8 km), Reihenfolge wie in karten.js. Absichtlich ohne Bezug zur gezeichneten Länge
// meter     Nummern der Wege, deren Schild in Metern steht
// plaetze, falter   je Ort ab 1. beeren: { Ort: Kraft in Hundertstel }
// anzeige   "rest": die übrige Kraft steht da, "rechnung": nur Start und geflogene Strecken,
//           den Rest kann das Kind eintippen und prüfen, "zettel": das Kind schreibt selbst mit, geprüft wird erst am Morgen
// neu       Karte, die einmal erscheint
export const KAPITEL = [
  {
    name: "Rest im Blick",
    ziel: "Zwei Strecken mit Zehnteln addieren und mit der übrigen Kraft vergleichen.",
    level: [
      {
        id: "fleder-1", name: "Erste Runde", anzeige: "rest", anlage: "tal", kraft: 300, ziel: 3,
        text: "Bring mindestens 3 Falter heim. Frieda hat Kraft für 3 km.",
        tipp: "Rechne vor jedem Flug: der Weg dorthin plus der Weg von dort zur Höhle. Genau 0 km übrig reicht noch.",
        laengen: [40, 80, 50, 120, 110, 120, 30, 30, 60, 90],
        plaetze: ["laterne", "pilze", "muehle", "zelt", "teich"], falter: [1, 1, 1, 1, 1],
      },
      {
        id: "fleder-2", name: "Volle Plätze", anzeige: "rest", anlage: "tal", spiegel: true, kraft: 400, ziel: 7,
        text: "Bring mindestens 7 Falter heim. An manchen Plätzen fliegen jetzt zwei oder drei.",
        tipp: "Ein weiter Weg lohnt sich, wenn dort viele Falter fliegen. Vergleiche mehrere Runden.",
        laengen: [110, 120, 100, 70, 40, 80, 100, 80, 30, 70],
        plaetze: ["kirche", "teich", "eiche", "scheuche", "heu"], falter: [1, 3, 2, 2, 2],
      },
      {
        id: "fleder-3", name: "Zwei Nächte", anzeige: "rest", anlage: "kranz", kraft: 300, naechte: 2, ziel: 6,
        text: "Bring in zwei Nächten mindestens 6 Falter heim. Jede Nacht beginnt mit voller Kraft.",
        tipp: "Teile die Karte auf: In der ersten Nacht holst du die eine Seite, in der zweiten die andere.",
        laengen: [90, 60, 50, 70, 100, 60, 110, 120, 50, 50, 30, 110],
        plaetze: ["zelt", "muehle", "pilze", "laterne", "heu", "teich", "eiche"], falter: [1, 2, 2, 2, 2, 2, 1],
      },
    ],
  },
  {
    name: "Selbst rechnen",
    ziel: "Zehntel und Hundertstel gemischt: die übrige Kraft aus der Rechnung bestimmen.",
    level: [
      {
        id: "fleder-4", name: "Hundertstel", anzeige: "rechnung", anlage: "kranz", spiegel: true, kraft: 300, ziel: 6,
        text: "Bring mindestens 6 Falter heim. Wie viel Kraft übrig ist, rechnest du jetzt selbst aus.",
        neu: "Der Rest steht nicht mehr da. Nach einem Flug kannst du ihn eintippen und mit dem Haken prüfen. Dann wird die Rechnung kürzer.",
        tipp: "Schreibe in Gedanken Komma unter Komma: 0,8 ist dasselbe wie 0,80. Also ist 0,8 + 0,35 = 1,15.",
        laengen: [55, 100, 105, 55, 40, 35, 70, 110, 35, 65, 105, 100],
        plaetze: ["teich", "scheuche", "laterne", "eiche", "kirche", "pilze", "muehle"], falter: [3, 1, 3, 2, 1, 3, 1],
      },
      {
        id: "fleder-5", name: "Beerenpause", anzeige: "rechnung", anlage: "wald", kraft: 280, ziel: 7,
        text: "Bring mindestens 7 Falter heim. Frieda hat Kraft für 2,8 km. Beeren geben ihr neue Kraft.",
        tipp: "Ein Umweg zu den Beeren lohnt sich, wenn sie mehr Kraft geben, als der Umweg kostet.",
        laengen: [105, 45, 120, 45, 60, 50, 30, 30, 75, 105, 110, 105, 115, 85, 60], beeren: { 3: 40 },
        plaetze: ["muehle", "heu", "", "kirche", "laterne", "zelt", "teich", "scheuche", "pilze"], falter: [3, 2, 0, 1, 3, 3, 1, 1, 3],
      },
      {
        id: "fleder-6", name: "Beerenwahl", anzeige: "rechnung", anlage: "faecher", kraft: 300, naechte: 2, ziel: 12,
        text: "Bring in zwei Nächten mindestens 12 Falter heim. Die Beeren wachsen jede Nacht nach.",
        tipp: "Suche zuerst die Runde mit den meisten Faltern. Prüfe dann, welcher Strauch dabei wirklich hilft.",
        laengen: [45, 50, 85, 75, 90, 90, 70, 115, 45, 30, 90, 85, 55, 50], beeren: { 2: 70, 9: 50 },
        plaetze: ["eiche", "", "zelt", "teich", "kirche", "laterne", "muehle", "pilze", ""], falter: [3, 0, 2, 2, 2, 2, 2, 2, 0],
      },
    ],
  },
  {
    name: "Mit Merkzettel",
    ziel: "Die übrige Kraft selbst mitführen, auch bei Schildern in m und km.",
    level: [
      {
        id: "fleder-7", name: "Merkzettel", anzeige: "zettel", anlage: "stern", kraft: 300, ziel: 10,
        text: "Bring mindestens 10 Falter heim. Schreib dir nach jedem Flug auf, wie viel Kraft übrig ist.",
        tipp: "Ziehe jede Strecke gleich ab und schreibe den Rest auf den Zettel. Beeren zählst du dazu.",
        laengen: [40, 45, 100, 55, 55, 35, 80, 90, 45, 70, 35, 40], beeren: { 6: 45 },
        plaetze: ["laterne", "teich", "kirche", "heu", "eiche", "", "scheuche", "muehle"], falter: [3, 3, 2, 3, 2, 0, 1, 2],
      },
      {
        id: "fleder-8", name: "Auch Meter", anzeige: "zettel", anlage: "wald", spiegel: true, kraft: 350, ziel: 7,
        text: "Bring mindestens 7 Falter heim. Frieda hat Kraft für 3,5 km. Manche Schilder zeigen Meter.",
        tipp: "1000 m sind 1 km. Also sind 600 m = 0,6 km und 50 m = 0,05 km.",
        laengen: [50, 95, 70, 110, 50, 55, 75, 115, 45, 110, 100, 70, 35, 110, 65], beeren: { 2: 45, 6: 80 }, meter: [1, 4, 5, 8, 11, 12, 14],
        plaetze: ["zelt", "", "pilze", "eiche", "muehle", "", "kirche", "heu", "teich"], falter: [1, 0, 3, 2, 2, 0, 3, 3, 2],
      },
      {
        id: "fleder-9", name: "Drei Nächte", anzeige: "zettel", anlage: "faecher", spiegel: true, kraft: 250, naechte: 3, ziel: 11,
        text: "Bring in drei Nächten mindestens 11 Falter heim. Frieda hat jede Nacht Kraft für 2,5 km.",
        tipp: "Verteile die Plätze auf die drei Nächte, bevor du losfliegst. Kurze Runden sind auch gut.",
        laengen: [75, 45, 115, 30, 30, 60, 55, 55, 110, 75, 40, 60, 60, 90], beeren: { 3: 80 }, meter: [4, 7, 11],
        plaetze: ["laterne", "scheuche", "", "zelt", "teich", "kirche", "pilze", "eiche", "muehle"], falter: [3, 3, 0, 1, 2, 1, 1, 2, 3],
      },
      {
        id: "fleder-zufall", name: "Neue Karte", zufall: true, anzeige: "zettel",
        text: "Bring genug Falter heim. Karte, Kraft und Ziel sind jedes Mal andere.",
        tipp: "Suche erst Plätze mit vielen Faltern, die nah beieinander liegen. Rechne den Heimweg immer mit.",
      },
    ],
  },
];
