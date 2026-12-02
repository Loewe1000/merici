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
  /**
   * Geheime Phase (optional, vor dem Start wählbar): ab dieser vollen Stunde sehen Kinder den Stand nicht mehr (eingefroren auf den
   * Stand zu dieser Uhrzeit), es wird aber weiter gezählt. Der Tagessieg dieses Tages bleibt bis zur Auflösung verdeckt. Fehlt = aus.
   */
  secretFromHour?: number;
  /** wann die geheime Phase gilt: jeden Abend oder nur am letzten Tag (Standard "every") */
  secretDays?: "every" | "last";
  /** Auflösung am nächsten Morgen um diese volle Stunde (Standard 8); die Lehrkraft kann vorher in der Klasse aufdecken */
  revealHour?: number;
  /**
   * „Ziel zählt mit“ (optional): Wochenwertung statt nur Tagessiegen: Tagessieg 2 Punkte, Tagesziel geschafft (ohne Sieg) 1 Punkt.
   * Gewinner am Ende ist die höchste Wochenwertung (bei Gleichstand mehr Tagessiege, dann mehr Punkte). Fehlt = aus (wie bisher).
   */
  goalCounts?: boolean;
  /** „Team des Tages“ (optional): der Tagessieger trägt bis zum Ende des nächsten Tages Titel und Stern auf den Karten (ohne Punkte) */
  teamOfDay?: boolean;
  /**
   * Art: "compete" (Standard, Teams gegeneinander) oder "together" (Gemeinschafts-Challenge: alle Teams zusammen gegen ein Ziel,
   * Regeln in shared/together.ts). Bei "together" gelten keine Tagessiege, kein goalCounts/teamOfDay.
   */
  mode?: "compete" | "together";
  /** nur together: Spielraum je Team in Prozent (0 = alle müssen mitmachen, 25 = fast alle; Standard 25) */
  togetherSlack?: number;
  /** nur together: Gesamtziel = Tagesziel an so vielen Tagen (Standard: gut die Hälfte der Tage) */
  togetherDays?: number;
  /**
   * „Mehr Schritte, mehr Punkte“ (nur Zählart Punkte): Punkte = Stufe × (1 + 0,5 je weiterem Schritt), höchstens doppelt.
   * Neue Challenges: an; ältere ohne Feld: aus (Punkte ändern sich nicht rückwirkend).
   */
  weightSteps?: boolean;
}

/** Stand einer Gemeinschafts-Challenge (Team-Challenge mode "together" bzw. Klassen-Variante); Rechnung: shared/together.ts */
export interface TogetherStanding {
  dailyGoal: number;
  /** Gesamtziel in Punkten bzw. Aufgaben = dailyGoal × daysNeeded */
  totalGoal: number;
  daysNeeded: number;
  daysTotal: number;
  /** Prozent */
  slack: number;
  /** Anteil je Einheit (Team/Klasse) am Tagesziel */
  shares: Record<string, number>;
  /** Maximum je Einheit und Tag */
  caps: Record<string, number>;
  /** bis heute: gedeckelte Beiträge je Einheit, Tageswert (höchstens Tagesziel), Tagesziel geschafft */
  days: { date: string; contrib: Record<string, number>; total: number; reached: boolean }[];
  /** Summe der Tageswerte */
  total: number;
  /** Tage, an denen die Einheit ihren vollen Anteil gebracht hat */
  fullDays: Record<string, number>;
  minFullDays: number;
  /** Gesamtziel erreicht und alle mindestens minFullDays voll dabei */
  reached: boolean;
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
  /** Tagesziel je Team an diesem Tag (Ziel je Kind mal Teamgröße an diesem Tag; ältere festgeschriebene Tage ohne) */
  goals?: Record<string, number>;
}

/**
 * Persönlicher Zählstand eines Kindes für „Zählt Üben gerade?“ (vom Server je Kind berechnet, Challenge und Klasse gegen Klasse).
 * Das Zeitfenster rechnet der Client selbst (Uhrzeit); hier stehen die Gründe, die nur der Server kennt.
 */
