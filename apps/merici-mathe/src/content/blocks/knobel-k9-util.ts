// Hilfen für die Knobel-Übungen der Klasse 9: Fehlermeldungen bekommen ein `row` (Zeile im Lösungsweg).
import type { BlockDef, Content, SketchItem, Step, WorkedLine } from "../types";

/** setzt bei jeder Fehlermeldung einer Zahlenlücke ohne `row` die passende Lösungsweg-Zeile (Lücke i → Zeile i, höchstens die letzte) */
function addRows(step: Step): Step {
  const lines = step.worked?.length ?? 0;
  if (!lines) return step;
  let index = 0;
  let total = 0;
  const count = (node: unknown) => {
    if (Array.isArray(node)) { node.forEach(count); return; }
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    if (obj.gap === "number") total++;
    for (const value of Object.values(obj)) if (value && typeof value === "object") count(value);
  };
  count(step.content);
  const walk = (node: unknown) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    if (obj.gap === "number" && Array.isArray(obj.mistakes)) {
      const row = Math.min(lines - 1, Math.floor((index * lines) / Math.max(total, 1)));
      for (const m of obj.mistakes as { row?: number }[]) if (m.row === undefined) m.row = row;
    }
    if (obj.gap === "number") index++;
    for (const value of Object.values(obj)) if (value && typeof value === "object") walk(value);
  };
  walk(step.content);
  return step;
}

export function withRows(def: BlockDef): BlockDef {
  return { ...def, generate: (level, rng) => { const task = def.generate(level, rng); task.steps = task.steps.map(addRows); return task; } };
}


/** Vermutung ohne Wertung (jede Wahl zählt): erst raten, dann im nächsten Schritt prüfen. */
export function vermute(instruction: string, options: string[], shown: number, content: Content[] = []): Step {
  const worked: WorkedLine[] = [{ title: "Vermutung", text: "Hier gibt es kein Falsch. Im nächsten Schritt prüfst du, ob deine Vermutung stimmt." }];
  return {
    instruction,
    content: [...content, { t: "choice", options, answer: [shown], free: true }],
    hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
    explanation: "Die Vermutung wird im nächsten Schritt geprüft.",
    worked,
  };
}

/** Sachbild ohne Lücken; zählt nicht zum Fingerabdruck. */
export const skizze = (width: number, height: number, items: SketchItem[], alt: string): Content => ({ t: "sketch", width, height, items, alt, keyAs: [] });
