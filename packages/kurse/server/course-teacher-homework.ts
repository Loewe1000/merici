// Hausaufgabe aus Kurs-Leveln (Tabellen course_homework, course_homework_recipients, Schema 3).
//
// Eine Hausaufgabe ist eine Liste von Level-IDs mit optionalem Termin und Empfängern wie bei Übungs-Hausaufgaben: ganze Klasse
// oder einzelne Kinder (Teilverteilung). Erledigt heißt: ALLE Level gelöst (course_progress.completed_at, Fassung des
// Levels passt). Stand je Kind: pünktlich · verspätet (letztes Level nach dem Termin gelöst) · versäumt (Termin vorbei,
// nicht alles gelöst) · angefangen · offen – siehe src/shared/course-stand.ts. Die Hausaufgabe gibt ihre Level für die
// Empfänger frei (ensureReleased), die Pflichtfolge der Level gilt weiter.

import type { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { classAccess, mayChangeOwn, requireAssignAccess, requireClassAccess } from "@app/server/access.ts";
import { abgewaehltInKlasse, courseAccess, TASK_IDS } from "./course-access.ts";
import { CHAPTER_BY_ID, TASK_BY_ID, requireDabei, requireMemberKid, requireTeacher, requireUser, MAX_RELEASE_KIDS } from "./course-teacher-catalog.ts";
import { ensureReleased } from "./course-teacher-release.ts";
import { homeworkState, type HomeworkState } from "../src/shared/course-stand.ts";
import type { CourseHomework, CourseHomeworkKid, CourseHomeworkResult, StudentCourseHomework } from "../src/shared/course-teacher.ts";

export const MAX_HOMEWORK_TASKS = 40;
const STATES: readonly HomeworkState[] = ["ontime", "late", "missed", "started", "open"];

interface HomeworkRow {
  id: string; class_id: string; title: string; task_ids_json: string; due_date: string | null; note: string | null;
  audience: "class" | "students"; created_by: string | null; created_at: string;
}

const localDay = (iso: string): string => new Date(iso).toLocaleDateString("sv-SE");
const todayOf = (value?: string | null): string => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date().toLocaleDateString("sv-SE"));

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
function dueOf(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (!isIsoDate(value)) throw new HttpError(400, "Das Fälligkeitsdatum muss im Format JJJJ-MM-TT sein.");
  return value;
}
function noteOf(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.length > 500) throw new HttpError(400, "Der Hinweis darf höchstens 500 Zeichen haben.");
  return value.trim() || null;
}

const taskIdsOf = (row: Pick<HomeworkRow, "task_ids_json">): string[] => {
  try {
    const list = JSON.parse(row.task_ids_json) as unknown;
    return Array.isArray(list) ? list.filter((id): id is string => typeof id === "string") : [];
  } catch { return []; }
};
/** Level der Hausaufgabe, die in der Klasse dabei sind. Leer: Inzwischen ist alles abgewählt, für die Kinder gibt es sie nicht mehr. */
export const hausaufgabenLevel = (db: Db, row: Pick<HomeworkRow, "class_id" | "task_ids_json">): string[] => {
  const aus = abgewaehltInKlasse(db, row.class_id);
  return taskIdsOf(row).filter((id) => !aus.has(id));
};

/** Titel, wenn die Lehrkraft keinen vergibt: ein Level → sein Titel; mehrere → „Kapitel …: n Level“ bzw. „n Level“ */
export function defaultTitle(taskIds: readonly string[]): string {
  const tasks = taskIds.map((id) => TASK_BY_ID.get(id)).filter((task): task is NonNullable<typeof task> => !!task);
  if (tasks.length === 1) return tasks[0]!.title;
  const chapters = [...new Set(tasks.map((task) => task.chapterId))];
  const chapter = chapters.length === 1 && chapters[0] ? CHAPTER_BY_ID.get(chapters[0]) : undefined;
  return chapter ? `${chapter.title}: ${tasks.length} Level` : `${tasks.length} Level`;
}

// ---------------------------------------------------------------------------
// Stand der Kinder

interface KidTaskStand { solved: boolean; solvedAt: string | null; started: boolean }

