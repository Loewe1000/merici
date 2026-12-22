// Kurse als Aktivität, Kern (packages/kern/server/activity-registry.ts): hängt Kurs-Abgaben, hängende Kinder, Live-Ansicht,
// Schulzahlen, Lob und Routen in die Kern-Verwaltung ein. Fachunabhängig: Die Kind-Routen (Programmier-Engine bei Merici Informatik,
// im Browser geprüfte Level bei Physik) und das Lob „Kapitel geschafft“ gibt die App an `registerCourseActivity` mit.
import type { Hono } from "hono";
import { registerActivity } from "@schule/kern/server/activity-registry.ts";
import { all, get, type Db } from "@app/server/db.ts";
import type { Config } from "@app/server/config.ts";
import { courseTeacherRoutes } from "./course-teacher.ts";
import { TASK_BY_ID } from "./course-teacher-catalog.ts";
import { draftTaskIds } from "./course-access.ts";
import { courseAttempts, courseStuck, solvedLevels } from "./course-teacher-stand.ts";
import { kidTaskStands } from "./course-teacher-homework.ts";

export interface CourseActivityOptions {
  /** Routen der Kinder (Pfad + Hono-App), vor den Routen der Lehrkraft eingehängt */
  kidRoutes?: (deps: { db: Db; config: Config; secret: string }) => { path: string; app: Hono<any> }[];
  /** Lob „Kapitel geschafft“; ohne Angabe (oder `false`) gibt es keins */
  praise?: false | ((db: Db, studentId: string, now: Date, done?: ReadonlySet<string>) => unknown | null);
}

/**
 * Titel der offenen Kurs-Hausaufgaben eines Kindes mit passendem Termin: Klassen-Hausaufgaben und an das Kind gerichtete, noch
 * nicht alle Level gelöst. Es zählen nur Level, die das Kind öffnen kann: nicht aus dem Katalog verschwunden und kein Entwurf
 * (auch zurückgezogen). Bleibt keins übrig, fällt die Hausaufgabe weg.
 */
function offeneKursHausaufgaben(db: Db, studentId: string, vergleich: "=" | ">=", tag: string): string[] {
  const aufgaben = all<{ title: string; task_ids_json: string }>(
    db,
    `SELECT h.title, h.task_ids_json FROM course_homework h JOIN memberships m ON m.class_id = h.class_id AND m.user_id = ? AND m.role = 'student'
     WHERE h.due_date IS NOT NULL AND h.due_date ${vergleich} ?
       AND (h.audience = 'class' OR EXISTS (SELECT 1 FROM course_homework_recipients r WHERE r.homework_id = h.id AND r.user_id = m.user_id))
     ORDER BY h.created_at`,
    studentId, tag,
  ).map((a) => ({ title: a.title, tasks: (() => { try { return (JSON.parse(a.task_ids_json) as unknown[]).filter((t): t is string => typeof t === "string"); } catch { return []; } })() }));
  if (!aufgaben.length) return [];
  const drafts = draftTaskIds(db);
  const offen = aufgaben.map((a) => ({ title: a.title, tasks: a.tasks.filter((t) => TASK_BY_ID.has(t) && !drafts.has(t)) }));
  const stand = kidTaskStands(db, [studentId], offen.flatMap((a) => a.tasks)).get(studentId);
  return offen.filter((a) => a.tasks.length > 0 && !a.tasks.every((t) => stand?.get(t)?.solved)).map((a) => a.title);
}

