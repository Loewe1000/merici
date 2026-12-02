// Katalog dieser App für das Kurs-Paket (Weiche des Pakets, packages/kurse/server/course-catalog.ts): die Programmierkurse.
import type { CourseCatalog } from "@schule/kurse/server/course-catalog.ts";
import { TASKS } from "@schule/kurse/src/course/tasks.ts";
import { chapters } from "@schule/kurse/src/course/course.ts";
import { isPrerequisite, isTaskUnlocked } from "@schule/kurse/src/course/access.ts";
import { worldOfChapter, worldTitle } from "@schule/kurse/src/shared/course-worlds.ts";
import { HIDDEN_COURSE_IDS } from "@schule/kurse/src/shared/course-points.ts";
import { KURS_ENTWURF } from "../src/content/kursEntwurf.ts";

export const catalog = {
  levels: TASKS,
  chapters,
  /** Die Codierwerkstatt ist kein Kurs, sondern ein Übungsformat (freie Übungen); ihre Level erscheinen nirgends in den Kursen. */
  hiddenCourses: HIDDEN_COURSE_IDS,
  /** Entwürfe: Kurse und Kurskapitel, sichtbar erst nach „Veröffentlichen“ (Verwaltung → Entwürfe, nur Admins); Liste in src/content/kursEntwurf.ts */
  entwurf: KURS_ENTWURF,
  /** Kurs-ID eines Kapitels: die Welt („rakete“, „lager“ …), ein Vertiefen-Thema („dunkel“) oder „garten“. */
  courseOfChapter: (chapter) => chapter.universe ?? chapter.thema ?? "garten",
  worldOfChapter,
  worldTitle,
  isPflicht: isPrerequisite,
  unlocked: (taskId, progress, context, released) => isTaskUnlocked(taskId, progress, [], context, released),
} satisfies CourseCatalog<(typeof TASKS)[number], (typeof chapters)[number]>;
