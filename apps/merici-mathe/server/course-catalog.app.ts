// Katalog dieser App für das Kurs-Paket (Weiche, packages/kurse/server/course-catalog.ts): die Kurse aus src/kurse/kurse.ts.
// Keine Pflichtfolge: Alle Level eines freigegebenen Kurses sind offen, die Lehrkraft steuert über ihre Freigaben.
import type { CourseCatalog, CourseChapter, CourseLevel } from "@schule/kurse/server/course-catalog.ts";
import { KURSE, levelText } from "../src/kurse/kurse.ts";
import { klasse5 } from "../src/content/catalog.ts";
import { klasse6 } from "../src/content/catalog6.ts";
import { klasse7 } from "../src/content/catalog7.ts";
import { klasse8 } from "../src/content/catalog8.ts";
import { klasse9 } from "../src/content/catalog9.ts";
import { klasse10 } from "../src/content/catalog10.ts";
import { klasse11 } from "../src/content/catalog11.ts";
import { klasse12 } from "../src/content/catalog12.ts";

type Kapitel = CourseChapter & { universe: string };
type Level = CourseLevel & { chapterId: string; universe: string; version: number; concept: string; tips: readonly string[] };

const chapters: Kapitel[] = KURSE.flatMap((kurs) => kurs.kapitel.map((k) => ({ id: k.id, title: k.titel, universe: kurs.id })));
const levels: Level[] = KURSE.flatMap((kurs) => kurs.kapitel.flatMap((k) => k.level.map((l) => {
  const { text, tipp } = levelText(l.id);
  return { id: l.id, title: l.titel, chapterId: k.id, universe: kurs.id, version: 1, concept: text, tips: [tipp] };
})));
for (const liste of [chapters, levels]) if (new Set(liste.map((e) => e.id)).size !== liste.length) throw new Error("Kapitel- und Level-ids müssen über alle Kurse eindeutig sein");

const themen = [klasse5, klasse6, klasse7, klasse8, klasse9, klasse10, klasse11, klasse12].flatMap((buch) => buch.chapters);
const kursVon = (id: string) => KURSE.find((kurs) => kurs.id === id);
const freiwillig = new Set(KURSE.flatMap((kurs) => kurs.kapitel.flatMap((k) => k.level.filter((l) => l.zusatz).map((l) => l.id))));

export const catalog: CourseCatalog<Level, Kapitel> = {
  levels,
  chapters,
  hiddenCourses: new Set<string>(),
  settings: new Map(KURSE.flatMap((kurs) => (kurs.einstellungen ? [[kurs.id, kurs.einstellungen] as const] : []))),
  courseOfChapter: (chapter) => chapter.universe,
  worldOfChapter: (chapter) => chapter.universe,
  worldTitle: (id) => kursVon(id)?.titel ?? id,
  worldMeta: (id) => {
    const kurs = kursVon(id);
    return kurs && { jahrgang: kurs.jahrgang, thema: kurs.thema, themaTitel: themen.find((c) => c.id === kurs.thema)?.title };
  },
  isPflicht: (level) => !freiwillig.has(level.id),
};
