// Vertrag für „Klasse gegen Klasse“ (intern „duel“). Ablauf und Regeln: packages/kern/docs/CHALLENGES.md, Abschnitt „Klasse gegen Klasse“.
// Änderungen hier immer auf Server- und Client-Seite nachziehen.
//
// Kurz: Eine Lehrkraft lädt 1 bis 3 andere Klassen zu einem Wettbewerb ein. Klassen anderer Lehrkräfte müssen zustimmen.
// Zwei Arten: „practice“ (wer übt mehr: Punkte wie bei den Team-Challenges, geteilt durch die Zahl der Kinder) und „mastery“
// (wer ist zuerst sicher: Anteil der Kinder, die die Übungen eines Kapitels/Abschnitts im Lernstand sicher können; was „sicher“ heißt, bestimmt
// das Fach der App, siehe server/challenge/subject.ts). Apps ohne diese Art (Weiche ohne `mastery`) blenden sie aus.
// Sichtbar sind nur Klassenwerte, nie Kinder.

import type { ChallengeSecret, ChallengeSettings, KidCountStatus, ScoreTopic, ScoreUnit, TogetherStanding } from "./challenge-types";

/** together = Klassen-Gemeinschafts-Challenge: alle Klassen zusammen gegen ein Ziel (shared/together.ts) */
export type DuelKind = "practice" | "mastery" | "together";

/** invited = wartet auf Zustimmung; running = läuft; ended = vorbei; declined = abgelehnt (nur für die Einladende sichtbar) */
export type DuelState = "invited" | "running" | "ended" | "declined";

export type DuelTopic = ScoreTopic;

export interface DuelSettings {
  /** nur practice: Zählregeln wie bei den Team-Challenges (Tagesziel wird nicht genutzt) */
  practice?: Pick<ChallengeSettings, "fromHour" | "toHour" | "capPerBlock"> & {
    unit?: ScoreUnit; topic?: ScoreTopic; topics?: ScoreTopic[]; topicsLabel?: string;
    /** Höchstmenge je Kind und Tag über alle Übungen (Standard bei neuen Duellen: 30 Punkte bzw. 12 Aufgaben); fehlt bei älteren = unbegrenzt */
    capPerKidDay?: number;
    /** geheime Phase nur am letzten Abend ab dieser vollen Stunde (fehlt = aus); Auflösung = Endergebnis, automatisch am nächsten Morgen um revealHour (Standard 8) oder durch die einladende Lehrkraft */
    secretFromHour?: number;
    revealHour?: number;
    /** Nenner „je Kind“: nur Kinder, die im Zeitraum mindestens eine zählende Aufgabe gelöst haben (Standard aus = alle Kinder der Klasse) */
    activeOnly?: boolean;
    /**
     * Tageswertung (optional, Standard aus): jeden Tag gewinnt die Klasse mit den meisten Punkten je Kind an diesem Tag; Sieger am Ende
     * = meiste Tagessiege, bei Gleichstand höherer Gesamtwert. Ein Ansturm am letzten Tag entscheidet so nur diesen Tag.
     */
    dayWins?: boolean;
    /** wie ChallengeSettings.weightSteps (neue Duelle: an) */
    weightSteps?: boolean;
  };
  /** nur together: Zählregeln wie practice plus Tagesziel je Kind, Spielraum je Klasse (0 oder 25 %) und Gesamtziel als Tagesziel an x Tagen */
  together?: Pick<ChallengeSettings, "fromHour" | "toHour" | "capPerBlock" | "goalPerKid"> & {
    unit?: ScoreUnit; topic?: ScoreTopic; topics?: ScoreTopic[]; topicsLabel?: string; capPerKidDay?: number; slack: number; days: number;
    weightSteps?: boolean;
  };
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
  /** Kinder der Klasse (Nenner, bzw. bei practice.activeOnly alle Kinder der Klasse) */
  kids: number;
  /** nur bei practice.activeOnly: Kinder, die im Zeitraum mindestens an einem Tag mitgemacht haben (geteilt wird je Tag durch die Kinder dieses Tages) */
  active?: number;
  /** nur bei practice.activeOnly: Punkte der Klasse insgesamt (ungeteilt) */
  points?: number;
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
  /** nur laufend: nachträglich eingeladene Klassen, die noch nicht zugestimmt haben (nicht im Ranking, nicht in den Kinderkarten) */
  invited?: DuelClass[];
  createdAt: string;
  /** zuletzt geändert (Kurzname der Lehrkraft, Zeitpunkt ISO); fehlt, solange nichts geändert wurde */
  edited?: { by: string; at: string };
}

