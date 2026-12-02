// Schülerliste „Ein Kapitel“, Spalte „Hausaufgaben“ und Sortierung danach: was die Zelle zeigt, wenn im Kapitel nichts fällig ist
// („läuft bis Mo 9.11. · 2 von 4 Teilen erledigt“ statt „0 von 0“). Für alle Apps gleich; die Daten (chapterHomework, chapterHw)
// liefert der Server der App mit nextRunningHomework aus server/lernstand-teile.ts. Die Zeile der Liste bleibt in der App.
import type { ReactNode } from "react";
import { wdm } from "./parts";

/** Was die Funktionen von einer Zeile der Schülerliste brauchen (LsStudentRow der App) */
export interface ChapterHwRow {
  chapterHomework?: { due: number; early: number; done: number };
  chapterHw?: { n: number; next: { due: string | null; done: number; parts: number } | null };
}

/** „Ein Kapitel“, Spalte „Aufgaben“: ohne Aufgaben im Zeitraum (sonst „12 Aufgaben · zuletzt Di“) */
export const NO_TASKS = "noch nichts geübt";

/**
 * „Ein Kapitel“, Spalte „Hausaufgaben“, wenn im Kapitel nichts fällig ist (sonst bleibt „x von y erledigt“):
 * „läuft bis Mo 9.11. · 2 von 4 Teilen erledigt“, „keine Hausaufgabe“ oder „vorzeitig erledigt“; null = Zählung zeigen
 */
export function chapterHwRun(row: ChapterHwRow): { head: string; progress: string | null; short: ReactNode; running: boolean } | null {
  const counts = row.chapterHomework, info = row.chapterHw;
  if (!counts || !info || counts.due > 0) return null;
  const next = info.next;
  if (next) {
    const progress = next.parts > 0 ? `${next.done} von ${next.parts} ${next.parts === 1 ? "Teil" : "Teilen"} erledigt` : null;
    return { head: next.due ? `läuft bis ${wdm(next.due)}` : "läuft ohne Termin", progress, running: true, short: next.parts > 0 ? <><b>{next.done}</b>/{next.parts}<span className="ls-hw-sw"> erledigt</span></> : "läuft" };
  }
  if (counts.early > 0) return { head: "vorzeitig erledigt", progress: null, running: false, short: "erledigt" };
  return info.n === 0 ? { head: "keine Hausaufgabe", progress: null, running: false, short: "keine" } : { head: "nichts offen", progress: null, running: false, short: "0 offen" };
}
