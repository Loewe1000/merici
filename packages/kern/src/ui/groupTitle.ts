import { locateBlock } from "@app/src/content";
import type { StudentGroup } from "@app/src/shared/api-types";

/** Übungsnamen kurz aufzählen („Prozent P, Prozent Q“, bei vielen „… u. a.“) */
export function namesShort(names: readonly string[], max = 44): string {
  const out: string[] = [];
  let length = 0;
  for (const name of names) {
    if (out.length > 0 && length + name.length + 2 > max) return `${out.join(", ")} u. a.`;
    out.push(name);
    length += name.length + 2;
  }
  return out.join(", ");
}

/**
 * Titel einer Hausaufgabe aus mehreren Übungen: der automatische Titel „3 Übungen“ wird durch die Namen der Übungen
 * ersetzt, die es gerade gibt (zurückgezogene fehlen)
 */
export function groupTitle(group: Pick<StudentGroup, "title" | "parts" | "kind">): string {
  if (group.kind === "plan" || !/^\d+ Übungen?$/.test(group.title)) return group.title;
  const names = group.parts.map((part) => (part.blockId ? locateBlock(part.blockId)?.block.title : undefined)).filter((name): name is string => !!name);
  if (names.length === group.parts.length && names.length > 0) return namesShort(names);
  const n = group.parts.length;
  return n === 1 ? "1 Übung" : `${n} Übungen`;
}
