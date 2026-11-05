import { worldTasks } from "./worldTasks.ts";
import { WERKSTATT_PROGRAMME } from "./werkstattProgramme.ts";
import type { Task } from "../engine.ts";
import type { WerkstattSetup } from "./werkstatt.ts";

/** Ein Codebuch, mit dem LQHO zu WELT wird. */
const KLAR = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CODEABC = (() => {
  const codeAbc = new Array(26).fill("");
  const setze = (klar: string, code: string) => {
    codeAbc[KLAR.indexOf(klar)] = code;
  };
  setze("W", "L");
  setze("E", "Q");
  setze("L", "H");
  setze("T", "O");
  const rest = KLAR.split("").filter((c) => !codeAbc.includes(c));
  for (let i = 0; i < 26; i++) if (!codeAbc[i]) codeAbc[i] = rest.shift()!;
  return codeAbc.join("");
})();

const hexSetups: WerkstattSetup[] = [
  { art: "hex", zielZahl: 163, zielText: "A3" },
  { art: "hex", zielZahl: 200, zielText: "C8" },
  { art: "hex", zielZahl: 45, zielText: "2D" },
  { art: "hex", zielZahl: 255, zielText: "FF" },
  { art: "hex", zielZahl: 16, zielText: "10" },
  { art: "hex", zielZahl: 7, zielText: "07" },
];

const codeVon = (wort: string) => [...wort].map((b) => CODEABC[KLAR.indexOf(b)]).join("");

const codeSetups: WerkstattSetup[] = [
  { art: "codebuch", code: codeVon("WELT"), zielText: "WELT", klar: KLAR, codeAlphabet: CODEABC },
  { art: "codebuch", code: codeVon("LAM"), zielText: "LAM", klar: KLAR, codeAlphabet: CODEABC },
  { art: "codebuch", code: codeVon("EIN"), zielText: "EIN", klar: KLAR, codeAlphabet: CODEABC },
  { art: "codebuch", code: codeVon("WORT"), zielText: "WORT", klar: KLAR, codeAlphabet: CODEABC },
];

const zahlSetups: WerkstattSetup[] = [
  { art: "verdoppeln", code: "6248", zielText: "3124" },
  { art: "verdoppeln", code: "2468", zielText: "1234" },
  { art: "verdoppeln", code: "8642", zielText: "4321" },
  { art: "verdoppeln", code: "4080", zielText: "2040" },
];

/** Alphabetnummern: A ist 01, B ist 02 und so weiter bis Z gleich 26, immer zwei Ziffern */
const nummernCode = (wort: string) => [...wort].map((b) => String(KLAR.indexOf(b) + 1).padStart(2, "0")).join("");

const nummerSetups: WerkstattSetup[] = ["WELT", "BAD", "ZUG", "HUT"].map((wort) => ({
  art: "alphabetnummer" as const,
  code: nummernCode(wort),
  zielText: wort,
  klar: KLAR,
}));

const check = (prompt: string, answer: string, distractors: [string, string], explanation: string) => ({
  prompt,
  answer,
  distractors,
  explanation,
  misconception: "Die Zwischenwerte werden nicht in der Reihenfolge der Rechnung gelesen.",
});

