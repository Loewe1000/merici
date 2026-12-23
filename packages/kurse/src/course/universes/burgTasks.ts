import type { Task } from "../engine.ts";
import type { BurgBereichId } from "../../burg/stand.ts";
import { BURG_TEXT } from "../../burg/texte.ts";
import type { BurgSetup } from "./burg.ts";
import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";

/**
 * Die vier Bereiche von Crypto-Castle als Level des Kurses. Die Levelseite öffnet das Spiel (src/ui/burg/Burg.tsx), geschafft ist ein
 * Bereich, wenn dort alle Aufgaben gelöst sind (packages/kurse/server/burg.ts). Titel und Beschreibung stehen in der Oberfläche,
 * das Zahlenschloss ist nur die Aufgabe für die Inhaltsprüfung (siehe burg.ts).
 */
const bereich = (id: BurgBereichId, spec: Pick<WorldTaskSpec, "title" | "subtitle" | "concept" | "difficulty" | "check"> & { code: number[] }): WorldTaskSpec => {
  const { code, ...rest } = spec;
  return {
    id,
    ...rest,
    description: BURG_TEXT[id],
    setups: [{ code } satisfies BurgSetup],
    available: ["setDial"],
    solution: code.map((zahl) => `stelle_rad(${zahl})\n`).join(""),
    hint: "Stelle das Rad nacheinander auf die Zahlen.",
    tips: ["Lies die Zahlen von links nach rechts.", "Für jede Zahl brauchst du einen Befehl.", `Die erste Zahl ist ${code[0]}.`],
    role: "challenge",
    requirements: { authoredCases: true },
  };
};

export const burgTasks: Task[] = worldTasks("burg", "welt-burg", [
  bereich("burg-turm", {
    title: "Der Turm",
    subtitle: "Codierung",
    concept: "Zahlen, Zeichen und Bilder als Bits darstellen und mit Prüfziffern Fehler erkennen.",
    difficulty: 2,
    code: [5],
    check: {
      prompt: "Welche Zahl steht hinter der Bitfolge 101?",
      answer: "5, denn 4 + 1 = 5.",
      distractors: ["2, denn es sind zwei Einsen.", "101, denn so steht es da."],
      explanation: "Die Stellen haben von rechts die Werte 1, 2 und 4. Eine 1 steht bei 4 und bei 1.",
      misconception: "Die Zahl der Einsen ist der Wert",
    },
  }),
  bereich("burg-hof", {
    title: "Der Burghof",
    subtitle: "Geheimschriften",
    concept: "Mit Transposition und Caesar verschlüsseln und Geheimtexte mit Häufigkeitsanalyse knacken.",
    difficulty: 3,
    code: [3, 1],
    check: {
      prompt: "Warum ist die Caesar-Verschlüsselung leicht zu knacken?",
      answer: "Es gibt nur 25 Verschiebungen, die man alle durchprobieren kann.",
      distractors: ["Weil der Geheimtext kürzer ist als der Klartext.", "Weil jeder Buchstabe gleich bleibt."],
      explanation: "Der Schlüssel ist eine Zahl von 1 bis 25. Wer alle ausprobiert, findet den Klartext.",
      misconception: "Geheimtext verrät sich durch seine Länge",
    },
  }),
  bereich("burg-gruft", {
    title: "Die Gruft",
    subtitle: "Schlüsselpaare und Hashwerte",
    concept: "Mit öffentlichem und privatem Schlüssel verschlüsseln, signieren und mit Hashwerten Änderungen erkennen.",
    difficulty: 4,
    code: [7, 2],
    check: {
      prompt: "Mit welchem Schlüssel verschlüsselst du eine Nachricht an Bert?",
      answer: "Mit dem öffentlichen Schlüssel von Bert.",
      distractors: ["Mit deinem privaten Schlüssel.", "Mit dem privaten Schlüssel von Bert."],
      explanation: "Den öffentlichen Schlüssel darf jeder kennen. Aufschließen kann nur Bert mit seinem privaten Schlüssel.",
      misconception: "Zum Verschlüsseln braucht man den geheimen Schlüssel der anderen Person",
    },
  }),
  bereich("burg-hoehle", {
    title: "Die Schatzhöhle",
    subtitle: "Abschluss",
    concept: "Codierung, Geheimschriften und Schlüsselpaare auswählen und verbinden.",
    difficulty: 4,
    code: [2, 0, 4],
    check: {
      prompt: "Du sollst prüfen, ob eine Nachricht unterwegs verändert wurde. Was hilft?",
      answer: "Ihr Hashwert, verglichen mit dem Hashwert vom Absender.",
      distractors: ["Eine längere Nachricht.", "Eine Bitfolge statt Buchstaben."],
      explanation: "Schon ein anderes Zeichen gibt einen ganz anderen Hashwert.",
      misconception: "Codieren schützt vor Veränderung",
    },
  }),
]);
