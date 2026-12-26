// Die Höhlen, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// karte     Reihen von der Decke nach unten, abwechselnd 7 und 6 Plätze. Gleicher Buchstabe = gleich große Zahl, Punkt = frei
// werte     Schreibweisen je Buchstabe. Welche wo steht, entscheidet die Saat
// kanone    Kugeln für die Kanone: Zahl = Nenner, „z“ = 0,□  „h“ = 0,□□  „p“ = □□ %  „d“ = □,□
// erste     damit beginnt die Folge, danach zieht die Saat
// reihen    so tief dürfen Blasen hängen. bis = größte einstellbare Zahl in Ganzen (fehlt: 1)
// schuesse  Ziel. Der Löser braucht 2 oder 3 weniger, in Level 8 fünf. Karten sind gesucht: irgendein richtiger Treffer reicht ab Level 3 oft nicht (regeln.test.mjs)

const HALBE = { A: ["1/2", "2/4"], B: ["1/4", "2/8"], C: ["3/4", "6/8"] };

/** Themen für neue Höhlen */
export const THEMEN = [
  {
    werte: { A: ["1/2", "2/4", "3/6"], B: ["1/3", "2/6"], C: ["2/3", "4/6"], D: ["1/4", "2/8"], E: ["3/4", "6/8"], F: ["1/6"], G: ["5/6"] },
    kanone: [8, 9, 12, 16, 18],
  },
  {
    werte: {
      A: ["1/2", "0,5"],
      B: ["1/5", "0,2", "2/10"],
      C: ["2/5", "0,4"],
      D: ["3/5", "0,6"],
      E: ["4/5", "0,8"],
      F: ["1/4", "0,25"],
      G: ["3/4", "0,75"],
    },
    kanone: ["z", "h", "p", 10, 20],
  },
  {
    werte: { A: ["3/2", "1,5"], B: ["5/4", "1,25"], C: ["1/2", "0,5"], D: ["5/2", "2,5"], E: ["4/4", "1"], F: ["3/4", "0,75"] },
    kanone: [4, 6, 8, "d"],
    bis: 3,
  },
];

