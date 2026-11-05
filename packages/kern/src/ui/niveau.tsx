// eA/gA (Jahrgang 12/13): Sichtbarkeit nach Kursniveau, Abzeichen „eA“ und Filter „Alle · gA · eA“.
// EINE Regel: inNiveau(eaOnly, niveau) aus src/content/types.ts – nur "gA" blendet eA-only-Inhalte aus.
//  - Kinder: Niveau des Kurses (user.niveau) über den Kontext; ohne Niveau sieht das Kind alles.
//  - Lehrkräfte sehen im Katalog alles; der Filter „gA“ blendet eA-Inhalte aus (Vorgabe: Niveau der gewählten Klasse).
import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import { inNiveau, isEaOnly, locateBlock, type BlockInfo, type Book, type Chapter, type Niveau, type Section } from "@app/src/content";
import { profil } from "@schule/kern/src/shared/profil";

export type NiveauFilter = "all" | "gA" | "eA";

/** Niveau des angemeldeten Kindes (null = alles sichtbar) */
const KidNiveauContext = createContext<Niveau | null>(null);
export function KidNiveauProvider({ niveau, children }: { niveau: Niveau | null | undefined; children: ReactNode }) {
  return <KidNiveauContext.Provider value={niveau ?? null}>{children}</KidNiveauContext.Provider>;
}
export const useKidNiveau = () => useContext(KidNiveauContext);

// --- Filter der Lehrkraft (gemerkt im Browser) ---
const FILTER_KEY = `${profil.storage.dot}.niveau`;
const listeners = new Set<() => void>();
let current: NiveauFilter = (() => {
  try { const value = localStorage.getItem(FILTER_KEY); return value === "gA" || value === "eA" ? value : "all"; } catch { return "all"; }
})();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function setNiveauFilter(value: NiveauFilter) {
  current = value;
  try { localStorage.setItem(FILTER_KEY, value); } catch { /* ohne Speicher */ }
  listeners.forEach((fn) => fn());
}
export function useNiveauFilter(): [NiveauFilter, (value: NiveauFilter) => void] {
  const value = useSyncExternalStore(subscribe, () => current, () => "all" as NiveauFilter);
  return [value, useCallback((next: NiveauFilter) => setNiveauFilter(next), [])];
}

/** wirksames Niveau für die Sichtbarkeit: Kind = Kurs des Kindes, Lehrkraft = Filter (nur „gA“ blendet aus) */
export function useVisibleNiveau(role: "student" | "teacher"): Niveau | null {
  const kid = useKidNiveau();
  const [filter] = useNiveauFilter();
  return role === "student" ? kid : filter === "gA" ? "gA" : null;
}

/** Kapitel mit nur den für dieses Niveau sichtbaren Abschnitten/Übungen (Kennzeichen bleiben erhalten; leere Abschnitte entfallen) */
export function chapterFor(chapter: Chapter, niveau: Niveau | null): Chapter {
  if (niveau !== "gA") return chapter;
  const sections = chapter.sections
    .map((section) => ({ ...section, blocks: section.blocks.filter((block) => inNiveau(isEaOnly(chapter, section, block), niveau)) }))
    .filter((section) => section.blocks.length > 0);
  return sections.length === chapter.sections.length && sections.every((s, i) => s.blocks.length === chapter.sections[i].blocks.length) ? chapter : { ...chapter, sections };
}

/** Buch mit nur den für dieses Niveau sichtbaren Kapiteln (Identität bleibt erhalten, wenn nichts ausgeblendet wird) */
export function bookFor(book: Book, niveau: Niveau | null): Book {
  if (niveau !== "gA") return book;
  const chapters = book.chapters.map((chapter) => chapterFor(chapter, niveau)).filter((chapter) => chapter.sections.length > 0);
  return chapters.length === book.chapters.length && chapters.every((c, i) => c === book.chapters[i]) ? book : { ...book, chapters };
}

/** Ist der Kapitel-/Abschnitts-/Block-Eintrag nur eA? */
export const eaChapter = (chapter: Chapter) => chapter.level === "eA";
export const eaSection = (chapter: Chapter, section: Section) => chapter.level === "eA" || section.level === "eA";
export const eaBlock = (chapter: Chapter, section: Section, block: BlockInfo) => isEaOnly(chapter, section, block);

/** Kapitel mit eA-Anteil (nicht komplett eA): einzelne eA-Abschnitte oder -Übungen */
export const eaPart = (chapter: Chapter) => chapter.level !== "eA" && chapter.sections.some((section) => section.level === "eA" || section.blocks.some((block) => block.level === "eA"));

/** Kleines Abzeichen „eA“ (nur erhöhtes Niveau); `part` = „enthält eA-Inhalte“ */
export function EaBadge({ part = false }: { part?: boolean }) {
  return (
    <span className={"badge ea" + (part ? " part" : "")} title={part ? "Enthält Übungen nur für das erhöhte Niveau (eA)" : "Nur erhöhtes Niveau (eA, Leistungskurs)"}>
      {part ? "enthält eA" : "eA"}
    </span>
  );
}

/** Segment „Alle · gA · eA“ für den Katalog der Lehrkraft */
export function NiveauSeg({ className = "" }: { className?: string }) {
  const [filter, setFilter] = useNiveauFilter();
  const options: [NiveauFilter, string, string][] = [["all", "Alle", "Alle Übungen"], ["gA", "gA", "Nur Übungen für beide Kurse (Grundkurs)"], ["eA", "eA", "Alles für den Leistungskurs (gemeinsame und eA-Übungen)"]];
  return (
    <div className={"seg small niveau-seg " + className} role="radiogroup" aria-label="Kursniveau">
      {options.map(([value, label, title]) => (
        <button key={value} type="button" role="radio" aria-checked={filter === value} className={filter === value ? "on" : ""} title={title} onClick={() => setFilter(value)}>{label}</button>
      ))}
    </div>
  );
}

/**
 * Kinder im Grundkurs (gA): kleiner Tag „eA“ an einer zugewiesenen eA-Übung (die Lehrkraft hat sie bewusst verteilt).
 * Für alle anderen (eA-Kurs, Jahrgänge ohne Niveau) und für gemeinsame Übungen erscheint nichts.
 */
export function KidEaTag({ blockId }: { blockId: string | null | undefined }) {
  const niveau = useKidNiveau();
  if (niveau !== "gA" || !blockId || !locateBlock(blockId)?.eaOnly) return null;
  return <> <EaBadge /></>;
}
