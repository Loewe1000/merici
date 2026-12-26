// Die Straßen, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// steine   Mitte in Metern vom Start; mit Stern: braucht zwei verschiedene Farben (aus zwei Läufen)
// tiere    Decke von … bis …
// laeufe   Ziel: höchstens so viele Läufe. Lösungen und Bestwerte prüft regeln.test.mjs
// start    Radius beim Öffnen, wenn er weit weg von der Lösung liegen soll (sonst der erste, der keinen Stein trifft)
// nurRad   der Klecks sitzt am Start unten (α = 0°), nur r ist einstellbar
// rad      fester Radius, nur α ist einstellbar
// kleckse  so viele darf ein Rad tragen
// neu      Karte beim Öffnen; probe = Einführung zum Mitmachen für den Winkel

/** Baupläne für neue Straßen, reihum und langsam schwerer: Kleckse je verstecktem Lauf, Steine, Tiere, erlaubte Läufe */
export const PLAENE = [
  { rollen: [1, 1], steine: 5, tiere: 1, laeufe: 3, doppelt: 1 },
  { rollen: [2, 1], steine: 6, tiere: 1, laeufe: 3, kleckse: 2, doppelt: 1 },
  { rollen: [2, 2], steine: 7, tiere: 2, laeufe: 3, kleckse: 2, doppelt: 1 },
  { rollen: [2, 1], steine: 6, tiere: 1, laeufe: 2, kleckse: 2 },
  { rollen: [1, 1, 1], steine: 6, tiere: 2, laeufe: 3 },
];

export const KAPITEL = [
  {
    name: "Nur das Rad",
    ziel: "Welcher Radius druckt im passenden Abstand?",
    level: [
      {
        id: "rad-1",
        name: "Erste Spur",
        text: "Stelle den Radius r ein und lass das Rad rollen. Färbe alle 3 Steine mit höchstens 2 Läufen.",
        tipp: "Der Abstand der Abdrücke ist der Umfang U. Aus U = 2 · π · r bekommst du r, wenn du durch 2 · π teilst.",
        steine: [4.4, 8.8, 13.2],
        start: 2,
        laeufe: 2,
      },
      {
        id: "rad-2",
        name: "Die Katze",
        text: "Färbe beide Steine mit höchstens 2 Läufen. Die Katze muss sauber bleiben.",
        tipp: "Ein Stein muss nicht der erste Abdruck sein. Vom Start bis zu ihm können auch 2 oder 3 Umdrehungen passen.",
        neu: "Die Katze schläft auf ihrer Decke. Trifft ein Abdruck die Decke, wäscht der Regen alles ab und der Lauf zählt nicht.",
        steine: [7.5, 11.3],
        start: 2,
        tiere: [{ art: "katze", von: 4.5, bis: 6.5 }],
        laeufe: 2,
      },
      {
        id: "rad-3",
        name: "Zwei Räder",
        text: "Färbe alle 4 Steine mit höchstens 3 Läufen. Die Gans muss sauber bleiben.",
        tipp: "Suche Steine, die zusammenpassen: Der eine liegt doppelt so weit vom Start weg wie der andere.",
        neu: "Ein Rad reicht hier nicht für alle Steine. Gefärbte Steine bleiben bunt, für den nächsten Lauf nimmst du ein anderes Rad.",
        steine: [4.4, 6.3, 8.8, 12.6],
        tiere: [{ art: "gans", von: 2, bis: 3.5 }],
        laeufe: 3,
      },
    ].map((l) => ({ ...l, nurRad: true })),
  },
  {
    name: "Rad und Winkel",
    ziel: "Wo sitzt der Klecks am Reifen?",
    level: [
      {
        id: "rad-4",
        name: "Klecks vorn",
        text: "Das Rad steht fest, du drehst den Klecks. Färbe alle 4 Steine mit höchstens 3 Läufen.",
        tipp: "Liegt ein Stein weiter weg als U, dann zieh U ab. Der Rest ist b. Welcher Teil von U ist das?",
        probe: true,
        steine: [2.4, 5.2, 11.8, 14.6],
        tiere: [{ art: "katze", von: 7, bis: 9 }],
        rad: 1.5,
        laeufe: 3,
      },
      {
        id: "rad-5",
        name: "Beides wählen",
        text: "Jetzt wählst du r und α. Färbe alle 3 Steine mit höchstens 2 Läufen.",
        tipp: "Der Abstand der Steine gibt U und damit r. Danach gibt der erste Stein b und damit α.",
        steine: [1, 7.8, 14.6], // doppelter Radius (U = π · r gerechnet) ist nicht einstellbar
        laeufe: 2,
      },
      {
        id: "rad-6",
        name: "Zwei Spuren",
        text: "Färbe alle 5 Steine mit höchstens 3 Läufen. Die Gans muss sauber bleiben.",
        tipp: "Schreib die Abstände zwischen den Steinen auf. Kommt einer zweimal vor, passen die Steine zu einem Rad.",
        steine: [5, 6.4, 9.4, 12.1, 13.8],
        tiere: [{ art: "gans", von: 1.5, bis: 3.5 }],
        laeufe: 3,
      },
      {
        id: "rad-7",
        name: "Drei Spuren",
        text: "Färbe alle 6 Steine mit höchstens 4 Läufen. Katze und Gans müssen sauber bleiben.",
        tipp: "Suche drei Steine mit gleichem Abstand. Prüfe vor jedem Lauf, ob ein Abdruck auf eine Decke fällt.",
        steine: [1.9, 3.2, 5, 8.2, 9.6, 14.5],
        tiere: [
          { art: "katze", von: 5.5, bis: 7.5 },
          { art: "gans", von: 10.5, bis: 12 },
        ],
        laeufe: 4,
      },
    ],
  },
  {
    name: "Mehr Farbe",
    ziel: "Zwei Kleckse und Steine mit zwei Farben",
    level: [
      {
        id: "rad-8",
        name: "Zwei Kleckse",
        text: "Färbe alle 5 Steine mit höchstens 2 Läufen. Ein Rad trägt jetzt bis zu 2 Kleckse.",
        tipp: "Beide Kleckse drucken im selben Abstand U. Teile die Steine in zwei Gruppen mit gleichem Abstand.",
        neu: "Du kannst jetzt einen zweiten Klecks auf das Rad setzen. Er bekommt seinen eigenen Winkel.",
        steine: [1.7, 3.3, 8, 9.6, 14.3],
        tiere: [{ art: "katze", von: 11.5, bis: 13 }],
        laeufe: 2,
        kleckse: 2,
      },
      {
        id: "rad-9",
        name: "Zwei Farben",
        text: "Färbe alle 6 Steine mit höchstens 3 Läufen. Der geteilte Stein braucht zwei verschiedene Farben.",
        tipp: "Den geteilten Stein müssen beide Räder treffen. Welche Steine haben von ihm aus gleiche Abstände?",
        neu: "Jeder Lauf hat eine andere Farbe. Der geteilte Stein ist erst fertig, wenn ihn zwei Läufe getroffen haben.",
        steine: [1.3, 2.7, 4.4, 7.1, "10.1*", 11.5],
        tiere: [{ art: "gans", von: 8, bis: 9.5 }],
        laeufe: 3,
        kleckse: 2,
      },
      {
        id: "rad-zufall",
        name: "Neue Straße",
        text: "Jedes Mal eine neue Straße mit anderen Steinen und Tieren. Färbe alle Steine.",
        tipp: "Schreib die Abstände der Steine auf und suche gleiche. Ein großes Rad druckt selten und verschont die Tiere.",
        zufall: true,
      },
    ],
  },
];
