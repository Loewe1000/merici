import { auswahl, formen, steine } from "../../maulwurf-domino/spiel/leveldaten.js";

// Nur Daten. Steine als "Term|Term". Feste Level haben feste Steine, der Maulwurf antwortet auf dieselben Züge immer gleich.
/** Werte und ihre Schreibweisen für das letzte Kapitel */
export const ZAHLEN = {
    "1/100": ["10^−2", "0,01", "10^3:10^5"],
    "1/9": ["3^−2", "(1/3)^2", "3:3^3"],
    "1/8": ["2^−3", "0,125", "2^2:2^5"],
    "1/4": ["2^−2", "0,25", "2^3:2^5"],
    "1/3": ["3^−1", "9^(−1/2)", "3^2:3^3"],
    "1/2": ["2^−1", "4^(−1/2)", "2^2:2^3"],
    1: ["2^0", "3^2:3^2", "5^0"],
    2: ["√[3]8", "16^(1/4)", "2^4:2^3"],
    3: ["√[3]27", "81^(1/4)", "3^5:3^4"],
    4: ["√[3]64", "16^(1/2)", "2^5:2^3"],
    8: ["64^(1/2)", "2^5:2^2", "2^2·2"],
    9: ["81^(1/2)", "3^5:3^3", "3^2"],
    12: ["2^3+2^2", "3·2^2"],
    16: ["2^3·2", "2^6:2^2", "4^2"],
    27: ["3^2·3", "3^5:3^2", "3^3"],
    32: ["2^3·2^2", "2^4·2", "2^5"],
    64: ["(2^2)^3", "2^4·2^2", "4^3"],
  },
  MIT_A = {
    "a^−2": ["1/a^2", "a^3:a^5", "a:a^3"],
    "a^(−1/2)": ["1/√a", "√a:a", "a^(−1/2)"],
    "a^(1/2)": ["√a", "a^(1/2)", "a:√a"],
    "a^(2/3)": ["√[3](a^2)", "(√[3]a)^2"],
    "a^(3/2)": ["√(a^3)", "(√a)^3", "a·√a"],
    "a^3": ["a^2·a", "a^5:a^2", "a^6:a^3"],
    "a^4": ["a^3·a", "a^6:a^2", "a^7:a^3"],
    "a^5": ["a^3·a^2", "a^4·a", "a^7:a^2"],
    "a^6": ["(a^2)^3", "a^4·a^2", "(a^3)^2"],
    "2a^3": ["a^3+a^3", "2a^2·a", "2a^3"],
  };
