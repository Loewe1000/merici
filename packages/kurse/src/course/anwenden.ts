/**
 * Helfer für den Bereich „Anwenden“ und für Knobelaufgaben.
 *
 * Daten: `anwendenMapping.ts` (Aufgabe → Gartenkapitel), `bruecken.ts` (Brückensätze),
 * `areas.ts` (Bereiche). Freischaltung: `access.ts` (`isTaskUnlocked`). Vorrat: `toolboxFocus.ts`.
 * Alle Helfer sind rein und nehmen den Fortschritt als Parameter; Client und Server nutzen dieselben.
 *
 * „Angewandt“ heißt: Eine Anwenden-Aufgabe (nicht Knobelaufgabe) wurde in der aktuellen
 * Version gelöst. „Sicher“ (Lernstand, Phase C) verlangt: Gartenkapitel geschafft UND
 * mindestens eine Anwenden-Aufgabe dieses Kapitels angewandt (`istKapitelAngewandt`).
 */
import type { Task } from "./engine.ts";
import { tasks as allTasks } from "./tasks.ts";
import {
  ANWENDEN_WELTEN,
  bereichVon,
  gartenKapitelId,
  GARTEN_KAPITEL,
  type AnwendenWelt,
  type Bereich,
} from "./areas.ts";
import { BRUECKEN } from "./bruecken.ts";
import { getChapter } from "./course.ts";
import { isPrerequisite } from "./access.ts";

export interface FortschrittZeile {
  taskId: string;
  completed: boolean;
  version?: number;
}
type Aufgabe = Pick<Task, "id" | "version">;

const geloest = (task: Aufgabe, progress: readonly FortschrittZeile[]) =>
  progress.some(
    (row) =>
      row.taskId === task.id &&
      row.completed &&
      (row.version ?? 1) === (task.version ?? 1),
  );

export { bereichVon, type Bereich };

// ---------------------------------------------------------------- Knobelaufgaben

/** Knobelaufgabe (Stern): freiwillig, nie Voraussetzung. Eigenes Feld, unabhängig von `role`. */
export const istKnobel = (task: { knobel?: boolean }) => task.knobel === true;

/**
 * Zählt eine Aufgabe in „x von y Pflichtaufgaben gelöst“ (Lehrkraft)? Pflicht im Garten und in Vertiefen-Welten.
 * Anwenden ist freiwillig (dort steht „angewandt“) und der Spielplatz zählt nicht im Lernstand.
 */
export const zaehltAlsPflicht = (task: { role?: string; knobel?: boolean; universe?: string; chapterId?: string }) =>
  task.role === "core" && !task.knobel && ["erarbeiten", "vertiefen"].includes(bereichVon(task));

/**
 * Wie eine Aufgabe in Listen heißt: „Pflicht“, „Knobelaufgabe“ (Garten, Stern) oder „Zusatzaufgabe“ (freiwillig,
 * Rolle `challenge` oder `transfer` in den anderen Bereichen). „Kür“ gibt es als Wort nicht mehr.
 */
export const aufgabenArt = (task: { role?: string; knobel?: boolean }) =>
  task.knobel ? "Knobelaufgabe" : task.role === "challenge" || task.role === "transfer" ? "Zusatzaufgabe" : "Pflicht";

/** Knobelaufgaben eines Gartenkapitels (leer, solange keine markiert ist). */
export const knobelAufgaben = (chapterId: string, tasks: readonly Task[] = allTasks) =>
  tasks.filter((task) => task.chapterId === chapterId && istKnobel(task));

/** „x von y geknobelt“ für ein Kapitel. */
export function knobelFortschritt(
  chapterId: string,
  progress: readonly FortschrittZeile[],
  tasks: readonly Task[] = allTasks,
) {
  const list = knobelAufgaben(chapterId, tasks);
  return { gesamt: list.length, geloest: list.filter((t) => geloest(t, progress)).length };
}

export { isPrerequisite as istVoraussetzung };

// ---------------------------------------------------------------- Anwenden

/** Alle Anwenden-Aufgaben in Kursreihenfolge. */
export const anwendenAufgaben = (tasks: readonly Task[] = allTasks) =>
  tasks.filter((task) => task.anwendenNach !== undefined && bereichVon(task) === "anwenden");

export interface WeltAufgaben {
  welt: AnwendenWelt;
  tasks: Task[];
}

/**
 * Anwenden-Aufgaben zu einem Gartenkapitel (1 bis 11), nach Welt gruppiert in der Reihenfolge
 * Rakete, Schildkröte, Malroboter. Welten ohne Aufgaben fehlen. Knobelaufgaben nur mit `mitKnobel`.
 */
