// Lob für Kurse: „Kapitel geschafft“ – alle Pflicht-Level eines Kapitels sind gelöst (aktuelle Fassung), das letzte davon in
// den letzten PRAISE_CHAPTER_DAYS Tagen. Ein Anlass fasst alle solchen Kapitel zusammen (wie „Übungen jetzt sicher“); schon
// gelobte Kapitel (ids in der Karte der letzten 14 Tage) fallen heraus.

import { all, type Db } from "@app/server/db.ts";
import { COURSE_CHAPTERS, COURSE_TASKS } from "./course-access.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import { PRAISE_GROUND_IDS, type PraiseReason } from "@app/src/shared/praise.ts";

export const PRAISE_CHAPTER_DAYS = 14;

const PFLICHT_OF_CHAPTER = new Map<string, { id: string; version: number }[]>();
for (const task of COURSE_TASKS) {
  if (!task.chapterId || !catalog.isPflicht(task)) continue;
  PFLICHT_OF_CHAPTER.set(task.chapterId, [...(PFLICHT_OF_CHAPTER.get(task.chapterId) ?? []), { id: task.id, version: task.version ?? 1 }]);
}

/** Kapitel, deren Pflicht-Level das Kind alle gelöst hat, das letzte seit `since` (ISO) */
export function chaptersDone(db: Db, studentId: string, since: string): { id: string; title: string; at: string }[] {
  const solved = new Map<string, string>();
  for (const row of all<{ task_id: string; version: number; completed_at: string }>(db, "SELECT task_id, version, completed_at FROM course_progress WHERE user_id = ? AND completed_at IS NOT NULL", studentId)) {
    solved.set(`${row.task_id}@${row.version}`, row.completed_at);
  }
  const out: { id: string; title: string; at: string }[] = [];
  for (const chapter of COURSE_CHAPTERS) {
    const pflicht = PFLICHT_OF_CHAPTER.get(chapter.id);
    if (!pflicht?.length) continue;
    const times = pflicht.map((task) => solved.get(`${task.id}@${task.version}`));
    if (times.some((at) => at === undefined)) continue;
    const at = (times as string[]).reduce((a, b) => (a > b ? a : b));
    if (at >= since) out.push({ id: chapter.id, title: chapter.title, at });
  }
  return out;
}

/** Anlass „Kapitel geschafft“ für ein Kind (oder null) */
export function chapterPraise(db: Db, studentId: string, now: Date, done?: ReadonlySet<string>): PraiseReason | null {
  const since = new Date(now.getTime() - PRAISE_CHAPTER_DAYS * 86_400_000).toISOString();
  const list = chaptersDone(db, studentId, since).filter((chapter) => !done?.has(chapter.id)).sort((a, b) => a.at.localeCompare(b.at));
  if (!list.length) return null;
  return {
    blockId: PRAISE_GROUND_IDS.kapitel, kind: "kapitel", count: list.length, ids: list.map((chapter) => chapter.id), titles: list.map((chapter) => chapter.title),
    title: list.length === 1 ? `Kapitel „${list[0]!.title}“ geschafft` : `${list.length} Kapitel geschafft`,
  };
}
