/**
 * CK2 · P: Alphabetnummern als Python-Programm (Codierwerkstatt). Der Code besteht aus Päckchen mit zwei Ziffern
 * (A ist 01 bis Z gleich 26); das Programm holt jedes Päckchen, macht eine Zahl daraus und nimmt den Buchstaben an
 * Stelle n - 1. Kodierung, keine Verschlüsselung: Die Zuordnung ist öffentlich. Aufgabe und Prüfung laufen über die
 * Kurs-Engine (packages/kurse, werkstattTasks.ts), die Ansicht über KodierProgramm.tsx.
 */
import type { AufgabeP } from "./aufgaben";
import type { Katalogeintrag } from "./katalog";
import { CODE_WOERTER } from "./weitereGeneratoren";
import { zufall } from "./zufall";
import { WERKSTATT_PROGRAMME } from "@schule/kurse/src/course/universes/werkstattProgramme.ts";

const KLAR = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const ID = "ck2-programm-alphabetnummer";

/** Die Alphabetnummern eines Wortes als Päckchen mit zwei Ziffern ("WELT" ergibt "23051220") */
export const alphabetnummernCode = (wort: string): string => [...wort].map((b) => String(KLAR.indexOf(b) + 1).padStart(2, "0")).join("");

export function erzeugePAlphabetnummer(seed: number): AufgabeP {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER.filter((w) => w.length <= 6));
  const rahmen = z.pick([
    "Nutrotto hat dir eine Zahlenfolge geschickt.",
    "Nutrotto funkt dir ein Wort als Zahlen.",
    "Aus der Hütte kommt eine Nachricht aus Zahlen.",
  ]);
  return {
    id: ID,
    seed,
    format: "P",
    station: "Codeknacker",
    kompetenz: "CK2",
    titel: "Alphabetnummern als Programm",
    auftrag: `${rahmen} Schreibe ein Programm, das den Code decodiert und das Wort ausgibt.`,
    regel: {
      titel: "So ist der Code gebaut:",
      schritte: [
        "Er besteht aus Päckchen mit zwei Ziffern: A ist 01, B ist 02 und so weiter bis Z gleich 26.",
        "Im Programm holst du die Daten mit klar_buchstaben() und code().",
        "Dein Programm wird auch mit anderen Wörtern geprüft.",
      ],
    },
    tipps: [
      "Der Code besteht aus Päckchen mit zwei Ziffern. Mit text_part(codetext, 2 * i, 2 * i + 2) holst du das Päckchen i.",
      "number(...) macht aus dem Päckchen eine Zahl n. Der Buchstabe mit der Nummer n steht im Klar-Alphabet an Stelle n - 1, weil das Zählen im Programm bei 0 beginnt.",
      "Hänge den Buchstaben an dein Wort an: wort = wort + text_part(klar_abc, n - 1, n). Starte mit wort = \"\".",
    ],
    erklaerung:
      "Der Buchstabe mit Nummer n steht an Stelle n - 1, denn im Programm beginnt das Zählen bei 0.",
    ziel: 0,
    stellen: 8,
    starter: WERKSTATT_PROGRAMME[ID].starter,
    loesung: WERKSTATT_PROGRAMME[ID].loesung,
    welt: "werkstatt",
    taskId: ID,
    setup: { art: "alphabetnummer", code: alphabetnummernCode(wort), zielText: wort, klar: KLAR },
  };
}

export const ALPHABETNUMMER_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: ID, format: "P", kompetenz: "CK2", station: "Codeknacker", titel: "Alphabetnummern als Programm", generator: erzeugePAlphabetnummer },
];
