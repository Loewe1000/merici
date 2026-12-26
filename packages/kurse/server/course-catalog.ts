// Kurse: Schnittstelle zum Katalog einer App. Das Paket kennt weder die Level von Merici Informatik noch Physik-Kurse, sondern liest alles,
// was es über Level, Kapitel und Welten wissen muss, aus dem Anbieter der App (Weiche `@app/server/course-catalog.app.ts`,
// dort wird `catalog` exportiert). Die Paketdateien gehen nur über diese Schnittstelle; die Objekte selbst reicht der Anbieter
// unverändert durch (Merici Informatik: die Task- und Chapter-Objekte), damit ihre Fingerabdrücke und JSON-Formen gleich bleiben.

import type { KursEinstellung } from "../src/shared/kurs-einstellung.ts";

/** Was das Paket von einem Level braucht. */
export interface CourseLevel {
  id: string;
  title: string;
  /** Kapitel des Levels (ohne: gehört zu keinem Kapitel). */
  chapterId?: string;
  /** Fassung des Levels (Fortschritt zählt nur für die aktuelle); ohne Angabe 1. */
  version?: number;
  /** Beschreibung des Lernziels (Lehrkraft-Ansicht). */
  concept?: string;
  /** Tipps; nur die Anzahl zählt (ohne Angabe: 3). */
  tips?: readonly unknown[];
  /** Verständnisfrage nach dem Lösen. */
  check?: { prompt: string; options: { id: string; label: string }[]; correct: string };
  /** Freiwillige Knobelaufgabe. */
  knobel?: boolean;
  /** Art des Levels: „erklaeren“ = Lese-Level mit kurzer Abschlussfrage (Lehrkraft-Stand markiert es); ohne: normales Level. */
  kind?: "erklaeren";
  /** Ersatz für die Kurs-ID, wenn das Kapitel keinen Kurs bestimmt (Merici Informatik: Welt der Aufgabe, sonst „garten“). */
  universe?: string;
}

/** Was das Paket von einem Kapitel braucht. */
export interface CourseChapter {
  id: string;
  title: string;
  universe?: string;
}

export interface CourseProgressRow {
  taskId: string;
  completed: boolean;
  version?: number;
}

export interface CourseCatalog<L extends CourseLevel = CourseLevel, C extends CourseChapter = CourseChapter> {
  /** Alle Level in Reihenfolge, auch die der versteckten Kurse (siehe `hiddenCourses`). */
  levels: readonly L[];
  /** Alle Kapitel in Reihenfolge, auch die der versteckten Kurse. */
  chapters: readonly C[];
  /** Kurs-IDs, die keine Kurse sind (nirgends gelistet, nicht freigebbar). */
  hiddenCourses: ReadonlySet<string>;
  /**
   * Optional: Entwürfe. Diese Kurse (Kurs-IDs) und Kurskapitel sind bis zum Veröffentlichen (Verwaltung → Entwürfe, nur Admins,
   * ohne Deploy) für Kinder und Lehrkräfte ohne Admin-Recht nicht da. Siehe course-access.ts.
   */
  entwurf?: { courses?: ReadonlySet<string>; chapters?: ReadonlySet<string> };
  /** Optional: Kurse mit „Freiem Experimentieren“ (Labor); die Lehrkraft schaltet es je Klasse frei (Tabelle course_labs). Ohne: keine Labor-Freigabe. */
  labCourses?: ReadonlySet<string>;
  /** Optional: Einstellungen je Kurs-ID, die die Lehrkraft für eine Klasse festlegen kann (Tabelle course_settings). Ohne: keine. */
  settings?: ReadonlyMap<string, readonly KursEinstellung[]>;
  /** Kurs-ID eines Kapitels: darauf beziehen sich Freigaben vom Typ „course“. */
  courseOfChapter(chapter: C): string;
  /** Welt (Karte der Lehrkraft-Seite) eines Kapitels und ihr Titel. */
  worldOfChapter(chapter: C): string;
  worldTitle(worldId: string): string;
  /** Optional: Einordnung einer Welt (Physik: Jahrgang und Thema = Kapitel im Aufgaben-Katalog); erscheint in den MCP-Werkzeugen. */
  worldMeta?(worldId: string): { jahrgang?: number; thema?: string; themaTitel?: string } | undefined;
  /** Pflicht-Level: Voraussetzung für spätere Level, zählt für „Kapitel geschafft“. */
  isPflicht(level: L): boolean;
  /**
   * Pflichtfolge: darf das Kind das Level jetzt öffnen? `released` sind die freigegebenen Level des Kindes.
   * Ohne diese Funktion gibt es keine Pflichtfolge (alles Freigegebene ist offen).
   */
  unlocked?(taskId: string, progress: readonly CourseProgressRow[], context: { studentId: string }, released: readonly L[]): boolean;
}