export function registerCourseActivity(options: CourseActivityOptions = {}): void {
  const praise = options.praise || undefined;
  registerActivity({
    id: "kurse",
    routes: ({ db, config, secret }) => [
      ...(options.kidRoutes?.({ db, config, secret } as { db: Db; config: Config; secret: string }) ?? []),
      { path: "/api", app: courseTeacherRoutes({ db, config } as { db: Db; config: Config }) },
    ],
    // Kurs-Level (Abgaben) gehören mit in die Liste; die Oberfläche öffnet dafür das Programm des Kindes
    recent: (db, scope, since, limit) => courseAttempts(db as Db, scope, since, limit).map((row) => ({
      at: row.at, studentId: row.userId, studentName: row.name, classId: row.classId, className: row.className, kind: "level",
      title: TASK_BY_ID.get(row.taskId)?.title ?? row.taskId, blockId: null, worksheetId: null, score: row.status === "success" ? 100 : 0, tasks: 1,
      assignmentId: null, taskId: row.taskId, levelStatus: row.status,
    })),
    // Kurs-Abgaben zählen als aktiv
    activeUsersSql: "SELECT user_id FROM course_attempts WHERE created_at >= ?",
    // Kennzahlen (Paket 10b): Tage mit Kurs-Abgabe (deutsche Zeit) und Einsatz in einer Klasse (Freigaben, Hausaufgaben, Abgaben)
    aktivTageSql: "SELECT user_id, date(created_at, 'localtime') AS tag FROM course_attempts WHERE created_at >= ?",
    genutzt: (db, classId, since) => ({
      zuweisungen: (get<{ n: number }>(db as Db, "SELECT COUNT(*) AS n FROM course_releases WHERE class_id = ? AND created_at >= ?", classId, since)?.n ?? 0)
        + (get<{ n: number }>(db as Db, "SELECT COUNT(*) AS n FROM course_homework WHERE class_id = ? AND created_at >= ?", classId, since)?.n ?? 0),
      kinder: get<{ n: number }>(
        db as Db,
        `SELECT COUNT(DISTINCT a.user_id) AS n FROM course_attempts a JOIN memberships m ON m.user_id = a.user_id AND m.role = 'student'
         WHERE m.class_id = ? AND a.created_at >= ?`,
        classId, since,
      )?.n ?? 0,
    }),
    days: (db, scope, since) => ({
      touches: courseAttempts(db as Db, scope, since, 2000).map((row) => ({ userId: row.userId, at: row.at })),
      solved: solvedLevels(db as Db, scope, since).map((row) => ({ at: row.at })),
    }),
    dashboardExtra: (db, scope, now, level) => {
      const stuck = courseStuck(db as Db, scope, now);
      if (level === "class") return { courseStuck: stuck.items };
      return stuck.total > 0 ? { courseStuck: stuck.items, courseStuckTotal: stuck.total } : {};
    },
    live: {
      // ein Entwurf, der gerade gesichert wurde, heißt „übt gerade“ (der Editor sichert beim Arbeiten laufend)
      working: (db, scope, since) => all<{ user_id: string; task_id: string; updated_at: string }>(
        db as Db,
        `${scope.sql} SELECT d.user_id, d.task_id, d.updated_at FROM course_drafts d WHERE d.user_id IN (SELECT user_id FROM st) AND d.updated_at >= ? ORDER BY d.updated_at DESC`,
        ...scope.params, since,
      ).flatMap((row) => { const task = TASK_BY_ID.get(row.task_id); return task ? [{ userId: row.user_id, at: row.updated_at, title: `Kurs: ${task.title}` }] : []; }),
      online: (db, scope, since) => all<{ user_id: string; task_id: string; created_at: string }>(
        db as Db,
        `${scope.sql} SELECT a.user_id, a.task_id, a.created_at FROM course_attempts a WHERE a.user_id IN (SELECT user_id FROM st) AND a.created_at >= ? ORDER BY a.created_at DESC`,
        ...scope.params, since,
      ).flatMap((row) => { const task = TASK_BY_ID.get(row.task_id); return task ? [{ userId: row.user_id, at: row.created_at, title: `Kurs: ${task.title}` }] : []; }),
    },
    // gelöste Level (Schule, ohne Namen; Stand der aktuellen Fassung eines Levels)
    solvedSince: (db, since) => all<{ task_id: string; version: number; completed_at: string }>(
      db as Db,
      "SELECT p.task_id, p.version, p.completed_at FROM course_progress p JOIN users u ON u.id = p.user_id AND u.role = 'student' WHERE p.completed_at IS NOT NULL AND p.completed_at >= ?",
      since,
    ).filter((row) => row.version === (TASK_BY_ID.get(row.task_id)?.version ?? 1)).map((row) => row.completed_at),
    // offene Kurs-Hausaufgaben: Zahl für den Zähler am Symbol der Merici-App (Termin heute oder später), Titel für die Erinnerung
    offeneHausaufgaben: (db, studentId, heute) => offeneKursHausaufgaben(db as Db, studentId, ">=", heute).length,
    offeneHausaufgabenTitel: (db, studentId, tag) => offeneKursHausaufgaben(db as Db, studentId, "=", tag),
    ...(praise ? { praise: (db: unknown, studentId: string, now: Date, done?: ReadonlySet<string>) => praise(db as Db, studentId, now, done) } : {}),
  });
}
