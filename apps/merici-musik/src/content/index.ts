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
export { MUSIK_BOOK_ID, MUSIK_KIND } from "./musik/defs";
export * from "./check";
export type { Content, GapInput, GapVerdict, Step } from "@schule/luecken/src/content/types";

import { activeNameGuard, guardTask } from "@schule/kern/src/content/names";
import type { Task } from "./types";
import { spielZuBlock } from "@schule/kern/src/spiele";
import "../spiele";
import { books } from "./catalog";
import { getBlockDef } from "./blocks";
import { blockIsDraft, draftsVisible } from "@schule/kern/src/content/entwurf";
import { isReadyWith, isViewableWith } from "@schule/kern/src/shared/entwurf";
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

const hasTasks = (id: string): boolean => getBlockDef(id) !== undefined || spielZuBlock(id) !== null;

/** Ist die Übung (oder ihr Kapitel) ein Entwurf, der noch nicht veröffentlicht ist? */
export function isDraftBlockId(id: string): boolean {
  const place = locations.get(id);
  return place ? blockIsDraft(place.chapter, place.block) : false;
}

/**
 * Ist die Übung übbar (Kinder, Zuweisen, Pläne, Serien, Challenges)? Sie hat Aufgaben (einen Generator) und ist kein Entwurf.
 * Entwürfe sind hier für alle zu, auch für Admins: Zuweisen bleibt gesperrt. Zum Testen dient isViewable.
 */
export function isReady(id: string): boolean {
  return isReadyWith(hasTasks(id), isDraftBlockId(id));
}

/** Darf die Person die Übung öffnen und üben? Wie isReady, aber Admins auch bei Entwürfen. */
export function isViewable(id: string): boolean {
  return isViewableWith(hasTasks(id), isDraftBlockId(id), draftsVisible());
}

/** Spiel-Übung (Abschnitt „Knobeln und Spielen“): kein Aufgabengenerator, BlockPage zeigt das Spiel; nicht verteilbar */
export const isGameBlock = (id: string): boolean => spielZuBlock(id) !== null;

export { chapterForDrafts, chapterIsDraft, chapterShown, blockShown, draftsVisible, setDraftViewer, setPublishedList } from "@schule/kern/src/content/entwurf";

/** Gespeicherte Aufgabe einer Serie zeigen, wie generateTask sie zeigen würde: Namenssperre (nur Anzeige) */
export const storedTask = (task: Task): Task => guardTask(structuredClone(task), activeNameGuard());
/** Schritte einer Aufgabe im Ergebnis: Dieses Fach sendet das Feld `steps` nicht */
export const stepsOf = (_task: Task): { steps?: number } => ({});