/** Stand der Kinder zu den Leveln: gelöst (aktuelle Fassung) und angefangen (Abgabe oder Entwurf der aktuellen Fassung) */
export function kidTaskStands(db: Db, kidIds: readonly string[], taskIds: readonly string[]): Map<string, Map<string, KidTaskStand>> {
  const out = new Map<string, Map<string, KidTaskStand>>();
  if (!kidIds.length || !taskIds.length) return out;
  const wanted = new Set(taskIds);
  const marks = kidIds.map(() => "?").join(", ");
  const own = (kid: string) => out.get(kid) ?? out.set(kid, new Map()).get(kid)!;
  for (const row of all<{ user_id: string; task_id: string; version: number; completed_at: string | null; attempts: number }>(db, `SELECT user_id, task_id, version, completed_at, attempts FROM course_progress WHERE user_id IN (${marks})`, ...kidIds)) {
    if (!wanted.has(row.task_id) || row.version !== (TASK_BY_ID.get(row.task_id)?.version ?? 1)) continue;
    own(row.user_id).set(row.task_id, { solved: row.completed_at !== null, solvedAt: row.completed_at, started: row.attempts > 0 });
  }
  for (const row of all<{ user_id: string; task_id: string; version: number }>(db, `SELECT user_id, task_id, version FROM course_drafts WHERE user_id IN (${marks})`, ...kidIds)) {
    if (!wanted.has(row.task_id) || row.version !== (TASK_BY_ID.get(row.task_id)?.version ?? 1)) continue;
    const map = own(row.user_id);
    const entry = map.get(row.task_id);
    map.set(row.task_id, entry ? { ...entry, started: true } : { solved: false, solvedAt: null, started: true });
  }
  return out;
}

function kidState(stands: Map<string, KidTaskStand> | undefined, taskIds: readonly string[], dueDate: string | null, today: string): { state: HomeworkState; solved: number; started: boolean; doneAt: string | null } {
  const solvedAts = taskIds.map((id) => stands?.get(id)).filter((entry): entry is KidTaskStand => !!entry?.solved).map((entry) => entry.solvedAt ?? "");
  const solved = solvedAts.length;
  const started = taskIds.some((id) => stands?.get(id)?.started);
  const doneAt = solved >= taskIds.length && solved > 0 ? solvedAts.reduce((a, b) => (a > b ? a : b)) : null;
  return { state: homeworkState({ total: taskIds.length, solved, started, doneDay: doneAt ? localDay(doneAt) : null, dueDate, today }), solved, started, doneAt };
}

/** Empfänger einer Hausaufgabe: Mitglieder der Klasse (Klasse) bzw. die gewählten Kinder, die noch Mitglied sind */
export function homeworkRecipients(db: Db, row: Pick<HomeworkRow, "id" | "class_id" | "audience">): { id: string; name: string; hasLoggedIn: boolean }[] {
  const base = `SELECT u.id, u.name, u.has_logged_in FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student'`;
  const rows = row.audience === "class"
    ? all<{ id: string; name: string; has_logged_in: number }>(db, `${base} ORDER BY u.name COLLATE NOCASE`, row.class_id)
    : all<{ id: string; name: string; has_logged_in: number }>(db, `${base} AND u.id IN (SELECT user_id FROM course_homework_recipients WHERE homework_id = ?) ORDER BY u.name COLLATE NOCASE`, row.class_id, row.id);
  return rows.map((kid) => ({ id: kid.id, name: kid.name, hasLoggedIn: kid.has_logged_in === 1 }));
}

function toView(db: Db, row: HomeworkRow, today: string, className?: string): CourseHomework {
  const dabei = hausaufgabenLevel(db, row), abgewaehlt = !dabei.length && taskIdsOf(row).length > 0, taskIds = abgewaehlt ? taskIdsOf(row) : dabei;
  const kidsList = homeworkRecipients(db, row);
  const stands = kidTaskStands(db, kidsList.map((kid) => kid.id), taskIds);
  const counts = Object.fromEntries(STATES.map((state) => [state, 0])) as Record<HomeworkState, number>;
  const kids: CourseHomeworkKid[] = kidsList.map((kid) => {
    const result = kidState(stands.get(kid.id), taskIds, abgewaehlt ? null : row.due_date, today); // abgewählt: niemand hat sie versäumt
    counts[result.state]++;
    return { id: kid.id, name: kid.name, ...result };
  });
  return {
    id: row.id, classId: row.class_id, ...(className ? { className } : {}), title: row.title, taskIds,
    tasks: taskIds.map((id) => {
      const task = TASK_BY_ID.get(id);
      return task ? { id, title: task.title, ...(task.chapterId ? { chapterTitle: CHAPTER_BY_ID.get(task.chapterId)?.title } : {}) } : { id, title: id, missing: true };
    }),
    dueDate: row.due_date, note: row.note, audience: row.audience, createdAt: row.created_at,
    studentCount: kidsList.length, ...(row.audience === "students" ? { recipients: kidsList.map((kid) => kid.id) } : {}),
    kids, counts, ...(abgewaehlt ? { abgewaehlt } : {}),
  };
}

