import type { Instruction } from "./engine.ts";
import { cleanName, identifierProblem } from "./variables.ts";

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
  const name = cleanName(raw);
  const shown = name.replace(/_+/g, " ");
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
      return `„${shown}“ ist ein Wort der Programmiersprache. Nimm zum Beispiel ${EXAMPLE_NAME}.`;
    if (/Erlaubt sind/.test(problem))
      return "Erlaubt sind Buchstaben, Ziffern und Leerzeichen, zum Beispiel laufe zum Baum.";
    return problem;
  }
  for (const other of otherFunctions)
    if (other === name) return `Einen Befehl „${shown}“ gibt es schon. Nimm einen anderen Namen.`;
  for (const other of variables)
    if (other === name)
      return `„${shown}“ ist schon der Name einer Variable. Nimm zum Beispiel ${EXAMPLE_NAME}.`;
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
  const functions = new Set([cleanName(functionName), ...otherFunctions]);
  return params.map((raw, i) => {
    const problem = identifierProblem(raw, `dem Parameter ${i + 1}`);
    if (problem) return problem;
    const name = cleanName(raw);
    if (functions.has(name))
      return `„${name}“ ist der Name eines Befehls. Wähle für den Parameter einen anderen Namen, zum Beispiel n.`;
    if (params.findIndex((other) => cleanName(other) === name) !== i)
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

/**
 * Die Beschriftung eines Befehls wird aus seinem Bezeichner berechnet (gespeichert wird nur dieser):
 * Unterstrich = Leerzeichen, ein Segment `X` = Platz eines Parameters; ein Parameter ganz am Ende braucht kein X.
 * „fahre zu Bahn [b] und warte [n] Takte“ ↔ `fahre_zu_Bahn_X_und_warte_X_Takte(b, n)`.
 * `marke`: Der Name passt nicht zu den Parametern, sie stehen am Ende mit „name:“ davor.
 */
export type NamePart = { text: string } | { param: string; marke?: boolean };

export function teileVon(name: string, params: readonly string[]): NamePart[] {
  const words = name.split("_").filter(Boolean);
  const slots = words.filter((word) => word === "X").length;
  // Passt die Zahl der X nicht, sind sie gewöhnlicher Text.
  const fits = params.length > 0 && (slots === params.length || slots === params.length - 1);
  const parts: NamePart[] = [];
  let text: string[] = [];
  let next = 0;
  const flush = () => {
    if (text.length) parts.push({ text: text.join(" ") });
    text = [];
  };
  for (const word of words) {
    if (fits && word === "X") {
      flush();
      parts.push({ param: params[next++] });
    } else text.push(word);
  }
  flush();
  const marke = !fits && params.length > 1;
  for (const param of params.slice(next)) parts.push(marke ? { param, marke } : { param });
  return parts;
}

/** Bezeichner zu den Teilen. Unterstriche und mehrfache Leerzeichen zählen als eines, ein getipptes „X“ wird klein. */
export function nameAus(parts: readonly NamePart[]): string {
  const segments: string[] = [];
  for (const part of parts)
    if ("param" in part) segments.push("X");
    else
      for (const word of part.text.normalize("NFC").split(/[\s_]+/))
        if (word) segments.push(word === "X" ? "x" : word);
  const last = [...parts].reverse().find((part) => "param" in part || /[^\s_]/.test(part.text));
  if (last && "param" in last) segments.pop();
  return segments.join("_");
}

/** Der Befehl, wie er im Block zu lesen ist: „fahre zu Bahn [b]“. */
export const lesbarerName = (name: string, params: readonly string[] = []) =>
  teileVon(name, params)
    .map((part) =>
      "text" in part ? part.text : `${part.marke ? `${part.param}: ` : ""}[${part.param}]`,
    )
    .join(" ");

/** Texte eines Blocks mit `count` Steckplätzen: `before[i]` steht vor dem i-ten, `tail` hinter dem letzten. */
export function blockTexte(name: string, params: readonly string[], count: number, marken = true) {
  const names = Array.from({ length: count }, (_, i) => params[i] ?? String(i + 1));
  const before: string[] = [];
  let text = "";
  for (const part of teileVon(name, names))
    if ("text" in part) text = part.text;
    else {
      before.push(marken && part.marke ? `${text} ${part.param}:`.trim() : text);
      text = "";
    }
  return { before, tail: text };
}
