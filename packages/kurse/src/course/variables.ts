import { validName, type Program } from "./engine.ts";
import { UNIVERSES } from "./universes/index.ts";
import { NAME_ENTRIES, snake } from "./commandNames.ts";
import type { BlockWorkspace, SerializedBlock } from "./blockProgram.ts";

/**
 * Deklarierte Variablen des Blockeditors. Namen werden nie in ein Textfeld getippt: Sie entstehen im
 * Dialog „Neue Variable“ (oder automatisch aus Python/JavaScript, Aufgabenvorlagen und alten Entwürfen)
 * und werden in den Blöcken nur noch aus einer Liste gewählt. Dieses Modul kennt kein Blockly und läuft
 * daher auch auf dem Server.
 */

/** Eine Variable, wie Blockly sie im Arbeitsbereich speichert. */
export type DeclaredVariable = { name: string; id: string; type?: string };

const LANGUAGE_WORDS = new Set([
  // Python
  "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else",
  "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "None", "nonlocal",
  "not", "or", "pass", "raise", "return", "try", "while", "with", "yield", "True", "False", "print", "input",
  // JavaScript
  "case", "catch", "const", "debugger", "default", "delete", "do", "enum", "export", "extends", "false",
  "function", "instanceof", "let", "new", "null", "super", "switch", "this", "throw", "true", "typeof",
  "var", "void", "implements", "interface", "package", "private", "protected", "public", "static",
  "undefined", "NaN", "Infinity", "console",
]);
/**
 * Befehle und Sensoren in beiden Befehlssprachen. Einzelne gewöhnliche Wörter („links“, „zeile“) bleiben als Namen
 * erlaubt; sie sind nur mit Klammer ein Befehl.
 */
const GERMAN_RESERVED_WORDS = ["vorwaerts", "sammeln", "bauen", "benutzen", "ablegen", "ausgeben"];
const WORLD_WORDS = new Set([
  ...UNIVERSES.flatMap((universe) =>
    [...universe.commands, ...universe.queries].map((spec) => spec.name),
  ),
  ...NAME_ENTRIES.flatMap((entry) =>
    /[A-Z]/.test(entry.de) || GERMAN_RESERVED_WORDS.includes(entry.de)
      ? [entry.de, snake(entry.de)]
      : [],
  ),
]);

/** Stabile Kennung, damit gleiche Programme gleiche Arbeitsbereiche ergeben (Vergleiche, Tests, Entwürfe). */
export const variableId = (name: string) => `nv_${name}`;

/** Getippte Leerzeichen werden still zu einem Unterstrich; Umlaute bleiben (als ein Zeichen, NFC). */
export const cleanName = (raw: string) => raw.normalize("NFC").trim().replace(/\s+/g, "_");

/**
 * Deutsche Rückmeldung zur Form eines Namens (Variable, Funktion, Parameter), oder `null`, wenn er gültig ist.
 * `what` ist das Dingwort im Satz („der Variable“, „der Funktion“).
 */
export function identifierProblem(raw: string, what = "der Variable"): string | null {
  const name = cleanName(raw);
  if (!name) return `Gib ${what} einen Namen.`;
  if (name.length > 64) return "Der Name darf höchstens 64 Zeichen haben.";
  if (/^[0-9]/.test(name))
    return "Der Name darf nicht mit einer Ziffer beginnen.";
  if (!/^[A-Za-z_0-9ÄÖÜäöüß]+$/.test(name))
    return "Erlaubt sind Buchstaben, Ziffern und Unterstriche. Zum Beispiel summe oder anzahl_2.";
  if (name === "_") return "Ein einzelner Unterstrich ist kein Name.";
  if (LANGUAGE_WORDS.has(name))
    return `„${name}“ ist ein festes Wort der Programmiersprache. Wähle einen anderen Namen.`;
  // „vorwärts“ ist derselbe Block wie „vorwaerts“.
  const ascii = name.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
  if (WORLD_WORDS.has(name) || GERMAN_RESERVED_WORDS.includes(ascii) || !validName(name))
    return `„${name}“ ist schon ein Befehl, ein Sensor oder ein fester Name. Wähle einen anderen Namen.`;
  return null;
}

/**
 * Deutsche Rückmeldung zu einem Variablennamen, oder `null`, wenn er gültig ist.
 * `taken` sind die schon angelegten Namen (beim Umbenennen ohne den alten Namen).
 */
export function variableNameProblem(
  raw: string,
  taken: Iterable<string> = [],
): string | null {
  const problem = identifierProblem(raw);
  if (problem) return problem;
  const name = cleanName(raw);
  for (const other of taken)
    if (other === name) return `Eine Variable „${name}“ gibt es schon.`;
  return null;
}

