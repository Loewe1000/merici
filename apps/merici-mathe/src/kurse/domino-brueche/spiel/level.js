import { formen, steine } from "../../maulwurf-domino/spiel/leveldaten.js";

// Nur Daten. Steine als "Term|Term". Feste Level haben feste Steine, der Maulwurf antwortet auf dieselben Züge immer gleich.
// 5/4 und 1 1/4 stehen nie beide als Schreibweisen desselben Werts da.
// Zeigt das Spiel nur unechte Brüche oder nur gemischte Zahlen, sähen sie gleich aus.
/** Werte und ihre Schreibweisen für das Zufallslevel */
export const FORMEN = {
  "1/2": ["0,5", "50%", "1:2", "5/10"],
  "1/20": ["0,05", "5%", "1:20", "5/100"],
  "1/25": ["0,04", "4%", "1:25", "4/100"],
  "2/25": ["0,08", "8%", "2:25", "8/100"],
  "3/50": ["0,06", "6%", "3:50", "6/100"],
  "1/4": ["0,25", "25%", "1:4", "2/8"],
  "3/4": ["0,75", "75%", "3:4", "6/8"],
  "1/5": ["0,2", "20%", "1:5", "2/10"],
  "2/5": ["0,4", "40%", "2:5", "4/10"],
  "3/5": ["0,6", "60%", "3:5", "6/10"],
  "4/5": ["0,8", "80%", "4:5", "8/10"],
  "3/10": ["0,3", "30%", "3:10"],
  "1 1/4": ["1,25", "125%", "5:4", "1 1/4"],
  "1 1/2": ["1,5", "150%", "3:2", "1 1/2"],
  "1 1/3": ["1,(3)", "4:3", "1 1/3"],
  "1 3/10": ["1,3", "130%", "13:10"],
  "1/3": ["0,(3)", "1:3", "2/6"],
  "2/3": ["0,(6)", "2:3", "4/6"],
};
/** Werte, die typische Fehler verwechseln, kommen in „Endlos“ nur zusammen vor. Sonst gewinnt man oft, obwohl man einen davon macht */
const FALLEN = [["1/2", "1/5", "1/20"], ["2/5", "1/4", "1/25"], ["4/5", "1 1/4", "2/25"], ["1/3", "3/10", "3/50"], ["2/3", "3/5", "1 1/2"],
  ["3/4", "1 1/3", "1 3/10"]];