/** Stand: je Klasse ein Wert. practice: Punkte je Kind (eine Nachkommastelle); mastery: Prozent sicher (ganzzahlig) */
export interface DuelStanding {
  duel: Duel;
  values: Record<string, number>;
  /** mastery: Klasse, die das Ziel zuerst erreicht hat, mit Zeitpunkt; practice: nach Ende die Klasse mit dem höchsten Wert */
  winner: { classId: string; at: string | null } | null;
  /** practice: Verlauf je Tag (YYYY-MM-DD → Wert je Klasse), für eine kleine Kurve */
  days?: { date: string; values: Record<string, number>; /** Wert je Klasse an diesem Tag allein (bei „nur aktive Kinder“: Punkte des Tages durch die Kinder, die an diesem Tag geübt haben) */ gains?: Record<string, number>; /** nur activeOnly: Kinder je Klasse, die an diesem Tag Punkte geholt haben */ kids?: Record<string, number>; /** nur dayWins: Tagessieger (null = keiner, z. B. alle 0 oder Gleichstand) */ winner?: string | null }[];
  /** nur practice mit dayWins: Tagessiege je Klasse und Tagessieger je Tag (days[].winner) */
  dayWins?: Record<string, number>;
  /** nur together: gemeinsamer Stand (values = Summe der gedeckelten Beiträge je Klasse) */
  together?: TogetherStanding;
  /** geheime Phase (nur practice, letzter Abend): bei Kindern eingefrorene Werte, bei der Lehrkraft vollständige Werte plus diese Angabe */
  secret?: ChallengeSecret;
}

/** Einstellungen in Anfragen: Themen als `topics` (alt: einzelnes `topic`); Ziel optional */
export interface NewDuelSettings {
  practice?: Partial<Omit<NonNullable<DuelSettings["practice"]>, "capPerKidDay">> & { /** null = unbegrenzt */ capPerKidDay?: number | null };
  together?: Partial<NonNullable<DuelSettings["together"]>>;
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

/**
 * PATCH /api/duels/:id (nur Ersteller:in). Solange noch keine zwei Klassen zugestimmt haben (invited): Titel, Art, Einstellungen, Beginn
 * und Ende. Danach (running): nur `endsOn` und bei practice das Zeitfenster (`settings.practice.fromHour/toHour`); alles andere 409.
 * Die Änderung gilt ab heute: abgeschlossene Tage bleiben, wie sie waren. Klassen hinzufügen und entfernen gilt in beiden Zuständen.
 */
export interface UpdateDuel {
  title?: string;
  kind?: DuelKind;
  settings?: NewDuelSettings;
  startsOn?: string;
  endsOn?: string;
  /**
   * Klassen hinzufügen (auch bei laufendem Duell, nicht bei beendetem): eigene Klassen (Rechte wie beim Verteilen) sind sofort dabei,
   * Klassen anderer Lehrkräfte müssen zustimmen. Höchstens 4 Klassen insgesamt. Bei „Wer übt mehr“ zählt die neue Klasse rückwirkend ab
   * Beginn, bei „zuerst sicher“ ab dem Stand zum Zeitpunkt ihrer Zustimmung.
   */
  addClassIds?: string[];
  /** Klassen entfernen, die noch nicht zugestimmt haben (mindestens zwei Klassen bleiben) */
  removeClassIds?: string[];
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
  /** persönlicher Zählstand (nur laufendes „Wer übt mehr“) */
  count?: KidCountStatus;
  /** wie viele andere aus der eigenen Klasse gerade üben (nur laufende Duelle, nie wer) */
  practicingNow?: number;
  /** geheime Phase läuft bzw. noch nicht aufgelöst: `standing.values`/`days` nur bis `secret.since`, kein Sieger */
  secret?: ChallengeSecret;
}

/*
 * Endpunkte (packages/kern/server/challenge/duels.ts):
 *   Lehrkraft
 *   GET    /api/duels/classes            → DuelClassOption[]
 *   GET    /api/duels[?classId=]        → DuelStanding[] (eigene und eingeladene, mit classId nur Duelle dieser Klasse; offene Einladungen zuerst)
 *   POST   /api/duels                    NewDuel → DuelStanding (eigene Klassen sofort zugestimmt; zwei zugestimmt → running, offene Klassen steigen später ein)
 *   GET    /api/duels/:id                → DuelStanding
 *   GET    /api/duels/:id/practicing     → Record<classId, Anzahl> (wie viele gerade üben, ungepuffert)
 *   POST   /api/duels/:id/accept { classId } → DuelStanding (Lehrkraft mit edit-Recht an der Klasse; auch für eine nachträglich eingeladene Klasse im laufenden Duell)
 *   POST   /api/duels/:id/decline { classId } → DuelStanding
 *   PATCH  /api/duels/:id                → DuelStanding (nur Ersteller:in; invited: alles, running: Ende und Zeitfenster; beide: Klassen hinzufügen/entfernen)
 *   POST   /api/duels/:id/end            → DuelStanding (nur Ersteller:in)
 *   DELETE /api/duels/:id                → { ok } (nur Ersteller:in)
 *   POST   /api/duels/:id/reveal         → DuelStanding (geheime Phase auflösen, nur Ersteller:in)
 *   Kind
 *   GET    /api/my-duels                 → StudentDuelView[]
 */