export const KAPITEL = [
  {
    name: "Halbe, Viertel, Achtel",
    ziel: "Durch Erweitern machst du einen Bruch genauso groß wie seine Nachbarn.",
    level: [
      {
        id: "blasen-1",
        name: "Erste Blasen",
        text: "Räume die Höhle mit höchstens 5 Schüssen. Triff Zahlen, die genauso groß sind wie deine.",
        tipp: "Ein Halbes sind zwei Viertel oder vier Achtel.",
        karte: ["AABBBCC", "AA..CC"],
        werte: { A: ["1/2"], B: ["1/4"], C: ["3/4"] },
        kanone: [4, 8],
        erste: [4, 8],
        reihen: 6,
        saat: 5,
        schuesse: 5,
      },
      {
        id: "blasen-2",
        name: "Sechzehntel",
        text: "Räume die Höhle mit höchstens 8 Schüssen.",
        tipp: "Von Achteln zu Sechzehnteln verdoppelst du Zähler und Nenner.",
        karte: ["BBCCDCA", "ABADDC", "BABBCCC", ".AACCC"],
        werte: { ...HALBE, D: ["3/8", "6/16"] },
        kanone: [8, 16],
        reihen: 7,
        saat: 285070,
        schuesse: 8,
      },
      {
        id: "blasen-3",
        name: "Am Faden",
        text: "Räume die Höhle mit höchstens 6 Schüssen. Was keinen Halt mehr hat, stürzt ab.",
        tipp: "3/16 und 5/16 triffst du mit Achteln nie. Schieße die Blasen weg, an denen sie hängen.",
        karte: [".DB.CC.", ".B..C.", "AAA.FEE", "DA..CE", "EDD.CCC"],
        werte: { A: ["1/2", "8/16"], B: ["1/4", "4/16"], C: ["3/4", "12/16"], D: ["6/16"], E: ["3/16"], F: ["5/16"] },
        kanone: [8, 4],
        reihen: 8,
        saat: 55993,
        schuesse: 6,
      },
    ],
  },
  {
    name: "Drittel, Sechstel, Zwölftel",
    ziel: "Nicht jeder Nenner passt zu jeder Zahl.",
    level: [
      {
        id: "blasen-4",
        name: "Drittel dazu",
        text: "Räume die Höhle mit höchstens 7 Schüssen. Überlege, welcher Treffer am meisten bringt.",
        tipp: "Kürze zuerst: 2/4 ist 1/2. Dann erweitere auf den Nenner in der Kanone.",
        karte: ["BAAAAAA", "DDAA.A", "DBCCBCC", "BCCDBA", ".D..BBA"],
        werte: { A: ["1/2", "2/4"], B: ["1/3", "2/6"], C: ["2/3", "4/6"], D: ["1/6", "2/12"] },
        kanone: [6, 12, 18],
        reihen: 8,
        saat: 7695,
        schuesse: 7,
      },
      {
        id: "blasen-5",
        name: "Zwei zur Wahl",
        text: "Räume die Höhle mit höchstens 8 Schüssen. Du darfst die beiden Blasen tauschen.",
        tipp: "Achtel treffen nie ein Drittel und Achtzehntel nie ein Viertel. Tausche und hebe die andere auf.",
        karte: ["EDDDBBE", "DDDDEB", ".DDDEBC", "D.DCDD", "D.C.CDD"],
        werte: { B: ["1/3", "3/9"], C: ["2/3", "6/9"], D: ["1/4", "2/8"], E: ["3/4", "6/8"] },
        kanone: [8, 9, 16, 18],
        erste: [8, 16, 8, 18, 18, 18, 16, 8, 9],
        reihen: 8,
        saat: 71183,
        schuesse: 8,
      },
      {
        id: "blasen-6",
        name: "Um die Ecke",
        text: "Räume die Höhle mit höchstens 8 Schüssen. Blasen prallen von den Wänden ab.",
        tipp: "Manche Stellen erreichst du nur über eine Wand. Ziele auf die Wand und verfolge die Punkte.",
        karte: ["BAAAAAD", "BACD.B", "B.CC...", "DD.C..", "E..B..."],
        werte: { A: ["5/6", "10/12"], B: ["1/3", "2/6"], C: ["1/4", "2/8"], D: ["2/3", "6/9"], E: ["3/4", "6/8"] },
        kanone: [12, 18, 24],
        reihen: 8,
        saat: 54598,
        schuesse: 8,
      },
    ],
  },
  {
    name: "Dezimalzahlen und Prozente",
    ziel: "Dieselbe Zahl als Bruch, mit Komma und in Prozent.",
    level: [
      {
        id: "blasen-7",
        name: "Mit Komma",
        text: "Räume die Höhle mit höchstens 8 Schüssen.",
        tipp: "0,4 sind vier Zehntel. Fünftel kannst du auf Zehntel erweitern.",
        karte: ["BAD.AAD", "DAAA.D", "DCC.ADC", "C.CBAA", ".CD.BAD"],
        werte: { A: ["1/2", "0,5", "3/6"], B: ["1/5", "0,2"], C: ["2/5", "0,4"], D: ["4/5", "0,8"] },
        kanone: ["z", 10, 20, 15],
        erste: ["z", 10],
        reihen: 8,
        saat: 6889,
        schuesse: 8,
      },
      {
        id: "blasen-8",
        name: "Prozente",
        text: "Räume die Höhle mit höchstens 11 Schüssen.",
        tipp: "Prozent heißt Hundertstel. Ein Viertel sind 25 Hundertstel.",
        karte: ["AAAAAEA", "ABBAAD", "BDB.AC.", "CCB.CC", ".AE..E."],
        werte: { A: ["1/2", "0,5"], B: ["1/4", "0,25"], C: ["3/4", "0,75"], D: ["1/5", "0,2"], E: ["7/10", "0,7"] },
        kanone: ["p", "h", 20],
        erste: ["p", "h"],
        reihen: 8,
        saat: 91550,
        schuesse: 11,
      },
      {
        id: "blasen-9",
        name: "Größer als 1",
        text: "Räume die Höhle mit höchstens 8 Schüssen. Manche Zahlen sind größer als 1.",
        tipp: "Ein Ganzes sind vier Viertel. Eineinhalb Ganze sind also sechs Viertel.",
        karte: ["CAAA.DA", ".AB..D", ".ABB.D.", "BBBEBD", "CEEB.BA"],
        werte: { A: ["3/2", "1,5"], B: ["5/4", "1,25"], C: ["1/2", "0,5"], D: ["5/2", "2,5"], E: ["4/4", "1"] },
        kanone: [4, 8, "d", 6],
        bis: 3,
        reihen: 8,
        saat: 5432,
        schuesse: 8,
      },
      {
        id: "blasen-zufall",
        name: "Neue Höhle",
        text: "Jede Höhle ist neu. Räume sie mit möglichst wenigen Schüssen.",
        tipp: "Sieh auch auf die nächste Blase. Oft lohnt es sich zu tauschen.",
        zufall: true,
      },
    ],
  },
];
