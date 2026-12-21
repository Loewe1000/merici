// Gemeinsamer Vertrag zwischen Server (server/) und Oberfläche (src/).
// Änderungen hier immer auf beiden Seiten nachziehen.

import type { SsoLoginButton } from "@schule/kern/src/shared/sso-types";
import type { BlockState, ItemResult, Outcome, RoundMistake } from "../content/progress";
import type { GapInput, GapVerdict, Level, Task } from "../content/types";
import type { Frage } from "../content/physik/geraete-wissen";
import type { SatzAufgabe, SatzRuling } from "../content/physik/satz-wissen";
import type { LsStatus } from "./lernstand";
import type { RecentItem } from "@schule/kern/src/shared/goal";
import type { CourseStuckKid } from "@schule/kurse/src/shared/course-teacher";
import type { CalcMethodPrefs, CalcOp } from "@schule/luecken/src/content/methods";
import type { FreiRegel } from "@schule/kern/src/shared/frei-ueben";
import type { FeedbackCategory, FeedbackContext, ReportCategory, ReportVerdict, ReporterStatus, ReportKind, ReportMessage, ReportSourceBase, ReportState, ReportStatus, TeacherReportStatus, ReportAttachment } from "@schule/kern/src/shared/reports";
// Gemeinsame Konstanten und Typen der Rückmeldungen liegen im Kern und werden hier weitergereicht
export { FEEDBACK_CATEGORIES, MESSAGE_MAX, REPORT_CATEGORIES, REPORT_VERDICTS, REPORT_VERDICT_IDS, VERDICT_LABEL, verdictsFor, REPORT_SOURCES, REPORT_STATES, REPORT_STATUSES, REPORTER_STATUS_LABEL, REPORTER_STATUSES, TEACHER_REPORT_STATUSES } from "@schule/kern/src/shared/reports";
export type { FeedbackCategory, FeedbackContext, NewFeedback, ReportCategory, ReportVerdict, ReporterStatus, ReportKind, ReportMessage, ReportReply, ReportSourceBase, ReportState, ReportStatus, TeacherReportStatus } from "@schule/kern/src/shared/reports";

export type { BlockState, ItemResult, RoundMistake };

/** Eine abgeschickte Prüfung eines Schritts: was das Kind eingegeben hatte und wie jede Lücke bewertet wurde. */
export interface CheckLog {
  /** Eingaben je Lücke (Reihenfolge wie collectGaps) */
  inputs: GapInput[];
  /** Bewertung je Lücke */
  status: GapVerdict["status"][];
  /** ISO-Zeitstempel */
  at: string;
  /** Fehlerart je Lücke (mistakeCode: code bzw. normalisiertes Stichwort; null = kein Fehler bzw. unbekannt) */
  codes?: (string | null)[];
  /** je Lücke: falsch mit gezielter Meldung (true) bzw. nur die allgemeine „Deine … stimmt noch nicht.“ (false); fehlt bei älteren Protokollen */
  targeted?: boolean[];
  /** Stimmt, aber noch nicht fertig (z. B. nicht zusammengefasst): diese Zeile blieb stehen, das Kind rechnete in einer neuen Zeile weiter */
  newLine?: boolean;
}

export interface StepLog {
  /** alle Prüfungen in Reihenfolge – auch unvollständige und Hinweise (remark) */
  checks: CheckLog[];
  /** Tipp von Hand geöffnet (vor dem ersten Fehler) */
  hintOpened: boolean;
  /** Lösung wurde gezeigt (nach dem 2. Fehlversuch) */
  solutionShown: boolean;
  /** Erklärung „Warum?“ zu einem Fehler geöffnet */
  whyOpened?: boolean;
  /** Tipp-Stufe: 1 = Satz, 2 = auch „Noch ein Tipp“ (Bild); hintOpened = hintLevel ≥ 1 */
  hintLevel?: 0 | 1 | 2;
  /** nach dem 1. Fehlversuch wurde der zweite Tipp (hintRetry) gezeigt statt S1 */
  hintRetryShown?: boolean;
}

/**
 * „So geht’s“ – ein Beispiel: das Kind hat vor dieser Aufgabe eine ähnliche Aufgabe mit Musterlösung angesehen.
 * Nur eine Marke für die Lehrkraft – ohne Wirkung auf Ergebnis und Lernstand.
 */
export interface ExampleLog {
  /** Zeitpunkt (ISO) des Ansehens */
  at: string;
  /** aufgedeckte Schritte (bei „Noch ein Beispiel“ beider Beispiele zusammen) */
  steps: number;
  /** alle Schritte der angesehenen Beispiele */
  total: number;
  /** „Alles zeigen“ benutzt */
  all?: boolean;
  /** „Noch ein Beispiel“ angesehen */
  again?: boolean;
}

/** Protokoll einer Aufgabe: die Aufgabe selbst (so wie das Kind sie gesehen hat) und jeder Versuch. */
export interface TaskLog {
  task: Task;
  outcome: Outcome;
  steps: StepLog[];
  /** Beispiel vor dieser Aufgabe angesehen (fehlt = nicht) */
  example?: ExampleLog;
  /** „Ähnliche Aufgabe“ nach einem Lösungsweg (zählt nicht; wird nicht gespeichert) */
  twin?: boolean;
}

/** Eine gespeicherte Übungsrunde mit Protokoll (für die Lehrkraft). */
export interface RunDetail {
  id: string;
  kind: AssignmentKind;
  /** bei kind "block" */
  blockId: string | null;
  /** bei kind "worksheet" */
  worksheetId: string | null;
  /** Titel des Blocks bzw. Übungsblatts */
  title: string;
  level: Level;
  assignmentId: string | null;
  createdAt: string;
  /** runScore in Prozent */
  score: number;
  items: ItemResult[];
  /** null bei Runden ohne Protokoll (ältere Daten) */
  log: TaskLog[] | null;
  /** Fehlerarten der Runde (Schema 16; fehlt bei älteren Runden) */
  mistakes?: RoundMistake[];
}

export type Role = "teacher" | "student";

/** Einstieg für Schüler:innen: 'later' = später noch einmal anbieten, 'never' = nicht mehr fragen, 'done' = angesehen */
/** Anordnung des Tastenfelds: Kompakt-Block (Standard), Zwei Ebenen, Schwebend am Feld */
export type PadLayout = "block" | "layers" | "float";
export const PAD_LAYOUTS: readonly PadLayout[] = ["block", "layers", "float"];
/** Formelschrift (Einstellung je Person): Fira Math (serifenlos, Standard) oder New Computer Modern Sans Math */
export type MathFont = "fira" | "ncm";
export const MATH_FONTS: readonly MathFont[] = ["fira", "ncm"];
/** Schrift der Aufgabentexte (Einstellung je Person): Standard oder OpenDyslexic (leichter lesbar bei Legasthenie) */
export type TextFont = "standard" | "dyslexic" | "lexend";
export const TEXT_FONTS: readonly TextFont[] = ["standard", "dyslexic", "lexend"];
/** Schreibweise von Formeln in der Aufgaben-Werkstatt (persönliche Voreinstellung der Lehrkraft) */
export type FormulaNotation = "tex" | "typst";
export const FORMULA_NOTATIONS: readonly FormulaNotation[] = ["tex", "typst"];
export type TourState = "later" | "never" | "done";
/** Verfahrenswahl beim schriftlichen Rechnen (src/content/methods.ts): je Rechenart das gewählte Verfahren */
export type { CalcMethodPrefs, CalcOp };

/** Antwort von GET/PUT /api/me/prefs */
export interface PrefsResponse {
  padLayout: PadLayout;
  mathFont: MathFont;
  textFont: TextFont;
  formulaNotation: FormulaNotation;
  /** nur Schüler:innen: gewählte Rechenverfahren; fehlende Rechenart = noch nicht gefragt (Standard) */
  calcMethods?: CalcMethodPrefs;
  /** mit Konto-Zuordnung (Paket 17.5): Felder, die für alle Fächer gelten (keine Abweichung dieses Fachs); Schreiben trifft dann alle Fächer */
  prefsGlobal?: string[];
}
/** Body von PUT /api/me/prefs: nur mitgeschickte Felder ändern sich; calcMethods nur mitgeschickte Rechenarten, null = zurücksetzen */
export interface PrefsUpdate {
  padLayout?: PadLayout;
  mathFont?: MathFont;
  textFont?: TextFont;
  formulaNotation?: FormulaNotation;
  calcMethods?: Partial<Record<CalcOp, string | null>>;
}

export interface User {
  id: string;
  name: string;
  role: Role;
  classIds: string[];
  /** Jahrgänge der eigenen Klassen (z. B. [5]) – wählt beim freien Üben das passende Buch vor */
  grades?: number[];
  /** nur true für Admins (ADMIN_ACCOUNTS bzw. Demo-Lehrkraft): sieht die Rückmeldungen „Ergibt keinen Sinn?“ */
  isAdmin?: boolean;
  /** nur Lehrkräfte: vom Admin vergebene Rechte (Admins haben alle implizit und bekommen hier nichts); fehlt = keine */
  rights?: TeacherRight[];
  /** nur true für Lehrkräfte mit der Rolle „MCP“ (vom Admin vergeben): darf MCP-Schlüssel anlegen */
  mcp?: boolean;
  /**
   * nur Schüler:innen: fiktive Aufgaben-Namen, die nicht vorkommen dürfen, weil sie Namen aus den eigenen Klassen gleichen
   * (Kinder und Lehrkräfte; siehe src/content/names.ts). Enthält keine echten Namen.
   */
  nameGuard?: string[];
  /** Stand des Einstiegs (Tour, Schüler:innen und Lehrkräfte); null = noch nie angeboten */
  tour?: TourState | null;
  /** gewählte Tastenfeld-Anordnung; fehlt = Standard „block“ */
  padLayout?: PadLayout;
  mathFont?: MathFont;
  /** Schrift der Aufgabentexte; fehlt = Standard */
  textFont?: TextFont;
  /** Lehrkräfte: Formel-Schreibweise neuer Werkstatt-Übungen; fehlt = TeX */
  formulaNotation?: FormulaNotation;
  /** Lehrkräfte: Kennungen der Touren, die schon gesehen wurden (geräteübergreifend); fehlt = keine */
  toursSeen?: string[];
  /** mit Konto-Zuordnung (Paket 17.5): Felder, die für alle Fächer gelten (keine Abweichung dieses Fachs); Schreiben trifft dann alle Fächer */
  prefsGlobal?: string[];
  /** mit prefsGlobal: Kennung der Konto-Person (Hash) für die Marke „noch nicht gesendet“ der Werte für alle Fächer auf geteilten Geräten */
  prefsKennung?: string;
  /**
   * nur Schüler:innen in Jahrgang 12/13: Kursniveau ("eA" gewinnt vor "gA", wenn mehrere Kurse); fehlt = nicht
   * festgelegt → alle Inhalte sichtbar. gA blendet eA-only-Inhalte aus (src/content/types.ts inNiveau).
   */
  niveau?: "gA" | "eA";
  /** nur Schüler:innen: was die Klasse unter „Frei üben“ freigibt (Bücher, Kapitel); fehlt = alles frei */
  freiUeben?: FreiRegel;
  /**
   * nur Schüler:innen: selbst gewählte schriftliche Rechenverfahren (user_prefs.calc_methods, src/content/methods.ts);
   * fehlende Rechenart = noch nicht gefragt → Standard (DEFAULT_METHODS). Lehrkräfte: fehlt.
   */
  calcMethods?: CalcMethodPrefs;
}

export interface AppConfig {
  /**
   * Anmeldung eingerichtet (.env oder Verwaltung → „Anmeldung“); label = erster Knopf, /auth/iserv/login führt dorthin.
   * providers: alle Knöpfe, nur wenn Anbieter aus der Verwaltung dabei sind (kern/server/sso-providers.ts, authConfig).
   */
  sso: { enabled: boolean; label: string; providers?: SsoLoginButton[] };
  /** Demo-Anmeldung erlaubt (DEMO_MODE=true; ohne DEMO_MODE nur in der Entwicklung ohne Anbieter) */
  demo: boolean;
  schoolName: string;
  /** Klassen von Hand anlegen erlaubt (nur wenn kein Anbieter Klassen aus Gruppen liefert) */
  manualClasses: boolean;
  /** öffentliche Adresse der App (PUBLIC_URL, ohne Schrägstrich am Ende), z. B. für QR-Codes */
  publicUrl?: string;
  /** weder Anmeldung noch Demo eingerichtet: Hinweis auf der Anmeldeseite mit Link zur Einrichtung */
  setupUrl?: string;
  /** MCP-Zugang (/mcp) eingeschaltet (MCP_ENABLED) */
  mcp?: boolean;
  /** Einladungscodes eingeschaltet (EINLADUNGEN=true): Anmeldeseite zeigt „Mit Einladungscode anmelden“, Verwaltung den Reiter „Einladungen“ */
  invitations?: boolean;
  /** Banner „Testsystem“ (TESTSYSTEM_HINWEIS, nur Testinstallationen): Text; fehlt in der Produktion */
  testsystemHinweis?: string;
  /** dieses Fach nimmt Konto-Sitzungen an (KONTO_SITZUNG=an): Anmeldeseite zeigt „Du bleibst in allen Fächern angemeldet“ */
  kontoSitzung?: boolean;
  /** Abmelden nach Inaktivität nach so vielen Minuten (KONTO_LEERLAUF_MINUTEN, nur mit kontoSitzung); ohne den Wert keine Frist und kein Haken */
  leerlaufMinuten?: number;
  /** Startseite der Fächer zur Laufzeit (START_URL des Servers); sonst gilt der Wert vom Bauen */
  startUrl?: string;
}

/**
 * Zugriff einer Lehrkraft auf eine Klasse. Die IServ-Gruppe allein gibt KEINEN Einblick in Daten:
 * - "owner": betreut die Klasse (übernommen per „Ich unterrichte hier …“ oder mit der ersten Zuweisung)
 * - "shared-edit": vom Owner freigegeben – Einsicht und Aufgaben stellen
 * - "shared-view": vom Owner freigegeben – nur Einsicht
 * - "admin": nur für Admins in fremden Klassen – voll wie Lehrkraft (lesen + bearbeiten, nicht Freigaben/Übertragen/Löschen)
 * - "none": nur Mitglied der IServ-Gruppe (bzw. keine Freigabe) – sieht weder Namen noch Ergebnisse noch Zuweisungen
 * Schüler:innen erhalten immer "none" (das Feld ist für sie bedeutungslos).
 */
export type ClassAccess = "owner" | "shared-edit" | "shared-view" | "admin" | "none";

