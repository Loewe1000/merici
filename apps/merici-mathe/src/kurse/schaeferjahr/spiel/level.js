// Die Level, nur Daten: Übersicht und Server lesen sie mit. ids stehen im Lernstand: nie ändern.
// neu: ein Satz im ersten Sommer. lage: siehe regeln.js. Preise und Ziele sind ausgemessen: Wer rechnet, gewinnt meist in ein bis zwei
// Partien, die Faustregel „halbes Geld in Zaun, Rest in Schafe“ verliert ab Level 2 (regeln.test.mjs rechnet nach).
const schaf = (preis, gras, ertrag) => ({ art: "schaf", preis, gras, ertrag }), extra = 7;

export const KAPITEL = [
  {
    name: "Zaun und Gras",
    ziel: "Der Umfang kostet Zaun, der Flächeninhalt gibt Gras.",
    level: [
      {
        id: "schaefer-1", name: "Die erste Weide",
        text: "Stecke eine Weide ab und kaufe genau so viele Schafe, wie darauf satt werden.",
        tipp: "Länge mal Breite gibt die Quadratmeter Gras. Teile durch 4, dann weißt du, wie viele Schafe satt werden.",
        lage: { b: 12, h: 8, geld: 30, sommer: 2, zaunpreis: 1, extra, arten: [schaf(2, 4, 2)], ziel: [7], weiden: [{ x: 4, y: 3, b: 3, h: 2 }] },
      },
      {
        id: "schaefer-2", name: "An der Felswand", neu: "An der Felswand brauchst du keinen Zaun.",
        text: "An der Felswand brauchst du keinen Zaun. So reicht dein Geld für mehr Gras.",
        tipp: "Lege die lange Seite der Weide an den Fels. Dann bezahlst du nur drei Seiten.",
        lage: { b: 12, h: 8, wand: { oben: [2, 10] }, geld: 28, sommer: 3, zaunpreis: 2, extra, arten: [schaf(2, 4, 4)], ziel: [10],
          weiden: [{ x: 5, y: 4, b: 3, h: 2 }] },
      },
      {
        id: "schaefer-3", name: "Teurer Zaun", neu: "Jeder Meter Zaun kostet jetzt 3 Taler.",
        text: "Jeder Meter Zaun kostet jetzt 3 Taler. Suche Formen mit viel Gras und wenig Zaun.",
        tipp: "Vergleiche zwei Weiden mit gleich viel Zaun: Welche hat mehr Quadratmeter?",
        lage: { b: 13, h: 8, wand: { oben: [1, 11] }, geld: 48, sommer: 4, zaunpreis: 3, extra, arten: [schaf(4, 4, 4)], ziel: [11],
          weiden: [{ x: 5, y: 4, b: 3, h: 2 }] },
      },
    ],
  },
  {
    name: "Zaun nach Maß",
    ziel: "Du bestellst den Zaun selbst. Fels und Wasser sparen Zaun, aber dort wächst kein Gras.",
    level: [
      {
        id: "schaefer-4", name: "In der Felsecke", neu: "Bestelle den Zaun jetzt selbst. Für jeden Meter, der fehlt, läuft ein Schaf weg.",
        text: "Ab jetzt bestellst du den Zaun selbst. Für jeden Meter, der fehlt, läuft ein Schaf weg.",
        tipp: "Zähle nur die Seiten, an denen kein Fels steht. In der Ecke sind das Länge plus Breite.",
        lage: { b: 12, h: 9, wand: { oben: [0, 8], links: [0, 6] }, geld: 32, sommer: 4, zaunpreis: 3, extra, messen: true,
          arten: [schaf(3, 5, 4)], ziel: [10], weiden: [{ x: 5, y: 4, b: 3, h: 2 }] },
      },
      {
        id: "schaefer-5", name: "Am Teich", neu: "Am Wasser brauchst du keinen Zaun, aber dort wächst auch kein Gras.",
        text: "Am Wasser brauchst du keinen Zaun. Auf dem Teich wächst aber kein Gras.",
        tipp: "Liegt ein Stück Teich in der Weide, ziehe seine Fläche ab. Am Ufer brauchst du keinen Zaun.",
        lage: { b: 13, h: 9, hindernis: [{ art: "teich", x: 3, y: 0, b: 7, h: 3 }], geld: 35, sommer: 4, zaunpreis: 2, extra, messen: true,
          arten: [schaf(3, 4, 3)], ziel: [11], weiden: [{ x: 5, y: 5, b: 3, h: 2 }] },
      },
      {
        id: "schaefer-6", name: "Der Felsvorsprung", neu: "Du darfst um den Fels herum bauen, darauf wächst kein Gras.",
        text: "Der Fels ragt in die Wiese. Du darfst um ihn herum bauen, dann hat das Gras die Form eines L.",
        tipp: "Rechne erst das ganze Rechteck aus und ziehe dann das Felsstück ab.",
        lage: { b: 13, h: 9, wand: { oben: [0, 13] }, hindernis: [{ art: "fels", x: 5, y: 0, b: 3, h: 3 }], geld: 32, sommer: 4, zaunpreis: 2,
          extra, messen: true, arten: [schaf(4, 4, 3)], ziel: [10], weiden: [{ x: 5, y: 5, b: 3, h: 2 }] },
      },
    ],
  },
  {
    name: "Ziegen und Dürre",
    ziel: "Zwei Herden und ein trockener Sommer verlangen einen Plan.",
    level: [
      {
        id: "schaefer-7", name: "Schafe und Ziegen", neu: "Jede Herde braucht ihre eigene Weide.",
        text: "Schafe und Ziegen vertragen sich nicht. Jede Herde bekommt ihre eigene Weide.",
        tipp: "Lege die Weiden nebeneinander. Den Zaun dazwischen brauchst du nur einmal.",
        lage: { b: 12, h: 8, wand: { oben: [2, 10] }, geld: 48, sommer: 3, zaunpreis: 2, extra, messen: true,
          arten: [schaf(3, 4, 3), { art: "ziege", preis: 5, gras: 6, ertrag: 5 }], ziel: [5, 3],
          weiden: [{ x: 2, y: 4, b: 3, h: 2 }, { x: 8, y: 4, b: 3, h: 2 }] },
      },
      {
        id: "schaefer-8", name: "Der Dürresommer", text: "Im 4. Sommer regnet es nicht. Dann braucht jedes Schaf 8 m² statt 4 m².",
        tipp: "Rechne für den 4. Sommer mit 8 m² je Schaf. Die Weide muss dann für die ganze Herde reichen.",
        lage: { b: 13, h: 9, wand: { oben: [2, 13] }, hindernis: [{ art: "teich", x: 0, y: 4, b: 3, h: 5 }], geld: 34, sommer: 5, zaunpreis: 2,
          extra, messen: true, arten: [schaf(5, 4, 3)], duerre: { sommer: 4, gras: 8 }, ziel: [10], weiden: [{ x: 5, y: 5, b: 3, h: 2 }] },
      },
      {
        id: "schaefer-zufall", name: "Neues Land", text: "Fels, Teich, Preise und Geld sind jedes Mal anders.", zufall: true,
        tipp: "Schau zuerst, wo Fels oder Wasser dir Zaun sparen. Rechne dann, wie viele Schafe satt werden.",
      },
    ],
  },
];
