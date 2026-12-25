// Die Abende in der Monsterküche, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// gaeste     Monster aus arten.js, jedes bekommt eine andere Regel
// regeln     was zur Wahl steht: "6" = teilbar durch 6, "3-9" = durch 3, aber nicht durch 9
// portionen  Zahlen für alle Gäste zusammen, ein falscher Tipp kostet drei (regeln.js, STRAFE)
// stellen    genau so viele Ziffern hat jede Zahl. Drei, sobald es um Quersummen geht, denn bis 100 reicht das kleine Einmaleins
// fest, hand, einstieg   Regel, Kekse und erste Zahl der Einführung. Sonst ist jede Partie neu, ein verratenes Geheimnis wäre keins
// regelZahl  so viele Regeln werden aus dem Vorrat gezogen (Zufall)
export const KAPITEL = [
  {
    name: "Erste Gäste",
    ziel: "Endziffern und Quersummen verraten, was ein Monster frisst.",
    level: [
      {
        id: "monster-1", name: "Ein Gast", gaeste: ["kruemel"], regeln: ["2", "3", "5"], portionen: 3, stellen: 2,
        fest: ["3"], hand: [1, 4, 2, 9, 5], einstieg: [1, 2],
        text: "Krümel frisst nur zweistellige Zahlen, die zu seiner Regel passen. Finde die Regel mit 3 Portionen.",
        tipp: "Gut ist eine Zahl, die zu einem Teil der Regeln passt und zum anderen Teil nicht.",
      },
      {
        id: "monster-2", name: "Zwei Gäste", gaeste: ["muff", "zott"], regeln: ["2", "3", "5", "10"], portionen: 6, stellen: 2,
        text: "Zwei Gäste mit zwei verschiedenen Regeln. Mach beide mit 6 Portionen satt.",
        tipp: "Endet eine Zahl auf 5, ist sie durch 5 teilbar, aber nicht durch 2 und nicht durch 10.",
      },
      {
        id: "monster-3", name: "Quersumme", gaeste: ["pelle", "schluerf"], regeln: ["2", "3", "5", "9", "10"], portionen: 7, stellen: 3,
        text: "Ab jetzt haben alle Zahlen drei Stellen. Neu ist die Regel „durch 9“. Mach beide mit 7 Portionen satt.",
        tipp: "132 hat die Quersumme 6. Darum ist 132 durch 3 teilbar, aber nicht durch 9.",
      },
      {
        id: "monster-4", name: "Drei Gäste", gaeste: ["knurps", "moppel", "fips"], regeln: ["2", "3", "4", "5", "9", "10"], portionen: 10,
        stellen: 3,
        text: "Drei Gäste, drei verschiedene Regeln, 10 Portionen. Neu ist die Regel „durch 4“.",
        tipp: "Für die Teilbarkeit durch 4 zählen nur die letzten zwei Ziffern.",
      },
    ],
  },
  {
    name: "Die Sechs",
    ziel: "Durch 6 teilbar heißt durch 2 und durch 3 teilbar.",
    level: [
      {
        id: "monster-5", name: "Die Sechs", gaeste: ["wusch", "bolle"], regeln: ["2", "3", "6"], portionen: 4, stellen: 3,
        text: "Nur drei Regeln, aber sie sind verwandt. Mach beide Gäste mit 4 Portionen satt.",
        tipp: "Eine Zahl ist durch 6 teilbar, wenn sie gerade ist und ihre Quersumme durch 3 teilbar ist.",
      },
      {
        id: "monster-6", name: "Verwandte", gaeste: ["grummel", "kruemel", "schmatz"], regeln: ["2", "3", "4", "6", "9"], portionen: 9, stellen: 3,
        text: "Fünf Regeln, die oft dieselben Zahlen erlauben. Mach drei Gäste mit 9 Portionen satt.",
        tipp: "180 passt zu allen fünf Regeln und verrät nichts. Suche Zahlen, die nur zu einigen passen.",
      },
      {
        id: "monster-7", name: "Knappe Küche", gaeste: ["zott", "fips", "muff"], regeln: ["2", "3", "4", "5", "6", "9", "10"], portionen: 10,
        stellen: 3,
        text: "Sieben Regeln, drei Gäste, 10 Portionen. Überlege vor jedem Wurf, was er dir verrät.",
        tipp: "Am besten passt deine Zahl zu etwa der Hälfte der Regeln, die noch übrig sind.",
      },
    ],
  },
  {
    name: "Mit Ausnahme",
    ziel: "Regeln wie „durch 3, aber nicht durch 9“ genau unterscheiden.",
    level: [
      {
        id: "monster-8", name: "Mit Ausnahme", gaeste: ["schluerf", "grummel"], regeln: ["2", "4", "2-4", "3", "9", "3-9"], portionen: 7,
        stellen: 3,
        text: "„3, nicht 9“ bedeutet durch 3 teilbar, aber nicht durch 9. Mach beide mit 7 Portionen satt.",
        tipp: "120 passt zu „3“ und zu „3, nicht 9“. 180 passt zu „3“ und zu „9“, aber nicht zu „3, nicht 9“.",
      },
      {
        id: "monster-9", name: "Acht Regeln", gaeste: ["bolle", "knurps", "wusch"], regeln: ["2", "4", "2-4", "2-3", "3", "6", "9", "3-9"],
        portionen: 11, stellen: 3,
        text: "Acht Regeln stehen zur Wahl. Mach drei Gäste mit 11 Portionen satt.",
        tipp: "Wirf zuerst eine Zahl, die durch 2 teilbar ist, aber nicht durch 3. Oder umgekehrt.",
      },
      {
        id: "monster-zufall", name: "Volles Haus", zufall: true, gaeste: ["schmatz", "pelle", "moppel"], portionen: 12, stellen: 3,
        regelZahl: 8,
        regeln: ["2", "3", "4", "5", "6", "9", "10", "2-4", "2-3", "3-2", "3-9", "5-10"],
        text: "Jedes Mal andere Gäste und andere Regeln. Mach alle drei mit 12 Portionen satt.",
        tipp: "Schau zuerst, bei welchem Gast deine Ziffern gerade am meisten verraten.",
      },
    ],
  },
];
