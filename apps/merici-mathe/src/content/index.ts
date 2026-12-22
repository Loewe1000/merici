// Öffentliche Schnittstelle des Inhalts: Katalog, Block-Generatoren, Prüfung, Anpassung, Übungsrunde.
export * from "./types";
export * from "./check";
export { isCellGrid, shareProblems, shareText, wholeTotal } from "@schule/luecken/src/content/share";
export * from "@schule/luecken/src/content/constr";
export { chainTex, cmdTextToTex, inlineToTex, join as joinTex, m, mathToText, mi, opTex, plainToTex, renderMath, texNum, textWithMath, type ChainLine, type TexArg } from "@schule/luecken/src/content/math";
export { formatTerm, parseTerm, termInputText, equivalentTerms } from "@schule/luecken/src/content/term";
export { formatInterval, intervalInputText } from "@schule/luecken/src/content/interval";
export * from "./progress";
export * from "@schule/luecken/src/content/tools";
export { klasse5 } from "./catalog";
export { klasse6 } from "./catalog6";
export { klasse7 } from "./catalog7";
export { klasse8 } from "./catalog8";
export { klasse9 } from "./catalog9";
export { klasse10 } from "./catalog10";
export { klasse11 } from "./catalog11";
export { klasse12 } from "./catalog12";
import { activeMethodPrefs, resolveMethods } from "@schule/luecken/src/content/methods";
import { activeNameGuard, guardTask } from "@schule/kern/src/content/names";
import type { Task } from "./types";
import { spielZuBlock } from "@schule/kern/src/spiele";
import "../spiele";
export { blockDefs, getBlockDef, getBuiltinBlockDef, getBuiltinTemplate, getGeneratorDef, registerBuiltinDef } from "./blocks/index";
export { applyTextFixes, countTextFixHits, setTextFixes, textFixesOf, withoutTextFixes, type TextFix } from "@schule/luecken/src/content/textfix";
export { contentKey, generateTask, setTemplateVersionResolver, taskFromSeed, taskKey } from "./blocks/registry";
export { BlockSession, contextOf, drawFresh, type Adjustment, type BlockSessionSnapshot, type SessionTask } from "./session";
export { createRng } from "./rng";
export { exampleAvailable, makeExample } from "@schule/luecken/src/content/example";
export { activeNameGuard, blockedFictionalNames, guardTask, setNameGuard } from "@schule/kern/src/content/names";
export {
  activeMethodPrefs, byMethod, CALC_METHODS, CALC_OPS, cleanMethodPrefs, comboKey, DEFAULT_METHODS, isCalcMethod, KEY_METHODS, MethodDivergence, parseComboKey,
  resolveMethods, setMethodPrefs, useMethod, type CalcMethod, type CalcMethodCombo, type CalcMethodPrefs, type CalcOp, type KeyMethod, type TaskVariant,
} from "@schule/luecken/src/content/methods";

import { klasse5 } from "./catalog";
import { klasse6 } from "./catalog6";
import { klasse7 } from "./catalog7";
import { klasse8 } from "./catalog8";
import { klasse9 } from "./catalog9";
import { klasse10 } from "./catalog10";
import { klasse11 } from "./catalog11";
import { klasse12 } from "./catalog12";
import { getBlockDef, getBuiltinBlockDef, registerDynamicDef, unregisterDynamicDef } from "./blocks/index";
import { templateBlockDef, type WorkshopTemplate } from "@schule/luecken/src/content/workshop/template";
import { blockIsDraft, draftsVisible } from "@schule/kern/src/content/entwurf";
import { isReadyWith, isViewableWith } from "@schule/kern/src/shared/entwurf";
import { isEaOnly, type BlockInfo, type Book, type Chapter, type ContentLevel, type Section } from "./types";

/** Alle Bücher/Jahrgänge. Weitere Bücher hier anhängen – Block-IDs müssen buchübergreifend eindeutig sein. */
export const books: Book[] = [klasse5, klasse6, klasse7, klasse8, klasse9, klasse10, klasse11, klasse12];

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

/** Ist die Übung (oder ihr Kapitel) ein Entwurf, der noch nicht veröffentlicht ist? (Kapitel und Übung tragen `entwurf` im Katalog) */
export function isDraftBlockId(id: string): boolean {
  const place = locations.get(id);
  return place ? blockIsDraft(place.chapter, place.block) : false;
}

/**
 * Ist die Übung übbar (Kinder, Zuweisen, Pläne, Serien, Challenges)? Sie hat Aufgaben (einen Generator) und ist kein Entwurf.
 * Entwürfe sind hier für alle zu, auch für Berechtigte: Zuweisen bleibt gesperrt. Zum Testen dient isViewable.
 */
