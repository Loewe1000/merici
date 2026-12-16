// Wie viele Aufgaben (Serie) bzw. Übungen (gemischter Eintrag) einer Zeile zählen gerade für eine Challenge oder ein Duell?
// Reine Rechnung für ChallengeMark.tsx, ohne React und Bilder (Test: server/tests/mark-count.test.ts).
import type { KidBlockCount } from "../../shared/challenge-types";

export interface MarkCount { entry: KidBlockCount; counting: number; total: number }

/**
 * `lists[i]` = Stand der Übung `blockIds[i]`; kommt eine Übung in einer Serie mehrfach vor, zählt sie so oft wie ihre Aufgaben.
 * Nur Challenges, für die jetzt mindestens eine Aufgabe zählt (Zeitfenster offen, Tagesmaximum nicht erreicht).
 */
export function markCounts(clock: { day: string; hour: number }, lists: readonly (readonly KidBlockCount[])[], blockIds: readonly string[]): MarkCount[] {
  const found = new Map<string, MarkCount>();
  blockIds.forEach((blockId, index) => {
    for (const e of lists[index] ?? []) {
      if (e.blocks[blockId] !== "zaehlt" || e.dayCapReached) continue;
      if (clock.day < e.rule.startsOn || clock.day > e.rule.endsOn || clock.hour < e.rule.fromHour || clock.hour >= e.rule.toHour) continue;
      const key = `${e.kind}:${e.id}`;
      const hit = found.get(key);
      if (hit) hit.counting += 1;
      else found.set(key, { entry: e, counting: 1, total: blockIds.length });
    }
  });
  return [...found.values()];
}

/** Serie: „3 von 5 zählen“ (die Aufgabenzahl steht in der Zeile), gemischt: „1 von 3 Übungen zählt“; alles zählt: null (dann reicht das Symbol) */
export const partText = ({ counting, total }: Pick<MarkCount, "counting" | "total">, unit: "Aufgaben" | "Übungen" = "Aufgaben"): string | null =>
  counting >= total ? null : `${counting} von ${total} ${unit === "Übungen" ? "Übungen " : ""}${counting === 1 ? "zählt" : "zählen"}`;
