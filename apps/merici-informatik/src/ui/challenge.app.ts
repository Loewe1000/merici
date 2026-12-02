// Fach der App für Challenges und Klasse gegen Klasse, Oberfläche (Weiche des Kerns: packages/kern/src/ui/challenge/subject.ts).
// Informatik: Themen sind Kapitel und Abschnitte der Codierwerkstatt oder Kapitel der Programmierkurse.
import { books, KODIER_BOOK_ID } from "../content";
import { chapters as courseChapters } from "@schule/kurse/src/course/course";
import { COURSE_LEVEL_POINTS, COURSE_TOPIC_BOOK, HIDDEN_COURSE_IDS } from "@schule/kurse/src/shared/course-points";
import type { ChallengeUi, DuelTopicOption } from "@schule/kern/src/ui/challenge/subject";
import { blockIsDraft, chapterIsDraft, courseChapterIsDraft, courseIsDraft } from "@schule/kern/src/content/entwurf";
import { KURS_ENTWURF } from "../content/kursEntwurf";

const CODIER = { value: KODIER_BOOK_ID, label: "Codierwerkstatt" };
const KURSE = { value: COURSE_TOPIC_BOOK, label: "Programmierkurse" };

function topicsOf(value: string): DuelTopicOption[] {
  if (value === COURSE_TOPIC_BOOK) {
    return courseChapters
      .filter((chapter) => !HIDDEN_COURSE_IDS.has(chapter.universe ?? chapter.thema ?? "garten"))
      // Entwürfe (Kurse, Kurskapitel vor der Veröffentlichung) gibt es für Challenges noch nicht
      .filter((chapter) => !courseIsDraft(KURS_ENTWURF, chapter.universe ?? chapter.thema ?? "garten") && !courseChapterIsDraft(KURS_ENTWURF, chapter.id))
      .map((chapter) => ({ value: "k" + chapter.id, label: chapter.title, topic: { book: COURSE_TOPIC_BOOK, chapter: chapter.id, label: chapter.title } }));
  }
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
    books: [CODIER, KURSE],
    defaultBook: () => CODIER.value,
    topicsOf,
  },
  rule: `Jede richtige Aufgabe bringt so viele Punkte wie ihre Stufe. Ein gelöstes Level in den Kursen bringt ${COURSE_LEVEL_POINTS} Punkte, aber nur beim ersten Mal. Welches Team schafft das Tagesziel zuerst?`,
  duelPracticeNote: "Jede richtige Aufgabe und jedes gelöste Level zählt für eure Klasse.",
  duelPracticeHint: "Es zählen Punkte aus Aufgaben und gelösten Kurs-Leveln. Gewonnen hat die Klasse mit den meisten Punkten je Kind.",
};