export function isReady(id: string): boolean {
  return isReadyWith(hasTasks(id), isDraftBlockId(id));
}

/** Darf die Person die Übung öffnen und üben? Wie isReady, aber Admins und Lehrkräfte mit Recht „Aufgaben prüfen“ auch bei Entwürfen. */
export function isViewable(id: string): boolean {
  return isViewableWith(hasTasks(id), isDraftBlockId(id), draftsVisible());
}

export { chapterForDrafts, chapterIsDraft, chapterShown, blockShown, draftsVisible, setDraftViewer, setPublishedList } from "@schule/kern/src/content/entwurf";

/** Spiel-Übung (Abschnitt „Knobeln und Spielen“): kein Aufgabengenerator, BlockPage zeigt das Spiel; nicht verteilbar */
export const isGameBlock = (id: string): boolean => spielZuBlock(id) !== null;

/** Niveau-Kennzeichnung eines Blocks (geerbt): "eA" oder undefined (= gA und eA) */
export function blockNiveau(id: string): ContentLevel | undefined {
  return locations.get(id)?.eaOnly ? "eA" : undefined;
}
/** Kapitel nur eA (alle Blöcke eA)? */
export const chapterEaOnly = (chapter: Chapter): boolean =>
  chapter.level === "eA" || (chapter.sections.length > 0 && chapter.sections.every((s) => sectionEaOnly(chapter, s)));
/** Abschnitt nur eA (alle Blöcke eA, geerbt)? */
export const sectionEaOnly = (chapter: Chapter, section: Section): boolean =>
  chapter.level === "eA" || section.level === "eA" || (section.blocks.length > 0 && section.blocks.every((b) => b.level === "eA"));
/** Kapitel enthält mindestens einen eA-Block (Kennzeichen „enthält eA-Inhalte“)? */
export const chapterHasEa = (chapter: Chapter): boolean =>
  chapter.sections.some((s) => s.blocks.some((b) => isEaOnly(chapter, s, b)));

// ---------------------------------------------------------------------------
// Werkstatt-Übungen (Vorlagen aus der Datenbank) zur Laufzeit einhängen – Server beim Start/bei Freigabe, Browser nach
// dem Laden von /api/workshop/published. Neue Übungen stehen am Ende ihres Abschnitts; eine Übung mit der ID einer
// eingebauten ersetzt nur deren Generator (Platz, Titel und Statistik bleiben).

export interface WorkshopPlacement {
  /** Block-ID (stabil; bei Ersatz die ID der eingebauten Übung) */
  id: string;
  /** Abschnitt (Section.id), in den eine neue Übung kommt */
  sectionId: string | null;
  template: WorkshopTemplate;
}

const workshopIds = new Set<string>();
/** Titel, Beschreibung und Stufentexte eingebauter Übungen, solange eine Werkstatt-Vorlage sie ersetzt */
const replacedOriginals = new Map<string, Pick<BlockInfo, "title" | "description" | "levels">>();

/** Stufen der eingebauten Übung (auch während eine Werkstatt-Vorlage sie ersetzt) – für die Prüfung „Ersatz hat nicht weniger Stufen“ */
export function builtinLevelKeys(id: string): number[] {
  const original = replacedOriginals.get(id);
  const def = getBuiltinBlockDef(id);
  if (def) return [...def.levels];
  const levels = original?.levels ?? locations.get(id)?.block.levels ?? {};
  return Object.keys(levels).map(Number);
}

/** Hängt eine Werkstatt-Übung ein (oder aktualisiert sie). Liefert eine Fehlermeldung oder null. */
export function registerWorkshopBlock(entry: WorkshopPlacement): string | null {
  const existing = locations.get(entry.id);
  const isReplacement = existing && !workshopIds.has(entry.id);
  const levelTexts = Object.fromEntries(Object.entries(entry.template.levels).map(([level, spec]) => [Number(level), spec?.label || "Stufe " + level])) as BlockInfo["levels"];
  if (isReplacement) {
    // Titel, Beschreibung und Stufentexte kommen jetzt aus der Vorlage; das Original merken wir fürs Zurückziehen
    const info = existing.block;
    if (!replacedOriginals.has(entry.id)) replacedOriginals.set(entry.id, { title: info.title, description: info.description, levels: info.levels });
    info.title = entry.template.title;
    info.description = entry.template.description ?? "";
    info.levels = levelTexts;
    registerDynamicDef(templateBlockDef(entry.id, entry.template));
    return null;
  }
  // neue Übung: an den gewünschten Abschnitt hängen (vorher ggf. vom alten Platz lösen)
  let target: { book: Book; chapter: Chapter; section: Section } | null = null;
  for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections) if (section.id === entry.sectionId) target = { book, chapter, section };
  if (!target) return `Abschnitt „${entry.sectionId}“ gibt es nicht.`;
  unregisterWorkshopBlock(entry.id);
  const info: BlockInfo = {
    id: entry.id,
    title: entry.template.title,
    description: entry.template.description ?? "",
    coverage: "extra",
    levels: levelTexts,
    typeHint: "Werkstatt",
    digital: "gut",
  };
  target.section.blocks.push(info);
  locations.set(entry.id, { ...target, block: info, eaOnly: isEaOnly(target.chapter, target.section, info) });
  workshopIds.add(entry.id);
  registerDynamicDef(templateBlockDef(entry.id, entry.template));
  return null;
}