export function anwendenFuer(
  gartenKapitel: number,
  options: { mitKnobel?: boolean; tasks?: readonly Task[] } = {},
): WeltAufgaben[] {
  const list = anwendenAufgaben(options.tasks ?? allTasks).filter(
    (task) => task.anwendenNach === gartenKapitel && (options.mitKnobel || !istKnobel(task)),
  );
  return ANWENDEN_WELTEN.map((welt) => ({
    welt,
    tasks: list.filter((task) => task.universe === welt),
  })).filter((group) => group.tasks.length > 0);
}

/** Gartenkapitel, zu denen es Anwenden-Aufgaben gibt (aufsteigend). */
export const kapitelMitAnwenden = (tasks: readonly Task[] = allTasks) =>
  [...new Set(anwendenAufgaben(tasks).map((task) => task.anwendenNach!))].sort((a, b) => a - b);

/** Sind alle Pflichtaufgaben des Gartenkapitels gelöst (Bedingung für „Anwenden“ ist frei)? */
export function gartenKapitelGeschafft(
  gartenKapitel: number,
  progress: readonly FortschrittZeile[],
  tasks: readonly Task[] = allTasks,
) {
  const core = tasks.filter(
    (task) =>
      !task.universe &&
      task.chapterId === gartenKapitelId(gartenKapitel) &&
      isPrerequisite(task),
  );
  return core.length > 0 && core.every((task) => geloest(task, progress));
}

export interface AngewandtFortschritt {
  /** Gelöste Anwenden-Aufgaben (ohne Knobelaufgaben). */
  geloest: number;
  /** Alle Anwenden-Aufgaben (ohne Knobelaufgaben). */
  gesamt: number;
}

/** „x von y angewandt“ für ein Gartenkapitel, über alle Welten oder nur für eine. */
export function angewandtFortschritt(
  gartenKapitel: number,
  progress: readonly FortschrittZeile[],
  welt?: AnwendenWelt,
  tasks: readonly Task[] = allTasks,
): AngewandtFortschritt {
  const list = anwendenFuer(gartenKapitel, { tasks })
    .filter((group) => !welt || group.welt === welt)
    .flatMap((group) => group.tasks);
  return { gesamt: list.length, geloest: list.filter((t) => geloest(t, progress)).length };
}

/** „x von y angewandt“ für eine ganze Welt (alle Gartenkapitel). */
export function angewandtFortschrittWelt(
  welt: AnwendenWelt,
  progress: readonly FortschrittZeile[],
  tasks: readonly Task[] = allTasks,
): AngewandtFortschritt {
  const list = anwendenAufgaben(tasks).filter((task) => task.universe === welt && !istKnobel(task));
  return { gesamt: list.length, geloest: list.filter((t) => geloest(t, progress)).length };
}

/** Text für Karten: „3 von 5 angewandt“ (nie „nicht fertig“). */
export const angewandtText = ({ geloest, gesamt }: AngewandtFortschritt) =>
  `${geloest} von ${gesamt} angewandt`;

/** Mindestens eine Anwenden-Aufgabe des Gartenkapitels gelöst (Teil von „sicher“). */
export const istKapitelAngewandt = (
  gartenKapitel: number,
  progress: readonly FortschrittZeile[],
  tasks: readonly Task[] = allTasks,
) => angewandtFortschritt(gartenKapitel, progress, undefined, tasks).geloest > 0;

/** Die Welten, in denen das Kind ein Gartenkapitel schon angewandt hat. */
export const angewandteWelten = (
  gartenKapitel: number,
  progress: readonly FortschrittZeile[],
  tasks: readonly Task[] = allTasks,
): AnwendenWelt[] =>
  anwendenFuer(gartenKapitel, { tasks })
    .filter((group) => group.tasks.some((task) => geloest(task, progress)))
    .map((group) => group.welt);

/** Lehrkraft-Mindestzahl erfüllt? (Anzahl gelöster Anwenden-Aufgaben zu Kapitel n ≥ `mindestens`.) */
export const mindestzahlErfuellt = (
  gartenKapitel: number,
  mindestens: number,
  progress: readonly FortschrittZeile[],
  tasks: readonly Task[] = allTasks,
) => angewandtFortschritt(gartenKapitel, progress, undefined, tasks).geloest >= mindestens;

/** Brückensatz für Welt und Gartenkapitel; ohne eigenen Satz ein allgemeiner. */
export function brueckenSatz(welt: AnwendenWelt, gartenKapitel: number): string {
  const own = BRUECKEN[welt]?.[gartenKapitel];
  if (own) return own;
  const title = getChapter(gartenKapitelId(gartenKapitel))?.title;
  const name = { rakete: "der Rakete", turtle: "der Schildkröte", pixel: "dem Roboter", musik: "Nutrottos Spieluhr" }[welt];
  return `Im Garten hast du das Kapitel „${title ?? gartenKapitel}“ geschafft; hier wendest du es mit ${name} an.`;
}

export { GARTEN_KAPITEL };
