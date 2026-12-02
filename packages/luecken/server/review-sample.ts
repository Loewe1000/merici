// Textform einer Beispielaufgabe für die Prüfung (Vorher/Nachher, @schule/kern/server/reviews.ts): Aufgabe, Lösungen,
// Lösungsweg, Tipps und Rückmeldungen je Schritt. Mathe und Physik binden sie über server/review.app.ts ein.
import type { Task } from "@app/src/content/types.ts";
import { taskText } from "@app/server/mcp/tasktext.ts";

/** Aufgabe ohne internen Kontext (nur Varianz-Tests) */
const visibleTask = (task: Task) => {
  const { context: _context, ...rest } = task;
  return rest;
};

/** Text, Lösungen, Lösungsweg, Tipps und Rückmeldungen einer Aufgabe – zum Vergleichen (Vorher/Nachher) */
export function reviewSampleText(task: Task): string {
  const lines: string[] = [];
  try {
    const text = taskText(task, true);
    lines.push("Aufgabe:", ...text.frage.split("\n"));
    if (text.loesungen.length) lines.push("Lösungen:", ...text.loesungen);
    if (text.loesungsweg) lines.push("Lösungsweg:", ...text.loesungsweg.split("\n"));
  } catch {
    lines.push("Aufgabe (Rohform):", JSON.stringify(visibleTask(task)));
  }
  task.steps.forEach((step, index) => {
    const tag = task.steps.length > 1 ? ` (Schritt ${index + 1})` : "";
    if (step.hint) lines.push(`Tipp${tag}: ${step.hint}`);
    const seen = new Set<string>();
    const walk = (value: unknown) => {
      if (Array.isArray(value)) { value.forEach(walk); return; }
      if (!value || typeof value !== "object") return;
      const obj = value as Record<string, unknown>;
      if (typeof obj.message === "string") {
        const parts = [obj.message, ...(["why", "rule", "next"] as const).map((key) => (typeof obj[key] === "string" ? `${key}: ${obj[key]}` : null))].filter(Boolean);
        const line = `Rückmeldung${tag}: ${parts.join(" · ")}`;
        if (!seen.has(line)) { seen.add(line); lines.push(line); }
      }
      for (const [key, item] of Object.entries(obj)) if (key !== "message") walk(item);
    };
    walk(step.content);
  });
  return lines.map((line) => line.replace(/\*\*/g, "").trimEnd()).join("\n");
}
