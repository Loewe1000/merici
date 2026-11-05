import type { Instruction } from "./engine.ts";
import { identifierProblem } from "./variables.ts";

/**
 * Eigene Funktionen des Blockeditors. Wie Variablen werden sie nie in ein Textfeld getippt: Sie entstehen im
 * Dialog „Neue Funktion anlegen“ (oder aus Python/JavaScript und Aufgabenvorlagen). Die Definition im Programm
 * ist die Deklaration; Aufrufe wählen eine deklarierte Funktion aus der Palette. Dieses Modul kennt kein Blockly.
 */

/** Eine Funktion mit ihren Parameternamen. */
export type FunctionSpec = { name: string; params: string[] };

/** Beispielname in Fehlermeldungen und Platzhaltern. */
export const EXAMPLE_NAME = "laufe";

/** Höchste Zahl der Parameter, die der Dialog anbietet. */
export const MAX_PARAMETERS = 6;

/** Rückmeldung zum Funktionsnamen (`null` = gültig). `otherFunctions`: schon vergebene Funktionsnamen, `variables`: Variablen. */
export function functionNameProblem(
  raw: string,
  otherFunctions: Iterable<string> = [],
  variables: Iterable<string> = [],
  /** Sichtbare Beschriftung des Blocks, der diesen Namen schon trägt (falls bekannt). */
  blockLabel?: (name: string) => string | undefined,
): string | null {
  const name = raw.trim();
  const problem = identifierProblem(raw, "dem Befehl");
  if (problem) {
    // Kurze, kindgerechte Fassung mit Ausweg statt „fester Name“.
    if (/ist schon ein Befehl, ein Sensor/.test(problem)) {
      const label = blockLabel?.(name);
      return label
        ? `Diesen Namen hat schon ein Block: „${label}“. Nimm zum Beispiel ${EXAMPLE_NAME}.`
        : `Diesen Namen hat schon ein Block. Nimm zum Beispiel ${EXAMPLE_NAME}.`;
    }
    if (/festes Wort/.test(problem))
      return `„${name}“ ist ein Wort der Programmiersprache. Nimm zum Beispiel ${EXAMPLE_NAME}.`;
    return problem;
  }
  for (const other of otherFunctions)
    if (other === name) return `Einen Befehl „${name}“ gibt es schon. Nimm einen anderen Namen.`;
  for (const other of variables)
    if (other === name)
      return `„${name}“ ist schon der Name einer Variable. Nimm zum Beispiel ${EXAMPLE_NAME}.`;
  return null;
}

/**
 * Rückmeldung je Parameter (`null` = gültig). Ein Parameter ist eine Variable; er darf nicht wie die Funktion
 * oder eine andere Funktion heißen und nicht doppelt vorkommen.
 */
export function parameterProblems(
  params: readonly string[],
  functionName: string,
  otherFunctions: Iterable<string> = [],
): (string | null)[] {
  const functions = new Set([functionName.trim(), ...otherFunctions]);
  return params.map((raw, i) => {
    const problem = identifierProblem(raw, `dem Parameter ${i + 1}`);
    if (problem) return problem;
    const name = raw.trim();
    if (functions.has(name))
      return `„${name}“ ist der Name eines Befehls. Wähle für den Parameter einen anderen Namen, zum Beispiel n.`;
    if (params.findIndex((other) => other.trim() === name) !== i)
      return `Den Parameter „${name}“ gibt es in diesem Befehl schon.`;
    return null;
  });
}

type Define = Extract<Instruction, { type: "define" }>;

/** Alle Definitionen eines Programms (auch verschachtelte) in der Reihenfolge des Auftretens. */
export function programFunctions(program: unknown): FunctionSpec[] {
  const found: FunctionSpec[] = [];
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) return value.forEach(walk);
    const node = value as Record<string, unknown>;
    if (node.type === "define" && typeof node.name === "string")
      found.push({
        name: node.name,
        params: Array.isArray((node as Define).params)
          ? (node as Define).params.filter((p): p is string => typeof p === "string")
          : [],
      });
    Object.values(node).forEach(walk);
  };
  walk(program);
  return found;
}

/**
 * Bietet der Dialog Parameter an? Aufgaben, deren Vorlage oder Musterlösung Parameter nutzt, ab dem Kapitel
 * „mit Parametern“ – davor bleibt der Dialog beim Namen. Ohne Vorlage und Musterlösung (freier Spielplatz) sind
 * sie erlaubt.
 */
export function taskAllowsParameters(task: {
  starter?: unknown;
  solution?: unknown;
}): boolean {
  const programs = [task.solution, task.starter];
  if (!programs.some((program) => Array.isArray(program) && program.length)) return true;
  return programs.some((program) =>
    programFunctions(program ?? []).some((fn) => fn.params.length > 0),
  );
}

/** Beschriftung eines Aufrufs wie im Block: `name(n, m)`. */
export const functionSignature = (name: string, params: readonly string[]) =>
  `${name}(${params.join(", ")})`;
