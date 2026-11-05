// Kurse: Was darf ein Konto öffnen? Freigaben der Lehrkraft (course_releases) + Pflichtfolge (isTaskUnlocked).
//
// - Lehrkräfte und der Demo-Modus: alles offen, keine Pflichtfolge.
// - Sonst gilt „freigegeben“ (Kurs, Kapitel oder einzelnes Level, für die Klasse oder ein einzelnes Kind) und darin die
//   Pflichtfolge: Ein Pflicht-Level öffnet sich erst, wenn die davor erledigt sind (Anwenden: wenn das Gartenkapitel steht).
// - COURSES_OPEN_BY_DEFAULT (Umgebung, überschreibbar in app_settings „courses_open_by_default“): solange „an“,
//   ist alles freigegeben und nur die Pflichtfolge gilt. Die Lehrkraft-Oberfläche (P5) schaltet das aus.

import type { Config } from "@app/server/config.ts";
import { all, get, type Db, type UserRow } from "@app/server/db.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import type { CourseLevel, CourseProgressRow } from "./course-catalog.ts";

export type CourseTask = (typeof COURSE_TASKS)[number];
export type ReleaseScope = "course" | "chapter" | "task";

/** Kurs-ID eines Kapitels: die Welt („rakete“, „lager“ …), ein Vertiefen-Thema („dunkel“) oder „garten“. */
const COURSE_OF_CHAPTER = new Map(catalog.chapters.map((chapter) => [chapter.id, catalog.courseOfChapter(chapter)]));
/** Die Codierwerkstatt ist kein Kurs, sondern ein Übungsformat (freie Übungen); ihre Level erscheinen nirgends in den Kursen. */
export const HIDDEN_COURSES: ReadonlySet<string> = catalog.hiddenCourses;
export const COURSE_IDS: readonly string[] = [...new Set(COURSE_OF_CHAPTER.values())].filter((id) => !HIDDEN_COURSES.has(id));
export const COURSE_CHAPTERS = catalog.chapters.filter((chapter) => !HIDDEN_COURSES.has(catalog.courseOfChapter(chapter)));
export const CHAPTER_IDS: ReadonlySet<string> = new Set(COURSE_CHAPTERS.map((chapter) => chapter.id));

export const courseIdOf = (task: Pick<CourseLevel, "chapterId" | "universe">): string =>
  (task.chapterId ? COURSE_OF_CHAPTER.get(task.chapterId) : undefined) ?? task.universe ?? "garten";

/** Alle Level der Kurse (ohne die Codierwerkstatt). */
export const COURSE_TASKS = catalog.levels.filter((task) => !HIDDEN_COURSES.has(courseIdOf(task)));
export const TASK_IDS: ReadonlySet<string> = new Set(COURSE_TASKS.map((task) => task.id));

export interface CourseAccess {
  /** `all`: Lehrkraft/Demo (alles offen, ohne Pflichtfolge); `released`: Freigaben + Pflichtfolge. */
  mode: "all" | "released";
  /** Warum alles offen ist (nur bei `mode: "all"`) oder ob die Voreinstellung „offen“ greift. */
  openBy?: "teacher" | "demo" | "default";
  /** Level, die freigegeben sind (sichtbar). */
  releasedTaskIds: string[];
  /** Level, die das Konto jetzt öffnen darf (freigegeben und Pflichtfolge erfüllt). */
  unlockedTaskIds: string[];
  /** Kapitel mit mindestens einem freigegebenen Level. */
  visibleChapterIds: string[];
  /** Kurse (Welten) mit mindestens einem freigegebenen Level. */
  visibleCourseIds: string[];
  /** Für gesperrte Level: warum. */
  locked: Record<string, "not_released" | "sequence">;
}

export function coursesOpenByDefault(db: Db, config: Pick<Config, "coursesOpenByDefault">): boolean {
  const row = get<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = 'courses_open_by_default'");
  if (row) return ["1", "true", "yes", "ja", "on"].includes(row.value.trim().toLowerCase());
  return config.coursesOpenByDefault;
}

