// Prüfung der Aufgaben durch den Admin (server/reviews.ts, Verwaltung → „Prüfung“): Einheit ist Übung × Stufe, je Einheit
// drei Häkchen (Aspekte), jedes „ok“ oder „Problem“ mit Notiz. Lehrkräfte sehen nur ein kleines „geprüft“, Kinder nichts.
import type { Level } from "@app/src/content/types";

export const REVIEW_ASPECTS = ["task", "solution", "hints"] as const;
export type ReviewAspect = (typeof REVIEW_ASPECTS)[number];

export const REVIEW_ASPECT_LABEL: Record<ReviewAspect, string> = {
  task: "Aufgabe & Darstellung",
  solution: "Lösung & Prüfung",
  hints: "Tipps & Rückmeldungen",
};
/** was zu prüfen ist (kurz, unter der Überschrift) */
export const REVIEW_ASPECT_HINT: Record<ReviewAspect, string> = {
  task: "Text, Bilder, Layout",
  solution: "Lösungsweg, Antworten richtig geprüft",
  hints: "Tipps, Rückmeldungen am Feld",
};

export type ReviewMark = "ok" | "problem";

/** Stand einer Einheit (Übung × Stufe) */
export const REVIEW_STATES = ["ungeprueft", "teilweise", "geprueft", "problem", "geaendert"] as const;
export type ReviewState = (typeof REVIEW_STATES)[number];
export const REVIEW_STATE_LABEL: Record<ReviewState, string> = {
  ungeprueft: "ungeprüft",
  teilweise: "teilweise",
  geprueft: "geprüft",
  problem: "Problem",
  geaendert: "geändert",
};

/**
 * Seeds der Beispielaufgaben: Beispiel i (0, 1, 2, …) hat immer denselben Seed – Prüfansicht, Fingerabdruck und
 * Vorher/Nachher zeigen dieselben Zahlen. Die ersten REVIEW_FINGERPRINT_SAMPLES gehen in den Fingerabdruck ein.
 */
export const reviewSeed = (index: number): number => (7919 * (index + 1) + 104729) % 2147483647;
export const REVIEW_FINGERPRINT_SAMPLES = 4;

export interface ReviewAspectInfo {
  aspect: ReviewAspect;
  status: ReviewMark;
  note: string | null;
  /** Generator seit der Prüfung geändert (Fingerabdruck anders) */
  stale: boolean;
  reviewerName: string | null;
  updatedAt: string;
  /** daraus angelegte Meldung (Verwaltung → Meldungen) */
  reportId: string | null;
}

/** Zeile der Übersicht */
export interface ReviewUnitRow {
  blockId: string;
  title: string;
  grade: number;
  chapter: string;
  section: string;
  level: Level;
  /** Stufen der Übung */
  levels: Level[];
  state: ReviewState;
  /** je Aspekt: null = noch nicht geprüft */
  marks: Record<ReviewAspect, { status: ReviewMark; stale: boolean } | null>;
  updatedAt: string | null;
}

export type ReviewCounts = Record<ReviewState, number> & { total: number };

export interface ReviewOverview {
  /** je Jahrgang (Buch) */
  grades: { grade: number; counts: ReviewCounts }[];
  /** Kapitel des gewählten Jahrgangs */
  chapters: { chapter: string; title: string; counts: ReviewCounts }[];
  units: ReviewUnitRow[];
  /** Einheiten für die Filter insgesamt (Seiten) */
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewFilter {
  grade?: number;
  chapter?: string;
  state?: ReviewState;
  q?: string;
  page?: number;
}

export interface ReviewUnit {
  blockId: string;
  title: string;
  description: string;
  grade: number;
  chapter: string;
  chapterTitle: string;
  section: string;
  level: Level;
  levels: Level[];
  levelText: string | null;
  state: ReviewState;
  aspects: ReviewAspectInfo[];
  /** Stand der übrigen Stufen derselben Übung */
  otherLevels: { level: Level; state: ReviewState }[];
  /** Vorher/Nachher der ersten Beispielaufgabe (nur wenn geändert und die alte Textform gespeichert ist) */
  change: { before: string; after: string; reviewedAt: string } | null;
  /** letzte Änderungen (neueste zuerst) */
  log: { aspect: ReviewAspect; status: ReviewMark | "cleared"; note: string | null; reviewerName: string | null; at: string }[];
}

/** Lehrkräfte: geprüfte Stufen je Übung (alle drei Aspekte ok und nicht geändert) */
export interface ReviewBadges {
  blocks: Record<string, Level[]>;
}
