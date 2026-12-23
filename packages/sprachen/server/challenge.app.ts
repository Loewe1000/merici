// Fach der App für Challenges und Klasse gegen Klasse (Weiche des Kerns: packages/kern/server/challenge/subject.ts).
// Sprach-Apps (Regel und Begründung: packages/kern/docs/CHALLENGES.md, „Punkte je Fach“): Punkte = Stufe je richtig gelöster Aufgabe
// (first/second, keine Zwillinge); „sicher“ = Lernstand (sureState) über die Übungen eines Kapitels/Abschnitts im Buch.
import { blockMastery, resultsSource } from "@schule/kern/server/challenge/block-subject.ts";
import type { ChallengeSubject } from "@schule/kern/server/challenge/subject.ts";
import { books } from "../src/content/index.ts";

export const challengeSubject: ChallengeSubject = {
  pointSources: [resultsSource],
  mastery: blockMastery({ by: "book", bookOf: (block) => block.bookId, allowedBooks: books.map((book) => book.id) }),
};
