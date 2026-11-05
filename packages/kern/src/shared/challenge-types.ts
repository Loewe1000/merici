// Vertrag für Challenges (Teams in der Klasse). Ablauf und Regeln: packages/kern/docs/CHALLENGES.md.
// Änderungen hier immer auf Server- und Client-Seite nachziehen.
//
// Kurz: Die Lehrkraft legt für eine Klasse eine Challenge an (Zeitraum, Tagesziel). Die Klasse wird in Teams geteilt
// (zufällig durch die Lehrkraft oder die Kinder wählen selbst, je nach Klasseneinstellung). Jedes Team hat einen zufälligen
// Namen und ein Tier-Bild aus festen Listen. Richtig gelöste Aufgaben zählen für das Team (Punkte nach Regel des Fachs, in Mathe und Physik = Stufe, mit Deckel).
// Jeden Tag gewinnt das Team, das sein Tagesziel (Ziel je Kind mal Teamgröße) zuerst erreicht. Sichtbar sind nur Team-Summen, nie Einzelbeiträge.

/** Wie die Teams entstehen (Einstellung je Klasse, beim Anlegen änderbar) */
/** „balanced“ = zufällig, aber ausgewogen nach dem Fleiß der letzten 6 Wochen (Standard); „random“ = ganz zufällig; „self“ = Kinder wählen */
export type TeamMode = "balanced" | "random" | "self";

/** Einstellungen je Klasse (Reiter „Einstellungen“ der Klasse) */
export interface ClassChallengePrefs {
  /** Challenges für diese Klasse an (Standard aus: die Lehrkraft schaltet sie bewusst ein) */
  enabled: boolean;
  /** Standard: random */
  teamMode: TeamMode;
}

export const DEFAULT_CLASS_CHALLENGE_PREFS: ClassChallengePrefs = { enabled: false, teamMode: "balanced" };

/** forming = Teams werden gebildet (Kinder sehen ihr Team, bei „self“ wählen sie); running = Punkte zählen; ended = vorbei */
export type ChallengeState = "forming" | "running" | "ended";

/** Zählart: „points“ = Punkte nach Regel des Fachs (Mathe/Physik: Stufe), „tasks“ = jede richtige Aufgabe zählt 1 */
export type ScoreUnit = "points" | "tasks";

/** Eingegrenztes Thema für Challenges und „Wer übt mehr“ (Kapitel oder Abschnitt, Auswahl wie bei „Wer ist zuerst sicher“) */
export interface ScoreTopic {
  /** Mathe und Physik: Jahrgang des Buchs (1 bis 13) */
  grade?: number;
  /** Informatik: Buch bzw. Bereich ("codier" = Codierwerkstatt, "kurse" = Programmierkurse) */
  book?: string;
  /** Kapitelnummer (Informatik-Kurse: Kapitel-ID); section optional (z. B. "1.3"), sonst ganzes Kapitel */
  chapter: string;
  section?: string;
  /** Anzeige, z. B. „Kapitel 2: Prozentrechnung“ */
  label: string;
}

export interface ChallengeSettings {
  /** Zählart (Standard Punkte) */
  unit: ScoreUnit;
  /** Tagesziel je Kind: Das Ziel des Teams ist dieser Wert mal Teamgröße (Standard 15 Punkte bzw. 6 Aufgaben) */
  goalPerKid: number;
  /** nur ältere Challenges: festes Tagesziel je Team (ersetzt goalPerKid) */
  dailyGoal?: number;
  /** Höchstmenge je Kind und Tag über alle Übungen (Standard 2 mal goalPerKid; fehlt bei älteren Challenges = unbegrenzt) */
  capPerKidDay?: number;
  /** nur Aufgaben in diesem Zeitfenster zählen (Ortszeit Schule, volle Stunden); Standard 7 bis 20 */
  fromHour: number;
  toHour: number;
  /** je Kind, Übung und Tag zählen höchstens so viele Aufgaben (Standard 10) */
  capPerBlock: number;
  /** nur Aufgaben dieses Themas zählen; ohne Thema zählen (wo das Fach Jahrgänge kennt) die Übungen des Klassenjahrgangs und eines Jahrgangs darunter */
  topic?: ScoreTopic;
  /** mehrere Kapitel und/oder Abschnitte aus demselben Buch (höchstens 30); Übungsmenge = Vereinigung, leer = kein Thema. Neue Anfragen schicken `topics`. */
  topics?: ScoreTopic[];
  /** Antwort: kurze Zusammenfassung der Themen, z. B. „Kapitel 2 komplett · 1.3, 1.4“ */
  topicsLabel?: string;
}

export const DEFAULT_CHALLENGE_SETTINGS: ChallengeSettings = { unit: "points", goalPerKid: 15, fromHour: 7, toHour: 20, capPerBlock: 10 };
/** Standard-Tagesziel je Kind nach Zählart */
export const DEFAULT_GOAL_PER_KID: Record<ScoreUnit, number> = { points: 15, tasks: 6 };
/** Jedes Team braucht mindestens so viele Kinder */
export const MIN_TEAM_SIZE = 3;

