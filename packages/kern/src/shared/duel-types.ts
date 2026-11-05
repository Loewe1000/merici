// Vertrag für „Klasse gegen Klasse“ (intern „duel“). Ablauf und Regeln: packages/kern/docs/CHALLENGES.md, Abschnitt „Klasse gegen Klasse“.
// Änderungen hier immer auf Server- und Client-Seite nachziehen.
//
// Kurz: Eine Lehrkraft lädt 1 bis 3 andere Klassen zu einem Wettbewerb ein. Klassen anderer Lehrkräfte müssen zustimmen.
// Zwei Arten: „practice“ (wer übt mehr: Punkte wie bei den Team-Challenges, geteilt durch die Zahl der Kinder) und „mastery“
// (wer ist zuerst sicher: Anteil der Kinder, die die Übungen eines Kapitels/Abschnitts im Lernstand sicher können; was „sicher“ heißt, bestimmt
// das Fach der App, siehe server/challenge/subject.ts). Apps ohne diese Art (Weiche ohne `mastery`) blenden sie aus.
// Sichtbar sind nur Klassenwerte, nie Kinder.

import type { ChallengeSettings, ScoreTopic, ScoreUnit } from "./challenge-types";

export type DuelKind = "practice" | "mastery";

/** invited = wartet auf Zustimmung; running = läuft; ended = vorbei; declined = abgelehnt (nur für die Einladende sichtbar) */
export type DuelState = "invited" | "running" | "ended" | "declined";

export type DuelTopic = ScoreTopic;

export interface DuelSettings {
  /** nur practice: Zählregeln wie bei den Team-Challenges (Tagesziel wird nicht genutzt) */
  practice?: Pick<ChallengeSettings, "fromHour" | "toHour" | "capPerBlock"> & { unit?: ScoreUnit; topic?: ScoreTopic; topics?: ScoreTopic[]; topicsLabel?: string };
  /** nur mastery: Thema und Ziel in Prozent (Standard 80): Gewinner ist die Klasse, die es zuerst erreicht */
  /** `topic` = erster Eintrag (für ältere Oberflächen), `topics` = alle (Vereinigung), `topicsLabel` = Kurzfassung */
  mastery?: { topic: DuelTopic; topics?: DuelTopic[]; topicsLabel?: string; goalPercent: number };
}

export interface DuelClass {
  classId: string;
  /** Anzeigename, z. B. „7c“ */
  name: string;
  /** Lehrkraft der Klasse (Kurzname), damit man weiß, wen man fragt */
  teacher: string;
  /** null = hat noch nicht zugestimmt */
  acceptedAt: string | null;
  /** Kinder der Klasse (Nenner) */
  kids: number;
}

export interface Duel {
  id: string;
  kind: DuelKind;
  title: string;
  settings: DuelSettings;
  state: DuelState;
  /** YYYY-MM-DD, beide einschließlich (mastery: Endtermin, falls niemand das Ziel erreicht) */
  startsOn: string;
  endsOn: string;
  createdBy: string;
  classes: DuelClass[];
  createdAt: string;
}

/** Stand: je Klasse ein Wert. practice: Punkte je Kind (eine Nachkommastelle); mastery: Prozent sicher (ganzzahlig) */
export interface DuelStanding {
  duel: Duel;
  values: Record<string, number>;
  /** mastery: Klasse, die das Ziel zuerst erreicht hat, mit Zeitpunkt; practice: nach Ende die Klasse mit dem höchsten Wert */
  winner: { classId: string; at: string | null } | null;
  /** practice: Verlauf je Tag (YYYY-MM-DD → Wert je Klasse), für eine kleine Kurve */
  days?: { date: string; values: Record<string, number> }[];
}

/** Einstellungen in Anfragen: Themen als `topics` (alt: einzelnes `topic`); Ziel optional */
export interface NewDuelSettings {
  practice?: Partial<NonNullable<DuelSettings["practice"]>>;
  mastery?: { topic?: DuelTopic; topics?: DuelTopic[]; goalPercent?: number };
}

/** POST /api/duels */
export interface NewDuel {
  kind: DuelKind;
  /** eigene Klasse (Rechte wie beim Verteilen) */
  classId: string;
  /** 1 bis 3 weitere Klassen */
  opponentIds: string[];
  title?: string;
  settings: NewDuelSettings;
  startsOn?: string;
  endsOn?: string;
}

/** GET /api/duels/classes: Klassen, die man einladen kann (alle Klassen der Schule mit Lehrkraft), nach Jahrgang */
export interface DuelClassOption {
  classId: string;
  name: string;
  grade: number | null;
  teacher: string;
  /** eigene Klasse (Zustimmung nicht nötig) */
  own: boolean;
}

/** GET /api/my-duels (Kind): laufende und bis 7 Tage nach Ende */
export interface StudentDuelView {
  standing: DuelStanding;
  myClassId: string;
}

/*
 * Endpunkte (packages/kern/server/challenge/duels.ts):
 *   Lehrkraft
 *   GET    /api/duels/classes            → DuelClassOption[]
 *   GET    /api/duels                    → DuelStanding[] (eigene und eingeladene; offene Einladungen zuerst)
 *   POST   /api/duels                    NewDuel → DuelStanding (eigene Klassen sofort zugestimmt; alle zugestimmt → running)
 *   GET    /api/duels/:id                → DuelStanding
 *   POST   /api/duels/:id/accept { classId } → DuelStanding (Lehrkraft mit edit-Recht an der Klasse)
 *   POST   /api/duels/:id/decline { classId } → DuelStanding
 *   POST   /api/duels/:id/end            → DuelStanding (nur Ersteller:in)
 *   DELETE /api/duels/:id                → { ok } (nur Ersteller:in)
 *   Kind
 *   GET    /api/my-duels                 → StudentDuelView[]
 */
