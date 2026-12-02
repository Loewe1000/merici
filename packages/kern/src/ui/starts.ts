// Direkte Starts für Kinder (ein Tipp von Karte bzw. Zeile zur Runde, KINDER-SPEC M8): vorgeschlagene Stufe und
// Anzahl je Hausaufgabe, Teil einer Hausaufgabe und Zeile eines Plans – und was nach einer Hausaufgaben-Runde als
// Nächstes kommt.
import { clampLevel, getBlockDef, type Level } from "@app/src/content";
import { CHILD_COUNTS, type BlockProgress, type LevelBy, type SheetCountBy, type StudentAssignment, type StudentGroupPart } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { href } from "@app/src/ui/router";

/** Vorauswahl der Anzahl bei „Kind wählt“: 6, wenn die App 6 anbietet, sonst die mittlere Auswahl (Merici: 3 · 5 · 10 → 5) */
export const DEFAULT_START_COUNT: number = (CHILD_COUNTS as readonly number[]).includes(6) ? 6 : CHILD_COUNTS[Math.floor(CHILD_COUNTS.length / 2)];

/**
 * Stufe, mit der eine Hausaufgabe bzw. ein Planeintrag startet: immer die vorgegebene der Lehrkraft (auch wenn eine
 * Notiz etwas anderes sagt, und auch wenn das Kind die Stufe ändern darf – dann ist sie nur vorgewählt).
 */
export function suggestedLevel(blockId: string | null, startLevel: Level, _levelBy?: LevelBy, _progress?: readonly BlockProgress[] | null): Level {
  if (!blockId) return startLevel;
  return clampLevel(startLevel, getBlockDef(blockId)?.levels ?? [1, 2, 3]);
}

/**
 * Empfohlene Stufe beim freien Üben: die niedrigste noch nicht sichere Stufe (Lernstand-Regel, sureLevel); noch nicht
 * geübt: die leichteste; alles sicher: die höchste.
 */
export function recommendedLevel(blockId: string, progress: BlockProgress | null | undefined): Level {
  const levels = getBlockDef(blockId)?.levels ?? [1, 2, 3];
  const top = progress && progress.attempts > 0 ? progress.sureLevel ?? 0 : 0;
  return levels.find((level) => level > top) ?? levels[levels.length - 1] ?? 1;
}

/** Anzahl einer Runde: vorgegeben, „mindestens“ (Rest, wenigstens 3) oder vom Kind gewählt (Standard DEFAULT_START_COUNT) */
export function startCount(countBy: SheetCountBy | undefined, count: number, solved = 0, chosen?: number): number {
  // Alte Einträge und Adressen mit Anzahl 6 (früher 3 · 6 · 10) bleiben gültig und laufen mit 6; die Auswahl bietet nur CHILD_COUNTS an
  if (countBy === "child") return chosen && Number.isInteger(chosen) && chosen >= 1 && chosen <= 30 ? chosen : DEFAULT_START_COUNT;
  if (countBy === "min") return Math.max(3, count - solved);
  return count;
}

/** Adresse, die eine Hausaufgabe (bzw. einen Teil) sofort startet */
export function assignmentStart(assignment: Pick<StudentAssignment, "id" | "kind" | "blockId" | "level" | "levelBy" | "countBy" | "count" | "solved" | "mix">, progress: readonly BlockProgress[] | null | undefined, options: { level?: Level; count?: number } = {}): string {
  const level = options.level ?? (assignment.kind === "worksheet" ? assignment.level : suggestedLevel(assignment.mix?.length ? null : assignment.blockId, assignment.level, assignment.levelBy, progress));
  const count = assignment.kind === "worksheet" ? assignment.count : startCount(assignment.countBy, assignment.count, assignment.solved ?? 0, options.count);
  return href.assignment(assignment.id, count, level);
}

/** Teil einer Hausaufgabe aus mehreren Teilen sofort starten */
export function partStart(part: StudentGroupPart, progress: readonly BlockProgress[] | null | undefined, options: { level?: Level; count?: number } = {}): string {
  return assignmentStart({ id: part.assignmentId, kind: part.kind, blockId: part.blockId, level: part.level, levelBy: part.levelBy, countBy: part.countBy, count: part.count, solved: part.solved, mix: part.mix }, progress, options);
}

/** Nach einer Hausaufgaben-Runde: erledigt? Und falls es eine Hausaufgabe aus Teilen ist: der nächste offene Teil */
export interface HomeworkNext {
  done: boolean;
  /** skipped: kurzer Hinweis, wenn auf dem Weg zum nächsten Teil ein zurückgezogener Teil übersprungen wird */
  next: { label: string; href: string; skipped?: string } | null;
}

/**
 * Stand nach dem Speichern einer Hausaufgaben-Runde. War die Hausaufgabe schon VOR dieser Runde erledigt („Nochmal“),
 * gibt es keine Hausaufgaben-Regel (undefined) – dann gelten die normalen Vorschläge am Rundenende.
 */
export async function homeworkAfterRound(assignmentId: string, roundTasks: number): Promise<HomeworkNext | undefined> {
  // eigene, gerade gespielte Hausaufgabe – auch wenn sie inzwischen zurückgezogen ist (dann kein „Weiter mit …“)
  const state = await api.assignmentState(assignmentId);
  const assignment = state.state === "active" ? state.assignment : undefined;
  if (!assignment) return undefined;
  const justDone = assignment.countBy === "min" ? (assignment.solved ?? 0) - roundTasks < assignment.count : assignment.rounds <= 1;
  if (assignment.done && !justDone) return undefined;
  if (!assignment.groupId || !assignment.done) return { done: assignment.done, next: null };
  const group = await api.myGroup(assignment.groupId);
  const index = group.parts.findIndex((part) => !part.done && part.assignmentId !== assignmentId);
  if (index < 0) return { done: true, next: null };
  const progress = await api.progress().catch(() => null);
  // zurückgezogene Teile tragen ihre ursprüngliche Nummer weiter; liegt einer zwischen diesem und dem nächsten Teil, kurzer Hinweis
  const numbers = group.partNumbers;
  const here = group.parts.findIndex((part) => part.assignmentId === assignmentId);
  const number = numbers ? numbers[index] : index + 1;
  let skipped: string | undefined;
  if (numbers && here >= 0) {
    const lo = Math.min(numbers[here], number);
    const hi = Math.max(numbers[here], number);
    const gone = Array.from({ length: hi - lo - 1 }, (_, i) => lo + 1 + i).filter((n) => !numbers.includes(n));
    if (gone.length) skipped = gone.length === 1 ? `Teil ${gone[0]} ist gerade nicht verfügbar und wird übersprungen.` : `Teil ${gone.slice(0, -1).join(", ")} und ${gone[gone.length - 1]} sind gerade nicht verfügbar und werden übersprungen.`;
  }
  return { done: true, next: { label: `Weiter mit Teil ${number}`, href: partStart(group.parts[index], progress), ...(skipped ? { skipped } : {}) } };
}

export { isUpperGrade, myGaps, type MyGap } from "./gaps";
