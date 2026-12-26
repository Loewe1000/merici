// Die Level von „Fünf Netze“, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// lage      feld [größtes x, größtes y], netze, ziel, wuermer [x, y, Schwarm], igel, versteckt (nur Koordinaten stehen da),
//           pfeile je Schwarm (vor Fang 1, vor Fang 2, dann von vorn), muster: ein Weg, alle zu fangen (regeln.test.mjs spielt ihn nach)
// wuerfel   Feld und Netze im Zufallslevel, die Lagen dazu stehen in naechte.js
//
// Gefangen ist nur, was wirklich im Netz liegt. Bei jedem Fang im Muster ist um die Schnur herum Platz:
// kein Tier und kein Igel näher als 0,4 Kästchen.
// Das Ziel ist mit lauter geraden Netzen nirgends zu schaffen (außer in Level 1). Beides prüft regeln.test.mjs.

export const KAPITEL = [
  {
    name: "Der Schwarm steht still",
    ziel: "Vierecke erkennen und spannen, auch wenn sie schräg liegen.",
    level: [
      {
        id: "netze-1",
        name: "Erster Fang",
        text: "Fange mindestens 6 Würmchen. Jedes Netz geht nur einmal.",
        tipp: "Nur was im Netz sitzt, ist gefangen. Spanne die Schnur so weit außen, dass kein Würmchen darauf sitzt.",
        lage: {
          feld: [9, 6],
          netze: ["rechteck", "quadrat"],
          ziel: 6,
          wuermer: [[2, 2], [3, 3], [2, 4], [3, 2], [7, 3], [8, 3], [7, 4], [8, 4]],
          igel: [[5, 3], [5, 5]],
          muster: [
            { art: "rechteck", ecken: [[1, 1], [4, 1], [4, 5], [1, 5]] },
            { art: "quadrat", ecken: [[6, 2], [9, 2], [9, 5], [6, 5]] },
          ],
        },
      },
      {
        id: "netze-2",
        name: "Schräg gespannt",
        text: "Fange mindestens 7 Würmchen. Die Igel lassen für gerade Netze kaum Platz.",
        tipp: "Im Parallelogramm haben gegenüberliegende Seiten dieselben Schritte, zum Beispiel 3 nach rechts, 1 nach oben.",
        lage: {
          feld: [8, 6],
          netze: ["parallelogramm", "rechteck", "trapez"],
          ziel: 7,
          wuermer: [[6, 5], [5, 5], [5, 3], [4, 2], [5, 2], [7, 4], [2, 4], [3, 5], [1, 3]],
          igel: [[4, 4], [5, 4], [7, 1], [6, 1], [7, 2], [5, 1], [3, 3]],
          muster: [
            { art: "rechteck", ecken: [[0, 3], [1, 2], [4, 5], [3, 6]] },
            { art: "trapez", ecken: [[6, 6], [4, 5], [8, 3], [8, 5]] },
            { art: "parallelogramm", ecken: [[2, 0], [6, 2], [6, 4], [2, 2]] },
          ],
        },
      },
      {
        id: "netze-3",
        name: "Auf der Spitze",
        text: "Fange mindestens 7 Würmchen mit Quadrat, Raute und Drachen.",
        tipp: "Ein rechter Winkel auf dem Gitter: Erst 3 nach rechts und 1 nach oben, dann 1 nach links und 3 nach oben.",
        lage: {
          feld: [8, 6],
          netze: ["quadrat", "raute", "drachen"],
          ziel: 7,
          wuermer: [[7, 4], [7, 5], [7, 3], [2, 3], [1, 2], [1, 3], [4, 1], [4, 4], [4, 3]],
          igel: [[5, 4], [2, 4], [6, 2], [5, 5]],
          muster: [
            { art: "raute", ecken: [[6, 4], [7, 2], [8, 4], [7, 6]] },
            { art: "drachen", ecken: [[4, 0], [6, 1], [4, 5], [2, 1]] },
            { art: "quadrat", ecken: [[0, 2], [2, 1], [3, 3], [1, 4]] },
          ],
        },
      },
      {
        id: "netze-4",
        name: "Alle fünf Netze",
        text: "Fange mindestens 14 Würmchen. Welches Netz passt zu welcher Gruppe?",
        tipp: "Jedes Quadrat ist auch eine Raute und auch ein Rechteck. So kannst du ein anderes Netz aufheben.",
        lage: {
          feld: [9, 7],
          netze: ["quadrat", "rechteck", "raute", "parallelogramm", "drachen"],
          ziel: 14,
          wuermer: [[3, 5], [2, 2], [1, 4], [4, 5], [3, 3], [1, 6], [8, 4], [4, 4], [3, 4], [6, 6], [6, 4], [6, 5], [8, 3], [2, 5], [8, 2],
            [1, 1]],
          igel: [[3, 1], [5, 2], [5, 4], [5, 3], [6, 2], [4, 2], [4, 6]],
          muster: [
            { art: "quadrat", ecken: [[2, 4], [4, 3], [5, 5], [3, 6]] },
            { art: "raute", ecken: [[5, 5], [6, 3], [7, 5], [6, 7]] },
            { art: "drachen", ecken: [[0, 5], [1, 3], [3, 5], [1, 7]] },
            { art: "parallelogramm", ecken: [[6, 5], [8, 1], [9, 3], [7, 7]] },
            { art: "rechteck", ecken: [[0, 1], [2, 0], [4, 4], [2, 5]] },
          ],
        },
      },
    ],
  },
  {
    name: "Der Schwarm zieht weiter",
    ziel: "Punkte mit einem Pfeil verschieben und das Netz dort spannen, wo sie landen.",
    level: [
      {
        id: "netze-5",
        name: "Hin und zurück",
        text: "Vor dem Fang zieht der Schwarm um den Pfeil weiter, beim nächsten Mal zurück. Fange mindestens 7.",
        tipp: "Zähle von jedem Würmchen aus die Schritte des Pfeils. Setze dort ein Kreuz und spanne das Netz um die Kreuze.",
        lage: {
          feld: [9, 6],
          netze: ["rechteck", "quadrat", "parallelogramm"],
          ziel: 7,
          wuermer: [[3, 2], [3, 3], [1, 4], [1, 3], [5, 4], [7, 4], [6, 5], [7, 5], [0, 4]],
          igel: [[4, 2], [4, 4], [4, 5], [2, 5], [5, 5], [8, 1], [4, 1], [1, 2]],
          pfeile: [[[2, 0], [-2, 0]]],
          muster: [
            { art: "quadrat", ecken: [[1, 4], [2, 2], [4, 3], [3, 5]] },
            { art: "parallelogramm", ecken: [[5, 6], [7, 2], [9, 2], [7, 6]] },
            { art: "rechteck", ecken: [[4, 3], [5, 1], [9, 3], [8, 5]] },
          ],
        },
      },
      {
        id: "netze-6",
        name: "Schräger Pfeil",
        text: "Fange mindestens 11 Würmchen. Der Pfeil geht nun nach links und nach oben.",
        tipp: "Denk dir das Netz um die Würmchen herum. Dann verschiebst du jeden Pfosten um den Pfeil.",
        lage: {
          feld: [9, 7],
          netze: ["quadrat", "raute", "parallelogramm", "drachen"],
          ziel: 11,
          wuermer: [[8, 3], [8, 4], [7, 5], [5, 1], [9, 4], [7, 4], [3, 1], [9, 3], [4, 1], [5, 6], [6, 4], [2, 6], [1, 6], [3, 6]],
          igel: [[6, 3], [5, 3], [4, 3], [4, 4], [6, 2], [8, 2]],
          pfeile: [[[-1, 1], [1, -1]]],
          muster: [
            { art: "quadrat", ecken: [[6, 4], [8, 3], [9, 5], [7, 6]] },
            { art: "raute", ecken: [[0, 6], [2, 5], [4, 6], [2, 7]] },
            { art: "parallelogramm", ecken: [[0, 2], [4, 0], [7, 1], [3, 3]] },
            { art: "drachen", ecken: [[4, 7], [5, 4], [9, 2], [7, 6]] },
          ],
        },
      },
      {
        id: "netze-7",
        name: "Weiter Zug",
        text: "Fange mindestens 13 Würmchen. Der Schwarm zieht jetzt weit.",
        tipp: "Liegt am Ziel ein Igel im Weg? Beim nächsten Fang landet die Gruppe wieder an einer anderen Stelle.",
        lage: {
          feld: [9, 7],
          netze: ["quadrat", "rechteck", "raute", "parallelogramm", "drachen"],
          ziel: 13,
          wuermer: [[4, 7], [4, 6], [3, 6], [8, 4], [8, 2], [8, 5], [5, 7], [6, 6], [5, 5], [8, 7], [9, 6], [7, 7], [2, 2], [3, 3], [2, 3]],
          igel: [[5, 4], [5, 2], [4, 2], [3, 1], [4, 1], [5, 1], [1, 6]],
          pfeile: [[[-2, -2], [2, 2]]],
          muster: [
            { art: "parallelogramm", ecken: [[0, 4], [1, 2], [3, 4], [2, 6]] },
            { art: "quadrat", ecken: [[0, 3], [2, 1], [4, 3], [2, 5]] },
            { art: "rechteck", ecken: [[4, 5], [8, 3], [9, 5], [5, 7]] },
            { art: "drachen", ecken: [[7, 1], [9, 2], [9, 7], [6, 3]] },
            { art: "raute", ecken: [[0, 1], [4, 3], [6, 7], [2, 5]] },
          ],
        },
      },
    ],
  },
  {
    name: "Laub und Falter",
    ziel: "Koordinaten lesen und zwei Pfeile auseinanderhalten.",
    level: [
      {
        id: "netze-8",
        name: "Igel im Laub",
        text: "Drei Igel schlafen unter dem Laub. Du kennst nur ihre Koordinaten. Fange mindestens 12 Würmchen.",
        tipp: "Die erste Koordinate zählt nach rechts, die zweite nach oben. Setze zuerst auf jede der drei Stellen ein Kreuz.",
        lage: {
          feld: [9, 7],
          netze: ["quadrat", "rechteck", "raute", "parallelogramm", "drachen"],
          ziel: 12,
          wuermer: [[4, 3], [4, 1], [4, 2], [8, 4], [7, 4], [9, 4], [2, 4], [2, 2], [2, 3], [3, 6], [7, 0], [5, 6], [4, 6], [6, 1], [7, 1]],
          igel: [[6, 3], [7, 3], [8, 3], [8, 1], [7, 2]],
          versteckt: [[4, 4], [3, 2], [5, 3]],
          pfeile: [[[-2, 1], [2, -1]]],
          muster: [
            { art: "drachen", ecken: [[3, 5], [7, 4], [8, 5], [7, 6]] },
            { art: "parallelogramm", ecken: [[0, 6], [4, 5], [7, 6], [3, 7]] },
            { art: "raute", ecken: [[1, 3], [2, 1], [3, 3], [2, 5]] },
            { art: "rechteck", ecken: [[0, 2], [2, 1], [4, 5], [2, 6]] },
            { art: "quadrat", ecken: [[3, 1], [5, 0], [6, 2], [4, 3]] },
          ],
        },
      },
      {
        id: "netze-9",
        name: "Zwei Schwärme",
        text: "Würmchen und Falter haben verschiedene Pfeile. Fange zusammen mindestens 12.",
        tipp: "Setze erst Kreuze für die Würmchen, dann für die Falter. Ein Netz kann beide fangen.",
        lage: {
          feld: [9, 7],
          netze: ["quadrat", "rechteck", "raute", "parallelogramm", "drachen"],
          ziel: 12,
          wuermer: [[9, 4, 0], [9, 6, 0], [9, 5, 0], [5, 7, 0], [2, 7, 0], [2, 5, 0], [0, 1, 1], [7, 6, 1], [1, 4, 1], [3, 5, 1], [8, 4, 1],
            [6, 6, 1], [1, 2, 0], [1, 3, 0], [4, 5, 1]],
          igel: [[3, 4], [3, 6], [5, 3], [6, 2], [3, 3]],
          pfeile: [[[-1, -2], [1, 2]], [[1, 1], [-1, -1]]],
          muster: [
            { art: "quadrat", ecken: [[3, 5], [5, 4], [6, 6], [4, 7]] },
            { art: "rechteck", ecken: [[5, 6], [7, 2], [9, 3], [7, 7]] },
            { art: "parallelogramm", ecken: [[0, 4], [1, 0], [2, 3], [1, 7]] },
            { art: "drachen", ecken: [[1, 1], [2, 2], [1, 7], [0, 2]] },
            { art: "raute", ecken: [[7, 3], [8, 0], [9, 3], [8, 6]] },
          ],
        },
      },
      {
        id: "netze-zufall",
        name: "Neue Nacht",
        text: "Jede Nacht ein neuer Schwarm, mit zwei Pfeilen und Igeln im Laub.",
        tipp: "Beginne mit der größten Gruppe. Das Parallelogramm passt am häufigsten, heb es dir auf.",
        zufall: true,
        wuerfel: {
          feld: [9, 7],
          netze: ["quadrat", "rechteck", "raute", "parallelogramm", "drachen"],
        },
      },
    ],
  },
];
