// Fach der App für Challenges und Klasse gegen Klasse (Weiche des Kerns: packages/kern/server/challenge/subject.ts).
// Physik: Punkte = Stufe je richtig gelöster Aufgabe (first/second, keine Zwillinge); „sicher“ = Lernstand (sureState) über die
// Übungen eines Kapitels/Abschnitts im Buch eines Jahrgangs.
import { blockMastery, resultsSource } from "@schule/kern/server/challenge/block-subject.ts";
import type { ChallengeSubject } from "@schule/kern/server/challenge/subject.ts";

export const challengeSubject: ChallengeSubject = {
  pointSources: [resultsSource],
  mastery: blockMastery({ by: "grade" }),
  /** Jahrgang des Buchs einer Übung (für „Klassenjahrgang und einen darunter“) */
  gradeOfUnit: (catalog, key) => catalog.get(key)?.grade ?? null,
};
