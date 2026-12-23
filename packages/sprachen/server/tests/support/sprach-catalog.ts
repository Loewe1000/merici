// Prüfkatalog mit echten Sprach-Aufgaben (Format S), unabhängig von den Kapiteln der Apps: Buch „Prüfsprache“ (Jahrgang 5) mit
// einer veröffentlichten Übung und einem Kapitel im Entwurf. Mehrfaches Importieren ist harmlos.
import { addBook, books, registerBuiltinDef } from "../../../src/content/index.ts";
import { auswahl, drei } from "../../../src/content/sprache/bau.ts";
import { spracheDef } from "../../../src/content/sprache/defs.ts";
import type { Katalogeintrag } from "../../../src/content/sprache/katalog.ts";
import { zufall } from "../../../src/content/sprache/zufall.ts";
import type { Book } from "../../../src/content/types.ts";

export const SPRACH_BOOK_ID = "pruefsprache";
export const SPRACH_BLOCK = "pruef-wahl";
export const SPRACH_DRAFT_CHAPTER = "pruefsprache-entwurf";
export const SPRACH_DRAFT_BLOCK = "pruef-wahl-entwurf";

function eintrag(id: string, ort: string): Katalogeintrag {
  return {
    id, format: "S", ort, station: "Prüfkapitel", kompetenz: ort, titel: "Prüfwahl", beschreibung: "Du wählst die Wortart.", stufen: { 1: "leicht" },
    generator: (seed) => auswahl(
      zufall(seed),
      { id, seed, station: "Prüfkapitel", kompetenz: ort, titel: "Prüfwahl", auftrag: "Welche Wortart ist das?", tipps: drei("Lies genau.", "Was bezeichnet das Wort?", "Prüfe die Probe."), erklaerung: "Namen für Dinge sind Nomen." },
      "Nomen",
      [{ text: "Verb", fehlercode: "verb-gewaehlt", hinweis: "Das Wort beschreibt kein Tun." }, { text: "Adjektiv", fehlercode: "adjektiv-gewaehlt", hinweis: "Das Wort beschreibt keine Eigenschaft." }],
      { reiz: { art: "text", text: "Haus" } },
    ),
  };
}

const info = (id: string) => ({ id, title: "Prüfwahl", description: "Du wählst die Wortart.", levels: { 1: "leicht" } });

if (!books.some((book) => book.id === SPRACH_BOOK_ID)) {
  registerBuiltinDef(spracheDef(eintrag(SPRACH_BLOCK, "pruefsprache-live-1")));
  registerBuiltinDef(spracheDef(eintrag(SPRACH_DRAFT_BLOCK, "pruefsprache-entwurf-1")));
  const book: Book = {
    id: SPRACH_BOOK_ID,
    title: "Prüfsprache",
    grade: 5,
    chapters: [
      { id: "pruefsprache-live", number: "1", title: "Prüfkapitel", sections: [{ id: "pruefsprache-live-1", number: "1.1", title: "Prüfabschnitt", blocks: [info(SPRACH_BLOCK)] }] },
      { id: SPRACH_DRAFT_CHAPTER, number: "2", title: "Prüfentwurf", entwurf: true, sections: [{ id: "pruefsprache-entwurf-1", number: "2.1", title: "Prüfentwurf", blocks: [info(SPRACH_DRAFT_BLOCK)] }] },
    ],
  };
  addBook(book);
}
