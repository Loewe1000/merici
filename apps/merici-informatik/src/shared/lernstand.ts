// Vertrag für Lernstand (Klasse kapitelweise, Schüler:innen-Liste, Seite eines Kindes, „Mein Fortschritt“) und Export.
// Regeln siehe server/lernstand-rules.ts (KONZEPT 4.1 und 5.1). Nur Typen und kleine reine Hilfen – keine Rechenlogik.

import type { ChapterBrief, ChapterFocus, ChapterReason } from "@schule/kern/src/shared/chapter-focus";
import type { Level } from "../content/types";

// „auf leicht geschafft“, Ziel mittel (GOAL_TEXT), blockZustand und leichtCount: für alle Apps gleich im Kern
export * from "@schule/kern/src/shared/leicht";
import { hilfeText, sureText } from "@schule/kern/src/shared/leicht";

/** Stand je Übung, Stufe, Abschnitt oder Kapitel: sicher · auf dem Weg · noch schwierig · noch nicht geübt */
export type LsStatus = "sicher" | "weg" | "hilfe" | "offen";

export const STATUS_LABEL: Record<LsStatus, string> = {
  sicher: "sicher",
  weg: "auf dem Weg",
  hilfe: "noch schwierig",
  offen: "noch nicht geübt",
};

/** Kinder, Eltern und Lehrkraft lesen dieselben Wörter (ein Begriff überall) */
export const KID_STATUS_LABEL = STATUS_LABEL;

/** Symbol je Stand – nie Farbe allein: ✓ sicher · ◐ auf dem Weg · ! noch schwierig · ○ noch nicht geübt */
export const STATUS_SYMBOL: Record<LsStatus, string> = { sicher: "✓", weg: "◐", hilfe: "!", offen: "○" };

/** Reihenfolge in Legenden und gestapelten Balken */
export const STATUS_ORDER: readonly LsStatus[] = ["sicher", "weg", "hilfe", "offen"];

/** Zusatz an sicheren Übungen, die länger nicht geübt wurden (server/lernstand-rules.ts needsRefresh) */
export const REFRESH_DAYS = 42;
export const REFRESH_LABEL = "Mal wieder dran?";
export const REFRESH_TEXT = `Du bist hier sicher, hast aber seit über ${REFRESH_DAYS / 7} Wochen nicht geübt. Eine kurze Runde, dann sitzt es wieder. Dein Stand bleibt „sicher“.`;

export const LEVEL_NAME: Record<Level, string> = { 1: "leicht", 2: "mittel", 3: "schwer" };

/**
 * Stand-Satz für Kinder – EINE Funktion für alle Übungszeilen (Mein Fortschritt, Startseite):
 * „bis mittel kannst du es schon“ · „leicht kannst du schon, als Nächstes mittel“ · „noch nicht geübt“.
 * sureLevels = Stufen, auf denen das Kind sicher ist; levels = Stufen, die die Übung hat.
 */
export function kidStandLine(status: LsStatus, sureLevels: readonly Level[], levels: readonly Level[]): string {
  if (status === "offen") return "noch nicht geübt";
  const top = sureLevels.length ? (Math.max(...sureLevels) as Level) : null;
  if (levels.length <= 1) return status === "sicher" ? "das kannst du schon" : status === "hilfe" ? "mit dem Tipp weiterüben" : "du bist auf dem Weg";
  if (status === "sicher") return top ? `bis ${LEVEL_NAME[top]} kannst du es schon` : "sicher";
  if (status === "hilfe") return "mit dem Tipp weiterüben";
  if (top) {
    const next = [...levels].sort((a, b) => a - b).find((l) => l > top);
    return next ? `${LEVEL_NAME[top]} kannst du schon, als Nächstes ${LEVEL_NAME[next]}` : `${LEVEL_NAME[top]} kannst du schon`;
  }
  return "noch keine Stufe sicher";
}

/** Ein Satz für „sicher“ – derselbe in App (Legenden, (i)), Tabelle und Gesprächsbogen */
export const SURE_TEXT = sureText();
/** Die vier Stände in je einem Satz (Legenden, (i)) */
export const STATUS_TEXT: Record<LsStatus, string> = {
  sicher: SURE_TEXT,
  weg: "Auf dem Weg: geübt, aber noch nicht sicher.",
  hilfe: hilfeText(),
  offen: "Noch nicht geübt: keine Aufgabe dieser Übung.",
};
/** Regel für Kapitel/Abschnitt/Kind-Zeile (eine Stelle: server/lernstand-rules.ts groupStatus) */
export const COVERAGE_TEXT = "Sicher im Kapitel: mindestens die Hälfte der verteilten Übungen geübt, davon mindestens 2/3 sicher und keine „noch schwierig“.";