export interface ClassInfo {
  id: string;
  name: string;
  grade: number | null;
  /** "iserv": aus IServ-Gruppe übernommen, "manual": von Lehrkraft angelegt, "demo": Beispieldaten */
  source: "iserv" | "manual" | "demo";
  /** bei access "none" für Lehrkräfte 0 (keine Einsicht) */
  studentCount: number;
  access: ClassAccess;
  /** Name der betreuenden Lehrkraft (nur für Lehrkräfte; null = noch niemand) */
  ownerName: string | null;
  /** darf die angemeldete Lehrkraft hier Aufgaben stellen? (owner, shared-edit, oder „none“ ohne Owner → übernimmt dann) */
  canAssign: boolean;
  /** nur Admins: voller Zugriff auf diese Klasse als Admin (access bleibt „none“, solange sie keine eigene Klasse ist); wird protokolliert */
  adminAccess?: boolean;
  /** nur Admins: darf diese fremde Klasse teilen und übergeben (steht im Protokoll) */
  manageAsAdmin?: boolean;
  /** Lehrkraft hat die Klasse aus ihrer Liste ausgeblendet (nur Anzeige; Rechte und Daten bleiben) */
  hidden?: boolean;
  /** von Hand angelegte Klasse, die die Lehrkraft betreut → darf gelöscht werden (IServ-Klassen nicht) */
  canDelete?: boolean;
  /**
   * Unterrichtstage der Klasse, 1 = Mo … 5 = Fr; [] = nicht eingestellt. Nur für Lehrkräfte mit Zugriff bzw.
   * Recht zum Aufgabenstellen. Setzen: PUT /api/classes/:id/lesson-days (owner/shared-edit). Ein Termin ist der Tag der
   * Unterrichtsstunde (bis zur Stunde erledigen).
   */
  lessonDays?: number[];
  /**
   * Jahrgang automatisch aus dem Klassennamen (IServ-Gruppe bzw. beim Anlegen), null = unbekannt. `grade` ist der
   * wirksame Jahrgang (gradeOverride ?? gradeAuto). Beide Felder nur für Lehrkräfte mit Zugriff bzw. Recht zum
   * Aufgabenstellen (wie lessonDays). Setzen: PUT /api/classes/:id/grade (owner/shared-edit).
   */
  gradeAuto?: number | null;
  /** Jahrgang von Hand (5–13), null = automatisch */
  gradeOverride?: number | null;
  /**
   * Kursniveau (nur Jahrgang 12/13): wirksames Niveau `level` (levelOverride ?? levelAuto; fehlt = nicht festgelegt →
   * die Klasse sieht alle Inhalte). levelAuto aus dem IServ-Gruppennamen („eA12-MA2“), levelOverride von Hand.
   * Setzen: PUT /api/classes/:id/level (owner/shared-edit).
   */
  level?: "gA" | "eA";
  levelAuto?: "gA" | "eA" | null;
  levelOverride?: "gA" | "eA" | null;
}

export interface ClassShare {
  teacherId: string;
  name: string;
  access: "view" | "edit";
}

export interface ClassSharing {
  owner: { teacherId: string; name: string } | null;
  shares: ClassShare[];
  /** Lehrkräfte, für die freigegeben werden kann (zuerst Mitglieder der IServ-Gruppe, dann weitere angemeldete Lehrkräfte) */
  candidates: { teacherId: string; name: string; inClassGroup: boolean; /** Admin selbst: kann die Klasse übernehmen, aber nicht mit sich teilen */ self?: boolean }[];
}

export interface StudentInfo {
  id: string;
  name: string;
  /** false = per CSV importiert, aber noch nie angemeldet */
  hasLoggedIn: boolean;
}

/** Eine Übung, die die Lehrkraft einer Klasse aufgibt: ein Block (= eine Kompetenz) + Startstufe + Anzahl Aufgaben. */
/** Eine Übung ist entweder eine Aufgabenserie zu einem Block oder ein Übungsblatt aus konkreten Aufgaben. */
export type AssignmentKind = "block" | "worksheet";

export interface Assignment {
  id: string;
  classId: string;
  kind: AssignmentKind;
  /** bei kind "block": Block-ID aus dem Katalog, sonst null */
  blockId: string | null;
  /** bei kind "worksheet": ID des Übungsblatts, sonst null */
  worksheetId: string | null;
  /** Anzeigetitel (Blocktitel bzw. Titel des Übungsblatts) */
  title: string;
  /** Startstufe: bei dieser Zuweisung vorausgewählte Stufe (die Kinder können sie selbst ändern) */
  level: Level;
  /** Anzahl Aufgaben in der Übungsrunde (bei Übungsblättern = Anzahl der Aufgaben des Blatts) */
  count: number;
  /** ISO-Datum YYYY-MM-DD oder null */
  dueDate: string | null;
  createdAt: string;
  note?: string;
  /** Name der Lehrkraft, die sie gestellt hat (nur in der Kinderansicht: „Frau Demo schreibt: …“) */
  teacherName?: string;
  /** Teil einer Hausaufgabe aus mehreren Übungen bzw. eines Trainingsplans (siehe HomeworkGroup) */
  groupId?: string;
  /** Teil eines Trainingsplans: Anzahl (fehlt = vorgegeben), Stufe (fehlt = Kind wählt), gemischte Übungen */
  countBy?: SheetCountBy;
  levelBy?: LevelBy;
  mix?: string[];
  /** false = kein Knopf „So geht’s“ bei dieser Hausaufgabe (fehlt = erlaubt) */
  examples?: false;
}

/** Rückmeldung je Aufgabe/To-do für das Kind: klar, ohne Münzen/Sterne. */
export type ResultGrade = "sicher" | "gut" | "weiter-ueben";

/**
 * Rundenpunkte: sehr gut ≥ 90, gut ≥ 50, sonst weiter üben – gemeinsam für Server und Oberfläche. 50 Punkte = alles im
 * 2. Versuch selbst gelöst: das ist „gut“ (passt zu „auf dem Weg“ ab 50 % ohne Lösungsweg im Lernstand).
 */
export const GOOD_SCORE = 50;
export function gradeOf(score: number): ResultGrade {
  return score >= 90 ? "sicher" : score >= GOOD_SCORE ? "gut" : "weiter-ueben";
}

export interface StudentAssignment extends Assignment {
  done: boolean;
  /** die Klasse hat Unterrichtsstunden eingestellt: Termin = Tag der Unterrichtsstunde („bis zur Unterrichtsstunde am …“), sonst nur „bis …“ */
  atLesson?: boolean;
  /** beste Runde zu dieser Zuweisung in Prozent (runScore), null = noch nicht geübt */
  bestScore: number | null;
  /** Anzahl Runden zu dieser Zuweisung */
  rounds: number;
  /** bearbeitete Aufgaben (alle Runden) – für „3 von mind. 6“ */
  solved?: number;
  /** die Übung wurde zurückgezogen (kommt nur über GET /api/assignments/:id/state; die Liste lässt solche Zuweisungen weg) */
  withdrawn?: true;
}

/**
 * GET /api/assignments/:id/state (Schüler:in): Stand der Zuweisung, die das Kind gerade gespielt hat – für den Ergebnisbildschirm,
 * auch wenn sie inzwischen zurückgezogen (Übung der Werkstatt) oder gelöscht wurde. "deleted" = es gibt sie nicht (mehr) für dieses Kind.
 */
export interface AssignmentRoundState {
  state: "active" | "withdrawn" | "deleted";
  /** fehlt bei "deleted" */
  assignment?: StudentAssignment;
}

export interface TeacherAssignment extends Assignment {
  doneCount: number;
  /** Kinder, für die die Hausaufgabe gilt (Teil-Hausaufgabe: nur die Empfänger) */
  studentCount: number;
  /** nur bei Hausaufgabe an einzelne Kinder: die Empfänger (IDs, noch in der Klasse) */
  recipients?: string[];
}

export interface NewAssignment {
  classId: string;
  kind: AssignmentKind;
  /** bei kind "block" */
  blockId?: string | null;
  /** bei kind "worksheet" */
  worksheetId?: string | null;
  level: Level;
  count: number;
  dueDate: string | null;
  note?: string;
}

/** Ergebnis einer abgeschlossenen Übungsrunde zu einem Block (Aufgaben werden im Browser erzeugt und geprüft). */
export interface SessionResult {
  /** Standard "block" */
  kind?: AssignmentKind;
  /** bei kind "block" */
  blockId?: string | null;
  /** bei kind "worksheet" – dann trägt jedes ItemResult seine blockId, und der Stand je Block wird mit fortgeschrieben */
  worksheetId?: string | null;
  /** Startstufe der Runde (bei Übungsblättern: gewählte Stufe bzw. 1) */
  level: Level;
  assignmentId?: string | null;
  /** jede Aufgabe der Runde in Reihenfolge – der Server wendet damit applyRun() aus content/progress.ts an */
  items: ItemResult[];
  /** Protokoll je Aufgabe (gleiche Reihenfolge wie items) – für die Lehrkraft-Ansicht der Lösungsversuche */
  log?: TaskLog[];
  /** geübt über eine der Klasse freigegebene Übungsseite (nur zur Einordnung; zählt als freies Üben) */
  sheetId?: string | null;
  /**
   * gemischter Eintrag (kind "block"): alle Übungen der Runde; blockId ist die erste. Jedes ItemResult trägt dann
   * seine blockId, der Stand je Block wird fortgeschrieben.
   */
  mix?: string[];
  /** Titel der gemischten Runde (z. B. „1.3 Runden“) */
  title?: string;
  /**
   * Fehlerarten der Runde (höchstens MAX_ROUND_MISTAKES, ohne Eingaben) – der Server prüft Form und Länge und speichert
   * sie als mistakes_json (bleibt auch ohne Lösungsprotokoll erhalten).
   */
  mistakes?: RoundMistake[];
  /**
   * Zeile eines freigegebenen Trainingsplans (planEntryKey), nur zusammen mit sheetId. Der Server speichert ihn an der
   * Runde (Schema 14) und leitet daraus „geschafft“ je Zeile ab.
   */
  entryKey?: string;
  /** Zeile ist ein gemischter Eintrag (auch wenn nur noch eine Übung verfügbar ist) – nur für die Quelle der pausierten Runde */
  mixEntry?: boolean;
  /**
   * Idempotenzschlüssel der Runde (Client: Schlüssel des Pending-Eintrags, 6–80 Zeichen A–Z a–z 0–9 _ -). Der Server speichert
   * je Person und Schlüssel höchstens eine Runde; eine Wiederholung bekommt dieselbe Antwort, ohne erneut zu zählen.
   */
  roundId?: string;
}

/**
 * Antwort auf POST /api/results, wenn nichts zu speichern war: alle Aufgaben stammen aus zurückgezogenen Übungen
 * (Serie / gemischte Runde). Nichts wird gespeichert, eine Hausaufgabe gilt nicht als erledigt; der Client verwirft den
 * Pending-Eintrag und zeigt den Ergebnisbildschirm ohne Stand.
 * `reason: "duplicate"`: dieselbe pausierte Runde wurde auf einem anderen Gerät schon beendet und gewertet – hier nicht noch
 * einmal (`message` ist der kindgerechte Text).
 */
export interface SessionResultNotSaved {
  saved: false;
  reason: "withdrawn" | "duplicate";
  message?: string;
}

/** Aufgaben eines Kindes auf einer Stufe einer Übung: bearbeitet und ohne Lösungsweg gelöst (1. oder 2. Versuch) */
export interface LevelTally {
  tasks: number;
  solvedWithout: number;
  /** Stufe sicher (Stand heute, Regel wie die Trios im Lernstand); fehlt = nicht sicher */
  sure?: boolean;
}

/** Eine Aufgabe einer Stufe für die Regel „sicher“ (ok = ohne Lösungsweg gelöst, run = Runde): im Kern, für alle Apps gleich */
export type { RecentItem };

/** Stand einer Übung nach der Lernstand-Regel: sicher und höchste sichere Stufe (0 = keine) */
export interface RoundStandSide { sure: boolean; sureLevel: 0 | 1 | 2 | 3 }
/** Eine Übung der eben gespeicherten Runde: Stand vorher und nachher (daraus: „Stufe neu sicher“) */
export interface RoundStand { blockId: string; before: RoundStandSide; after: RoundStandSide }

/** Stand eines Kindes in einem Block (+ Anzahl Runden). */
export interface BlockProgress extends BlockState {
  sessions: number;
  /** Übung sicher – dieselbe Regel wie im Lernstand (server/lernstand.ts sureBlocks); fehlt = nicht sicher */
  sure?: boolean;
  /**
   * Die letzten höchstens RECENT_PER_LEVEL Aufgaben je Stufe (älteste zuerst) mit dem, was levelStatus braucht: ok und Runde.
   * Aus denselben gespeicherten Runden wie der Lernstand (ohne ähnliche Aufgaben). Optional: GET /api/progress und die Antwort
   * auf POST /api/results liefern es, ältere Stände nicht; die Leiste „Ziel sicher“ und die Runde „bis ich sicher bin“ lesen es.
   */
  recent?: Partial<Record<Level, RecentItem[]>>;
  /** Übung „noch schwierig“ (Lücke) nach der Lernstand-Regel – nur GET /api/progress; Startseite ab Klasse 11 */
  gap?: boolean;
  /** höchste sichere Stufe (0 = keine) nach der Lernstand-Regel (levelStatusIn) – nur GET /api/progress; Startseite der Kinder */
  sureLevel?: 0 | 1 | 2 | 3;
  /** nur in der Antwort auf POST /api/results: alle Übungen der Runde mit Stand vorher/nachher (Lernstand-Regel) */
  stand?: RoundStand[];
  /**
   * nur in der Klassen-Übersicht (Lehrkraft mit Einsicht): Aufgaben je Stufe über alle Runden, jede Aufgabe nach ihrer
   * tatsächlichen Stufe (auch in Runden mit Stufenwechsel), ohne ähnliche Aufgaben (twin). Fehlt eine Stufe = nicht geübt.
   */
  byLevel?: Partial<Record<Level, LevelTally>>;
}

/** Eine Runde im Verlauf einer Übung (Kinder: „Zuletzt 5 von 6 auf mittel“, Säulen, Vergleich am Rundenende) */
export interface HistoryRun {
  at: string;
  /** Stufe der Runde: die der letzten Aufgabe (nach einem Wechsel die neue) */
  level: Level;
  correct: number;
  total: number;
  first: number;
  second: number;
  failed: number;
}

/** GET /api/progress/:blockId/history – eigene Runden (neueste zuerst) und Fehlerarten der letzten 3 Runden */
export interface BlockHistory {
  runs: HistoryRun[];
  /** je Fehlerart: in wie vielen der letzten 3 Runden (rounds), wie oft (n), davon selbst verbessert (fixed) */
  mistakes: (RoundMistake & { rounds: number })[];
}

/** GET /api/progress/summary – Wochenzeile und letzte Runde je Übung (für „Zuletzt …“ und „Mal wieder dran?“) */
/** Wochenziel (server/weekgoal.ts): an `goal` Tagen pro Woche üben; 0 = aus */
export interface WeekGoal {
  goal: 0 | 2 | 3 | 4;
  /** vom Kind gewählt (sonst Vorgabe nach Jahrgang) */
  chosen: boolean;
  /** Ziel dieser Woche (weniger Schultage → kleineres Ziel), done = Übungstage dieser Woche */
  target: number;
  done: number;
  reached: boolean;
  /** Ferienwoche: kein Ziel, bricht nichts */
  holiday: boolean;
  week: { day: string; practiced: boolean; school: boolean; today: boolean; future: boolean }[];
  /** Wochen in Folge mit erreichtem Ziel (inkl. laufender, wenn erreicht) und insgesamt (sinkt nie) */
  streak: number;
  total: number;
}

export interface ProgressSummary {
  /** seit Montag dieser Woche: Runden und neu gemeisterte Stufen (Übungen) */
  week: { rounds: number; mastered: number };
  weekGoal?: WeekGoal;
  /** letzte Runde je Übung (nur Runden einer Übung, nicht gemischt) */
  last: (HistoryRun & { blockId: string })[];
}

/** Angefangene (pausierte) Hausaufgaben-Runde eines Kindes (Lehrer-Ansicht) */
export interface PausedBy { done: number; count: number; since: string; /** Titel der Übung bzw. des Eintrags, bei der die Runde liegt (bei Hausaufgaben aus mehreren Teilen) */ what?: string }

