// GET /api/home-cards (Kind): alles, was die Startseite neben den Hausaufgaben als Karten zeigt, in EINER Antwort.
// Ersetzt die drei einzelnen Abrufe my-challenges, my-duels und (nur Merici) my-exams; die einzelnen Endpunkte bleiben bestehen.
import type { StudentChallengeView } from "./challenge-types";
import type { StudentDuelView } from "./duel-types";

export interface HomeCards {
  /** wie GET /api/my-challenges */
  challenges: StudentChallengeView[];
  /** wie GET /api/my-duels */
  duels: StudentDuelView[];
  /** wie GET /api/my-exams (StudentExamCard[] in Merici, sonst leer) */
  exams: unknown[];
  /** wann der Client spätestens wieder fragen soll: 60 s, bei geplantem oder laufendem Test der Klasse 15 s (Karte erscheint schnell) */
  refreshMs: number;
}

export const HOME_CARDS_SLOW_MS = 60_000;
export const HOME_CARDS_FAST_MS = 15_000;
export const EMPTY_HOME_CARDS: HomeCards = { challenges: [], duels: [], exams: [], refreshMs: HOME_CARDS_SLOW_MS };