export function classCourseHomework(db: Db, classId: string, today: string): CourseHomework[] {
  return all<HomeworkRow>(db, "SELECT * FROM course_homework WHERE class_id = ? ORDER BY due_date IS NULL, due_date, created_at DESC", classId).map((row) => toView(db, row, today));
}

// ---------------------------------------------------------------------------
// Anlegen, ändern, löschen

function setRecipients(db: Db, homeworkId: string, classId: string, studentIds: string[], userId: string) {
  run(db, "DELETE FROM course_homework_recipients WHERE homework_id = ?", homeworkId);
  const at = nowIso();
  for (const id of studentIds) run(db, "INSERT INTO course_homework_recipients (homework_id, user_id, created_at) VALUES (?, ?, ?)", homeworkId, id, at);
  void classId; void userId;
}

function kidIdsOf(db: Db, classId: string, raw: unknown): string[] | null {
  if (raw === undefined || raw === null) return null;
  if (!Array.isArray(raw) || !raw.every((id) => typeof id === "string" && id.length > 0 && id.length <= 200)) throw new HttpError(400, "studentIds muss eine Liste von Kindern sein.");
  const ids = [...new Set(raw as string[])];
  if (ids.length === 0) return null;
  if (ids.length > MAX_RELEASE_KIDS) throw new HttpError(400, `Höchstens ${MAX_RELEASE_KIDS} Kinder.`);
  for (const id of ids) requireMemberKid(db, classId, id);
  return ids;
}

