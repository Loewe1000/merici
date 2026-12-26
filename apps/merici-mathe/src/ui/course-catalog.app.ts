// Weiche des Kurs-Pakets (packages/kurse/src/ui/teacher-course): Katalog der Lehrkraftseite aus src/kurse/kurse.ts, gruppiert nach Jahrgang.
import type { ComponentType } from "react";
import type { TeacherCatalog } from "@schule/kurse/src/ui/teacher-course/tree";
import { mitBasis } from "@schule/kern/src/basis";
import { books } from "../content";
import { KURSE } from "../kurse/kurse";

export const teacherCatalog = {
  async load(): Promise<TeacherCatalog> {
    const kapitel = books.flatMap((book) => book.chapters);
    return {
      labelGroups: true,
      groups: [...new Set(KURSE.map((k) => k.jahrgang))].sort((a, b) => a - b).map((grade) => ({ id: `jg${grade}`, label: `Jahrgang ${grade}`, grade })),
      worlds: KURSE.map((k) => ({ id: k.id, title: k.titel, group: `jg${k.jahrgang}`, bereich: k.gebiet, thema: kapitel.find((c) => c.id === k.thema)?.title, image: mitBasis(k.bild), einstellungen: k.einstellungen })),
      chapters: KURSE.flatMap((k) => k.kapitel.map((c) => ({ id: c.id, title: c.titel, world: k.id }))),
      tasks: KURSE.flatMap((k) => k.kapitel.flatMap((c) => c.level.map((l) => ({ id: l.id, title: l.titel, chapterId: c.id, course: k.id, pflicht: !l.zusatz, playable: true })))),
    };
  },
};

/** Keine Blockansicht: Die Level werden im Browser geprüft, es gibt keine Programme der Kinder */
export const BlockPreview: ComponentType<{ workspace?: unknown; program?: unknown }> | null = null;

/** Keine Pflichtfolge: Die Oberfläche nennt weder „Pflicht“ noch die Reihenfolge */
export const COURSE_SEQUENCE = false;

/** Kurse laufen auch ohne Anmeldung (Hinweis am Kurs-Link); dasselbe steht für Trainingspläne in server/plan-kurse.app.ts */
export const COURSE_GUESTS = true as boolean;
