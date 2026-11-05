/**
 * Der Garten-Kurs mit den Nutria-Mechaniken (docs/NUTRIA_MECHANIKEN.md, docs/KURS_AUSBAU.md).
 * Die Level, die Karotten nicht mehr „vor“ Nutrotto sammeln oder keine Stationen mehr haben, stehen hier als
 * Dokumente des Levelformats; `tasks.ts` wandelt sie in Aufgaben um und reiht sie in die Kapitel ein.
 */
import type { Task } from "../engine.ts";
import { levelZuTask } from "../levelFormat/convert.ts";
import type { KursLevel } from "./typen.ts";
import { kapitel1bis3 } from "./kapitel1bis3.ts";
import { kapitel4bis6 } from "./kapitel4bis6.ts";
import { kapitel7bis9 } from "./kapitel7bis9.ts";
import { kapitel10bis11 } from "./kapitel10bis11.ts";
import { DUNKEL_KAPITEL, dunkelLevel } from "./dunkel.ts";
import { archivLevel } from "./archiv.ts";

export type { KursLevel } from "./typen.ts";

export const kursLevel: KursLevel[] = [...kapitel1bis3, ...kapitel4bis6, ...kapitel7bis9, ...kapitel10bis11];

export const kursLevelIds: ReadonlySet<string> = new Set(kursLevel.map((eintrag) => eintrag.doc.id));

/** Die Level als Kursaufgaben (Kapitel und Rolle gesetzt; die Reihenfolge legt `tasks.ts` fest). */
export function kursTasks(): Task[] {
  return kursLevel.map(({ kapitel, doc }) => {
    const task = levelZuTask(doc);
    // Die Siegbedingung steht ausdrücklich da (ohne Angabe gälte dieselbe Regel: auf der Fahne stehen, alle Karotten).
    task.cases = task.cases?.map((fall) => ({
      ...fall,
      expected: fall.expected ?? { position: fall.goal, collected: "all" },
    }));
    task.expected = task.cases?.[0].expected ?? task.expected;
    task.chapterId = `kapitel-${kapitel}`;
    if (!doc.rolle) task.role = "core";
    return task;
  });
}

/** Frühere Nutria-Level, die der neue Kurs nicht mehr enthält, als Archivaufgaben. */
export function gartenArchivTasks(): Task[] {
  return archivLevel.map(({ kapitel, doc }) => {
    const task = levelZuTask(doc);
    task.cases = task.cases?.map((fall) => ({
      ...fall,
      expected: fall.expected ?? { position: fall.goal, collected: "all" },
    }));
    task.expected = task.cases?.[0].expected ?? task.expected;
    task.chapterId = `kapitel-${kapitel}`;
    return task;
  });
}

export const dunkelLevelIds: ReadonlySet<string> = new Set(dunkelLevel.map((eintrag) => eintrag.doc.id));

/**
 * Die Level „Im Dunkeln“ (Vertiefen, nur Nutrottos Sicht) als Aufgaben. Sie gehören nicht zu den zwölf Gartenkapiteln:
 * eigenes Kapitel `welt-garten-dunkel`, eigene Pflichtfolge, eigener Vorrat (areas.ts, toolboxFocus.ts, access.ts).
 */
export function dunkelTasks(): Task[] {
  return dunkelLevel.map(({ knobel, doc }) => {
    const task = levelZuTask(doc);
    task.cases = task.cases?.map((fall) => ({
      ...fall,
      expected: fall.expected ?? { position: fall.goal, collected: "all" },
    }));
    task.expected = task.cases?.[0].expected ?? task.expected;
    task.chapterId = DUNKEL_KAPITEL;
    task.role = knobel ? "challenge" : "core";
    if (knobel) task.knobel = true;
    return task;
  });
}