export interface KidCountStatus {
  unit: ScoreUnit;
  /** Höchstmenge je Kind und Tag erreicht (heute zählt nichts mehr) */
  dayCapReached: boolean;
  /** noch möglich heute bis zur Höchstmenge (fehlt ohne Höchstmenge) */
  leftToday?: number;
  /** Übungen, bei denen heute der Deckel je Übung erreicht ist (dort zählt heute nichts mehr) */
  fullBlocks: number;
  /** Kurzfassung der Themenregel: Thema bzw. „Jahrgang“ (fehlt, wenn alles zählt) */
  topicText?: string;
}

/** Zählt eine Übung gerade? „thema“: passt nicht zur Themenregel, „voll“: Deckel je Übung heute erreicht */
export type BlockCount = "zaehlt" | "thema" | "voll";

/** Player (GET /api/my-count?blocks=…): laufende Challenge bzw. „Wer übt mehr“ des Kindes und was für die gefragten Übungen gilt */
export interface KidBlockCount {
  kind: "challenge" | "duel";
  id: string;
  title: string;
  unit: ScoreUnit;
  rule: { fromHour: number; toHour: number; startsOn: string; endsOn: string };
  dayCapReached: boolean;
  blocks: Record<string, BlockCount>;
  /** heute schon geholt (eigene Punkte bzw. Aufgaben nach allen Regeln); Rundenende: Differenz vorher/nachher = Beitrag der Runde */
  gainedToday: number;
  /** eigenes Team (Challenge) bzw. eigene Klasse (Duell, icon fehlt) für die Anzeige im Player */
  team: { name: string; icon?: TeamIcon; color: number };
  /** geheime Phase läuft gerade (wie StudentChallengeView.secret): Player zeigt „zählt geheim mit“, das Rundenende keinen Teamstand */
  secret?: ChallengeSecret;
  /** Mehr Schritte, mehr Punkte: der Punkteflug im Player gewichtet mit stepFactor (shared/step-weight.ts) */
  weightSteps?: boolean;
}

/** Seite der Schüler:in (nur Lehrkraft): zählt Üben für dieses Kind gerade? Nur der Zustand, keine Mengen (`docs/CHALLENGES.md`) */
export interface KidChallengeState {
  kind: "challenge" | "duel";
  id: string;
  title: string;
  rule: { fromHour: number; toHour: number; startsOn: string; endsOn: string };
  dayCapReached: boolean;
  /** Übungen, bei denen heute nichts mehr zählt */
  fullBlocks: number;
  topicText?: string;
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
  /** Tagesziel je Team heute (Ziel je Kind mal Teamgröße heute; frühere Tage: `goals` am Tag) */
  goals: Record<string, number>;
  /** nur mode "together": gemeinsamer Stand (ersetzt Tagessiege und Ranking) */
  together?: TogetherStanding;
  /** nur bei goalCounts: Wochenwertung je Team (Tagessieg 2, Ziel geschafft 1) und Zahl der geschafften Tagesziele je Team */
  score?: Record<string, number>;
  goalsReached?: Record<string, number>;
  /** nur bei teamOfDay: Team des Tages (Sieger des letzten aufgelösten Tages, gilt bis Ende des Folgetags), sonst null */
  teamOfDay?: { teamId: string; day: string } | null;
  /** nur Lehrkraft: gerade verdeckter Tag (geheime Phase läuft oder noch nicht aufgelöst); die Zahlen hier sind trotzdem vollständig.
   *  Aufdecken: POST /api/challenges/:id/reveal (gilt sofort für die Kinder) */
  secret?: ChallengeSecret;
}

/** POST /api/challenges */
export interface NewChallenge {
  classId: string;
  title?: string;
  /** Standard: Klasseneinstellung */
  teamMode?: TeamMode;
  /** Anzahl der Teams (2 bis 6; jedes Team braucht mindestens 3 Kinder) */
  teamCount: number;
  /** capPerKidDay: fehlt = Standard (2 × Ziel je Kind), null = unbegrenzt */
  settings?: Partial<Omit<ChallengeSettings, "capPerKidDay">> & { capPerKidDay?: number | null };
  /** Standard: heute bis heute + 6 Tage */
  startsOn?: string;
  endsOn?: string;
}

/**
 * PATCH /api/challenges/:id: Titel, Enddatum (nicht vor heute), Zeitfenster und Tagesziel je Kind, auch während die Challenge läuft.
 * Thema, Zählart und Startdatum sind fest (409). Die Änderung gilt ab heute: abgeschlossene Tage bleiben, wie sie waren.
 */
