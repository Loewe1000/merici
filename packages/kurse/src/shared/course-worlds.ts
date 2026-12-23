// Welten der Kurse für die Lehrkraft-Seite: Titel und die Zuordnung Kapitel → Welt (Karte). Dieselbe Einteilung wie die
// Kinder-Übersicht (src/ui/course/model.ts: Garten · Anwenden-Welt · Vertiefen-Thema), hier ohne Oberfläche, damit der
// Server (MCP, Übersichten) sie benutzen kann. Eine Welt ist NICHT immer ein Freigabe-„Kurs“ (course_releases.scope =
// 'course'): „Funk und Geheimschrift“ und „Fraktale“ sind Kapitel der Kurse Rakete bzw. Schildkröte – ihre Freigabe
// läuft darum über Kapitel (siehe `worldReleaseTargets`).
import { bereichVonKapitel, vertiefenThemaVon } from "../course/areas";

export const WORLD_TITLES: Record<string, string> = {
  garten: "Nutrottos Garten",
  rakete: "Raketenflug",
  turtle: "Zeichenschildkröte",
  pixel: "Malroboter",
  musik: "Musikwerkstatt",
  lager: "Greifarm-Lager",
  archiv: "Datenarchiv",
  automat: "Automatenwerkstatt",
  haus: "Smarthaus",
  netz: "Netzwerkzentrale",
  ki: "KI-Labor",
  kueche: "Nutrottos Küche",
  treibgut: "Treibgut",
  burg: "Crypto-Castle",
  fraktale: "Fraktale",
  funk: "Funk und Codes",
  dunkel: "Im Dunkeln",
};
export const worldTitle = (id: string): string => WORLD_TITLES[id] ?? id;

/** Welt (Karte) eines Kapitels */
export function worldOfChapter(chapter: { id: string; universe?: string; thema?: string }): string {
  const area = bereichVonKapitel(chapter.id, chapter.universe as never);
  if (area === "erarbeiten") return "garten";
  if (area === "vertiefen") return vertiefenThemaVon({ chapterId: chapter.id, universe: chapter.universe as never }) ?? chapter.universe ?? "garten";
  return chapter.universe ?? "garten";
}

/**
 * Wie wird eine Welt freigegeben? Deckt die Welt genau einen Kurs ab (alle Kapitel des Kurses gehören zu ihr), genügt eine
 * Zeile `course`; sonst eine Zeile `chapter` je Kapitel.
 */
export function worldReleaseTargets(
  world: { chapterIds: readonly string[] },
  courseOfChapter: (chapterId: string) => string,
  chaptersOfCourse: (courseId: string) => readonly string[],
): { scope: "course" | "chapter"; targetIds: string[] } {
  const courses = new Set(world.chapterIds.map(courseOfChapter));
  if (courses.size === 1) {
    const [course] = [...courses];
    const all = chaptersOfCourse(course!);
    if (all.length === world.chapterIds.length && all.every((id) => world.chapterIds.includes(id))) return { scope: "course", targetIds: [course!] };
  }
  return { scope: "chapter", targetIds: [...world.chapterIds] };
}