// „saetze“ sind die Zahlen für jedes weitere Mal: Die Steine passen genauso aneinander, sehen aber anders aus.
// Die Reihenfolge darin ist ausgesucht: Mit der Fehlvorstellung des Levels gewinnt man auch dort selten (fallen in regeln.test.mjs).
export const KAPITEL = [
  {
    name: "Zahlen",
    ziel: "Potenzen berechnen, mit den Potenzgesetzen zusammenfassen und negative Exponenten deuten, zum Beispiel 2^−2 = 1/4.",
    level: [
      {
        id: "potenzdomino-1",
        name: "Erste Partie",
        maulwurf: { art: "zufall" },
        saat: 1,
        saetze: [
          { formen: formen("10: 2·5  10 | 25: 5^2  25  5·5 | 32: 2^5  32 | 16: 4^2  2^4 | 81: 9^2  3^4  9·9") },
          { formen: formen("12: 3·4  12 | 64: 4^3  8^2  2^6 | 81: 3^4  9^2 | 27: 3^3  27 | 9: 3^2  9  3·3") },
          { formen: formen("15: 3·5  15 | 125: 5^3  125 | 27: 3^3  27 | 25: 5^2  25  5·5 | 16: 2^4  4^2  4·4") },
        ],
        lage: {
          start: "4^3|2^3",
          ich: steine("8|2^4  3·3|6  3^2|2·3  4^2|8^2  4·4|9"),
          er: steine("4·4|2^6  2·3|2^4  3·3|3^2  2^3|6  4^3|2·3"),
          rest: steine("6|8^2  8|9  8|4^2"),
        },
        text: "Lege deine 5 Steine an, bevor der Maulwurf seine 5 los ist. Aneinander passt, was den gleichen Wert hat.",
        tipp: "Der Exponent ist kein Faktor. Er zählt, wie oft die Basis dasteht: 2^3 = 2 · 2 · 2.",
      },
      {
        id: "potenzdomino-2",
        name: "Unter null",
        maulwurf: { art: "eigen", klug: 0.5 },
        saat: 2,
        karte: "negativ",
        saetze: [
          { text: "Werde deine 5 Steine zuerst los. 10^−2 ist positiv, denn das Minus steht nur im Exponenten.",
            formen: formen("1/10: 10^−1  0,1 | 1/100: 10^−2  0,01  (1/10)^2 | 1/1000: 10^−3  0,001 | −20: 10·(−2)  5·(−4) | " +
              "−100: −10^2  10·(−10) | 1: 10^0  7^0") },
          { text: "Werde deine 5 Steine zuerst los. 5^−2 ist positiv, denn das Minus steht nur im Exponenten.",
            formen: formen("1/5: 5^−1  0,2 | 1/25: 5^−2  0,04  (1/5)^2 | 1/16: 2^−4  4^−2  (1/4)^2 | " +
              "−10: 5·(−2)  2·(−5) | −25: −5^2  5·(−5) | 1: 5^0  4^0") },
        ],
        lage: {
          start: "2^0|2·(−4)",
          ich: steine("2·(−2)|2^−3  (1/2)^2|5^0  0,125|4·(−2)  4^−1|(1/2)^3  2^−2|4·(−2)"),
          er: steine("−2^2|2^0  2·(−4)|2^−3  −2^2|0,25  0,25|5^0  2^0|2·(−4)"),
          rest: steine("2^−2|(1/2)^3  5^0|2·(−2)  2·(−2)|−2^2"),
        },
        text: "Werde deine 5 Steine zuerst los. 2^−2 ist positiv, denn das Minus steht nur im Exponenten.",
        tipp: "Ein negativer Exponent heißt Kehrwert: 2^−2 = 1/2^2 = 1/4.",
      },
      {
        id: "potenzdomino-3",
        name: "Gesetze",
        reihen: 2,
        maulwurf: { art: "eigen", klug: 0.7 },
        saat: 3,
        karte: "gesetz",
        saetze: [
          { text: "Werde deine 6 Steine zuerst los. 10^3 · 10^2 ist nicht 10^6.",
            formen: formen("10: 10^3:10^2  10^5:10^4 | 100: 10^5:10^3  10^4:10^2 | 1000: 10^2·10  10^5:10^2 | " +
              "10^4: 10^3·10  10^6:10^2 | 10^5: 10^4·10  10^3·10^2  10^7:10^2 | 10^6: 10^4·10^2  10^5·10") },
          { text: "Werde deine 6 Steine zuerst los. 3^3 · 3^2 ist nicht 3^6.",
            formen: formen("1: 3^2:3^2  5^0 | 3: 3^3:3^2  3^5:3^4 | 9: 3^5:3^3  3^2 | " +
              "27: 3^2·3  3^5:3^2  3^3 | 81: 3^3·3  3^6:3^2  9^2 | 243: 3^3·3^2  3^4·3") },
        ],
        lage: {
          start: "4^2|2^5:2^4",
          ich: steine("2^4·2|2^5·2  2^3:2^2|2^5:2^3  2^5|2^4:2^2  2^4·2^2|2^3·2  2|2^2·2  2^5:2^2|4^3"),
          er: steine("2^5·2|2^5:2^4  2^3|2^5:2^2  2^3·2^2|2^6:2^2  2^3·2^2|4^3  2^6:2^2|2^4·2^2  2^5|2^5:2^3"),
          rest: steine("2|2^4:2^2  2^3:2^2|2^2·2  2^3·2|2^4:2^2"),
        },
        text: "Werde deine 6 Steine zuerst los. 2^3 · 2^2 ist nicht 2^6.",
        tipp: "Zähl die Faktoren: 2^3 · 2^2 sind 3 + 2 Zweien. Bei 2^5 : 2^2 bleiben 5 − 2 Zweien übrig.",
      },
    ],
  },
  {
    name: "Mit a und Wurzeln",
    ziel: "Potenzgesetze mit Variablen anwenden und Wurzeln als Potenzen schreiben, zum Beispiel √a = a^(1/2).",
    level: [
      {
        id: "potenzdomino-4",
        kurz: true,
        name: "Basis a",
        maulwurf: { art: "eigen", klug: 1 },
        saat: 4,
        karte: "variable",
        saetze: [
          { text: "Werde deine 6 Steine zuerst los. (a^3)^2 ist nicht a^5.",
            formen: formen("a^8: (a^4)^2  (a^2)^4  a^6·a^2 | a^5: a^3·a^2  a^7:a^2 | a^4: a^3·a  a^6:a^2  (a^2)^2 | " +
              "a^6: (a^3)^2  a^4·a^2  (a^2)^3 | a^−1: 1/a  a^2:a^3 | a^3: a^5:a^2  a^2·a") },
          { text: "Werde deine 6 Steine zuerst los. a^2 · a^5 ist nicht a^10.",
            formen: formen("a^2: a^5:a^3  a^6:a^4 | a^5: a^3·a^2  a^4·a  a^7:a^2 | a^7: a^5·a^2  a^9:a^2  a^6·a | " +
              "a^9: (a^3)^3  a^7·a^2 | a^−3: 1/a^3  a^2:a^5 | a^4: a^6:a^2  (a^2)^2") },
        ],
        lage: {
          start: "(a^2)^2|a^5:a^2",
          ich: steine("a^6:a^2|a^3:a^5  a^5:a^3|(a^2)^3  a^2·a|a^3·a^2  a^6:a^4|a^7:a^2  a^4·a^2|1/a^2  (a^3)^2|a^4·a"),
          er: steine("a^7:a^2|a^3:a^5  a^3·a|a^6:a^4  a^3·a^2|1/a^2  a^5:a^3|a^5:a^2  (a^3)^2|a^2·a  a^4·a^2|1/a^2"),
          rest: steine("a^6:a^2|a^5:a^3  a^3:a^5|a^2·a  a^5:a^2|(a^2)^2"),
        },
        text: "Werde deine 6 Steine zuerst los. (a^2)^3 ist nicht a^5.",
        tipp: "Mal: Exponenten addieren. Geteilt: subtrahieren. Potenz einer Potenz: multiplizieren.",
      },
      {
        id: "potenzdomino-5",
        kurz: true,
        name: "Wurzeln",
        maulwurf: { art: "stoert", klug: 0.5 },
        saat: 5,
        karte: "wurzel",
        saetze: [
          { formen: formen("2: √[4]16  √[5]32  32^(1/5) | 3: √9  √[3]27  81^(1/4) | 4: √[3]64  16^(1/2)  64^(1/3) | " +
              "5: 25^(1/2)  √[3]125 | 6: √36  36^(1/2) | 10: 100^(1/2)  1000^(1/3)  √[3]1000") },
          { formen: formen("2: √[3]8  16^(1/4)  8^(1/3) | 4: √[3]64  16^(1/2)  √16 | 5: √[3]125  125^(1/3)  √25 | " +
              "7: 49^(1/2)  √49 | 9: 81^(1/2)  3^2  √81 | 10: √[3]1000  100^(1/2)") },
        ],
        lage: {
          start: "81^(1/2)|25^(1/2)",
          ich: steine("16^(1/2)|√[3]27  2^3|3^2  3^2|8^(1/3)  64^(1/2)|√[3]125  √[3]125|64^(1/3)  25^(1/2)|√[3]8"),
          er: steine("√[3]64|64^(1/3)  √[4]81|√[3]64  27^(1/3)|64^(1/2)  16^(1/4)|√[3]8  81^(1/2)|25^(1/2)  2^3|√[4]81"),
          rest: steine("√[3]27|3^2  64^(1/2)|16^(1/2)  8^(1/3)|3^2"),
        },
        text: "Werde deine 6 Steine zuerst los. Der Maulwurf versperrt dir jetzt öfter den Weg.",
        tipp: "Such die Zahl, die man hoch 3 rechnen muss: √[3]64 = 4, denn 4 · 4 · 4 = 64.",
      },
      {
        id: "potenzdomino-6",
        kurz: true,
        name: "Wurzel a",
        maulwurf: { art: "stoert", klug: 0.6 },
        saat: 6,
        karte: "bruch",
        saetze: [
          { text: "Werde deine 6 Steine zuerst los. a^(1/3) ist eine Wurzel, a/3 ist ein Drittel von a.",
            formen: formen("a^(4/3): (√[3]a)^4  a^(4/3)  √[3](a^4) | a/3: a:3  a/3 | a/4: 0,25a  a:4 | " +
              "a^(3/4): a^(3/4)  √[4](a^3)  (√[4]a)^3 | a^(1/3): √[3]a  a^(1/3) | a^(1/4): a^(1/4)  √[4]a") },
          { text: "Werde deine 6 Steine zuerst los. a^(1/4) ist eine Wurzel, a/4 ist ein Viertel von a.",
            formen: formen("a/2: a:2  0,5a | a^(3/2): (√a)^3  √(a^3)  a^(3/2) | a^(1/4): a^(1/4)  √[4]a | " +
              "a^(1/2): a^(1/2)  √a | a^(2/3): √[3](a^2)  (√[3]a)^2  a^(2/3) | a/4: a:4  0,25a") },
        ],
        lage: {
          start: "√[3](a^2)|0,5a",
          ich: steine("a^(1/3)|a/3  √[3]a|(√[3]a)^2  a:2|a:3  √[3]a|√(a^3)  a^(1/3)|a^(2/3)  a/3|√a"),
          er: steine("a^(1/3)|a^(3/2)  a^(1/2)|(√a)^3  (√a)^3|a^(3/2)  a:3|√[3](a^2)  0,5a|√[3]a  a^(1/2)|a:2"),
          rest: steine("√a|(√[3]a)^2  √a|a^(2/3)  a/3|a:2"),
        },
        text: "Werde deine 6 Steine zuerst los. a^(1/2) ist eine Wurzel, a/2 ist die Hälfte von a.",
        tipp: "Schreib jede Wurzel als Potenz von a: √a = a^(1/2) und √[3](a^2) = a^(2/3).",
      },
    ],
  },
  {
    name: "Verdeckte Steine",
    ziel: "Aus dem Passen des Maulwurfs schließen, welche Werte ihm fehlen, und diese Werte wieder hinlegen.",
    level: [
      {
        id: "potenzdomino-7",
        kurz: true,
        name: "Verdeckt",
        maulwurf: { art: "eigen", klug: 0.8 },
        saat: 7,
        verdeckt: true,
        karte: "verdeckt",
        saetze: [
          { text: "Werde deine 7 Steine zuerst los. Bei Plus hilft kein Potenzgesetz: 2^3 + 2^2 = 8 + 4.",
            formen: auswahl(ZAHLEN, "1/9 1/3 3 9 27 12") },
          { formen: auswahl(ZAHLEN, "1/8 1/2 2 8 16 64") },
        ],
        lage: {
          start: "2^3·2^2|4^3",
          ich: steine("2^4·2^2|2^5:2^2  (2^2)^3|2^−1  (2^2)^3|2^4·2  2^5:2^3|4^(−1/2)  2^3|0,5  2^4·2^2|4^(−1/2)  √[3]64|0,25"),
          er: steine("64^(1/2)|2^5  2^5|64^(1/2)  2^−2|16^(1/2)  2^3·2^2|16^(1/2)  4^−1|2^−2"),
          rest: steine("2^5:2^2|0,5  2^5:2^3|2^4·2  0,25|4^3"),
        },
        text: "Werde deine 7 Steine zuerst los. Der Maulwurf hat nur 5, aber sie sind verdeckt.",
        tipp: "Passt er, fehlen ihm die Werte beider Enden. Leg diese Werte wieder hin, dann muss er noch einmal passen.",
      },
      {
        id: "potenzdomino-8",
        kurz: true,
        name: "Alles mit a",
        maulwurf: { art: "eigen", klug: 1 },
        saat: 8,
        verdeckt: true,
        karte: "gemischt",
        saetze: [
          { formen: formen("a^(−1/2): √a:a  1/√a  a^(−1/2) | a^6: a^4·a^2  (a^3)^2  (a^2)^3 | a^4: a^3·a  a^7:a^3  a^6:a^2 | " +
            "a^(2/3): (√[3]a)^2  √[3](a^2) | 2a^3: 2a^3  a^3+a^3  2a^2·a | a^(3/2): a·√a  √(a^3)  (√a)^3") },
          { formen: formen("a^3: a^6:a^3  a^5:a^2  a^2·a | a^−2: a^3:a^5  1/a^2  a:a^3 | a^5: a^3·a^2  a^4·a  a^7:a^2 | " +
            "a^6: (a^2)^3  (a^3)^2  a^4·a^2 | a^(3/2): (√a)^3  a·√a  √(a^3) | a^(2/3): (√[3]a)^2  √[3](a^2)") },
        ],
        lage: {
          start: "(1/a)^2|√[3](a^2)",
          ich: steine("a^7:a^2|a^3:a^5  (√[3]a)^2|√[3](a^2)  a^4·a|a·√a  √a|(√[3]a)^2  " +
            "(a^3)^2|a:√a  1/a^2|(√a)^3  √(a^3)|a^4·a^2"),
          er: steine("(1/a)^2|a^3:a^5  (a^2)^3|1/a^2  a^3·a^2|a^(1/2)  a^(1/2)|√a  a^3·a^2|(a^2)^3"),
          rest: steine("1/a^2|(√[3]a)^2  (a^3)^2|a^4·a  a:√a|(√a)^3"),
        },
        text: "Werde deine 7 Steine vor seinen 5 los. Achte darauf, was ihm fehlt.",
        tipp: "Welche Werte hast du oft? Bring sie an ein Ende und sieh, ob er passt. Dann leg sie an beide Enden.",
      },
      {
        id: "potenzdomino-zufall",
        kurz: true,
        formen: { ...ZAHLEN, ...MIT_A },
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