/** Abdeckung: Übungen je Stand; Bezugsmenge = alle verteilten Übungen (total), auch die noch nicht geübten */
export interface LsCoverage {
  sicher: number; weg: number; hilfe: number; offen: number; total: number; practiced: number;
  /** davon „auf dem Weg“ mit „auf leicht geschafft“ (leicht sicher, mittel noch nicht): Teilmenge von weg, kein fünfter Stand; fehlt = nicht geliefert */
  leicht?: number;
}

/** Menge der Klasse im Kapitel: Median und Höchstwert der Aufgaben je Kind (nur Kinder mit Aufgaben) */
export interface LsClassTasks { median: number; max: number }

/** „Lange nicht geübt“: ein Wortlaut für Bildschirm, Druck und Export */
export const followUpWords = (f: { since: string | null; never: boolean }) => {
  if (f.never) return "noch nie angemeldet";
  if (!f.since) return "noch nie geübt";
  const [, m, d] = f.since.split("-");
  return `zuletzt ${Number(d)}.${Number(m)}.`;
};

/** Hinweis an den Kennzahlen oben: sie hängen nicht vom gewählten Zeitraum ab */
export const KPI_FIXED_NOTE = "Unabhängig vom gewählten Zeitraum.";

/** Regel „Häufige Fehler“ (früher „Problemstelle“) in einem Satz (server/lernstand-rules.ts problemOf) */
export const PROBLEM_TEXT = "Häufige Fehler: Von den Kindern, die die Übung im Zeitraum geübt haben und dort noch nicht sicher sind, liegen mindestens 3 (und mindestens 30 % von ihnen) auf einer Stufe unter 50 % nicht gescheitert (letzte 10 Aufgaben, ab 5 Aufgaben), oder sie machen denselben Fehler in mindestens 2 ihrer letzten 4 Runden.";
/** Grundlage der Fehlerarten bei „Häufige Fehler“ */
export const MISTAKES_TEXT = "Gezählt werden die letzten 4 Runden jedes Kindes im Zeitraum: wie viele Kinder den Fehler gemacht haben und wie oft insgesamt.";

/** Kurztext „18/30 geübt“ */
export const coverageShort = (c: Pick<LsCoverage, "practiced" | "total">) => `${c.practiced}/${c.total} geübt`;

/** Stand auf dem Weg: angefangen, aber noch nicht sicher (Balken gelb) */
export const WAY_TEXT = "Gelb: auf dem Weg, also geübt, aber noch nicht sicher.";

/** Einzel-Trio: eine Stufe eines Kindes (Übung oder zusammengefasst über Kapitel/Abschnitt) */
export interface TrioLevel {
  /** bearbeitete Aufgaben dieser Stufe im Zeitraum */
  tasks: number;
  /** davon nicht gescheitert gelöst (1. oder 2. Versuch) */
  solved: number;
  /** Stufe nach Regel 4.1 sicher (bei Kapitel/Abschnitt: Regel auf die Stufe bezogen) */
  sure: boolean;
  /** Stufe gemeistert (Stufen-Punkte der App) */
  mastered: boolean;
}

/** Stufen einer Übung (fehlende Stufe = gibt es bei der Übung nicht) */
export type Trio = Partial<Record<Level, TrioLevel>>;

/** Klassen-Trio: je Stufe die Kinder nach Stand */
export type ClassTrioLevel = Record<LsStatus, number>;
export type ClassTrio = Partial<Record<Level, ClassTrioLevel>>;

/** Zeitraum als Kalendertage (JJJJ-MM-TT, beide einschließlich) */
export interface LsRange {
  from: string;
  to: string;
  /** "woche" = diese Woche (ab Montag), "jahr" = seit Schuljahresbeginn, "4w" = letzte 4 Wochen, "frei" = eigene Daten */
  preset: RangePreset;
}
export type RangePreset = "woche" | "jahr" | "4w" | "frei";

/** kids = nur bei Hausaufgabe an einzelne Kinder: Anzahl der Kinder */
export interface Homework { due: string | null; open: boolean; kids?: number }

// ---------------------------------------------------------------------------
// Klasse

