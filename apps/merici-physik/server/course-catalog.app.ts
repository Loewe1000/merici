// Katalog dieser App für das Kurs-Paket (Weiche des Pakets, packages/kurse/server/course-catalog.ts): die Simulations-Kurse
// aus src/sim/kurse.ts. Kurs-ID = Welt = kurs.id; Kapitel und Level kommen aus kapitel[].level[]; Pflicht (zählt für „Kapitel
// geschafft“) sind alle Level ohne `zusatz`, gerechnet beim Lesen (gespeicherte Daten bleiben gleich). Keine Pflichtfolge (kein `unlocked`): Die Level eines freigegebenen Kurses sind alle offen,
// so wie die Kurs-Oberfläche sie heute zeigt; gesteuert wird allein über die Freigaben der Lehrkraft.
// Läuft auf dem Server: src/sim/kurse.ts enthält nur Daten (kein three.js, kein React).
import type { CourseCatalog, CourseChapter, CourseLevel } from "@schule/kurse/server/course-catalog.ts";
import { KURSE, alleKursSchritte } from "../src/sim/kurse.ts";
import { istErklaer, istSpiel, istVersuch, pflichtLevel } from "../src/sim/kern/kurs.ts";
import { physik7 } from "../src/content/catalog-physik7.ts";
import { physik11 } from "../src/content/catalog-physik11.ts";
import { physik12 } from "../src/content/catalog-physik12.ts";

type SimLevel = CourseLevel & { concept: string; chapterId: string; universe: string; version: number; tips: readonly unknown[]; sim: string | null; pflicht: boolean };
type SimChapter = CourseChapter & { universe: string };

const levels: SimLevel[] = [];
const chapters: SimChapter[] = [];
const seenLevels = new Set<string>();
const seenChapters = new Set<string>();
for (const kurs of KURSE) {
  for (const kapitel of kurs.kapitel) {
    // Level- und Kapitel-IDs müssen über alle Kurse eindeutig sein (course_progress und Freigaben kennen keine Kurs-ID dazu)
    if (seenChapters.has(kapitel.id)) throw new Error(`Kapitel-id ${kapitel.id} kommt in mehreren Kursen vor (Kurs ${kurs.id})`);
    seenChapters.add(kapitel.id);
    chapters.push({ id: kapitel.id, title: kapitel.titel, universe: kurs.id });
    const pflicht = new Set(pflichtLevel(kapitel.level));
    for (const level of kapitel.level) {
      if (seenLevels.has(level.id)) throw new Error(`Level-id ${level.id} kommt in mehreren Kursen vor (Kurs ${kurs.id})`);
      seenLevels.add(level.id);
      const erklaer = istErklaer(level);
      // Erklär-Level: Lese-Seite mit Abschlussfrage; für den Server zählt die erste Frage als Verständnisfrage, Tipps gibt es nicht
      const frage = istSpiel(level) ? undefined : erklaer ? level.fragen[0] : level.verstaendnis;
      levels.push({
        id: level.id,
        title: level.titel,
        chapterId: kapitel.id,
        universe: kurs.id,
        version: 1,
        sim: kurs.sim,
        pflicht: pflicht.has(level),
        concept: level.lernziel ?? "",
        tips: istVersuch(level) ? level.tipps : [],
        ...(erklaer ? { kind: "erklaeren" as const } : {}),
        ...(frage ? {
          check: {
            prompt: frage.frage,
            options: frage.optionen.map((label, i) => ({ id: String(i), label })),
            correct: String(frage.richtig),
          },
        } : {}),
      });
    }
  }
}
// Hilfsfunktion der Registerprüfung: jedes Level des Registers kam hinein
if (levels.length !== KURSE.reduce((n, kurs) => n + alleKursSchritte(kurs).length, 0)) throw new Error("Katalog der Simulations-Kurse unvollständig");

const TITLE_OF_COURSE = new Map(KURSE.map((kurs) => [kurs.id, kurs.titel]));

const CHAPTER_TITLE = new Map([physik7, physik11, physik12].flatMap((book) => book.chapters.map((chapter) => [chapter.id, chapter.title] as const)));
const KURS_BY_ID = new Map(KURSE.map((kurs) => [kurs.id, kurs]));

export const catalog: CourseCatalog<SimLevel, SimChapter> = {
  levels,
  chapters,
  hiddenCourses: new Set<string>(),
  // freies Experimentieren (Labor) gibt es in allen Kursen mit Simulation; die Lehrkraft schaltet es je Klasse frei
  labCourses: new Set(KURSE.filter((kurs) => kurs.sim !== null).map((kurs) => kurs.id)),
  courseOfChapter: (chapter) => chapter.universe,
  worldOfChapter: (chapter) => chapter.universe,
  worldTitle: (worldId) => TITLE_OF_COURSE.get(worldId) ?? worldId,
  worldMeta: (worldId) => {
    const kurs = KURS_BY_ID.get(worldId);
    return kurs ? { jahrgang: kurs.jahrgang, thema: kurs.thema, themaTitel: kurs.thema ? CHAPTER_TITLE.get(kurs.thema) : undefined } : undefined;
  },
  isPflicht: (level) => level.pflicht,
};