/** Tagesziel eines Teams: Ziel je Kind mal Teamgröße (ältere Challenges: festes dailyGoal) */
export const teamGoal = (settings: ChallengeSettings, teamSize: number): number =>
  settings.dailyGoal !== undefined ? settings.dailyGoal : Math.max(1, Math.round(settings.goalPerKid * Math.max(1, teamSize)));

/** Bild eines Teams: Schlüssel eines Tiers aus src/shared/teamNames.ts (TEAM_ANIMALS) */
export type TeamIcon = string;

export interface ChallengeTeam {
  id: string;
  name: string;
  icon: TeamIcon;
  /** Farbe als Index in die Team-Farben der App (0 bis 5) */
  color: number;
  /** Mitglieder (Kinder-IDs); in der Kinderansicht nur beim eigenen Team, sonst leer */
  members: string[];
  /** Zahl der Mitglieder (auch wenn `members` für Kinder leer ist) */
  size: number;
}

/** Stand eines Tages */
export interface ChallengeDay {
  /** YYYY-MM-DD */
  date: string;
  /** Punkte je Team an diesem Tag */
  points: Record<string, number>;
  /** Team, das das Tagesziel zuerst erreicht hat (null = noch keins bzw. keins) */
  winner: string | null;
  /** Zeitpunkt (ISO), zu dem der Sieger das Ziel erreicht hat */
  wonAt: string | null;
}

export interface Challenge {
  id: string;
  classId: string;
  title: string;
  teamMode: TeamMode;
  settings: ChallengeSettings;
  state: ChallengeState;
  /** YYYY-MM-DD, beide einschließlich */
  startsOn: string;
  endsOn: string;
  teams: ChallengeTeam[];
  createdAt: string;
}

/** GET /api/challenges/:id und Liste: Challenge mit Stand */
export interface ChallengeStanding {
  challenge: Challenge;
  /** heute (Server-Datum) */
  today: ChallengeDay;
  /** alle bisherigen Tage im Zeitraum (ohne heute) */
  days: ChallengeDay[];
  /** Tagessiege je Team über den Zeitraum (einschließlich heute, falls schon gewonnen) */
  wins: Record<string, number>;
  /** Punkte je Team über den Zeitraum */
  total: Record<string, number>;
  /** Tagesziel je Team (Ziel je Kind mal Teamgröße) */
  goals: Record<string, number>;
}

/** POST /api/challenges */
export interface NewChallenge {
  classId: string;
  title?: string;
  /** Standard: Klasseneinstellung */
  teamMode?: TeamMode;
  /** Anzahl der Teams (2 bis 6; jedes Team braucht mindestens 3 Kinder) */
  teamCount: number;
  settings?: Partial<ChallengeSettings>;
  /** Standard: heute bis heute + 6 Tage */
  startsOn?: string;
  endsOn?: string;
}

/** PUT /api/challenges/:id/teams: Teams der Lehrkraft (Tauschen, Namen, Bilder); nur im Zustand forming */
export interface TeamsUpdate {
  teams: { id: string; name: string; icon: TeamIcon; members: string[] }[];
}

// ---------------------------------------------------------------------------
// Kind

/** GET /api/my-challenges: laufende und sich bildende Challenges der eigenen Klassen */
export interface StudentChallengeView {
  standing: ChallengeStanding;
  /** eigenes Team (null = noch keins, nur bei teamMode self im Zustand forming) */
  myTeam: string | null;
  /** Namen der Mitglieder des eigenen Teams (andere Teams zeigen nur Name, Bild, Farbe und Punkte); Punkte sind ganze Zahlen, ohne wonAt */
  names: Record<string, string>;
}

/*
 * Endpunkte (packages/kern/server/challenge/challenges.ts):
 *   Lehrkraft
 *   GET    /api/classes/:id/challenge-prefs        → ClassChallengePrefs
 *   PUT    /api/classes/:id/challenge-prefs        ClassChallengePrefs → ClassChallengePrefs
 *   GET    /api/challenges                         → ChallengeStanding[] (alle Klassen der Lehrkraft, laufende zuerst)
 *   POST   /api/challenges                         NewChallenge → ChallengeStanding (forming; bei random schon gemischt)
 *   GET    /api/challenges/:id                     → ChallengeStanding
 *   POST   /api/challenges/:id/shuffle             → ChallengeStanding (forming: neu mischen)
 *   PUT    /api/challenges/:id/teams               TeamsUpdate → ChallengeStanding (forming)
 *   POST   /api/challenges/:id/start               → ChallengeStanding (forming → running; Kinder ohne Team werden auf die kleinsten Teams verteilt)
 *   POST   /api/challenges/:id/end                 → ChallengeStanding (→ ended)
 *   DELETE /api/challenges/:id                     → { ok }
 *   Kind
 *   GET    /api/my-challenges                      → StudentChallengeView[]
 *   POST   /api/challenges/:id/join { teamId }     → StudentChallengeView (nur teamMode self, forming)
 *   POST   /api/challenges/:id/teams/:teamId/reroll → StudentChallengeView (eigenes Team: neuer Zufallsname und neues Bild, nur forming)
 *   Beide
 *   GET    /api/team-name?grade=7                  → { name, icon } (Vorschlag zum Würfeln)
 */