export function createCourseHomework(db: Db, user: UserRow, raw: Record<string, unknown>, today: string): CourseHomeworkResult {
  const classId = typeof raw.classId === "string" ? raw.classId : "";
  if (!classId) throw new HttpError(400, "classId fehlt.");
  if (!Array.isArray(raw.taskIds) || raw.taskIds.length === 0 || raw.taskIds.length > MAX_HOMEWORK_TASKS || !raw.taskIds.every((id) => typeof id === "string")) {
    throw new HttpError(400, `taskIds muss eine Liste mit 1 bis ${MAX_HOMEWORK_TASKS} Leveln sein.`);
  }
  const taskIds = [...new Set(raw.taskIds as string[])];
  for (const id of taskIds) if (!TASK_IDS.has(id)) throw new HttpError(400, `Unbekanntes Level: „${id.slice(0, 80)}“.`);
  const dueDate = dueOf(raw.dueDate);
  const note = noteOf(raw.note);
  const titleRaw = typeof raw.title === "string" ? raw.title.replace(/\s+/g, " ").trim() : "";
  if (titleRaw.length > 120) throw new HttpError(400, "Titel: höchstens 120 Zeichen.");
  const title = titleRaw || defaultTitle(taskIds);
  const id = newId();
  let released = 0;
  transaction(db, () => {
    requireAssignAccess(db, classId, user);
    requireDabei(db, classId, taskIds);
    const studentIds = kidIdsOf(db, classId, raw.studentIds);
    run(db, "INSERT INTO course_homework (id, class_id, title, task_ids_json, due_date, note, audience, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, classId, title, JSON.stringify(taskIds), dueDate, note, studentIds ? "students" : "class", user.id, nowIso());
    if (studentIds) setRecipients(db, id, classId, studentIds, user.id);
    released = ensureReleased(db, user, classId, taskIds, studentIds);
  });
  const row = get<HomeworkRow>(db, "SELECT * FROM course_homework WHERE id = ?", id)!;
  return { homework: toView(db, row, today), released };
}

function ownHomework(db: Db, user: UserRow, id: string, need: "view" | "edit"): HomeworkRow {
  const row = get<HomeworkRow>(db, "SELECT * FROM course_homework WHERE id = ?", id);
  if (!row) throw new HttpError(404, "Diese Hausaufgabe gibt es nicht.");
  requireClassAccess(db, row.class_id, user, need);
  return row;
}

export function updateCourseHomework(db: Db, user: UserRow, id: string, raw: Record<string, unknown>, today: string): CourseHomework {
  const row = ownHomework(db, user, id, "edit");
  const info = classAccess(db, row.class_id, user);
  if (!mayChangeOwn(info.access, row.created_by, user.id)) throw new HttpError(403, "Diese Hausaufgabe darf nur die betreuende Lehrkraft (oder wer sie gestellt hat) ändern.");
  transaction(db, () => {
    if ("dueDate" in raw) run(db, "UPDATE course_homework SET due_date = ? WHERE id = ?", dueOf(raw.dueDate), id);
    if ("note" in raw) run(db, "UPDATE course_homework SET note = ? WHERE id = ?", noteOf(raw.note), id);
    if ("title" in raw) {
      const title = typeof raw.title === "string" ? raw.title.replace(/\s+/g, " ").trim() : "";
      if (title.length < 1 || title.length > 120) throw new HttpError(400, "Titel: bitte 1–120 Zeichen.");
      run(db, "UPDATE course_homework SET title = ? WHERE id = ?", title, id);
    }
    if ("studentIds" in raw) {
      const studentIds = kidIdsOf(db, row.class_id, raw.studentIds);
      run(db, "UPDATE course_homework SET audience = ? WHERE id = ?", studentIds ? "students" : "class", id);
      setRecipients(db, id, row.class_id, studentIds ?? [], user.id);
      ensureReleased(db, user, row.class_id, taskIdsOf(row), studentIds);
    }
  });
  return toView(db, get<HomeworkRow>(db, "SELECT * FROM course_homework WHERE id = ?", id)!, today);
}

export function deleteCourseHomework(db: Db, user: UserRow, id: string) {
  const row = ownHomework(db, user, id, "edit");
  const info = classAccess(db, row.class_id, user);
  if (!mayChangeOwn(info.access, row.created_by, user.id)) throw new HttpError(403, "Diese Hausaufgabe darf nur die betreuende Lehrkraft (oder wer sie gestellt hat) löschen.");
  run(db, "DELETE FROM course_homework WHERE id = ?", id);
}

// ---------------------------------------------------------------------------
// Kind

/** Hausaufgaben eines Kindes (Klassenmitglied und Empfänger). Erledigte verschwinden 30 Tage nach dem Erledigen. */
export function studentCourseHomework(db: Db, config: Config, user: UserRow, today: string): StudentCourseHomework[] {
  const rows = all<HomeworkRow & { teacher_name: string | null }>(
    db,
    `SELECT h.*, t.name AS teacher_name FROM course_homework h
       JOIN memberships m ON m.class_id = h.class_id AND m.user_id = ? AND m.role = 'student'
       LEFT JOIN users t ON t.id = h.created_by
      WHERE h.audience = 'class' OR EXISTS (SELECT 1 FROM course_homework_recipients r WHERE r.homework_id = h.id AND r.user_id = ?)
      ORDER BY h.due_date IS NULL, h.due_date, h.created_at DESC`,
    user.id, user.id,
  );
  if (!rows.length) return [];
  const taskIds = [...new Set(rows.flatMap(taskIdsOf))];
  const stands = kidTaskStands(db, [user.id], taskIds).get(user.id);
  const access = courseAccess(db, config, user);
  const open = new Set(access.unlockedTaskIds);
  const out: StudentCourseHomework[] = [];
  const cutoff = new Date(`${today}T12:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  const cutoffDay = cutoff.toISOString().slice(0, 10);
  for (const row of rows) {
    const ids = hausaufgabenLevel(db, row).filter((id) => TASK_BY_ID.has(id));
    if (!ids.length) continue; // auch ganz abgewählt: für das Kind keine Hausaufgabe mehr
    const result = kidState(stands, ids, row.due_date, today);
    if ((result.state === "ontime" || result.state === "late") && result.doneAt && localDay(result.doneAt) < cutoffDay) continue;
    const next = ids.find((id) => !stands?.get(id)?.solved && open.has(id)) ?? ids.find((id) => !stands?.get(id)?.solved) ?? null;
    out.push({
      id: row.id, title: row.title, dueDate: row.due_date, note: row.note, ...(row.teacher_name ? { teacherName: row.teacher_name } : {}),
      state: result.state, solved: result.solved, total: ids.length, nextTaskId: next,
      tasks: ids.map((id) => ({ id, title: TASK_BY_ID.get(id)!.title, solved: !!stands?.get(id)?.solved, released: open.has(id) })),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Routen

export function courseHomeworkRoutes(app: Hono<AppEnv>, { db, config }: { db: Db; config: Config }) {
  const today = (c: { req: { query: (name: string) => string | undefined } }) => todayOf(c.req.query("today"));

  app.get("/classes/:id/course/homework", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(classCourseHomework(db, classId, today(c)));
  });
  app.post("/course/homework", async (c) => c.json(createCourseHomework(db, requireTeacher(c), await readJson(c), today(c)), 201));
  app.put("/course/homework/:id", async (c) => c.json(updateCourseHomework(db, requireTeacher(c), c.req.param("id"), await readJson(c), today(c))));
  app.delete("/course/homework/:id", (c) => {
    deleteCourseHomework(db, requireTeacher(c), c.req.param("id"));
    return c.json({ ok: true as const });
  });

  // Kind: eigene Level-Hausaufgaben (Startseite)
  app.get("/me/course-homework", (c) => {
    const user = requireUser(c);
    if (user.role !== "student") return c.json([] as StudentCourseHomework[]);
    return c.json(studentCourseHomework(db, config, user, today(c)));
  });
}
