// „Fehler melden“ in Kursen: Kurs und Level im Katalog der App nachschlagen (Weiche reports.app.ts → kern/server/reports-kurs.ts).
import type { KursSuche } from "@schule/kern/server/reports-kurs.ts";
import type { CourseCatalog, CourseChapter, CourseLevel } from "./course-catalog.ts";

/** Kurs = Welt (Karte) der Kursübersicht; adressen: Seiten der App (ohne Level die Übersicht des Kurses) */
export function kursSuche<L extends CourseLevel, C extends CourseChapter>(
  catalog: Pick<CourseCatalog<L, C>, "levels" | "chapters" | "hiddenCourses" | "courseOfChapter" | "worldOfChapter" | "worldTitle">,
  adressen: { kurs: (id: string) => string; level: (kursId: string, levelId: string) => string },
): KursSuche {
  const kapitel = new Map(catalog.chapters.filter((c) => !catalog.hiddenCourses.has(catalog.courseOfChapter(c))).map((c) => [c.id, c]));
  const welten = new Set([...kapitel.values()].map((c) => catalog.worldOfChapter(c)));
  const levels = new Map(catalog.levels.map((l) => [l.id, l]));
  return (kursId, levelId) => {
    if (!welten.has(kursId)) return null;
    const kurs = { id: kursId, titel: catalog.worldTitle(kursId) };
    if (levelId === null) return { ...kurs, adresse: adressen.kurs(kursId) };
    const level = levels.get(levelId);
    const zu = level?.chapterId ? kapitel.get(level.chapterId) : undefined;
    if (!level || !zu || catalog.worldOfChapter(zu) !== kursId) return null;
    return { ...kurs, level: { id: level.id, titel: level.title }, adresse: adressen.level(kursId, level.id) };
  };
}
