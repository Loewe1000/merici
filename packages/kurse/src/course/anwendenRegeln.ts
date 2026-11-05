/**
 * Regeln, ab welchem Gartenkapitel eine Anwenden-Aufgabe lösbar ist.
 *
 * Die Zuordnung selbst steht ausdrücklich als Daten in `anwendenMapping.ts`. Diese Datei
 * berechnet sie nur nach, damit ein Test jede Aufgabe prüft: Die deklarierte Zahl darf
 * später sein als die berechnete (die Aufgabe ist dann bewusst nach hinten gelegt),
 * nie früher.
 *
 * Berechnet wird das Maximum aus zwei Regeln:
 *  1. Konstrukte der Musterlösung (und aller Fall-Lösungen):
 *     Befehlsfolge 1, feste Wiederholung 3, verschachtelte Schleifen 4, wenn und Sensor 5,
 *     solange 6, Variable und Rechnen 7, Zählschleife mit Index 8, Funktion 9,
 *     Eingabe und Text 10 (Ausgabe „gib … aus“ schon 7, wie im Garten), Listen 11.
 *  2. Blöcke des angezeigten Vorrats (Musterlösung, Startprogramm, Ablenker): Jeder
 *     gemeinsame Block (nicht Weltbefehl) kommt frühestens in dem Gartenkapitel vor,
 *     in dem eine Pflichtaufgabe des Gartens ihn einführt.
 */
import type { Expression, Instruction, Program, Task } from "./engine.ts";
export { GARTEN_BLOECKE, gartenEinfuehrung, gartenBloeckeBis } from "./toolboxFocus.ts";
import { focusedToolbox, GARTEN_BLOECKE } from "./toolboxFocus.ts";
import { GARTEN_KAPITEL } from "./areas.ts";

type Grund = { kapitel: number; grund: string };

function exprFeatures(expression: Expression | undefined, found: Map<string, number>) {
  const mark = (name: string, chapter: number) =>
    found.set(name, Math.max(found.get(name) ?? 0, chapter));
  const walk = (value: Expression | undefined): void => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      mark("Liste", 11);
      return value.forEach(walk);
    }
    if (typeof value !== "object") return;
    switch (value.kind) {
      case "var":
        mark("Variable", 7);
        return;
      case "binary":
        mark(["+", "-", "*", "/", "%"].includes(value.op) ? "Rechnen" : "Vergleich", 7);
        walk(value.left);
        return walk(value.right);
      case "not":
        mark("Logik", 7);
        return walk(value.value);
      case "sensor":
        mark("Sensor", 5);
        return;
      case "query":
        mark("Sensor", 5);
        return value.args.forEach(walk);
      case "call":
        mark("Funktion", 9);
        return value.args.forEach(walk);
      case "builtin":
        mark(
          value.name === "item" ? "Liste" : value.name,
          value.name === "item" ? 11 : 10,
        );
        return value.args.forEach(walk);
    }
  };
  walk(expression);
}

/** Konstrukte eines Programms: Name → frühestes Gartenkapitel. */
export function konstrukte(program: Program): Map<string, number> {
  const found = new Map<string, number>();
  const mark = (name: string, chapter: number) =>
    found.set(name, Math.max(found.get(name) ?? 0, chapter));
  const walk = (list: Program, loopDepth: number) => {
    for (const node of list as Instruction[]) {
      const loop = node.type === "repeat" || node.type === "while" || node.type === "for";
      if (loop && loopDepth >= 1) mark("verschachtelte Schleifen", 4);
      switch (node.type) {
        case "repeat":
          mark("Wiederholung", 3);
          exprFeatures(node.count, found);
          walk(node.body, loopDepth + 1);
          break;
        case "if":
          mark("wenn", 5);
          exprFeatures(node.condition as Expression, found);
          walk(node.then, loopDepth);
          walk(node.otherwise, loopDepth);
          break;
        case "while":
          mark("solange", 6);
          exprFeatures(node.condition as Expression, found);
          walk(node.body, loopDepth + 1);
          break;
        case "set":
        case "change":
          mark("Variable", 7);
          exprFeatures(node.value, found);
          break;
        case "for":
          mark("Zählschleife", 8);
          [node.start, node.end, node.step].forEach((e) => exprFeatures(e, found));
          walk(node.body, loopDepth + 1);
          break;
        case "define":
          mark("Funktion", 9);
          walk(node.body, 0);
          break;
        case "call":
        case "do":
          if (node.type === "call") mark("Funktion", 9);
          node.args.forEach((e) => exprFeatures(e, found));
          break;
        case "return":
          mark("Rückgabe", 9);
          exprFeatures(node.value, found);
          break;
        case "write":
          // „gib … aus“ führt der Garten schon in Kapitel 8 ein (Zähler melden); nur „nächste Eingabe“ kommt später.
          mark("Ausgabe", 7);
          exprFeatures(node.value, found);
          break;
        case "append":
          mark("Liste", 11);
          exprFeatures(node.value, found);
          break;
        case "setItem":
          mark("Liste", 11);
          exprFeatures(node.index, found);
          exprFeatures(node.value, found);
          break;
        default:
      }
    }
  };
  walk(program, 0);
  return found;
}

/** Alle Lösungen einer Aufgabe: die Musterlösung und die Lösungen einzelner Welten. */
const loesungen = (task: Task): Program[] => [
  task.solution,
  ...(task.cases ?? []).flatMap((entry) => (entry.solution ? [entry.solution] : [])),
];

/** Frühestes Gartenkapitel, nach dem die Aufgabe lösbar ist, samt dem bestimmenden Grund. */
export function benoetigtesGartenKapitel(
  task: Task,
  intro: Map<string, number>,
): Grund {
  let best: Grund = { kapitel: 1, grund: "Befehlsfolge" };
  const consider = (kapitel: number, grund: string) => {
    if (kapitel > best.kapitel) best = { kapitel, grund };
  };
  for (const program of loesungen(task))
    for (const [name, kapitel] of konstrukte(program)) consider(kapitel, name);
  // Programm braucht Eingaben/Ausgaben aus der Welt (Aufgabe liest oder meldet): Kapitel 11.
  for (const block of focusedToolbox(task)) {
    if (GARTEN_BLOECKE.has(block)) continue;
    const chapter = intro.get(block);
    if (chapter) consider(chapter, `Block „${block}“`);
  }
  return best;
}

export const istGartenKapitel = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= GARTEN_KAPITEL;
