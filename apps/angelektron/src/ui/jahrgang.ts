// Gewählter Jahrgang unter „Frei üben“ (Umschalter „Klasse 7 · 11 · 12/13“ in Book.tsx ChapterGrid), damit auch die Simulations-Kurse
// danach sortieren: Kinder sehen die Kurse des Jahrgangs, den sie gerade gewählt haben, sonst den ihrer Klasse.
// Gespeichert wird „eigenerJahrgang|gewählt“ (so überlebt keine Wahl eines anderen Kindes am selben Gerät).
import { useSyncExternalStore } from "react";
import { bookGradeOf } from "@schule/kern/src/shared/grades";
import { books, isReady, type Book } from "../content";
import { profil } from "@schule/kern/src/shared/profil";

export const BOOK_TAB_KEY = `${profil.storage.dot}.book`;
const EREIGNIS = "schule:jahrgang";

/** Jahrgänge ohne fertige Übung (im Aufbau) zählen nicht */
export const bookReady = (book: Book) => book.chapters.some((chapter) => chapter.sections.some((section) => section.blocks.some((block) => isReady(block.id))));

/** Buch der eigenen Klasse (höchster Jahrgang zuerst), 13 → Buch „12/13“ */
export function eigenesBuch(grades: readonly number[], shown: readonly Book[] = books): Book | undefined {
  return [...grades].sort((a, b) => b - a).map((grade) => shown.find((book) => book.grade === bookGradeOf(grade))).find(Boolean);
}

/** Vorgewähltes Buch: die gespeicherte Wahl (nur solange der eigene Jahrgang gleich bleibt), sonst das eigene, sonst `fallback` */
export function gewaehltesBuch(shown: readonly Book[], grades: readonly number[], istKind: boolean): Book | undefined {
  const own = eigenesBuch(grades, shown);
  const ownId = istKind ? own?.id ?? "" : "";
  let stored: string | null = null;
  try { stored = localStorage.getItem(BOOK_TAB_KEY); } catch { /* ohne Speicher */ }
  const [storedOwn, chosen] = stored?.includes("|") ? stored.split("|") : [istKind ? null : "", stored];
  if (chosen && storedOwn === ownId && shown.some((book) => book.id === chosen)) return shown.find((book) => book.id === chosen);
  return own ?? shown[0];
}

export function merkeBuch(ownId: string, id: string): void {
  try { localStorage.setItem(BOOK_TAB_KEY, `${ownId}|${id}`); } catch { /* ohne Speicher */ }
  window.dispatchEvent(new Event(EREIGNIS));
}

function abonniere(listener: () => void): () => void {
  window.addEventListener(EREIGNIS, listener);
  window.addEventListener("storage", listener);
  return () => { window.removeEventListener(EREIGNIS, listener); window.removeEventListener("storage", listener); };
}

/**
 * Jahrgang (des Katalogs, 12/13 als 12), dessen Kurse ein Kind sieht. null = nicht einschränken
 * (Lehrkraft, Gast, Kind ohne Jahrgang und ohne Wahl).
 */
export function useKursJahrgang(grades: readonly number[] | null | undefined): number | null {
  const key = (): string => {
    if (!grades) return "";
    const shown = books.filter(bookReady);
    return String(gewaehltesBuch(shown, grades, true)?.grade ?? "");
  };
  const value = useSyncExternalStore(abonniere, key, () => "");
  return value ? Number(value) : null;
}