export interface ClassProgress {
  classInfo: ClassInfo;
  students: StudentInfo[];
  /** einzelne Zuweisungen (ohne Teile von Hausaufgaben aus mehreren Übungen – die stehen in groups) */
  assignments: (Assignment & {
    doneBy: string[];
    /** je Kind: über diese Zuweisung bearbeitete Aufgaben (fehlt = noch nichts) – für „offen: 5 von mind. 8“ */
    tasksBy?: Record<string, number>;
    /** je Kind: angefangene (pausierte) Runde – fertige Aufgaben, Anzahl, angefangen am (ISO); zählt nicht */
    pausedBy?: Record<string, PausedBy>;
    /** nur bei Hausaufgabe an einzelne Kinder: die Empfänger (doneBy/tasksBy/pausedBy nur für sie) */
    recipients?: string[];
    /** die Werkstatt-Übung dahinter wurde zurückgezogen (bei einer Serie: alle ihre Aufgaben): die Kinder sehen die Zuweisung nicht mehr */
    withdrawn?: true;
    /** Aufgabenserie: so viele Aufgaben stammen aus zurückgezogenen Übungen (die Kinder bekommen sie nicht); fehlt = keine bzw. alle (dann withdrawn) */
    withdrawnItems?: number;
  })[];
  /** Hausaufgaben aus mehreren Übungen bzw. Trainingspläne als Hausaufgabe */
  groups?: ClassGroupSummary[];
  /** studentId → Stand je Block (nur geübte Blöcke; alle Runden zählen: frei, Pläne, Serien, Hausaufgaben) */
  progress: Record<string, BlockProgress[]>;
  /** Trainingspläne und Aufgabenserien, die der Klasse freigegeben bzw. als Hausaufgabe gegeben sind (für die Übersichten) */
  plans?: ClassItemUse[];
  series?: ClassItemUse[];
  /** Übungen, die der Klasse verteilt sind (Hausaufgaben, Freigaben, Serien, Pläne) – für „Kapitel mit Aktivität“ */
  distributed?: string[];
}

/** Ein Trainingsplan bzw. eine Aufgabenserie in einer Klasse */
export interface ClassItemUse {
  id: string;
  title: string;
  released: boolean;
  /** Hausaufgabe daraus: nächster offener bzw. letzter Termin */
  homework: { due: string | null; open: boolean } | null;
  /** nur Pläne: Einträge, deren Übungen alle zurückgezogen sind (die Kinder sehen sie nicht) */
  withdrawnEntries?: number;
}

// ---------------------------------------------------------------------------
// Trainingspläne (intern „Übungsseiten“, PracticeSheet): Zusammenstellungen z. B. zur Klassenarbeit, auch öffentlich
// ohne Anmeldung übbar (dann ohne Speicherung). Aufbau wie eine Checkliste: Überschriften → „Ich kann …“-Einträge →
// Übungen oder eine Aufgabenserie.

/**
 * Wer legt die Anzahl der Aufgaben eines Eintrags fest?
 * teacher = „Ich gebe vor“ (count Aufgaben), child = „Kind wählt“ 3 · 5 · 10 (CHILD_COUNTS),
 * min = „Mindestens“ count Aufgaben, mehr darf (erledigt, sobald insgesamt count geschafft sind)
 */
export type SheetCountBy = "teacher" | "child" | "min";
/**
 * Auswahl der Kinder bei „Kind wählt“. Gespeicherte Einträge mit Anzahl 6 (früher 3 · 6 · 10; bei „Kind wählt“ nur ein
 * Vorschlag) bleiben gültig: die Zahl wird nirgends gegen diese Liste geprüft, alte Adressen mit /6 laufen mit 6 Aufgaben.
 */
export const CHILD_COUNTS = [3, 5, 10] as const;

/** Wer bestimmt die Stufe beim Üben? child = das Kind wählt (Startstufe vorausgewählt), fixed = fest auf der Startstufe */
export type LevelBy = "child" | "fixed";

export interface SheetItem {
  /** "note" = Hinweis-Zeile (nur text, z. B. „Erst Buch S. 36 Nr. 1–3“); fehlt = Eintrag */
  kind?: "note";
  /** „Ich kann …“-Satz ohne „Ich kann“, z. B. „Zahlen in die Stellenwerttafel eintragen“ (bei kind "note": der Hinweis) */
  text: string;
  /** passende Blöcke (fertige Block-IDs aus dem Katalog), in sinnvoller Reihenfolge; leer bei einer Aufgabenserie */
  blockIds: string[];
  /** optionaler Hinweis, z. B. „Buch S. 36 Nr. 2“ */
  note?: string;
  /** Verweis auf eine eigene Aufgabenserie (Worksheet) statt Übungen – kein Trainingsplan im Trainingsplan */
  worksheetId?: string;
  /** nur Anzeige, vom Server ergänzt: Titel und Anzahl Aufgaben der Aufgabenserie */
  worksheetTitle?: string;
  worksheetCount?: number;
  /** nur Anzeige für Kinder, vom Server ergänzt: Übung je Aufgabe der Serie (für das Zeichen „zählt für die Challenge“) */
  worksheetBlocks?: string[];
  /** nur Anzeige, vom Server gesetzt: gerade nicht verfügbar (Übungen zurückgezogen, Serie gelöscht) – bleibt an seiner Stelle, damit Adressen nicht wandern */
  unavailable?: boolean;
  /** Aufgaben je Übung für diesen Eintrag (3–20; fehlt = Vorgabe des Plans bzw. der Verteilung bzw. 6) */
  count?: number;
  /** Anzahl abweichend von der Vorgabe des Plans (fehlt = Vorgabe) */
  countBy?: SheetCountBy;
  /**
   * true = EIN Eintrag, Aufgaben aus allen blockIds gemischt (ganzer Abschnitt, ganzes Kapitel, Auswahl; bis
   * SHEET_MIX_BLOCKS Übungen). Ohne = je Übung eine eigene Zeile (bisheriges Verhalten, höchstens 6).
   */
  mix?: boolean;
  /** Kinder-Ansicht eines gemischten Eintrags mit zurückgezogenen Übungen: die volle Liste, nur für den Zeilenschlüssel (planEntryKey) */
  keyBlockIds?: string[];
  /** Stufe abweichend von der Vorgabe des Plans (fehlt = Vorgabe) */
  levelBy?: LevelBy;
  startLevel?: Level;
}

/** Höchstens so viele Übungen in einem gemischten Eintrag (ein ganzes Kapitel passt hinein) */
export const SHEET_MIX_BLOCKS = 80;

/**
 * Schlüssel einer Zeile, wie die Kinder sie sehen: Aufgabenserie, gemischter Eintrag bzw. Eintrag mit einer Übung – bei
 * älteren Einträgen mit mehreren (nicht gemischten) Übungen je Übung (blockId). Hängt am Inhalt, nicht an der Stelle,
 * damit Umsortieren im Plan nichts durcheinanderbringt.
 */
export const planEntryKey = (item: Pick<SheetItem, "worksheetId" | "blockIds" | "mix" | "keyBlockIds">, blockId: string | null): string =>
  item.worksheetId ? "serie:" + item.worksheetId : (blockId ?? (item.mix ? item.keyBlockIds ?? item.blockIds : item.blockIds).join(","));

export interface PlanRowRef {
  /** Abschnitt und Zeile im Plan */
  s: number;
  i: number;
  item: SheetItem;
  /** bei älteren Einträgen mit mehreren Übungen: die Übung dieser Zeile */
  blockId: string | null;
  key: string;
}

/**
 * Übbare Zeilen eines Plans (ohne Hinweise): je Eintrag eine, bei älteren Einträgen mit mehreren, nicht gemischten
 * Übungen je Übung eine. `ready` filtert Übungen ohne Aufgaben (wie die Kinder-Ansicht).
 */
export function planRows(sections: readonly SheetSection[], ready: (blockId: string) => boolean = () => true): PlanRowRef[] {
  const rows: PlanRowRef[] = [];
  sections.forEach((section, s) => section.items.forEach((item, i) => {
    if (item.kind === "note" || item.unavailable) return;
    if (item.worksheetId) { rows.push({ s, i, item, blockId: null, key: planEntryKey(item, null) }); return; }
    const ids = item.blockIds.filter(ready);
    if (!ids.length) return;
    // gemischter Eintrag: Schlüssel immer aus der vollen Liste – bleibt bei zurückgezogenen Übungen stabil und fällt nie mit
    // einem Einzeleintrag der übrigen Übung zusammen
    if (item.mix) rows.push({ s, i, item, blockId: null, key: planEntryKey(item, null) });
    else if (ids.length === 1) rows.push({ s, i, item, blockId: null, key: planEntryKey({ blockIds: ids }, null) });
    else for (const id of ids) rows.push({ s, i, item, blockId: id, key: planEntryKey(item, id) });
  }));
  return rows;
}

/** Ist eine Zeile geschafft? „Mindestens n“: sobald insgesamt n Aufgaben bearbeitet sind; sonst nach einer Runde. */
export function entryDone(rules: Pick<EntryRules, "countBy" | "count">, rounds: number, tasks: number): boolean {
  return rules.countBy === "min" ? tasks >= rules.count : rounds > 0;
}

/** Stand eines Kindes in einer Zeile eines Plans (aus den gespeicherten Runden) */
export interface EntryTally {
  rounds: number;
  /** bearbeitete Aufgaben (alle Runden) */
  tasks: number;
  /** davon gelöst */
  solved: number;
  /** letzte Runde (ISO) */
  last: string;
  /** Stufe der letzten Aufgabe der letzten Runde */
  level: Level;
  /** beste Runde in Prozent */
  best: number;
}

export interface SheetSection {
  /** Überschrift; "" = ohne Überschrift (z. B. Einträge vor der ersten Überschrift) */
  title: string;
  items: SheetItem[];
}

/** Anzahl und Stufe, die für einen Eintrag gelten (Eintrag → Vorgabe des Plans → Standard) */
export interface EntryRules {
  countBy: SheetCountBy;
  /** teacher/min: Anzahl; child: nur ein Vorschlag (alt 6, bleibt gültig; die App startet mit der mittleren Auswahl) */
  count: number;
  levelBy: LevelBy;
  startLevel: Level;
  /** false = kein Knopf „So geht’s“ (Beispiel vor dem Lösen); fehlt = erlaubt */
  examples?: boolean;
}

/** Standard für Trainingspläne: Kind wählt Anzahl und Stufe, Start mittel */
export const PLAN_DEFAULTS: EntryRules = { countBy: "child", count: 6, levelBy: "child", startLevel: 2 };
/** Bisherige Pläne ohne Vorgabe: Lehrkraft gibt die Anzahl vor (6), Kind wählt die Stufe (wie bisher) */
export const LEGACY_PLAN_RULES: EntryRules = { countBy: "teacher", count: 6, levelBy: "child", startLevel: 1 };

/** Regeln eines Eintrags auflösen */
export function entryRules(sheet: Pick<PracticeSheet, "rules">, item: Pick<SheetItem, "count" | "countBy" | "levelBy" | "startLevel">): EntryRules {
  const base = { ...LEGACY_PLAN_RULES, ...(sheet.rules ?? {}) };
  const countBy = item.countBy ?? base.countBy;
  return {
    countBy,
    count: item.count ?? base.count,
    levelBy: item.levelBy ?? base.levelBy,
    startLevel: item.startLevel ?? base.startLevel,
    ...(base.examples === false ? { examples: false } : {}),
  };
}

export interface PracticeSheet {
  id: string;
  /** Teil der öffentlichen Adresse #/tp/<slug> (alt: #/uebungsseite/<slug>); a–z, 0–9, Bindestrich */
  slug: string;
  title: string;
  /** z. B. „MA-5a · Klassenarbeit am 1. Oktober“ */
  subtitle?: string;
  /** kurzer Einleitungstext für die Kinder */
  intro?: string;
  sections: SheetSection[];
  /** Vorgabe für alle Einträge (Anzahl, Stufe); fehlt = LEGACY_PLAN_RULES (ältere Pläne) */
  rules?: EntryRules;
  /** öffentlich erreichbar? (eingebaute Seiten sind immer veröffentlicht) */
  published: boolean;
  /** "builtin" = im Code hinterlegt (nicht bearbeitbar), "teacher" = von einer Lehrkraft angelegt */
  source: "builtin" | "teacher";
  /** nur bei eigenen Seiten der angemeldeten Lehrkraft true */
  editable?: boolean;
  updatedAt: string;
  /**
   * Klassen, für die die Seite „zum freiwilligen Üben“ freigegeben ist (nur in Lehrkraft-Antworten, nur Klassen mit
   * eigenem Zugriff). Übungsseiten sind KEINE To-dos: kein Termin, kein „offen/erledigt“ – anders als Übungsblätter.
   */
  classIds?: string[];
  /** nur für angemeldete Kinder (GET /api/my-sheets…): eigener Stand je Zeile (planEntryKey) aus den Runden über diesen Plan */
  entryProgress?: Record<string, EntryTally>;
  /** nur eigene Pläne in Lehrkraft-Antworten: Ordner (null = „Ohne Ordner“) */
  folderId?: string | null;
  /** nur in der Liste der Lehrkraft (GET /api/sheets): alle Übungen des Plans, auch aus Einträgen mit Aufgabenserie (für Jahrgang/Kapitel-Filter) */
  blockIds?: string[];
  /** nur in der Liste der Lehrkraft: Einträge (ohne Hinweiszeilen), die die Kinder bekommen – wie in der Übersicht; abzüglich withdrawnEntries */
  entries?: number;
  /** nur in der Liste der Lehrkraft: Einträge, deren Übungen alle zurückgezogen sind (die Kinder sehen sie nicht); fehlt = keine */
  withdrawnEntries?: number;
}

export type NewPracticeSheet = Omit<PracticeSheet, "id" | "source" | "editable" | "updatedAt" | "classIds" | "folderId" | "blockIds">;

/** Eine Aufgabenserie, die der Klasse eines Kindes zum freiwilligen Üben freigegeben ist („Zum Üben“). */
export interface ClassSeries {
  worksheet: Pick<Worksheet, "id" | "title" | "intro" | "mode"> & { count: number };
  classId: string;
  className: string;
  sharedAt: string;
}

/** Eine Übungsseite, die der Klasse eines Kindes freigegeben ist (Schüler:innen-Startseite „Zum Üben“). */
export interface ClassSheet {
  sheet: PracticeSheet;
  classId: string;
  className: string;
  /** Freigabe-Zeitpunkt (ISO) */
  sharedAt: string;
  /** wer den Plan freigegeben hat (Kinder: „Plan von Frau X“); fehlt bei eingebauten Freigaben (Kapitel) */
  teacherName?: string;
}

// ---------------------------------------------------------------------------
// Aufgabenserien (intern „Übungsblätter“, Worksheet): individuell zusammengestellte, KONKRETE Aufgaben – EIN Durchgang
// mit festem Ende. Jede Aufgabe trägt ihre eigene Stufe (WorksheetItem.level), die Reihenfolge ist die der Liste –
// ein Editor mit Stufe je Aufgabe und Umsortieren braucht also kein neues Datenformat.

/**
 * fixed              = immer genau diese Aufgaben
 * variant-same-level = je Aufgabe eine neue Variante desselben Blocks auf derselben Stufe
 * variant-free-level = je Aufgabe eine neue Variante desselben Blocks; die Stufe wählt das Kind (mit Vorschlägen)
 */
export type WorksheetMode = "fixed" | "variant-same-level" | "variant-free-level";

export interface WorksheetItem {
  blockId: string;
  level: Level;
  /** Momentaufnahme der Aufgabe, wie die Lehrkraft sie ausgewählt hat (bei „fixed“ wird genau diese gestellt) */
  task: Task;
}

/**
 * Zwischenkarte im Durchgang: Überschrift („Teil 2: Zahlenstrahl“) oder Hinweis, den das Kind VOR der Aufgabe mit
 * Index `at` (0-basiert) sieht. Mehrere Karten vor derselben Aufgabe in Listenreihenfolge.
 */