export interface LsKennzahlen {
  /** Kalenderwoche der letzten vollen Woche */
  kw: number;
  practiced: number;
  /** seit der letzten Unterrichtsstunde (nur wenn Stunden eingetragen sind) */
  sinceLesson?: { day: string; practiced: number } | null;
  /** in den letzten 7 Tagen geübt (Ersatz ohne Stunden) */
  practicedLast7?: number;
  students: number;
  homework: { open: number; next: { title: string; due: string; done: number; total: number } | null };
  /** Loben: seit `since` sicher geworden oder deutlich besser oder viel geübt (praiseOf); blocks = sure + better + fleiss */
  newSure: { since: string; blocks: number; sure: number; better: number; /** „viel geübt“ (Fleiß) */ fleiss?: number; kids: number; names: { studentId: string; name: string; blocks: string[] }[] };
  /** länger als 7 Schultage nicht geübt (since = zuletzt) bzw. nie angemeldet (since = null) */
  followUp: { studentId: string; name: string; since: string | null; never: boolean }[];
}

export interface ProblemRef {
  blockId: string;
  title: string;
  /** betroffene Kinder */
  kids: number;
  /** Grund: „quote“ = auf einer Stufe unter der Hälfte nicht gescheitert, „fehler“ = derselbe Fehler kehrt wieder */
  why?: "quote" | "fehler";
  /** Stufe, auf der es hakt */
  level?: Level;
  /** Namen der betroffenen Kinder (nur auf der Startseite gefüllt) */
  names?: string[];
}

/** Ein Satz, warum hier „Häufige Fehler“ stehen (Jetzt wichtig, Kapitel, PDF) */
export const problemWhy = (p: ProblemRef) =>
  p.why === "fehler"
    ? `${p.kids} ${p.kids === 1 ? "Schüler:in macht" : "Schüler:innen machen"} immer wieder denselben Fehler`
    : `${p.kids} ${p.kids === 1 ? "Schüler:in schafft" : "Schüler:innen schaffen"}${p.level ? ` auf ${LEVEL_NAME[p.level]}` : ""} weniger als die Hälfte nicht gescheitert`;

/** Kinder je Stand (Kapitel/Abschnitt nach derselben Regel wie die Zeile des Kindes) */
export type KidCount = Record<LsStatus, number>;

export interface LsSectionRow {
  key: string;
  number: string;
  title: string;
  blockIds: string[];
  homework: Homework | null;
  trio: ClassTrio;
  kids: KidCount;
  /** Kinder, die in mindestens einer Übung dieses Abschnitts „noch schwierig“ sind (der Stand des Abschnitts kann trotzdem besser sein) */
  hardInBlocks?: number;
  problems: ProblemRef[];
}

export interface LsChapterRow {
  key: string;
  /** Jahrgang; Informatik hat keine */
  grade?: number;
  number: string;
  title: string;
  blockIds: string[];
  /** true = in diesem Kapitel ist nichts verteilt, nur frei geübt */
  freeOnly: boolean;
  homework: Homework | null;
  trio: ClassTrio;
  kids: KidCount;
  /** wie bei den Abschnitten: Kinder mit mindestens einer Übung „noch schwierig“ im Kapitel */
  hardInBlocks?: number;
  /** alle Problemstellen, meiste betroffene Kinder zuerst (angezeigt: zwei + „+n“) */
  problems: ProblemRef[];
  sections: LsSectionRow[];
}

/** GET /api/classes/:id/lernstand */
export interface ClassLernstand {
  range: LsRange;
  kennzahlen: LsKennzahlen;
  chapters: LsChapterRow[];
  /** Kapitel im Blick (Schlüssel, wie focus.key) */
  currentChapter: string | null;
  /** Kapitel im Blick mit Grund (fest gewählt, Hausaufgabe, zuletzt geübt, erstes Kapitel) */
  focus: ChapterFocus | null;
  /** weitere Kapitel mit offener Hausaufgabe oder Runden in den letzten 7 Tagen */
  alsoActive: ChapterBrief[];
  /** Wahl im Dialog „Kapitel im Blick“: alle Kapitel des Jahrgangs aus dem Katalog (auch ohne verteilte Übung) */
  focusChoices: ChapterBrief[];
  students: number;
}

export interface ProblemMistake {
  code: string;
  tag: string;
  rule: string | null;
  kids: number;
  /** wie oft insgesamt (Aufgaben mit diesem Fehler) */
  count: number;
  names: string[];
  /** dieselben Kinder als IDs (Lehrkraft; für „Als Hausaufgabe …“) */
  studentIds?: string[];
  /** Beispiel aus dem Generator (Mathe, Physik; Informatik liefert keins) */
  example?: { task: string; wrong: string | null; right: string | null } | null;
}

