// Prüfung der Aufgaben (@schule/kern/server/reviews.ts): Textform einer Beispielaufgabe für Vorher/Nachher. Die Übungen
// der Sprach-Apps haben je Art eigene Daten; verglichen wird deshalb die Sprach-Aufgabe (Form der Generatoren) als eingerückte Liste. So bleibt
// der Text gleich wie vor der Umstellung auf das gemeinsame Aufgabenformat, und nichts gilt dadurch als geändert.
import type { Task } from "../src/content/types.ts";
import { SPRACHE_KIND, spracheAufgabeVon } from "../src/content/sprache/defs.ts";

export function reviewSampleText(task: Task): string | null {
  const lines: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (value === null || value === undefined) return;
    if (Array.isArray(value)) { value.forEach((item, index) => walk(item, `${path}[${index}]`)); return; }
    if (typeof value === "object") { for (const [key, item] of Object.entries(value)) walk(item, path ? `${path}.${key}` : key); return; }
    lines.push(`${path}: ${String(value)}`);
  };
  const aufgabe = spracheAufgabeVon(task);
  walk(aufgabe ?? task.data, "");
  return lines.length ? [`Aufgabe (${aufgabe ? SPRACHE_KIND : task.kind}):`, ...lines].join("\n") : null;
}