export interface WorksheetMark {
  at: number;
  kind: "head" | "note";
  text: string;
}

export interface Worksheet {
  id: string;
  title: string;
  /** kurzer Hinweis für die Kinder (optional) */
  intro?: string;
  mode: WorksheetMode;
  items: WorksheetItem[];
  /** Zwischenkarten (Überschriften, Hinweise); fehlt = keine */
  marks?: WorksheetMark[];
  /**
   * Startstufe: bei „Stufe wählt das Kind“ vorausgewählt, sonst Vorgabe für neue Aufgaben im Editor.
   * Fehlt (ältere Serien) = Startstufe der Zuweisung bzw. leicht.
   */
  startLevel?: Level;
  /** Übungen, aus denen die Serie zusammengestellt wurde (auch solche, die gerade nicht vorkommen) – nur für den Editor */
  pool?: string[];
  /** öffentliche Adresse #/blatt/<slug> (ohne Anmeldung, ohne Speicherung); null = nicht öffentlich */
  slug: string | null;
  published: boolean;
  /** nur bei eigenen Blättern der angemeldeten Lehrkraft true */
  editable?: boolean;
  updatedAt: string;
  /** nur für die Eigentümerin: Ordner (null = „Ohne Ordner“) */
  folderId?: string | null;
  /** Liste der Lehrkraft (GET /api/worksheets): so viele Aufgaben stammen aus zurückgezogenen Werkstatt-Übungen; Kinder (GET /api/worksheets/:id): so viele wurden weggelassen. Fehlt = keine */
  withdrawn?: number;
}

export type NewWorksheet = Omit<Worksheet, "id" | "editable" | "updatedAt" | "folderId">;

/**
 * Ordner einer Lehrkraft (einstufig) – EIN Ordnerbaum für Aufgabenserien und Trainingspläne; jede Liste zeigt darin
 * ihre eigenen Elemente. Ordner löschen: Inhalt wandert nach „Ohne Ordner“.
 */
export interface Folder {
  id: string;
  name: string;
  /** übergeordneter Ordner; null = oberste Ebene (höchstens 3 Ebenen, FOLDER_MAX_DEPTH) */
  parentId: string | null;
}

/** Ordner in Ordnern: höchstens so viele Ebenen („Klasse 6 › Brüche › Klassenarbeit“) */
export const FOLDER_MAX_DEPTH = 3;

/** In Ordner verschieben (POST /api/folders/move); folderId null = „Ohne Ordner“ */
export interface FolderMove {
  kind: "series" | "plan";
  ids: string[];
  folderId: string | null;
}

// ---------------------------------------------------------------------------
// Aufgaben verteilen (Lehrkraft-Seite „Aufgaben“): Kapitel, Abschnitte oder einzelne Übungen in einem Rutsch
// als Hausaufgabe, zum Üben freigeben oder als Übungsblatt.

/**
 * homework  = Hausaufgabe: To-do mit (optionalem) Termin, Ergebnisse je Kind
 * release   = zum Üben freigeben: freiwillig, ohne Termin, unter „Zum Üben“; gilt, bis sie zurückgenommen wird
 * worksheet = Übungsblatt: feste Aufgaben (für alle gleich oder neue Zahlen je Kind), danach im Blatt-Editor änderbar
 */
export type AssignKind = "homework" | "release" | "worksheet";

interface AssignBase {
  /** Klassen (owner/shared-edit oder noch ohne Betreuung → wird übernommen). Übungsblatt: 0 = nur anlegen */
  classIds: string[];
  /** fertige Übungen (Block-IDs); der Server sortiert sie in Buchreihenfolge */
  blockIds: string[];
}

export interface HomeworkRequest extends AssignBase {
  kind: "homework";
  level: Level;
  /**
   * each  = je Übung eine Hausaufgabe mit `count` Aufgaben (höchstens 30 Übungen)
   * mixed = EINE Hausaufgabe mit insgesamt `count` Aufgaben, zufällig aus den Übungen gezogen (als Übungsblatt
   *         „Stufe wählt das Kind“ gespeichert, Startstufe = level)
   */
  split: "each" | "mixed";
  /** each: 3–20 Aufgaben je Übung; mixed: 2–30 insgesamt */
  count: number;
  dueDate: string | null;
  note?: string;
  /** nur bei mixed: Titel für die Kinder, z. B. „Kapitel 1 gemischt“ */
  title?: string;
}

export interface ReleaseRequest extends AssignBase {
  kind: "release";
}

export interface WorksheetRequest extends AssignBase {
  kind: "worksheet";
  title: string;
  /** Aufgaben je Übung (1–3); mehr als 30 Aufgaben → Übungen werden zufällig gezogen */
  perBlock: number;
  /** fixed = für alle gleich, variant-same-level = neue Zahlen je Kind */
  mode: Extract<WorksheetMode, "fixed" | "variant-same-level">;
  level: Level;
  dueDate: string | null;
  note?: string;
}

export type AssignRequest = HomeworkRequest | ReleaseRequest | WorksheetRequest;

/** Was sich mit „Rückgängig“ zurücknehmen lässt (jede Aktion wird beim Rückgängigmachen erneut auf Rechte geprüft). */
export interface AssignUndo {
  /** angelegte Hausaufgaben löschen */
  assignmentIds?: string[];
  /** angelegte Übungsblätter löschen (Zuweisungen darauf verschwinden mit) */
  worksheetIds?: string[];
  /** NEU freigegebene Übungen wieder entfernen */
  released?: { classId: string; blockIds: string[] }[];
  /** zurückgenommene Freigaben wiederherstellen */
  revoked?: { classId: string; blockIds: string[] }[];
  /** angelegte Hausaufgaben aus mehreren Übungen / Trainingspläne als Hausaufgabe löschen (mit allen Teilen) */
  groupIds?: string[];
  /** NEU freigegebene Aufgabenserien bzw. Trainingspläne wieder entfernen */
  releasedItems?: ReleasedItem[];
  /** zurückgenommene Freigaben von Aufgabenserien bzw. Trainingsplänen wiederherstellen */
  revokedItems?: ReleasedItem[];
  /** bei einer Teil-Hausaufgabe ergänzte Kinder wieder austragen (Zusammenführen bzw. „Kinder ändern“) */
  addedRecipients?: RecipientChange[];
  /** bei einer Teil-Hausaufgabe ausgetragene Kinder wieder eintragen („Kinder ändern“) */
  removedRecipients?: RecipientChange[];
}

/** PUT …/recipients: neue Liste, wer dazu kam bzw. wegfiel, Rückgängig */
export interface RecipientsChanged {
  recipients: string[];
  added: string[];
  removed: string[];
  undo: AssignUndo;
}

/** Kinder einer Teil-Hausaufgabe (Einzel-HA oder Gruppe) */
export interface RecipientChange {
  assignmentId?: string;
  groupId?: string;
  userIds: string[];
}

export interface ReleasedItem {
  classId: string;
  type: "series" | "plan";
  /** Worksheet- bzw. PracticeSheet-ID */
  id: string;
}

export interface AssignResult {
  kind: AssignKind;
  /** angelegte Zuweisungen (alle Klassen) */
  assignmentIds: string[];
  /** angelegtes Übungsblatt (worksheet bzw. homework/mixed) */
  worksheetId: string | null;
  /** tatsächlich verwendete Übungen (bei mehr als 30 Aufgaben auf einem Blatt zufällig gezogen) */
  blockCount: number;
  /** Aufgaben je Kind (Summe über alle Hausaufgaben bzw. Aufgaben des Blatts; Freigabe: 0) */
  taskCount: number;
  /** neu freigegeben (Freigabe; schon freigegebene zählen nicht) */
  released: number;
  undo: AssignUndo;
}

/** Stand einer Übung in einer Klasse (für die Marken im Katalog) */
export interface BlockClassStatus {
  /**
   * Hausaufgabe (auch gemischte): open = Termin heute oder später bzw. ohne Termin; due = nächster offener bzw. letzter
   * Termin; kids = nur bei Hausaufgabe an einzelne Kinder: Anzahl der Kinder
   */
  homework?: { open: boolean; due: string | null; kids?: number; /** Werkstatt-Übung zurückgezogen: die Kinder sehen die Hausaufgabe nicht (open ist dann false) */ withdrawn?: boolean };
  /** zum Üben freigegeben */
  released?: boolean;
  /** auf einem der Klasse zugewiesenen Übungsblatt */
  worksheet?: boolean;
}

export interface ClassCatalogStatus {
  classId: string;
  studentCount: number;
  /** offene Hausaufgaben (Zuweisungen, auch Aufgabenserien; eine Hausaufgabe aus mehreren Übungen zählt einmal) */
  openAssignments: number;
  /** offene Hausaufgaben, die nur aus zurückgezogenen Werkstatt-Übungen bestehen (die Kinder sehen sie nicht; zählen nicht als offen); fehlt = keine */
  withdrawnAssignments?: number;
  /** freigegebene Übungen */
  released: number;
  /** nur Übungen mit irgendeinem Stand */
  blocks: Record<string, BlockClassStatus>;
}

// ---------------------------------------------------------------------------
// Verteilen (neues Modell): WAS (Übungen aus dem Katalog, Aufgabenserie, Trainingsplan) × WIE (freigeben oder
// Hausaufgabe). Mehrere Übungen bzw. ein Trainingsplan als Hausaufgabe werden EINE Hausaufgabe (HomeworkGroup) mit
// je einer Zuweisung pro Übung bzw. Aufgabenserie als Teil; erledigt = jeder Teil erledigt.

export type DistributeTarget =
  | { type: "blocks"; blockIds: string[] }
  | { type: "series"; worksheetId: string }
  | { type: "plan"; sheetId: string };

/** release = freiwillig unter „Zum Üben“, ohne Termin; homework = To-do mit Termin, braucht ein klares „erledigt“ */
export type DistributeMode = "release" | "homework";

export interface DistributeRequest {
  target: DistributeTarget;
  mode: DistributeMode;
  /** Klassen (owner/shared-edit oder noch ohne Betreuung → wird übernommen) */
  classIds: string[];
  /** nur homework: Tag der Unterrichtsstunde, bis zu der die Hausaufgabe erledigt sein soll */
  dueDate?: string | null;
  /** nur homework: abweichender Termin je Klasse (z. B. je nach Unterrichtstagen); fehlt eine Klasse, gilt dueDate */
  dueDates?: Record<string, string>;
  /** nur homework: Aufgaben je Übung (3–20, Standard 6); beim Trainingsplan für Einträge ohne eigene Anzahl */
  count?: number;
  /**
   * nur homework mit Übungen: Anzahl-Regel wie im Trainingsplan: teacher = genau count, child = Kind wählt 3 · 5 · 10,
   * min = mindestens count (mehr darf). Fehlt = teacher (wie bisher).
   */
  countBy?: SheetCountBy;
  /** nur homework: false = Beispiele („So geht’s“) ausschalten; fehlt = erlaubt */
  examples?: boolean;
  note?: string;
  /** nur homework mit mehreren Übungen: Titel für die Kinder (sonst aus der Auswahl) */
  title?: string;
  /** nur homework und genau eine Klasse: nur diese Kinder (Teil-Hausaufgabe); fehlt = ganze Klasse */
  studentIds?: string[];
  /**
   * nur mit studentIds: Kinder, die dasselbe schon als offene Hausaufgabe haben – skip (Standard) = weglassen,
   * add = trotzdem eine weitere Hausaufgabe
   */
  onOverlap?: "skip" | "add";
}

/** POST /api/assign/overlap – welche Kinder haben dasselbe schon als offene, nicht erledigte Hausaufgabe? */
export interface OverlapRequest {
  classId: string;
  target: DistributeTarget;
  /** fehlt = alle Kinder der Klasse */
  studentIds?: string[];
  today?: string;
}

export interface OverlapResult {
  overlaps: { studentId: string; dueDate: string | null }[];
}

export interface DistributeResult {
  mode: DistributeMode;
  /** angelegte Zuweisungen (einzelne Übung bzw. Aufgabenserie als Hausaufgabe; Teile von Gruppen nicht) */
  assignmentIds: string[];
  /** angelegte Hausaufgaben aus mehreren Übungen bzw. Trainingspläne als Hausaufgabe (je Klasse eine) */
  groupIds: string[];
  /** neu freigegeben: Übungen bzw. Klassen (Serie/Plan); schon Freigegebenes zählt nicht */
  released: number;
  /** Aufgaben je Kind (Hausaufgabe) */
  taskCount: number;
  undo: AssignUndo;
  /** Teil-Hausaufgabe: Anzahl Kinder, die sie jetzt (neu) haben */
  recipients?: number;
  /** Teil-Hausaufgabe: weggelassene Kinder (hatten dasselbe schon offen) */
  skipped?: string[];
  /** Teil-Hausaufgabe: an eine gleiche offene Teil-Hausaufgabe angehängt statt neu angelegt */
  merged?: boolean;
  /** Jahrgang 12/13: eA-Übung(en) an eine gA-Klasse verteilt – kurzer Hinweis für die Lehrkraft (nicht blockierend) */
  notice?: string;
}

export type GroupKind = "blocks" | "plan";

/** Ein Teil einer Hausaufgabe: eine Übung (count Aufgaben) oder eine Aufgabenserie */
export interface GroupPart {
  assignmentId: string;
  kind: AssignmentKind;
  blockId: string | null;
  worksheetId: string | null;
  level: Level;
  count: number;
  /** Anzahl: fehlt = vorgegeben (count); child = Kind wählt 3 · 5 · 10; min = mindestens count */
  countBy?: SheetCountBy;
  /** fixed = Stufe fest (level); fehlt = Kind wählt (level vorausgewählt) */
  levelBy?: LevelBy;
  /** gemischter Eintrag: alle Übungen (blockId ist die erste) */
  mix?: string[];
  /** false = kein Knopf „So geht’s“ (fehlt = erlaubt) */
  examples?: false;
  /** Eintrag im Plan (Abschnitt, Zeile) – ordnet den Teil seiner Zeile zu */
  entry?: [number, number];
}

/** Hausaufgabe aus mehreren Übungen (Kapitel, Abschnitt, Auswahl) oder ein Trainingsplan als Hausaufgabe */
export interface HomeworkGroup {
  id: string;
  classId: string;
  kind: GroupKind;
  /** bei kind "plan": der Trainingsplan, aus dem sie entstand */
  sheetId: string | null;
  title: string;
  dueDate: string | null;
  note?: string;
  createdAt: string;
  /** Momentaufnahme beim Verteilen: Überschriften, Hinweise, Einträge (wie ein Trainingsplan), Vorgabe des Plans */
  content: Pick<PracticeSheet, "subtitle" | "intro" | "sections" | "rules">;
  parts: GroupPart[];
}

export interface StudentGroupPart extends GroupPart {
  done: boolean;
  bestScore: number | null;
  /** geschaffte Aufgaben insgesamt (alle Runden) – für „3 von mind. 6“ */
  solved?: number;
}

export interface StudentGroup extends Omit<HomeworkGroup, "parts"> {
  parts: StudentGroupPart[];
  /** Name der Lehrkraft (für „Frau Demo schreibt: …“) */
  teacherName?: string;
  /** nur wenn Teile zurückgezogen sind: ursprüngliche Nummer (1-basiert) je Teil von parts – die fehlenden Nummern sind zurückgezogen */
  partNumbers?: number[];
  done: boolean;
  /** wie StudentAssignment.atLesson */
  atLesson?: boolean;
}

