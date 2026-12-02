// Hilfen für die Knobel-Übungen der Klasse 9: Fehlermeldungen bekommen ein `row` (Zeile im Lösungsweg).
import type { BlockDef, Step } from "../types";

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