/** GET /api/classes/:id/problems/:blockId */
export interface ProblemDetail {
  blockId: string;
  title: string;
  place: string;
  homework: Homework | null;
  /** betroffene Kinder (häufige Fehler: unter 50 % bzw. mit wiederkehrendem Fehler) – vorgewählt beim Verteilen */
  studentIds?: string[];
  /** dieselben Kinder mit Namen (alphabetisch) – klickbar im Fenster „Fehler ansehen“ */
  kids?: { id: string; name: string }[];
  trio: ClassTrio;
  sentence: string;
  mistakes: ProblemMistake[];
  /** Stufe, auf der es hakt (für „Als Hausaufgabe wiederholen …“) */
  level: Level;
  /** true = die Regel „unter 50 % nicht gescheitert“ greift auf `level` („hier hakt es“); false = nur wiederkehrender Fehler, keine Stufe auffällig */
  hot?: boolean;
  /** weitere Kinder mit eigenem wiederkehrendem Fehler an dieser Übung */
  others?: { name: string; tag: string }[];
}

/** Raster: eine Zelle = Stand eines Kindes in einer Übung */
export interface GridCell {
  status: LsStatus;
  /** Stufen, auf denen das Kind sicher ist (höhere sichere Stufe schließt niedrigere ein) */
  sure: Level[];
  /** bearbeitete Aufgaben im Zeitraum */
  tasks: number;
}

export interface GridBlock {
  id: string;
  title: string;
  levels: Level[];
  homework: Homework | null;
  /** Kinder je Stand in dieser Übung */
  kids: KidCount;
}

/**
 * Frei geübte Übung im Raster (nicht an die Klasse verteilt, aber im selben Kapitel geübt): Zellen gibt es nur für Kinder mit
 * Aufgaben im Zeitraum, `kids` zählt nur diese. Zählt nicht zum Stand von Kind/Kapitel – verteilte Übungen bleiben Maßstab.
 */
export interface GridFreeBlock extends GridBlock {
  /** Stelle im Buch: steht hinter dieser verteilten Übung des Abschnitts (null = vor der ersten) */
  after: string | null;
}

/** GET /api/classes/:id/lernstand/raster?kapitel=… */
export interface ClassGrid {
  range: LsRange;
  chapter: { key: string; number: string; title: string; grade?: number } | null;
  chapters: { key: string; number: string; title: string; grade?: number }[];
  /** Abschnitte in Buchreihenfolge; ein Abschnitt kann nur frei geübte Übungen haben (blocks leer) */
  sections: { key: string; number: string; title: string; blocks: GridBlock[]; freeBlocks?: GridFreeBlock[] }[];
  /** cells: verteilte Übungen für alle Kinder, frei geübte nur für Kinder mit Aufgaben im Zeitraum */
  students: { id: string; name: string; hasLoggedIn: boolean; status: LsStatus; cells: Record<string, GridCell> }[];
}

/** GET /api/classes/:id/lernstand/uebung/:blockId – Stand der Kinder in einer Übung (Seite einer Hausaufgabe) */
export interface BlockStand {
  blockId: string;
  levels: Level[];
  kids: KidCount;
  students: Record<string, { status: LsStatus; sure: Level[]; tasks: number; last: string | null }>;
}

/** GET /api/lernstand/uebersicht – Startseite: je Klasse der Lernstand in Kürze (aktuelles Kapitel, Jetzt wichtig) */
export interface TeacherLernstandOverview {
  classes: {
    classId: string;
    name: string;
    lessonDays: number[];
    students: number;
    /** Kinder mit mindestens einer Runde in der letzten vollen Woche */
    practicedLastWeek: number;
    /** Kapitel im Blick mit Grund (Klassenkarte: „Kapitel im Blick: … (wegen Hausaufgabe bis So 8.11.)“) */
    chapter: { key: string; number: string; title: string; grade?: number; kids: KidCount; reason: ChapterReason; due?: string | null } | null;
    /** „Auch aktiv“: weitere Kapitel mit offener Hausaufgabe oder Runden in den letzten 7 Tagen */
    alsoActive: ChapterBrief[];
    problems: ProblemRef[];
    followUp: { studentId: string; name: string; since: string | null; never: boolean }[];
    praise: { studentId: string; name: string; blocks: string[] }[];
    /** letzte Unterrichtsstunde vor heute (JJJJ-MM-TT, nur Schultage); null = keine Stunden eingetragen */
    lastLesson: string | null;
    /** seit dieser Stunde: Kinder mit Runden und Übungen, die neu sicher wurden (je Kind und Übung); null ohne lastLesson */
    sinceLesson: { practiced: number; newSure: number } | null;
    /** offene Hausaufgaben der Klasse (Termin nicht vorbei oder ohne Termin) */
    openHomework: number;
    /** Zuwachs „sicher“ (Kind × Übung) gegenüber vor einer Woche; nie negativ */
    trendSure: number;
  }[];
}

