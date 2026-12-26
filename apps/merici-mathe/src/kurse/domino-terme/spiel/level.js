import { formen, steine } from "../../maulwurf-domino/spiel/leveldaten.js";

// Nur Daten. Steine als "Term|Term". Feste Level haben feste Steine, der Maulwurf antwortet auf dieselben Züge immer gleich.
/** Werte und ihre Schreibweisen für „Endlos“ */
export const FORMEN = formen(`
  2x+6: 2(x+3)  (x+3)·2  x+6+x
  6x+9: 3(2x+3)  6x+9
  7−x: 5−(x−2)  9−(x+2)  −(x−7)
  3−x: 5−(x+2)  1−(x−2)  −(x−3)
  6−2x: −2(x−3)  2(3−x)  6−2x
  x²+5x+6: (x+2)(x+3)  x(x+5)+6  x²+5x+6
  x²+6x+9: (x+3)²  (3+x)²  x²+6x+9
  x²−6x+9: (x−3)²  (3−x)²  x²−6x+9
  x²+4x+4: (x+2)²  x(x+4)+4  x²+4x+4
  x²−4x+4: (x−2)²  (2−x)²  x²−4x+4
  x²−9: (x+3)(x−3)  x²−3²  x²−9
  x²−4: (x+2)(x−2)  x²−2²  x²−4
  x²+9: x²+3²  x²+9
  x²+4: x²+2²  x²+4
`);
// „saetze“ sind die Zahlen für jedes weitere Mal: Die Steine passen genauso aneinander, sehen aber anders aus.
// Die Reihenfolge darin ist ausgesucht: Mit der Fehlvorstellung des Levels gewinnt man auch dort selten (fallen in regeln.test.mjs).
export const KAPITEL = [
  {
    name: "Eine Klammer",
    ziel: "Zusammenfassen, ausmultiplizieren und ausklammern: Erkennen, welche Terme für jedes x gleich sind.",
    level: [
      {
        id: "termdomino-1",
        name: "Erste Partie",
        maulwurf: { art: "zufall" },
        saat: 1,
        reihen: 2,
        saetze: [
          { formen: formen(`
            2x+8: 2(x+4)  (x+4)·2  2x+8
            2x+4: x+4+x  2x+4
            4x+8: 4(x+2)  (x+2)·4  4x+8
            4x+2: 3x+2+x  4x+2`) },
          { formen: formen(`
            3x+15: 3(x+5)  (x+5)·3  3x+15
            3x+5: 2x+5+x  3x+5
            5x+15: 5(x+3)  (x+3)·5  5x+15
            5x+3: 4x+3+x  5x+3`) },
        ],
        lage: {
          start: "2x+3|2(x+3)",
          ich: steine("2x+2+x|2x+6  3(x+2)|3x+2  x+3+x|(x+3)·2  2x+2+x|3x+6  (x+2)·3|x+3+x"),
          er: steine("2x+3|3x+2  (x+2)·3|2(x+3)  3(x+2)|3x+2  2x+3|2x+2+x  3x+6|x+3+x"),
          rest: steine("2x+2+x|2x+6  (x+3)·2|2x+6  x+3+x|(x+2)·3"),
        },
        text: "Lege deine 5 Steine an, bevor der Maulwurf seine 5 los ist. Aneinander passt, was für jedes x gleich ist.",
        tipp: "Multipliziere beide Glieder in der Klammer: 2(x + 3) = 2 · x + 2 · 3 = 2x + 6.",
      },
      {
        id: "termdomino-2",
        name: "Zahl davor",
        maulwurf: { art: "eigen", klug: 0.5 },
        saat: 2,
        reihen: 2,
        karte: "ausklammern",
        saetze: [
          { formen: formen(`
            4x+16: 2(2x+8)  4x+16  4(x+4)
            8x+16: 8(x+2)  4(2x+4)  2(4x+8)
            8x+12: 4(2x+3)  2(4x+6)  8x+12
            8x+8: 4(2x+2)  8(x+1)  2(4x+4)
            4x+8: 2(2x+4)  4(x+2)  4x+8`) },
          { formen: formen(`
            6x−6: 3(2x−2)  6(x−1)  2(3x−3)
            4x−12: 4(x−3)  2(2x−6)  4x−12
            4x−4: 2(2x−2)  4x−4  4(x−1)
            6x−12: 2(3x−6)  3(2x−4)  6(x−2)
            6x−4: 2(3x−2)  6x−4`) },
        ],
        lage: {
          start: "3(2x+2)|2(2x+4)",
          ich: steine("6(x+1)|6x+8  4x+12|2(3x+3)  4x+8|2(2x+6)  2(3x+6)|2(3x+4)  4(x+3)|6(x+2)"),
          er: steine("4x+12|3(2x+4)  3(2x+2)|2(2x+6)  2(3x+3)|4(x+2)  3(2x+4)|6x+8  4(x+2)|2(3x+4)"),
          rest: steine("6(x+1)|2(3x+6)  2(3x+4)|6x+8  4x+8|2(2x+4)"),
        },
        text: "Werde deine 5 Steine zuerst los. Vor der Klammer steht nicht immer die größtmögliche Zahl.",
        tipp: "Klammere die größte Zahl aus, die in beiden Gliedern steckt: 3(2x + 4) = 6x + 12 = 6(x + 2).",
      },
      {
        id: "termdomino-3",
        name: "Minus davor",
        maulwurf: { art: "eigen", klug: 0.7 },
        saat: 3,
        reihen: 2,
        karte: "minus",
        saetze: [
          { formen: formen(`
            9−x: 5−(x−4)  10−(x+1)  −(x−9)
            4−x: 5−(x+1)  −(x−4)  6−(x+2)
            6−3x: 3(2−x)  −3(x−2)
            −3x−9: −3x−9  −3(x+3)
            9−3x: −3(x−3)  3(3−x)
            6−x: 8−(x+2)  −(x−6)  4−(x−2)`) },
          { formen: formen(`
            5−x: 3−(x−2)  −(x−5)  8−(x+3)
            8−4x: −4(x−2)  4(2−x)
            8−x: 9−(x+1)  6−(x−2)  −(x−8)
            12−x: 9−(x−3)  14−(x+2)  −(x−12)
            −4x−8: −4(x+2)  −4x−8
            12−4x: 4(3−x)  −4(x−3)`) },
        ],
        lage: {
          start: "−(x−6)|−(x−8)",
          ich: steine("5−(x−3)|8−(x+2)  −2x−6|2(3−x)  7−(x+2)|4−(x−2)  −2(x−3)|2(3−x)  −2(x+3)|−2(x−4)  −2(x+3)|2(4−x)"),
          er: steine("−(x−5)|11−(x+3)  −2(x−3)|−(x−6)  2−(x−3)|−2x−6  11−(x+3)|−2(x−4)  −2(x−3)|−(x−5)  2(4−x)|2−(x−3)"),
          rest: steine("−2(x+3)|−2x−6  7−(x+2)|5−(x−3)  4−(x−2)|−2(x−4)"),
        },
        text: "Werde deine 6 Steine zuerst los. Achte auf das Minus vor der Klammer.",
        tipp: "Das Minus gilt für beide Glieder: 5 − (x + 2) = 5 − x − 2 = 3 − x.",
      },
    ],
  },
  {
    name: "Zwei Klammern",
    ziel: "Zwei Klammern ausmultiplizieren und die drei binomischen Formeln anwenden.",
    level: [
      {
        id: "termdomino-4",
        name: "Klammern",
        maulwurf: { art: "eigen", klug: 1 },
        saat: 4,
        reihen: 2,
        lang: true,
        karte: "klammern",
        saetze: [
          { formen: formen(`
            x²+12: x²+12  x·x+12
            x²+7x+12: x²+7x+12  x(x+7)+12  (x+3)(x+4)
            x²+7x: x²+7x  x(x+7)
            8x+12: 2(4x+6)  4(2x+3)
            9x+12: 9x+12  3(3x+4)
            x²+8x+12: x²+8x+12  x(x+8)+12  (x+2)(x+6)`) },
          { formen: formen(`
            x²+9x+18: (x+3)(x+6)  x²+9x+18  x(x+9)+18
            12x+18: 3(4x+6)  6(2x+3)
            10x+18: 2(5x+9)  10x+18
            x²+18: x²+18  x·x+18
            x²+9x: x(x+9)  x²+9x
            x²+11x+18: x(x+11)+18  x²+11x+18  (x+2)(x+9)`) },
        ],
        lage: {
          start: "x²+6|x(x+5)+6",
          ich: steine("(x+1)(x+6)|(x+2)(x+3)  x(x+7)+6|x(x+5)  x²+5x|8x+6  x(x+5)|x²+5x+6  6(x+1)|2(4x+3)  (x+2)(x+3)|2(3x+3)"),
          er: steine("x²+7x+6|2(3x+3)  x²+5x|8x+6  x(x+5)+6|x·x+6  x²+5x|6(x+1)  2(4x+3)|x²+7x+6  x²+6|2(3x+3)"),
          rest: steine("x·x+6|x(x+7)+6  x·x+6|6(x+1)  x²+5x+6|8x+6"),
        },
        text: "Werde deine 6 Steine zuerst los. Glieder mit x² und mit x lassen sich nicht zusammenfassen.",
        tipp: "Aus zwei Klammern werden vier Produkte: (x + 2)(x + 3) = x² + 3x + 2x + 6 = x² + 5x + 6.",
      },
      {
        id: "termdomino-5",
        name: "Quadrate",
        maulwurf: { art: "stoert", klug: 0.5 },
        saat: 5,
        reihen: 2,
        lang: true,
        karte: "quadrat",
        saetze: [
          { formen: formen(`
            x²+4x+4: (2+x)²  x²+4x+4  (x+2)²
            x²+16: x²+4²  x²+16
            x²+4: x²+4  x²+2²
            x²−16: x²−16  x²−4²
            x²+8x+16: (x+4)²  x²+8x+16  (4+x)²
            x²−8x+16: (4−x)²  (x−4)²  x²−8x+16`) },
          { formen: formen(`
            x²+10x+25: (5+x)²  x²+10x+25  (x+5)²
            x²+25: x²+25  x²+5²
            x²+9: x²+9  x²+3²
            x²−25: x²−5²  x²−25
            x²+6x+9: (x+3)²  (3+x)²  x²+6x+9
            x²−10x+25: (x−5)²  (5−x)²  x²−10x+25`) },
        ],
        lage: {
          start: "x²+2x+1|x²+6x+9",
          ich: steine("(3−x)²|x²+1  (x+3)²|(x+1)²  (1+x)²|x²+9  x²+1²|x²+3²  (x+1)²|x²−6x+9  (x−3)²|x²−9"),
          er: steine("x²+3²|(3+x)²  (x−3)²|x²+2x+1  x²+6x+9|x²−6x+9  x²+1|(3+x)²  x²−3²|x²+9  x²+1²|x²−3²"),
          rest: steine("x²−9|x²+1  (3−x)²|x²−9  x²−9|x²+3²"),
        },
        text: "Werde deine 6 Steine zuerst los. (x + 3)² ist nicht das Gleiche wie x² + 9.",
        tipp: "Das mittlere Glied ist das doppelte Produkt: (x − 3)² = x² − 2 · x · 3 + 3² = x² − 6x + 9.",
      },
      {
        id: "termdomino-6",
        name: "Plus, Minus",
        maulwurf: { art: "stoert", klug: 0.6 },
        saat: 6,
        reihen: 2,
        lang: true,
        kurz: true,
        karte: "dritte",
        saetze: [
          { formen: formen(`
            x²+9: x²+9  x²+3²
            x²−1: (x+1)(x−1)  x²−1²  x²−1
            x²+6x+9: (x+3)²  (3+x)²  x²+6x+9
            x²+2x+1: (1+x)²  (x+1)²  x²+2x+1
            x²−6x+9: (x−3)²  (3−x)²  x²−6x+9
            x²−9: x²−9  (x+3)(x−3)  x²−3²`) },
          { formen: formen(`
            x²−10x+25: (x−5)²  (5−x)²  x²−10x+25
            x²−25: (x+5)(x−5)  x²−5²  x²−25
            x²−9: x²−3²  (x+3)(x−3)  x²−9
            x²+10x+25: x²+10x+25  (x+5)²  (5+x)²
            x²+25: x²+5²  x²+25
            x²+6x+9: (3+x)²  (x+3)²  x²+6x+9`) },
        ],
        lage: {
          start: "(x+4)(x−4)|x²−8x+16",
          ich: steine("(4−x)²|x²+16  x²−4|x²+4²  (x+4)²|(2+x)²  x²+16|(x+2)(x−2)  x²+8x+16|(x−4)²  (x+2)²|x²+4x+4"),
          er: steine("x²−4²|(4+x)²  x²−16|x²+4²  (4+x)²|x²−2²  x²−2²|x²−8x+16  x²−4|(4−x)²  (x+4)(x−4)|x²+4x+4"),
          rest: steine("x²−4²|(x−4)²  (x+2)(x−2)|(2+x)²  x²+16|x²+8x+16"),
        },
        text: "Werde deine 6 Steine zuerst los. x² − 16 ist nicht das Gleiche wie (x − 4)².",
        tipp: "Plus und Minus mit gleichen Zahlen: (x + 3)(x − 3) = x² − 3² = x² − 9.",
      },
    ],
  },
  {
    name: "Verdeckte Steine",
    ziel: "Aus dem Passen des Maulwurfs schließen, welche Terme ihm fehlen, und diese wieder hinlegen.",
    level: [
      {
        id: "termdomino-7",
        name: "Verdeckt",
        maulwurf: { art: "eigen", klug: 0.8 },
        saat: 7,
        reihen: 2,
        lang: true,
        kurz: true,
        verdeckt: true,
        karte: "verdeckt",
        saetze: [
          { formen: formen(`
            x²−6x+9: x²−6x+9  (x−3)²  (3−x)²
            4x+12: 4(x+3)  4x+12  (x+3)·4
            x²+6x+9: (3+x)²  x(x+6)+9  (x+3)²
            x²+9: x²+3²  x²+9
            9x+9: 9x+9  9(x+1)  3(3x+3)
            x²−9: x²−9  (x+3)(x−3)  x²−3²`) },
          { formen: formen(`
            x²+2x+1: x(x+2)+1  (x+1)²  (1+x)²
            x²−2x+1: (x−1)²  (1−x)²  x²−2x+1
            x²−1: x²−1  (x+1)(x−1)  x²−1²
            2x+1: x+1+x  2x+1
            2x+2: (x+1)·2  2(x+1)  2x+2
            x²+1: x²+1²  x²+1`) },
        ],
        lage: {
          start: "x²+4|4(x+1)",
          ich: steine("(x+2)·3|(2−x)²  x²+2²|(2+x)²  x²−4x+4|x²+2²  (x+2)(x−2)|3(x+2)  3x+6|x²+4  (x+2)²|2(2x+2)  x²+2²|x²−4"),
          er: steine("4x+4|(x−2)²  x(x+4)+4|x²−2²  4x+4|x²−2²  (x−2)²|x(x+4)+4  4(x+1)|(2+x)²"),
          rest: steine("(2−x)²|x²+4  2(2x+2)|(x+2)·3  x²−4|(x+2)²"),
        },
        text: "Werde deine 7 Steine zuerst los. Der Maulwurf hat nur 5, aber sie sind verdeckt.",
        tipp: "Passt er, fehlen ihm die Terme beider Enden. Leg etwas hin, das einem davon gleich ist.",
      },
      {
        id: "termdomino-8",
        name: "Gemischt",
        maulwurf: { art: "eigen", klug: 1 },
        saat: 8,
        reihen: 2,
        lang: true,
        kurz: true,
        verdeckt: true,
        saetze: [
          { formen: formen(`
            2x+6: 2(x+3)  (x+3)·2  2x+6
            9−x: 7−(x−2)  10−(x+1)  −(x−9)
            x²+4x+4: (x+2)²  x(x+4)+4  x²+4x+4
            x²−8x+16: (x−4)²  (4−x)²  x²−8x+16
            16−x: 12−(x−4)  18−(x+2)  −(x−16)
            x²−16: (x+4)(x−4)  x²−4²  x²−16`) },
          { formen: formen(`
            x²−10x+25: (5−x)²  (x−5)²  x²−10x+25
            11−x: −(x−11)  13−(x+2)  9−(x−2)
            2x+8: 2(x+4)  (x+4)·2  2x+8
            x²−25: x²−25  (x+5)(x−5)  x²−5²
            x²+6x+9: x(x+6)+9  (x+3)²  x²+6x+9
            25−x: −(x−25)  20−(x−5)  27−(x+2)`) },
        ],
        lage: {
          start: "5−(x−2)|5−(x−4)",
          ich: steine("(x+2)·2|x(x+2)+1  −(x−7)|(x−3)²  x²−9|9−(x+2)  x²−3²|x²−6x+9  11−(x+2)|(3−x)²  2(x+2)|−(x−9)  9−(x+2)|x²+2x+1"),
          er: steine("2x+4|(x+1)²  (x+1)²|(x+3)(x−3)  2x+4|(x+3)(x−3)  x²+2x+1|5−(x−4)  x²−9|−(x−9)"),
          rest: steine("(x+2)·2|−(x−7)  x²−3²|x(x+2)+1  (x−3)²|11−(x+2)"),
        },
        text: "Werde deine 7 Steine vor seinen 5 los. Alle Umformungen kommen vor.",
        tipp: "Achte erst auf das Glied mit x²: Ohne x² passt nichts an einen Term, in dem x² übrig bleibt.",
      },
      {
        id: "termdomino-zufall",
        name: "Endlos",
        zufall: true,
        formen: FORMEN,
        maulwurf: { art: "eigen", klug: 1 },
        reihen: 2,
        lang: true,
        kurz: true,
        verdeckt: true,
        steine: 7,
        seine: 5,
        fehlt: 2,
        text: "Immer neue Steine. Werde deine 7 vor seinen 5 los.",
        tipp: "Forme erst beide Enden um und dann jeden deiner Steine. Was ihm fehlt, legst du wieder hin.",
      },
    ],
  },
];
