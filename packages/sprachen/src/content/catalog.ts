// Katalog der Bücher dieser Sprach-App (Gliederung und Kapitel: apps/merici-<fach>/src/kapitel/). Bücher ohne Übungen fehlen.
import { fach } from "@fach/src/kapitel/index";
import { spracheBuecher } from "./sprache/defs";
import type { Book } from "./types";

/**
 * Entwürfe: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe, nur Admins) für Kinder und alle Lehrkräfte da, ohne neuen Deploy.
 * Eingetragen in `entwurfKapitel` der App; neue Abschnitte eines schon veröffentlichten Kapitels über `entwurfAbschnitte` (ihre Übungen
 * werden einzeln Entwurf).
 */
export const ENTWURF_KAPITEL: ReadonlySet<string> = new Set(fach.entwurfKapitel);
/** Abschnitte (Kapitel-ID und Nummer), deren Übungen Entwurf sind */
export const ENTWURF_ABSCHNITTE: ReadonlySet<string> = new Set(fach.entwurfAbschnitte ?? []);

for (const book of spracheBuecher) for (const chapter of book.chapters) {
  if (ENTWURF_KAPITEL.has(chapter.id)) chapter.entwurf = true;
  for (const section of chapter.sections) if (ENTWURF_ABSCHNITTE.has(`${chapter.id} ${section.number}`)) for (const block of section.blocks) block.entwurf = true;
}

/** Alle Bücher. Weitere Bücher hier anhängen, Block-IDs müssen buchübergreifend eindeutig sein. */
export const books: Book[] = [...spracheBuecher];