// ---------------------------------------------------------------------------
// „Das fällt auf“

export type NoticeKind = "pause" | "up" | "err" | "tip";

/** dieselben Wörter wie die Kennzahlen oben und die Filter der Kinderliste („Lange nicht geübt“, „Lob passt“) */
export const NOTICE_LABEL: Record<NoticeKind, string> = {
  pause: "Lange nicht geübt",
  up: "Lob passt",
  err: "Häufige Fehler",
  tip: "Vorschlag",
};

export type NoticeAction =
  | { type: "runs"; blockId: string; label: string }
  | { type: "assign"; blockId: string; level: Level; label: string; note: string }
  | { type: "none" };

export interface Notice {
  kind: NoticeKind;
  /** 2–4 Wörter für die Liste */
  words: string;
  /** ein kurzer Satz für die Seite des Kindes */
  text: string;
  /** Tooltip der Liste: Übung (fett) und höchstens zwei kurze Zeilen mit Zahlen – ohne Regel und Erklärsätze */
  block?: string;
  facts: string[];
  /** Beleg (Zahlen, Daten) */
  detail: string;
  /** die Regel */
  why: string;
  action: NoticeAction;
}

// ---------------------------------------------------------------------------
// Schüler:innen

/** fällig = Termin vorbei (done davon erledigt); laufend = offen und noch nicht fällig */
export interface HomeworkCounts { due: number; done: number; onTime: number; late: number; missed: number; running: number; early: number }

export interface WeekBar {
  /** Montag JJJJ-MM-TT */
  start: string;
  kw: number;
  homework: number;
  free: number;
}

export interface LsStudentRow {
  id: string;
  name: string;
  hasLoggedIn: boolean;
  last: string | null;
  trio: Trio;
  status: LsStatus;
  /** sicher im Geübten, aber unter dem Mindestumfang (Stand bleibt „auf dem Weg“) */
  partial: boolean;
  /** Abdeckung der verteilten Übungen des Kapitels */
  coverage: LsCoverage;
  /** bearbeitete Aufgaben im Kapitel und Zeitraum: Länge des Balkens (relativ zum Höchstwert der Klasse) */
  tasks: number;
  sure: number;
  total: number;
  /** davon schon geübt – Basis der Statusregel („6 von 9 geübten sicher“) */
  practiced: number;
  homework: HomeworkCounts;
  /** nur bei gewähltem Kapitel: Hausaufgaben mit Übungen dieses Kapitels (`homework` zählt immer alle) */
  chapterHomework?: HomeworkCounts;
  /**
   * nur bei gewähltem Kapitel: Hausaufgaben mit Übungen dieses Kapitels im Zeitraum (n) und die nächste laufende davon
   * (Termin, geschaffte Übungen von allen Übungen der Hausaufgabe, die zu diesem Kapitel gehören)
   */
  chapterHw?: { n: number; next: { due: string | null; done: number; parts: number } | null };
  /** nur bei gewähltem Kapitel: letzte Aufgabe in einer Übung dieses Kapitels (ISO, im Zeitraum; dieselben Übungen wie `tasks`) */
  chapterLast?: string | null;
  /** nur bei gewähltem Kapitel: die Hinweise (wie `notices`), die zu Übungen dieses Kapitels gehören; ohne Kapitelbezug (Pause) keiner */
  chapterNotices?: Notice[];
  weeks: WeekBar[];
  notice: Notice | null;
  /** weitere Hinweise auf der Seite des Kindes (Liste zeigt nur den ersten) */
  moreNotices?: number;
  /** alle Hinweise (der erste ist `notice`) – für die aufgeklappte Zeile der schmalen Liste */
  notices?: Notice[];
  /** „Lob fällig“ (dieselbe Regel wie die Kennzahl „Loben“: praiseDue in server/praise.ts) */
  up: boolean;
  /** letzte Lob-Karte in der Klasse (ISO) oder null */
  praisedAt?: string | null;
}

/** Wert von „?kapitel=“ der Schülerliste für „Alle Kapitel“: Stand über alle verteilten Übungen der Klasse */
export const ALL_CHAPTERS = "alle";

