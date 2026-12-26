// Kurse – Freigaben (Tabelle course_releases): lesen, freigeben, zurücknehmen.
//
// Eine Zeile = ein Kurs, ein Kapitel oder ein Level für die ganze Klasse (student_id NULL) oder nur für ein Kind.
// Zurücknehmen schneidet bei Bedarf aus einer breiteren Zeile heraus: wer ein Kapitel aus einem freigegebenen Kurs
// zurücknimmt, behält die übrigen Kapitel (die Kurs-Zeile wird zu Kapitel-Zeilen).

import type { Config } from "@app/server/config.ts";
import { all, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { requireAssignAccess } from "@app/server/access.ts";
import { abgewaehltInKlasse, COURSE_TASKS, labCourseIds, CHAPTER_IDS, COURSE_IDS, TASK_IDS, coursesOpenByDefault, courseIdOf, draftTaskIds, type ReleaseScope } from "./course-access.ts";
import { ensureCourseLabsTable } from "./course-schema.ts";
import { hasCourseSettings, settingsOfClass } from "./course-settings.ts";
import { CHAPTERS_OF_COURSE, MAX_RELEASE_KIDS, MAX_RELEASE_TARGETS, TASKS_OF_CHAPTER, requireDabei, requireMemberKid, tasksOfTarget } from "./course-teacher-catalog.ts";
import { releasedByRows, type ClassCourseReleases, type CourseReleaseRow, type LabResult, type ReleaseResult } from "../src/shared/course-teacher.ts";

function parseRequest(db: Db, classId: string, raw: Record<string, unknown>): { scope: ReleaseScope; targetIds: string[]; studentIds: string[] | null } {
  const scope = raw.scope;
  if (scope !== "course" && scope !== "chapter" && scope !== "task") throw new HttpError(400, "scope muss course, chapter oder task sein.");
  if (!Array.isArray(raw.targetIds) || raw.targetIds.length === 0 || raw.targetIds.length > MAX_RELEASE_TARGETS || !raw.targetIds.every((id) => typeof id === "string")) {
    throw new HttpError(400, `targetIds muss eine Liste mit 1 bis ${MAX_RELEASE_TARGETS} Einträgen sein.`);
  }
  const known = scope === "course" ? new Set(COURSE_IDS) : scope === "chapter" ? CHAPTER_IDS : TASK_IDS;
  const targetIds = [...new Set(raw.targetIds as string[])];
  for (const id of targetIds) if (!known.has(id)) throw new HttpError(400, `Unbekannt: „${id.slice(0, 80)}“.`);
  // Entwürfe (Kurs oder Kurskapitel noch nicht veröffentlicht) lassen sich nicht freigeben, auch nicht von Admins
  const drafts = draftTaskIds(db);
  if (drafts.size > 0) for (const id of targetIds) {
    const tasks = tasksOfTarget(scope, id);
    if (scope === "course" ? tasks.length > 0 && tasks.every((task) => drafts.has(task)) : tasks.some((task) => drafts.has(task))) {
      throw new HttpError(409, "Das ist noch ein Entwurf. Freigeben geht erst nach dem Veröffentlichen.", { code: "draft" });
    }
  }
  let studentIds: string[] | null = null;
  if (raw.studentIds !== undefined && raw.studentIds !== null) {
    if (!Array.isArray(raw.studentIds) || !raw.studentIds.every((id) => typeof id === "string")) throw new HttpError(400, "studentIds muss eine Liste von Kindern sein.");
    if (raw.studentIds.length > 0) {
      studentIds = [...new Set(raw.studentIds as string[])];
      if (studentIds.length > MAX_RELEASE_KIDS) throw new HttpError(400, `Höchstens ${MAX_RELEASE_KIDS} Kinder.`);
      for (const id of studentIds) requireMemberKid(db, classId, id);
    }
  }
  return { scope, targetIds, studentIds };
}

// ---------------------------------------------------------------------------
// Freigaben lesen und ändern

interface RawRelease { scope: ReleaseScope; target_id: string; student_id: string | null; created_at: string }

export function listReleases(db: Db, classId: string): CourseReleaseRow[] {
  return all<RawRelease>(db, "SELECT scope, target_id, student_id, created_at FROM course_releases WHERE class_id = ? ORDER BY created_at, scope, target_id", classId)
    .map((row) => ({ scope: row.scope, targetId: row.target_id, studentId: row.student_id, createdAt: row.created_at }));
}

export function classReleases(db: Db, config: Pick<Config, "coursesOpenByDefault" | "demoMode">, classId: string): ClassCourseReleases {
  const students = all<{ id: string; name: string }>(db, `SELECT u.id, u.name FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE`, classId);
  return { openByDefault: coursesOpenByDefault(db, config), demo: config.demoMode, releases: listReleases(db, classId), students, abgewaehlt: [...abgewaehltInKlasse(db, classId)], ...(labCourseIds().size > 0 ? labInfo(db, classId) : {}), ...(hasCourseSettings() ? { settings: settingsOfClass(db, classId) } : {}) };
}

// ---------------------------------------------------------------------------
// Freies Experimentieren (Labor): je Kurs für die ganze Klasse

/** Labor-Kurse des Katalogs und die davon für die Klasse freigeschalteten (`labs`). Ohne labCourses im Katalog: leer. */
export function labInfo(db: Db, classId: string): { labCourses: string[]; labs: string[] } {
  const available = labCourseIds();
  if (available.size === 0) return { labCourses: [], labs: [] };
  ensureCourseLabsTable(db);
  const on = all<{ course_id: string }>(db, "SELECT course_id FROM course_labs WHERE class_id = ? ORDER BY course_id", classId).map((row) => row.course_id);
  return { labCourses: COURSE_IDS.filter((id) => available.has(id)), labs: on.filter((id) => available.has(id)) };
}

/** Labor eines Kurses für die Klasse an- oder ausschalten (Bearbeiten-Recht wie beim Freigeben). Gibt den neuen Stand zurück. */
export function setLab(db: Db, user: UserRow, classId: string, raw: Record<string, unknown>, on: boolean): LabResult {
  const courseId = raw.courseId;
  if (typeof courseId !== "string" || !(labCourseIds().has(courseId) && COURSE_IDS.includes(courseId))) throw new HttpError(400, "Für diesen Kurs gibt es kein freies Experimentieren.");
  ensureCourseLabsTable(db);
  transaction(db, () => {
    requireAssignAccess(db, classId, user);
    if (on) run(db, "INSERT OR IGNORE INTO course_labs (class_id, course_id, created_by, created_at) VALUES (?, ?, ?, ?)", classId, courseId, user.id, nowIso());
    else run(db, "DELETE FROM course_labs WHERE class_id = ? AND course_id = ?", classId, courseId);
  });
  return labInfo(db, classId);
}

const insertRow = (db: Db, classId: string, userId: string, scope: ReleaseScope, targetId: string, studentId: string | null, at: string) =>
  run(db, "INSERT OR IGNORE INTO course_releases (class_id, scope, target_id, student_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)", classId, scope, targetId, studentId, userId, at);

/** Gilt eine Zeile (`outer`) für alle Level einer anderen (`inner`)? Dann ist `inner` überflüssig. */
function rowCoversRow(outer: { scope: ReleaseScope; target: string }, inner: { scope: ReleaseScope; target: string }): boolean {
  if (outer.scope === inner.scope) return outer.target === inner.target;
  const innerTasks = tasksOfTarget(inner.scope, inner.target);
  const outerTasks = new Set(tasksOfTarget(outer.scope, outer.target));
  return innerTasks.length > 0 && innerTasks.every((id) => outerTasks.has(id));
}

/** Level freigeben (Klasse oder Kinder). Gibt die Zahl neuer Zeilen zurück. */
export function releaseRows(db: Db, user: UserRow, classId: string, scope: ReleaseScope, targetIds: readonly string[], studentIds: readonly string[] | null): number {
  const at = nowIso();
  let changed = 0;
  const audiences: (string | null)[] = studentIds ? [...studentIds] : [null];
  for (const studentId of audiences) {
    const existing = all<RawRelease>(db, "SELECT scope, target_id, student_id, created_at FROM course_releases WHERE class_id = ? AND ifnull(student_id, '') = ?", classId, studentId ?? "");
    for (const targetId of targetIds) {
      // schon durch eine breitere (oder gleiche) Zeile für dieselbe Zielgruppe – bei einem Kind auch durch die Klasse – frei
      const coveredBy = (rows: readonly RawRelease[]) => rows.some((row) => rowCoversRow({ scope: row.scope, target: row.target_id }, { scope, target: targetId }));
      const classRows = studentId ? all<RawRelease>(db, "SELECT scope, target_id, student_id, created_at FROM course_releases WHERE class_id = ? AND student_id IS NULL", classId) : existing;
      if (coveredBy(existing) || coveredBy(classRows)) continue;
      // engere Zeilen derselben Zielgruppe, die nun überflüssig sind, fallen weg
      for (const row of existing) {
        if (row.scope !== scope && rowCoversRow({ scope, target: targetId }, { scope: row.scope, target: row.target_id })) {
          run(db, "DELETE FROM course_releases WHERE class_id = ? AND scope = ? AND target_id = ? AND ifnull(student_id, '') = ?", classId, row.scope, row.target_id, studentId ?? "");
        }
      }
      insertRow(db, classId, user.id, scope, targetId, studentId, at);
      changed++;
    }
  }
  return changed;
}

/** Aus einer Zeile die Level `removed` herausnehmen: bleibt etwas übrig, ersetzen engere Zeilen (Kapitel bzw. Level) die breite. */
function carveOut(db: Db, classId: string, userId: string, row: RawRelease, removed: ReadonlySet<string>, at: string): number {
  const covered = tasksOfTarget(row.scope, row.target_id);
  if (!covered.some((id) => removed.has(id))) return 0;
  run(db, "DELETE FROM course_releases WHERE class_id = ? AND scope = ? AND target_id = ? AND ifnull(student_id, '') = ?", classId, row.scope, row.target_id, row.student_id ?? "");
  const rest = covered.filter((id) => !removed.has(id));
  if (rest.length === 0) return 1;
  const restSet = new Set(rest);
  if (row.scope === "course") {
    for (const chapterId of CHAPTERS_OF_COURSE.get(row.target_id) ?? []) {
      const tasks = TASKS_OF_CHAPTER.get(chapterId) ?? [];
      if (tasks.length && tasks.every((id) => restSet.has(id))) insertRow(db, classId, userId, "chapter", chapterId, row.student_id, at);
      else for (const id of tasks) if (restSet.has(id)) insertRow(db, classId, userId, "task", id, row.student_id, at);
    }
    // Level des Kurses ohne Kapitel (gibt es nicht, aber sicher ist sicher)
    const inChapters = new Set((CHAPTERS_OF_COURSE.get(row.target_id) ?? []).flatMap((id) => TASKS_OF_CHAPTER.get(id) ?? []));
    for (const id of rest) if (!inChapters.has(id)) insertRow(db, classId, userId, "task", id, row.student_id, at);
  } else {
    for (const id of rest) insertRow(db, classId, userId, "task", id, row.student_id, at);
  }
  return 1;
}

/**
 * Freigabe zurücknehmen. Ohne Kinder: für die ganze Klasse – Klassen-Zeilen und die Zeilen einzelner Kinder zu diesen Leveln
 * fallen weg. Mit Kindern: nur deren eigene Zeilen (was die Klasse insgesamt freigibt, bleibt). Gibt die Zahl geänderter Zeilen zurück.
 */
export function revokeRows(db: Db, user: UserRow, classId: string, scope: ReleaseScope, targetIds: readonly string[], studentIds: readonly string[] | null): number {
  const removed = new Set(targetIds.flatMap((id) => tasksOfTarget(scope, id)));
  const at = nowIso();
  const rows = all<RawRelease>(db, "SELECT scope, target_id, student_id, created_at FROM course_releases WHERE class_id = ?", classId)
    .filter((row) => (studentIds ? row.student_id !== null && studentIds.includes(row.student_id) : true));
  let changed = 0;
  for (const row of rows) changed += carveOut(db, classId, user.id, row, removed, at);
  return changed;
}

/** Level für die Empfänger freigeben, falls sie es noch nicht sind (Hausaufgabe öffnet ihre Level). Gibt die Zahl neuer Level-Zeilen zurück. */
export function ensureReleased(db: Db, user: UserRow, classId: string, taskIds: readonly string[], studentIds: readonly string[] | null): number {
  const rows = listReleases(db, classId);
  const { classWide, byStudent } = releasedByRows(COURSE_TASKS.map((task) => ({ id: task.id, chapterId: task.chapterId, course: courseIdOf(task) })), rows);
  let changed = 0;
  const at = nowIso();
  if (!studentIds) {
    for (const id of taskIds) if (!classWide.has(id)) { insertRow(db, classId, user.id, "task", id, null, at); changed++; }
  } else {
    for (const studentId of studentIds) {
      const own = byStudent.get(studentId);
      for (const id of taskIds) if (!classWide.has(id) && !own?.has(id)) { insertRow(db, classId, user.id, "task", id, studentId, at); changed++; }
    }
  }
  return changed;
}

export function applyRelease(db: Db, user: UserRow, classId: string, raw: Record<string, unknown>, mode: "release" | "revoke"): ReleaseResult {
  const request = parseRequest(db, classId, raw);
  const changed = transaction(db, () => {
    requireAssignAccess(db, classId, user);
    if (mode === "release" && request.scope === "task") requireDabei(db, classId, request.targetIds);
    return mode === "release"
      ? releaseRows(db, user, classId, request.scope, request.targetIds, request.studentIds)
      : revokeRows(db, user, classId, request.scope, request.targetIds, request.studentIds);
  });
  return { changed, releases: listReleases(db, classId) };
}

