// Die Stege von „Kobold am Tor“, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
// kobold     1 nimmt die kleinste nächste Zahl, 2 denkt an deine Antwort mit, 3 rechnet alles durch
// noetig     so viele Tore müssen aufgehen, koepfe: Koboldköpfe zeigen, wohin er danach kann
// sprung, drehen: einmal im ganzen Level erlaubt. neu: einmalige Erklärung vor dem Level (Schlüssel in spiel.js)
// saetze     je Anlauf ein Satz Stege, danach geht es reihum weiter, dann gespiegelt. S = Start, T = Schloss vor dem Tor
// Zufall: groessen = [breit, hoch] je Tor, die Stege macht neuesBrett (regeln.js)
const b = (start, ziel, ...reihen) => ({ start, ziel, reihen });

export const KAPITEL = [
  {
    name: "Halbe und Drittel",
    ziel: "Erkennen, was mal und geteilt durch einen Bruch mit einer Zahl machen.",
    level: [
      {
        id: "kobold-1",
        name: "Das erste Tor",
        kobold: 1,
        noetig: 1,
        koepfe: true,
        saetze: [
          [
            b(12, 24, "S :1/2 :2", "·1/2 ·1/3 :1/3", "·3 ·2 T"),
          ],
          [
            b(18, 45, "S ·1/2 ·2", ":1/3 :3 :1/3", "·2 ·1/3 T"),
          ],
          [
            b(24, 48, "S :1/2 ·1/2", ":1/3 ·1/3 ·2", ":2 ·1/2 T"),
          ],
        ],
        text: "Der Steinling geht zum Tor. Öffne es: Er muss dort mindestens 24 tragen.",
        tipp: "Geteilt durch 1/2 verdoppelt eine Zahl. Mal 1/2 halbiert sie.",
      },
      {
        id: "kobold-2",
        name: "Zwei Tore",
        kobold: 1,
        noetig: 2,
        koepfe: true,
        saetze: [
          [
            b(18, 24, "S ·3 ·1/2", ":1/2 ·2 ·1/3", ":1/3 ·1/2 T"),
            b(24, 60, "S :1/2 ·2", "·1/2 ·1/2 :2", ":1/3 :1/3 T"),
          ],
          [
            b(12, 20, "S :1/2 ·2", "·3 :1/3 ·1/2", "·1/2 ·1/3 T"),
            b(24, 40, "S :1/2 :1/2", ":2 :3 ·1/2", "·1/2 :1/3 T"),
          ],
          [
            b(18, 20, "S ·2 :1/3", "·3 :1/2 ·1/2", ":2 ·1/3 T"),
            b(18, 32, "S ·2 ·1/2", ":2 ·1/3 :1/2", ":1/2 :1/3 T"),
          ],
        ],
        text: "Öffne beide Tore. Achte darauf, welche Platten du dem Kobold übrig lässt.",
        tipp: "Die Köpfe zeigen, wohin der Kobold danach kann. Was macht er dort aus deiner Zahl?",
      },
      {
        id: "kobold-3",
        name: "Zwei von drei",
        kobold: 1,
        noetig: 2,
        koepfe: true,
        saetze: [
          [
            b(12, 24, "S :1/2 :1/2 ·2", "·3 ·1/2 ·1/2 :3", ":1/2 ·1/3 :1/2 :1/2", ":2 :1/3 ·1/2 T"),
            b(12, 30, "S ·2 ·1/2 ·1/2", ":2 :3 :1/2 :1/3", ":2 :1/3 :1/2 ·1/2", ":1/2 ·1/3 :1/2 T"),
            b(36, 40, "S ·1/2 ·1/2 :1/2", "·2 ·1/3 :3 ·3", "·1/2 :2 ·2 :1/2", "·2 :3 :1/3 T"),
          ],
          [
            b(12, 24, "S :1/3 ·2 ·1/2", ":1/2 ·1/2 :3 :1/3", "·2 ·1/2 :1/2 :2", "·2 :3 :1/2 T"),
            b(36, 50, "S ·1/2 :2 ·1/3", "·1/3 ·1/3 :1/2 ·3", "·1/2 :1/3 :1/2 :1/2", "·2 :2 :1/3 T"),
            b(12, 30, "S ·2 :1/3 ·1/2", ":2 ·2 :3 :1/3", "·3 ·1/2 ·2 ·1/2", "·2 :3 :1/2 T"),
          ],
          [
            b(12, 24, "S :1/3 ·2 ·1/2", ":1/2 :2 :3 :1/3", "·2 ·1/2 :1/2 :2", ":1/2 ·1/3 :1/2 T"),
            b(36, 45, "S :2 ·3 :1/2", "·1/3 :1/2 ·1/2 ·1/3", ":1/3 ·1/3 :1/2 :1/2", ":2 :1/3 ·1/2 T"),
            b(12, 54, "S :2 ·3 ·2", ":1/2 :1/2 ·1/2 ·1/3", ":1/3 ·1/3 :1/2 ·2", ":2 :1/3 :2 T"),
          ],
        ],
        text: "Der Steg wird länger, der Kobold zieht zweimal. Öffne 2 von 3 Toren.",
        tipp: "Rechne für beide Platten zwei Züge weit: erst dein Zug, dann der Zug, der dem Kobold am meisten hilft.",
      },
    ],
  },
  {
    name: "Viertel und Komma",
    ziel: "Mit 1/4, 0,5 und 0,25 malnehmen und teilen und dabei vorausdenken.",
    level: [
      {
        id: "kobold-4",
        name: "Mit Komma",
        kobold: 2,
        noetig: 2,
        neu: "voraus",
        saetze: [
          [
            b(12, 20, "S :0,25 ·1/3 :0,5", ":3 :4 :0,25 :2", "·0,5 :0,5 :0,5 ·0,5", "·0,5 :0,25 ·0,25 T"),
            b(12, 30, "S ·1/2 :0,25 :0,5", "·0,25 :0,5 :2 ·1/3", ":1/4 ·1/3 :0,5 :1/4", "·0,5 ·4 :1/2 T"),
            b(24, 36, "S :2 :1/4 :0,5", "·1/4 :0,5 :2 ·0,5", "·0,5 ·1/3 :0,5 :1/2", ":0,5 :0,25 :1/3 T"),
          ],
          [
            b(24, 36, "S :0,25 :3 ·1/2", ":0,5 :4 ·0,25 ·4", ":2 ·1/3 :1/2 :0,5", "·4 ·0,25 :1/3 T"),
            b(12, 20, "S ·1/3 ·4 :1/3", ":4 :1/3 :1/4 :2", "·4 :0,5 :0,5 ·0,5", "·3 :1/4 ·0,25 T"),
            b(12, 40, "S :3 ·0,25 :1/3", "·0,5 ·2 ·2 :1/2", ":0,25 :1/3 ·1/2 :0,5", ":0,25 :4 :0,25 T"),
          ],
          [
            b(12, 18, "S :0,25 ·3 ·0,25", "·0,5 :0,5 :2 :3", "·4 :4 :0,5 ·0,5", ":2 :1/3 ·1/3 T"),
            b(24, 50, "S ·0,25 ·0,5 ·2", "·0,5 :0,25 ·1/3 :0,25", "·2 :2 :1/2 :0,5", ":0,5 ·0,5 :2 T"),
            b(24, 40, "S ·1/3 ·1/2 :1/4", "·0,5 ·0,25 :1/3 ·4", ":2 ·4 :1/2 :0,5", ":1/3 ·0,5 :1/3 T"),
          ],
        ],
        text: "Jetzt stehen auch Dezimalzahlen auf den Platten. Öffne 2 von 3 Toren.",
        tipp: "0,5 ist 1/2 und 0,25 ist 1/4. Geteilt durch 0,25 vervierfacht also.",
      },
      {
        id: "kobold-5",
        name: "Der Sprung",
        kobold: 2,
        noetig: 2,
        sprung: true,
        neu: "sprung",
        saetze: [
          [
            b(24, 36, "S :1/2 ·0,25 ·4", "·0,5 :2 :2 :3", ":1/4 ·1/3 :0,5 :0,5", ":4 :1/3 ·3 T"),
            b(12, 24, "S :0,25 :2 :0,5", ":0,5 :4 :0,25 ·1/4", "·0,5 ·2 :2 ·1/3", "·0,25 :0,5 :1/3 T"),
            b(12, 16, "S :0,25 ·1/2 :0,5", "·2 ·0,25 :0,25 ·0,25", ":2 ·2 :2 ·1/3", "·1/4 ·3 :0,5 T"),
          ],
          [
            b(12, 36, "S ·1/4 ·3 :3", ":2 :0,5 ·2 :1/2", "·4 :0,25 ·0,5 :1/3", "·1/2 :3 ·2 T"),
            b(24, 72, "S :1/4 ·0,25 :0,25", ":2 ·1/2 ·1/2 ·1/3", "·0,25 ·1/3 :0,5 :0,5", ":0,25 :1/3 ·3 T"),
            b(12, 32, "S :1/4 :2 :4", "·2 ·0,25 :1/3 ·2", "·0,5 :0,5 ·0,5 :3", "·0,25 ·2 ·3 T"),
          ],
          [
            b(12, 18, "S :0,5 :0,25 ·1/3", "·1/3 :1/2 :2 ·0,25", ":1/4 ·0,25 ·0,5 ·2", "·1/2 ·4 :1/3 T"),
            b(12, 27, "S ·0,5 ·4 ·1/3", "·1/3 :1/2 :0,25 ·0,25", "·0,25 :0,5 :2 :0,5", ":1/4 ·2 :1/3 T"),
            b(12, 36, "S :0,5 ·3 :0,5", "·0,25 :1/4 ·0,5 ·0,5", "·2 ·1/3 :1/3 ·1/3", ":2 ·4 ·1/2 T"),
          ],
        ],
        text: "Einmal darfst du über eine Platte springen. Öffne 2 von 3 Toren.",
        tipp: "Spare den Sprung auf. Er lohnt sich, wenn beide nächsten Platten dem Kobold helfen.",
      },
      {
        id: "kobold-6",
        name: "Der lange Steg",
        kobold: 2,
        noetig: 2,
        sprung: true,
        saetze: [
          [
            b(24, 30, "S ·1/3 ·0,5 ·0,5 :0,5", ":2 :4 ·3 :0,25 ·0,5", ":3 :0,25 ·2 :0,5 :2", ":1/2 ·0,5 :0,25 :4 ·3", "·3 ·2 :2 :0,5 T"),
            b(12, 15, "S ·2 ·1/4 ·3 :1/2", "·1/2 :2 :1/2 :0,25 ·0,25", ":0,5 :1/4 :0,5 ·1/2 :3", ":1/3 ·0,5 :3 :2 :0,25", ":3 :2 ·2 ·2 T"),
            b(12, 18, "S :4 :0,5 :0,25 ·0,5", ":2 ·4 :3 ·3 :3", ":1/3 ·0,5 :1/2 :0,5 ·0,5", ":1/4 :3 :0,25 ·0,25 :0,5", "·0,5 :0,5 ·0,5 ·3 T"),
          ],
          [
            b(12, 45, "S :0,5 :2 :1/3 ·1/3", "·0,5 ·2 :3 :4 :1/2", ":0,25 ·1/4 :0,5 :0,25 :2", "·0,5 :0,25 ·2 ·1/4 ·2", ":1/3 ·1/3 ·0,5 ·3 T"),
            b(
              12,
              30,
              "S :3 ·1/4 ·2 ·4",
              "·0,5 ·1/2 :0,25 :1/2 ·0,25",
              "·1/3 :1/3 :1/4 ·0,5 :1/2",
              ":0,25 :0,5 :0,5 ·1/2 :0,5",
              "·0,25 :1/4 ·1/4 ·3 T",
            ),
            b(
              12,
              24,
              "S :0,25 ·1/3 :0,5 ·2",
              ":0,5 :1/2 ·0,25 :0,25 ·0,25",
              ":0,25 :3 ·2 ·1/2 :0,5",
              ":4 ·0,5 :0,5 ·0,5 ·0,5",
              ":4 :0,25 ·1/4 :0,5 T",
            ),
          ],
          [
            b(
              24,
              48,
              "S :1/2 ·1/2 ·0,25 :2",
              ":1/3 :4 ·1/3 :0,5 :0,5",
              "·1/3 ·1/2 :0,25 ·0,25 :0,25",
              "·0,25 :1/2 ·0,5 :0,5 ·1/2",
              "·0,5 ·1/3 :1/3 :1/2 T",
            ),
            b(12, 24, "S :1/4 :2 :0,5 ·0,25", "·2 ·0,25 ·0,5 :0,5 ·1/2", "·0,5 ·2 ·4 :3 :1/2", "·0,5 :0,5 :2 ·3 ·1/2", ":1/3 :1/2 ·0,5 ·1/3 T"),
            b(12, 18, "S ·2 :2 :4 :1/4", ":0,25 ·1/4 ·1/2 ·1/3 :1/3", "·1/2 ·1/3 :1/2 :1/4 :0,5", "·0,5 :0,25 ·2 :2 ·0,5", ":0,5 ·0,5 ·0,25 :1/2 T"),
          ],
        ],
        text: "25 Felder, der Kobold zieht dreimal. Du darfst einmal springen. Öffne 2 von 3 Toren.",
        tipp: "Den letzten Zug hast immer du. Lauf auf eine Stelle zu, an der dort eine starke Platte wartet.",
      },
    ],
  },
  {
    name: "Zwei Drittel und 1,5",
    ziel: "Auch mit 2/3, 1,5 und 0,2 sicher rechnen und mehrere Züge planen.",
    level: [
      {
        id: "kobold-7",
        name: "Zwei Drittel",
        kobold: 3,
        noetig: 2,
        saetze: [
          [
            b(24, 72, "S :1,5 ·5 ·0,2", "·1/2 :1/3 ·2 ·1/4", "·1/3 :2/3 ·0,5 :0,5", ":1/2 ·1,5 :2/3 T"),
            b(36, 40, "S :2/3 ·0,25 :0,2", ":0,25 ·0,5 ·2/3 :3", ":1,5 ·1/2 ·2/3 :0,5", ":1,5 ·2 ·1,5 T"),
            b(12, 20, "S ·1,5 :1/3 :2", ":1/2 ·0,5 :0,5 ·2/3", ":2/3 :0,25 ·0,5 :0,5", ":1/3 ·0,25 :2/3 T"),
          ],
          [
            b(24, 40, "S :2/3 :1,5 :0,2", "·2/3 ·1/4 :1/3 :1,5", "·0,5 :0,5 ·0,5 :1/2", "·1/4 :1/2 :0,2 T"),
            b(24, 32, "S :2 ·2 ·0,25", "·1,5 ·1/2 ·1/3 :0,2", "·1/3 ·2/3 ·1,5 :2/3", ":1/3 ·0,5 :1/4 T"),
            b(60, 90, "S ·1/4 :0,5 :0,2", "·1,5 ·1/2 :1/2 ·2/3", "·2/3 ·3 :3 :1/2", ":1,5 :5 :1/3 T"),
          ],
          [
            b(12, 45, "S :3 :1/4 ·1,5", ":1/4 ·1,5 :2 :2/3", ":0,25 ·2/3 ·1/2 ·3", ":3 ·1/4 :1/2 T"),
            b(24, 40, "S :0,25 ·2 ·0,25", ":0,2 :2/3 ·0,5 :0,5", ":5 :1,5 ·0,5 ·1/2", "·0,5 ·1/4 :2/3 T"),
            b(24, 32, "S ·3 :2 :0,2", "·1,5 ·1/4 :1/4 :3", "·2 :1/2 ·0,5 :1,5", "·2/3 :1,5 :1/2 T"),
          ],
        ],
        text: "Der Kobold rechnet jetzt alle Züge bis zum Tor durch. Öffne 2 von 3 Toren.",
        tipp: "Geteilt durch 2/3 ist dasselbe wie mal 3/2, also mal 1,5. Die Zahl wächst um die Hälfte.",
      },
      {
        id: "kobold-8",
        name: "Umdrehen",
        kobold: 3,
        noetig: 2,
        drehen: true,
        neu: "drehen",
        saetze: [
          [
            b(24, 27, "S :2 :0,25 :1/3 ·2/3", ":1,5 :0,5 ·1,5 :2 ·2", "·0,5 ·3 ·1/4 :1,5 ·1/2", "·1,5 :1,5 ·0,5 ·3 T"),
            b(12, 15, "S :1/3 ·0,25 :1/3 :3", "·1,5 ·2 ·1,5 :1,5 ·1,5", ":1/3 :0,5 ·1/3 :0,5 ·2/3", "·2/3 ·1/2 ·2/3 ·1/2 T"),
            b(36, 50, "S ·1,5 :3 :1/4 :3", ":2 :1,5 ·2 :1/2 ·0,25", "·1/3 :2 ·2/3 ·1/2 ·2", "·0,25 :1/3 :1/2 ·1,5 T"),
          ],
          [
            b(12, 16, "S ·2/3 :1/2 :1/3 :1/2", ":1/2 ·3 ·1,5 ·1/4 ·0,5", ":0,5 :1/2 :3 :1/2 ·2", ":3 ·0,25 ·1/4 :2/3 T"),
            b(12, 27, "S :1,5 ·2 :0,25 ·0,25", ":2/3 :2 :0,5 ·3 ·0,5", ":1,5 :0,2 :2/3 ·2/3 :2/3", ":2/3 ·0,5 :1/2 :2 T"),
            b(36, 80, "S :1,5 :2/3 :0,25 ·1/4", "·1/3 :0,5 ·2 ·1/3 ·1,5", "·0,5 :2/3 :1,5 ·0,5 :1/2", ":3 :0,5 ·1/4 :0,2 T"),
          ],
          [
            b(12, 54, "S ·2 :2/3 ·1/2 ·3", ":2/3 :1/2 :2/3 :0,5 ·1/3", ":2/3 :1/2 ·1,5 ·0,5 :1,5", ":3 :0,5 ·1/3 :1/2 T"),
            b(12, 30, "S :1/3 ·1/4 ·5 ·2/3", "·1,5 ·0,5 :0,5 ·0,5 ·5", ":1,5 :1/3 ·1,5 :3 ·2/3", ":0,2 ·0,5 ·2 ·1/3 T"),
            b(12, 24, "S :1,5 ·5 ·2 ·0,5", "·1,5 :1/3 ·1,5 :0,5 ·1/4", ":2 ·2 ·2/3 :2 :0,5", "·1,5 :3 ·2 ·1/2 T"),
          ],
        ],
        text: "Einmal darfst du eine Platte umdrehen: aus mal wird geteilt. Öffne 2 von 3 Toren.",
        tipp: "Dreh eine Platte um, auf die der Kobold sicher muss. Aus seinem besten Feld wird dann deins.",
      },
      {
        id: "kobold-9",
        name: "Alles zusammen",
        kobold: 3,
        noetig: 2,
        sprung: true,
        drehen: true,
        saetze: [
          [
            b(12, 36, "S :2/3 ·1/4 ·5 :1/2", "·1/2 ·1/3 ·2 :1/4 :2", "·2/3 ·3 :1/2 ·0,25 ·2", ":2/3 :1,5 ·0,5 :0,25 :1/2", ":3 ·5 :1/3 ·0,5 T"),
            b(
              12,
              20,
              "S :1/2 :1/4 :2/3 :2",
              ":0,2 :2 ·1/3 ·0,25 :1/2",
              "·0,25 ·2/3 ·1/2 :1/4 :2",
              ":1/2 :2/3 :1/2 ·1/4 :1/2",
              ":5 ·2/3 ·0,5 :0,25 T",
            ),
            b(36, 40, "S ·2/3 :1/3 ·1/4 :0,5", ":1/3 ·1/2 :1/2 :1,5 :2/3", ":3 ·3 :2 :0,5 ·0,25", ":0,2 ·2/3 ·2/3 ·1/2 :1/2", ":5 :2 :1/2 :2 T"),
          ],
          [
            b(12, 36, "S :1/3 :3 ·2 ·1/2", ":1,5 :2 :2/3 ·1,5 :0,5", "·1/4 ·3 :1,5 ·3 :1,5", ":0,2 ·0,5 ·1,5 ·1/3 :1/2", ":2/3 ·3 :1,5 :1/3 T"),
            b(
              24,
              30,
              "S :1,5 :2/3 :2/3 ·1/3",
              "·1/2 :0,5 :0,2 ·1/2 :0,5",
              ":0,25 ·3 ·1/4 ·1,5 ·0,5",
              "·1/4 :3 :1/3 ·2/3 :0,5",
              ":0,5 :2/3 ·1/3 ·0,5 T",
            ),
            b(
              36,
              45,
              "S :1,5 :0,5 ·0,25 ·2",
              ":0,5 ·1/4 :2/3 :2 :1/2",
              ":2 :1/2 ·2/3 :0,25 ·1/2",
              ":2/3 :2 :0,5 ·0,25 :0,5",
              ":2/3 ·2/3 ·0,5 :0,25 T",
            ),
          ],
          [
            b(12, 45, "S :2/3 ·3 :1,5 :2/3", ":1,5 :2/3 :2 :0,25 :1,5", "·3 :2/3 :1/2 :3 ·1/2", "·0,25 ·2/3 ·0,5 :1/2 ·2", "·1/3 :2/3 :0,25 ·1/2 T"),
            b(30, 40, "S :1/4 :3 ·3 ·0,2", ":1,5 :5 :1/2 ·1/2 ·1,5", ":0,5 :0,25 ·1/4 ·3 ·2/3", ":2 :2 :2/3 :3 :2/3", ":2/3 :2 ·1/2 :0,5 T"),
            b(12, 54, "S ·1/2 ·2/3 ·0,5 ·1,5", "·1,5 :1/2 ·1/4 :1/4 :0,5", "·1,5 :1,5 :1/2 ·1,5 ·1,5", "·2 :2 ·3 :2 :1,5", "·2/3 ·1,5 ·2/3 :1/2 T"),
          ],
        ],
        text: "Langer Steg, ein Sprung und einmal Umdrehen für alle Tore. Öffne 2 von 3 Toren.",
        tipp: "Versuch es zuerst ohne Sprung und Umdrehen. Beide helfen am meisten kurz vor dem Tor.",
      },
      {
        id: "kobold-zufall",
        name: "Neue Tore",
        zufall: true,
        kobold: 3,
        noetig: 2,
        sprung: true,
        drehen: true,
        groessen: [
          [4, 4],
          [5, 4],
          [4, 5],
        ],
        text: "Immer neue Stege, ein Sprung und einmal Umdrehen. Öffne 2 von 3 Toren.",
        tipp: "Rechne für beide Platten aus, was der Kobold daraus machen kann. Nimm die, bei der mehr übrig bleibt.",
      },
    ],
  },
];
