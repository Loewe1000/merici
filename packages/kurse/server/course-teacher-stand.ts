// Lernstand „Kurse“ für die Lehrkraft: Matrix Kinder × Level einer Welt, Einzelansicht Kind × Level (Programm, Versuche,
// Welt-Seed) und die Zahlen für Übersicht/Dashboard (hängende Kinder, gelöste Level, letzte Aktivität).
//
// Regeln für gelöst / begonnen / hängt: src/shared/course-stand.ts (dort dokumentiert). Es zählt nur der Stand der aktuellen
// Fassung eines Levels. Die Lösung eines Levels verlässt den Server nicht (nur Programm und Versuche des Kindes). Die Einzelansicht für
// die Lehrkraft nennt die Frage mit Antwortmöglichkeiten, die richtige Option und die Wahl des Kindes (nur diese Lehrkraft-Route).

import type { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, type Db } from "@app/server/db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { hasProgressAnswerColumn } from "./course-schema.ts";
import { requireClassAccess } from "@app/server/access.ts";
import { abgewaehltInKlasse, COURSE_TASKS, courseIdOf, coursesOpenByDefault, releasedTaskIdsFor } from "./course-access.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import { CHAPTER_BY_ID, TASK_BY_ID, WORLDS, WORLD_BY_ID, WORLD_OF_TASK, liveWorlds, requireMemberKid, requireTeacher } from "./course-teacher-catalog.ts";
import { listReleases } from "./course-teacher-release.ts";
import { isRecent, isStuck, levelState, STUCK_RECENT_DAYS, type LevelState } from "../src/shared/course-stand.ts";
import {
  releasedByRows, type ClassCourseOverview, CourseAttemptDetail, CourseCell, CourseMatrix, CourseMatrixChapter, CourseMatrixStudent, CourseStuckKid, CourseStudentTaskDetail,
} from "../src/shared/course-teacher.ts";
import type { Scope } from "@schule/kern/server/dashboard.ts";

const DAY = 24 * 60 * 60 * 1000;
const versionOf = (taskId: string): number => TASK_BY_ID.get(taskId)?.version ?? 1;
const tipCountOf = (taskId: string): number => TASK_BY_ID.get(taskId)?.tips?.length ?? 3;
const parseJson = (text: string | null): unknown => { if (text === null) return null; try { return JSON.parse(text); } catch { return null; } };
const marks = (list: readonly unknown[]) => list.map(() => "?").join(", ");

interface ProgressRow { user_id: string; task_id: string; version: number; completed_at: string | null; attempts: number; hint_level_max: number; concept_ok: number | null; concept_answer?: number | null }
interface Kid { id: string; name: string; hasLoggedIn: boolean; origin: string | null }

function classKids(db: Db, classId: string): Kid[] {
  return all<{ id: string; name: string; has_logged_in: number; origin: string | null }>(
    db,
    `SELECT u.id, u.name, u.has_logged_in, u.origin FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE`,
    classId,
  ).map((row) => ({ id: row.id, name: row.name, hasLoggedIn: row.has_logged_in === 1, origin: row.origin }));
}

/** Stand der Kinder: Fortschritt, Entwürfe und letzte Abgabe je Kind und Level (nur aktuelle Fassung) */
interface Stands {
  progress: Map<string, ProgressRow>;
  drafts: Map<string, string>;
  last: Map<string, string>;
}
const key = (userId: string, taskId: string) => `${userId}\u0000${taskId}`;
function loadStands(db: Db, kidIds: readonly string[]): Stands {
  const out: Stands = { progress: new Map(), drafts: new Map(), last: new Map() };
  if (!kidIds.length) return out;
  const ids = [...kidIds];
  for (const row of all<ProgressRow>(db, `SELECT user_id, task_id, version, completed_at, attempts, hint_level_max, concept_ok${hasProgressAnswerColumn(db) ? ", concept_answer" : ""} FROM course_progress WHERE user_id IN (${marks(ids)})`, ...ids)) {
    if (TASK_BY_ID.has(row.task_id) && row.version === versionOf(row.task_id)) out.progress.set(key(row.user_id, row.task_id), row);
  }
  for (const row of all<{ user_id: string; task_id: string; version: number; updated_at: string }>(db, `SELECT user_id, task_id, version, updated_at FROM course_drafts WHERE user_id IN (${marks(ids)})`, ...ids)) {
    if (TASK_BY_ID.has(row.task_id) && row.version === versionOf(row.task_id)) out.drafts.set(key(row.user_id, row.task_id), row.updated_at);
  }
  for (const row of all<{ user_id: string; task_id: string; last: string }>(db, `SELECT user_id, task_id, MAX(created_at) AS last FROM course_attempts WHERE user_id IN (${marks(ids)}) GROUP BY user_id, task_id`, ...ids)) {
    out.last.set(key(row.user_id, row.task_id), row.last);
  }
  return out;
}

