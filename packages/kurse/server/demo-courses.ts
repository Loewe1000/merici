// Demo-Daten für die Kurse (Lehrkraft-Seite): Die 5a bekommt die ersten drei Gartenkapitel freigegeben, ein paar Kinder haben
// Level gelöst, zwei hängen an einem Level (mit Entwurf und Versuchen zum Ansehen), und eine Level-Hausaufgabe läuft.
// Läuft innerhalb des Demo-Seeds (server/demo.ts) und fasst nur Zeilen der Demo-Kinder an.
import { run, type Db } from "@app/server/db.ts";
import { COURSE_TASKS } from "./course-access.ts";
import { isPrerequisite } from "../src/course/access.ts";
import { toCode } from "../src/course/code.ts";
import { workspaceForProgram } from "../src/course/blockProgram.ts";
import type { Task } from "../src/course/engine.ts";

const iso = (daysAgo: number, hour = 10): string => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  d.setUTCHours(hour, (daysAgo * 11) % 60, 0, 0);
  return d.toISOString();
};
const inDays = (days: number): string => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const chapterTasks = (chapterId: string): Task[] => COURSE_TASKS.filter((task) => task.chapterId === chapterId);
const pflicht = (chapterId: string): Task[] => chapterTasks(chapterId).filter(isPrerequisite);

/** Demo-Kinder (Index wie STUDENTS in demo.ts) → was sie gelöst haben: Kapitel, wie viele Pflicht-Level, vor wie vielen Tagen fertig */
const SOLVED: { kid: number; chapter: string; count: number; doneDaysAgo: number }[] = [
  { kid: 0, chapter: "kapitel-1", count: 99, doneDaysAgo: 22 },
  { kid: 0, chapter: "kapitel-2", count: 99, doneDaysAgo: 6 },
  { kid: 0, chapter: "kapitel-3", count: 3, doneDaysAgo: 1 },
  { kid: 1, chapter: "kapitel-1", count: 99, doneDaysAgo: 24 },
  { kid: 1, chapter: "kapitel-2", count: 99, doneDaysAgo: 12 },
  { kid: 1, chapter: "kapitel-3", count: 5, doneDaysAgo: 2 },
  { kid: 2, chapter: "kapitel-1", count: 99, doneDaysAgo: 15 },
  { kid: 2, chapter: "kapitel-2", count: 3, doneDaysAgo: 3 },
  { kid: 3, chapter: "kapitel-1", count: 99, doneDaysAgo: 9 },
  { kid: 3, chapter: "kapitel-2", count: 4, doneDaysAgo: 2 },
  { kid: 4, chapter: "kapitel-1", count: 5, doneDaysAgo: 4 },
  { kid: 5, chapter: "kapitel-1", count: 99, doneDaysAgo: 8 },
  { kid: 5, chapter: "kapitel-2", count: 2, doneDaysAgo: 1 },
  { kid: 7, chapter: "kapitel-1", count: 99, doneDaysAgo: 18 },
  { kid: 7, chapter: "kapitel-2", count: 99, doneDaysAgo: 10 },
  { kid: 8, chapter: "kapitel-1", count: 6, doneDaysAgo: 5 },
  { kid: 9, chapter: "kapitel-1", count: 3, doneDaysAgo: 34 },
];

/** hängende Kinder: Kind, Kapitel, Nummer des Pflicht-Levels (0-basiert), Abgaben, Tippstufe */
const STUCK: { kid: number; chapter: string; index: number; attempts: number; hint: number }[] = [
  { kid: 4, chapter: "kapitel-1", index: 5, attempts: 8, hint: 3 },
  { kid: 2, chapter: "kapitel-2", index: 3, attempts: 6, hint: 2 },
];

