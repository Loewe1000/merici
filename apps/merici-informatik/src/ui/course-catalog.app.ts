// Weiche des Kurs-Pakets (packages/kurse/src/ui/teacher-course): Katalog der Lehrkraft-Seite und Blockansicht.
// Merici Informatik: schlanke Kartei der Programmier-Kurse (GET /api/course?summary=1), Welten in den drei Bereichen, mit Bildern.
import { lazy, type ComponentType } from "react";
import { apiRequest } from "../api";
import { BEREICHE, bereichVonKapitel } from "@schule/kurse/src/course/areas";
import { isPrerequisite } from "@schule/kurse/src/course/access";
import { isPlayable } from "@schule/kurse/src/course/playable";
import type { CourseCatalog } from "@schule/kurse/src/shared/course-types";
import { worldOfChapter, worldTitle } from "@schule/kurse/src/shared/course-worlds";
import { worldImage, worldMeta } from "@schule/kurse/src/ui/course/model";
import type { TeacherCatalog } from "@schule/kurse/src/ui/teacher-course/tree";

export const teacherCatalog = {
  async load(): Promise<TeacherCatalog> {
    const raw = await apiRequest<CourseCatalog>("GET", "/api/course?summary=1");
    const worlds = new Map<string, TeacherCatalog["worlds"][number]>();
    const chapters = raw.chapters.map((chapter) => {
      const world = worldOfChapter(chapter);
      if (!worlds.has(world)) {
        const meta = worldMeta(world);
        // der Bereich einer Welt ist der ihres ersten Kapitels
        worlds.set(world, { id: world, title: worldTitle(world) || meta.title, tagline: meta.tagline, image: worldImage(world), group: bereichVonKapitel(chapter.id, chapter.universe) });
      }
      return { id: chapter.id, title: chapter.title, description: chapter.description, world };
    });
    return {
      groups: BEREICHE.map((area) => ({ id: area.id, label: area.label, kurz: area.kurz })),
      worlds: [...worlds.values()],
      chapters,
      tasks: raw.tasks.map((task) => ({ id: task.id, title: task.title, chapterId: task.chapterId, course: task.course, pflicht: isPrerequisite(task), playable: isPlayable(task) })),
      // nur für Admins: Level im Entwurf (Abzeichen; Freigeben erst nach dem Veröffentlichen)
      ...(raw.draftTaskIds?.length ? { draftTaskIds: raw.draftTaskIds } : {}),
    };
  },
};

/** Blockansicht für Entwürfe aus Blöcken (CourseCellDialog); lädt erst bei Bedarf (Blockly ist groß) */
export const BlockPreview: ComponentType<{ workspace?: unknown; program?: unknown }> | null =
  lazy(() => import("@schule/kurse/src/ui/course/BlockPreview")) as unknown as ComponentType<{ workspace?: unknown; program?: unknown }>;

/** Pflicht-Level öffnen sich der Reihe nach (src/course/access.ts isTaskUnlocked) */
export const COURSE_SEQUENCE = true;

/** Kurse laufen auch ohne Anmeldung (Hinweis am Kurs-Link); dasselbe steht für Trainingspläne in server/plan-kurse.app.ts */
export const COURSE_GUESTS = false as boolean;