function cellOf(stands: Stands, kidId: string, taskId: string): { state: LevelState; cell: CourseCell } {
  const progress = stands.progress.get(key(kidId, taskId));
  const draft = stands.drafts.get(key(kidId, taskId));
  const state = levelState({ completed: !!progress?.completed_at, attempts: progress?.attempts ?? 0, hintLevelMax: progress?.hint_level_max ?? 0, hasDraft: draft !== undefined, tipCount: tipCountOf(taskId) });
  const lastAt = stands.last.get(key(kidId, taskId)) ?? draft ?? null;
  return {
    state,
    cell: {
      s: state, attempts: progress?.attempts ?? 0, hint: progress?.hint_level_max ?? 0,
      concept: progress?.concept_ok === null || progress?.concept_ok === undefined ? null : progress.concept_ok === 1,
      ...(typeof progress?.concept_answer === "number" ? { answer: progress.concept_answer } : {}),
      solvedAt: progress?.completed_at ?? null, lastAt,
    },
  };
}

// ---------------------------------------------------------------------------
// Matrix

/** Fenster, in dem Abgaben für „womit arbeitet die Klasse gerade“ zählen */
const ACTIVE_DAYS = 14;

/**
 * Womit arbeitet die Klasse gerade? Das Kapitel (und seine Welt) mit den meisten verschiedenen Kindern, die in den
 * letzten 14 Tagen etwas abgegeben haben; bei Gleichstand mit den meisten Abgaben, dann mit der jüngsten.
 * Gab es in den 14 Tagen nichts, gilt die letzte Abgabe der letzten 60 Tage (sonst: nichts, die Oberfläche zeigt dann auch nichts).
 */
export function activeChapter(db: Db, kidIds: readonly string[], now: Date): { chapterId: string; worldId: string } | null {
  if (!kidIds.length) return null;
  const rows = (days: number) => all<{ user_id: string; task_id: string; created_at: string }>(
    db, `SELECT user_id, task_id, created_at FROM course_attempts WHERE user_id IN (${marks(kidIds)}) AND created_at >= ? ORDER BY created_at DESC`,
    ...kidIds, new Date(now.getTime() - days * DAY).toISOString(),
  ).filter((row) => TASK_BY_ID.get(row.task_id)?.chapterId);
  const recent = rows(ACTIVE_DAYS);
  if (recent.length) {
    const byChapter = new Map<string, { kids: Set<string>; attempts: number; last: string }>();
    for (const row of recent) {
      const chapterId = TASK_BY_ID.get(row.task_id)!.chapterId!;
      const entry = byChapter.get(chapterId) ?? { kids: new Set<string>(), attempts: 0, last: row.created_at };
      entry.kids.add(row.user_id);
      entry.attempts++;
      if (row.created_at > entry.last) entry.last = row.created_at;
      byChapter.set(chapterId, entry);
    }
    const best = [...byChapter.entries()].sort((a, b) => b[1].kids.size - a[1].kids.size || b[1].attempts - a[1].attempts || b[1].last.localeCompare(a[1].last))[0];
    const world = WORLD_OF_TASK.get(recent.find((row) => TASK_BY_ID.get(row.task_id)!.chapterId === best[0])!.task_id) ?? "garten";
    return { chapterId: best[0], worldId: world };
  }
  const older = rows(60)[0];
  if (!older) return null;
  return { chapterId: TASK_BY_ID.get(older.task_id)!.chapterId!, worldId: WORLD_OF_TASK.get(older.task_id) ?? "garten" };
}

