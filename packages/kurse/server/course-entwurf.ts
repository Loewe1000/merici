// Kurse im Entwurf: Einträge für die gemeinsame Entwurfsliste (@schule/kern/server/entwurf-routes.ts). Welche Kurse und
// Kurskapitel Entwurf sind, sagt der Katalog der App (`entwurf`); die Sperre selbst steht in course-access.ts.
import type { DraftTarget } from "@schule/kern/server/entwurf-routes.ts";
import type { EntwurfKind, PublishedSet } from "@schule/kern/src/shared/entwurf.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import { COURSE_CHAPTERS, COURSE_IDS, courseDraftFlags, courseIdOf } from "./course-access.ts";
import { TASKS_OF_CHAPTER, TASKS_OF_COURSE } from "./course-teacher-catalog.ts";

/** Kurse und Kurskapitel, die im Code Entwurf sind (veröffentlicht oder nicht) */
export function courseDraftTargets(published: PublishedSet): DraftTarget[] {
  const flags = courseDraftFlags();
  if (!flags) return [];
  const rows: DraftTarget[] = [];
  const base = { grade: null, chapter: "", chapterId: "" };
  for (const courseId of COURSE_IDS) {
    if (!flags.courses?.has(courseId)) continue;
    const title = catalog.worldTitle(courseId);
    rows.push({ kind: "course", id: courseId, title, ...base, chapterTitle: title, published: published.courses.has(courseId), inDraftChapter: false, ids: new Set(TASKS_OF_COURSE.get(courseId) ?? []) });
  }
  for (const chapter of COURSE_CHAPTERS) {
    if (!flags.chapters?.has(chapter.id)) continue;
    const courseId = courseIdOf({ chapterId: chapter.id, universe: chapter.universe });
    const courseDraft = !!flags.courses?.has(courseId) && !published.courses.has(courseId);
    rows.push({
      kind: "courseChapter", id: chapter.id, title: chapter.title, ...base, chapterId: courseId, chapterTitle: catalog.worldTitle(courseId),
      published: published.courseChapters.has(chapter.id), inDraftChapter: courseDraft, ids: new Set(TASKS_OF_CHAPTER.get(chapter.id) ?? []),
    });
  }
  return rows;
}

/** Gibt es den Kurs bzw. das Kurskapitel (auch ohne Entwurfsmarke)? */
export function courseTargetExists(kind: EntwurfKind, id: string): boolean {
  if (kind === "course") return COURSE_IDS.includes(id);
  if (kind === "courseChapter") return COURSE_CHAPTERS.some((chapter) => chapter.id === id);
  return false;
}
