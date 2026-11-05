import { worldTasks } from "./worldTasks.ts";
import type { KodierSetup } from "./kodier.ts";

const py = (...zeilen: string[]) => zeilen.join("\n") + "\n";
/** Jede Runde bekommt in jedem Anlauf eine andere Zielzahl (`random`); die festen Randfälle stehen in `cases` und werden zusätzlich gewertet. */
const runde = (ziel: number, von = 1, bis = 255): KodierSetup => ({ stellen: 8, ziel, random: { kind: "ziel", von, bis } });

/**
 * Basisaufgaben für die P-Aufgabe der freien Codier-Übung (früher das Kurskapitel „Die Schalterreihe“).
 * Die Aufgaben mit Einstellen, Rechnen, Zuordnen und Fehlersuchen stehen in `src/lib/kodier/`.
 *
 * Die Folge führt die Bausteine einzeln ein: erst einzelne Schalter (Befehlsfolge), dann alle Schalter mit einer
 * Schleife. Die Schlussaufgabe, die Divisionsmethode als Programm, braucht Variable, Schleife, Bedingung und Rechnen
 * zugleich und liefert die Basis für den P-Editor. Die Kapitel-ID bleibt stabil, weil die P-Aufgabe und die
 * Vertiefen-Zuordnung sie verwenden.
 */
