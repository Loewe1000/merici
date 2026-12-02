// Katalog der Bücher: Jahrgang 9, Jahrgang 10, Einführungsphase (Codierwerkstatt, Buch `codier`), Q1 und Q2. Bücher ohne
// Übungen fehlen, bis ihr erstes Kapitel gefüllt ist (siehe kodier/gliederung.ts und kodier/kapitel/).
import { kodierBook, kodierBuecher } from "./kodier/defs";
import type { Book } from "./types";

export { kodierBook };

/**
 * Entwürfe: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe, nur Admins) für Kinder und alle Lehrkräfte da, ohne neuen Deploy.
 * Stand 18.11.2026: live ist nur Kapitel 1 „Kodierungen“ der Einführungsphase bis Abschnitt 1.10. Neue Kapitel hier eintragen;
 * neue Abschnitte eines schon veröffentlichten Kapitels über ENTWURF_ABSCHNITTE (ihre Übungen werden einzeln Entwurf).
 */
export const ENTWURF_KAPITEL: ReadonlySet<string> = new Set([
  "jg9-1", "jg9-2", "jg9-3", "jg10-1", "jg10-2", "jg10-3", "codier-2", "codier-3", "q1-1", "q1-2", "q2-1", "q2-2", "q2-3",
]);
/** Abschnitte (Kapitel-ID und Nummer), deren Übungen Entwurf sind */
export const ENTWURF_ABSCHNITTE: ReadonlySet<string> = new Set(["codier-1 1.11", "codier-1 1.12", "codier-1 1.13", "codier-1 1.14", "codier-1 1.15"]);

for (const book of kodierBuecher) for (const chapter of book.chapters) {
  if (ENTWURF_KAPITEL.has(chapter.id)) chapter.entwurf = true;
  for (const section of chapter.sections) if (ENTWURF_ABSCHNITTE.has(`${chapter.id} ${section.number}`)) for (const block of section.blocks) block.entwurf = true;
}

/** Alle Bücher. Weitere Bücher hier anhängen – Block-IDs müssen buchübergreifend eindeutig sein. */
export const books: Book[] = [...kodierBuecher];
