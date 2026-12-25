// Kurse in Trainingsplänen, Anbieter für den Kern (packages/kern/server/plan-kurse.ts): schlägt Kurs, Kapitel oder Level im
// Katalog der App nach und liefert den Stand der Kinder aus course_progress. „Kurs“ meint hier die Welt der Lehrkraft-Seite.
// Welche Level ein Plan öffnet, steht in course-access.ts (planLevel); die Level zu einem Ziel gibt `zielLevel`.
import type { PlanKurse } from "@schule/kern/server/plan-kurse.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import type { CourseCatalog, CourseChapter, CourseLevel } from "./course-catalog.ts";
import { COURSE_CHAPTERS, COURSE_TASKS, draftTaskIds, zielLevel } from "./course-access.ts";
import { kidTaskStands } from "./course-teacher-homework.ts";

const katalog = catalog as unknown as CourseCatalog;
const CHAPTER = new Map<string, CourseChapter>(COURSE_CHAPTERS.map((chapter) => [chapter.id, chapter as CourseChapter]));
const LEVEL = new Map<string, CourseLevel>(COURSE_TASKS.map((task) => [task.id, task as CourseLevel]));

export interface KursAdressen { kurs(kursId: string): string; kapitel(kursId: string, kapitelId: string): string; level(kursId: string, levelId: string): string }

export function kursPlanAnbieter({ adressen, ohneAnmeldung }: { adressen: KursAdressen; ohneAnmeldung: boolean }): PlanKurse {
  return {
    ohneAnmeldung,
    bekannt: (kurs) => zielLevel(kurs).length > 0,
    ziel(db, kurs) {
      const drafts = draftTaskIds(db);
      const level = zielLevel(kurs).map((id) => LEVEL.get(id)!).filter((task) => !drafts.has(task.id));
      const kapitel = level[0]?.chapterId ? CHAPTER.get(level[0].chapterId) : undefined;
      if (!level.length || !kapitel) return undefined;
      const kursId = katalog.worldOfChapter(kapitel);
      const kursTitel = katalog.worldTitle(kursId);
      const pflicht = level.filter((task) => katalog.isPflicht(task));
      return {
        titel: kurs.art === "kurs" ? kursTitel : kurs.art === "kapitel" ? kapitel.title : level[0].title,
        kursId,
        kursTitel,
        adresse: kurs.art === "kurs" ? adressen.kurs(kursId) : kurs.art === "kapitel" ? adressen.kapitel(kursId, kurs.id) : adressen.level(kursId, kurs.id),
        // wie auf den Kursseiten: Freiwilliges zählt nicht, außer es gibt nichts anderes
        levelIds: (pflicht.length ? pflicht : level).map((task) => task.id),
      };
    },
    geloest(db, studentIds, levelIds) {
      const out = new Map<string, Map<string, string>>();
      for (const [kid, stands] of kidTaskStands(db, studentIds, levelIds)) {
        const geloest = new Map([...stands].flatMap(([id, stand]) => (stand.solved ? [[id, stand.solvedAt ?? ""] as const] : [])));
        if (geloest.size) out.set(kid, geloest);
      }
      return out;
    },
  };
}