export function seedDemoCourses(db: Db, classId: string, teacherId: string, created: string): void {
  const kid = (index: number) => `demo-student-${index + 1}`;
  // Freigaben: die ersten drei Gartenkapitel
  for (const chapter of ["kapitel-1", "kapitel-2", "kapitel-3"]) {
    run(db, "INSERT OR IGNORE INTO course_releases (class_id, scope, target_id, student_id, created_by, created_at) VALUES (?, 'chapter', ?, NULL, ?, ?)", classId, chapter, teacherId, created);
  }
  const progress = (userId: string, task: Task, completedAt: string | null, attempts: number, hint: number, conceptOk: number | null) =>
    run(db,
      `INSERT INTO course_progress (user_id, task_id, version, completed_at, attempts, best_steps, hint_level_max, concept_ok) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, task_id) DO NOTHING`,
      userId, task.id, task.version ?? 1, completedAt, attempts, completedAt ? task.optimalSteps : null, hint, conceptOk);

  for (const item of SOLVED) {
    const tasks = pflicht(item.chapter).slice(0, item.count);
    tasks.forEach((task, i) => {
      // das letzte gelöste Level liegt `doneDaysAgo` Tage zurück, davor jeweils ein paar Stunden früher
      const at = iso(item.doneDaysAgo + Math.floor((tasks.length - 1 - i) / 3), 16 - ((tasks.length - 1 - i) % 3) * 2);
      const attempts = 1 + ((i * 7 + item.kid) % 3 === 0 ? 1 : 0);
      progress(kid(item.kid), task, at, attempts, (i + item.kid) % 5 === 0 ? 1 : 0, task.check ? ((i + item.kid) % 6 === 0 ? 0 : 1) : null);
    });
  }

  for (const item of STUCK) {
    const task = pflicht(item.chapter)[item.index];
    if (!task) continue;
    const userId = kid(item.kid);
    progress(userId, task, null, item.attempts, item.hint, task.check ? 0 : null);
    // Entwurf: die Musterlösung ohne den letzten Befehl (so sieht die Lehrkraft einen plausiblen, fast fertigen Versuch)
    const program = task.solution.length > 1 ? task.solution.slice(0, -1) : task.starter;
    const workspace = workspaceForProgram(program);
    const source = toCode(program, "python");
    const seed = 100 + item.kid;
    run(db,
      `INSERT OR REPLACE INTO course_drafts (user_id, task_id, version, language, source, program_json, workspace_json, editor_cache_json, world_seed, updated_at)
       VALUES (?, ?, ?, 'blocks', ?, ?, ?, NULL, ?, ?)`,
      userId, task.id, task.version ?? 1, source, JSON.stringify(program), JSON.stringify(workspace), seed, iso(1, 15));
    for (let n = 0; n < item.attempts; n++) {
      const at = iso(3 - Math.min(2, Math.floor(n / 3)), 14 + (n % 4));
      run(db,
        `INSERT INTO course_attempts (id, user_id, task_id, version, language, source, program_json, workspace_json, world_seed, status, error_category, diagnostics_json, evaluation_json, hint_level, concept_answer, created_at, idempotency_key)
         VALUES (?, ?, ?, ?, 'blocks', ?, ?, ?, ?, 'fail', 'goal', ?, ?, ?, NULL, ?, NULL)`,
        `demo-attempt-${item.kid}-${n}`, userId, task.id, task.version ?? 1, source, JSON.stringify(program), JSON.stringify(workspace), seed,
        JSON.stringify([{ code: "goal_not_reached", message: "Nutrotto hat das Ziel noch nicht erreicht.", category: "goal" }]),
        JSON.stringify({ status: "fail", passed: 0, total: 1, message: "Das Ziel ist noch nicht erreicht.", results: [] }),
        Math.min(item.hint, Math.floor(n / 2)), at);
    }
  }

  // eine Level-Hausaufgabe: die ersten Pflicht-Level von Kapitel 3, Termin in vier Tagen
  const homeworkTasks = pflicht("kapitel-3").slice(0, 4).map((task) => task.id);
  if (homeworkTasks.length) {
    run(db,
      "INSERT INTO course_homework (id, class_id, title, task_ids_json, due_date, note, audience, created_by, created_at) VALUES ('demo-course-homework', ?, ?, ?, ?, ?, 'class', ?, ?)",
      classId, "Kapitel 3: die ersten Level", JSON.stringify(homeworkTasks), inDays(4), "Probiert zuerst selbst, dann erst den Tipp.", teacherId, iso(2, 9));
  }
}