export function progressRows(db: Db, userId: string): CourseProgressRow[] {
  return all<{ task_id: string; version: number; completed_at: string | null }>(
    db, "SELECT task_id, version, completed_at FROM course_progress WHERE user_id = ?", userId,
  ).map((row) => ({ taskId: row.task_id, completed: row.completed_at !== null, version: row.version }));
}

/** Freigegebene Level eines Kindes aus den Freigaben seiner Klassen (Klassen-weit oder nur für das Kind). */
export function releasedTasks(db: Db, userId: string): CourseTask[] {
  const rows = all<{ scope: ReleaseScope; target_id: string }>(
    db,
    `SELECT r.scope, r.target_id FROM course_releases r
       JOIN memberships m ON m.class_id = r.class_id AND m.user_id = ? AND m.role = 'student'
      WHERE r.student_id IS NULL OR r.student_id = ?`,
    userId, userId,
  );
  const courses = new Set(rows.filter((row) => row.scope === "course").map((row) => row.target_id));
  const chapterIds = new Set(rows.filter((row) => row.scope === "chapter").map((row) => row.target_id));
  const taskIds = new Set(rows.filter((row) => row.scope === "task").map((row) => row.target_id));
  return COURSE_TASKS.filter((task) => taskIds.has(task.id) || (task.chapterId !== undefined && chapterIds.has(task.chapterId)) || courses.has(courseIdOf(task)));
}

/** Level, die ein Konto sehen darf (freigegeben, ohne Pflichtfolge): Lehrkraft und Demo alles, sonst Voreinstellung „offen“ oder die Freigaben der Klassen. */
export function releasedTaskIdsFor(db: Db, config: Pick<Config, "coursesOpenByDefault" | "demoMode">, user: Pick<UserRow, "id" | "role" | "origin">): Set<string> {
  if (user.role === "teacher" || config.demoMode || user.origin === "demo" || coursesOpenByDefault(db, config)) return new Set(COURSE_TASKS.map((task) => task.id));
  return new Set(releasedTasks(db, user.id).map((task) => task.id));
}

export function courseAccess(db: Db, config: Pick<Config, "coursesOpenByDefault" | "demoMode">, user: Pick<UserRow, "id" | "role" | "origin">): CourseAccess {
  const everything = user.role === "teacher" ? "teacher" : config.demoMode || user.origin === "demo" ? "demo" : null;
  const ids = (tasks: readonly CourseTask[]) => tasks.map((task) => task.id);
  const summary = (released: readonly CourseTask[]) => ({
    visibleChapterIds: [...new Set(released.map((task) => task.chapterId).filter((id): id is string => Boolean(id)))],
    visibleCourseIds: [...new Set(released.map(courseIdOf))],
  });
  if (everything) {
    return { mode: "all", openBy: everything, releasedTaskIds: ids(COURSE_TASKS), unlockedTaskIds: ids(COURSE_TASKS), ...summary(COURSE_TASKS), locked: {} };
  }
  const openByDefault = coursesOpenByDefault(db, config);
  const released = openByDefault ? [...COURSE_TASKS] : releasedTasks(db, user.id);
  const progress = progressRows(db, user.id);
  const context = { studentId: user.id };
  const releasedIds = new Set(ids(released));
  const locked: CourseAccess["locked"] = {};
  const unlocked: string[] = [];
  for (const task of COURSE_TASKS) {
    if (!releasedIds.has(task.id)) locked[task.id] = "not_released";
    // Die Pflichtfolge gilt nur unter den freigegebenen Leveln.
    else if (!catalog.unlocked || catalog.unlocked(task.id, progress, context, released)) unlocked.push(task.id);
    else locked[task.id] = "sequence";
  }
  return {
    mode: "released",
    ...(openByDefault ? { openBy: "default" as const } : {}),
    releasedTaskIds: ids(released),
    unlockedTaskIds: unlocked,
    ...summary(released),
    locked,
  };
}