export const kodierTasks = worldTasks("kodier", "welt-kodier-schalter", [
  {
    id: "kodier-schalter-sieben",
    title: "Die Sieben einschalten",
    subtitle: "Stellenwerte 1, 2 und 4",
    description:
      "Die Schalterreihe zeigt die Zahl der leuchtenden Lampen, jede mit ihrem Stellenwert: ganz rechts 1, dann 2, 4, 8 und so weiter. Stelle die Zahl 7 ein. Mit „Stelle umschalten“ (schalte) schaltest du eine Stelle um. Stelle 0 ist der rechte Schalter.",
    concept: "Befehlsfolge: Stellenwerte einschalten",
    difficulty: 1,
    setups: [{ stellen: 8, ziel: 7 }],
    caseNames: ["Die Sieben: Stellen 0, 1 und 2"],
    available: ["toggleSwitch"],
    solution: py("schalte(0)", "schalte(1)", "schalte(2)"),
    hint: "Die Zahl 7 ist 1 + 2 + 4: Schalte die drei rechten Stellen ein.",
    tips: [
      "Welche Stellenwerte ergeben zusammen 7? Die Lampen heißen 1, 2, 4, 8 …",
      "Rechne: 1 + 2 + 4 = 7. Von rechts hat der erste Schalter den Wert 1, der zweite den Wert 2 und der dritte den Wert 4.",
      "Du brauchst einen Befehl für jede der drei Lampen, die leuchten sollen. Die Stellen zählen ab 0.",
    ],
    check: {
      prompt: "Welchen Stellenwert hat die Stelle 3, wenn Stelle 0 den Stellenwert 1 hat?",
      answer: "8, denn jede Stelle ist doppelt so viel wert wie die rechts neben ihr.",
      distractors: ["3, denn der Stellenwert ist die Nummer der Stelle.", "6, denn man zählt 1, 2, 3 und rechnet mal 2."],
      explanation: "Die Werte verdoppeln sich von rechts nach links: 1, 2, 4, 8, 16, 32, 64, 128. Der vierte Schalter von rechts hat den Wert 8.",
      misconception: "Der Stellenwert ist die Nummer der Stelle",
    },
    requirements: { maxBlocks: 3 },
  },
  {
    id: "kodier-schalter-alle",
    title: "Alle Lampen an",
    subtitle: "Eine Schleife über die Stellen",
    description:
      "Die Schalterreihe hat acht Stellen, von 0 bis 7. Stelle alle acht Schalter ein. Schreibe nicht acht Befehle untereinander, sondern lass eine Wiederholung für dich zählen: „für Stelle von 0 bis 7“.",
    concept: "Zählschleife über die Stellen",
    difficulty: 2,
    setups: [{ stellen: 8, ziel: 255 }],
    caseNames: ["255: alle acht Schalter"],
    available: ["toggleSwitch", "for", "set"],
    solution: py("for stelle in range(8):", "    schalte(stelle)"),
    hint: "Eine Schleife von 0 bis 7 schaltet jede Stelle einmal um.",
    tips: [
      "Du brauchst eine Wiederholung, die von 0 bis 7 zählt.",
      "In jedem Durchlauf schaltest du die Stelle um, die gerade an der Reihe ist.",
      "Der Zähler soll von 0 bis 7 laufen: range(8) liefert genau diese acht Zahlen. Den Zähler gibst du dem Befehl mit.",
    ],
    check: {
      prompt: "Was zeigt die Anzeige, wenn alle acht Schalter an sind?",
      answer: "255, denn 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 ergibt 255.",
      distractors: ["256, denn acht Bit ergeben 256 Werte.", "128, denn der linke Schalter ist der größte."],
      explanation: "Acht Bit können 256 verschiedene Werte darstellen, aber der größte ist 255, weil die 0 mitzählt.",
      misconception: "Der größte Wert von acht Bit ist 256",
    },
    requirements: { types: ["for"] },
  },
  {
    id: "kodier-bi2-programm",
    title: "Die Divisionsmethode als Programm",
    subtitle: "Rest für Rest eine Stelle",
    description:
      "Die Schalterreihe soll die Zielzahl zeigen, die „Zielzahl“ (ziel_zahl) dir nennt. Teile die Zahl immer wieder durch 2 und sieh dir jeden Rest an. Ist der Rest 1, schalte diese Stelle mit „Stelle umschalten“ (schalte) um. Der erste Rest gehört zur Stelle 0, ganz rechts.",
    concept: "Divisionsmethode als Schleife: Rest bestimmen, schalten, weiter teilen",
    difficulty: 3,
    role: "transfer",
    // Die sichtbare und die weiteren Zufallsrunden haben je Anlauf eine andere Zielzahl; die Randfälle sind fest.
    setups: [runde(164), runde(37), runde(1), runde(255), runde(128), runde(0)],
    caseNames: [
      "164: gemischte Schalter",
      "37: drei Schalter",
      "1: nur der rechte Schalter",
      "255: alle Schalter",
      "128: nur der linke Schalter",
      "0: alle Schalter aus",
    ],
    available: ["toggleSwitch", "targetNumber", "while", "if", "set", "change", "math", "logic"],
    starter: py("zahl = ziel_zahl()", "stelle = 0"),
    solution: py(
      "zahl = ziel_zahl()",
      "stelle = 0",
      "while zahl > 0:",
      "    if zahl % 2 == 1:",
      "        schalte(stelle)",
      "    zahl = (zahl - zahl % 2) / 2",
      "    stelle = stelle + 1",
    ),
    hint: "Die Schleife läuft, bis die Zahl 0 ist. In jedem Durchlauf entscheidet der Rest, ob die Stelle umgeschaltet wird.",
    tips: [
      "Du brauchst eine Schleife, die so lange läuft, bis die Zahl 0 ist.",
      "In jedem Durchlauf: Rest bestimmen (%), bei Rest 1 die Stelle umschalten, die Zahl durch 2 teilen und zur nächsten Stelle weitergehen.",
      "Ganzzahlig teilen geht mit (zahl - zahl % 2) / 2, ein // gibt es hier nicht. Zähle die Stelle in jedem Durchlauf um 1 hoch.",
    ],
    check: {
      prompt: "Bei der Divisionsmethode kommen für die Zahl 6 die Reste 0, 1, 1 (in dieser Reihenfolge). Welche Binärzahl ist das?",
      answer: "110, denn der erste Rest ist die Stelle ganz rechts.",
      distractors: ["011, denn die Reste werden so hingeschrieben, wie sie kommen.", "1100, denn zur 6 gehört noch eine Null am Ende."],
      explanation:
        "Der erste Rest sagt, ob die 1 in der Zahl steckt, und gehört deshalb an die rechte Stelle. Der letzte Rest gehört an die größte Stelle. Die Reste werden also von unten nach oben gelesen: 1, 1, 0.",
      misconception: "Die Reste werden in der Reihenfolge geschrieben, in der sie berechnet werden",
    },
    requirements: { types: ["while"], extraRounds: 6, authoredCases: true },
  },
]);
// Nur die Schlussaufgabe hängt von der Zielzahl ab und hat darum zufällige sichtbare Runden.
const schluss = kodierTasks.find((t) => t.id === "kodier-bi2-programm")!;
schluss.variableWorld = true;
