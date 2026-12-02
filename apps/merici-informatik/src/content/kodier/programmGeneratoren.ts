/** Programm-Aufgaben für die Werkstatt (HX2, CK1, CK2). */
import type { AufgabeP } from "./aufgaben";
import { zufall } from "./zufall";
import { zuBasis } from "./zahlen";
import { WERKSTATT_PROGRAMME } from "@schule/kurse/src/course/universes/werkstattProgramme.ts";

/** P · BI2: Die Divisionsmethode als Programm auf der Schalterreihe (Welt „kodier“). */
export function erzeugeP(seed: number): AufgabeP {
  // Die Zielzahl steht hier (nicht in der Engine): Die Prüfung (programm.ts) setzt sie in die sichtbare Runde der Kursaufgabe
  // und wertet dazu dieselben Randfälle (1, 37, 128, 255, 0) und Zufallsrunden wie im Kurs.
  const ziel = zufall(seed).int(1, 255);
  return {
    id: "bi2-programm",
    seed,
    format: "P",
    station: "Schalterreihe",
    kompetenz: "BI2",
    titel: "Die Divisionsmethode als Programm",
    auftrag: `Nutrotto will die Zahl ${ziel} auf der Lichterkette zeigen. Schreibe das Programm dafür.`,
    regel: {
      titel: "So geht die Divisionsmethode:",
      schritte: [
        "Teile die Zahl immer wieder durch 2.",
        "Jeder Rest (%) ist ein Bit. Der erste gehört zur Stelle 0, ganz rechts.",
        "Auch andere Zahlen werden geprüft, zum Beispiel 0 und 255.",
      ],
    },
    tipps: [
      "Du brauchst eine while-Schleife, die so lange läuft, wie die Zahl größer als 0 ist.",
      "In jedem Durchlauf: Bestimme den Rest der Zahl durch 2. Ist er 1, schalte die Stelle um. Teile dann die Zahl durch 2 und gehe zur nächsten Stelle.",
      "Ganzzahlig teilen geht mit (zahl - zahl % 2) / 2, denn ein // gibt es hier nicht. Zähle die Stelle in jedem Durchlauf um 1 hoch.",
    ],
    erklaerung: "Die Schleife ist die Divisionsmethode. Der erste Rest ist das Bit ganz rechts, mit dem Quotienten geht es für die nächste Stelle weiter.",
    ziel,
    stellen: 8,
    starter: "zahl = ziel_zahl()\nstelle = 0\n",
    loesung: "zahl = ziel_zahl()\nstelle = 0\nwhile zahl > 0:\n    if zahl % 2 == 1:\n        schalte(stelle)\n    zahl = (zahl - zahl % 2) / 2\n    stelle = stelle + 1\n",
  };
}

const WOERTER = [
  "HAUS", "WALD", "SAND", "MEER", "ROSE", "TIER", "BROT", "BAUM", "MOND", "HUND", "FUCHS", "KATZE", "FLUSS", "WOLKE", "BLATT",
  "TISCH", "STERN", "APFEL", "PFERD", "LAMPE", "BLUME", "PIRAT", "ROBOT", "SCHULE", "GARTEN", "WINTER", "SOMMER", "DRACHE",
];
const KLAR = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function basis(
  id: string,
  seed: number,
  ziel: number,
  auftrag: string,
  regel: { titel: string; schritte: readonly string[] },
  tipps: readonly [string, string, string],
  erklaerung: string,
) {
  return {
    id,
    seed,
    format: "P" as const,
    station: "Codeknacker",
    kompetenz: id.startsWith("hx") ? "HX2" : id.startsWith("ck1") ? "CK1" : "CK4",
    titel: id.startsWith("hx2") ? "Hex-Code als Programm" : id.startsWith("ck1") ? "Das Codebuch als Programm" : "Der Verdoppelungscode als Programm",
    auftrag,
    regel,
    tipps,
    erklaerung,
    ziel,
    stellen: 8,
    starter: WERKSTATT_PROGRAMME[id as keyof typeof WERKSTATT_PROGRAMME].starter,
    loesung: WERKSTATT_PROGRAMME[id as keyof typeof WERKSTATT_PROGRAMME].loesung,
    welt: "werkstatt" as const,
    taskId: id,
  };
}

