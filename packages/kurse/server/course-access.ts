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
import { settingsOfStudent } from "./course-settings.ts";
import { ensureCourseLabsTable } from "./course-schema.ts";
import type { KursWerte } from "../src/shared/kurs-einstellung.ts";
import { isAdmin } from "@schule/kern/server/sessions.ts";
import { readPublished } from "@schule/kern/server/entwurf.ts";
import { isDraftCourseLevel, type CourseDraftFlags } from "@schule/kern/src/shared/entwurf.ts";
import type { SheetKurs, SheetSection } from "@app/src/shared/api-types.ts";
import { groupVisibleSql } from "@schule/kern/server/audience.ts";
import type { CourseCatalog, CourseLevel, CourseProgressRow } from "./course-catalog.ts";
import { abgewaehlt as burgAbgewaehlt, abgewaehltInKlasse as burgAbgewaehltInKlasse } from "./burg-wahl.ts";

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

/** Level hinter dem Kurs-Eintrag eines Trainingsplans: ein Level, die eines Kapitels oder die eines ganzen Kurses (Welt der Lehrkraft-Seite). */
export function zielLevel(kurs: SheetKurs): string[] {
  if (kurs.art === "level") return TASK_IDS.has(kurs.id) ? [kurs.id] : [];
  const kapitel = new Set(kurs.art === "kapitel" ? [kurs.id] : catalog.chapters.filter((chapter) => catalog.worldOfChapter(chapter) === kurs.id).map((chapter) => chapter.id));
  return COURSE_TASKS.filter((task) => task.chapterId !== undefined && kapitel.has(task.chapterId)).map((task) => task.id);
}

/** Kurse mit freiem Labor laut Katalog der App (leer, wenn der Katalog keine meldet, z. B. Merici Informatik). */
export const labCourseIds = (): ReadonlySet<string> => (catalog as Partial<Pick<CourseCatalog, "labCourses">>).labCourses ?? new Set<string>();

// ---------------------------------------------------------------------------
// Entwürfe: Kurse und Kurskapitel, die der Katalog der App als Entwurf nennt (`entwurf`), sind bis zum Veröffentlichen
// (Tabelle content_published, Arten „course“ und „courseChapter“) für Kinder und Lehrkräfte ohne Admin-Recht nicht da:
// nicht sichtbar, nicht freigebbar, auch nicht bei „alles offen“. Admins sehen und testen sie (mit Abzeichen „Entwurf“).

/** Entwurfsmarken aus dem Katalog der App (fehlt: keine Kurs-Entwürfe) */
export const courseDraftFlags = (): CourseDraftFlags | undefined => (catalog as { entwurf?: CourseDraftFlags }).entwurf;

/** Level, die gerade Entwurf sind (Kurs oder Kurskapitel noch nicht veröffentlicht) */
export function draftTaskIds(db: Db): Set<string> {
  const flags = courseDraftFlags();
  if (!flags?.courses?.size && !flags?.chapters?.size) return new Set();
  const published = readPublished(db);
  return new Set(COURSE_TASKS.filter((task) => isDraftCourseLevel(flags, { courseId: courseIdOf(task), chapterId: task.chapterId }, published)).map((task) => task.id));
}

/** Darf das Konto Kurs-Entwürfe sehen und testen? Nur Admins (Lehrkraft mit Admin-Recht; im Demo-Modus die Demo-Lehrkraft). */
export function seesCourseDrafts(config: object, user: Pick<UserRow, "id" | "role" | "origin"> & { account?: string | null }): boolean {
  if (user.role !== "teacher") return false;
  const options = config as { adminAccounts?: readonly string[]; demoMode?: boolean };
  return isAdmin(user as UserRow, { adminAccounts: options.adminAccounts ?? [], demoMode: options.demoMode === true });
}

// ---------------------------------------------------------------------------
// Abgewählte Level: Bei Crypto-Castle wählt die Lehrkraft je Klasse, welche Bereiche dabei sind (burg-wahl.ts). Ein abgewählter Bereich
// ist für die Kinder nicht da, auch nicht bei „alles offen“ oder im Demo-Modus. Lehrkräfte können ihn weiter ausprobieren.