export const werkstattTasks = worldTasks("werkstatt", "welt-kodier-werkstatt", [
  {
    id: "hx2-programm-hex",
    title: "Hex-Code als Programm",
    subtitle: "Die Divisionsmethode durch 16",
    description:
      "Der Sensor target_value() liefert eine Zahl von 0 bis 255. Schreibe ein Programm, das sie in einen Hex-Code aus zwei Ziffern umrechnet und mit gib_aus() ausgibt. Die Ziffern 10 bis 15 heißen A bis F.",
    concept: "Divisionsmethode durch 16 als Programm",
    difficulty: 3,
    role: "transfer",
    setups: hexSetups,
    caseNames: ["163 = A3", "200 = C8", "45 = 2D", "255 = FF", "16 = 10", "7 = 07"],
    available: ["showText", "targetValue", "set", "math", "textPart", "length"],
    starter: WERKSTATT_PROGRAMME["hx2-programm-hex"].starter,
    solution: WERKSTATT_PROGRAMME["hx2-programm-hex"].loesung,
    hint: "Teile durch 16. Der Rest (zahl % 16) ist die rechte Ziffer, der ganze Quotient die linke.",
    tips: [
      "Der Rest ist die rechte Ziffer. Den Rest bekommst du mit zahl % 16. Der Quotient nach der Division durch 16 ist die linke Ziffer.",
      "Ein // gibt es hier nicht, und / liefert Kommazahlen. Ziehe zuerst den Rest ab. Der ganze Quotient ist dann (zahl - zahl % 16) / 16.",
      "Nimm eine Zeichenkette „0123456789ABCDEF“ und hole mit text_part(ziffern, von, bis) die Ziffern. Das Ende zählt nicht mit, text_part(ziffern, 10, 11) ergibt A.",
    ],
    check: check("Welche Hex-Ziffer gehört zum Rest 12?", "C", ["10", "B"], "10 ist A, 11 ist B, 12 ist C."),
    requirements: { types: ["set"] },
  },
  {
    id: "ck1-programm-codebuch",
    title: "Das Codebuch als Programm",
    subtitle: "Buchstabe für Buchstabe decodieren",
    description:
      "Die Sensoren klar_buchstaben(), code_buchstaben() und code() liefern das Codebuch und den Code. Schreibe ein Programm, das jedes Code-Zeichen im Code-Alphabet sucht und den passenden Klartext-Buchstaben mit gib_aus() ausgibt.",
    concept: "Codebuch als Liste in einer Schleife anwenden",
    difficulty: 3,
    role: "transfer",
    setups: codeSetups,
    caseNames: ["WELT", "LAM", "EIN", "WORT"],
    available: ["showText", "klarBuchstaben", "codeBuchstaben", "code", "set", "for", "if", "logic", "math", "textPart", "length"],
    starter: WERKSTATT_PROGRAMME["ck1-programm-codebuch"].starter,
    solution: WERKSTATT_PROGRAMME["ck1-programm-codebuch"].loesung,
    hint: "Suche die Stelle des Code-Zeichens im Code-Alphabet und nimm an derselben Stelle den Buchstaben aus dem Klar-Alphabet.",
    tips: [
      "Laufe mit einer Schleife über alle Zeichen des Codes. Mit text_part(codetext, i, i + 1) holst du das Zeichen an Stelle i.",
      "Du brauchst eine zweite Schleife über das Code-Alphabet. Merke dir die Stelle k, an der das Zeichen steht.",
      "Steht das Code-Zeichen an Stelle k, dann hänge text_part(klar_abc, k, k + 1) an dein Wort an: wort = wort + ...",
    ],
    check: check("Das Code-Alphabet beginnt mit Q. Welcher Klartext-Buchstabe gehört zu Q, wenn A an erster Stelle steht?", "A", ["B", "Q"], "Die Stelle im Code-Alphabet entspricht der Stelle im Klar-Alphabet."),
    requirements: { types: ["for", "if"] },
  },
  {
    id: "ck2-programm-alphabetnummer",
    title: "Alphabetnummern als Programm",
    subtitle: "Päckchen mit zwei Ziffern decodieren",
    description:
      "Der Code besteht aus Päckchen mit zwei Ziffern: A ist 01, B ist 02 und so weiter bis Z gleich 26. Die Sensoren klar_buchstaben() und code() liefern das Alphabet und den Code. Schreibe ein Programm, das jedes Päckchen in einen Buchstaben zurückverwandelt und das Wort mit gib_aus() ausgibt.",
    concept: "Zahlen-Verfahren in einer Schleife anwenden",
    difficulty: 3,
    role: "transfer",
    setups: nummerSetups,
    caseNames: ["WELT", "BAD", "ZUG", "HUT"],
    available: ["showText", "klarBuchstaben", "code", "set", "for", "math", "textPart", "length", "number"],
    starter: WERKSTATT_PROGRAMME["ck2-programm-alphabetnummer"].starter,
    solution: WERKSTATT_PROGRAMME["ck2-programm-alphabetnummer"].loesung,
    hint: "Hole jedes Päckchen mit text_part, mache eine Zahl n daraus und nimm den Buchstaben an Stelle n - 1.",
    tips: [
      "Der Code besteht aus Päckchen mit zwei Ziffern. Mit text_part(codetext, 2 * i, 2 * i + 2) holst du das Päckchen i.",
      "number(...) macht aus dem Päckchen eine Zahl n. Der Buchstabe mit der Nummer n steht im Klar-Alphabet an Stelle n - 1, weil das Zählen bei 0 beginnt.",
      "Hänge den Buchstaben an dein Wort an: wort = wort + text_part(klar_abc, n - 1, n). Starte mit wort = \"\".",
    ],
    check: check("Welche Nummer hat der Buchstabe E im Alphabet?", "5", ["4", "6"], "A ist 1, B ist 2, C ist 3, D ist 4, E ist 5."),
    requirements: { types: ["for"] },
  },
  {
    id: "ck2-programm-verdoppeln",
    title: "Das Verfahren als Programm",
    subtitle: "Jede Ziffer wurde verdoppelt",
    description:
      "Der Sensor code() liefert eine Ziffernfolge, bei der jede ursprüngliche Ziffer (0 bis 4) verdoppelt wurde. Schreibe ein Programm, das die ursprüngliche Folge wiederherstellt und mit gib_aus() ausgibt.",
    concept: "Ein beschriebenes Verfahren als Schleife anwenden",
    difficulty: 3,
    role: "transfer",
    setups: zahlSetups,
    caseNames: ["6248 → 3124", "2468 → 1234", "8642 → 4321", "4080 → 2040"],
    available: ["showText", "code", "set", "for", "math", "textPart", "length", "number"],
    starter: WERKSTATT_PROGRAMME["ck2-programm-verdoppeln"].starter,
    solution: WERKSTATT_PROGRAMME["ck2-programm-verdoppeln"].loesung,
    hint: "Jede Ziffer im Code ist doppelt so groß wie die ursprüngliche. Halbiere jede Ziffer.",
    tips: [
      "Lies den Code Zeichen für Zeichen. Mit text_part(codetext, i, i + 1) holst du ein Zeichen, mit number(...) wird daraus eine Zahl, die du halbieren kannst.",
      "Es gibt keinen Befehl, der eine Zahl in einen Text verwandelt. Nimm den Text \"0123456789\" und hole mit text_part(ziffern, h, h + 1) die Ziffer an Stelle h.",
      "Baue das Ergebnis Stück für Stück: ergebnis = ergebnis + text_part(ziffern, h, h + 1). Starte mit ergebnis = \"\" und gib es am Ende aus.",
    ],
    check: check("Aus welcher Ziffer entsteht die Code-Ziffer 8?", "4", ["16", "6"], "8 ist das Doppelte von 4."),
    requirements: { types: ["for"] },
  },
]);

/** Die P-Aufgabe für einen Katalog-Eintrag; das Setup wird im Vorschau-Lauf gesetzt. */
export const werkstattTask = (id: string): Task | undefined => werkstattTasks.find((t) => t.id === id);
