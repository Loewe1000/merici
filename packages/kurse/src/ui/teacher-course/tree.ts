// Kurs-Baum für die Lehrkraft-Seiten: Welten → Kapitel → Level aus dem Katalog der App (`TeacherCatalog`, geliefert von der Weiche
// `@app/src/ui/course-catalog.app.ts`). Reine Rechnung, ohne Oberfläche. Es gibt ALLE Welten (auch noch nicht spielbare) und die Angabe,
// wie eine Welt freigegeben wird (ganzer Kurs oder Kapitel für Kapitel). Was fachlich ist (Bereiche, Bilder, Pflicht, spielbar),
// steht schon im Katalog; dieses Modul kennt keine App.
import type { KursEinstellung } from "../../shared/kurs-einstellung";
import type { ReleaseScope } from "../../shared/course-teacher";
import { worldReleaseTargets } from "../../shared/course-worlds";

/** Gruppe, in der die Welten der Übersicht stehen (Informatik: die Bereiche; Physik: nur eine, ohne Überschrift) */
export interface CatalogGroup { id: string; label: string; kurz?: string; /** Jahrgang des Katalogs (Physik: Gruppe = Jahrgang); mit Klasse zuerst/vorgewählt */ grade?: number }
export interface CatalogWorld { id: string; title: string; tagline?: string; image?: string; group: string; /** Thema: Name des zugehörigen Kapitels im Aufgaben-Katalog (Physik) */ thema?: string; /** Zwischenüberschrift innerhalb der Gruppe (Physik: Themengebiet) */ bereich?: string; /** Einstellungen, die sich je Klasse festlegen lassen */ einstellungen?: readonly KursEinstellung[] }
export interface CatalogChapter { id: string; title: string; description?: string; world: string }
export interface CatalogTask { id: string; title: string; chapterId?: string; /** Freigabe-Kurs des Levels */ course: string; pflicht: boolean; playable: boolean }
export interface TeacherCatalog {
  groups: CatalogGroup[]; worlds: CatalogWorld[]; chapters: CatalogChapter[]; tasks: CatalogTask[];
  /** Überschrift über jeder Gruppe auch bei nur einer Gruppe (Physik: „Klasse 12/13“) */ labelGroups?: boolean;
  /** nur für Admins: Level, die noch Entwurf sind (Kurse und Kurskapitel vor dem Veröffentlichen) */
  draftTaskIds?: readonly string[];
}

export interface TreeLevel { task: CatalogTask; /** Nummer im Kapitel (1-basiert) */ number: number; pflicht: boolean }
export interface TreeChapter { chapter: CatalogChapter; /** Nummer in der Welt (1-basiert) */ number: number; levels: TreeLevel[]; taskIds: string[]; pflicht: number; /** alle Level noch Entwurf (nur Admins sehen das) */ draft?: boolean }
export interface TreeWorld {
  id: string;
  title: string;
  tagline: string;
  image: string | null;
  group: string;
  thema: string | null;
  bereich: string | null;
  einstellungen: readonly KursEinstellung[];
  chapters: TreeChapter[];
  taskIds: string[];
  pflicht: number;
  /** wie die ganze Welt freigegeben wird: eine Kurs-Zeile oder eine Kapitel-Zeile je Kapitel */
  release: { scope: Exclude<ReleaseScope, "task">; targetIds: string[] };
  /** alle Level lassen sich schon spielen (sonst „bald spielbar“) */
  playable: boolean;
  /** alle Level noch Entwurf (nur Admins sehen das) */
  draft?: boolean;
}

export function courseTree(catalog: TeacherCatalog): TreeWorld[] {
  const drafts = new Set(catalog.draftTaskIds ?? []);
  const allDraft = (ids: readonly string[]) => drafts.size > 0 && ids.length > 0 && ids.every((id) => drafts.has(id));
  const byChapter = new Map<string, CatalogTask[]>();
  for (const task of catalog.tasks) if (task.chapterId) byChapter.set(task.chapterId, [...(byChapter.get(task.chapterId) ?? []), task]);
  // Kurs (Freigabe-Einheit) je Kapitel und Kapitel je Kurs – aus den Leveln
  const courseOf = new Map<string, string>();
  const chaptersOfCourse = new Map<string, string[]>();
  for (const chapter of catalog.chapters) {
    const first = byChapter.get(chapter.id)?.[0];
    if (!first) continue;
    courseOf.set(chapter.id, first.course);
    chaptersOfCourse.set(first.course, [...(chaptersOfCourse.get(first.course) ?? []), chapter.id]);
  }
  const order: string[] = [];
  const grouped = new Map<string, CatalogChapter[]>();
  for (const chapter of catalog.chapters) {
    if (!byChapter.has(chapter.id)) continue;
    if (!grouped.has(chapter.world)) { grouped.set(chapter.world, []); order.push(chapter.world); }
    grouped.get(chapter.world)!.push(chapter);
  }
  const worldInfo = new Map(catalog.worlds.map((world) => [world.id, world]));
  return order.map((id) => {
    const list = grouped.get(id)!;
    const chapters: TreeChapter[] = list.map((chapter, index) => {
      const tasks = byChapter.get(chapter.id)!;
      return {
        chapter, number: index + 1, taskIds: tasks.map((task) => task.id),
        levels: tasks.map((task, i) => ({ task, number: i + 1, pflicht: task.pflicht })),
        pflicht: tasks.filter((task) => task.pflicht).length,
        ...(allDraft(tasks.map((task) => task.id)) ? { draft: true } : {}),
      };
    });
    const info = worldInfo.get(id);
    return {
      id, title: info?.title ?? id, tagline: info?.tagline ?? "", image: info?.image ?? null, group: info?.group ?? catalog.groups[0]?.id ?? "", thema: info?.thema ?? null, bereich: info?.bereich ?? null, einstellungen: info?.einstellungen ?? [],
      chapters, taskIds: chapters.flatMap((chapter) => chapter.taskIds), pflicht: chapters.reduce((sum, chapter) => sum + chapter.pflicht, 0),
      release: worldReleaseTargets({ chapterIds: list.map((chapter) => chapter.id) }, (chapterId) => courseOf.get(chapterId) ?? id, (course) => chaptersOfCourse.get(course) ?? []),
      playable: chapters.every((chapter) => chapter.levels.every((level) => level.task.playable)),
      ...(allDraft(chapters.flatMap((chapter) => chapter.taskIds)) ? { draft: true } : {}),
    };
  });
}

export type Coverage = "all" | "some" | "none";
/** Wie viele der Level sind in der Menge `released`? */
export function coverage(ids: readonly string[], released: ReadonlySet<string>): Coverage {
  const n = ids.filter((id) => released.has(id)).length;
  return n === 0 ? "none" : n === ids.length ? "all" : "some";
}