export interface ClassGroupSummary {
  id: string;
  kind: GroupKind;
  /** bei kind "plan": der Trainingsplan (für die Übersicht je Plan) */
  sheetId?: string | null;
  title: string;
  dueDate: string | null;
  note?: string;
  createdAt: string;
  partCount: number;
  /** Teile, deren Werkstatt-Übung zurückgezogen wurde (zählen nicht in partCount; die Kinder sehen sie nicht) */
  withdrawnParts?: number;
  /** gemischte Teile (Plan-Hausaufgabe), in denen einzelne Übungen zurückgezogen wurden – die Kinder üben mit dem Rest */
  withdrawnInMix?: number;
  /** zurückgezogene Übungen insgesamt (verschiedene Übungen, nicht Einträge) */
  withdrawnBlocks?: number;
  /** Hausaufgabe aus mehreren Übungen: die Übungen der Teile (Block-IDs, in Reihenfolge) */
  partBlockIds?: string[];
  /** Kinder, die jeden Teil erledigt haben */
  doneBy: string[];
  /** je Kind: erledigte Teile */
  partsDone: Record<string, number>;
  /** je Kind: angefangene (pausierte) Runde eines Teils (Lehrer-Ansicht, zählt nicht) */
  pausedBy?: Record<string, PausedBy>;
  /** nur bei Hausaufgabe an einzelne Kinder: die Empfänger (doneBy/partsDone nur für sie) */
  recipients?: string[];
}

/** Stand einer Aufgabenserie bzw. eines Trainingsplans in einer Klasse (Liste „Aufgabenserien“/„Trainingspläne“) */
export interface ClassUse {
  classId: string;
  released: boolean;
  /** Hausaufgabe: nächster offener bzw. letzter Termin */
  homework: { due: string | null; open: boolean } | null;
  /** zuletzt an diese Klasse verteilt (Zeitpunkt, ISO) – für „zuletzt verteilt“ */
  at?: string;
}

export interface OwnUsage {
  series: Record<string, ClassUse[]>;
  plans: Record<string, ClassUse[]>;
}

// ---------------------------------------------------------------------------
// Übersicht je Trainingsplan bzw. Aufgabenserie und Klasse (Lehrkraft): Kinder × Zeilen bzw. Aufgaben

/** Spalte der Übersicht: eine Zeile des Plans (wie die Kinder sie sehen) bzw. eine Aufgabe der Serie */
export interface OverviewColumn {
  /** planEntryKey bzw. Nummer der Aufgabe (0-basiert, als Text) */
  key: string;
  /** Überschrift darüber ("" = ohne) */
  section: string;
  title: string;
  /** Zeile eines älteren Eintrags mit mehreren Übungen: dessen Text (z. B. „Ich kann runden“) */
  entry?: string;
  kind: "block" | "mix" | "series" | "task";
  blockIds: string[];
  worksheetId?: string;
  /** Plan: Anzahl/Stufe dieser Zeile (bei Serien-Zeilen fehlt es; count = Aufgaben der Serie) */
  rules?: EntryRules;
  count?: number;
  /** Serie: Stufe der Aufgabe */
  level?: Level;
  /** Serie: Übung dahinter zurückgezogen (die Kinder bekommen diese Aufgabe nicht) */
  withdrawn?: true;
}

export interface OverviewCell extends EntryTally {
  done: boolean;
  /** Serie: Ergebnis dieser Aufgabe in der letzten Runde */
  outcome?: Outcome;
}

export interface ItemOverview {
  kind: "plan" | "series";
  id: string;
  title: string;
  classInfo: ClassInfo;
  students: StudentInfo[];
  columns: OverviewColumn[];
  /** studentId → Spalte → Stand (fehlt = offen) */
  cells: Record<string, Record<string, OverviewCell>>;
  /** Plan: Lernstand heute je Kind und Zeile (Übung des Eintrags; bei mehreren Übungen zusammengefasst ohne Stufen; fehlt = Serie) */
  /** je Kind und Spalte; mehrere Übungen in einem Eintrag: Stufen zusammengefasst, count = je Stufe [sicher, Übungen mit dieser Stufe] */
  stand?: Record<string, Record<string, { status: LsStatus; sure: Level[]; levels: Level[]; count?: Partial<Record<Level, [number, number]>> }>>;
  /** Serie: Runden je Kind (fehlt = noch nicht bearbeitet) */
  rounds?: Record<string, { rounds: number; last: string; score: number }>;
  released: boolean;
  homework: { due: string | null; open: boolean } | null;
  /** nur Hausaufgabe an einzelne Kinder (nicht freigegeben): die Kinder, die sie haben – die anderen zählen nicht */
  homeworkKids?: string[];
  /** Plan: Einträge, deren Übungen alle zurückgezogen sind – stehen nicht in columns, die Kinder sehen sie nicht */
  withdrawnEntries?: number;
}

// ---------------------------------------------------------------------------
// Lehrkraft-Startseite (Dashboard)

export interface DashboardAssignment extends TeacherAssignment {
  className: string;
  /** Durchschnitt der besten Runde je Kind (nur Kinder, die geübt haben), null = noch niemand */
  averageScore: number | null;
}

/** Hausaufgabe aus mehreren Übungen bzw. aus einem Trainingsplan (steht auf der Klassenseite als Gruppe) */
export interface DashboardGroup {
  id: string;
  classId: string;
  className: string;
  kind: GroupKind;
  title: string;
  dueDate: string | null;
  /** Kinder, die alle Teile erledigt haben */
  doneCount: number;
  /** Kinder, für die die Hausaufgabe gilt (Teil-Hausaufgabe: nur die Empfänger) */
  studentCount: number;
  partCount: number;
  /** Trainingsplan: Kennung des Plans (Planseite der Klasse) */
  sheetId?: string;
  /** zurückgezogene Übungen (verschiedene), die den Kindern fehlen; fehlt = keine */
  withdrawnBlocks?: number;
  /** nur bei Hausaufgabe an einzelne Kinder: die Empfänger (IDs) */
  recipients?: string[];
}

export interface DashboardStudent {
  studentId: string;
  name: string;
  classId: string;
  className: string;
  /** Aufgaben der letzten 7 Tage */
  tasks: number;
  rounds: number;
  lastActive: string | null;
}

export interface DashboardActivity {
  at: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  /** `level` = Abgabe eines Kurs-Levels (taskId, levelStatus); score 100 = gelöst, 0 = nicht */
  kind: AssignmentKind | "level";
  title: string;
  blockId: string | null;
  worksheetId: string | null;
  score: number;
  tasks: number;
  assignmentId: string | null;
  taskId?: string;
  levelStatus?: "success" | "fail" | "error";
}

/**
 * „Gerade aktiv“ für Lehrkräfte (GET /api/live bzw. /api/classes/:id/live) – ohne Dauerverbindung aus vorhandenen
 * Zeitstempeln abgeleitet (server/live.ts): „uebt“ = angefangene Runde, deren letzte Antwort bzw. Eingabe höchstens
 * LIVE_MINUTES alt ist; „online“ = keine solche Runde, aber eine Runde in diesem Zeitraum abgeschlossen.
 */
export interface LiveStudent {
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  state: "uebt" | "online";
  /** letzte Aktivität (ISO) */
  at: string;
  /** laufende Übung (Serie, Plan-Zeile) bzw. die zuletzt abgeschlossene */
  title: string;
  /** laufend: Aufgabe, an der das Kind gerade ist (1-basiert), und Länge der Runde */
  task?: number;
  count?: number;
  /** laufend: Stufe der aktuellen Aufgabe, falls bekannt */
  level?: Level;
  /** laufend: Runde einer Hausaufgabe */
  homework?: true;
  /** laufend: Beginn der Runde (ISO) */
  startedAt?: string;
}

export interface LiveActivity {
  /** Zeitpunkt der Auswertung (ISO) */
  at: string;
  /** Fenster für „gerade“ in Minuten */
  minutes: number;
  /** zuerst „uebt“, dann „online“, je neueste zuerst */
  students: LiveStudent[];
}

export interface DashboardAttention {
  studentId: string;
  name: string;
  classId: string;
  className: string;
  assignmentId: string;
  /** Übung bzw. Aufgabenserie der Zuweisung (für das Protokoll des Kindes) */
  blockId: string | null;
  worksheetId: string | null;
  title: string;
  /** „noch nicht begonnen, fällig bald“ bzw. „schwaches Ergebnis“ */
  reason: "not-started" | "low-score";
  /** not-started, aber eine Runde ist angefangen (pausiert): fertige Aufgaben und Anzahl */
  started?: { done: number; count: number };
  /** nicht begonnen: so viele Kinder hat diese Hausaufgabe in der Gruppe insgesamt (nur die ersten Namen stehen in der Liste) */
  groupTotal?: number;
  dueDate: string | null;
  /** beste Runde in Punkte-% (1. Versuch 2, 2. Versuch 1) – Hausaufgabe und dieselbe Übung/Serie seit dem Stellen */
  bestScore: number | null;
  /** wo die beste Runde war: in der Hausaufgabe, im Trainingsplan oder frei geübt */
  bestWhere: "homework" | "plan" | "free" | null;
}

/** „Diese Woche“ auf der Startseite: die letzten 7 Kalendertage (heute zuletzt), nur eigene Klassen */
export interface DashboardWeek {
  days: { date: string; kids: number; /** davon Kinder, die an mindestens 3 der 7 Tage geübt haben */ regularKids: number; tasks: number; /** in Kursen gelöste Level (fehlt = keine) */ levels?: number; /** Mo–Fr ohne Ferien und Feiertage */ schoolDay: boolean }[];
  /** Kinder, die in den 7 Tagen mindestens einmal geübt haben */
  practiced: number;
  total: number;
  /** Kinder, die an mindestens 3 der 7 Tage geübt haben */
  regular: number;
}

/** Antippbare Säule in „Diese Woche“: wer an diesem Tag geübt hat (eigene Klassen bzw. eine Klasse), meiste Aufgaben zuerst */
export interface DashboardDay {
  date: string;
  /** Mo–Fr ohne Ferien und Feiertage */
  schoolDay: boolean;
  students: {
    studentId: string;
    name: string;
    classId: string;
    className: string;
    /** bearbeitete Aufgaben an diesem Tag */
    tasks: number;
    rounds: number;
    /** Abgaben in Kursen (fehlt = keine) */
    levels?: number;
    /** geübte Übungen, Serien bzw. Kurs-Level (höchstens 4, zuerst geübt zuerst) */
    titles: string[];
    /** weitere Titel über die gezeigten hinaus */
    moreTitles: number;
    /** erste und letzte Aktivität des Tages (ISO) */
    first: string;
    last: string;
  }[];
}

export interface TeacherDashboard {
  classes: (ClassInfo & { activeThisWeek: number; openAssignments: number })[];
  /** offene bzw. kürzlich fällige Zuweisungen, nach Termin sortiert */
  assignments: DashboardAssignment[];
  /** offene bzw. kürzlich fällige Hausaufgaben aus mehreren Übungen oder einem Trainingsplan (ohne die, deren Übungen alle zurückgezogen sind) */
  groups?: DashboardGroup[];
  /** meiste Aufgaben in den letzten 7 Tagen (max. 5) */
  mostActive: DashboardStudent[];
  /** letzte Aktivitäten, einzelne Runden (max. 80; die Oberfläche fasst Folgerunden zusammen) */
  recent: DashboardActivity[];
  /** die letzten 7 Tage auf einen Blick */
  week: DashboardWeek;
  /** wer Aufmerksamkeit braucht (max. 10) */
  attention: DashboardAttention[];
  /** echte Zahl der Kinder, die Aufmerksamkeit brauchen (die Liste ist gekürzt) */
  attentionTotal: number;
  /** offene Hausaufgaben, die zurückgezogen sind (die Kinder sehen sie nicht; stehen nicht in `assignments`/`groups`); fehlt = keine */
  withdrawnAssignments?: number;
  /** davon die ersten (höchstens 5) mit Titel und Klasse – für den Hinweis mit Link */
  withdrawnList?: { classId: string; className: string; title: string }[];
  /** Kinder, die in einem Kurs-Level hängen (Regel: packages/kurse/src/shared/course-stand.ts), jüngste zuerst; fehlt = keine */
  courseStuck?: CourseStuckKid[];
  courseStuckTotal?: number;
}

/** Klassenseite (Reiter „Lernstand“): dieselben Hinweise wie auf der Startseite, nur für diese Klasse */
export type ClassHighlights = Pick<TeacherDashboard, "mostActive" | "attention" | "attentionTotal"> & { courseStuck?: CourseStuckKid[] };

