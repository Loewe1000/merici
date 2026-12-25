// Die Gärten von „Riese, Zwerg, Riese“, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// gaerten    je Level drei, von Hand ausgesucht. Nach drei vergeblichen Läufen kommt der nächste an die Reihe,
//            sonst wäre Durchprobieren schneller als Rechnen.
//   start      Größe des Wichtels in Metern, bei zwei Wichteln zuerst der große
//   stationen  mauer: ab a, loch: bis a, teich: von a bis b, kirsche: genau a
//   boegen     Vorrat, "*3/4" heißt mal drei Viertel, ":0.1" geteilt durch 0,1. Ab dem zweiten Level liegen immer
//              Zahlen über und unter 1 darin, sonst stimmt „geteilt macht größer“ als Faustregel
// bruch      Größen als Brüche und gemischte Zahlen schreiben, sonst als Dezimalzahlen
// neu        Karte beim ersten Öffnen
// erzeuge    Vorgaben für den Zufall (regeln.js, wuerfleGarten)
export const KAPITEL = [
  {
    name: "Größer oder kleiner?",
    ziel: "Vorhersagen, ob Mal und Geteilt mit Brüchen größer oder kleiner machen.",
    level: [
      {
        id: "riese-1",
        name: "Erste Schritte",
        bruch: true,
        text: "Setze vor jedes Hindernis einen Zauberbogen, damit der Wichtel hindurchkommt.",
        tipp: "Rechne zuerst aus, wie groß der Wichtel nach dem ersten Bogen ist. Damit geht es weiter.",
        gaerten: [
          {
            start: ["2"],
            stationen: [
              ["mauer", "5"],
              ["loch", "3"],
            ],
            boegen: ["*1/2", "*3", ":1/2"],
          },
          {
            start: ["3"],
            stationen: [
              ["loch", "1"],
              ["mauer", "4"],
            ],
            boegen: ["*1/4", ":3", ":1/4"],
          },
          {
            start: ["2"],
            stationen: [
              ["mauer", "5"],
              ["mauer", "20"],
            ],
            boegen: [":1/3", "*1/3", "*4"],
          },
        ],
      },
      {
        id: "riese-2",
        name: "Mal oder geteilt",
        bruch: true,
        text: "Zwei Bögen von vieren reichen. Bring den Wichtel an beiden Hindernissen vorbei.",
        tipp: "Geteilt durch ein Viertel heißt mal 4. Mal ein Viertel heißt geteilt durch 4.",
        gaerten: [
          {
            start: ["3"],
            stationen: [
              ["loch", "6"],
              ["mauer", "15"],
            ],
            boegen: [":4", "*4", "*1/2", ":1/2"],
          },
          {
            start: ["4"],
            stationen: [
              ["mauer", "1 1/2"],
              ["loch", "3/4"],
            ],
            boegen: ["*3", ":4", "*1/2", ":1/4"],
          },
          {
            start: ["3"],
            stationen: [
              ["mauer", "8"],
              ["loch", "2 1/2"],
            ],
            boegen: ["*1/4", "*3", "*3/2", ":1/4"],
          },
        ],
      },
      {
        id: "riese-3",
        name: "Seerosen",
        bruch: true,
        neu: "Neu ist der Teich. Ist der Wichtel zu klein, reicht sein Sprung nicht. Ist er zu groß, tragen ihn die Blätter nicht.",
        text: "Ein Bogen passt am ersten Hindernis und führt trotzdem nicht ans Ziel. Plane beide zusammen.",
        tipp: "Probiere im Kopf jeden ersten Bogen, der passt, und rechne mit allen anderen weiter.",
        gaerten: [
          {
            start: ["6"],
            stationen: [
              ["mauer", "6"],
              ["teich", "2", "3"],
            ],
            boegen: [":3", ":2/3", "*5/2", ":1/4"],
          },
          {
            start: ["3"],
            stationen: [
              ["loch", "5"],
              ["teich", "30", "40"],
            ],
            boegen: [":3/2", ":3/4", ":1/8", ":4"],
          },
          {
            start: ["3"],
            stationen: [
              ["loch", "5"],
              ["teich", "20", "30"],
            ],
            boegen: ["*3/4", ":1/6", ":6", "*3/2"],
          },
        ],
      },
    ],
  },
  {
    name: "Das Komma springt",
    ziel: "Mit 0,1 und 0,01 malnehmen und teilen, drei Größen im Voraus planen.",
    level: [
      {
        id: "riese-4",
        name: "Kommasprung",
        text: "Jetzt sind es drei Hindernisse. Nur einer der vier Bögen bleibt übrig.",
        tipp: "Geteilt durch 0,1 heißt mal 10. Geteilt durch 0,01 heißt mal 100.",
        gaerten: [
          {
            start: ["2"],
            stationen: [
              ["loch", "0.4"],
              ["mauer", "40"],
              ["teich", "3", "4"],
            ],
            boegen: ["*10", ":5", ":0.01", "*0.1"],
          },
          {
            start: ["1.5"],
            stationen: [
              ["mauer", "3"],
              ["loch", "2"],
              ["teich", "120", "150"],
            ],
            boegen: [":5", "*0.5", "*2", ":0.01"],
          },
          {
            start: ["2"],
            stationen: [
              ["mauer", "20"],
              ["loch", "5"],
              ["teich", "400", "500"],
            ],
            boegen: [":10", ":0.01", ":0.1", ":5"],
          },
        ],
      },
      {
        id: "riese-5",
        name: "Mauseloch",
        text: "Drei Hindernisse, fünf Bögen. Zwei Bögen bleiben übrig, aber welche?",
        tipp: "Schau dir das dritte Hindernis an und überlege, wie groß er vor dem letzten Bogen sein muss.",
        gaerten: [
          {
            start: ["3"],
            stationen: [
              ["mauer", "3"],
              ["loch", "0.05"],
              ["teich", "0.06", "0.1"],
            ],
            boegen: [":0.4", ":0.5", "*4", "*0.01", "*1.5"],
          },
          {
            start: ["2"],
            stationen: [
              ["loch", "0.6"],
              ["mauer", "30"],
              ["teich", "250", "600"],
            ],
            boegen: [":0.01", "*0.4", ":5", "*10", ":10"],
          },
          {
            start: ["1.5"],
            stationen: [
              ["mauer", "5"],
              ["teich", "0.6", "1"],
              ["loch", "0.5"],
            ],
            boegen: ["*0.4", ":0.5", ":0.2", ":10", "*10"],
          },
        ],
      },
      {
        id: "riese-6",
        name: "Die Kirsche",
        neu: "Neu ist die Kirsche. Der Wichtel pflückt sie nur, wenn er genau so groß ist, wie sie hoch hängt.",
        text: "Bring den Wichtel ans Ziel und lass ihn unterwegs die Kirsche pflücken.",
        tipp: "Welche zwei Bögen machen aus der Startgröße genau die Höhe der Kirsche?",
        gaerten: [
          {
            start: ["3"],
            stationen: [
              ["loch", "1.5"],
              ["kirsche", "3"],
              ["teich", "0.2", "0.3"],
            ],
            boegen: ["*0.4", ":0.1", ":0.2", ":10", "*2.5"],
          },
          {
            start: ["2"],
            stationen: [
              ["mauer", "3"],
              ["kirsche", "0.05"],
              ["teich", "0.3", "0.6"],
            ],
            boegen: [":0.4", "*10", ":4", ":100", "*0.4"],
          },
          {
            start: ["3"],
            stationen: [
              ["mauer", "12"],
              ["kirsche", "30"],
              ["teich", "120", "250"],
            ],
            boegen: ["*10", "*4", ":0.2", ":0.4", "*1.5"],
          },
        ],
      },
    ],
  },
  {
    name: "Der lange Weg",
    ziel: "Vier Bögen aus sechs planen, Brüche und Dezimalzahlen gemischt.",
    level: [
      {
        id: "riese-7",
        name: "Vier am Stück",
        text: "Vier Hindernisse, sechs Bögen, Brüche und Dezimalzahlen gemischt. Zwei Bögen bleiben übrig.",
        tipp: "Suche das strengste Hindernis und überlege von dort aus vorwärts und rückwärts.",
        gaerten: [
          {
            start: ["2"],
            stationen: [
              ["loch", "0.8"],
              ["teich", "2.5", "5"],
              ["mauer", "25"],
              ["teich", "4", "8"],
            ],
            boegen: [":5", "*3/4", "*0.3", ":0.1", "*5/2", ":1/5"],
          },
          {
            start: ["0.6"],
            stationen: [
              ["loch", "0.2"],
              ["mauer", "0.6"],
              ["teich", "1.2", "2"],
              ["teich", "5", "12"],
            ],
            boegen: [":1/4", ":1/5", "*0.1", "*1.5", "*3", ":5"],
          },
          {
            start: ["1.5"],
            stationen: [
              ["teich", "5", "8"],
              ["loch", "0.06"],
              ["loch", "0.12"],
              ["mauer", "0.5"],
            ],
            boegen: ["*5/2", ":0.5", "*0.01", ":1/5", ":2.5", ":1/4"],
          },
        ],
      },
      {
        id: "riese-8",
        name: "Kirsche zuletzt",
        text: "Die Kirsche hängt ganz am Ende. Er muss sie nach vier Bögen genau erreichen.",
        tipp: "Für die Größe am Ende ist egal, in welcher Reihenfolge die vier Bögen stehen.",
        gaerten: [
          {
            start: ["1.2"],
            stationen: [
              ["mauer", "12"],
              ["teich", "3", "8"],
              ["teich", "0.6", "1.2"],
              ["kirsche", "96"],
            ],
            boegen: ["*3/2", ":0.01", ":0.1", ":5", ":2.5", ":10"],
          },
          {
            start: ["0.8"],
            stationen: [
              ["mauer", "1.2"],
              ["teich", "6", "8"],
              ["mauer", "500"],
              ["kirsche", "80"],
            ],
            boegen: ["*2.5", "*4", ":5", "*0.1", ":0.01", "*2/5"],
          },
          {
            start: ["0.6"],
            stationen: [
              ["teich", "1", "1.5"],
              ["teich", "5", "10"],
              ["loch", "20"],
              ["kirsche", "1200"],
            ],
            boegen: [":2/5", ":0.5", ":0.01", "*1/5", "*4", ":2.5"],
          },
        ],
      },
      {
        id: "riese-9",
        name: "Zwei Wichtel",
        neu: "Jetzt laufen zwei Wichtel durch dieselben Bögen. Beide müssen an jedem Hindernis vorbeikommen.",
        text: "Zwei Wichtel, dieselben Bögen. Bring beide an allen drei Hindernissen vorbei.",
        tipp: "An der Mauer zählt der kleine Wichtel, am Loch der große. Am Teich zählen beide.",
        gaerten: [
          {
            start: ["2.4", "1.2"],
            stationen: [
              ["loch", "6"],
              ["mauer", "30"],
              ["teich", "100", "400"],
            ],
            boegen: ["*3/4", ":1/4", ":0.1", "*2.5", ":2.5"],
          },
          {
            start: ["1.8", "0.9"],
            stationen: [
              ["loch", "1.2"],
              ["teich", "1.5", "4"],
              ["mauer", "12"],
            ],
            boegen: [":2.5", ":0.1", "*0.3", ":1/5", "*3"],
          },
          {
            start: ["2.4", "1.2"],
            stationen: [
              ["mauer", "6"],
              ["loch", "0.12"],
              ["teich", "0.02", "0.08"],
            ],
            boegen: ["*4", ":1/5", ":2.5", "*0.01", ":0.1"],
          },
        ],
      },
      {
        id: "riese-zufall",
        name: "Neue Gärten",
        zufall: true,
        erzeuge: { n: 4, m: 6, art: "gemischt", kirsche: 0.5, zwei: 0.3 },
        text: "Jedes Mal ein neuer Garten mit vier Stationen, manchmal mit Kirsche oder mit zwei Wichteln.",
        tipp: "Streiche zuerst im Kopf alle Bögen, die am ersten Hindernis nicht passen.",
      },
    ],
  },
];