/** GET /api/classes/:id/lernstand/kinder?kapitel=… */
export interface ClassStudents {
  range: LsRange;
  /** "alle" = „Alle Kapitel“ (chapter ist null, Stand über alle verteilten Übungen) */
  scope: "kapitel" | "alle";
  chapter: { key: string; number: string; title: string; grade?: number } | null;
  chapters: { key: string; number: string; title: string; grade?: number }[];
  /** Median und Höchstwert der Aufgaben im gewählten Kapitel (Bezug des Balkens) */
  classTasks: LsClassTasks;
  students: LsStudentRow[];
}

// ---------------------------------------------------------------------------
// Seite eines Kindes

export type HomeworkState = "puenktlich" | "spaeter" | "versaeumt" | "laeuft" | "erledigt";

export interface HomeworkEntry {
  id: string;
  title: string;
  due: string | null;
  createdAt: string;
  state: HomeworkState;
  /** Tag, an dem sie erledigt war (JJJJ-MM-TT) */
  doneOn: string | null;
  /** „läuft“: bearbeitet / verlangt (Aufgaben) */
  progress: { done: number; need: number } | null;
}

export interface KidBlockRow {
  id: string;
  title: string;
  trio: Trio;
  status: LsStatus;
  /** Übung gehört zu einer erledigten Hausaufgabe (eigene Marke, nicht der Stand) */
  hwDone?: boolean;
  /** sicher, aber länger als REFRESH_DAYS nicht geübt */
  refresh?: boolean;
  /** ein Satz, was geübt wird („Was ist das?“ bei Kindern) */
  about?: string | null;
  /** nur Kinder: „Frei üben“ ist für die Klasse gesperrt und die Übung nicht zugewiesen (Stand sichtbar, kein Üben-Link) */
  locked?: boolean;
}

export interface KidSectionRow {
  key: string;
  number: string;
  title: string;
  status: LsStatus;
  partial: boolean;
  coverage: LsCoverage;
  sure: number;
  total: number;
  practiced: number;
  homework: Homework | null;
  blocks: KidBlockRow[];
}

export interface KidChapterRow {
  key: string;
  /** Jahrgang (Mathe, Physik); fehlt in Informatik */
  grade?: number;
  number: string;
  title: string;
  status: LsStatus;
  partial: boolean;
  coverage: LsCoverage;
  /** bearbeitete Aufgaben im Kapitel und Zeitraum */
  tasks: number;
  /** davon nicht verteilt, nur frei geübt */
  free: number;
  /** davon sicher unter den verteilten Übungen (Nenner: total - free) */
  assignedSure?: number;
  /** nur Seite der Lehrkraft: Klasse im Kapitel (Kinder bekommen keinen Vergleich) */
  classTasks?: LsClassTasks;
  sure: number;
  total: number;
  practiced: number;
  trio: Trio;
  homework: Homework | null;
  freeOnly: boolean;
  sections: KidSectionRow[];
}

/** Eine Übung in „Fürs Gespräch“: mit Kapitel (für ChapterName), Stand und der Aktion der Zeile */
export interface TalkRef {
  blockId: string;
  title: string;
  chapter: { key: string; number: string; title: string; grade?: number } | null;
  status: LsStatus;
  action: NoticeAction;
  /** kurzer Zusatz, z. B. „besser“ oder „schwer freigeben“ */
  note?: string;
}
export interface TalkMistake extends TalkRef {
  tag: string;
  rule: string | null;
  /** Runden mit dieser Fehlerart und davon Runden mit selbst verbessertem Fehler */
  rounds: number;
  fixedRounds: number;
  example?: { task: string; wrong: string | null; right: string | null };
}

