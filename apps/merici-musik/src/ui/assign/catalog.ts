// Katalog-Hilfen für „Aufgaben verteilen“: ein kombinierter Katalog aus allen Büchern; fertige Übungen je Kapitel/Abschnitt, dreistufige Auswahl,
// Kurzbeschreibung einer Auswahl („Kapitel 1 komplett · 2 aus 1.3“), Suche mit Kapitel- und Abschnitts-Treffern.
import { books as allBooks, isGameBlock, isReady, locateBlock, type BlockInfo, type Book, type Chapter, type Section } from "../../content";
import { bookWithoutDrafts, entwurfVersion } from "@schule/kern/src/content/entwurf";
import type { BlockClassStatus, ClassCatalogStatus } from "../../shared/api-types";
import { normalize } from "../BlockPicker";
import { bookGradeOf } from "@schule/kern/src/shared/grades";

/** Jahrgänge, die es gibt (Auswahl „Klasse 5 ▾“, assign/GradePicker): die Jahrgänge der Bücher in der Gliederung, aufsteigend (12 steht für „Jahrgang 12/13“) */
export const GRADES: number[] = [...new Set(allBooks.map((book) => book.grade).filter((grade): grade is number => !!grade))].sort((a, b) => a - b);

/** verteilbar: fertig und kein Spiel (Spiele gibt es nur zum freien Üben) */
export const readySectionIds = (section: Section) => section.blocks.filter((block) => isReady(block.id) && !isGameBlock(block.id)).map((block) => block.id);
export const readyChapterIds = (chapter: Chapter) => chapter.sections.flatMap(readySectionIds);

/** Hat das Buch mindestens eine fertige Übung? Bücher ohne fertige Übung (im Aufbau) werden nicht angeboten. */
export const bookHasReady = (book: Book) => book.chapters.some((chapter) => readyChapterIds(chapter).length > 0);

/** Alle Bücher ohne Entwürfe: Zuweisen, Plan, Serie und Auswahl kennen nur Veröffentlichtes. Seiten rufen useEntwurfVersion(), damit sie neu zeichnen. */
export const shownBooks = (): Book[] => allBooks.map(bookWithoutDrafts);

/** Der kombinierte Katalog: alle Bücher mit fertigen Übungen als ein Buch (bei nur einem Buch dieses selbst). Je Entwurfs-Stand einmal gebaut. */
let catalogCache: { v: number; book: Book } | null = null;
export function catalogBook(): Book {
  if (catalogCache && catalogCache.v === entwurfVersion()) return catalogCache.book;
  const readyBooks = shownBooks().filter(bookHasReady);
  const book: Book = readyBooks.length === 1 ? readyBooks[0] : { id: "katalog", title: "Katalog", chapters: readyBooks.flatMap((item) => item.chapters) };
  catalogCache = { v: entwurfVersion(), book };
  return book;
}

/** Katalog eines Jahrgangs (nur Bücher mit `grade` und fertigen Übungen) */
export const bookForGrade = (grade: number): Book | undefined => shownBooks().find((book) => book.grade === bookGradeOf(grade) && bookHasReady(book));

/** Jahrgang des Kapitels (Kapitel-Nummern beginnen in jedem Jahrgang neu) */
export const gradeOfChapter = (chapter: Chapter): number | undefined => allBooks.find((book) => book.chapters.some((item) => item.id === chapter.id))?.grade;

export const sectionName = (section: Section) => (section.number ? `${section.number} ${section.title}` : section.title);

export type Tri = "none" | "some" | "all";

export function tri(ids: readonly string[], selected: ReadonlySet<string>): Tri {
  let count = 0;
  for (const id of ids) if (selected.has(id)) count++;
  return count === 0 ? "none" : count === ids.length ? "all" : "some";
}

/** „Kapitel 1 komplett · 1.3 komplett · 2 aus 1.4“ */
export function summarize(ids: readonly string[]): string {
  const set = new Set(ids);
  if (!set.size) return "Nichts ausgewählt";
  const parts: string[] = [];
  for (const book of shownBooks()) {
    for (const chapter of book.chapters) {
      const chapterIds = readyChapterIds(chapter);
      const state = tri(chapterIds, set);
      if (state === "none") continue;
      const where = allBooks.length > 1 && [...set].some((id) => locateBlock(id)?.book.id !== book.id) ? ` (${book.title})` : "";
      if (state === "all") { parts.push(`Kapitel ${chapter.number}${where} komplett`); continue; }
      for (const section of chapter.sections) {
        const sectionIds = readySectionIds(section);
        const inner = tri(sectionIds, set);
        const name = section.number || "Streifzug";
        if (inner === "all") parts.push(`${name} komplett`);
        else if (inner === "some") parts.push(`${sectionIds.filter((id) => set.has(id)).length} aus ${name}`);
      }
    }
  }
  return parts.join(" · ");
}

export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Überschrift einer Auswahl: ganzes Kapitel, ganzer Abschnitt, eine Übung – sonst „5 Übungen“ */
export function selectionLabel(ids: readonly string[]): string {
  if (ids.length === 1) return `„${locateBlock(ids[0])?.block.title ?? ids[0]}“`;
  const set = new Set(ids);
  for (const book of shownBooks()) {
    for (const chapter of book.chapters) {
      const chapterIds = readyChapterIds(chapter);
      if (chapterIds.length === set.size && tri(chapterIds, set) === "all") return `Kapitel ${chapter.number} · ${chapter.title}`;
      for (const section of chapter.sections) {
        const sectionIds = readySectionIds(section);
        if (sectionIds.length === set.size && tri(sectionIds, set) === "all") return sectionName(section);
      }
    }
  }
  return plural(ids.length, "Übung", "Übungen");
}

