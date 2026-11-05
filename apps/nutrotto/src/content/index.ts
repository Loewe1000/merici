// Öffentliche Schnittstelle des Inhalts: Katalog, Übungen (Block-Definitionen), Stand/Fortschritt, Übungsrunde.
export * from "./types";
export * from "./progress";
export { blockDefs, getBlockDef, getExercise, registerBuiltinDef } from "./blocks";
export { contentKey, dataKey, generateTask, hash, taskFromSeed, taskKey } from "./registry";
export { practiceNote } from "./progress";
export { BlockSession, contextOf, drawFresh, type Adjustment, type BlockSessionSnapshot, type SessionTask } from "./session";
export { createRng } from "./rng";
export { activeNameGuard, blockedFictionalNames, guardTask, setNameGuard } from "@schule/kern/src/content/names";
export { books } from "./catalog";
export { KODIER_BOOK_ID, KODIER_KIND } from "./kodier/defs";

import { books } from "./catalog";
import { getBlockDef } from "./blocks";
import { isEaOnly, type BlockInfo, type Book, type Chapter, type Section } from "./types";

export interface BlockLocation {
  book: Book;
  chapter: Chapter;
  section: Section;
  block: BlockInfo;
  /** nur erhöhtes Niveau (eA)? Kapitel → Abschnitt → Block erben (Jahrgang 12/13) */
  eaOnly: boolean;
}

/** Platzhalter, solange es noch kein Buch gibt (leerer Katalog) – damit die Oberfläche nicht an books[0] scheitert */
export const EMPTY_BOOK: Book = { id: "leer", title: "", chapters: [] };

const locations = new Map<string, BlockLocation>();
function indexBook(book: Book) {
  for (const chapter of book.chapters) {
    for (const section of chapter.sections) {
      for (const block of section.blocks) {
        if (locations.has(block.id)) throw new Error(`Block-ID doppelt in den Büchern: ${block.id}`);
        locations.set(block.id, { book, chapter, section, block, eaOnly: isEaOnly(chapter, section, block) });
      }
    }
  }
}
for (const book of books) indexBook(book);

/** Hängt ein weiteres Buch an (neue Themen; in Tests ein Prüfkatalog). Block-IDs müssen eindeutig bleiben. */
export function addBook(book: Book) {
  indexBook(book);
  books.push(book);
}

/** Kapitel/Abschnitt/Info zu einer Block-ID */
export function locateBlock(id: string): BlockLocation | undefined {
  return locations.get(id);
}

/** Hat der Block schon Aufgaben (einen Generator)? */
export function isReady(id: string): boolean {
  return getBlockDef(id) !== undefined;
}