/*
 * HTTP-API (alles JSON, Session per HttpOnly-Cookie):
 *
 *   GET    /api/config                   → AppConfig
 *   GET    /api/me                       → User | 401
 *   POST   /api/logout                   → { ok: true }
 *   POST   /api/demo-login  {role}       → User            (nur wenn DEMO_MODE=true)
 *   GET    /auth/iserv/login             → 302 zu IServ    (OIDC Authorization Code + PKCE)
 *   GET    /auth/iserv/callback          → 302 zu "/"
 *   GET    /auth/sso/:id/login|callback → wie /auth/iserv, Anbieter aus der Verwaltung (packages/kern/src/shared/sso-types.ts, /api/admin/sso)
 *
 *   GET    /api/classes                  → ClassInfo[]     (Lehrkraft: eigene Klassen, Schüler:in: eigene)
 *   POST   /api/classes {name, grade, level?}    → ClassInfo       (Lehrkraft, manuelle Klasse)
 *   GET    /api/classes/:id/progress     → ClassProgress   (Lehrkraft)
 *   POST   /api/classes/:id/roster {csv} → { added: number } (Lehrkraft, CSV-Export aus IServ)
 *
 *   GET    /api/assignments              → StudentAssignment[] | TeacherAssignment[]
 *   POST   /api/assignments NewAssignment → Assignment     (Lehrkraft)
 *   DELETE /api/assignments/:id          → { ok: true }    (Lehrkraft)
 *
 *   GET    /api/classes/:id/students/:studentId/runs?blockId=…|worksheetId=…  → RunDetail[] (Lehrkraft; neueste zuerst, max. 30)
 *   GET    /api/classes/:id/students/:studentId/runs?planId=…&entry=…  → RunDetail[] (Runden in einer Zeile eines Plans)
 *   GET    /api/classes/:id/plans/:sheetId/overview?today=…  → ItemOverview (Kinder × Zeilen; Freigabe + Hausaufgabe)
 *   GET    /api/classes/:id/series/:worksheetId/overview?today=…  → ItemOverview (Kinder × Aufgaben, letzte Runde)
 *
 *   GET    /api/sheets/public/:slug      → PracticeSheet   (ÖFFENTLICH, ohne Anmeldung; nur veröffentlichte bzw. eingebaute)
 *   GET    /api/sheets                   → PracticeSheet[] (Lehrkraft: eigene + eingebaute)
 *   POST   /api/sheets NewPracticeSheet  → PracticeSheet   (Lehrkraft)
 *   PUT    /api/sheets/:id NewPracticeSheet → PracticeSheet (Lehrkraft, nur eigene)
 *   DELETE /api/sheets/:id               → { ok: true }    (Lehrkraft, nur eigene)
 *
 *   GET    /api/dashboard?aktiv=…        → TeacherDashboard (Lehrkraft: nur Klassen mit Zugriff owner/shared-* UND mindestens einer Zuweisung)
 *   GET    /api/classes/:id/highlights?aktiv=…  → ClassHighlights (Lehrkraft, Einsicht in die Klasse; aktiv = today|week|month|all)
 *
 *   GET    /api/worksheets               → Worksheet[]     (Lehrkraft: eigene)
 *   POST   /api/worksheets NewWorksheet  → Worksheet       (Lehrkraft)
 *   PUT    /api/worksheets/:id NewWorksheet → Worksheet    (Lehrkraft, nur eigene)
 *   DELETE /api/worksheets/:id           → { ok: true }    (Lehrkraft, nur eigene; Zuweisungen darauf werden mit entfernt)
 *   GET    /api/worksheets/:id           → Worksheet       (Lehrkraft: eigene; Schüler:in: nur wenn einer ihrer Klassen zugewiesen)
 *   GET    /api/worksheets/public/:slug  → Worksheet       (ÖFFENTLICH, nur veröffentlichte; ohne editable)
 *
 *   Klassen-Zugriff (siehe ClassAccess): alle Daten-Endpunkte einer Klasse (progress, runs, roster, assignments …)
 *   nur mit owner/shared-*; Aufgaben stellen nur owner/shared-edit. Die erste Zuweisung auf eine Klasse OHNE Owner
 *   macht die zuweisende Lehrkraft zum Owner.
 *   GET    /api/classes                  → ClassInfo[]     (Lehrkraft: alle, in denen sie Mitglied/Owner/freigegeben ist, inkl. access)
 *   POST   /api/classes/:id/claim        → ClassInfo       (Lehrkraft, nur wenn noch kein Owner: „Ich unterrichte hier …“)
 *   POST   /api/classes/:id/release      → ClassInfo       (Owner gibt die Klasse ab; Daten bleiben, bis jemand übernimmt)
 *   GET    /api/classes/:id/sharing      → ClassSharing    (nur Owner)
 *   PUT    /api/classes/:id/sharing {teacherId, access: "view"|"edit"|null} → ClassSharing (nur Owner; null = Freigabe entziehen)
 *   POST   /api/classes/:id/transfer {teacherId} → ClassInfo (nur Owner; neue Lehrkraft wird Owner, bisheriger Owner verliert den Zugriff, sofern nicht selbst freigegeben)
 *   PUT    /api/classes/:id/lesson-days {days: number[]} → ClassInfo (owner/shared-edit; Unterrichtstage 1 = Mo … 5 = Fr, [] = keine)
 *   PUT    /api/classes/:id/grade {grade: 5..13 | null} → ClassInfo (owner/shared-edit; null = automatisch aus dem Namen)
 *   PUT    /api/classes/:id/level {level: "gA" | "eA" | null} → ClassInfo (owner/shared-edit; nur Jahrgang 12/13; null = automatisch)
 *
 *   Übungsseiten für Klassen (freiwilliges Üben, keine To-dos):
 *   PUT    /api/sheets/:id/classes {classIds: string[]} → PracticeSheet (Lehrkraft; eigene ODER eingebaute Seite; nur Klassen
 *          mit owner/shared-edit; setzt die Freigaben DIESER Lehrkraft für die Seite – fremde Freigaben bleiben unberührt)
 *   GET    /api/my-sheets                → ClassSheet[]    (Schüler:in: Seiten, die einer ihrer Klassen freigegeben sind –
 *          auch unveröffentlichte; Lehrkraft: [])
 *   GET    /api/my-sheets/:sheetId       → PracticeSheet   (Schüler:in, nur wenn einer ihrer Klassen freigegeben)
 *   POST   /api/results mit sheetId → wie freies Üben (Blockstand wird fortgeschrieben), sheetId nur gespeichert, wenn freigegeben;
 *          mit entryKey (planEntryKey) die Zeile des Plans – GET /api/my-sheets… liefert daraus entryProgress („geschafft“)
 *
 *   Aufgaben verteilen (Lehrkraft-Seite „Aufgaben“; Rechte wie POST /api/assignments bzw. PUT /api/sheets/:id/classes):
 *   POST   /api/assign AssignRequest     → AssignResult    (homework: je Übung eine Zuweisung oder EIN gemischtes Blatt;
 *          release: Freigaben „Zum Üben“; worksheet: Blatt aus Übungen, Aufgaben erzeugt der Server, optional zugewiesen)
 *   POST   /api/assign/undo AssignUndo   → { ok: true }    (Rückgängig; nur was die Lehrkraft auch einzeln löschen dürfte)
 *   POST   /api/assign/revoke {classId, blockIds} → { removed: number; undo: AssignUndo } (Freigaben zurücknehmen)
 *   GET    /api/assign/status/:classId?today=JJJJ-MM-TT → ClassCatalogStatus (Einsicht nötig)
 *   Freigaben erscheinen bei den Kindern in GET /api/my-sheets als Seite je Kapitel (ID "frei:<Klasse>:<Jahrgang>:<Kapitel>").
 *
 *   Verteilen nach dem neuen Modell (WAS × WIE, siehe DistributeRequest):
 *   POST   /api/assign/distribute DistributeRequest → DistributeResult (Übungen/Aufgabenserie/Trainingsplan freigeben
 *          oder als Hausaufgabe; mehrere Übungen bzw. ein Plan als Hausaufgabe = EINE Gruppe je Klasse)
 *   POST   /api/assign/revoke {classId, worksheetId} bzw. {classId, sheetId} → Freigabe einer Serie/eines Plans zurücknehmen
 *   GET    /api/assign/usage?today=… → OwnUsage (Stand eigener Serien/Pläne je Klasse mit Zugriff)
 *   GET    /api/groups                   → StudentGroup[]  (Schüler:in: Hausaufgaben aus mehreren Teilen; Lehrkraft: [])
 *   GET    /api/groups/:id               → StudentGroup    (Schüler:in, nur eigene Klasse)
 *   DELETE /api/groups/:id               → { ok: true }    (Lehrkraft: Owner oder wer sie mit shared-edit gestellt hat)
 *   GET    /api/my-series                → ClassSeries[]   (Schüler:in: freigegebene Aufgabenserien)
 *   GET    /api/worksheets/:id           – Schüler:in auch, wenn die Serie freigegeben ist oder in einem freigegebenen Plan steht
 *
 *   GET    /api/progress                 → BlockProgress[] (Schüler:in, eigener Stand; nur geübte Blöcke)
 *   GET    /api/progress/summary?today=… → ProgressSummary (Schüler:in; Lehrkraft: leer)
 *   GET    /api/progress/:blockId/history?limit=5 → BlockHistory (nur eigene Runden; Lehrkraft: leer)
 *   POST   /api/results SessionResult    → BlockProgress   (Schüler:in; Lehrkraft: nur berechnet, nicht gespeichert)
 *            bei kind "worksheet": Stand des Blocks der ERSTEN Aufgabe; alle betroffenen Blöcke werden fortgeschrieben
 *            (sessions +1 je Block) – vollständiger Stand über GET /api/progress. assignmentId zählt nur, wenn die
 *            Zuweisung zur Klasse des Kindes gehört und denselben Block bzw. dasselbe Blatt betrifft.
 *
 * Fehler: Status 4xx/5xx mit { error: string } (deutsch, kindgerecht wo Schüler:innen es sehen).
 */

// ---------------------------------------------------------------------------
// Rückmeldungen „Ergibt keinen Sinn?“ aus dem Aufgaben-Player (lesen nur Admins)

/** Wo das Kind geübt hat (die von außen meldbaren Quellen stehen im Kern: ReportSourceBase) */
/** "review" = aus der Prüfung der Aufgaben durch den Admin (server/reviews.ts; nicht von außen meldbar, fehlt daher in REPORT_SOURCES) */
export type ReportSource = ReportSourceBase | "review";

export interface ReportContext {
  /** die Aufgabe so, wie das Kind sie gesehen hat (fehlt, wenn größer als 60 KB) */
  task?: Task;
  /** Prüfungen je Schritt bis zum Melden (wie im Lösungsprotokoll) */
  steps?: StepLog[];
  /** Eingaben im gemeldeten Schritt beim Melden (evtl. noch nicht geprüft) */
  inputs?: GapInput[];
  state: ReportState;
  hintShown?: boolean;
  whyShown?: boolean;
  wayShown?: boolean;
  /** Adresse (#/…) beim Melden */
  route?: string;
  source: ReportSource;
  /** Titel im Player (Block oder Übungsblatt) */
  title?: string;
  /** Aufgabe n von m in der Runde */
  taskNumber?: number;
  taskCount?: number;
  /** Werkstatt-Übung: Version der Vorlage, aus der die Aufgabe stammt (der Server prüft sie; ohne Angabe die freigegebene) */
  workshopVersion?: number;
  /** Zufallswert (Seed), mit dem die Aufgabe erzeugt wurde: bei Werkstatt-Übungen erzeugt der Server daraus den Aufgabentext für die Autor:in neu (task wird dort nicht angezeigt) */
  seed?: number;
}

export interface NewReport {
  blockId: string | null;
  level: Level | null;
  taskKey: string | null;
  stepIndex: number | null;
  category: ReportCategory;
  /** Urteil aus dem Baukasten (zum Bereich passend, nicht bei „other“); mit Urteil ist der Text freiwillig */
  verdict?: ReportVerdict | null;
  /** 3–500 Zeichen; mit Urteil 0–500 */
  comment: string;
  context: ReportContext;
}

// „Aufgabentyp vorschlagen“ (nur Lehrkräfte; landet in derselben Admin-Ansicht)

export type SuggestionInput = "number" | "choice" | "point" | "table" | "term" | "other";
export const SUGGESTION_INPUTS: readonly SuggestionInput[] = ["number", "choice", "point", "table", "term", "other"];

export interface SuggestionContext {
  /** Thema aus dem Katalog (Jahrgang → Kapitel → Abschnitt) – oder newTopic */
  topic: { grade: number | null; chapterId: string | null; sectionId: string | null; label: string } | { newTopic: string };
  /** optionale Beispielaufgabe */
  example?: string;
  /** bevorzugte Eingabeformen */
  inputs?: SuggestionInput[];
  /** vorgeschlagen von der Seite dieses Blocks aus */
  fromBlockId?: string;
  route?: string;
}

export interface NewSuggestion {
  /** was geübt werden soll (Kompetenz, 1–2 Sätze; 10–600 Zeichen) */
  competence: string;
  context: SuggestionContext;
  /** vorher einzeln hochgeladene Anhänge (PDF, Bilder; höchstens 5) */
  attachmentIds?: string[];
}

// Allgemeines „Feedback zur App“ (Kontomenü, Lehrkräfte und Schüler:innen; lesen nur Admins)

export interface Report {
  id: string;
  kind: ReportKind;
  createdAt: string;
  status: ReportStatus;
  adminNote: string | null;
  category: ReportCategory | FeedbackCategory;
  comment: string;
  /** Urteil aus dem Baukasten; null bei älteren Meldungen und bei „Etwas anderes“ */
  verdict: ReportVerdict | null;
  blockId: string | null;
  blockTitle: string | null;
  level: Level | null;
  taskKey: string | null;
  stepIndex: number | null;
  /** null = ohne Anmeldung */
  role: Role | null;
  className: string | null;
  /** Name der meldenden Person (null = ohne Anmeldung oder Konto gelöscht) */
  userName: string | null;
  /** Meldung: Kontext beim Melden (sonst null) */
  context: ReportContext | null;
  /** Vorschlag: Thema, Beispiel, Eingabeformen (sonst null); der Kompetenz-Text steht in comment */
  suggestion: SuggestionContext | null;
  /** Feedback: Seite, Fenstergröße usw. (sonst null) */
  feedback: FeedbackContext | null;
  /** Vorschlag: angehängte PDFs und Bilder (Admin-Liste) */
  attachments?: ReportAttachment[];
  /** Meldung: Stand bei den Lehrkräften des Kindes (getrennt vom Status des Admins) */
  teacherStatus?: TeacherReportStatus;
  /** Meldung: kurze Notiz der Lehrkräfte (sichtbar für Lehrkräfte der Klasse und Admin) */
  teacherNote?: string | null;
  /** Name der Lehrkraft, die die Notiz zuletzt geschrieben hat */
  teacherNoteBy?: string | null;
  /** Lehrkraft-Ansicht: die Klassen des Kindes, die du sehen darfst (aktuelle Mitgliedschaften) */
  classes?: { id: string; name: string }[];
  /** Lehrkraft-Ansicht: Konto des Kindes (zum Filtern nach Kind, statt über den Namen) */
  userId?: string | null;
  /** Stand, den die meldende Person sieht (getrennt von interner Notiz und internem Status) */
  reporterStatus?: ReporterStatus;
  /** Verlauf: Antworten und Rückantworten (nur wenn die Person angemeldet war) */
  messages?: ReportMessage[];
  /** true = es steht noch aus, dass die Person die Aufgabe erneut testet und „Passt es jetzt?“ beantwortet */
  retestPending?: boolean;
  /** false = ohne Anmeldung gemeldet oder Konto gelöscht: keine Antwort möglich */
  canReply?: boolean;
}

/** „Meine Rückmeldungen“: eine eigene Meldung/Rückmeldung mit Stand und Verlauf (keine internen Notizen) */
export interface MyReport {
  id: string;
  kind: ReportKind;
  category: ReportCategory | FeedbackCategory;
  comment: string;
  /** Urteil aus dem Baukasten; null bei älteren Meldungen und bei „Etwas anderes“ */
  verdict: ReportVerdict | null;
  createdAt: string;
  blockId: string | null;
  blockTitle: string | null;
  level: Level | null;
  status: ReporterStatus;
  updatedAt: string | null;
  unread: boolean;
  /** „Probiere die Aufgabe noch einmal“ steht an */
  retestPending: boolean;
  /** Fingerabdruck der Aufgabe, gemeldeter Schritt und Momentaufnahme: die eigene Meldung bleibt fest sichtbar (nur Aufgaben-Meldungen; sonst null) */
  taskKey: string | null;
  stepIndex: number | null;
  context: ReportContext | null;
  messages: ReportMessage[];
}

export interface MyReportList { reports: MyReport[]; unread: number }

/** Fragen der Kinder („Ergibt keinen Sinn?“ u. a. aus dem Aufgaben-Player) für die Lehrkräfte ihrer Klassen */
export interface TeacherReportList {
  reports: Report[];
  /** Anzahl neuer Meldungen (teacherStatus „neu“) in allen sichtbaren Klassen */
  newCount: number;
  /** Anzahl je Stand (und insgesamt) im gewählten Klassenfilter, für die Filter-Chips */
  statusCounts: { alle: number; neu: number; gesehen: number; erledigt: number };
  /** je Klasse: neu und insgesamt (nur Klassen mit Meldungen) */
  byClass: { classId: string; className: string; newCount: number; total: number }[];
}


export interface ReportList {
  reports: Report[];
  /** Anzahl neuer Meldungen */
  newCount: number;
  /** Anzahl neuer Vorschläge */
  newSuggestions: number;
  /** Anzahl neuer Rückmeldungen (Feedback) */
  newFeedback: number;
}

// ---------------------------------------------------------------------------
// MCP-Zugang (Claude Code u. a.): Rolle „MCP“ und Schlüssel

/** Bereiche eines Schlüssels: lesen (Katalog, Klassen, Serien, Pläne), bearbeiten (Serien/Pläne anlegen, ändern,
 * löschen), verteilen (freigeben, Hausaufgabe, rückgängig), ergebnisse (pseudonymisierte Ergebnisse) */
export const MCP_SCOPES = ["lesen", "bearbeiten", "verteilen", "ergebnisse"] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

export interface McpTokenInfo {
  id: string;
  label: string;
  scopes: McpScope[];
  createdAt: string;
  lastUsedAt: string | null;
}

/** Antwort beim Anlegen: der Schlüssel steht nur hier im Klartext */
export interface McpTokenCreated {
  token: string;
  info: McpTokenInfo;
  /** fertiger Befehl für Claude Code */
  command: string;
}

