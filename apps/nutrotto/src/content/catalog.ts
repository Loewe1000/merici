// Katalog der Bücher. Zurzeit eines: die Codierwerkstatt (Stationen → Kompetenzen → Übungen).
import { kodierBook } from "./kodier/defs";
import type { Book } from "./types";

export { kodierBook };

/** Alle Bücher. Weitere Bücher hier anhängen – Block-IDs müssen buchübergreifend eindeutig sein. */
export const books: Book[] = [kodierBook];
