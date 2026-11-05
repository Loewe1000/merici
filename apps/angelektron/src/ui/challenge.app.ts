// Fach der App für Challenges und Klasse gegen Klasse, Oberfläche (Weiche des Kerns: packages/kern/src/ui/challenge/subject.ts).
// Physik: Themen sind Kapitel und Abschnitte der Bücher nach Jahrgang.
import { books } from "../content";
import type { ChallengeUi, DuelTopicOption } from "@schule/kern/src/ui/challenge/subject";

const BOOKS = books.filter((book) => book.grade !== undefined && book.chapters.length > 0);

/** Themen eines Buchs: ganze Kapitel und einzelne Abschnitte (ohne „Knobeln“) */
function topicsOf(value: string): DuelTopicOption[] {
  const grade = Number(value);
  const book = BOOKS.find((entry) => entry.grade === grade);
  if (!book) return [];
  return book.chapters.flatMap((chapter) => [
    { value: "c" + chapter.number, label: `Kapitel ${chapter.number}: ${chapter.title}`, topic: { grade, chapter: chapter.number, label: `Kapitel ${chapter.number}: ${chapter.title}` } },
    ...chapter.sections.filter((section) => section.number && !(section as { knobeln?: boolean }).knobeln).map((section) => ({
      value: "s" + section.number, label: ` ${section.number} ${section.title}`,
      topic: { grade, chapter: chapter.number, section: section.number, label: `${section.number} ${section.title}` },
    })),
  ]);
}

export const challengeUi: ChallengeUi = {
  duelTopics: {
    books: BOOKS.map((book) => ({ value: String(book.grade), label: `Jahrgang ${book.grade}` })),
    defaultBook: (classGrade) => (classGrade && BOOKS.some((book) => book.grade === classGrade) ? String(classGrade) : undefined) ?? String(BOOKS[0]?.grade ?? 7),
    gradeOfBook: (book) => Number(book),
    topicsOf,
  },
  rule: "Jede richtige Aufgabe bringt so viele Punkte wie ihre Stufe. Welches Team schafft das Tagesziel zuerst?",
  duelPracticeNote: "Jede richtige Aufgabe zählt für eure Klasse.",
  duelPracticeHint: "Es zählen Punkte je Kind. Die Klasse mit dem höchsten Wert gewinnt.",
};