/** Welt für die Ansicht: die gewünschte, sonst die, in der die Klasse gerade arbeitet, sonst der Garten */
function pickWorld(db: Db, kidIds: readonly string[], wanted: string | undefined, now = new Date()): string {
  if (wanted) {
    if (!WORLD_BY_ID.has(wanted)) throw new HttpError(404, "Diese Welt gibt es nicht.");
    return wanted;
  }
  // die Welt, in der die Klasse gerade arbeitet (siehe activeChapter), sonst die der letzten Abgabe überhaupt
  const active = activeChapter(db, kidIds, now);
  if (active) return active.worldId;
  if (kidIds.length) {
    const rows = all<{ task_id: string }>(db, `SELECT task_id FROM course_attempts WHERE user_id IN (${marks(kidIds)}) ORDER BY created_at DESC LIMIT 1`, ...kidIds);
    const world = rows[0] ? WORLD_OF_TASK.get(rows[0].task_id) : undefined;
    if (world) return world;
  }
  return WORLDS[0]?.id ?? "garten";
}

export function courseMatrix(db: Db, config: Config, classId: string, wantedWorld?: string, now = new Date()): CourseMatrix {
  const kids = classKids(db, classId);
  const kidIds = kids.map((kid) => kid.id);
  const worldId = pickWorld(db, kidIds, wantedWorld, now);
  // Entwürfe (Kurse, Kurskapitel vor dem Veröffentlichen) gibt es in der Übersicht noch nicht
  const live = liveWorlds(db);
  const world = live.find((item) => item.id === worldId) ?? live[0] ?? WORLD_BY_ID.get(worldId)!;
  const stands = loadStands(db, kidIds), aus = abgewaehltInKlasse(db, classId);
  const chapters: CourseMatrixChapter[] = world.chapterIds.map((chapterId, index) => {
    const chapter = CHAPTER_BY_ID.get(chapterId)!;
    return {
      id: chapter.id, title: chapter.title, number: index + 1,
      tasks: world.taskIds.map((id) => TASK_BY_ID.get(id)!).filter((task) => task.chapterId === chapterId && !aus.has(task.id)).map((task) => ({
        id: task.id, title: task.title, pflicht: catalog.isPflicht(task), knobel: !!task.knobel, ...((task as { kind?: "erklaeren" }).kind ? { kind: "erklaeren" as const } : {}), version: task.version ?? 1, hasCheck: !!task.check,
      })),
    };
  });
  const students: CourseMatrixStudent[] = kids.map((kid) => {
    const released = releasedTaskIdsFor(db, config, { id: kid.id, role: "student", origin: (kid.origin ?? "iserv") as "iserv" | "csv" | "demo" });
    const cells: Record<string, CourseCell> = {};
    let pflichtDone = 0, solved = 0, stuck = 0;
    for (const chapter of chapters) for (const task of chapter.tasks) {
      const { state, cell } = cellOf(stands, kid.id, task.id);
      if (state === "none") { if (!released.has(task.id)) cells[task.id] = { ...cell, s: "locked" }; continue; }
      cells[task.id] = cell;
      if (state === "geloest") { solved++; if (task.pflicht) pflichtDone++; }
      if (state === "haengt") stuck++;
    }
    return { id: kid.id, name: kid.name, hasLoggedIn: kid.hasLoggedIn, cells, pflichtDone, solved, stuck };
  });
  // Auswahl der Welten: gelöste und hängende Level der Klasse je Welt
  const totals = new Map<string, { solved: number; stuck: number }>();
  for (const kid of kids) {
    for (const task of WORLDS.flatMap((w) => w.taskIds).filter((id) => !aus.has(id))) {
      const progress = stands.progress.get(key(kid.id, task));
      if (!progress) continue;
      const state = cellOf(stands, kid.id, task).state;
      if (state !== "geloest" && state !== "haengt") continue;
      const entry = totals.get(WORLD_OF_TASK.get(task)!) ?? { solved: 0, stuck: 0 };
      if (state === "geloest") entry.solved++; else entry.stuck++;
      totals.set(WORLD_OF_TASK.get(task)!, entry);
    }
  }
  return {
    world: world.id, title: world.title, openByDefault: coursesOpenByDefault(db, config), chapters, students,
    worlds: live.map((w) => ({ id: w.id, title: w.title, solved: totals.get(w.id)?.solved ?? 0, stuck: totals.get(w.id)?.stuck ?? 0 })),
  };
}