/** GET /api/classes/:id/students/:sid/profile */
export interface StudentProfile {
  student: { id: string; name: string; hasLoggedIn: boolean; last: string | null; since: string };
  classInfo: { id: string; name: string };
  prev: { id: string; name: string } | null;
  next: { id: string; name: string } | null;
  /** „Kind 4 von 10“ */
  position?: { index: number; total: number };
  range: LsRange;
  tiles: {
    days: number;
    tasks: number;
    free: number;
    /**
     * Kapitel im Blick (dieselbe Regel wie Start und Klassenseite, je Kind): Die Kennzahl „x von y sicher“ steht in der Kapitelzeile
     * (`chapters`, gleicher Nenner). null = noch kein Kapitel.
     */
    focus: { key: string; number: string; title: string; grade?: number; reason: ChapterReason; due?: string | null } | null;
    homework: { done: number; due: number; onTime: number; late: number; missed: number; early: number; running: { title: string; due: string | null } | null; runningCount: number };
    /** Wochenziel des Kindes (server/weekgoal.ts): Ziel 0 = aus; Serie und Wochen mit Ziel insgesamt */
    weekGoal?: { goal: number; done: number; target: number; streak: number; total: number };
  };
  notices: Notice[];
  /** „Fürs Gespräch“: je ein Satz Stärke, Lücke, häufiger Fehler (Fehlerart + Regel) und Hausaufgaben */
  /** „Fürs Gespräch“: je eine Zeile Stärke, Lücke, Pause, häufiger Fehler (mit Übung, Kapitel, Stand) und Hausaufgaben */
  forTalk?: {
    strength: TalkRef | null;
    gap: TalkRef | null;
    /** Pause statt Lücke: Beschriftung („Lange nicht geübt“, „Noch nie angemeldet“), Text; remind = „Ans Üben erinnern“ ist sinnvoll */
    pause: { label: string; text: string; remind: boolean } | null;
    mistake: TalkMistake | null;
    homework: string;
  };
  homework: HomeworkEntry[];
  weeks: WeekBar[];
  chapters: KidChapterRow[];
  currentChapter: string | null;
  /** Kapitel des Jahrgangs ohne Verteilung, z. B. „Kap. 3–7“ */
  later: string | null;
}

/** GET /api/classes/:id/students/:sid/history/:blockId */
export interface BlockHistoryDetail {
  blockId: string;
  title: string;
  /** sure = nach dieser Runde ist die Stufe sicher geworden */
  runs: { at: string; level: Level; first: number; second: number; failed: number; sure: boolean }[];
}

/** Runden & Fehler eines Kindes */
export interface StudentMistakes {
  byCode: { code: string; tag: string; blockId: string; title: string; rounds: number; count: number; fixed: number; /** Runden mit selbst verbessertem Fehler */ fixedRounds: number; last: string }[];
  /** der häufigste Fehler (dieselbe Quelle wie „Fürs Gespräch“): Übung und Fehlerart; null, wenn keiner wiederholt vorkam */
  top?: { blockId: string; code: string } | null;
  /** Anteil Aufgaben mit Tipp bzw. Lösungsweg (Mathe, Physik; Informatik ohne Lösungsweg liefert keinen) */
  hints?: { tasks: number; hint: number; solution: number } | null;
}

// ---------------------------------------------------------------------------
// Kinder-Übersicht „Mein Fortschritt“

export interface KidWordLevel { level: Level; share: number | null; sure: boolean }

export interface MyProgress {
  name: string;
  range: LsRange;
  done: { days: number; tasks: number; sure: number; homework: number };
  newSure: { blockId: string; title: string; when: "diese Woche" | "letzte Woche" }[];
  better: { blockId: string; title: string; level: Level; before: number; now: number; /** Aufgaben ohne Hilfe von … am Anfang und jetzt */ beforeOk: number; beforeTasks: number; nowOk: number; nowTasks: number; sentence: string }[];
  practice: { blockId: string; title: string; level: Level; reason: string; tip: string | null; assignmentId: string | null; primary: boolean; /** ein Satz, was geübt wird */ about: string | null }[];
  chapters: KidChapterRow[];
  currentChapter: string | null;
  later: string | null;
  weeks: { start: string; tasks: number }[];
}

// ---------------------------------------------------------------------------
// Export

/** Optionen des Gesprächsbogens (entsprechen den Schaltern der Vorschau) */
export interface TalkSheetOptions {
  geleistet: boolean;
  wochen: boolean;
  hausaufgabenEinzeln: boolean;
  kapitel: boolean;
  einzelneUebungen: boolean;
  zahlenAnStufen: boolean;
  besser: boolean;
  nochUeben: boolean;
  /** „Häufige Fehler“ (höchstens zwei, mit Beispiel und Regel) */
  haeufigeFehler: boolean;
  ziele: boolean;
  unterschriften: boolean;
  /** abgewählte Kapitel (key) */
  ohneKapitel: string[];
}

export const DEFAULT_TALK_OPTIONS: TalkSheetOptions = {
  geleistet: true, wochen: true, hausaufgabenEinzeln: false, kapitel: true, einzelneUebungen: false, zahlenAnStufen: false,
  besser: true, nochUeben: true, haeufigeFehler: true, ziele: true, unterschriften: true, ohneKapitel: [],
};

export interface ExportLogEntry { at: string; format: "csv" | "pdf"; kind: string; className: string; student: string | null; from: string; to: string }

/** Anteil in ganzen Prozent (null ohne Aufgaben) */
export const sharePct = (solved: number, tasks: number): number | null => (tasks > 0 ? Math.round((solved / tasks) * 100) : null);


