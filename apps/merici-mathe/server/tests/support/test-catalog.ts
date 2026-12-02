// Neutraler Prüfkatalog für Tests der Plattform: hängt ein kleines Buch „Prüfbuch“ mit drei einfachen Übungen
// in src/content ein – unabhängig vom echten Inhalt (Mathe, Physik, Kodierung). Mehrfaches Importieren ist harmlos.
import { addBook, books, registerBuiltinDef } from "../../../src/content/index.ts";
import type { BlockDef, BlockInfo, Book, Level } from "../../../src/content/types.ts";

export const TEST_BLOCKS = ["test-a", "test-b", "test-c"] as const;
export const TEST_BOOK_ID = "pruefbuch";
export const TEST_CHAPTER_ID = "pruef-kapitel";
export const TEST_SECTION_ID = "pruef-abschnitt";

function def(id: string, factor: number): BlockDef {
  return {
    id,
    levels: [1, 2, 3],
    generate: (level: Level, rng) => {
      const a = 2 + Math.floor(rng() * 8 * level);
      const b = 2 + Math.floor(rng() * 8);
      return {
        steps: [{
          instruction: "Rechne.",
          content: [{ t: "text", parts: [`${a} · ${b} · ${factor} = `, { gap: "number", answer: a * b * factor }] }],
          hint: "Multipliziere der Reihe nach.",
          explanation: `${a} · ${b} · ${factor} = ${a * b * factor}`,
        }],
      };
    },
  };
}

const info = (id: string, title: string): BlockInfo => ({
  id, title, description: "Prüfübung", coverage: "extra", typeHint: "Zahleingabe", digital: "gut", levels: { 1: "leicht", 2: "mittel", 3: "schwer" },
});

if (!books.some((book) => book.id === TEST_BOOK_ID)) {
  TEST_BLOCKS.forEach((id, index) => registerBuiltinDef(def(id, index + 1)));
  const book: Book = {
    id: TEST_BOOK_ID,
    title: "Prüfbuch",
    chapters: [{
      id: TEST_CHAPTER_ID, number: "1", title: "Prüfkapitel",
      sections: [{ id: TEST_SECTION_ID, number: "1.1", title: "Prüfabschnitt", blocks: TEST_BLOCKS.map((id, index) => info(id, "Prüfübung " + "ABC"[index])) }],
    }],
  };
  addBook(book);
}