// ---------------------------------------------------------------------------
// Einzelansicht Kind × Level

export function studentTaskDetail(db: Db, classId: string, studentId: string, taskId: string): CourseStudentTaskDetail {
  requireMemberKid(db, classId, studentId);
  const task = TASK_BY_ID.get(taskId);
  if (!task) throw new HttpError(404, "Dieses Level gibt es nicht.");
  const kid = get<{ id: string; name: string }>(db, "SELECT id, name FROM users WHERE id = ?", studentId)!;
  const stands = loadStands(db, [studentId]);
  const { state, cell } = cellOf(stands, studentId, taskId);
  const draftRow = get<{ version: number; language: string; source: string; program_json: string | null; workspace_json: string | null; world_seed: number | null; updated_at: string }>(
    db, "SELECT version, language, source, program_json, workspace_json, world_seed, updated_at FROM course_drafts WHERE user_id = ? AND task_id = ?", studentId, taskId);
  const attempts = all<{
    id: string; version: number; language: string; source: string; status: "success" | "fail" | "error"; error_category: string | null; diagnostics_json: string;
    evaluation_json: string; hint_level: number; concept_answer: string | null; world_seed: number | null; created_at: string;
  }>(db, "SELECT id, version, language, source, status, error_category, diagnostics_json, evaluation_json, hint_level, concept_answer, world_seed, created_at FROM course_attempts WHERE user_id = ? AND task_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 30", studentId, taskId)
    .map((row): CourseAttemptDetail => {
      const evaluation = (parseJson(row.evaluation_json) ?? {}) as { passed?: number; total?: number; message?: string };
      const diagnostics = (parseJson(row.diagnostics_json) ?? []) as CourseAttemptDetail["diagnostics"];
      return {
        id: row.id, createdAt: row.created_at, status: row.status, language: row.language, errorCategory: row.error_category,
        diagnostics: Array.isArray(diagnostics) ? diagnostics.slice(0, 12) : [], hintLevel: row.hint_level, conceptAnswer: row.concept_answer,
        conceptCorrect: row.concept_answer === null || !task.check ? null : row.concept_answer === task.check.correct,
        passed: Number(evaluation.passed ?? 0), total: Number(evaluation.total ?? 0), message: String(evaluation.message ?? ""), worldSeed: row.world_seed,
        source: row.source.length > 6000 ? row.source.slice(0, 6000) + "\n…" : row.source,
      };
    });
  const chapter = task.chapterId ? CHAPTER_BY_ID.get(task.chapterId) : undefined;
  return {
    student: kid,
    task: { id: task.id, title: task.title, concept: task.concept, version: task.version ?? 1, chapterId: task.chapterId, chapterTitle: chapter?.title, course: WORLD_OF_TASK.get(task.id) ?? "garten", pflicht: catalog.isPflicht(task), tipCount: tipCountOf(task.id) },
    cell: state === "none" ? null : cell,
    state,
    // Simulations-Level: ungeprüfte Eingaben bleiben beim Kind, die Lehrkraft sieht nur „begonnen“ (state)
    draft: draftRow && draftRow.version === versionOf(taskId) && draftRow.language !== "sim"
      ? { language: draftRow.language, source: draftRow.source, program: parseJson(draftRow.program_json), workspace: parseJson(draftRow.workspace_json), worldSeed: draftRow.world_seed, updatedAt: draftRow.updated_at, version: draftRow.version }
      : null,
    attempts,
    concept: task.check ? { prompt: task.check.prompt, options: task.check.options, ...(task.check.correct ? { correct: task.check.correct } : {}) } : null,
  };
}

// ---------------------------------------------------------------------------
// Übersicht einer Klasse