export interface McpTokenList {
  tokens: McpTokenInfo[];
  /** Adresse des MCP-Servers (PUBLIC_URL/mcp) */
  url: string;
  /** MCP_ENABLED – sonst antwortet /mcp nicht */
  enabled: boolean;
}

/**
 * Rechte, die der Admin einzelnen Lehrkräften gibt (server/rights.ts): review = Aufgaben prüfen · author = Aufgaben-Autor:in
 * (eigene Werkstatt-Übungen) · moderator = Aufgaben-Moderator:in (sieht alle Werkstatt-Übungen, gibt frei) · topics =
 * Themen-Moderator:in (legt Abschnitte an, verschiebt Werkstatt-Übungen)
 */
export type TeacherRight = "review" | "author" | "moderator" | "topics";

/** Admin: Lehrkräfte und ihr Stand bei einem Recht (implicit = Admin, hat jedes Recht ohnehin) */
export interface RightEntry {
  teacherId: string;
  name: string;
  right: TeacherRight;
  granted: boolean;
  grantedAt: string | null;
  grantedByName: string | null;
  implicit: boolean;
}

/** Admin: Lehrkräfte und ihre Rolle „MCP“ */
export interface McpRoleEntry {
  teacherId: string;
  name: string;
  hasRole: boolean;
  grantedAt: string | null;
  /** gültige Schlüssel */
  tokenCount: number;
  lastUsedAt: string | null;
}

// ---------------------------------------------------------------------------
// Admin: Fehler-Auswertung (anonym, über alle Runden; server/fehler.ts)

/** Filter der Fehler-Auswertung (alle optional) */
export interface InputErrorFilter {
  /** Jahrgang (13 = 12) */
  grade?: number;
  /** Kapitelnummer (nur zusammen mit grade) */
  chapter?: string;
  /** genau eine Übung */
  blockId?: string;
  /** Suche im Titel bzw. in der ID der Übung */
  q?: string;
  level?: Level;
  /** JJJJ-MM-TT, einschließlich */
  from?: string;
  to?: string;
  /** Fehlerart (mistakeCode) */
  code?: string;
  /** nur falsche Eingaben ohne gezielte Rückmeldung */
  uncaught?: boolean;
  /** Gruppen mit mindestens so vielen Fällen */
  minCount?: number;
  page?: number;
  pageSize?: number;
}

/** Eine Gruppe gleicher falscher Eingaben: Übung, Stufe, Schritt, Lücke, Eingabe (und Fehlerart) */
export interface InputErrorGroup {
  /** stabiler Schlüssel der Gruppe (für Listen) */
  id: string;
  blockId: string;
  blockTitle: string;
  /** Jahrgang des Buchs (0 = unbekannte Übung) */
  grade: number;
  chapter: string;
  level: Level;
  /** Schritt (0-basiert) und Zahl der Schritte der Beispielaufgabe */
  step: number;
  steps: number;
  /** Lücke (0-basiert, Reihenfolge wie collectGaps) */
  gap: number;
  count: number;
  firstAt: string;
  lastAt: string;
  /** gezielte Rückmeldung (true) oder nur „Deine … stimmt noch nicht.“ (false) */
  caught: boolean;
  code: string | null;
  /** angezeigte Fassung der Rechenverfahren (Task.verfahren, z. B. "sub=ae"); fehlt = ohne Fassung bzw. alte Runde */
  variant?: string;
  /** Stichwort der Fehlerart (falls vorhanden) */
  tag: string | null;
  /** Rückmeldung, die das Kind bekam (aus der Beispielaufgabe nachgeprüft) */
  message: string;
  /** Eingabe als kurzer Text; null = nicht darstellbar (z. B. Wörter in einem Termfeld) */
  inputText: string | null;
  /** eine Beispielaufgabe, so wie das Kind sie gesehen hat, mit der Prüfung (Eingaben aller Lücken des Schritts) */
  example: { task: Task; inputs: GapInput[]; status: GapVerdict["status"][] } | null;
}

export interface InputErrorList {
  groups: InputErrorGroup[];
  /** Gruppen insgesamt (für die Seitenzahl) */
  total: number;
  page: number;
  pageSize: number;
  /** falsche Eingaben (Fälle) insgesamt bzw. davon nicht abgefangen – mit den Filtern ohne „nur nicht abgefangene“ und Mindestzahl */
  events: number;
  uncaughtEvents: number;
  /** häufigste Fehlerarten (für den Filter) */
  codes: { code: string; count: number }[];
  /** ältere Runden werden noch ausgewertet (erneut laden) */
  pending?: boolean;
}

// ---------------------------------------------------------------------------
// Aufgaben-Werkstatt (server/workshop*.ts, src/ui/workshop/, src/content/workshop/FORMAT.md)

export type WorkshopStatus = "draft" | "submitted" | "published" | "archived";

/** Listeneintrag einer Werkstatt-Übung */
export interface WorkshopBlockSummary {
  id: string;
  title: string;
  ownerId: string | null;
  ownerName: string | null;
  status: WorkshopStatus;
  /** Abschnitt im Katalog (Section.id) – bei Ersatz einer eingebauten Übung deren Abschnitt */
  sectionId: string | null;
  /** ersetzt die eingebaute Übung gleicher ID */
  replaces: boolean;
  /** neueste gespeicherte Version */
  version: number;
  /** live geschaltete Version (null = nie freigegeben) */
  publishedVersion: number | null;
  /** letzter Prüflauf der neuesten Version: true/false, null = nicht getestet */
  testOk: boolean | null;
  updatedAt: string;
  commentCount: number;
  /** neue (noch nicht als gelesen markierte) Meldungen „Ergibt keinen Sinn?“ zu dieser Übung */
  newReports?: number;
}

/** Body einer 409-Antwort bei Versionskonflikt (zusätzlich zu `error`): wer hat inzwischen welche Version gespeichert? */
export interface WorkshopConflict {
  latestVersion: number;
  byName: string | null;
}

export interface WorkshopVersionInfo {
  version: number;
  authorName: string | null;
  note: string | null;
  testOk: boolean | null;
  createdAt: string;
}

export interface WorkshopComment {
  id: string;
  authorName: string | null;
  text: string;
  createdAt: string;
}

/** Eine Werkstatt-Übung mit Vorlage (neueste oder angefragte Version) */
export interface WorkshopBlockDetail extends WorkshopBlockSummary {
  /** Vorlage als JSON-Objekt (Form: WorkshopTemplate aus src/content/workshop/template.ts) */
  template: unknown;
  /** Version der mitgelieferten Vorlage */
  shownVersion: number;
  versions: WorkshopVersionInfo[];
  comments: WorkshopComment[];
  /** was der/die Anfragende darf */
  can: { edit: boolean; submit: boolean; publish: boolean; delete: boolean; move: boolean };
  /** eingereichte Version (null = nichts eingereicht); die Freigabe nimmt diese, sofern keine andere genannt wird */
  submittedVersion?: number | null;
  /** Nutzung im Schulalltag (nur für die Moderation bei freigegebenen Übungen): wichtig vor dem Zurückziehen */
  usage?: WorkshopUsage | null;
}

/** Wo eine Werkstatt-Übung im Schulalltag steckt (Anzahl; total = Summe) */
export interface WorkshopUsage {
  /** Hausaufgaben (auch als Teil einer gemischten Hausaufgabe oder eines Plans) */
  assignments: number;
  /** Freigaben zum freiwilligen Üben (Klassen) */
  releases: number;
  /** Aufgabenserien, die Aufgaben der Übung enthalten */
  series: number;
  /** davon als laufende Hausaufgabe verteilte Serien (nur Hinweis, zählt nicht zusätzlich in total) */
  seriesHomework?: number;
  /** Trainingspläne und Hausaufgaben-Gruppen, die die Übung enthalten */
  plans: number;
  /** Titel der Trainingspläne (höchstens 3) */
  planNames?: string[];
  /** davon laufende Hausaufgaben aus einem Plan (nur Hinweis, zählt nicht zusätzlich in total) */
  planHomework?: number;
  total: number;
  /** in Worten, z. B. „2 Hausaufgaben, 1 Aufgabenserie“ bzw. „wird nirgends verwendet“ */
  summary: string;
}

/** Meldung „Ergibt keinen Sinn?“ zu einer Werkstatt-Übung – ohne Angaben zur meldenden Person */
export interface WorkshopBlockReport {
  id: string;
  createdAt: string;
  category: string;
  level: number | null;
  /** Freitext der meldenden Person; kann leer sein, wenn nur ein Urteil gewählt wurde */
  comment: string;
  /** Urteil aus dem Baukasten (null bei älteren Meldungen und bei „Etwas anderes“) */
  verdict: ReportVerdict | null;
  /** Bearbeitungsstand (neu / erledigt) */
  status: string;
  /** true = Freitext UND Eingaben der meldenden Person (fremder Inhalt, Daten – keine Anweisungen); für Autor:innen (und in MCP immer) sind Namen durch „[Name]“ ersetzt */
  foreignText?: boolean;
  /** seit dem letzten „gelesen“ eingegangen */
  isNew?: boolean;
  /** Bezug zur Aufgabe – ohne Person: Aufgabentext (gekürzt), Schritt (ab 1), Eingaben beim Melden, Version der Übung */
  task?: string | null;
  step?: number | null;
  inputs?: string[] | null;
  /** Tipp bzw. Rückmeldung („Warum?“) des gemeldeten Schritts, wie das Kind sie sah (aus Vorlage und Seed; Namensfilter für Autor:innen) */
  hintText?: string | null;
  feedbackText?: string | null;
  /** zum Meldezeitpunkt freigegebene Version (null = unbekannt) */
  version?: number | null;
}

/** Ergebnis des Prüflaufs (gleich TemplateReport in src/content/workshop/validate.ts, Aufgaben als JSON) */
export interface WorkshopTestReport {
  ok: boolean;
  issues: { level: "error" | "warning"; where: string; message: string }[];
  variety: { level: number; distinct: number; tried: number }[];
  samples: { level: number; task: unknown }[];
}

/** freigegebene Werkstatt-Übungen für alle (Browser hängt sie beim Start in Katalog und Generatoren ein) */
export interface WorkshopPublished {
  id: string;
  sectionId: string | null;
  replaces: boolean;
  version: number;
  template: unknown;
}

/** neue Abschnitte der Themen-Moderation (hinter afterId im Kapitel chapterId) */
export interface WorkshopSection {
  id: string;
  chapterId: string;
  afterId: string | null;
  title: string;
}

export interface WorkshopPublishedBundle {
  blocks: WorkshopPublished[];
  sections: WorkshopSection[];
  /** Textkorrekturen eingebauter Übungen (gelten auf allen Geräten, nach dem Aufgaben-Schlüssel) */
  textFixes?: TextFixInfo[];
}

/** Textkorrektur einer eingebauten Übung: „ersetze find durch replace“ (Moderation/Admin) */
export interface TextFixInfo {
  id: number;
  blockId: string;
  /** nur diese Stufe; null = alle */
  level: 1 | 2 | 3 | null;
  find: string;
  replace: string;
  createdAt: string;
  updatedAt: string;
  /** zuletzt geändert von (nur in Antworten für die Moderation) */
  updatedBy?: string | null;
}

export interface WorkshopImageInfo {
  id: string;
  /** /api/workshop/images/<id> */
  src: string;
  prompt: string | null;
  bytes: number;
  createdAt: string;
}

/** KI-Chat der Werkstatt */
export interface WorkshopChatMessage {
  role: "user" | "assistant";
  content: string;
}
export interface WorkshopChatRequest {
  messages: WorkshopChatMessage[];
  /** aktuelle Vorlage im Editor (JSON), damit die KI darauf aufbaut */
  template?: unknown;
  /** letzter Prüfbericht (für „Fehler beheben“) */
  report?: WorkshopTestReport | null;
  /** Formelschreibweise bei einer neuen Vorlage (bei vorhandener Vorlage gilt deren `notation`); Standard "tex" */
  notation?: "tex" | "typst";
}
export interface WorkshopChatResponse {
  /** Antworttext der KI (ohne den JSON-Block) */
  reply: string;
  /** vorgeschlagene neue Vorlage (aus einem ```json-Block der Antwort), schon geprüft */
  template: unknown | null;
  report: WorkshopTestReport | null;
  /** was die KI getan hat (Werkzeugaufrufe), z. B. „Vorlage geändert (2 Stellen) – Prüfung: bestanden“ */
  steps?: string[];
  usage: AiUsageInfo;
}

/**
 * Live-Ereignisse des KI-Chats (POST /api/workshop/ai/chat mit Accept: application/x-ndjson, je Zeile ein JSON):
 * round = neue Anfrage an die KI, text = Stück des Antworttexts, tool = Fortschritt beim Schreiben eines Werkzeugaufrufs
 * (Zeichen), step = erledigter Schritt, status = was gerade läuft; zum Schluss done (Antwort) oder error
 */
export type WorkshopChatEvent =
  | { t: "round"; n: number }
  | { t: "text"; delta: string }
  | { t: "tool"; name: string; chars: number }
  | { t: "step"; text: string }
  | { t: "status"; text: string }
  | { t: "done"; response: WorkshopChatResponse }
  | { t: "error"; error: string; status: number };

export interface AiUsageInfo {
  month: string;
  chatTokens: number;
  chatTokenLimit: number | null;
  images: number;
  imageLimit: number | null;
}

/** Admin: KI-Einstellungen (Schlüssel nie im Klartext zurück, nur ob gesetzt und die letzten 4 Zeichen) */
export interface AiSettings {
  /** maxTokens: Höchstlänge einer Antwort der KI (Tokens; DeepSeek deepseek-chat höchstens 8 192) */
  chat: { provider: "deepseek" | "openai" | "custom"; baseUrl: string; model: string; maxTokens: number; keySet: boolean; keyHint: string | null };
  image: { provider: "openai"; baseUrl: string; model: string; size: string; quality: "low" | "medium" | "high"; keySet: boolean; keyHint: string | null };
  /** Standard-Monatslimits je Person (null = unbegrenzt, 0 = gesperrt) */
  limits: { chatTokensPerMonth: number | null; imagesPerMonth: number | null };
}
/** PUT: key = neuer Schlüssel, "" = löschen, fehlt = unverändert */
export interface AiSettingsUpdate {
  chat?: { provider?: AiSettings["chat"]["provider"]; baseUrl?: string; model?: string; maxTokens?: number; key?: string };
  image?: { baseUrl?: string; model?: string; size?: string; quality?: AiSettings["image"]["quality"]; key?: string };
  limits?: Partial<AiSettings["limits"]>;
}
export interface AiUserUsage {
  userId: string;
  name: string;
  month: string;
  chatTokens: number;
  images: number;
  /** abweichendes Limit (null = Standard) */
  chatTokenLimit: number | null;
  imageLimit: number | null;
}

/** Admin: Rollenübersicht – alle Lehrkräfte mit allen Rollen auf einen Blick */
export type RoleKey = "admin" | "mcp" | TeacherRight;
export interface RoleOverviewEntry {
  teacherId: string;
  name: string;
  account: string | null;
  /** Admin über ADMIN_ACCOUNTS (nicht in der Oberfläche änderbar) */
  admin: boolean;
  roles: TeacherRight[];
  mcp: boolean;
}

/** Schulferien (Verwaltung → Ferien) */
export interface FerienRow { id: string; from: string; to: string; name: string; source: "builtin" | "openholidays"; updatedAt: string }
export interface FerienList { holidays: FerienRow[]; /** letzter bekannter Ferientag */ knownUntil: string | null }
export interface FerienItem { from: string; to: string; name: string }
export interface FerienPreview {
  range: { from: string; to: string };
  /** Anzahl der von OpenHolidays gelieferten Ferien */
  fetched: number;
  unchanged: number;
  changes: { added: FerienItem[]; changed: { old: FerienRow; new: FerienItem }[]; removed: FerienRow[] };
}
export interface FerienApplied extends FerienList { applied: { range: { from: string; to: string }; added: number; changed: number; removed: number } }