// ---------------------------------------------------------------------------
// Datum und Hausaufgaben-Zählung (überall dieselbe Regel)

const WEEKDAY_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
/** „Mi 21.10.“ (Wochentag ohne Punkt, kein Monatsname); Jahr nur, wenn es nicht das aktuelle ist. Nimmt JJJJ-MM-TT oder einen Zeitstempel. */
export function dayLabel(value: string | null | undefined, now: Date = new Date()): string {
  if (!value) return "–";
  const d = value.length > 10 ? new Date(value) : new Date(value + "T12:00:00");
  if (Number.isNaN(d.getTime())) return "–";
  return `${WEEKDAY_SHORT[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear() === now.getFullYear() ? "" : d.getFullYear()}`;
}

/**
 * Hausaufgaben zählen: fällig = Termin ≤ heute. „erledigt“ zählt nur fällige; früher erledigte, noch nicht fällige
 * (mit Termin) heißen „vorzeitig erledigt“. „offen“ = noch nicht erledigt (auch heute fällige).
 */
/** erledigt, aber der Termin liegt noch in der Zukunft: „vorzeitig erledigt“ (nur mit Termin; ohne Termin einfach „erledigt“) – dieselbe Regel wie in homeworkTally */
export function isEarlyDone(h: { due: string | null; state: string }, today: string): boolean {
  const done = h.state === "puenktlich" || h.state === "spaeter" || h.state === "erledigt";
  return done && h.due !== null && h.due > today;
}

export function homeworkTally(entries: readonly { due: string | null; state: string }[], today: string) {
  const isDone = (h: { state: string }) => h.state === "puenktlich" || h.state === "spaeter" || h.state === "erledigt";
  const isDue = (h: { due: string | null }) => h.due !== null && h.due <= today;
  const dueList = entries.filter(isDue);
  return {
    due: dueList.length,
    done: dueList.filter(isDone).length,
    onTime: dueList.filter((h) => h.state === "puenktlich" || h.state === "erledigt").length,
    late: dueList.filter((h) => h.state === "spaeter").length,
    missed: dueList.filter((h) => h.state === "versaeumt").length,
    early: entries.filter((h) => isEarlyDone(h, today)).length,
    open: entries.filter((h) => !isDone(h) && h.state !== "versaeumt").length,
    /** noch nicht erledigt und nicht versäumt (Feld von HomeworkCounts) */
    running: entries.filter((h) => h.state === "laeuft").length,
  };
}

// ---------------------------------------------------------------------------
// Häufige Fehler der Klasse (GET /api/classes/:id/lernstand/fehler, server/fehler-klasse.ts)

/** Eine Fehlerart (oder eine immer wieder gleiche Eingabe ohne eigene Rückmeldung) in einer Übung auf einer Stufe */
export interface ClassErrorGroup {
  /** stabiler Schlüssel (für Listen) */
  id: string;
  blockId: string;
  blockTitle: string;
  /** „Kapitel 1.1 Plus“ */
  place: string;
  level: Level;
  /** Fehlerart (Kennung); null = Eingabe ohne eigene Rückmeldung der App */
  code: string | null;
  /** Stichwort der Fehlerart bzw. „Eingabe 99“ */
  tag: string;
  rule: string | null;
  /** Vorkommen insgesamt (falsche Eingaben) */
  count: number;
  /** Kinder mit diesem Fehler (alphabetisch) – Namen nur für die Lehrkraft der Klasse */
  kids: { id: string; name: string; count: number }[];
  lastAt: string;
  /** Beispiel: Aufgabe, falsche und richtige Eingabe (aus dem Generator; bei Eingaben ohne Fehlerart die Eingabe eines Kindes) */
  example: { task: string; wrong: string | null; right: string | null; /** Aufgabe und Eingabe eines Kindes, nicht aus dem Generator */ own?: true } | null;
  /** true = die App gibt dazu eine gezielte Rückmeldung */
  caught: boolean;
}

/** Kapitel → Abschnitt → Übung der Klasse (für die Auswahl) */
export interface ClassErrorScope {
  chapters: { key: string; number: string; title: string; sections: { key: string; number: string; title: string; blocks: { id: string; title: string }[] }[] }[];
}

export interface ClassErrorList {
  range: LsRange;
  groups: ClassErrorGroup[];
  /** falsche Eingaben insgesamt (mit den Filtern) und Kinder, die welche hatten */
  events: number;
  kidsWithErrors: number;
  students: number;
  scope: ClassErrorScope;
  /** ältere Runden werden noch ausgewertet (erneut laden) */
  pending?: boolean;
}
