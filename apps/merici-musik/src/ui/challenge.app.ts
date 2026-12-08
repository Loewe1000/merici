// Fach der App für Challenges und Klasse gegen Klasse, Oberfläche (Weiche des Kerns: packages/kern/src/ui/challenge/subject.ts).
// Musik: Themen sind Kapitel und Abschnitte der Bücher (Jahrgang 5, 6 …).
import { books } from "../content";
import { blockIsDraft, chapterIsDraft } from "@schule/kern/src/content/entwurf";
import type { ChallengeUi, DuelTopicOption } from "@schule/kern/src/ui/challenge/subject";

const BUECHER = books.map((book) => ({ value: book.id, label: `Musiktheorie ${book.title}` }));

function topicsOf(value: string): DuelTopicOption[] {
  const book = books.find((entry) => entry.id === value);
  if (!book) return [];
  // Entwürfe (Kapitel und Übungen vor der Veröffentlichung) gibt es für Challenges noch nicht
  return book.chapters.filter((chapter) => !chapterIsDraft(chapter)).flatMap((chapter) => [
    { value: "c" + chapter.number, label: `Kapitel ${chapter.number}: ${chapter.title}`, topic: { book: value, chapter: chapter.number, label: `Kapitel ${chapter.number}: ${chapter.title}` } },
    ...chapter.sections.filter((section) => section.number && !section.optional && section.blocks.some((block) => !blockIsDraft(chapter, block))).map((section) => ({
      value: "s" + section.number, label: ` ${section.number} ${section.title}`,
      topic: { book: value, chapter: chapter.number, section: section.number, label: `${section.number} ${section.title}` },
    })),
  ]);
}

export const challengeUi: ChallengeUi = {
  duelTopics: {
    books: BUECHER,
    defaultBook: () => BUECHER[0]?.value ?? "",
    topicsOf,
  },
  rule: "Jede richtige Aufgabe bringt so viele Punkte wie ihre Stufe. Welches Team schafft das Tagesziel zuerst?",
  duelPracticeNote: "Jede richtige Aufgabe zählt für eure Klasse.",
  duelPracticeHint: "Gewonnen hat die Klasse mit den meisten Punkten je Kind.",
};
