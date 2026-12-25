// Kurse – Katalog für die Lehrkraft-Seite: Welten (Karten), Zuordnung Level → Kapitel → Kurs und kleine Prüfhilfen.
import type { Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { get, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { abgewaehltInKlasse, COURSE_CHAPTERS, COURSE_TASKS, TASK_IDS, courseIdOf, draftTaskIds, type ReleaseScope } from "./course-access.ts";
import { catalog } from "@app/server/course-catalog.app.ts";

export const MAX_RELEASE_TARGETS = 60;
export const MAX_RELEASE_KIDS = 60;

export interface WorldInfo {
  id: string;
  title: string;
  chapterIds: string[];
  taskIds: string[];
}

/** Welten (Karten) in der Reihenfolge der Kapitelliste */
export const WORLDS: readonly WorldInfo[] = (() => {
  const worlds = new Map<string, WorldInfo>();
  for (const chapter of COURSE_CHAPTERS) {
    const id = catalog.worldOfChapter(chapter);
    const world = worlds.get(id) ?? { id, title: catalog.worldTitle(id), chapterIds: [], taskIds: [] };
    world.chapterIds.push(chapter.id);
    worlds.set(id, world);
  }
  for (const task of COURSE_TASKS) if (task.chapterId) {
    const chapter = COURSE_CHAPTERS.find((item) => item.id === task.chapterId);
    if (chapter) worlds.get(catalog.worldOfChapter(chapter))?.taskIds.push(task.id);
  }
  return [...worlds.values()];
})();
/**
 * Welten ohne die Level, die gerade Entwurf sind (Kurse und Kurskapitel vor dem Veröffentlichen); Welten ganz im Entwurf fehlen.
 * Für Übersichten der Lehrkraft, MCP und Freigabe: Entwürfe gibt es dort noch nicht.
 */
export function liveWorlds(db: Db): WorldInfo[] {
  const drafts = draftTaskIds(db);
  if (drafts.size === 0) return [...WORLDS];
  return WORLDS.map((world) => {
    const taskIds = world.taskIds.filter((id) => !drafts.has(id));
    const chapters = new Set(taskIds.map((id) => TASK_BY_ID.get(id)?.chapterId));
    return { ...world, taskIds, chapterIds: world.chapterIds.filter((id) => chapters.has(id)) };
  }).filter((world) => world.taskIds.length > 0);
}
export const WORLD_BY_ID: ReadonlyMap<string, WorldInfo> = new Map(WORLDS.map((world) => [world.id, world]));
export const WORLD_OF_TASK: ReadonlyMap<string, string> = new Map(WORLDS.flatMap((world) => world.taskIds.map((id) => [id, world.id] as const)));
export const TASK_BY_ID = new Map(COURSE_TASKS.map((task) => [task.id, task]));
export const CHAPTER_BY_ID = new Map(COURSE_CHAPTERS.map((chapter) => [chapter.id, chapter]));
export const TASKS_OF_CHAPTER = new Map<string, string[]>();
for (const task of COURSE_TASKS) if (task.chapterId) TASKS_OF_CHAPTER.set(task.chapterId, [...(TASKS_OF_CHAPTER.get(task.chapterId) ?? []), task.id]);
export const CHAPTERS_OF_COURSE = new Map<string, string[]>();
for (const chapter of COURSE_CHAPTERS) {
  const course = courseIdOf({ chapterId: chapter.id, universe: chapter.universe });
  CHAPTERS_OF_COURSE.set(course, [...(CHAPTERS_OF_COURSE.get(course) ?? []), chapter.id]);
}
export const TASKS_OF_COURSE = new Map<string, string[]>();
for (const task of COURSE_TASKS) TASKS_OF_COURSE.set(courseIdOf(task), [...(TASKS_OF_COURSE.get(courseIdOf(task)) ?? []), task.id]);

export const courseOfChapter = (chapterId: string): string => courseIdOf({ chapterId });
export const chaptersOfCourse = (courseId: string): readonly string[] => CHAPTERS_OF_COURSE.get(courseId) ?? [];

/** Level, die eine Freigabe-Zeile umfasst */
export function tasksOfTarget(scope: ReleaseScope, targetId: string): string[] {
  return scope === "task" ? (TASK_IDS.has(targetId) ? [targetId] : []) : scope === "chapter" ? (TASKS_OF_CHAPTER.get(targetId) ?? []) : (TASKS_OF_COURSE.get(targetId) ?? []);
}

export function requireUser(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  return user;
}
export function requireTeacher(c: Context<AppEnv>): UserRow {
  const user = requireUser(c);
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

export function requireMemberKid(db: Db, classId: string, studentId: string) {
  if (!get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", classId, studentId)) throw new HttpError(404, "Dieses Kind ist nicht in der Klasse.");
}


/** Einzelne Level freigeben oder aufgeben geht nur, wenn sie in der Klasse dabei sind (abgewählte Bereiche von Crypto-Castle) */
export function requireDabei(db: Db, classId: string, taskIds: readonly string[]): void {
  const aus = abgewaehltInKlasse(db, classId), namen = taskIds.filter((id) => aus.has(id)).map((id) => `„${TASK_BY_ID.get(id)?.title ?? id}“`);
  if (namen.length) throw new HttpError(409, `${namen.join(" und ")} ${namen.length === 1 ? "ist" : "sind"} für diese Klasse abgewählt. Wähle ${namen.length === 1 ? "den Bereich" : "die Bereiche"} zuerst im Kurs unter „Bereiche und Themen“ aus.`, { code: "abgewaehlt" });
}
