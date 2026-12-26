// Die Gärten von „Riese, Zwerg, Riese“, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// gaerten    je Level drei, von Hand ausgesucht: jede Rechnung geht in einem Schritt im Kopf. Nach drei Fehlversuchen
//            kommt der nächste an die Reihe, sonst wäre Durchprobieren schneller als Rechnen.
//            Bis Level 4 ohne Sackgassen: Wer jeden Schritt richtig rechnet, kommt an.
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
        text: "Wähle den Bogen, mit dem der Wichtel am Hindernis vorbeikommt. Rechne, bevor er losläuft.",
        tipp: "Rechne mit der Größe, die über ihm steht. Vergleiche dein Ergebnis mit der Zahl am Hindernis.",
        gaerten: [
          {
            start: ["2"],
            stationen: [
              ["mauer", "5"],
              ["loch", "3"],
            ],
            boegen: ["*1/2", "*3", "*1/3", ":1/2"],
          },
          {
            start: ["3"],
            stationen: [
              ["loch", "1"],
              ["mauer", "3"],
            ],
            boegen: ["*1/4", "*3", ":3", ":1/4"],
          },
          {
            start: ["2"],
            stationen: [
              ["mauer", "5"],
              ["mauer", "20"],
            ],
            boegen: [":1/3", ":4", "*1/3", "*4"],
          },
        ],
      },
      {
        id: "riese-2",
        name: "Mal oder geteilt",
        bruch: true,
        text: "Drei Hindernisse, fünf Bögen. Ob er wächst oder schrumpft, siehst du erst, wenn du rechnest.",
        tipp: "Geteilt durch ein Viertel heißt mal 4. Mal ein Viertel heißt geteilt durch 4.",
        gaerten: [
          {
            start: ["2"],
            stationen: [
              ["mauer", "5"],
              ["loch", "2 1/2"],
              ["mauer", "2"],
            ],
            boegen: ["*1/2", ":1/3", ":3", "*1/4", "*2"],
          },
          {
            start: ["12"],
            stationen: [
              ["loch", "3"],
              ["mauer", "12"],
              ["mauer", "25"],
            ],
            boegen: [":6", "*4", ":1/6", "*1/3", ":1/3"],
          },
          {
            start: ["8"],
            stationen: [
              ["loch", "2"],
              ["mauer", "4"],
              ["mauer", "40"],
            ],
            boegen: ["*1/2", "*4", ":4", ":1/5", "*1/3"],
          },
        ],
      },
      {
        id: "riese-3",
        name: "Seerosen",
        bruch: true,
        neu: "Neu ist der Teich. Ist der Wichtel zu klein, reicht sein Sprung nicht. Ist er zu groß, tragen ihn die Blätter nicht.",
        text: "Am Teich darf der Wichtel nicht zu klein und nicht zu groß sein. Bring ihn ans Ziel.",
        tipp: "Vergleiche am Teich zweimal: mit der kleineren Zahl und mit der größeren.",
        gaerten: [
          {
            start: ["12"],
            stationen: [
              ["loch", "6"],
              ["teich", "1", "2 1/2"],
              ["mauer", "5"],
            ],
            boegen: ["*5", ":1/2", "*1/4", "*1/2", "*3/2"],
          },
          {
            start: ["2"],
            stationen: [
              ["teich", "5", "12"],
              ["mauer", "15"],
              ["teich", "20", "50"],
            ],
            boegen: ["*4", ":1/3", "*1/4", ":2", "*3/2"],
          },
          {
            start: ["8"],
            stationen: [
              ["teich", "1 1/2", "3"],
              ["teich", "3", "4"],
              ["loch", "2"],
            ],
            boegen: ["*5", "*1/4", ":1/4", "*1/2", "*3/2"],
          },
        ],
      },
    ],
  },
  {
    name: "Das Komma springt",
    ziel: "Mit 0,1 und 0,01 malnehmen und teilen, einen Schritt vorausdenken.",
    level: [
      {
        id: "riese-4",
        name: "Kommasprung",
        text: "Jetzt stehen auf den Bögen Dezimalzahlen. Achte darauf, wohin das Komma springt.",
        tipp: "Geteilt durch 0,1 heißt mal 10. Mal 0,1 heißt geteilt durch 10.",
        gaerten: [
          {
            start: ["4"],
            stationen: [
              ["mauer", "25"],
              ["loch", "6"],
              ["loch", "2"],
            ],
            boegen: [":0.5", ":4", ":0.1", ":10", "*5"],
          },
          {
            start: ["2"],
            stationen: [
              ["loch", "0.3"],
              ["teich", "0.2", "0.4"],
              ["mauer", "3"],
            ],
            boegen: ["*3", "*10", ":0.5", "*0.1", "*0.5"],
          },
          {
            start: ["1.2"],
            stationen: [
              ["loch", "0.15"],
              ["teich", "0.15", "0.4"],
              ["teich", "0.6", "1"],
            ],
            boegen: [":4", "*0.1", ":0.1", ":0.5", "*4"],
          },
        ],
      },
      {
        id: "riese-5",
        name: "Mauseloch",
        neu: "Neu ist die Sackgasse: Ein Bogen passt, aber danach klappt keiner mehr. Dann gehst du einen Schritt zurück. Das kostet keinen Versuch.",
        text: "Ein Bogen kann jetzt passen und später fehlen. Sieh dir auch das übernächste Hindernis an.",
        tipp: "Geteilt durch 0,01 heißt mal 100. Passen zwei Bögen, dann rechne mit beiden noch einen Schritt weiter.",
        gaerten: [
          {
            start: ["4"],
            stationen: [
              ["mauer", "20"],
              ["loch", "0.3"],
              ["mauer", "1.5"],
            ],
            boegen: ["*2", ":0.2", "*10", ":4", "*0.01"],
          },
          {
            start: ["2"],
            stationen: [
              ["loch", "0.8"],
              ["teich", "2", "4"],
              ["mauer", "200"],
            ],
            boegen: [":0.01", ":4", ":0.5", "*0.2", "*4"],
          },
          {
            start: ["2"],
            stationen: [
              ["teich", "3", "8"],
              ["loch", "0.05"],
              ["teich", "0.15", "0.3"],
            ],
            boegen: [":2", "*0.01", "*4", ":0.5", ":0.1"],
          },
        ],
      },
      {
        id: "riese-6",
        name: "Die Kirsche",
        neu: "Neu ist die Kirsche. Der Wichtel pflückt sie nur, wenn er genau so groß ist, wie sie hoch hängt.",
        text: "Bring den Wichtel ans Ziel. An der Kirsche muss seine Größe genau stimmen.",
        tipp: "An der Kirsche musst du genau rechnen. An den anderen Hindernissen reicht oft ein Überschlag.",
        gaerten: [
          {
            start: ["0.8"],
            stationen: [
              ["mauer", "4"],
              ["loch", "2.5"],
              ["kirsche", "3.2"],
            ],
            boegen: ["*0.5", ":4", ":0.5", "*0.2", "*10"],
          },
          {
            start: ["0.6"],
            stationen: [
              ["mauer", "0.8"],
              ["kirsche", "0.24"],
              ["loch", "0.1"],
            ],
            boegen: [":4", ":0.2", ":0.5", "*10", ":5"],
          },
          {
            start: ["4"],
            stationen: [
              ["mauer", "12"],
              ["kirsche", "32"],
              ["loch", "6"],
            ],
            boegen: ["*4", "*0.1", "*2", "*0.2", "*3"],
          },
        ],
      },
    ],
  },
  {
    name: "Der lange Weg",
    ziel: "Vier Bögen aus sechs wählen, Brüche und Dezimalzahlen gemischt.",
    level: [
      {
        id: "riese-7",
        name: "Vier am Stück",
        text: "Vier Hindernisse, sechs Bögen, Brüche und Dezimalzahlen gemischt. Zwei Bögen bleiben übrig.",
        tipp: "Schau zwei Hindernisse weit voraus. Heb einen Bogen auf, wenn dort nur er passt.",
        gaerten: [
          {
            start: ["0.8"],
            stationen: [
              ["teich", "5", "15"],
              ["mauer", "10"],
              ["loch", "3"],
              ["mauer", "4"],
            ],
            boegen: ["*3/4", "*1/2", "*0.1", "*10", "*2.5", ":1/4"],
          },
          {
            start: ["0.8"],
            stationen: [
              ["mauer", "4"],
              ["loch", "1.5"],
              ["mauer", "1"],
              ["loch", "0.25"],
            ],
            boegen: ["*3/2", "*10", ":5", ":0.2", "*0.1", "*1/2"],
          },
          {
            start: ["1.2"],
            stationen: [
              ["teich", "0.2", "0.25"],
              ["mauer", "2"],
              ["loch", "2"],
              ["teich", "2.5", "6"],
            ],
            boegen: ["*2.5", ":10", ":1/5", "*0.2", ":0.1", "*3/4"],
          },
        ],
      },
      {
        id: "riese-8",
        name: "Kirsche zuletzt",
        text: "Die Kirsche hängt ganz am Ende. Nach vier Bögen muss seine Größe genau stimmen.",
        tipp: "Für die Größe am Ende ist egal, in welcher Reihenfolge die vier Bögen stehen.",
        gaerten: [
          {
            start: ["0.6"],
            stationen: [
              ["mauer", "5"],
              ["loch", "1.5"],
              ["loch", "1"],
              ["kirsche", "1.5"],
            ],
            boegen: ["*1/5", ":2.5", "*1/2", "*2.5", "*10", ":1/2"],
          },
          {
            start: ["4"],
            stationen: [
              ["loch", "0.8"],
              ["teich", "0.6", "1"],
              ["mauer", "3"],
              ["kirsche", "1.2"],
            ],
            boegen: [":1/2", "*0.2", "*1.5", ":10", "*2/5", "*5"],
          },
          {
            start: ["0.6"],
            stationen: [
              ["teich", "3", "8"],
              ["mauer", "20"],
              ["loch", "20"],
              ["kirsche", "30"],
            ],
            boegen: ["*2/5", ":0.1", "*2.5", "*1/2", ":4", "*4"],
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
            start: ["6", "3"],
            stationen: [
              ["mauer", "10"],
              ["loch", "12"],
              ["mauer", "6"],
            ],
            boegen: ["*3/2", "*0.1", "*2.5", "*4", "*1/2"],
          },
          {
            start: ["2.4", "1.2"],
            stationen: [
              ["loch", "0.25"],
              ["mauer", "0.3"],
              ["loch", "0.3"],
            ],
            boegen: ["*1/2", "*2.5", "*0.1", ":0.2", "*3/2"],
          },
          {
            start: ["8", "4"],
            stationen: [
              ["mauer", "5"],
              ["teich", "5", "15"],
              ["mauer", "25"],
            ],
            boegen: ["*3/2", "*1/2", "*10", "*2.5", "*0.1"],
          },
        ],
      },
      {
        id: "riese-zufall",
        name: "Neue Gärten",
        zufall: true,
        erzeuge: { n: 4, m: 6, art: "gemischt", kirsche: 0.5, zwei: 0.3 },
        text: "Jedes Mal ein neuer Garten mit vier Stationen, manchmal mit Kirsche oder mit zwei Wichteln.",
        tipp: "Streiche zuerst alle Bögen, die in die falsche Richtung gehen. Rechne dann nur mit dem Rest.",
      },
    ],
  },
];
