// Vertrag der Lehrkraft-Seite für Kurse (server/course-teacher.ts): Freigaben, Hausaufgaben aus Leveln, Lernstand „Kurse“.
// Nur Typen und reine Rechnung – der Browser importiert keine Level-Daten.
import type { KursWerte } from "./kurs-einstellung";
import type { HomeworkState, LevelState } from "./course-stand";

export type ReleaseScope = "course" | "chapter" | "task";

/** Eine Freigabe-Zeile (course_releases) einer Klasse; studentId gesetzt = nur für dieses Kind */
export interface CourseReleaseRow {
  scope: ReleaseScope;
  targetId: string;
  studentId: string | null;
  createdAt: string;
}

export interface ClassCourseReleases {
  /** true: alles ist für alle offen (Einstellung courses_open_by_default) – Freigaben ändern dann nichts */
  openByDefault: boolean;
  /** Demo-Modus: Kinder sehen unabhängig von Freigaben alles */
  demo: boolean;
  releases: CourseReleaseRow[];
  students: { id: string; name: string }[];
  /** Level, die für diese Klasse abgewählt sind (Bereiche von Crypto-Castle): Die Kinder sehen sie trotz Freigabe nicht. */
  abgewaehlt?: string[];
  /** Kurse mit „Freiem Experimentieren“ (Labor); fehlt/leer: die App kennt keins (alter Server) */
  labCourses?: string[];
  /** davon für diese Klasse freigeschaltet */
  labs?: string[];
  /** für diese Klasse festgelegte Einstellungen; fehlt: die App kennt keine (oder alter Server) */
  settings?: KursWerte;
}

/** Einstellung eines Kurses für die Klasse festlegen (PUT …/course/settings); value null = das Kind wählt */
export interface SettingRequest { courseId: string; settingId: string; value: string | null }
export interface SettingResult { settings: KursWerte }

/** Antwort beim Ein-/Ausschalten des Labors (POST …/course/labs bzw. …/labs/revoke, Body { courseId }) */
export interface LabResult { labCourses: string[]; labs: string[] }

/** Freigeben (POST …/course/releases) bzw. zurücknehmen (POST …/course/releases/revoke) */
export interface ReleaseRequest {
  scope: ReleaseScope;
  /** Kurs-IDs („garten“, „rakete“ …), Kapitel-IDs oder Level-IDs – je nach scope */
  targetIds: string[];
  /** leer/fehlt: ganze Klasse; sonst nur diese Kinder */
  studentIds?: string[];
}
export interface ReleaseResult {
  changed: number;
  releases: CourseReleaseRow[];
}

/** Welche Level sind durch die Freigabe-Zeilen offen? tasks: id, Kapitel, Kurs (aus der Kartei). */
export function releasedByRows(
  tasks: readonly { id: string; chapterId?: string; course: string }[],
  rows: readonly CourseReleaseRow[],
): { classWide: Set<string>; byStudent: Map<string, Set<string>> } {
  const classWide = new Set<string>();
  const byStudent = new Map<string, Set<string>>();
  const covers = (row: CourseReleaseRow, task: { id: string; chapterId?: string; course: string }) =>
    row.scope === "task" ? row.targetId === task.id : row.scope === "chapter" ? row.targetId === task.chapterId : row.targetId === task.course;
  for (const row of rows) {
    const target = row.studentId === null ? classWide : (byStudent.get(row.studentId) ?? byStudent.set(row.studentId, new Set()).get(row.studentId)!);
    for (const task of tasks) if (covers(row, task)) target.add(task.id);
  }
  return { classWide, byStudent };
}

// ---------------------------------------------------------------------------
// Lernstand „Kurse“

/** Zelle Kind × Level (fehlt die Zelle in der Antwort: nichts, aber freigegeben) */
export interface CourseCell {
  /** `locked`: für dieses Kind nicht freigegeben und nichts getan */
  s: LevelState | "locked";
  attempts: number;
  hint: number;
  /** Verständnisfrage: richtig/falsch, null = keine oder nicht beantwortet */
  concept: boolean | null;
  /** gewählte Antwort der Verständnisfrage (Index der Option; Physik-Kurse), fehlt = nicht gemeldet */
  answer?: number;
  solvedAt: string | null;
  lastAt: string | null;
}

