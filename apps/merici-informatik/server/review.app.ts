// Prüfung der Aufgaben (@schule/kern/server/reviews.ts): Textform einer Beispielaufgabe für Vorher/Nachher. Die Übungen
// der Informatik haben je Art eigene Daten (Task.data); verglichen wird deshalb die Nutzlast als eingerückte Liste.
import type { Task } from "../src/content/types.ts";

export function reviewSampleText(task: Task): string | null {
  const lines: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (value === null || value === undefined) return;
    if (Array.isArray(value)) { value.forEach((item, index) => walk(item, `${path}[${index}]`)); return; }
    if (typeof value === "object") { for (const [key, item] of Object.entries(value)) walk(item, path ? `${path}.${key}` : key); return; }
    lines.push(`${path}: ${String(value)}`);
  };
  walk(task.data, "");
  return lines.length ? [`Aufgabe (${task.kind}):`, ...lines].join("\n") : null;
}
