// Fach der App für Challenges und Klasse gegen Klasse (Weiche des Kerns: packages/kern/server/challenge/subject.ts).
// Informatik (Regel und Begründung: packages/kern/docs/CHALLENGES.md, „Punkte je Fach“):
// - Punktequellen: (1) Codierwerkstatt-Übungen wie in Mathe (Stufe je richtig gelöster Aufgabe, first/second, keine Zwillinge),
//   (2) Kurs-Level: jedes erstmals gelöste Level zählt einmal COURSE_LEVEL_POINTS Punkte (packages/kurse/server/course-points.ts).
// - „Wer ist zuerst sicher“: Thema ist ein Kapitel/Abschnitt der Codierwerkstatt (Lernstand sureState) oder ein Kapitel der Kurse
//   (Anteil gelöster Pflicht-Level).
import { blockMastery, resultsSource } from "@schule/kern/server/challenge/block-subject.ts";
import type { ChallengeSubject, MasterySubject } from "@schule/kern/server/challenge/subject.ts";
import { courseLevelSource, courseMastery } from "@schule/kurse/server/course-points.ts";
import { COURSE_TOPIC_BOOK } from "@schule/kurse/src/shared/course-points.ts";
import { KODIER_BOOK_ID } from "../src/content/index.ts";

const codierMastery = blockMastery({ by: "book", bookOf: (block) => block.bookId, allowedBooks: [KODIER_BOOK_ID] });

const pick = (topic: { book?: string }) => (topic.book === COURSE_TOPIC_BOOK ? courseMastery : codierMastery);
const mastery: MasterySubject = {
  resolveTopic: (catalog, raw) => pick(raw ?? {}).resolveTopic(catalog, raw),
  items: (catalog, topic) => pick(topic).items(catalog, topic),
  sure: (db, catalog, topic, kidIds, now) => pick(topic).sure(db, catalog, topic, kidIds, now),
  fehlen: (db, classId) => courseMastery.fehlen?.(db, classId) ?? new Set(),
};

export const challengeSubject: ChallengeSubject = {
  pointSources: [resultsSource, courseLevelSource],
  mastery,
};