const hatBurg = TASK_IDS.has("burg-turm"); // nur Merici Informatik, sonst gibt es die Tabelle nicht
export const abgewaehlteLevel = (db: Db, user: Pick<UserRow, "id" | "role">): Set<string> => new Set(hatBurg ? burgAbgewaehlt(db, user) : []);
export const abgewaehltInKlasse = (db: Db, classId: string): Set<string> => new Set(hatBurg ? burgAbgewaehltInKlasse(db, classId) : []);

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
  /** Kurse, in denen das freie Experimentieren (Labor) offen ist: Lehrkraft/Demo/Voreinstellung „offen“ alle Labor-Kurse, sonst die Freischaltung der Klasse (course_labs) für sichtbare Kurse. */
  openLabCourseIds: string[];
  /** Einstellungen, die eine Klasse des Kindes festgelegt hat (Kurs → Einstellung → Wert); fehlt, wenn es keine gibt. */
  settings?: KursWerte;
  /** Für gesperrte Level: warum. */
  locked: Record<string, "not_released" | "sequence">;
  /** Nur für Admins: Level, die noch Entwurf sind (sichtbar mit Abzeichen „Entwurf“; für alle anderen fehlen sie ganz). */
  draftTaskIds?: string[];
  /** Level, die die Lehrkraft abgewählt hat: Für Kinder fehlen sie, Lehrkräfte sehen sie mit Hinweis. */
  abgewaehlt?: string[];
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

/**
 * Level, die ein Trainingsplan mit Kurs-Einträgen öffnet: Pläne, die einer Klasse des Kindes freigegeben sind, und Pläne, die es als
 * Hausaufgabe hat (Momentaufnahme). Wer einen Plan verteilt, muss den Kurs nicht noch einmal freigeben; mit dem Plan endet die Freigabe.
 */
function planLevel(db: Db, userId: string): Set<string> {
  const rows = all<{ data_json: string }>(
    db,
    `SELECT p.data_json FROM sheet_classes sc
       JOIN memberships m ON m.class_id = sc.class_id AND m.user_id = ? AND m.role = 'student'
       JOIN practice_sheets p ON p.id = sc.sheet_id
      WHERE p.data_json LIKE '%"kurs":%'
     UNION ALL
     SELECT g.data_json FROM assignment_groups g
       JOIN memberships m ON m.class_id = g.class_id AND m.user_id = ? AND m.role = 'student'
      WHERE g.kind = 'plan' AND g.data_json LIKE '%"kurs":%' AND ${groupVisibleSql("g", "m.user_id")}`,
    userId, userId,
  );
  const ids = new Set<string>();
  for (const row of rows) {
    let sections: SheetSection[] = [];
    try { sections = (JSON.parse(row.data_json) as { sections?: SheetSection[] }).sections ?? []; } catch { /* kaputter Plan: öffnet nichts */ }
    for (const section of sections) for (const item of section.items) if (item.kurs) for (const id of zielLevel(item.kurs)) ids.add(id);
  }
  return ids;
}

/** Freigegebene Level eines Kindes aus den Freigaben seiner Klassen (Klassen-weit oder nur für das Kind) und aus seinen Trainingsplänen. */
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
  for (const id of planLevel(db, userId)) taskIds.add(id);
  return COURSE_TASKS.filter((task) => taskIds.has(task.id) || (task.chapterId !== undefined && chapterIds.has(task.chapterId)) || courses.has(courseIdOf(task)));
}

/** Level, die ein Konto sehen darf (freigegeben, ohne Pflichtfolge): Lehrkraft und Demo alles, sonst Voreinstellung „offen“ oder die Freigaben der Klassen. */
export function releasedTaskIdsFor(db: Db, config: Pick<Config, "coursesOpenByDefault" | "demoMode">, user: Pick<UserRow, "id" | "role" | "origin">): Set<string> {
  const drafts = seesCourseDrafts(config, user) ? new Set<string>() : draftTaskIds(db);
  const tasks = user.role === "teacher" || config.demoMode || user.origin === "demo" || coursesOpenByDefault(db, config) ? COURSE_TASKS : releasedTasks(db, user.id);
  const aus = user.role === "teacher" ? new Set<string>() : abgewaehlteLevel(db, user);
  return new Set(tasks.filter((task) => !drafts.has(task.id) && !aus.has(task.id)).map((task) => task.id));
}