/** Nimmt eine Werkstatt-Übung heraus (eine ersetzte eingebaute bekommt ihren eigenen Generator zurück). */
export function unregisterWorkshopBlock(id: string) {
  unregisterDynamicDef(id);
  const original = replacedOriginals.get(id);
  if (original) {
    const info = locations.get(id)?.block;
    if (info) Object.assign(info, original);
    replacedOriginals.delete(id);
  }
  if (!workshopIds.has(id)) return;
  const location = locations.get(id);
  if (location) location.section.blocks = location.section.blocks.filter((block) => block.id !== id);
  locations.delete(id);
  workshopIds.delete(id);
}

/** Ist das eine Werkstatt-Übung (neu, nicht Ersatz)? */
export const isWorkshopBlock = (id: string) => workshopIds.has(id);
/** Kommt der Block (ganz oder als Ersatz einer eingebauten Übung) aus der Werkstatt? */
export const isWorkshopManaged = (id: string) => workshopIds.has(id) || replacedOriginals.has(id);

// ---------------------------------------------------------------------------
// Neue Abschnitte der Themen-Moderation (Tabelle workshop_sections): vor den Werkstatt-Übungen einhängen.

export interface WorkshopSectionPlacement {
  id: string;
  chapterId: string;
  /** Abschnitt, hinter den der neue kommt (null/unbekannt = ans Ende des Kapitels) */
  afterId: string | null;
  title: string;
}

const workshopSectionIds = new Set<string>();

/** Hängt einen Werkstatt-Abschnitt ein (oder aktualisiert den Titel). Liefert eine Fehlermeldung oder null. */
export function registerWorkshopSection(entry: WorkshopSectionPlacement): string | null {
  for (const book of books) for (const chapter of book.chapters) {
    const existing = chapter.sections.find((s) => s.id === entry.id);
    if (existing) {
      if (!workshopSectionIds.has(entry.id)) return `Abschnitt „${entry.id}“ ist schon ein eingebauter.`;
      existing.title = entry.title;
      return null;
    }
  }
  const chapter = books.flatMap((book) => book.chapters).find((c) => c.id === entry.chapterId);
  if (!chapter) return `Kapitel „${entry.chapterId}“ gibt es nicht.`;
  const section: Section = { id: entry.id, number: "", title: entry.title, blocks: [] };
  const at = entry.afterId ? chapter.sections.findIndex((s) => s.id === entry.afterId) : -1;
  if (at >= 0) chapter.sections.splice(at + 1, 0, section); else chapter.sections.push(section);
  workshopSectionIds.add(entry.id);
  return null;
}

/** Nimmt einen Werkstatt-Abschnitt heraus (samt Übungen darin, die Werkstatt-Übungen sind). */
export function unregisterWorkshopSection(id: string) {
  if (!workshopSectionIds.has(id)) return;
  for (const book of books) for (const chapter of book.chapters) {
    const section = chapter.sections.find((s) => s.id === id);
    if (!section) continue;
    for (const block of [...section.blocks]) unregisterWorkshopBlock(block.id);
    chapter.sections = chapter.sections.filter((s) => s.id !== id);
  }
  workshopSectionIds.delete(id);
}

/** Ist das ein Werkstatt-Abschnitt? */
export const isWorkshopSection = (id: string) => workshopSectionIds.has(id);

/** Gespeicherte Aufgabe einer Serie zeigen, wie generateTask sie zeigen würde: Namenssperre und Fassung nach der Verfahrenswahl (nur Anzeige) */
export const storedTask = (task: Task): Task => resolveMethods(guardTask(structuredClone(task), activeNameGuard()), activeMethodPrefs());
