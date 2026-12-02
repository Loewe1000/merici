// „Kapitel im Blick“ einer Klasse (UI-Plan P2): welches Kapitel Start, Überblick und Lernstand zeigen, und warum.
// Regel (Server, apps/*/server/lernstand.ts chapterFocus): 0. fest gewählt (Klassenfeld focus_chapter), 1. Kapitel der offenen
// Hausaufgabe mit dem frühesten Termin, 2. zuletzt geübtes Kapitel (frei Geübtes zählt nicht), 3. erstes Kapitel.
// Rein rechnerisch, läuft in Browser und Server.
import { wdDate } from "./lessons";

export type ChapterReason = "fixed" | "homework" | "recent" | "first";

export interface ChapterFocus {
  key: string;
  reason: ChapterReason;
  /** nur bei „homework“: Termin der Hausaufgabe (JJJJ-MM-TT), null = ohne Termin */
  due?: string | null;
}

/** Kapitel kurz (für „Auch aktiv“) */
export interface ChapterBrief { key: string; number: string; title: string; /** Jahrgang (Mathe, Physik); fehlt in Informatik */ grade?: number }

/** Grund ohne Vorsatz, z. B. für die Klassenkarte: „wegen Hausaufgabe bis So 8.11.“ */
export function focusReasonShort(focus: Pick<ChapterFocus, "reason" | "due">): string {
  switch (focus.reason) {
    case "fixed": return "fest gewählt";
    case "homework": return focus.due ? `wegen Hausaufgabe bis ${wdDate(focus.due)}` : "wegen offener Hausaufgabe";
    case "recent": return "zuletzt geübt";
    case "first": return "erstes Kapitel";
  }
}

/** Grundzeile unter dem Kapitel: „Automatisch: wegen Hausaufgabe bis So 8.11.“ bzw. „Fest gewählt“ */
export function focusReasonLine(focus: Pick<ChapterFocus, "reason" | "due">): string {
  return focus.reason === "fixed" ? "Fest gewählt" : `Automatisch: ${focusReasonShort(focus)}`;
}

/** Vorlesetext und Tooltip des Grund-Zeichens: „Kapitel im Blick, fest gewählt“ (`auto`: gerade erst auf automatisch gestellt) */
export function focusReasonAria(focus: { reason: ChapterReason | "auto"; due?: string | null }): string {
  return `Kapitel im Blick, ${focus.reason === "auto" ? "automatisch" : focusReasonShort({ reason: focus.reason, due: focus.due })}`;
}

/** Erklärung hinter dem Grund-Zeichen (beim Antippen): ganzer Satz mit Termin der Hausaufgabe */
export function focusReasonNote(focus: { reason: ChapterReason | "auto"; due?: string | null }): string {
  switch (focus.reason) {
    case "fixed": return "Fest gewählt: bleibt im Blick, bis es geändert wird.";
    case "auto": return "Automatisch: Kapitel der nächsten Hausaufgabe, sonst das zuletzt geübte.";
    default: return `Automatisch: ${focusReasonShort({ reason: focus.reason, due: focus.due }).replace(/\.$/, "")}.`;
  }
}

/** Kapitelschlüssel gültig für das Klassenfeld? (null = automatisch) */
export const isFocusChapterKey = (raw: unknown): raw is string | null =>
  raw === null || (typeof raw === "string" && raw.length > 0 && raw.length <= 80 && !/[\u0000-\u001f]/.test(raw));
