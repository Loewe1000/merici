// Entwürfe im Browser: Zustand (Liste der Veröffentlichten, darf diese Person Entwürfe sehen?) und die Fragen, die Katalog und
// Oberfläche daran stellen. Modul-Zustand wie setNameGuard/setReviewViewer; Seiten abonnieren ihn mit useEntwurfVersion
// (src/ui/entwurf.ts). Ohne geladene Liste gelten Entwürfe als Entwurf (verborgen: fail-closed).
// Die Regel selbst steht in src/shared/entwurf.ts (Server und Browser gleich).
import {
  canSeeDraftsOf, isDraftBlock, isDraftChapter, isDraftCourse, isDraftCourseChapter, NO_PUBLISHED, publishedSetOf, samePublished, showsDrafts,
  type CourseDraftFlags, type DraftBlockLike, type DraftChapterLike, type PublishedList, type PublishedSet,
} from "../shared/entwurf";

let published: PublishedSet = NO_PUBLISHED;
let canSee = false;
let version = 0;
const listeners = new Set<() => void>();
const bump = () => { version++; for (const listener of [...listeners]) listener(); };

export const subscribeEntwurf = (listener: () => void): (() => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
/** Zähler: ändert sich, sobald Liste oder Betrachter wechseln (Seiten rendern dann neu) */
export const entwurfVersion = (): number => version;

/** Darf die angemeldete Person Entwürfe sehen und testen (Admin oder Lehrkraft mit Recht „Aufgaben prüfen“)? Ohne Anmeldung: nein. */
export function setDraftViewer(user: Parameters<typeof canSeeDraftsOf>[0]): void {
  const next = canSeeDraftsOf(user);
  if (next === canSee) return;
  canSee = next;
  bump();
}
export const draftsVisible = (): boolean => canSee;

/** Liste der Veröffentlichten vom Server (null = unbekannt: alle Entwürfe bleiben verborgen) */
export function setPublishedList(list: Partial<PublishedList> | null): void {
  const next = list ? publishedSetOf(list) : NO_PUBLISHED;
  if (samePublished(next, published)) return;
  published = next;
  bump();
}
export const publishedNow = (): PublishedSet => published;

/** Kapitel im Entwurf (im Code markiert, nicht veröffentlicht)? */
export const chapterIsDraft = (chapter: DraftChapterLike): boolean => isDraftChapter(chapter, published);
/** Übung im Entwurf (ihr Kapitel oder sie selbst)? */
export const blockIsDraft = (chapter: DraftChapterLike, block: DraftBlockLike): boolean => isDraftBlock(chapter, block, published);
/** Kurs im Entwurf (Kurs-Paket; `flags` aus dem Katalog der App)? */
export const courseIsDraft = (flags: CourseDraftFlags | undefined, courseId: string): boolean => isDraftCourse(flags, courseId, published);
/** Kurskapitel im Entwurf? */
export const courseChapterIsDraft = (flags: CourseDraftFlags | undefined, chapterId: string | undefined): boolean => isDraftCourseChapter(flags, chapterId, published);

/**
 * Soll das Kapitel in Listen stehen? Kein Entwurf: immer. Entwurf: nur Berechtigte in der Lehrkraft-Ansicht (`asTeacher`);
 * für Kinder, die Kindersicht und Lehrkräfte ohne Recht ist es gar nicht da (auch kein „kommt noch“).
 */
export const chapterShown = (chapter: DraftChapterLike, asTeacher: boolean): boolean => !chapterIsDraft(chapter) || showsDrafts(canSee, asTeacher);
/** Wie chapterShown für eine einzelne Übung (Kapitel samt Übung prüfen) */
export const blockShown = (chapter: DraftChapterLike, block: DraftBlockLike, asTeacher: boolean): boolean => !blockIsDraft(chapter, block) || showsDrafts(canSee, asTeacher);

/**
 * Kapitel für diese Ansicht: ohne die Entwürfe, die sie nicht zeigt (Kinder, Kindersicht, Lehrkräfte ohne Recht); Abschnitte ohne
 * Übung entfallen dann. undefined = das ganze Kapitel ist ein Entwurf, den diese Ansicht nicht zeigt. Berechtigte in der
 * Lehrkraft-Ansicht (`asTeacher`) bekommen das Kapitel unverändert.
 */
export function chapterForDrafts<B extends DraftBlockLike, S extends { blocks: B[] }, C extends DraftChapterLike & { sections: S[] }>(chapter: C, asTeacher: boolean): C | undefined {
  if (!chapterShown(chapter, asTeacher)) return undefined;
  if (showsDrafts(canSee, asTeacher)) return chapter;
  if (!chapter.sections.some((section) => section.blocks.some((block) => blockIsDraft(chapter, block)))) return chapter;
  const sections = chapter.sections
    .map((section) => ({ ...section, blocks: section.blocks.filter((block) => !blockIsDraft(chapter, block)) }))
    .filter((section) => section.blocks.length > 0);
  return { ...chapter, sections };
}

// Zuweisen-Ansichten (Aufgaben verteilen, Übungen wählen, Plan/Serie): Entwürfe sind dort für alle weg, auch für Berechtigte
// (Zuweisen geht nur für Veröffentlichtes). Je Buch und Entwurfs-Stand einmal berechnet, damit Verweise stabil bleiben.
const withoutDraftsCache = new WeakMap<object, { v: number; book: object }>();
export function bookWithoutDrafts<K extends { chapters: Array<DraftChapterLike & { sections: Array<{ blocks: DraftBlockLike[] }> }> }>(book: K): K {
  const hit = withoutDraftsCache.get(book);
  if (hit && hit.v === version) return hit.book as K;
  const chapters = book.chapters.map((chapter) => chapterForDrafts(chapter as never, false) as typeof chapter | undefined).filter((chapter): chapter is NonNullable<typeof chapter> => !!chapter);
  const same = chapters.length === book.chapters.length && chapters.every((chapter, i) => chapter === book.chapters[i]);
  const result = same ? book : { ...book, chapters };
  withoutDraftsCache.set(book, { v: version, book: result });
  return result;
}