/** Namen der Variablen, die ein Programm benutzt, in der Reihenfolge des ersten Auftretens. */
export function programVariables(program: unknown): string[] {
  const found = new Set<string>();
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) return value.forEach(walk);
    const node = value as Record<string, unknown>;
    if (
      ["set", "change", "append", "setItem", "for"].includes(
        node.type as string,
      ) &&
      typeof node.name === "string"
    )
      found.add(node.name);
    if (node.type === "define" && Array.isArray(node.params))
      for (const param of node.params)
        if (typeof param === "string") found.add(param);
    if (node.kind === "var" && typeof node.name === "string")
      found.add(node.name);
    Object.values(node).forEach(walk);
  };
  walk(program as Program);
  return [...found];
}

const VARIABLE_FIELDS: Record<string, string[]> = {
  nut_set: ["NAME"],
  nut_change: ["NAME"],
  nut_for: ["NAME"],
  nut_var: ["NAME"],
  nut_append: ["NAME"],
  nut_setItem: ["NAME"],
};
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/**
 * Alte Entwürfe speichern Variablennamen als Text (`NAME: "anzahl"`, `PARAMS: "n, m"`). Diese Funktion
 * legt für jeden gefundenen Namen eine Variable an und ersetzt den Text durch einen Verweis.
 * Die Eingabe bleibt unverändert; neue Arbeitsbereiche gehen unberührt durch.
 */
export function migrateWorkspace<T>(data: T): T {
  if (
    !isRecord(data) ||
    !isRecord(data.blocks) ||
    !Array.isArray(data.blocks.blocks)
  )
    return data;
  const copy = structuredClone(data) as unknown as Record<string, any>;
  const variables: DeclaredVariable[] = Array.isArray(copy.variables)
    ? copy.variables.filter(
        (v: unknown): v is DeclaredVariable =>
          isRecord(v) &&
          typeof v.name === "string" &&
          typeof v.id === "string",
      )
    : [];
  const ensure = (name: string) => {
    let found = variables.find((v) => v.name === name);
    if (!found) {
      found = { name, id: variableId(name) };
      variables.push(found);
    }
    return { id: found.id };
  };
  const visit = (block: unknown, depth: number) => {
    if (!isRecord(block) || depth > 200) return;
    migrateSensorBlock(block);
    const fields = isRecord(block.fields) ? block.fields : null;
    if (fields) {
      for (const key of VARIABLE_FIELDS[block.type as string] ?? [])
        if (typeof fields[key] === "string" && fields[key])
          fields[key] = ensure(fields[key] as string);
      if (block.type === "nut_define" && typeof fields.PARAMS === "string") {
        const params = fields.PARAMS.split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
        params.forEach((param: string, i: number) => {
          fields[`PARAM${i}`] = ensure(param);
        });
        block.extraState = { count: params.length };
        delete fields.PARAMS;
      }
    }
    if (isRecord(block.inputs))
      for (const input of Object.values(block.inputs))
        if (isRecord(input)) {
          visit(input.block, depth + 1);
          visit(input.shadow, depth + 1);
        }
    if (isRecord(block.next)) visit(block.next.block, depth + 1);
  };
  for (const block of copy.blocks.blocks as SerializedBlock[]) visit(block, 0);
  if (variables.length) copy.variables = variables;
  return copy as unknown as T;
}

/**
 * Die alten Einzelblöcke „Weg vorne frei / Karotte vorne / am Ziel“ (Menü), „Wasser vorne?“, „Schalter vorne?“ und
 * „Station vorne?“ sind jetzt Einträge der Menüs „vorne ist …?“ und „hier ist …?“. Ältere Entwürfe werden beim Laden
 * umgewandelt (am Block selbst).
 */
export function migrateSensorBlock(block: Record<string, any>) {
  const ahead = (sensor: string) => {
    block.type = "nut_senseAhead";
    block.fields = { AHEAD: sensor };
  };
  if (block.type === "nut_waterSensor") ahead("water");
  else if (block.type === "nut_switchSensor") ahead("switch");
  else if (block.type === "nut_stationSensor") ahead("station");
  else if (block.type === "nut_sensor") {
    const sensor = isRecord(block.fields) ? block.fields.SENSOR : undefined;
    if (sensor === "goal") {
      block.type = "nut_senseHere";
      block.fields = { HERE: "goal" };
    } else ahead(sensor === "carrot" ? "carrot" : "path");
  }
}

/** Der Arbeitsbereich mit zusätzlich angelegten Variablen (schon vorhandene Namen bleiben unverändert). */
export function declareVariables(
  workspace: BlockWorkspace,
  names: readonly string[],
): BlockWorkspace {
  const variables = [...(workspace.variables ?? [])];
  for (const name of names)
    if (!variables.some((v) => v.name === name))
      variables.push({ name, id: variableId(name) });
  return variables.length ? { ...workspace, variables } : workspace;
}

/** Variablen, die eine Aufgabe in Vorlage und Musterlösung nennt; sie sind beim Öffnen schon angelegt. */
export function taskVariables(task: {
  starter?: unknown;
  solution?: unknown;
}): string[] {
  return [
    ...new Set([
      ...programVariables(task.solution ?? []),
      ...programVariables(task.starter ?? []),
    ]),
  ];
}