export function erzeugePHex(seed: number): AufgabeP {
  const z = zufall(seed);
  const zahl = z.int(16, 255);
  const hex = zuBasis(zahl, 16, 2);
  return {
    ...basis(
      "hx2-programm-hex",
      seed,
      zahl,
      `Nutrotto soll einen Hex-Code anzeigen. Schreibe ein Programm, das die Zielzahl in einen Hex-Code umrechnet und ausgibt.`,
      {
        titel: "Das soll dein Programm tun:",
        schritte: [
          "Hole die Zielzahl, rechne sie in einen Hex-Code um und gib ihn aus.",
          "Der Hex-Code hat immer zwei Stellen, auch bei kleinen Zahlen (7 wird zu 07).",
          "Dein Programm wird mit mehreren Zielzahlen geprüft.",
        ],
      },
      [
        "Teile die Zahl durch 16. Der Rest ist die rechte Ziffer, der ganze Quotient die linke. Den Rest bekommst du mit zahl % 16.",
        "Ein // gibt es hier nicht, und / liefert Kommazahlen (163 / 16 ist 10,1875). Ziehe vorher den Rest ab, dann geht die Teilung auf. Der ganze Quotient ist dann (zahl - zahl % 16) / 16.",
        "Hole die Ziffern aus dem Text ziffern mit text_part(ziffern, von, bis). Das Ende zählt nicht mit, text_part(ziffern, 10, 11) ergibt A. Hänge die linke und die rechte Ziffer mit + zusammen.",
      ],
      "Der Rest durch 16 ist die rechte Ziffer, der ganze Quotient die linke. Den Buchstaben für 10 bis 15 holt text_part() aus dem Ziffern-Text.",
    ),
    // Gerüst: Die Ziffern stehen schon da, die drei Schritte als Kommentar
    starter:
      'zahl = target_value()\nziffern = "0123456789ABCDEF"\n# 1. rechts: der Rest durch 16\n# 2. links: der ganze Quotient\n# 3. gib_aus: beide Ziffern holen\n',
    station: "Hexpult",
    setup: { art: "hex", zielZahl: zahl, zielText: hex },
  };
}

export function erzeugePCodebuch(seed: number): AufgabeP {
  const z = zufall(seed);
  const wort = z.pick(WOERTER);
  const codeAlphabet = z.mischen(KLAR.split("")).join("");
  const code = [...wort].map((b) => codeAlphabet[KLAR.indexOf(b)]).join("");
  return {
    ...basis(
      "ck1-programm-codebuch",
      seed,
      0,
      `Der Bote hat dir einen Code geschickt. Schreibe ein Programm, das ihn mit dem Codebuch decodiert und das Wort ausgibt.`,
      {
        titel: "So geht das Programm:",
        schritte: [
          "Im Programm holst du die Daten mit klar_buchstaben(), code_buchstaben() und code().",
          "Das Zeichen an Stelle k im Code-Alphabet gehört zum Buchstaben an Stelle k im Klar-Alphabet.",
          "Dein Programm wird auch mit anderen Wörtern und einem anderen Codebuch geprüft.",
        ],
      },
      [
        "Laufe mit einer Schleife über alle Zeichen des Codes. Mit text_part(codetext, i, i + 1) holst du das Zeichen an Stelle i.",
        "Du brauchst eine zweite Schleife über das Code-Alphabet. Merke dir die Stelle k, an der das Zeichen steht.",
        "Steht das Code-Zeichen an Stelle k, dann hänge text_part(klar_abc, k, k + 1) an dein Wort an: wort = wort + ...",
      ],
      "Die innere Schleife findet die Stelle k des Zeichens im Code-Alphabet. Dieselbe Stelle im Klar-Alphabet liefert den Buchstaben.",
    ),
    setup: { art: "codebuch", code, zielText: wort, klar: KLAR, codeAlphabet },
  };
}

export function erzeugePVerdoppeln(seed: number): AufgabeP {
  const z = zufall(seed);
  const laenge = z.int(4, 5);
  const original = Array.from({ length: laenge }, () => z.int(0, 4)).join("");
  const code = [...original].map((c) => String(Number(c) * 2)).join("");
  return {
    ...basis(
      "ck2-programm-verdoppeln",
      seed,
      0,
      `Nutrotto funkt Ziffern über eine Leitung, auf der Fehler passieren können. Schreibe ein Programm, das die ursprüngliche Folge ausgibt.`,
      {
        titel: "So wurde der Code gebaut:",
        schritte: [
          "Jede Ziffer wurde verdoppelt, aus 1 wird 2, aus 4 wird 8.",
          "Die ursprünglichen Ziffern sind 0 bis 4.",
          "code() liefert den Code.",
          "Dein Programm wird auch mit anderen Folgen geprüft.",
        ],
      },
      [
        "Lies den Code Zeichen für Zeichen. Mit text_part(codetext, i, i + 1) holst du ein Zeichen, mit number(...) wird daraus eine Zahl, die du halbieren kannst.",
        "Es gibt keinen Befehl, der eine Zahl in einen Text verwandelt. Nimm den Text \"0123456789\" und hole mit text_part(ziffern, h, h + 1) die Ziffer an Stelle h.",
        "Baue das Ergebnis Stück für Stück: ergebnis = ergebnis + text_part(ziffern, h, h + 1). Starte mit ergebnis = \"\" und gib es am Ende aus.",
      ],
      "Halbiere jede Ziffer. Ein Fehler auf der Leitung verrät sich durch eine ungerade Ziffer. Verbessern kann man ihn damit nicht.",
    ),
    setup: { art: "verdoppeln", code, zielText: original },
  };
}