export interface UpdateChallenge {
  title?: string;
  endsOn?: string;
  settings?: Partial<Pick<ChallengeSettings, "fromHour" | "toHour" | "goalPerKid">> & {
    /** Höchstmenge je Kind und Tag: nur im Zustand forming änderbar; null = unbegrenzt */
    capPerKidDay?: number | null;
    /** geheime Phase: nur im Zustand forming änderbar; null schaltet sie aus */
    secretFromHour?: number | null;
    secretDays?: "every" | "last" | null;
    revealHour?: number | null;
    /** Wertung: nur im Zustand forming änderbar; false bzw. null schaltet aus */
    goalCounts?: boolean | null;
    teamOfDay?: boolean | null;
    /** Alle zusammen: nur im Zustand forming änderbar */
    togetherSlack?: number;
    togetherDays?: number;
    /** Mehr Schritte, mehr Punkte: nur im Zustand forming änderbar */
    weightSteps?: boolean | null;
  };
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
  /** persönlicher Zählstand (nur laufende Challenges) */
  count?: KidCountStatus;
  /** wie viele andere aus dem eigenen Team gerade üben (nur laufende Challenges, nie wer) */
  practicingNow?: number;
  /**
   * Geheime Phase läuft bzw. ein Tag ist noch nicht aufgelöst: `standing` zeigt dann nur Runden bis `since`, der Tagessieg von `day` ist
   * verdeckt (winner null). `revealAt` = automatische Auflösung (ISO); die Lehrkraft kann früher aufdecken.
   */
  secret?: ChallengeSecret;
}

/** Verdeckter Stand eines Tages (Kind; Lehrkraft in ChallengeStanding.secret) */
export interface ChallengeSecret {
  /** Tag (YYYY-MM-DD), dessen Abend verdeckt ist */
  day: string;
  /** ab hier verdeckt (ISO) */
  since: string;
  /** automatische Auflösung (ISO) */
  revealAt: string;
}

/*
 * Endpunkte (packages/kern/server/challenge/challenges.ts):
 *   Lehrkraft
 *   GET    /api/classes/:id/challenge-prefs        → ClassChallengePrefs
 *   PUT    /api/classes/:id/challenge-prefs        ClassChallengePrefs → ClassChallengePrefs
 *   GET    /api/challenges[?classId=]             → ChallengeStanding[] (alle Klassen der Lehrkraft bzw. nur diese Klasse, laufende zuerst)
 *   POST   /api/challenges                         NewChallenge → ChallengeStanding (forming; bei random schon gemischt)
 *   GET    /api/challenges/:id                     → ChallengeStanding
 *   GET    /api/challenges/:id/practicing          → Record<teamId, Anzahl> (wie viele gerade üben, ungepuffert)
 *   GET    /api/classes/:id/students/:sid/challenge-status → KidChallengeState[] (zählt Üben für dieses Kind gerade?)
 *   POST   /api/challenges/:id/shuffle             → ChallengeStanding (forming: neu mischen)
 *   PATCH  /api/challenges/:id                     UpdateChallenge → ChallengeStanding (forming oder running; Thema, Zählart, Beginn fest)
 *   PUT    /api/challenges/:id/teams               TeamsUpdate → ChallengeStanding (forming)
 *   POST   /api/challenges/:id/start               → ChallengeStanding (forming → running; Kinder ohne Team werden auf die kleinsten Teams verteilt)
 *   POST   /api/challenges/:id/end                 → ChallengeStanding (→ ended)
 *   DELETE /api/challenges/:id                     → { ok }
 *   Kind
 *   GET    /api/my-challenges                      → StudentChallengeView[]
 *   POST   /api/challenges/:id/join { teamId }     → StudentChallengeView (nur teamMode self; forming: wählen und wechseln, running: nur wer noch kein Team hat)
 *   POST   /api/challenges/:id/teams/:teamId/reroll → StudentChallengeView (eigenes Team: neuer Zufallsname und neues Bild, nur forming)
 *   Beide
 *   GET    /api/team-name?grade=7                  → { name, icon } (Vorschlag zum Würfeln)
 */