/** Vorschlag für den Titel einer Aufgabenserie bzw. eines Trainingsplans */
export function defaultTitle(ids: readonly string[]): string {
  if (ids.length === 1) return locateBlock(ids[0])?.block.title ?? "Aufgabenserie";
  const set = new Set(ids);
  const names: string[] = [];
  for (const book of shownBooks()) {
    for (const chapter of book.chapters) {
      if (tri(readyChapterIds(chapter), set) === "all") { names.push(`Kapitel ${chapter.number}: ${chapter.title}`); continue; }
      for (const section of chapter.sections) if (tri(readySectionIds(section), set) !== "none") names.push(section.title);
    }
  }
  return [...new Set(names)].slice(0, 3).join(", ").slice(0, 110) || "Aufgabenserie";
}

/** Übungen in Buchreihenfolge */
export function inBookOrder(ids: Iterable<string>): string[] {
  const set = new Set(ids);
  return shownBooks().flatMap((book) => book.chapters.flatMap(readyChapterIds)).filter((id) => set.has(id));
}

// ---------------------------------------------------------------------------
// Stand einer Klasse

export const statusOf = (status: ClassCatalogStatus | null, id: string): BlockClassStatus => status?.blocks[id] ?? {};

/** Summen einer Gruppe: freigegeben, (offene) Hausaufgaben */
export function groupStatus(ids: readonly string[], status: ClassCatalogStatus | null) {
  let released = 0;
  let homework = 0;
  for (const id of ids) {
    const s = statusOf(status, id);
    if (s.released) released++;
    if (s.homework?.open) homework++;
  }
  return { released, homework, total: ids.length };
}

// ---------------------------------------------------------------------------
// Suche

interface Entry { chapter: Chapter; section: Section; block: BlockInfo; hay: string; titleHay: string }

const indexByBook = new WeakMap<Book, Entry[]>();
function entries(book: Book): Entry[] {
  let list = indexByBook.get(book);
  if (!list) {
    list = book.chapters.flatMap((chapter) => chapter.sections.flatMap((section) => section.blocks
      .filter((block) => isReady(block.id) && !isGameBlock(block.id))
      .map((block) => ({
        chapter, section, block,
        titleHay: normalize(block.title),
        hay: normalize(`${block.title} ${block.description} ${section.title} ${chapter.title}`),
      }))));
    indexByBook.set(book, list);
  }
  return list;
}

export interface SearchResult {
  /** „Kapitel 4“ bzw. Kapiteltitel getroffen */
  chapters: Chapter[];
  /** Abschnittstitel getroffen (höchstens 3) */
  sections: { chapter: Chapter; section: Section }[];
  /** Übungen: erst Treffer im Titel, dann die übrigen, jeweils in Buchreihenfolge (die Liste gruppiert nach Abschnitten) */
  blockIds: string[];
  /** so viele der blockIds sind Treffer im Titel (die ersten) */
  titleHits: number;
}

/** Suche im Katalog (ein Buch, meist `catalogBook`): Wörter müssen alle vorkommen; „Kapitel 4“/„Kap. 4“ grenzt auf das Kapitel ein. */
export function search(book: Book, query: string): SearchResult {
  let text = normalize(query.trim());
  let chapterNumber: string | null = null;
  const match = /\bkap(?:itel)?\.?\s*(\d+)\b/.exec(text);
  if (match) { chapterNumber = match[1]; text = text.replace(match[0], " "); }
  const words = text.split(/\s+/).filter(Boolean);
  const phrase = words.join(" ");

  const chapters = chapterNumber !== null
    ? book.chapters.filter((chapter) => chapter.number === chapterNumber && !words.length)
    : phrase.length >= 3 ? book.chapters.filter((chapter) => normalize(chapter.title).includes(phrase)) : [];
  const sections = phrase.length >= 3
    ? book.chapters.flatMap((chapter) => chapter.sections.map((section) => ({ chapter, section })))
      .filter(({ chapter, section }) => (chapterNumber === null || chapter.number === chapterNumber) && normalize(section.title).includes(phrase) && readySectionIds(section).length > 0)
      .slice(0, 3)
    : [];
  const hits = entries(book)
    .filter((entry) => (chapterNumber === null || entry.chapter.number === chapterNumber) && words.every((word) => entry.hay.includes(word)));
  // Treffer im Titel vor Treffern nur in Beschreibung/Abschnitt (je Gruppe Buchreihenfolge)
  // Titel-Treffer = ein Wort des Titels beginnt mit dem Suchwort (nicht „begründen“ für „runden“)
  const inTitle = (entry: Entry) => words.every((word) => (" " + entry.titleHay).includes(" " + word));
  const titled = hits.filter(inTitle);
  const blockIds = [...titled, ...hits.filter((entry) => !inTitle(entry))].map((entry) => entry.block.id);
  return { chapters: chapters.filter((chapter) => readyChapterIds(chapter).length > 0), sections, blockIds, titleHits: titled.length };
}