/** Kurse mit freiem Labor, die dem Kind offen stehen: Freischaltung einer seiner Klassen (course_labs) und Kurs sichtbar. */
export function labCoursesOf(db: Db, userId: string, visibleCourseIds: readonly string[]): string[] {
  const lab = labCourseIds();
  if (lab.size === 0) return [];
  ensureCourseLabsTable(db);
  const rows = all<{ course_id: string }>(
    db,
    `SELECT DISTINCT l.course_id FROM course_labs l JOIN memberships m ON m.class_id = l.class_id AND m.user_id = ? AND m.role = 'student'`,
    userId,
  );
  const visible = new Set(visibleCourseIds);
  return rows.map((row) => row.course_id).filter((id) => lab.has(id) && visible.has(id));
}

export function courseAccess(db: Db, config: Pick<Config, "coursesOpenByDefault" | "demoMode">, user: Pick<UserRow, "id" | "role" | "origin">): CourseAccess {
  const everything = user.role === "teacher" ? "teacher" : config.demoMode || user.origin === "demo" ? "demo" : null;
  const ids = (tasks: readonly CourseTask[]) => tasks.map((task) => task.id);
  const summary = (released: readonly CourseTask[]) => ({
    visibleChapterIds: [...new Set(released.map((task) => task.chapterId).filter((id): id is string => Boolean(id)))],
    visibleCourseIds: [...new Set(released.map(courseIdOf))],
  });
  const allDrafts = draftTaskIds(db);
  const seesDrafts = seesCourseDrafts(config, user);
  // Entwürfe: für Admins mit Abzeichen, für alle anderen gar nicht da
  const available = seesDrafts || allDrafts.size === 0 ? COURSE_TASKS : COURSE_TASKS.filter((task) => !allDrafts.has(task.id));
  const aus = abgewaehlteLevel(db, user);
  // auch im Demo-Modus und bei „alles offen“; Lehrkräfte sind in keiner Klasse Kind und bekommen nichts Festes
  const settings = settingsOfStudent(db, user.id);
  const info = { ...(Object.keys(settings).length > 0 ? { settings } : {}), ...(seesDrafts && allDrafts.size > 0 ? { draftTaskIds: [...allDrafts] } : {}), ...(aus.size > 0 ? { abgewaehlt: [...aus] } : {}) };
  if (everything) {
    const offen = user.role === "teacher" ? available : available.filter((task) => !aus.has(task.id));
    const locked: CourseAccess["locked"] = Object.fromEntries(available.filter((task) => !offen.includes(task)).map((task) => [task.id, "not_released" as const]));
    return { mode: "all", openBy: everything, releasedTaskIds: ids(offen), unlockedTaskIds: ids(offen), ...summary(offen), openLabCourseIds: [...labCourseIds()], locked, ...info };
  }
  const openByDefault = coursesOpenByDefault(db, config);
  const released = (openByDefault ? [...COURSE_TASKS] : releasedTasks(db, user.id)).filter((task) => !allDrafts.has(task.id) && !aus.has(task.id));
  const progress = progressRows(db, user.id);
  const context = { studentId: user.id };
  const releasedIds = new Set(ids(released));
  const locked: CourseAccess["locked"] = {};
  const unlocked: string[] = [];
  for (const task of available) {
    if (!releasedIds.has(task.id)) locked[task.id] = "not_released";
    // Die Pflichtfolge gilt nur unter den freigegebenen Leveln.
    else if (!catalog.unlocked || catalog.unlocked(task.id, progress, context, released)) unlocked.push(task.id);
    else locked[task.id] = "sequence";
  }
  const visible = summary(released);
  return {
    mode: "released",
    ...(openByDefault ? { openBy: "default" as const } : {}),
    releasedTaskIds: ids(released),
    unlockedTaskIds: unlocked,
    ...visible,
    openLabCourseIds: openByDefault ? [...labCourseIds()] : labCoursesOf(db, user.id, visible.visibleCourseIds),
    locked,
    ...info,
  };
}
