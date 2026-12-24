// Vertrag der Kurs-API (server/course.ts) für die Oberfläche: nur Typen, damit der Browser keine Level-Daten importiert.
import type { Task } from "../course/engine";
import type { Chapter } from "../course/course";
import type { Bereich, BereichInfo } from "../course/areas";

/** Eine Karte aus `GET /api/course?summary=1`: nur, was Übersichten brauchen (keine Welt, keine Texte, keine Lösung). */
export interface CourseTaskSummary {
  id: string;
  title: string;
  subtitle?: string;
  concept: string;
  difficulty: Task["difficulty"];
  chapterId?: string;
  role?: Task["role"];
  knobel?: boolean;
  universe?: Task["universe"];
  anwendenNach?: number;
  version: number;
  /** Kurs (Welt): „garten“, „rakete“, „turtle“ … */
  course: string;
  area: Bereich;
  thema?: string;
  languages?: Task["languages"];
  hasCheck: boolean;
}

export interface CourseCatalog {
  chapters: Chapter[];
  tasks: CourseTaskSummary[];
  areas: BereichInfo[];
  themen: { id: string; label: string }[];
  /** nur für Admins: Level, die noch Entwurf sind (Abzeichen „Entwurf“; für alle anderen fehlen sie im Katalog) */
  draftTaskIds?: string[];
}

export interface CourseProgressEntry {
  taskId: string;
  version: number;
  completed: boolean;
  completedAt: string | null;
  attempts: number;
  bestSteps: number | null;
  hintLevelMax: number;
  conceptOk: boolean | null;
}

export interface CourseAccessView {
  mode: "all" | "released";
  openBy?: "teacher" | "demo" | "default";
  releasedTaskIds: string[];
  unlockedTaskIds: string[];
  visibleChapterIds: string[];
  visibleCourseIds: string[];
  locked: Record<string, "not_released" | "sequence">;
  /** nur für Admins: Level, die noch Entwurf sind (für alle anderen fehlen sie ganz) */
  draftTaskIds?: string[];
  /** Level, die die Lehrkraft abgewählt hat (Bereiche von Crypto-Castle): Für Kinder fehlen sie, Lehrkräfte sehen sie mit Hinweis. */
  abgewaehlt?: string[];
}

export interface CourseStanding {
  progress: CourseProgressEntry[];
  access: CourseAccessView;
}
