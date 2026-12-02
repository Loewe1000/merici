// Selbsttest eA/gA im Katalog Jahrgang 12/13: npx tsx src/content/catalog12.selftest.ts
// Prüft die Vererbung (Kapitel → Abschnitt → Block), eindeutige Block-IDs und dass Jahrgänge 5–11 nie eA enthalten.
import { blockNiveau, books, chapterEaOnly, chapterHasEa, inNiveau, isEaOnly, locateBlock } from "./index";
import { bookGradeOf } from "@schule/kern/src/shared/grades";

declare const process: { exit(code: number): never };
const problems: string[] = [];
const fail = (text: string) => problems.push(text);

const seen = new Set<string>();
for (const book of books) {
  for (const chapter of book.chapters) {
    for (const section of chapter.sections) {
      for (const block of section.blocks) {
        if (seen.has(block.id)) fail(`Block-ID doppelt: ${block.id}`);
        seen.add(block.id);
        const where = locateBlock(block.id)!;
        const expected = isEaOnly(chapter, section, block);
        if (where.eaOnly !== expected) fail(`locateBlock(${block.id}).eaOnly weicht von isEaOnly ab`);
        if ((blockNiveau(block.id) === "eA") !== expected) fail(`blockNiveau(${block.id}) stimmt nicht`);
        if (book.grade !== 12 && expected) fail(`eA-Kennzeichnung außerhalb von Jahrgang 12/13: ${block.id}`);
        if (chapter.level === "eA" && !expected) fail(`Kapitel eA, Block nicht eA: ${block.id}`);
        if (section.level === "eA" && !expected) fail(`Abschnitt eA, Block nicht eA: ${block.id}`);
        if (!inNiveau(expected, "eA") || !inNiveau(expected, null) || inNiveau(expected, "gA") === expected) fail(`inNiveau(${block.id}) stimmt nicht`);
      }
    }
    if (chapterEaOnly(chapter) !== (chapter.sections.length > 0 && chapter.sections.every((s) => s.level === "eA" || chapter.level === "eA" || s.blocks.every((b) => b.level === "eA")))) fail(`chapterEaOnly(${chapter.id}) stimmt nicht`);
    if (chapter.level === "eA" && !chapterHasEa(chapter)) fail(`Kapitel eA ohne eA-Inhalt: ${chapter.id}`);
  }
}
if (bookGradeOf(13) !== 12 || bookGradeOf(12) !== 12 || bookGradeOf(11) !== 11) fail("bookGradeOf");
if (!books.some((book) => book.grade === 12)) fail("Katalog Jahrgang 12/13 fehlt in books");
if (books.some((book) => book.grade === 13)) fail("es darf kein eigenes Buch für Jahrgang 13 geben");

if (problems.length) { console.log(problems.map((p) => "✗ " + p).join("\n")); process.exit(1); }
console.log(`✓ eA/gA-Katalogprüfung bestanden (${seen.size} Blöcke in ${books.length} Büchern).`);
