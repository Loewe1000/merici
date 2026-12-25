// Weiche des Kurs-Pakets (packages/kurse/src/ui/teacher-course): Katalog der Lehrkraft-Seite und Blockansicht.
// Physik: die Simulations-Kurse aus src/sim/kurse.ts (dieselbe Quelle wie der Server-Katalog, server/course-catalog.app.ts).
// Gruppe = Jahrgang des Kurses (7, 11, 12, 13), darin Zwischenüberschrift je Themengebiet (bereich); Reihenfolge wie im Register.
// Thema = Name des Kapitels im Aufgaben-Katalog.
// Kurs = Welt; Beschreibung und Lernziele fehlen mit Absicht (sie sind für Kinder geschrieben, mit Formeln). Bild: Aufnahme der Simulation (public/kurse, scripts/kurs-vorschaubilder.sh); alle Level spielbar (Zusatz-Level zählen nicht als Pflicht), keine Programme.
import type { ComponentType } from "react";
import type { TeacherCatalog } from "@schule/kurse/src/ui/teacher-course/tree";
import { books } from "../content";
import { pflichtLevel } from "../sim/kern/kurs";
import { KURSE } from "../sim/kurse";

export const teacherCatalog = {
  async load(): Promise<TeacherCatalog> {
    const catalog: TeacherCatalog = { groups: [], worlds: [], chapters: [], tasks: [], labelGroups: true };
    const themaName = (id: string | undefined) => (id ? books.flatMap((book) => book.chapters).find((chapter) => chapter.id === id)?.title : undefined);
    for (const kurs of KURSE) {
      if (!kurs.kapitel.length) continue; // „Kommt bald“: noch nichts freizugeben
      const grade = kurs.jahrgang;
      const group = `jg${grade}`;
      if (!catalog.groups.some((item) => item.id === group)) catalog.groups.push({ id: group, label: `Jahrgang ${grade}`, grade });
      catalog.worlds.push({ id: kurs.id, title: kurs.titel, group, bereich: kurs.gebiet, thema: themaName(kurs.thema), image: `/kurse/${kurs.id}.webp` });
      for (const kapitel of kurs.kapitel) {
        catalog.chapters.push({ id: kapitel.id, title: kapitel.titel, world: kurs.id });
        const pflicht = new Set(pflichtLevel(kapitel.level));
        for (const level of kapitel.level) catalog.tasks.push({ id: level.id, title: level.titel, chapterId: kapitel.id, course: kurs.id, pflicht: pflicht.has(level), playable: true });
      }
    }
    catalog.groups.sort((a, b) => (a.grade ?? 0) - (b.grade ?? 0));
    return catalog;
  },
};

/** Keine Blockansicht: Level werden im Browser geprüft, es gibt keine Programme der Kinder */
export const BlockPreview: ComponentType<{ workspace?: unknown; program?: unknown }> | null = null;

/** Keine Pflichtfolge: Die Lehrkraft steuert nur über Freigaben; die Oberfläche nennt deshalb weder „Pflicht“ noch die Reihenfolge */
export const COURSE_SEQUENCE = false;

/** Kurse laufen auch ohne Anmeldung (Hinweis am Kurs-Link); dasselbe steht für Trainingspläne in server/plan-kurse.app.ts */
export const COURSE_GUESTS = true as boolean;