// „saetze“ sind die Zahlen für jedes weitere Mal: Die Steine passen genauso aneinander, sehen aber anders aus.
// Die Reihenfolge darin ist ausgesucht: Mit der Fehlvorstellung des Levels gewinnt man auch dort selten (fallen in regeln.test.mjs).
export const KAPITEL = [
  {
    name: "Bruch und Dezimalzahl",
    ziel: "Brüche kürzen und mit Dezimalzahlen vergleichen, zum Beispiel 0,4 = 4/10 = 2/5.",
    level: [
      {
        id: "bruchdomino-1",
        name: "Erste Partie",
        maulwurf: { art: "zufall" },
        saat: 1,
        saetze: [
          { formen: formen("1/3: 1/3  2/6  3/9 | 2/5: 2/5  4/10  6/15 | 3/4: 3/4  6/8  9/12 | 3/5: 3/5  6/10  9/15") },
          { formen: formen("1/4: 1/4  2/8  3/12 | 3/5: 3/5  6/10  9/15 | 2/3: 2/3  4/6  6/9 | 5/6: 5/6  10/12  15/18") },
          { formen: formen("1/5: 1/5  2/10  3/15 | 1/2: 1/2  2/4  3/6 | 2/5: 2/5  4/10  6/15 | 4/5: 4/5  8/10  12/15") },
        ],
        lage: {
          start: "3/4|8/10",
          ich: steine("4/6|6/9  1/2|4/5  2/4|9/12  12/15|2/3  6/8|4/6"),
          er: steine("8/10|3/6  6/9|3/6  2/4|3/4  2/3|6/8  4/5|6/9"),
          rest: steine("1/2|12/15  12/15|9/12  9/12|1/2"),
        },
        text: "Lege deine 5 Steine an, bevor der Maulwurf seine 5 los ist. Aneinander passt, was den gleichen Wert hat.",
        tipp: "Teile Zähler und Nenner durch dieselbe Zahl, bis es nicht mehr geht: 6/8 = 3/4.",
      },
      {
        id: "bruchdomino-2",
        name: "Mit Komma",
        maulwurf: { art: "eigen", klug: 0.5 },
        saat: 2,
        karte: "komma",
        saetze: [
          { text: "Werde deine 5 Steine zuerst los. 3/5 sieht aus wie 0,35, ist aber mehr.",
            formen: formen("3/5: 0,6  6/10  3/5 | 7/20: 35/100  7/20  0,35 | 9/20: 0,45  45/100  9/20 | 4/5: 0,8  4/5  8/10") },
          { text: "Werde deine 5 Steine zuerst los. 1/20 sieht aus wie 0,20, ist aber weniger.",
            formen: formen("1/5: 1/5  0,2  20/100 | 1/25: 1/25  4/100  0,04 | 1/20: 1/20  0,05  5/100 | 3/4: 0,75  3/4  6/8") },
        ],
        lage: {
          start: "2/4|4/10",
          ich: steine("0,5|1/4  1/2|2/5  0,25|0,2  2/10|2/8  2/8|0,5"),
          er: steine("1/5|2/4  0,25|0,4  1/5|1/4  4/10|2/10  1/2|0,4"),
          rest: steine("0,5|2/8  2/5|0,4  0,2|2/10"),
        },
        text: "Werde deine 5 Steine zuerst los. 2/5 sieht aus wie 0,25, ist aber mehr.",
        tipp: "Schreib die Dezimalzahl als Zehntel oder Hundertstel und kürze: 0,25 = 25/100 = 1/4.",
      },
      {
        id: "bruchdomino-3",
        kurz: true,
        reihen: 1,
        name: "Mit Null",
        maulwurf: { art: "eigen", klug: 0.7 },
        saat: 3,
        saetze: [
          { text: "Werde deine 6 Steine zuerst los. 0,08 sieht aus wie 0,80, ist aber viel weniger.",
            formen: formen("4/5: 0,8  0,80  4/5 | 2/25: 0,08  8/100  2/25 | " +
              "3/5: 0,6  0,60  3/5 | 3/50: 0,06  6/100  3/50 | 1/2: 0,5  0,50  1/2") },
          { text: "Werde deine 6 Steine zuerst los. 0,04 sieht aus wie 0,40, ist aber viel weniger.",
            formen: formen("2/5: 0,4  0,40  2/5 | 1/25: 0,04  4/100  1/25 | " +
              "3/5: 0,6  0,60  3/5 | 3/50: 0,06  6/100  3/50 | 1/5: 0,2  0,20  1/5") },
        ],
        lage: {
          start: "1/2|1/20",
          ich: steine("0,02|0,05  0,5|2/5  5/100|0,20  1/5|0,05  0,50|1/50  0,4|5/100"),
          er: steine("0,2|1/2  0,40|1/20  2/100|0,40  2/100|1/20  0,5|0,2  1/50|0,20"),
          rest: steine("0,50|0,4  1/5|0,02  2/5|0,02"),
        },
        text: "Werde deine 6 Steine zuerst los. 0,05 sieht aus wie 0,50, ist aber viel weniger.",
        tipp: "Nach dem Komma kommen erst die Zehntel, dann die Hundertstel: 0,50 = 5/10, aber 0,05 = 5/100.",
      },
    ],
  },
  {
    name: "Prozent und Quotient",
    ziel: "Prozente, Werte über 1 und Quotienten als Bruch schreiben und dabei vorausdenken.",
    level: [
      {
        id: "bruchdomino-4",
        kurz: true,
        name: "Mit Prozent",
        maulwurf: { art: "eigen", klug: 1 },
        saat: 4,
        karte: "prozent",
        saetze: [
          { text: "Werde deine 6 Steine zuerst los. 8 % sind viel weniger als 0,8.",
            formen: formen("3/5: 3/5  0,6  60% | 7/10: 70%  0,7  7/10 | " +
              "2/25: 0,08  2/25  8% | 3/50: 0,06  6%  3/50 | 4/5: 0,8  4/5  80%") },
          { text: "Werde deine 6 Steine zuerst los. 2 % sind viel weniger als 0,2.",
            formen: formen("2/25: 0,08  8%  2/25 | 1/5: 0,2  20%  1/5 | " +
              "1/50: 0,02  2%  1/50 | 3/10: 0,3  30%  3/10 | 4/5: 0,8  80%  4/5") },
        ],
        lage: {
          start: "5%|50%",
          ich: steine("25%|1/2  0,5|0,4  1/4|4%  1/20|0,25  2/5|1/25  40%|0,05"),
          er: steine("40%|0,04  2/5|5%  0,05|0,04  50%|0,4  1/20|4%  1/4|5%"),
          rest: steine("1/25|0,5  0,25|1/2  25%|40%"),
        },
        text: "Werde deine 6 Steine zuerst los. 5 % sind viel weniger als 0,5.",
        tipp: "Prozent heißt Hundertstel: 50 % = 50/100 = 0,5, aber 5 % = 5/100 = 0,05.",
      },
      {
        id: "bruchdomino-5",
        kurz: true,
        name: "Mehr als 1",
        maulwurf: { art: "stoert", klug: 0.5 },
        saat: 5,
        karte: "mehr",
        saetze: [
          { formen: formen("2 1/2: 2,5  250%  2 1/2 | 2 1/5: 2,2  220%  2 1/5 | " +
              "2 1/4: 2,25  225%  2 1/4 | 2 2/5: 2,4  240%  2 2/5 | 2 4/5: 2,8  280%  2 4/5") },
          { formen: formen("3 1/2: 3,5  350%  3 1/2 | 3 1/5: 3,2  320%  3 1/5 | " +
              "3 1/4: 3,25  325%  3 1/4 | 3 2/5: 3,4  340%  3 2/5 | 1 4/5: 1,8  180%  1 4/5") },
        ],
        lage: {
          start: "1 3/4|1 1/2",
          ich: steine("120%|1 1/4  1,25|175%  140%|125%  1,5|1,25  1 2/5|1,2  150%|1,4"),
          er: steine("1,75|1 1/5  1 1/4|1 1/2  1 1/5|1,75  1,5|1,2  1 3/4|1,4  150%|140%"),
          rest: steine("175%|1,5  1 2/5|120%  125%|120%"),
        },
        text: "Werde deine 6 Steine zuerst los. Der Maulwurf versperrt dir jetzt öfter den Weg.",
        tippUnecht: "Lies die Dezimalzahl als Hundertstel, dann kürze: 1,25 = 125/100 = 5/4.",
        tipp: "1,25 ist ein Ganzes und 25 Hundertstel. Kürze nur, was über das Ganze hinausgeht: 25/100 = 1/4.",
      },
      {
        id: "bruchdomino-6",
        kurz: true,
        name: "Geteilt",
        maulwurf: { art: "stoert", klug: 0.6 },
        saat: 6,
        karte: "geteilt",
        saetze: [
          { text: "Werde deine 6 Steine zuerst los. 3 : 4 ist weniger als 1. Aber 4 : 3 ist mehr als 1.",
            formen: formen("2/3: 2:3  4:6  6:9 | 1 1/2: 3:2  1,5  150% | 3/4: 3:4  0,75  75% | 1 1/3: 4:3  8:6  12:9 | " +
              "2/5: 2:5  0,4  40% | 2 1/2: 5:2  2,5  250%") },
          { text: "Werde deine 6 Steine zuerst los. 5 : 6 ist weniger als 1. Aber 6 : 5 ist mehr als 1.",
            formen: formen("5/6: 5:6  10:12  15:18 | 1 1/5: 6:5  1,2  120% | 1/4: 1:4  0,25  25% | 4: 4:1  400%  8:2 | " +
              "2/5: 2:5  0,4  40% | 2 1/2: 5:2  2,5  250%") },
        ],
        lage: {
          start: "2:5|1,25",
          ich: steine("5:4|4:10  6:3|0,8  1:2|250%  125%|2:1  200%|2,5  40%|4:5"),
          er: steine("8:10|0,8  3:6|5:2  1,25|50%  200%|125%  2:1|5:2  3:6|2:5"),
          rest: steine("4:5|250%  1:2|4:10  8:10|5:4"),
        },
        text: "Werde deine 6 Steine zuerst los. 4 : 5 ist weniger als 1. Aber 5 : 4 ist mehr als 1.",
        tipp: "Schau vor dem Anlegen auf seine Steine. Welches neue Ende kann er am schlechtesten brauchen?",
      },
    ],
  },
  {
    name: "Verdeckte Steine",
    ziel: "Aus dem Passen des Maulwurfs schließen, welche Werte ihm fehlen, und diese Werte wieder hinlegen.",
    level: [
      {
        id: "bruchdomino-7",
        kurz: true,
        name: "Verdeckt",
        maulwurf: { art: "eigen", klug: 0.8 },
        saat: 7,
        verdeckt: true,
        karte: "verdeckt",
        saetze: [
          { formen: formen("1 1/2: 1,5  3:2  6:4 | 1/5: 0,2  1:5  2:10 | 1/10: 0,1  10%  1:10 | 3/4: 0,75  75%  3:4 | " +
            "1 1/4: 1,25  5:4  10:8 | 4/5: 80%  4:5  8:10") },
          { formen: formen("3/4: 0,75  3:4  6:8 | 2 1/2: 2,5  5:2  10:4 | 2/5: 40%  2:5  4:10 | 1/4: 0,25  25%  1:4 | " +
            "3/10: 0,3  3:10  6:20 | 1 1/2: 1,5  150%  3:2") },
        ],
        lage: {
          start: "0,4|1:4",
          ich: steine("25%|5%  0,25|2,5  0,25|2:5  1:2|250%  1:20|5:2  25%|250%  0,5|125%"),
          er: steine("0,05|40%  40%|0,05  1,25|50%  0,4|50%  5:4|1,25"),
          rest: steine("5%|5:2  1:2|2:5  125%|1:4"),
        },
        text: "Werde deine 7 Steine zuerst los. Der Maulwurf hat nur 5, aber sie sind verdeckt.",
        tipp: "Passt er, fehlen ihm die Werte beider Enden. Leg diese Werte wieder hin, dann muss er noch einmal passen.",
      },
      {
        id: "bruchdomino-8",
        kurz: true,
        name: "Mit Periode",
        maulwurf: { art: "eigen", klug: 1 },
        saat: 8,
        verdeckt: true,
        karte: "periode",
        saetze: [
          { formen: formen("1/3: 0,(3)  1:3  2/6 | 3/10: 0,3  30%  3:10 | 2/3: 0,(6)  2:3  4/6 | 3/5: 0,6  60%  3:5 | " +
            "1 1/3: 1,(3)  4:3  8/6 | 1 3/10: 1,3  130%  13:10") },
          { formen: formen("1/3: 0,(3)  1:3  2/6 | 3/10: 0,3  30%  3:10 | 2/9: 0,(2)  2:9  4/18 | 1/5: 0,2  20%  1:5 | " +
            "4/9: 0,(4)  4:9  8/18 | 2/5: 0,4  40%  2:5") },
        ],
        lage: {
          start: "6:10|4/6",
          ich: steine("0,1|2/18  0,(6)|0,(1)  3:10|10%  1:3|2:3  1:9|0,6  0,(1)|0,3  2:3|0,(6)"),
          er: steine("30%|60%  0,(3)|1:10  1:10|30%  10%|2/6  60%|3:10"),
          rest: steine("2/18|1:3  0,3|4/6  0,6|0,1"),
        },
        text: "Werde deine 7 Steine vor seinen 5 los. 1/3 ist etwas mehr als 0,3.",
        tipp: "Ohne Strich sind es Zehntel: 0,3 = 3/10. Mit Strich gehört die Zahl zu einem Quotienten wie 1 : 3 = 1/3.",
      },
      {
        id: "bruchdomino-zufall",
        kurz: true,
        formen: FORMEN,
        gruppen: FALLEN,
        name: "Endlos",
        zufall: true,
        maulwurf: { art: "eigen", klug: 1 },
        verdeckt: true,
        steine: 7,
        seine: 5,
        fehlt: 2,
        text: "Immer neue Steine. Werde deine 7 vor seinen 5 los.",
        tipp: "Rechne erst beide Enden aus und dann jeden deiner Steine. Einen Wert, der ihm fehlt, legst du wieder hin.",
      },
    ],
  },
];