/** Hängende Kinder im Rahmen (Klasse oder alle eigenen Klassen): nicht gelöst, Hängt-Regel trifft zu, letzte Abgabe nicht älter als 14 Tage */
export function courseStuck(db: Db, scope: Scope, now: Date, limit = 12): { items: CourseStuckKid[]; total: number } {
  const rows = all<{ user_id: string; name: string; task_id: string; version: number; attempts: number; hint_level_max: number; last_at: string | null; class_id: string; class_name: string }>(
    db,
    `${scope.sql}
     SELECT p.user_id, u.name, p.task_id, p.version, p.attempts, p.hint_level_max,
       (SELECT MAX(a.created_at) FROM course_attempts a WHERE a.user_id = p.user_id AND a.task_id = p.task_id) AS last_at,
       k.id AS class_id, k.name AS class_name
     FROM course_progress p
     JOIN users u ON u.id = p.user_id
     JOIN classes k ON k.id = (SELECT c2.id FROM st s2 JOIN classes c2 ON c2.id = s2.class_id WHERE s2.user_id = p.user_id ORDER BY c2.name COLLATE NOCASE LIMIT 1)
     WHERE p.user_id IN (SELECT user_id FROM st) AND p.completed_at IS NULL AND p.attempts >= 2`,
    ...scope.params,
  );
  const stuck = rows
    .filter((row) => TASK_BY_ID.has(row.task_id) && row.version === versionOf(row.task_id)
      && isStuck({ completed: false, attempts: row.attempts, hintLevelMax: row.hint_level_max, hasDraft: false, tipCount: tipCountOf(row.task_id) })
      && isRecent(row.last_at, now))
    .sort((a, b) => (b.last_at ?? "").localeCompare(a.last_at ?? ""));
  // jedes Kind nur einmal (das jüngste hängende Level)
  const seen = new Set<string>();
  const items: CourseStuckKid[] = [];
  for (const row of stuck) {
    if (seen.has(row.user_id)) continue;
    seen.add(row.user_id);
    const taskDef = TASK_BY_ID.get(row.task_id)!;
    const worldDef = WORLD_BY_ID.get(WORLD_OF_TASK.get(row.task_id) ?? "");
    const chapterIndex = worldDef && taskDef.chapterId ? worldDef.chapterIds.indexOf(taskDef.chapterId) : -1;
    const levelIndex = worldDef
      ? worldDef.taskIds.map((id) => TASK_BY_ID.get(id)!).filter((task) => task.chapterId === taskDef.chapterId).findIndex((task) => task.id === row.task_id)
      : -1;
    items.push({
      ...(chapterIndex >= 0 ? { chapterNumber: chapterIndex + 1 } : {}),
      ...(levelIndex >= 0 ? { levelNumber: levelIndex + 1 } : {}),
      studentId: row.user_id, name: row.name, classId: row.class_id, className: row.class_name, taskId: row.task_id,
      taskTitle: TASK_BY_ID.get(row.task_id)!.title, course: WORLD_OF_TASK.get(row.task_id) ?? "garten", attempts: row.attempts, hint: row.hint_level_max, lastAt: row.last_at!,
    });
  }
  return { items: items.slice(0, limit), total: items.length };
}

/** Abgaben im Rahmen seit `since` (neueste zuerst): für „Zuletzt geübt“ und die Wochenübersicht */
export function courseAttempts(db: Db, scope: Scope, since: string, limit = 200): { at: string; userId: string; name: string; taskId: string; status: "success" | "fail" | "error"; classId: string; className: string }[] {
  return all<{ at: string; user_id: string; name: string; task_id: string; status: "success" | "fail" | "error"; class_id: string; class_name: string }>(
    db,
    `${scope.sql}
     SELECT a.created_at AS at, a.user_id, u.name, a.task_id, a.status, k.id AS class_id, k.name AS class_name
     FROM course_attempts a
     JOIN users u ON u.id = a.user_id
     JOIN classes k ON k.id = (SELECT c2.id FROM st s2 JOIN classes c2 ON c2.id = s2.class_id WHERE s2.user_id = a.user_id ORDER BY c2.name COLLATE NOCASE LIMIT 1)
     WHERE a.user_id IN (SELECT user_id FROM st) AND a.created_at >= ?
     ORDER BY a.created_at DESC LIMIT ${limit}`,
    ...scope.params, since,
  ).map((row) => ({ at: row.at, userId: row.user_id, name: row.name, taskId: row.task_id, status: row.status, classId: row.class_id, className: row.class_name }));
}

