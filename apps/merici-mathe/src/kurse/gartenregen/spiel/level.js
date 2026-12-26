// Die Gärten, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// Punkte [x, y] in Metern ab der Mitte des Gartens (9 m breit, 8,5 m hoch), Mauern [x1, y1, x2, y2]
// sprenger  so viele werden gesetzt, anschluesse = mögliche Stellen
// summe     höchste Summe der Winkel (fehlt: keine), radius = fest (fehlt: einstellbar)
// ziel      so viele Blumen müssen an einem Tag nass werden, nasse = erlaubte nasse Katzen (fehlt: 0)
// anschluesse: Die ersten stehen am Anfang. Ab Level 4 reichen sie nie, wenn die Strahlen auf Blumen zeigen (6 und 9: daneben doch)
// tage      so oft darf das Wasser laufen, geo = Geodreieck einmal je Garten
// Spielraum beim Winkel: 20° und mehr. In den Leveln 1 bis 3 liegt er zwischen zwei Vielfachen von 30°, damit stures Erhöhen nicht trifft.
// Ab Level 3 führt r = 4 m für alle Sprenger nie ans Ziel (regeln.test.mjs)

export const KAPITEL = [
  {
    name: "Ein Sprenger",
    ziel: "Du schätzt, wie weit sich der Wasserstrahl drehen muss.",
    level: [
      {
        id: "regen-1",
        name: "Erster Regen",
        text: "Gieße alle 4 Blumen. Die Katzen sollen trocken bleiben.",
        tipp: "Der Winkel ist etwas größer als ein rechter Winkel. Ein rechter Winkel hat 90°.",
        lage: {
          sprenger: 1, tage: 2, ziel: 4, radius: 4,
          anschluesse: [[-0.9, -2.6]],
          blumen: [[2.2, -1.7], [1.8, 0.3], [-0.2, 0.3], [-2.5, 1.1]],
          katzen: [[-3.4, -0.8], [0.8, -3.7]],
          start: [{ an: 0, start: 320, winkel: 45, r: 4 }],
        },
      },
      {
        id: "regen-2",
        name: "Über 90°",
        text: "Gieße alle 5 Blumen. Die Katzen sollen trocken bleiben.",
        tipp: "Ein gestreckter Winkel hat 180°. Wie viel fehlt hier bis dahin?",
        neu: "Neu: das Geodreieck. Du darfst es in jedem Garten einmal anlegen. Lies die Skala ab, die am Strahl mit 0° beginnt.",
        lage: {
          sprenger: 1, tage: 2, ziel: 5, radius: 4, geo: true,
          anschluesse: [[0.3, 1.5]],
          blumen: [[-3.2, 0.2], [-1.4, -0.3], [-0.2, -2.1], [2.1, -2.3], [3.2, -0.2]],
          katzen: [[-2.7, 2.1], [3.2, 1.4], [0.3, 3.1]],
          start: [{ an: 0, start: 250, winkel: 45, r: 4 }],
        },
      },
      {
        id: "regen-3",
        name: "Der Radius",
        text: "Gieße alle 5 Blumen. Stelle auch ein, wie weit das Wasser spritzt.",
        tipp: "Der Strahl hat jeden Meter einen Strich. Drehe ihn zur Blume, die am weitesten weg steht.",
        neu: "Neu: der Radius r. So weit kommt das Wasser. Auf dem Strahl siehst du jeden Meter einen Strich.",
        lage: {
          sprenger: 1, tage: 2, ziel: 5, geo: true,
          anschluesse: [[-0.8, -0.9]],
          blumen: [[1.1, -0.4], [1.1, 1.4], [-0.8, 1.9], [-2.7, 1.4], [-3.6, -0.5]],
          katzen: [[-2.4, 2.6], [-3.1, -1.9], [1.7, -1.7]],
          start: [{ an: 0, start: 0, winkel: 45, r: 2 }],
        },
      },
    ],
  },
  {
    name: "Zwei Sprenger",
    ziel: "Beide Winkel zusammen haben eine Grenze. Du entscheidest, wo die Sprenger stehen.",
    level: [
      {
        id: "regen-4",
        name: "Zwei Sprenger",
        text: "Gieße mindestens 6 von 7 Blumen. Beide Winkel zusammen: höchstens 240°.",
        tipp: "Suche zuerst einen Platz, von dem aus viele Blumen nebeneinander liegen und keine Katze dazwischen.",
        neu: "Neu: zwei Sprenger. Tippe auf einen freien Wasserhahn, dann steht der gewählte Sprenger dort.",
        lage: {
          sprenger: 2, summe: 240, tage: 3, ziel: 6, geo: true,
          anschluesse: [[2.3, 1.8], [1.4, -2.8], [-0.7, 1.1]],
          blumen: [[3.4, -2.2], [3.5, 0.2], [-2.4, 0.7], [-1.5, 3.4], [-1.5, -1.4], [-3.1, -2.4], [2.2, -0.1]],
          katzen: [[1, 0.4], [-3.1, -0.8], [0, -1.8]],
        },
      },
      {
        id: "regen-5",
        name: "Vier Hähne",
        text: "Gieße mindestens 7 von 8 Blumen. Beide Winkel zusammen: höchstens 200°.",
        tipp: "Es gibt zwei Gruppen von Blumen. Suche für jede einen Wasserhahn, bei dem keine Katze dazwischen liegt.",
        lage: {
          sprenger: 2, summe: 200, tage: 3, ziel: 7, geo: true,
          anschluesse: [[0.1, 2.8], [3, -2.4], [-2.2, -1.7], [-1.1, 0]],
          blumen: [[0.3, -3.4], [3.5, -0.2], [3.1, 1.2], [3, 2.7], [-3.6, -3], [-3.1, 2.5], [0.5, -1.5], [-0.3, -2.3]],
          katzen: [[-3.5, 1.3], [1.1, 0.1], [1.3, -2.5]],
        },
      },
      {
        id: "regen-6",
        name: "Wenig Wasser",
        text: "Gieße mindestens 7 von 8 Blumen. Beide Winkel zusammen: höchstens 130°.",
        tipp: "Je weiter weg ein Sprenger steht, desto kleiner ist der Winkel für dieselben Blumen.",
        lage: {
          sprenger: 2, summe: 130, tage: 3, ziel: 7, geo: true,
          anschluesse: [[-1.3, 2.7], [-3.8, 1.9], [2.9, -2.5], [-1.9, -0.6]],
          blumen: [[0.9, 3.3], [-0.2, -3.1], [1.8, 1.7], [1, -2.1], [-2.7, 3.1], [1.3, -3.5], [2.7, 0.9], [-2.9, 1.3]],
          katzen: [[-0.8, -1.9], [-1.9, -3.1], [2.8, 3.4]],
        },
      },
    ],
  },
  {
    name: "Große Winkel, Mauern",
    ziel: "Überstumpfe Winkel, Mauern im Weg und drei Sprenger.",
    level: [
      {
        id: "regen-7",
        name: "Über 180°",
        text: "Gieße alle 7 Blumen mit einem einzigen Sprenger. Die Katzen sollen trocken bleiben.",
        tipp: "Schätze den Winkel, der trocken bleiben soll. Rechne dann 360° minus diesen Winkel.",
        lage: {
          sprenger: 1, tage: 2, ziel: 7, geo: true,
          anschluesse: [[0.6, -0.9]],
          blumen: [[1.8, -2.2], [3.6, -1.1], [2.5, 0.9], [1.3, 3.1], [-1, 3.2], [-1.9, 1.1], [-3.2, -0.1]],
          katzen: [[-2.1, -1.9], [0.5, -2.9], [-0.9, -3.7], [3.5, 3.5]],
          start: [{ an: 0, start: 60, winkel: 45, r: 2 }],
        },
      },
      {
        id: "regen-8",
        name: "Die Mauer",
        text: "Gieße mindestens 7 von 8 Blumen. Beide Winkel zusammen: höchstens 220°.",
        tipp: "Hinter einer Mauer bleibt es trocken. Das hilft auch einer Katze.",
        neu: "Neu: Mauern. Das Wasser kommt nicht hindurch, dahinter bleibt es trocken.",
        lage: {
          sprenger: 2, summe: 220, tage: 3, ziel: 7, geo: true,
          mauern: [[-0.5, -2.25, -0.5, -0.75], [2, 0.5, 2, 2.5]],
          anschluesse: [[2.9, 2.5], [2.7, -1.1], [-2.2, -1.5], [0.6, 2.3]],
          blumen: [[1.6, -2], [0, 0.9], [3.4, -2.4], [-3.5, -3.4], [-1, -3.2], [-2.2, -3.1], [-1.2, 1.3], [1.1, 0.6]],
          katzen: [[1.7, -3.4], [0.3, -1.5], [-2.5, 1]],
        },
      },
      {
        id: "regen-9",
        name: "Drei Sprenger",
        text: "Gieße mindestens 8 von 9 Blumen. Alle drei Winkel zusammen: höchstens 330°.",
        tipp: "Beginne mit der Blume, die nur von einem einzigen Wasserhahn aus gut zu erreichen ist.",
        lage: {
          sprenger: 3, summe: 330, tage: 3, ziel: 8, geo: true,
          mauern: [[0.5, 1.5, 2.5, 1.5], [1, -1.5, 3, -1.5]],
          anschluesse: [[1.8, -3.1], [-0.3, 1.1], [0.3, -1.9], [-2.9, -1.8]],
          blumen: [[-3.7, 1.8], [-3.6, -3.3], [3.4, -2.2], [3.1, 1.1], [-1.3, 3.6], [1.1, 0.5], [1.8, 2.4], [-0.2, -3.4], [-2.5, 0.3]],
          katzen: [[-2.1, 2.5], [-0.7, -0.6], [2.9, 2.6]],
        },
      },
      {
        id: "regen-zufall",
        name: "Neuer Garten",
        text: "Jeder Garten ist neu. Wie viele schaffst du hintereinander?",
        tipp: "Vergleiche zuerst die Wasserhähne: Wo liegen viele Blumen nebeneinander und keine Katze dazwischen?",
        zufall: true,
      },
    ],
  },
];
