// Stufenwörter („leicht“, „mittel“, „schwer“) nur dort, wo es mehrere Stufen gibt. Übungen mit nur einer Stufe
// nennen keine – sonst steht überall „· leicht“ ohne Sinn.
import { getBlockDef } from "@app/src/content";
import type { Level } from "@app/src/content";
import { LEVEL_NAME } from "@app/src/shared/lernstand";

/** Hat die Übung mehr als eine Stufe? (Unbekannte Übung: ja, wie bisher.) */
export const multiLevel = (blockId: string | null | undefined): boolean => !blockId || (getBlockDef(blockId)?.levels.length ?? 3) > 1;

/** „leicht“ bzw. leer, wenn die Übung nur eine Stufe hat */
export const levelWord = (blockId: string | null | undefined, level: Level): string => (multiLevel(blockId) ? LEVEL_NAME[level] : "");

/** „Titel · leicht“ bzw. nur „Titel“ */
export const titleWithLevel = (title: string, blockId: string | null | undefined, level: Level, separator = " · "): string => {
  const word = levelWord(blockId, level);
  return word ? `${title}${separator}${word}` : title;
};