/** Level, die im Rahmen seit `since` gelöst wurden (completed_at): Kind und Zeitpunkt */
export function solvedLevels(db: Db, scope: Scope, since: string): { userId: string; taskId: string; at: string }[] {
  return all<{ user_id: string; task_id: string; version: number; completed_at: string }>(
    db,
    `${scope.sql} SELECT p.user_id, p.task_id, p.version, p.completed_at FROM course_progress p WHERE p.user_id IN (SELECT user_id FROM st) AND p.completed_at IS NOT NULL AND p.completed_at >= ?`,
    ...scope.params, since,
  ).filter((row) => TASK_BY_ID.has(row.task_id) && row.version === versionOf(row.task_id)).map((row) => ({ userId: row.user_id, taskId: row.task_id, at: row.completed_at }));
}

export function classCourseOverview(db: Db, config: Config, classId: string, now = new Date()): ClassCourseOverview {
  const kids = classKids(db, classId);
  const kidIds = kids.map((kid) => kid.id);
  const stands = loadStands(db, kidIds), aus = abgewaehltInKlasse(db, classId);
  const active = activeChapter(db, kidIds, now);
  const chapter = active ? CHAPTER_BY_ID.get(active.chapterId) : undefined;
  let current: ClassCourseOverview["current"] = null;
  if (chapter && active) {
    const world = WORLD_BY_ID.get(active.worldId)!;
    const tasks = world.taskIds.map((id) => TASK_BY_ID.get(id)!).filter((task) => task.chapterId === chapter.id && !aus.has(task.id));
    const pflicht = tasks.filter((task) => catalog.isPflicht(task));
    const counts = { done: 0, started: 0, stuck: 0, none: 0, total: kids.length };
    for (const kid of kids) {
      const states = tasks.map((task) => cellOf(stands, kid.id, task.id).state);
      const pflichtStates = pflicht.map((task) => cellOf(stands, kid.id, task.id).state);
      if (pflicht.length > 0 && pflichtStates.every((s) => s === "geloest")) counts.done++;
      // „hängt“ wie in der Liste „Hängen gerade“: Hängt-Regel trifft zu und die letzte Abgabe ist nicht älter als 14 Tage (sonst ruht es: begonnen)
      else if (tasks.some((task) => { const c = cellOf(stands, kid.id, task.id); return c.state === "haengt" && isRecent(c.cell.lastAt, now); })) counts.stuck++;
      else if (states.some((s) => s !== "none")) counts.started++;
      else counts.none++;
    }
    current = { chapterId: chapter.id, title: chapter.title, number: world.chapterIds.indexOf(chapter.id) + 1, world: world.id, worldTitle: world.title, kids: counts };
  }
  const scope: Scope = { sql: "WITH tc AS (SELECT ? AS class_id), st AS (SELECT m.class_id, m.user_id FROM memberships m JOIN tc ON tc.class_id = m.class_id WHERE m.role = 'student')", params: [classId] };
  const { classWide, byStudent } = releasedByRows(COURSE_TASKS.map((task) => ({ id: task.id, chapterId: task.chapterId, course: courseIdOf(task) })), listReleases(db, classId));
  const released = new Set([...classWide, ...[...byStudent.values()].flatMap((set) => [...set])]);
  const open = coursesOpenByDefault(db, config);
  const releasedWorlds = liveWorlds(db).filter((world) => open || world.taskIds.some((id) => released.has(id) && !aus.has(id))).map((world) => ({ id: world.id, title: catalog.worldTitle(world.id) }));
  return {
    current,
    stuck: courseStuck(db, scope, now).items,
    weekLevels: solvedLevels(db, scope, new Date(now.getTime() - 7 * DAY).toISOString()).length,
    releasedWorlds,
  };
}

// ---------------------------------------------------------------------------
// Routen

export function courseStandRoutes(app: Hono<AppEnv>, { db, config }: { db: Db; config: Config }) {
  app.get("/classes/:id/course/progress", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(courseMatrix(db, config, classId, c.req.query("world") || undefined));
  });
  app.get("/classes/:id/course/student/:studentId/task/:taskId", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(studentTaskDetail(db, classId, c.req.param("studentId"), c.req.param("taskId")));
  });
  app.get("/classes/:id/course/overview", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(classCourseOverview(db, config, classId));
  });
}

export { STUCK_RECENT_DAYS };
