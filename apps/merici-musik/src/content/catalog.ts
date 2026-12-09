// Katalog der Bücher: Jahrgang 5 bis 7 (Musiktheorie, Bücher `jg5`, `jg6`, `jg7`). Bücher ohne Übungen fehlen, bis ihr erstes Kapitel gefüllt ist
// (siehe musik/gliederung.ts und musik/kapitel/).
import { musikBuecher } from "./musik/defs";
import type { Book } from "./types";

/**
 * Entwürfe: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe, nur Admins) für Kinder und alle Lehrkräfte da, ohne neuen Deploy.
 * Neue Kapitel hier eintragen; neue Abschnitte eines schon veröffentlichten Kapitels über ENTWURF_ABSCHNITTE (ihre Übungen
 * werden einzeln Entwurf).
 */
export const ENTWURF_KAPITEL: ReadonlySet<string> = new Set(["jg5-1", "jg5-2", "jg5-3", "jg6-1", "jg6-2", "jg6-3", "jg6-4", "jg6-5", "jg7-1", "jg7-2", "jg7-3", "jg7-4", "jg7-5"]);
/** Abschnitte (Kapitel-ID und Nummer), deren Übungen Entwurf sind */
export const ENTWURF_ABSCHNITTE: ReadonlySet<string> = new Set<string>();

for (const book of musikBuecher) for (const chapter of book.chapters) {
  if (ENTWURF_KAPITEL.has(chapter.id)) chapter.entwurf = true;
  for (const section of chapter.sections) if (ENTWURF_ABSCHNITTE.has(`${chapter.id} ${section.number}`)) for (const block of section.blocks) block.entwurf = true;
}

/** Alle Bücher. Weitere Bücher hier anhängen, Block-IDs müssen buchübergreifend eindeutig sein. */
export const books: Book[] = [...musikBuecher];