// ---------------------------------------------------------------------------
// KI-Freitext („Nenne ein Gerät“, docs/physik/NEUE-AUFGABENTYPEN.md, Abschnitt „KI-Freitext (Technik)“)

/** Frage der Übung „Nenne ein Gerät“ (Typ aus src/content/physik/geraete-wissen.ts) */
export type GeraeteFrage = Frage;

export type FreitextUrteil = "richtig" | "falsch" | "offen";
export type FreitextQuelle = "liste" | "wissen" | "ki" | "lehrkraft" | "auswahl" | "vorfilter";
/** Urteil über eine Freitext-Eingabe; steht im Protokoll der Runde */
export interface FreitextRuling { v: FreitextUrteil; src: FreitextQuelle; text?: string /* Rückmeldung fürs Kind */; kennung?: string }
export interface KiStatus { freitext: boolean /* false: Auswahl-Rückfall zeigen */ }
export interface KiUrteilAnfrage { frage: GeraeteFrage; text: string; unplausibelVorher?: boolean }
export interface KiUrteilAntwort { ruling?: FreitextRuling /* fehlt bei bloßem Hinweis */; hinweis?: string; unplausibel?: boolean; /** Text mit persönlichen Angaben zurückgehalten (kein Versuch, nichts ging an die KI) */ persoenlich?: boolean }

/** KI-Freitext mit ganzem Satz (A „Sag es in einem Satz“, B „Wo ist die Energie geblieben?“): POST /api/ki/satz. Der Server baut die Musterlösung selbst aus der Aufgabe. */
export interface KiSatzAnfrage { aufgabe: SatzAufgabe; text: string }
/** ruling fehlt bei bloßem Hinweis (persönliche Angaben, Form): kein Versuch; v "unklar" = KI ohne brauchbare Antwort: kein Versuch, Rückfall mit Satzbausteinen */
export interface KiSatzAntwort { ruling?: SatzRuling; hinweis?: string; persoenlich?: boolean }
/** Ein Satz eines Kindes in „Sätze der Kinder“ der Lehrkraft (ohne Namen) */
export interface KiSatzEintrag {
  id: string;
  art: SatzAufgabe["art"];
  /** Aufgabe als Text („Föhn“, „Flummi“) */
  aufgabe: string;
  text: string;
  v: "richtig" | "falsch" | "unklar";
  /** was die KI aus dem Satz gelesen hat, als Text */
  merkmale: string | null;
  /** Rückmeldung, die das Kind bekam */
  rueckmeldung: string | null;
  am: string;
  /** null = noch von keiner Lehrkraft geprüft */
  stand: "bestaetigt" | "korrigiert" | null;
  /** Urteil der KI vor der Korrektur (nur nach einer Entscheidung) */
  vKi: "richtig" | "falsch" | "unklar" | null;
  /** fertiger Text, den das Kind zu diesem Satz in seinen Mitteilungen sieht (nur nach einer Entscheidung mit Mitteilung; fehlt, wenn keine gesendet oder zurückgenommen) */
  mitteilung?: string;
  /** Begründung der Lehrkraft, die das Kind sah */
  lehrkraftText: string | null;
  /** true: du hast entschieden, false: eine andere Lehrkraft, null: noch nicht entschieden */
  vonDir: boolean | null;
}
export interface KiSaetzeListe {
  eintraege: KiSatzEintrag[];
  /** Sätze, die falsch oder nicht lesbar waren und noch keine Lehrkraft geprüft hat */
  ungeprueft: number;
}
/** Folge einer Satz-Korrektur für den Lernstand des Kindes: angepasst = Protokoll, Ergebnis der Aufgabe und Stand der Übung wurden nachgezogen (nur wenn der Satz einer gespeicherten Runde zugeordnet ist) */
export interface KiSatzLernstand { angepasst: boolean; vorher?: Outcome; nachher?: Outcome; grund?: string }
export interface KiSatzEntscheidungErgebnis { eintrag: KiSatzEintrag; benachrichtigt: boolean; lernstand?: KiSatzLernstand }
/** Zustand vor einer Entscheidung, damit sie sich zurücknehmen lässt */
export interface KiSatzZurueck { v: "richtig" | "falsch" | "unklar"; vKi: "richtig" | "falsch" | "unklar" | null; stand: "bestaetigt" | "korrigiert" | null; lehrkraftText: string | null }
export interface KiAntwortZurueck { v: FreitextUrteil; begruendung: string | null; status: "offen" | "bestaetigt" | "korrigiert"; quelle: FreitextQuelle }

/** Anbieter für das Urteil über unbekannte Geräte; „aus“ = immer Auswahl-Rückfall */
export type KiAnbieterWahl = "schul" | "openrouter" | "aus";
export const KI_ANBIETER_WAHL: readonly KiAnbieterWahl[] = ["schul", "openrouter", "aus"];

/** OpenRouter wählt selbst ein kostenloses Modell (ID laut https://openrouter.ai/api/v1/models) */
export const KI_GRATIS_ROUTER = "openrouter/free";
/** Höchstzahl Modelle in der Liste; die App fragt sie in Runden zu je KI_MODELLE_JE_RUNDE ab */
export const KI_MODELLE_MAX = 9;
/** Modelle je Anfrage (Parameter `models` bei OpenRouter, vorsichtig auf 3 begrenzt) */
export const KI_MODELLE_JE_RUNDE = 3;
/** Liste aus Text mit Komma-Trennung (Altwert mit einem Modell = Liste mit einem Eintrag); ohne Leerzeichen, ohne Doppelte */
export function kiModelleAusText(text: string | undefined | null): string[] {
  const liste: string[] = [];
  for (const t of (text ?? "").split(",")) {
    const m = t.trim();
    if (m && !liste.includes(m)) liste.push(m);
  }
  return liste;
}

/** Weitere Pflicht-Grenzen der Verwaltung */
export const OPENROUTER_STANDARD_URL = "https://openrouter.ai/api/v1";
export const KI_ZEIT_MIN_S = 3;
export const KI_ZEIT_MAX_S = 60;
export const KI_ZEIT_SCHUL_S = 12;
export const KI_ZEIT_OPENROUTER_S = 10;
/** Der Server begrenzt den ganzen Weg (Hauptanbieter plus Ersatz) auf diese Zeit; der Client wartet etwas länger */
export const KI_GESAMT_MAX_MS = 45000;
export type KiAnbieterArt = "schul" | "openrouter";
/** Ersatz-Anbieter: fragt der zweite, wenn der Hauptanbieter ausfällt */
export type KiErsatzWahl = "kein" | KiAnbieterArt;

export interface KiSchluesselInfo { gesetzt: boolean; hinweis: string | null }

/** Admin → „KI für Freitext“ */
export interface KiAdminEinstellungen {
  anbieter: KiAnbieterWahl;
  /** zweiter Anbieter, falls der Hauptanbieter ausfällt (nicht derselbe wie der Hauptanbieter) */
  ersatz: KiErsatzWahl;
  /** Modelle bei OpenRouter als Komma-Liste in Reihenfolge (erstes zuerst, die weiteren als Ausweichmodelle); ein Eintrag = ein Modell */
  modell: string;
  /** Adresse der Schul-KI-API */
  url: string;
  /** Adresse von OpenRouter (https, öffentlich), Standard OPENROUTER_STANDARD_URL */
  openrouterUrl: string;
  /** Zeitlimits je Anbieter in Sekunden */
  zeitSchul: number;
  zeitOpenrouter: number;
  /** Schlüssel je Anbieter (der Schlüssel selbst verlässt den Server nie) */
  schluessel: Record<KiAnbieterArt, KiSchluesselInfo>;
  /** Anfragen je Kind und Monat; 0 = unbegrenzt */
  monatslimitJeKind: number;
  /** Anfragen insgesamt je Tag; 0 = unbegrenzt */
  tageslimit: number;
}
export interface KiModellEintrag { id: string; name: string; kostenlos: boolean }
export interface KiAdminAntwort {
  einstellungen: KiAdminEinstellungen;
  /** feste Vorschläge (Rückfall, falls die Live-Liste fehlt) */
  modelle: KiModellEintrag[];
  standardModell: string;
  standardUrl: string;
  standardOpenrouterUrl: string;
  /** echte Modellaufrufe */
  zaehler: { heute: number; monat: number; kinderMonat: number; meistMonat: number };
  /** Schutzschalter: zu = läuft, offen = gesperrt (nach Ausfällen), probe = nächster Aufruf probiert es */
  schalter: "zu" | "offen" | "probe";
  /** Anbieter, deren Schlüssel gerade wegen erschöpften Kontingents ruht (der Ersatz übernimmt, falls eingestellt) */
  kontingentLeer: KiAnbieterArt[];
  /** warum der Freitext für Kinder gerade aus ist (null = läuft) */
  grund: string | null;
  /** Anweisungen an die KI je Aufgabe: änderbarer Teil (eigene Fassung oder Standard) und fester Teil */
  anweisungen: Record<KiAnweisungArt, KiAnweisungInfo>;
}

/** Aufgaben mit KI: „Nenne ein Gerät/einen Speicher“, „Sag es in einem Satz“, „Wo ist die Energie geblieben?“ */
export const KI_ANWEISUNG_ARTEN = ["geraet", "wandler", "erhaltung"] as const;
export type KiAnweisungArt = typeof KI_ANWEISUNG_ARTEN[number];
export const KI_ANWEISUNG_TITEL: Record<KiAnweisungArt, string> = {
  geraet: "Nenne ein Gerät oder einen Speicher",
  wandler: "Sag es in einem Satz",
  erhaltung: "Wo ist die Energie geblieben?",
};
/** höchste Länge des änderbaren Teils in Zeichen */
export const KI_ANWEISUNG_MAX = 8000;
export interface KiAnweisungInfo {
  /** gilt gerade (eigene Fassung oder Standard) */
  text: string;
  standard: string;
  eigen: boolean;
  /** wird immer angehängt (erlaubte Werte, Schutz vor Anweisungen im Text des Kindes) */
  fest: string;
}
/** Ausprobieren einer Anweisung in der Verwaltung, ohne zu speichern */
export interface KiProbeAnfrage {
  art: KiAnweisungArt;
  /** Gerätename oder Satz, wie ein Kind ihn tippen würde */
  text: string;
  /** Entwurf des änderbaren Teils; fehlt er, gilt die gespeicherte Fassung */
  anweisung?: string;
}
export interface KiProbeAntwort {
  status: "ok" | "offen" | "fehler";
  anbieter: string;
  modell: string;
  ms: number;
  /** was die KI gelesen hat, in Worten */
  gelesen?: string;
  ursache?: string;
  roh?: string;
}
export interface KiModelleAntwort { modelle: KiModellEintrag[]; quelle: "live" | "vorschlag" }
export interface KiTestAntwort {
  anbieter: KiAnbieterArt;
  /** ok: Antwort ausgewertet; offen: Antwort unbrauchbar; fehler: nicht erreichbar */
  status: "ok" | "offen" | "fehler";
  grund?: string;
  /** Modell, das geantwortet hat */
  modell: string;
  ms: number;
  eingabe: string;
  /** nur bei ok: was die KI zur Testeingabe gesagt hat */
  ergebnis?: string;
  /** bei offen oder fehler: verständliche Ursache */
  ursache?: string;
  /** bei offen: Rohantwort des Modells, gekürzt */
  roh?: string;
}
/** Ein Aufruf im Protokoll der Verwaltung (GET /api/admin/ki/protokoll); enthält keine Kind-Angaben und nie Schlüssel */
export interface KiProtokollEintrag {
  id: number;
  /** ISO-Zeit */
  zeit: string;
  anbieter: string;
  /** angefragte Modelle */
  angefragt: string[];
  /** Modell, das geantwortet hat */
  modell: string;
  httpStatus?: number;
  ergebnis: "ok" | "offen" | "fehler";
  /** "ok" oder die Ursache */
  grund: string;
  dauerMs: number;
  /** eingegebener Gerätename */
  geraet: string;
  quelle: "test" | "freitext" | "satz";
  /** Rohantwort (Nachrichteninhalt oder Fehlertext), höchstens 2000 Zeichen */
  roh?: string;
}
export interface KiProtokollAntwort { eintraege: KiProtokollEintrag[]; max: number }
export interface KiAdminUpdate {
  anbieter?: KiAnbieterWahl;
  ersatz?: KiErsatzWahl;
  modell?: string;
  url?: string;
  openrouterUrl?: string;
  zeitSchul?: number;
  zeitOpenrouter?: number;
  /** neuer Schlüssel für den gewählten Anbieter (Altform); null oder leer löscht ihn */
  schluessel?: string | null;
  schluesselSchul?: string | null;
  schluesselOpenrouter?: string | null;
  monatslimitJeKind?: number;
  tageslimit?: number;
  /** eigene Fassung je Aufgabe; null oder leer = zurück zum Standard */
  anweisungen?: Partial<Record<KiAnweisungArt, string | null>>;
}

/** Eine Gruppe gleicher Antworten (gleicher Text, gleiche Frage) in „KI-Antworten“ der Lehrkraft */
export interface KiAntwortGruppe {
  verdictId: string;
  /** so geschrieben, wie das Kind es eintippte (bereinigt) */
  text: string;
  frage: GeraeteFrage;
  /** Frage als Satz für die Lehrkraft */
  frageText: string;
  /** aktuelles Urteil dieser Antwort (offen = noch nicht entschieden und die KI war unsicher) */
  v: FreitextUrteil;
  quelle: FreitextQuelle;
  /** Rückmeldung, die das Kind sah (bei „falsch“) bzw. die Begründung der Lehrkraft */
  begruendung: string | null;
  /** Lehrkraft hat entschieden */
  entschieden: boolean;
  /** Stand der Entscheidung (für „Rückgängig“) */
  status: "offen" | "bestaetigt" | "korrigiert";
  /** Urteil und Quelle vor der Entscheidung der Lehrkraft (fehlen bei alten Zeilen und solange nicht entschieden) */
  vKi?: FreitextUrteil;
  quelleKi?: FreitextQuelle;
  /** Einordnung der KI (nur zur Orientierung) */
  einordnung: { istGeraet: boolean; eingang: string | null; ziel: string[]; umgebung: string[]; speicher: string | null; sicher: boolean; modell: string; anbieter?: string } | null;
  kinder: { id: string; name: string }[];
  ersteAm: string;
  letzteAm: string;
}
export interface KiAntwortenListe {
  gruppen: KiAntwortGruppe[];
  /** Antworten, die auf eine Entscheidung warten */
  offen: number;
  /** Kinder mit offenen Antworten (Ausprobieren fällt auf) */
  jeKind: { id: string; name: string; offen: number }[];
  /** Sätze der Kinder: wie viele noch ungeprüft falsch oder nicht lesbar sind */
  saetzeUngeprueft: number;
}
export interface KiEntscheidung { v: "richtig" | "falsch"; text?: string }
export interface KiEntscheidungErgebnis { gruppe: KiAntwortGruppe; benachrichtigt: number }
export interface KiZurueckErgebnis { gruppe: KiAntwortGruppe; geloescht: number }
export interface KiKlassePause {
  /** Freitext ist für die Klasse heute aus */
  heute: boolean;
  /** der Anbieter ist eingerichtet (sonst gibt es nichts auszuschalten) */
  aktiv: boolean;
}

/** Mitteilung an ein Kind (Startseite) */
export interface KindMitteilung { id: string; text: string; createdAt: string }