export interface CourseMatrixTask { id: string; title: string; pflicht: boolean; knobel: boolean; /** „erklaeren“: Lese-Level mit Abschlussfrage */ kind?: "erklaeren"; version: number; hasCheck: boolean }
export interface CourseMatrixChapter { id: string; title: string; number: number; tasks: CourseMatrixTask[] }
export interface CourseMatrixStudent {
  id: string;
  name: string;
  hasLoggedIn: boolean;
  cells: Record<string, CourseCell>;
  /** gelöste / alle Pflicht-Level der angezeigten Kapitel */
  pflichtDone: number;
  solved: number;
  stuck: number;
}
export interface CourseMatrix {
  world: string;
  title: string;
  openByDefault: boolean;
  chapters: CourseMatrixChapter[];
  students: CourseMatrixStudent[];
  /** Welten dieser Klasse mit Aktivität oder Freigabe – für die Auswahl */
  worlds: { id: string; title: string; solved: number; stuck: number }[];
}

export interface CourseAttemptDetail {
  id: string;
  createdAt: string;
  status: "success" | "fail" | "error";
  language: string;
  errorCategory: string | null;
  diagnostics: { code: string; message: string; category: string; line?: number }[];
  hintLevel: number;
  /** gewählte Antwort der Verständnisfrage und ob sie stimmt */
  conceptAnswer: string | null;
  conceptCorrect: boolean | null;
  passed: number;
  total: number;
  message: string;
  worldSeed: number | null;
  /** Programmtext (bei Blöcken der Text der Blöcke; auf 6000 Zeichen gekürzt) */
  source: string;
}
export interface CourseDraftDetail {
  language: string;
  source: string;
  program: unknown;
  workspace: unknown;
  worldSeed: number | null;
  updatedAt: string;
  version: number;
}
export interface CourseStudentTaskDetail {
  student: { id: string; name: string };
  task: { id: string; title: string; concept: string; version: number; chapterId?: string; chapterTitle?: string; course: string; pflicht: boolean; tipCount: number };
  cell: CourseCell | null;
  state: LevelState | "locked";
  draft: CourseDraftDetail | null;
  /** neueste zuerst, höchstens 30 */
  attempts: CourseAttemptDetail[];
  /** Verständnisfrage des Levels (Lehrkraft-Sicht) */
  concept: { prompt: string; options: { id: string; label: string }[]; /** id der richtigen Option (für die Lehrkraft) */ correct?: string } | null;
}

// ---------------------------------------------------------------------------
// Hausaufgabe aus Leveln

export interface CourseHomeworkRequest {
  classId: string;
  taskIds: string[];
  dueDate?: string | null;
  note?: string;
  title?: string;
  studentIds?: string[];
}
export interface CourseHomeworkKid { id: string; name: string; state: HomeworkState; solved: number; started: boolean; doneAt: string | null }
/** Ansicht der Lehrkraft */
export interface CourseHomework {
  id: string;
  classId: string;
  className?: string;
  title: string;
  taskIds: string[];
  tasks: { id: string; title: string; chapterTitle?: string; missing?: boolean }[];
  dueDate: string | null;
  note: string | null;
  audience: "class" | "students";
  createdAt: string;
  /** Empfänger: Zahl und – bei Teilverteilung – die Kinder */
  studentCount: number;
  recipients?: string[];
  kids: CourseHomeworkKid[];
  counts: Record<HomeworkState, number>;
  /** Alle Level sind für die Klasse abgewählt: Die Kinder sehen die Hausaufgabe nicht. */
  abgewaehlt?: boolean;
}
export interface CourseHomeworkResult { homework: CourseHomework; released: number }

/** Ansicht des Kindes (GET /api/me/course-homework) */
export interface StudentCourseHomework {
  id: string;
  title: string;
  dueDate: string | null;
  note: string | null;
  teacherName?: string;
  state: HomeworkState;
  solved: number;
  total: number;
  /** nächstes ungelöstes Level für den Knopf */
  nextTaskId: string | null;
  tasks: { id: string; title: string; solved: boolean; released: boolean }[];
}

// ---------------------------------------------------------------------------
// Überblick / Dashboard

export interface CourseStuckKid {
  studentId: string;
  name: string;
  classId: string;
  className: string;
  taskId: string;
  taskTitle: string;
  course: string;
  attempts: number;
  hint: number;
  lastAt: string;
  /** Kapitel- und Level-Nummer in der Welt (für „Kapitel 2 · Level 6“) */
  chapterNumber?: number;
  levelNumber?: number;
}
export interface ClassCourseOverview {
  /** laufendes Kapitel: das Kapitel mit der jüngsten Abgabe der Klasse (eigene Fortschrittsbalken: gelöste Pflicht-Level) */
  current: { chapterId: string; title: string; number: number; world: string; worldTitle: string; kids: { done: number; started: number; stuck: number; none: number; total: number } } | null;
  stuck: CourseStuckKid[];
  weekLevels: number;
  releasedWorlds: { id: string; title: string }[];
}
