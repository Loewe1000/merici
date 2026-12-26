// Navigation: Jahrgang → Kapitel → Abschnitte → Blöcke (Übungen) → Block-Seite; Startseite der Kinder.
// Kinder sehen ihren Stand in Wörtern („Sicher bis mittel“, „Zuletzt 5 von 6 auf mittel“), nie in Prozent
// (KINDER-SPEC §2.1–2.3); Lehrkräfte behalten Ringe und Prozente.
import { ExamCards } from "./exam/ExamCards";
import { probeTile, useOwnTests } from "./probe/ProbeHome";
import { KidTeamCards } from "@schule/kern/src/ui/challenge/KidTeamCard";
import type { HomeCards } from "@schule/kern/src/shared/home-cards";
import { useHomeCardsSettled } from "@schule/kern/src/ui/challenge/homeCards";
import { KidHomeSkeleton } from "@schule/kern/src/ui/KidHomeSkeleton";
import { useGate } from "@schule/kern/src/ui/Skeleton";
import { KidDuelCards } from "@schule/kern/src/ui/challenge/KidDuelCard";
import { KidHello } from "@schule/kern/src/ui/WeekGoal";
import { PraiseTeaser } from "@schule/kern/src/ui/PraiseTeaser";
import { useEffect, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { BookOpen, Calendar, FileCheck, Pause, ChevronDown, ChevronRight, CircleCheck, ClipboardCheck, Compass, Gamepad2, ListChecks, ListOrdered, Lock, Repeat, Shuffle, TrendingUp } from "lucide-react";
import { books, chapterForDrafts, chapterIsDraft, draftsVisible, EMPTY_BOOK, isDraftBlockId, isViewable, isWorkshopBlock, getBlockDef, isReady, LEVEL_LABELS, locateBlock, toolFor, toolSet, type BlockInfo, type Book, type Chapter, type Level, type Section } from "../content";
import {
  CHILD_COUNTS, entryDone, entryRules, planRows,
  type BlockHistory, type BlockProgress, type ClassSeries, type ClassSheet, type HistoryRun, type ProgressSummary, type StudentAssignment, type StudentGroup, type StudentGroupPart, type User,
} from "../shared/api-types";
import { api } from "../api";
import { aufgaben, Breadcrumb, daysUntil, ErrorBox, firstName, Loading, todayIso } from "@schule/kern/src/ui/common";
import { isFreeDay } from "@schule/kern/src/shared/schoolcalendar";
import { reloadWorkshopBlocks, useWorkshopFailed, useWorkshopPending, withdrawnTitle } from "@schule/luecken/src/ui/workshopLoader";
import { WorkshopLoading } from "@schule/luecken/src/ui/WorkshopLoading";
import { useUnavailableSeries } from "./seriesAvail";
import { groupTitle } from "@schule/kern/src/ui/groupTitle";
import { shortDue } from "@schule/kern/src/shared/schedule";
import { kidStandLine, type LsStatus } from "../shared/lernstand";
import { bookGradeOf, gradeLabel } from "@schule/kern/src/shared/grades";
import { ToolBadge, ToolChip } from "@schule/luecken/src/ui/ToolBadge";
import { istRaetsel } from "@schule/kern/src/shared/raetsel";
import { FREI_GESPERRT_TEXT, FREI_KAPITEL_GESPERRT_TEXT, KNOBELN_GESPERRT_TEXT, useFrei } from "@schule/kern/src/ui/freiRegel";
import { freiUebenApi } from "@schule/kern/src/ui/FreiUebenEinstellung";
import { chapterForTool, ToolFilter, useToolFilter } from "@schule/luecken/src/ui/toolFilter";
import { chapterFor, EaBadge, KidEaTag, NiveauSeg, useVisibleNiveau, eaSection } from "@schule/kern/src/ui/niveau";
import { EntwurfBadge, EntwurfLeiste } from "@schule/luecken/src/ui/entwurf/Entwurf";
import { href } from "./router";
import { useEntryState } from "@schule/kern/src/ui/returnTo";
import { LevelChoice, preselectLevel } from "./LevelChoice";
import { GoalBarFor, untilSureOfferedFor } from "./untilSure";
import { UNTIL_SURE_LABEL } from "../shared/goal";
import { ExampleOpener } from "@schule/luecken/src/ui/ExampleSheet";
import { TaskPreview } from "./TaskPreview";
import { ReviewBadge, useReviewState } from "@schule/luecken/src/ui/review/badges";
import { SuggestButton } from "./SuggestDialog";
import { TeacherText } from "./content/TeacherText";
import { RichText } from "./content/richText";
import { BackLink, Meter } from "@schule/kern/src/ui/layout";
import { useKlassenKapitel } from "@schule/kern/src/ui/student/klassenkapitel";
import { alsNaechstes } from "@schule/kern/src/ui/student/als-naechstes";
import { StudentPage, StudentTiles, type OverviewTileItem } from "@schule/kern/src/ui/student/overview";
import { agoText, ChapterMeter, CountSeg, History, LevelSeg, runText, StandLine, sureTop } from "@schule/kern/src/ui/kid";
import { assignmentStart, DEFAULT_START_COUNT, isUpperGrade, myGaps, partStart, recommendedLevel, startCount, suggestedLevel, type MyGap } from "@schule/kern/src/ui/starts";
import "@schule/kern/src/ui/home.css";
import { expiresInDays, NewRoundLink, ResumeButton, markResume, usePausedList, type PausedSummary } from "@schule/kern/src/ui/player/pause";
import { profil } from "@schule/kern/src/shared/profil";
import { spielZuBlock } from "@schule/kern/src/spiele";
import { SpielBereich } from "@schule/kern/src/ui/spiele/SpielBereich";
import "../spiele/ui";
import { KapitelKurse, KursStartKarte } from "@schule/kurse/src/ui/kinderkurs/Einstieg";
import { openCourseHomework, StudentCourseHomework, useCourseHomework } from "@schule/kurse/src/ui/teacher-course/StudentCourseHomework";
import { KURSE } from "../kurse/kurse";
import { ChallengeMark } from "@schule/kern/src/ui/challenge/ChallengeMark";

export type Role = "student" | "teacher";

/** alle Kapitel aller Bücher (Kapitel-IDs sind buchübergreifend eindeutig zu halten) */
export const allChapters: Chapter[] = books.flatMap((item) => item.chapters);
export const DEFAULT_COUNT = 6;

export const chapterById = (id: string): Chapter | undefined => allChapters.find((chapter) => chapter.id === id);
/** Übungen eines Abschnitts, die diese Ansicht als fertig zeigt (Lehrkraft-Ansicht: Berechtigte zählen auch Entwürfe mit) */
export const readyBlocks = (section: Section, role: Role = "student") => section.blocks.filter((block) => (role === "teacher" ? isViewable(block.id) : isReady(block.id)));
/** Abschnitte, die für den Kapitelfortschritt zählen (ohne „Knobeln und Spielen“) */
export const countedSections = (chapter: Chapter) => chapter.sections.filter((section) => !section.knobeln);
export const chapterReadyCount = (chapter: Chapter, role: Role = "student") => countedSections(chapter).reduce((sum, section) => sum + readyBlocks(section, role).length, 0);
/** Titel der Übung; zurückgezogene Werkstatt-Übungen (Editoren laden sie) heißen „… (zurückgezogen)“ */
export const blockTitle = (id: string) => {
  const located = locateBlock(id)?.block.title;
  if (located) return located;
  const gone = withdrawnTitle(id);
  // der Titel aus dem Katalog trägt „(zurückgezogen)“ schon – nicht doppelt anhängen
  return gone ? (gone.endsWith("(zurückgezogen)") ? gone : `${gone} (zurückgezogen)`) : id;
};
export const progressFor = (progress: readonly BlockProgress[] | null, id: string) => progress?.find((item) => item.blockId === id);
export const blockLevels = (id: string): Level[] => getBlockDef(id)?.levels ?? [1, 2, 3];

/** „Kapitel 1 · 1.3 Runden“ */
export function blockPlace(id: string): string {
  const location = locateBlock(id);
  if (!location) return "";
  return `Kapitel ${location.chapter.number} · ${sectionLabel(location.section)}`;
}

export const sectionLabel = (section: Section) => (section.number ? `${section.number} ${section.title}` : section.title);

/** Kapitel-Fortschritt eines Kindes: geübte und gemeisterte Übungen (Client aggregiert, kein Server nötig) */
function tally(blocks: readonly BlockInfo[], progress: readonly BlockProgress[] | null) {
  const ready = blocks.filter((block) => isReady(block.id));
  let practiced = 0, mastered = 0;
  for (const block of ready) {
    const own = progressFor(progress, block.id);
    if (own && own.attempts > 0) practiced++;
    // „sicher“ wie überall (Server: sureBlocks) – dieselbe Zahl wie in „Mein Fortschritt“
    if (own?.sure) mastered++;
  }
  return { practiced, mastered, total: ready.length };
}

// ---------------------------------------------------------------------------
// Startseite Schüler:in

type Todo = { kind: "single"; item: StudentAssignment; due: string | null } | { kind: "group"; item: StudentGroup; due: string | null };

/** Begrüßung: eine ruhige Zeile links neben dem Wochenziel; Hausaufgaben stehen als eigene Abschnitte darunter */
function HelloFacts({ rounds }: { rounds: number }) {
  return (
    <ul className="hello-facts">
      <li><TrendingUp size={18} aria-hidden="true" />{rounds === 0 ? "Diese Woche noch keine Runde" : `Diese Woche ${rounds} ${rounds === 1 ? "Runde" : "Runden"} geübt`}</li>
    </ul>
  );
}

/** „bis heute“ · „bis morgen“ · „bis Fr 23.10.“ · „war bis Mi 14.10.“ */
const dueLabel = (due: string): string => {
  const days = daysUntil(due);
  return days === 0 ? "bis heute" : days === 1 ? "bis morgen" : days < 0 ? "war bis " + shortDue(due) : "bis " + shortDue(due);
};

/** Termin als kleine Marke: heute/morgen fällig in Koralle, sonst neutral */
function DueTag({ due }: { due: string | null }) {
  if (!due) return null;
  const days = daysUntil(due);
  const soon = days >= 0 && days <= 1;
  return (
    <span className={"tag " + (soon ? "due-soon" : "hw")}>
      <Calendar size={13} strokeWidth={2.4} aria-hidden="true" />
      {dueLabel(due)}
    </span>
  );
}

/** Notiz der Lehrkraft: „Frau Demo schreibt: …“ (kein Befehlston, eine Stimme mit Namen) */
function TeacherNote({ note, teacherName }: { note: string; teacherName?: string }) {
  return <p className="assignment-note"><b>{teacherName ?? "Deine Lehrkraft"} schreibt:</b> <TeacherText text={note} /></p>;
}

const REFRESH_KEY = (userId: string) => `${profil.storage.dot}.refresh.hidden.${userId}`;
const REFRESH_DAYS = 21;
const REFRESH_HIDE_DAYS = 7;
/** so viele Einträge zeigt „Als Nächstes“, der Rest steht hinter „weitere zeigen“ */

/** Übungen, die schon als offene Hausaufgabe dastehen – „Mal wieder dran?“ schlägt sie nicht noch einmal vor */
function homeworkBlockIds(open: readonly Todo[]): Set<string> {
  const ids = new Set<string>();
  for (const todo of open) {
    const parts = todo.kind === "group" ? todo.item.parts.filter((part) => !part.done) : [todo.item];
    for (const part of parts) {
      if (part.blockId) ids.add(part.blockId);
      for (const id of part.mix ?? []) ids.add(id);
    }
  }
  return ids;
}

/** Ein Vorschlag unter „Als Nächstes“ bzw. „Meine Lücken“ (schlichte Zeile) – oder, ohne offene Hausaufgabe, als Hauptkarte */
interface Entry {
  key: string;
  icon: LucideIcon;
  /** kleine graue Zeile über dem Titel */
  kicker: string;
  title: ReactNode;
  sub?: ReactNode;
  /** Übung dahinter – damit dieselbe Übung nirgends doppelt steht */
  blockId?: string | null;
  /** null: gerade nicht startbar (z. B. Übung zurückgezogen) */
  action: { label: string; href: string } | { resume: PausedSummary } | null;
  /** Übersichtsseite dahinter (Trainingsplan): Titel verlinkt, auf der Karte zusätzlich „Plan ansehen“ */
  overview?: { href: string; label: string };
  /** Termin (ISO), für die Kacheln der Startseite */
  due?: string | null;
  /** Fortschritt (z. B. Teile eines Plans), für die Kacheln der Startseite */
  progress?: { done: number; total: number };
}

/** Schlichte Zeile: ganze Zeile antippbar, rechts „Üben ›“ als Text (kein großer Knopf) */
function EntryRow({ entry }: { entry: Entry }) {
  const Icon = entry.icon;
  const action = entry.action;
  const body = (
    <>
      <Icon size={20} aria-hidden="true" className="refresh-ic" />
      <span className="refresh-text">
        <span className="refresh-kicker">{entry.kicker}</span>
        <span className={"refresh-title" + (action ? "" : " muted")}>{entry.title}</span>
        {entry.sub && <span className="muted small-print">{entry.sub}</span>}
      </span>
    </>
  );
  if (!action) return <div className="refresh-row started-row" aria-disabled="true">{body}</div>;
  // mit Übersicht (Trainingsplan): Titel führt zur Übersicht, „Üben ›“ rechts in die nächste Zeile – zwei Ziele, keine ganze Zeile als Link
  if (entry.overview) {
    const linked = (
      <>
        <Icon size={20} aria-hidden="true" className="refresh-ic" />
        <span className="refresh-text">
          <span className="refresh-kicker">{entry.kicker}</span>
          <a className="refresh-title kid-card-link entry-overview" href={entry.overview.href} title={entry.overview.label}>{entry.title}</a>
          {entry.sub && <span className="muted small-print">{entry.sub}</span>}
        </span>
      </>
    );
    return "resume" in action
      ? <div className="refresh-row started-row">{linked}<ResumeButton paused={action.resume} className="refresh-go" short /></div>
      : <div className="refresh-row started-row">{linked}<a className="refresh-go" href={action.href}>{action.label} <ChevronRight size={18} aria-hidden="true" /></a></div>;
  }
  if ("resume" in action) return <div className="refresh-row started-row">{body}<ResumeButton paused={action.resume} className="refresh-go" short /></div>;
  return <a className="refresh-row" href={action.href}>{body}<span className="refresh-go">{action.label} <ChevronRight size={18} aria-hidden="true" /></span></a>;
}

/** „Frei üben“ je Klasse: Darf das Kind diese Übung frei üben? (Kapitel laut Regel der Klasse; ohne Regel und für Lehrkräfte immer) */
function useFreiBlock(role: Role): (blockId: string) => boolean {
  const frei = useFrei(role);
  return (blockId) => {
    const place = locateBlock(blockId);
    return !place || (frei.kapitel(place.book.grade, place.chapter.number) && (!place.section.knobeln || frei.knobeln(place.book.grade, place.chapter.number)));
  };
}

/**
 * Übung eines Kapitels, das nicht zum freien Üben freigegeben ist (Adresse, Lesezeichen): Der Server sagt, ob sie der Klasse
 * trotzdem zugewiesen ist (Hausaufgabe, Plan, Serie, „Zum Üben“). Nur dann geht es weiter, sonst `blocked`.
 */
export function FreiBlockGate({ blockId, role, blocked, children }: { blockId: string; role: Role; blocked: ReactNode; children: ReactNode }) {
  const freiOk = useFreiBlock(role);
  const free = freiOk(blockId);
  const [state, setState] = useState<{ blockId: string; erlaubt: boolean } | "error" | null>(null);
  useEffect(() => {
    if (free) return;
    let live = true;
    setState(null);
    freiUebenApi.check(blockId).then((result) => { if (live) setState({ blockId, erlaubt: result.erlaubt }); }).catch(() => { if (live) setState("error"); });
    return () => { live = false; };
  }, [blockId, free]);
  if (free) return <>{children}</>;
  if (state === null || (state !== "error" && state.blockId !== blockId)) return <div className="center-screen"><Loading /></div>;
  // Prüfung gescheitert (Server nicht erreichbar): nicht sperren, der Server lehnt eine nicht freie Runde beim Speichern ohnehin ab
  if (state === "error" || state.erlaubt) return <>{children}</>;
  return <>{blocked}</>;
}

/** „Euer Kapitel gerade“: die Kapitel im Blick der eigenen Klassen (höchstens zwei, ohne doppelte), nur was das Kind frei üben darf */
function useEuerKapitel(user: User, preview: boolean): Chapter[] {
  // Vorschau und Beispielkind („kindersicht:…“) haben keine Klasse, deren Kapitel sie abfragen könnten
  const liste = useKlassenKapitel(!preview && user.role === "student" && !user.id.startsWith("kindersicht:"));
  const frei = useFrei("student");
  const niveau = useVisibleNiveau("student");
  const kapitel = liste.flatMap((item) => {
    if (!frei.kapitel(item.grade, item.number)) return [];
    const found = books.filter((book) => book.grade === item.grade).flatMap((book) => book.chapters).find((chapter) => chapter.number === item.number);
    const open = found && chapterForDrafts(found, false);
    const shown = open && chapterFor(open, niveau);
    return shown && chapterReadyCount(shown) > 0 ? [shown] : [];
  });
  return [...new Map(kapitel.map((chapter) => [chapter.id, chapter])).values()].slice(0, 2);
}

/**
 * Startseite: oben EINE Hauptkarte „Dein nächster Schritt“ (die zuerst fällige Hausaufgabe, sonst der erste Vorschlag) mit dem
 * großen Knopf. Darunter schlichte Zeilen: die übrigen Hausaufgaben (mit Erledigtem), „Als Nächstes“ (angefangene Runden,
 * Pläne, Serien, „Mal wieder dran?“; höchstens 4, der Rest hinter „weitere zeigen“) und „Frei üben“ (am Handy eingeklappt).
 * Ab Klasse 11 steht „Meine Lücken“ (noch schwierig und auf dem Weg, höchstens 3) gleich dahinter. Dieselbe Übung steht nur
 * einmal da – mit dem sinnvollsten Zusammenhang (Hausaufgabe vor Angefangen vor Plan vor Wiederholen).
 */
export function StudentHome({ user, assignments, groups, progress, summary, sheets = [], series = [], error, onRetry, settled = true, preview }: {
  user: User;
  assignments: StudentAssignment[] | null;
  /** Hausaufgaben aus mehreren Teilen (Kapitel, Auswahl, Übungsplan) */
  groups: StudentGroup[] | null;
  progress: BlockProgress[] | null;
  /** Wochenzeile und letzte Runde je Übung */
  summary?: ProgressSummary | null;
  /** für die Klasse freigegebene Übungspläne und Kapitel – freiwillig, ohne Termin */
  sheets?: ClassSheet[];
  /** für die Klasse freigegebene Aufgabenserien */
  series?: ClassSeries[];
  error: string | null;
  onRetry: () => void;
  /** Wochenziel, Pläne und Serien sind angekommen (oder fehlgeschlagen) */
  settled?: boolean;
  /**
   * Vorschau der Lehrkraft („So sieht es ein Kind“): Karten kommen fertig herein (kein Abruf, kein 60-s-Takt), keine
   * pausierten Runden, kein Lob; alles Offene trägt `partial` bei Teil-Hausaufgaben.
   */
  preview?: { cards: HomeCards; partial?: ReadonlySet<string> };
}) {
  // Hausaufgaben mit einer Übung, die es gerade nicht gibt (zurückgezogen), blenden wir aus – sie ließen sich nie erledigen
  // (Aufgabenserien, deren Übungen alle zurückgezogen sind, ebenso)
  // Vorschau: der Server hat Serien schon geprüft, kein Abruf je Serie
  const goneSeries = useUnavailableSeries(preview ? [] : [...(assignments ?? []).filter((item) => item.kind === "worksheet" && item.worksheetId).map((item) => item.worksheetId!), ...series.map((item) => item.worksheet.id)]);
  const singles = (assignments ?? []).filter((item) => !item.groupId && (item.done || assignmentReady(item)) && !(item.worksheetId && goneSeries.has(item.worksheetId) && !item.done));
  const todos: Todo[] = [
    ...singles.map((item): Todo => ({ kind: "single", item, due: item.dueDate })),
    ...(groups ?? []).map((item): Todo => ({ kind: "group", item, due: item.dueDate })),
  ];
  const sortedOpen = todos.filter((todo) => !todo.item.done).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  // offene Hausaufgaben nach Termin
  const open = sortedOpen;
  const done = todos.filter((todo) => todo.item.done);
  const freiOk = useFreiBlock("student");
  /** pausierte Runden („Weiter bei Aufgabe 4 von 6“) */
  const paused = usePausedList(preview ? null : user);
  const euerKapitel = useEuerKapitel(user, !!preview);
  const ownTests = useOwnTests(!preview);
  const loading = (assignments === null || groups === null) && !error;
  // Karten (Tests, Challenges, Duelle), Wochenziel und Hausaufgaben erscheinen zusammen: bis alles da ist, graue Flächen an den Endplätzen
  // (kein Nachrücken von Karten); ein hängender Abruf hält die Seite höchstens 3 Sekunden auf
  const cardsSettled = useHomeCardsSettled(preview ? undefined : user.id, !preview);
  /** Level-Hausaufgaben aus den Kursen hängen am angemeldeten Konto; in der Vorschau leer */
  const courseList = useCourseHomework(!preview);
  const courseOpen = (courseList ?? []).filter((item) => item.state !== "ontime" && item.state !== "late");
  const ready = useGate(!loading && settled && cardsSettled && courseList !== null, 3000) || !!error;
  // Pläne, deren Übungen alle zurückgezogen wurden, blenden wir aus (sonst „Üben“ in eine Sackgasse) – solange der
  // frische Werkstatt-Stand aussteht, bleiben sie stehen
  const pendingWorkshop = useWorkshopPending();
  const playablePlan = (sheet: ClassSheet["sheet"]) => pendingWorkshop || sheet.id.startsWith("frei:") || planRows(sheet.sections, isReady).length > 0;
  const practice = [
    ...sheets.filter((item) => playablePlan(item.sheet)).map((item) => ({ key: "s" + item.classId + item.sheet.id, at: item.sharedAt, className: item.className, sheet: item, series: undefined as ClassSeries | undefined })),
    ...series.filter((item) => !goneSeries.has(item.worksheet.id)).map((item) => ({ key: "w" + item.classId + item.worksheet.id, at: item.sharedAt, className: item.className, sheet: undefined as ClassSheet | undefined, series: item })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  // --- „nirgends doppelt“: wer eine Übung zuerst beansprucht, behält sie ---
  const hwOpenBlocks = homeworkBlockIds(open);
  const claimed = new Set(hwOpenBlocks);
  // angefangene freie Runden (nicht aus Hausaufgabe/Plan); ist die Übung schon eine offene Hausaufgabe, gilt die Hausaufgabe
  const doneBlocks = new Set(done.flatMap((todo) => (todo.kind === "single" && todo.item.blockId ? [todo.item.blockId] : [])));
  const freeRounds = [...paused.values()].filter((item) => item.source.startsWith("block:") && !hwOpenBlocks.has(item.source.slice("block:".length)) && (freiOk(item.source.slice("block:".length)) || doneBlocks.has(item.source.slice("block:".length))));
  const started = freeRounds.filter((item) => !doneBlocks.has(item.source.slice("block:".length))).slice(0, 3);
  for (const item of started) claimed.add(item.source.slice("block:".length));
  // Freigegebene Pläne und Serien als Zeilen; das Icon sagt die Art, keine Typ-Wörter im Text
  const practiceEntries: Entry[] = [];
  for (const item of practice) {
    if (item.series) practiceEntries.push(seriesEntry(item.series, null, paused.get("series:" + item.series.worksheet.id)));
    else {
      const plan = planEntry(item.sheet!, progress, null, paused, claimed);
      if (plan.blockId) claimed.add(plan.blockId);
      practiceEntries.push(plan);
    }
  }
  const stripKicker = (entry: Entry): Entry => ({ ...entry, kicker: "" });
  // „Als Nächstes“: Termin heute oder vorbei, sonst morgen, sonst angefangen; die Zeile steht dann nicht noch einmal in der Liste
  const pausedOf = (todo: Todo) => todo.kind === "group"
    ? todo.item.parts.map((part) => paused.get("hw:" + part.assignmentId)).find(Boolean)
    : paused.get("hw:" + todo.item.id);
  const begonnen = (todo: Todo) => !!pausedOf(todo) || (todo.kind === "group" ? todo.item.parts.some((part) => part.done) : (todo.item.solved ?? 0) > 0);
  const next = alsNaechstes(open, (todo) => ({ due: todo.due, angefangen: begonnen(todo) }), todayIso());
  const listOpen = next ? open.filter((todo) => todo !== next) : open;
  const homeworkEntries = listOpen.map((todo) => stripKicker(homeworkEntry(todo, progress, paused, preview?.partial?.has(todo.item.id))));
  const due = next ? (() => {
    const title = next.kind === "group" ? groupTitle(next.item) : assignmentTitle(next.item);
    const resume = pausedOf(next);
    const action = resume
      ? { href: resume.href, label: "Weiter", onClick: () => markResume(resume.source) }
      : next.kind === "group"
        ? (() => { const part = next.item.parts.find((item) => !item.done); return part ? { href: partStart(part, progress), label: "Üben" } : { href: href.group(next.item.id), label: "Ansehen" }; })()
        : assignmentReady(next.item) ? { href: assignmentStart(next.item, progress), label: "Üben" } : { href: href.homework(), label: "Ansehen" };
    return {
      title,
      sub: next.due ? dueLabel(next.due) : undefined,
      dueIso: next.due ?? null,
      tag: preview?.partial?.has(next.item.id) ? <span className="tag neutral">nur für einige Kinder</span> : undefined,
      href: href.homework(),
      action,
    };
  })() : null;
  if (!ready) return <KidHomeSkeleton name={firstName(user.name)} userId={user.id} />;
  const header = (
    <KidHello
      name={firstName(user.name)}
      goal={summary?.weekGoal}
      weekLine={<HelloFacts rounds={summary?.week?.rounds ?? 0} />}
      // Lob: nur eine neue Karte als Umschlag (alle Karten in „Mein Fortschritt“); in der Vorschau leer
      praise={preview ? null : <PraiseTeaser grades={user.grades} />}
    />
  );
  const fehler = error ? <ErrorBox message={error} onRetry={onRetry} /> : null;
  // Kacheln: dieselben Daten, nur zwei Titel je Kachel und kleinere Schrift
  const tileItems = (entries: Entry[]): OverviewTileItem[] => entries.flatMap((entry) => {
    // Plan bzw. mehrteilige Hausaufgabe: die Kachel öffnet die Übersicht, nicht gleich die nächste Übung
    const target = entry.overview?.href ?? (entry.action ? ("href" in entry.action ? entry.action.href : entry.action.resume.href) : undefined);
    const action = entry.overview ? "Ansehen" : entry.action ? ("resume" in entry.action ? "Weiter" : entry.action.label) : undefined;
    return target ? [{ key: entry.key, title: entry.title, sub: entry.sub, href: target, due: entry.due, dueText: entry.due ? dueLabel(entry.due) : undefined, progress: entry.progress, action, kind: entry.icon === BookOpen ? "chapter" as const : entry.icon === ListOrdered ? "series" as const : entry.icon === Repeat ? "started" as const : "plan" as const }] : [];
  });
  const hwItems = [
    ...tileItems(homeworkEntries),
    ...courseOpen.map((item): OverviewTileItem => ({
      key: "kurs-" + item.id, title: item.title, sub: `${item.solved} von ${item.total} Level geschafft`,
      href: item.nextTaskId ? href.kursLevel(item.nextTaskId) : href.homework(), due: item.dueDate, dueText: item.dueDate ? dueLabel(item.dueDate) : undefined,
      action: !item.nextTaskId ? "Ansehen" : item.solved ? "Weiter" : "Üben",
    })),
  ].sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const freeItems: OverviewTileItem[] = started.length
    ? tileItems([startedEntry(started[0])])
    : [
      ...euerKapitel.slice(0, 1).map((chapter) => ({ key: "euer-" + chapter.id, title: <>Euer Kapitel: <RichText text={chapter.title} /></>, href: href.chapter(chapter.id) })),
      { key: "kapitel", title: "Kapitel wählen", href: href.freePractice() },
    ];
  return (
      <StudentTiles
        header={header}
        error={fehler}
        due={due}
        tiles={[
          { id: "hw", title: "Hausaufgaben", icon: <ClipboardCheck size={18} aria-hidden="true" />, tone: "coral", href: href.homework(), count: open.length + courseOpen.length, items: hwItems, empty: "Keine Hausaufgabe offen.", emptyHrefLabel: "Erledigte ansehen" },
          { id: "practice", title: "Von deiner Lehrkraft", icon: <ListChecks size={18} aria-hidden="true" />, tone: "green", href: href.toPractice(), count: practiceEntries.length, items: tileItems(practiceEntries), empty: "Gerade ist nichts freigegeben." },
          { id: "free", title: "Frei üben", icon: <BookOpen size={18} aria-hidden="true" />, tone: "green", href: href.freePractice(), items: freeItems },
          ...(preview ? [] : [probeTile(ownTests.tests, <FileCheck size={18} aria-hidden="true" />)]),
        ]}
      >
        <ExamCards cards={preview?.cards.exams} readOnly={!!preview} />
        <KidTeamCards cards={preview?.cards.challenges} readOnly={!!preview} />
        <KidDuelCards cards={preview?.cards.duels} />
        {/* Kurse hängen am angemeldeten Konto; in der Vorschau (Lehrkraft) bleiben sie weg */}
        {!preview && <KursStartKarte kurse={KURSE} jahrgaenge={user.grades ?? []} />}
      </StudentTiles>
  );
}

/** Erledigte Hausaufgaben mit „Wiederholen“ (Startseite und Unterseite „Hausaufgaben“) */
function DoneList({ todos, paused, progress }: { todos: Todo[]; paused: Map<string, PausedSummary>; progress: BlockProgress[] | null }) {
  const [showDone, setShowDone] = useEntryState("home.showDone", false);
  const shown = showDone || todos.length <= 3 ? todos : todos.slice(0, 3);
  return (
    <ul className="done-list" aria-label="Erledigt">
      {shown.map((todo) => {
        // erledigt, aber eine Wiederholungsrunde ist angefangen (Hausaufgabe selbst oder freie Runde derselben Übung)
        const blockId = todo.kind === "single" ? todo.item.blockId : null;
        const pausedHere = todo.kind === "group"
          ? todo.item.parts.map((part) => paused.get("hw:" + part.assignmentId)).find(Boolean)
          : paused.get("hw:" + todo.item.id) ?? (blockId ? [...paused.values()].find((item) => item.source === "block:" + blockId) : undefined);
        return (
          <li key={todo.item.id}>
            <CircleCheck size={22} className="done-check" aria-hidden="true" />
            <span className="done-text">
              <span className="done-title">{todo.kind === "group" ? groupTitle(todo.item) : assignmentTitle(todo.item)}</span>
              <span className="done-sub">{pausedHere ? "erledigt · eine Runde ist noch offen" : "erledigt"}</span>
            </span>
            {pausedHere && <ResumeButton paused={pausedHere} className="done-go" short />}
            {todo.kind === "group"
              ? <a className="done-go" href={href.group(todo.item.id)}>Wiederholen <ChevronRight size={18} aria-hidden="true" /></a>
              : assignmentReady(todo.item) && !pausedHere && <a className="done-go" href={assignmentStart(todo.item, progress)}>Wiederholen <ChevronRight size={18} aria-hidden="true" /></a>}
          </li>
        );
      })}
      {todos.length > 3 && !showDone && (
        <li className="done-more">
          <button type="button" className="link-button muted" onClick={() => setShowDone(true)}>{todos.length - 3} weitere erledigt <ChevronDown size={18} aria-hidden="true" /></button>
        </li>
      )}
    </ul>
  );
}

/** Unterseite „Hausaufgaben“: alle offenen als Karten (mit Stufenwahl), darunter die erledigten */
export function StudentHomeworkPage({ user, assignments, groups, progress, error, onRetry, preview = false }: {
  user: User; assignments: StudentAssignment[] | null; groups: StudentGroup[] | null; progress: BlockProgress[] | null; error: string | null; onRetry: () => void; /** Vorschau: keine pausierten Runden */ preview?: boolean;
}) {
  const paused = usePausedList(preview ? null : user);
  const goneSeries = useUnavailableSeries([...(assignments ?? []).filter((item) => item.kind === "worksheet" && item.worksheetId).map((item) => item.worksheetId!), ...(groups ?? []).flatMap((group) => group.parts.filter((part) => part.worksheetId).map((part) => part.worksheetId!))]);
  const singles = (assignments ?? []).filter((item) => !item.groupId && (item.done || assignmentReady(item)) && !(item.worksheetId && goneSeries.has(item.worksheetId) && !item.done));
  const todos: Todo[] = [...singles.map((item): Todo => ({ kind: "single", item, due: item.dueDate })), ...(groups ?? []).map((item): Todo => ({ kind: "group", item, due: item.dueDate }))];
  const open = todos.filter((todo) => !todo.item.done).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const done = todos.filter((todo) => todo.item.done);
  const loading = (assignments === null || groups === null) && !error;
  const courseOpen = openCourseHomework(useCourseHomework(!preview)).count;
  return (
    <StudentPage title="Hausaufgaben" backHref={href.home()}>
      {error && <ErrorBox message={error} onRetry={onRetry} />}
      {loading && <Loading />}
      {!loading && open.length === 0 && courseOpen === 0 && <p className="kid-note muted">Keine Hausaufgabe offen.</p>}
      <div className="assignment-list" style={{ display: "grid", gap: 12 }}>
        {open.map((todo) => todo.kind === "single"
          ? <AssignmentCard key={todo.item.id} assignment={todo.item} progress={progress} main={false} paused={paused.get("hw:" + todo.item.id)} />
          : <GroupCard key={todo.item.id} group={todo.item} progress={progress} main={false} paused={paused} />)}
      </div>
      {!preview && <StudentCourseHomework />}
      {done.length > 0 && (
        <section className="section">
          <h2 className="kid-h2">Erledigt</h2>
          <DoneList todos={done} paused={paused} progress={progress} />
        </section>
      )}
    </StudentPage>
  );
}

/** Unterseite „Von deiner Lehrkraft“: freigegebene Pläne und Serien mit Fortschritt und nächster Zeile */
export function StudentToPracticePage({ user, sheets, series, progress, error, onRetry, preview = false }: {
  user: User; sheets: ClassSheet[]; series: ClassSeries[]; progress: BlockProgress[] | null; error: string | null; onRetry: () => void; /** Vorschau: keine pausierten Runden */ preview?: boolean;
}) {
  const paused = usePausedList(preview ? null : user);
  const goneSeries = useUnavailableSeries(series.map((item) => item.worksheet.id));
  const pendingWorkshop = useWorkshopPending();
  const playablePlan = (sheet: ClassSheet["sheet"]) => pendingWorkshop || sheet.id.startsWith("frei:") || planRows(sheet.sections, isReady).length > 0;
  const practice = [
    ...sheets.filter((item) => playablePlan(item.sheet)).map((item) => ({ key: "s" + item.classId + item.sheet.id, at: item.sharedAt, sheet: item, series: undefined as ClassSeries | undefined })),
    ...series.filter((item) => !goneSeries.has(item.worksheet.id)).map((item) => ({ key: "w" + item.classId + item.worksheet.id, at: item.sharedAt, sheet: undefined as ClassSheet | undefined, series: item })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const claimed = new Set<string>();
  const entries = practice.map((item) => {
    if (item.series) return seriesEntry(item.series, null, paused.get("series:" + item.series.worksheet.id));
    const plan = planEntry(item.sheet!, progress, null, paused, claimed);
    if (plan.blockId) claimed.add(plan.blockId);
    return plan;
  });
  return (
    <StudentPage title="Von deiner Lehrkraft" backHref={href.home()}>
      {error && <ErrorBox message={error} onRetry={onRetry} />}
      {entries.length === 0
        ? <p className="kid-note muted">Gerade ist nichts freigegeben.</p>
        : <div className="assignment-list next-list">{entries.map((entry) => <EntryRow key={entry.key} entry={{ ...entry, kicker: "" }} />)}</div>}
    </StudentPage>
  );
}

/** Unterseite „Frei üben“: angefangene und wieder fällige Runden, Lücken, Kapitel */
export function StudentFreePracticePage({ user, progress, preview = false }: { user: User; progress: BlockProgress[] | null; /** Vorschau: keine pausierten Runden, Jahrgangswahl wird nicht gemerkt */ preview?: boolean }) {
  const paused = usePausedList(preview ? null : user);
  const euerKapitel = useEuerKapitel(user, preview);
  const freiOk = useFreiBlock("student");
  const freeRounds = [...paused.values()].filter((item) => item.source.startsWith("block:") && freiOk(item.source.slice("block:".length)));
  const started = freeRounds.slice(0, 3);
  const claimed = new Set(started.map((item) => item.source.slice("block:".length)));
  const upper = isUpperGrade(user.grades);
  const gaps = upper ? myGaps(progress, { ready: (blockId) => isReady(blockId) && freiOk(blockId), exclude: claimed, max: 3 }) : [];
  for (const gap of gaps) claimed.add(gap.blockId);
  const refresh = useRefresh(user, progress, claimed, freiOk);
  return (
    <StudentPage title="Frei üben" backHref={href.home()}>
      {euerKapitel.length > 0 && (
        <section className="section">
          <h2 className="kid-h2">Euer Kapitel gerade</h2>
          <div className="assignment-list next-list">{euerKapitel.map((chapter) => <EntryRow key={chapter.id} entry={{ key: chapter.id, icon: BookOpen, kicker: `Kapitel ${chapter.number}`, title: <RichText text={chapter.title} />, action: { label: "Üben", href: href.chapter(chapter.id) } }} />)}</div>
        </section>
      )}
      {started.length > 0 && (
        <section className="section">
          <h2 className="kid-h2">Angefangen</h2>
          <div className="assignment-list next-list">{started.map((item) => <EntryRow key={item.source} entry={startedEntry(item)} />)}</div>
        </section>
      )}
      {refresh.items.length > 0 && (
        <section className="section">
          <h2 className="kid-h2">Mal wieder dran</h2>
          <div className="assignment-list next-list">{refresh.items.map((item) => <EntryRow key={item.blockId} entry={refreshEntry(item, progress, refresh.holiday)} />)}</div>
          <button type="button" className="link-button muted next-more" onClick={refresh.hide}>Eine Woche ausblenden</button>
        </section>
      )}
      {gaps.length > 0 && (
        <section className="section">
          <h2 className="kid-h2">Meine Lücken</h2>
          <div className="assignment-list next-list">{gaps.map((gap) => <EntryRow key={gap.blockId} entry={gapEntry(gap, progress)} />)}</div>
        </section>
      )}
      <section className="section free-section">
        <h2 className="kid-h2">Kapitel</h2>
        <p className="stage-legend muted">Haken = sicher. Halber Kreis = auf leicht geschafft.</p>
        <MixLine progress={progress} grades={user.grades ?? []} />
        <ChapterGrid role="student" grades={user.grades} progress={progress} persist={!preview} />
      </section>
    </StudentPage>
  );
}

const unavailableText = (item: PausedSummary) =>
  `Diese Übung ist gerade nicht verfügbar. ${item.expiresAt ? `Deine angefangene Runde bleibt bis ${shortDue(item.expiresAt.slice(0, 10))} gespeichert, danach verfällt sie.` : "Deine angefangene Runde bleibt gespeichert, bis sie wieder freigegeben ist."}`;

/** Eine angefangene freie Runde (pausiert) – sonst steckt sie unsichtbar im Kapitel */
function startedEntry(item: PausedSummary): Entry {
  const blockId = item.source.slice("block:".length);
  // Übung inzwischen zurückgezogen: nicht stillschweigend verschwinden, sondern ausgegraut mit Hinweis
  if (!isReady(blockId)) return { key: "p" + item.source, icon: Repeat, kicker: "Angefangen", title: item.title, sub: unavailableText(item), blockId, action: null };
  const days = expiresInDays(item);
  return {
    key: "p" + item.source, icon: Repeat, kicker: "Angefangen", title: item.title, blockId, progress: { done: item.done, total: item.count },
    sub: `${item.done} von ${item.count} fertig${days !== null ? ` · ${days <= 1 ? "läuft morgen ab" : `noch ${days} Tage`}` : ""}`,
    action: { resume: item },
  };
}

function seriesEntry(item: ClassSeries, className: string | null, resume: PausedSummary | undefined): Entry {
  return {
    key: "w" + item.classId + item.worksheet.id, icon: ListOrdered, kicker: ["Aufgabenserie", className].filter(Boolean).join(" · "), title: item.worksheet.title,
    sub: aufgaben(item.worksheet.count), action: resume ? { resume } : { label: "Üben", href: href.series(item.worksheet.id) },
  };
}

/** Freigegebener Plan bzw. Kapitel als Zeile: Fortschritt und die nächste Zeile – steckt deren Übung schon anderswo, nur „Ansehen“ */
function planEntry(item: ClassSheet, progress: BlockProgress[] | null, className: string | null, paused: Map<string, PausedSummary>, claimed: ReadonlySet<string>): Entry {
  const chapterPage = item.sheet.id.startsWith("frei:");
  const state = planState(item.sheet, progress);
  // pausierte Runde einer Zeile dieses Plans (Übung/gemischt bzw. Serie aus dem Plan)
  const resume = [...paused.values()].find((entry) => entry.source.startsWith(`plan:${item.sheet.id}:`) || (entry.source.startsWith("series:") && entry.source.endsWith(":" + item.sheet.id)));
  const kicker = [chapterPage ? "Kapitel" : item.teacherName ? `Plan von ${item.teacherName}` : "Übungsplan", className].filter(Boolean).join(" · ");
  const counted = state.total > 1 || (state.total === 1 && planRows(item.sheet.sections).length > 1);
  const dupe = !!state.next?.blockId && claimed.has(state.next.blockId);
  const sub = [
    counted ? `${state.done} von ${state.total} erledigt` : null,
    resume ? `Angefangen: ${resume.title}` : state.next && !dupe ? (chapterPage ? state.next.title : `Als Nächstes: ${state.next.title}`) : !state.next && state.total > 0 ? "alles erledigt" : !state.next ? "Gerade gibt es hier nichts zu üben" : null,
  ].filter(Boolean).join(" · ");
  const action: Entry["action"] = resume ? { resume } : state.next ? { label: "Üben", href: state.next.href } : { label: "Ansehen", href: href.classSheet(item.sheet.id) };
  // „Ansehen“ führt schon zur Übersicht – sonst die Übersicht zusätzlich verlinken
  const overview = action && "href" in action && action.href === href.classSheet(item.sheet.id) ? undefined : { href: href.classSheet(item.sheet.id), label: chapterPage ? "Kapitel ansehen" : "Plan ansehen" };
  return { key: "s" + item.classId + item.sheet.id, icon: chapterPage ? BookOpen : ListChecks, kicker, title: item.sheet.title, sub: sub || undefined, progress: counted ? { done: state.done, total: state.total } : undefined, blockId: dupe ? null : state.next?.blockId ?? null, action, overview };
}

function refreshEntry(item: BlockProgress, progress: BlockProgress[] | null, holiday: boolean): Entry {
  // empfohlene nächste Stufe: die niedrigste noch nicht sichere
  const level = recommendedLevel(item.blockId, progressFor(progress, item.blockId));
  return {
    key: "r" + item.blockId, icon: Repeat, kicker: holiday ? "Lust auf eine kurze Runde?" : "Mal wieder dran?", blockId: item.blockId,
    title: <><RichText text={blockTitle(item.blockId)} /><HomeTool blockId={item.blockId} level={level} /></>,
    sub: `zuletzt ${agoText(item.lastPracticed)} · 3 Aufgaben`, action: { label: "Üben", href: href.practice(item.blockId, level, 3) },
  };
}

/** Oberstufe: eine Übung aus „Meine Lücken“ */
function gapEntry(gap: MyGap, progress: BlockProgress[] | null): Entry {
  const level = recommendedLevel(gap.blockId, progressFor(progress, gap.blockId));
  return {
    key: "g" + gap.blockId, icon: Repeat, kicker: gap.status === "difficult" ? "Noch schwierig" : "Auf dem Weg", blockId: gap.blockId,
    title: <><RichText text={blockTitle(gap.blockId)} /><HomeTool blockId={gap.blockId} level={level} /></>,
    sub: `${gap.lastPracticed ? `zuletzt ${agoText(gap.lastPracticed)} · ` : ""}3 Aufgaben`, action: { label: "Üben", href: href.practice(gap.blockId, level, 3) },
  };
}

/** Weitere offene Hausaufgabe als schlichte Zeile (Stufe: vorgeschlagene, im Spieler änderbar) */
function homeworkEntry(todo: Todo, progress: BlockProgress[] | null, paused: Map<string, PausedSummary>, partial = false): Entry {
  const due = todo.due ? dueLabel(todo.due) : "";
  if (todo.kind === "group") {
    const group = todo.item;
    const done = group.parts.filter((part) => part.done).length;
    const resumePart = group.parts.find((part) => paused.has("hw:" + part.assignmentId));
    const resume = resumePart ? paused.get("hw:" + resumePart.assignmentId) : undefined;
    const next = resumePart ?? group.parts.find((part) => !part.done);
    return {
      key: "h" + group.id, icon: ListChecks, due: todo.due, progress: { done, total: group.parts.length }, kicker: `Hausaufgabe · ${group.parts.length} ${group.parts.length === 1 ? "Teil" : "Teile"}${partial ? " · nur für einige Kinder" : ""}`, title: groupTitle(group),
      sub: [due, `${done} von ${group.parts.length} erledigt`].filter(Boolean).join(" · "),
      action: resume ? { resume } : next ? { label: "Üben", href: partStart(next, progress) } : { label: "Ansehen", href: href.group(group.id) },
      overview: next || resume ? { href: href.group(group.id), label: "Hausaufgabe ansehen" } : undefined,
    };
  }
  const assignment = todo.item;
  const resume = paused.get("hw:" + assignment.id);
  return {
    key: "h" + assignment.id, icon: ListChecks, due: todo.due, kicker: assignment.kind === "worksheet" ? "Aufgabenserie" : assignment.mix?.length ? "Hausaufgabe · gemischt" : assignment.blockId ? blockPlace(assignment.blockId) : "Hausaufgabe",
    title: assignmentTitle(assignment), sub: [due || null, partial ? "Nur für einige Kinder" : null].filter(Boolean).join(" · ") || undefined, blockId: assignment.blockId,
    action: resume ? { resume } : assignmentReady(assignment) ? { label: "Üben", href: assignmentStart(assignment, progress) } : null,
  };
}

/**
 * „Mal wieder dran?“: sichere Übungen (Lernstand-Regel, vom Server: sure), seit 21 Tagen nicht geübt – höchstens 2; nie eine
 * Übung, die schon als offene Hausaufgabe dasteht. Eine Woche ausblendbar.
 */
function useRefresh(user: User, progress: BlockProgress[] | null, exclude: ReadonlySet<string>, freiOk: (blockId: string) => boolean) {
  const [hiddenAt, setHiddenAt] = useState<number>(() => { try { return Number(localStorage.getItem(REFRESH_KEY(user.id)) ?? 0); } catch { return 0; } });
  // in den Ferien (und an Feiertagen) kein „Mal wieder dran?“, sondern ein freundliches Angebot
  const holiday = isFreeDay(todayIso());
  const hide = () => {
    const now = Date.now();
    setHiddenAt(now);
    try { localStorage.setItem(REFRESH_KEY(user.id), String(now)); } catch { /* nur für jetzt */ }
  };
  if (!progress || Date.now() - hiddenAt < REFRESH_HIDE_DAYS * 86_400_000) return { items: [] as BlockProgress[], hide, holiday };
  const limit = Date.now() - REFRESH_DAYS * 86_400_000;
  const items = progress
    .filter((item) => isReady(item.blockId) && freiOk(item.blockId) && !exclude.has(item.blockId) && item.lastPracticed && new Date(item.lastPracticed).getTime() <= limit && !!item.sure)
    .sort((a, b) => (b.lastPracticed ?? "").localeCompare(a.lastPracticed ?? ""))
    .slice(0, 2);
  return { items, hide, holiday };
}

/** Hilfsmittel auf der Startseite: nur abweichende (Taschenrechner, Formelsammlung) als kleine Marke; „ohne Hilfsmittel“ zeigen wir nicht */
function HomeTool({ blockId, level }: { blockId: string; level?: Level }) {
  const tools = level ? [toolFor(blockId, level)] : toolSet(blockId, blockLevels(blockId));
  const shown = tools.filter((tool) => tool !== "none");
  if (!shown.length) return null;
  return <>{shown.map((tool) => <ToolChip key={tool} tool={tool} />)}</>;
}

/**
 * Oberstufe (Klasse 11+): „Gemischt üben“ – eine Runde aus den bereits geübten Übungen, beginnend bei den schwächsten
 * (zuerst „noch schwierig“/„auf dem Weg“, dann die ohne sicheren Stand). Startet die Übung mit dem schwächsten Stand.
 */
function MixLine({ progress, grades }: { progress: BlockProgress[] | null; grades: number[] }) {
  const freiOk = useFreiBlock("student");
  if (!grades.length || Math.min(...grades) < 11 || !progress) return null;
  const weak = progress
    .filter((item) => item.attempts > 0 && isReady(item.blockId) && freiOk(item.blockId) && !item.sure)
    .sort((a, b) => sureTop(a) - sureTop(b) || a.bestScore - b.bestScore)[0];
  if (!weak) return null;
  return (
    <a className="refresh-row mix-row" href={href.practice(weak.blockId, recommendedLevel(weak.blockId, weak), 6)}>
      <Shuffle size={20} aria-hidden="true" className="refresh-ic" />
      <span className="refresh-text">
        <span className="refresh-title">Gemischt üben</span>
        <span className="muted small-print">Zuerst, was noch nicht sicher sitzt: <RichText text={blockTitle(weak.blockId)} /></span>
      </span>
      <span className="refresh-go">Üben <ChevronRight size={18} aria-hidden="true" /></span>
    </a>
  );
}

/** Freigegebener Plan: geschaffte Zeilen (Stand vom Server) und die nächste offene Zeile (direkt startbar) */
function planState(sheet: ClassSheet["sheet"], progress: readonly BlockProgress[] | null): { done: number; total: number; next: { title: string; href: string; blockId?: string | null } | null } {
  const rows = planRows(sheet.sections, isReady);
  let next: { title: string; href: string; blockId?: string | null } | null = null;
  let done = 0;
  for (const row of rows) {
    const stat = sheet.entryProgress?.[row.key];
    const rules = entryRules(sheet, row.item);
    const finished = !!stat && (row.item.worksheetId || row.item.kurs ? stat.rounds > 0 : entryDone(rules, stat.rounds, stat.tasks));
    if (finished) { done++; continue; }
    if (next) continue;
    if (row.item.kurs) { next = { title: row.item.text, href: row.item.kursInfo?.adresse ?? href.classSheet(sheet.id) }; continue; }
    if (row.item.worksheetId) { next = { title: row.item.worksheetTitle ?? row.item.text, href: href.series(row.item.worksheetId, sheet.id) }; continue; }
    const ids = row.item.blockIds.filter(isReady);
    const single = row.blockId ?? (ids.length === 1 ? ids[0] : null);
    const level = suggestedLevel(single, rules.startLevel, rules.levelBy, progress);
    const n = startCount(rules.countBy, rules.count, stat?.tasks ?? 0);
    next = { title: row.blockId ? blockTitle(row.blockId) : row.item.text, href: href.classSheetEntry(sheet.id, { s: row.s, i: row.i, n, blockId: row.blockId, level }), blockId: single };
  }
  return { done, total: rows.length, next };
}

/** Titel eines Teils einer Hausaufgabe (Eintrag im Plan, sonst Übung bzw. Serie) */
export function partTitle(group: Pick<StudentGroup, "content">, part: StudentGroupPart): string {
  const item = part.entry ? group.content.sections[part.entry[0]]?.items[part.entry[1]] : undefined;
  if (part.worksheetId) return item?.worksheetTitle ?? item?.text ?? "Aufgabenserie";
  if (part.mix?.length) return item?.text ?? "gemischte Aufgaben";
  return part.blockId ? blockTitle(part.blockId) : item?.text ?? "Übung";
}

/** Hausaufgabe aus mehreren Teilen (Kapitel, Auswahl, Übungsplan) als eine Karte; „Weiter“ startet den nächsten Teil */
function GroupCard({ group, progress, main, paused, partial = false }: { group: StudentGroup; progress: BlockProgress[] | null; main: boolean; paused: Map<string, PausedSummary>; partial?: boolean }) {
  const done = group.parts.filter((part) => part.done).length;
  const total = group.parts.length;
  // eine pausierte Runde geht vor (an derselben Stelle weiter), sonst der nächste offene Teil
  const resumePart = group.parts.find((part) => paused.has("hw:" + part.assignmentId));
  const resume = resumePart ? paused.get("hw:" + resumePart.assignmentId) : undefined;
  const next = resumePart ?? group.parts.find((part) => !part.done);
  return (
    <article className="kid-card open-card">
      <div className="kid-card-top">
        <p className="kid-kicker"><ListChecks size={15} aria-hidden="true" /> Hausaufgabe · {total} {total === 1 ? "Teil" : "Teile"}{partial && <span className="tag neutral">nur für einige Kinder</span>}</p>
        <DueTag due={group.dueDate} />
      </div>
      <h3><a className="kid-card-link" href={href.group(group.id)}>{groupTitle(group)}</a></h3>
      {group.note && <TeacherNote note={group.note} teacherName={group.teacherName} />}
      <p className="kid-progress"><Meter value={done} total={total} /> <span>{done} von {total} erledigt</span></p>
      <div className="kid-card-foot">
        {next && <span className="kid-meta">Nächster Teil: <b>{partTitle(group, next)}</b></span>}
        {resume
          ? <ResumeButton paused={resume} className={"button lg " + (main ? "primary" : "secondary")} />
          : next && <a className={"button lg " + (main ? "primary" : "secondary")} href={partStart(next, progress)}>Üben <ChevronRight size={20} aria-hidden="true" /></a>}
      </div>
    </article>
  );
}

/** Stand-Satz einer Übung für Kinder: „sicher bis mittel“ · „leicht sicher – als Nächstes mittel“ · „noch nicht geübt“ (eine Funktion: kidStandLine) */
function standSentence(own: BlockProgress | undefined, levels: readonly Level[]): string {
  const status: LsStatus = !own || own.attempts === 0 ? "offen" : own.sure ? "sicher" : own.gap ? "hilfe" : "weg";
  const sureLevels = levels.filter((level) => level <= sureTop(own));
  // alle Stufen sicher: ein ruhiger Satz statt „bis schwer kannst du es schon“
  if (status === "sicher" && levels.length > 1 && sureLevels.length === levels.length) return "Alle Stufen hast du schon sicher";
  return kidStandLine(status, sureLevels, levels);
}

/** Titel einer Zuweisung (Block oder Aufgabenserie) */
export const assignmentTitle = (assignment: Pick<StudentAssignment, "kind" | "blockId" | "title">) =>
  assignment.title || (assignment.blockId ? blockTitle(assignment.blockId) : "Aufgabenserie");
const assignmentReady = (assignment: StudentAssignment) => assignment.kind === "worksheet" || (!!assignment.blockId && isReady(assignment.blockId));

/**
 * Eine Hausaufgabe: Stufe (Segment, vorgewählt: zuletzt geübt bzw. Startstufe) und ggf. Anzahl direkt auf der Karte,
 * „Üben“ startet sofort. Vorgewählt ist immer die Stufe der Lehrkraft (auch wenn eine Notiz etwas anderes sagt). Fest vorgegebene Stufe: nur das Wort.
 */
function AssignmentCard({ assignment, progress, main, paused, partial = false }: { assignment: StudentAssignment; progress: BlockProgress[] | null; main: boolean; paused?: PausedSummary; partial?: boolean }) {
  const ready = assignmentReady(assignment);
  const single = assignment.kind === "block" && !assignment.mix?.length ? assignment.blockId : null;
  const own = single ? progressFor(progress, single) : undefined;
  const levels: Level[] = single ? blockLevels(single) : [1, 2, 3];
  const fixed = assignment.levelBy === "fixed";
  const [level, setLevel] = useState<Level>(() => (assignment.kind === "worksheet" ? assignment.level : suggestedLevel(single, assignment.level, assignment.levelBy, progress)));
  const [count, setCount] = useState<number>(DEFAULT_START_COUNT);
  const solved = assignment.solved ?? 0;
  const place = assignment.kind === "worksheet" ? "Aufgabenserie" : assignment.mix?.length ? "Hausaufgabe · gemischt" : assignment.blockId ? blockPlace(assignment.blockId) : "";
  const raetsel = istRaetsel(single);
  const countLabel = raetsel ? "Ein Rätsel" : assignment.countBy === "child" ? null : aufgaben(assignment.count);
  // Was fehlt noch bis „erledigt“ – kindgerecht (der Stand aus freiem Üben zählt hier nicht)
  const rest = assignment.count - solved;
  const todo = assignment.countBy === "min" && solved > 0 ? `noch ${rest} ${rest === 1 ? "Aufgabe" : "Aufgaben"} bis erledigt` : "eine Runde, dann erledigt";
  const go = assignmentStart(assignment, progress, { level, count });
  return (
    <article className="kid-card open-card">
      <div className="kid-card-top">
        <p className="kid-kicker">{place}{partial && <span className="tag neutral">nur für einige Kinder</span>}</p>
        <DueTag due={assignment.dueDate} />
      </div>
      <h3>{assignmentTitle(assignment)}<KidEaTag blockId={single} />{single && <HomeTool blockId={single} />}</h3>
      <p className="kid-meta-row">
        <span className="kid-todo">{[countLabel, raetsel ? null : own?.sure ? "Eine Runde zum Auffrischen reicht" : todo].filter(Boolean).join(" · ")}</span>
        {single && !(own?.sure && levels.length <= 1) && <span className="kid-stand-line">{standSentence(own, levels)}</span>}
      </p>
      {assignment.note && <TeacherNote note={assignment.note} teacherName={assignment.teacherName} />}
      {!ready
        ? <p className="muted">Diese Übung gibt es noch nicht.</p>
        : paused ? (
          <div className="kid-card-foot">
            <ResumeButton paused={paused} className={"button lg " + (main ? "primary" : "secondary")} />
          </div>
        ) : (
          <div className="kid-card-foot">
            <span className="kid-choices">
              {assignment.kind !== "worksheet" && (fixed
                ? <span className="kid-fixed">Stufe {LEVEL_LABELS[level]} <span className="kid-fixed-note">(von {assignment.teacherName ?? "deiner Lehrkraft"})</span></span>
                : (
                  <span className="kid-level-pick">
                    <LevelSeg levels={levels} value={level} onChange={setLevel} mastered={sureTop(own)} label="Wie schwer?" />
                    {!(assignment.note && /leicht|mittel|schwer/i.test(assignment.note)) && <span className="kid-why">{assignment.teacherName ? `${assignment.teacherName} empfiehlt` : "Empfohlen:"} {LEVEL_LABELS[suggestedLevel(single, assignment.level, assignment.levelBy, progress)]}</span>}
                  </span>
                ))}
              {assignment.countBy === "child" && <CountSeg counts={CHILD_COUNTS} value={count} onChange={setCount} />}
            </span>
            <span className="kid-card-go">
              {single && !raetsel && assignment.examples !== false && <ExampleOpener blockId={single} level={level} variant="button" />}
              <a className={"button lg " + (main ? "primary" : "secondary")} href={go}>Üben <ChevronRight size={20} aria-hidden="true" /></a>
            </span>
          </div>
        )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Kapitel-Kacheln

const BOOK_TAB_KEY = `${profil.storage.dot}.book`;
const bookReady = (book: Book, role: Role) => book.chapters.some((chapter) => chapterReadyCount(chapter, role) > 0);
const bookLabel = (book: Book) => (book.grade ? `Klasse ${gradeLabel(book.grade)}` : book.title);

/**
 * Kapitel-Kacheln; bei mehreren Büchern Umschalter „Klasse 5 · 6 · 7“, vorgewählt nach dem eigenen Jahrgang.
 * persist = false (Vorschau der Lehrkraft): die Jahrgangswahl wird nicht im gemeinsamen Gerätespeicher gemerkt, sonst
 * bekäme ein Kind derselben Klasse auf diesem Gerät den in der Vorschau gewählten Jahrgang.
 */
export function ChapterGrid({ role, grades = [], progress = null, persist = true }: { role: Role; grades?: number[]; progress?: BlockProgress[] | null; persist?: boolean }) {
  // Jahrgänge ohne fertige Übung (im Aufbau) sehen auch Lehrkräfte nicht – sonst nur „kommt noch“-Kacheln
  // „Frei üben“ je Klasse: Kinder sehen nur Bücher, die ganz oder teilweise freigegeben sind (Lehrkräfte alle)
  const frei = useFrei(role);
  const ready = books.filter((book) => bookReady(book, role));
  const shown = ready.filter((book) => frei.buch(book.grade));
  // Vorwahl: der eigene Jahrgang. Eine eigene Wahl des Kindes bleibt nur, solange sich der eigene Jahrgang nicht ändert
  // (gespeichert als „eigenerJahrgang|gewählt“ – so überlebt kein Rest einer früheren Wahl eines anderen Kindes am selben Gerät).
  const ownBook = [...grades].sort((a, b) => b - a).map((grade) => shown.find((book) => book.grade === bookGradeOf(grade))).find(Boolean);
  const ownId = role === "student" ? ownBook?.id ?? "" : "";
  const [bookId, setBookId] = useState<string>(() => {
    if (!persist) return (ownBook ?? shown[0] ?? books[0] ?? EMPTY_BOOK).id;
    let stored: string | null = null;
    try { stored = localStorage.getItem(BOOK_TAB_KEY); } catch { /* ohne Speicher */ }
    const [storedOwn, chosen] = stored?.includes("|") ? stored.split("|") : [role === "student" ? null : "", stored];
    if (chosen && storedOwn === ownId && shown.some((book) => book.id === chosen)) return chosen;
    return (ownBook ?? shown[0] ?? books[0] ?? EMPTY_BOOK).id;
  });
  if (role === "student" && ready.length > 0 && shown.length === 0) return <p className="calm-note">Deine Lehrkraft hat gerade keine Kapitel zum freien Üben freigegeben.</p>;
  if (shown.length <= 1) return <BookChapters book={shown[0] ?? books[0] ?? EMPTY_BOOK} role={role} progress={progress} />;
  const book = shown.find((item) => item.id === bookId) ?? shown[0];
  const choose = (id: string) => {
    setBookId(id);
    if (persist) try { localStorage.setItem(BOOK_TAB_KEY, `${ownId}|${id}`); } catch { /* ohne Speicher */ }
  };
  return (
    <div className="book-list">
      <div className="seg book-tabs" role="tablist" aria-label="Jahrgang">
        {shown.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={item.id === book.id} className={item.id === book.id ? "on" : ""} onClick={() => choose(item.id)} title={item.id === ownId ? `${item.title}, deine Klasse` : item.title}>
            {bookLabel(item)}{item.id === ownId && <span className="book-own" aria-label="deine Klasse" />}
          </button>
        ))}
      </div>
      <BookChapters book={book} role={role} progress={progress} />
    </div>
  );
}

function BookChapters({ book, role, progress }: { book: Book; role: Role; progress: BlockProgress[] | null }) {
  const niveau = useVisibleNiveau(role);
  const frei = useFrei(role);
  // Jahrgang 12/13: eA-Kapitel für gA-Kinder gar nicht (auch kein „kommt noch“); Lehrkräfte mit Filter „gA“ ebenso
  const [tool] = useToolFilter();
  const toolOn = role === "teacher" && tool !== "all";
  // Entwurfs-Kapitel: für Kinder, die Kindersicht und Lehrkräfte ohne Recht gar nicht da, für Berechtigte mit Abzeichen „Entwurf“
  const chapters = book.chapters.map((chapter) => chapterForDrafts(chapter, role === "teacher")).filter((chapter): chapter is Chapter => !!chapter).filter((chapter) => frei.kapitel(book.grade, chapter.number)).map((chapter) => chapterFor(chapter, niveau)).map((chapter) => (toolOn ? chapterForTool(chapter, tool) : chapter)).filter((chapter) => (niveau !== "gA" && !toolOn) || chapter.sections.length > 0);
  const hasEaContent = book.grade === 12 && book.chapters.some((chapter) => chapter.level === "eA" || chapter.sections.some((section) => section.level === "eA" || section.blocks.some((block) => block.level === "eA")));
  return (
    <>
    {role === "teacher" && <div className="niveau-bar">{hasEaContent && <><NiveauSeg /><span className="muted">Kursniveau: gA blendet Übungen nur für den Leistungskurs aus.</span></>}<ToolFilter /></div>}
    {chapters.length === 0 && <p className="calm-note">Noch keine Übungen. Sobald es {profil.uebungen} gibt, erscheinen sie hier.</p>}
    <div className="chapter-grid">
      {chapters.map((chapter) => {
        const ready = chapterReadyCount(chapter, role);
        const draft = role === "teacher" && chapterIsDraft(chapter);
        const eaAll = chapter.level === "eA";
        const eaPart = !eaAll && chapter.sections.some((section) => section.level === "eA" || section.blocks.some((block) => block.level === "eA"));
        const sum = role === "student" ? tally(countedSections(chapter).flatMap((section) => section.blocks), progress) : null;
        const content = (
          <>
            <span className="chapter-number" aria-hidden="true">{chapter.number}</span>
            <span className="chapter-text">
              <span className="chapter-title"><RichText text={chapter.title} />{eaAll && <EaBadge />}{eaPart && <EaBadge part />}{draft && <EntwurfBadge />}</span>
              {sum && ready
                ? <ChapterMeter practiced={sum.practiced} mastered={sum.mastered} total={sum.total} always />
                : <span className="chapter-sub">{ready ? `${ready} ${ready === 1 ? "Übung" : "Übungen"}` : "kommt noch"}</span>}
            </span>
            {(ready > 0 || role === "teacher") && <ChevronRight className="chapter-chevron" size={22} aria-hidden="true" />}
          </>
        );
        return ready > 0 || role === "teacher"
          ? <a key={chapter.id} className={"chapter-tile" + (ready ? "" : " muted-tile")} href={href.chapter(chapter.id)} aria-label={`Kapitel ${chapter.number}: ${chapter.title}`}>{content}</a>
          : <div key={chapter.id} className="chapter-tile muted-tile" aria-label={`Kapitel ${chapter.number}: ${chapter.title}, kommt noch`}>{content}</div>;
      })}
    </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Kapitel-Seite: Abschnitte als Akkordeon (Kinder: zuletzt geübter Abschnitt offen, Zustand je Kapitel gemerkt)

const OPEN_KEY = (chapterId: string) => `${profil.storage.dot}.kapitel.${chapterId}`;

export function ChapterPage({ chapterId, role, progress, summary }: { chapterId: string; role: Role; progress: BlockProgress[] | null; summary?: ProgressSummary | null }) {
  const niveau = useVisibleNiveau(role);
  const frei = useFrei(role);
  // Entwurfs-Kapitel gibt es für Kinder und Lehrkräfte ohne Recht nicht (wie ein unbekanntes Kapitel)
  const source = ((found) => (found ? chapterForDrafts(found, role === "teacher") : undefined))(chapterById(chapterId));
  // gA: eA-Abschnitte und -Übungen gar nicht zeigen (auch nicht als „kommt noch“)
  const [tool] = useToolFilter();
  const chapter = source ? (role === "teacher" ? chapterForTool(chapterFor(source, niveau), tool) : chapterFor(source, niveau)) : undefined;
  const paused = usePausedList(role === "student" ? { role } : null);
  const sections = !chapter ? [] : role === "teacher" ? chapter.sections : chapter.sections.filter((section) => readyBlocks(section).length > 0);
  const [open, setOpen] = useState<string[] | null>(() => {
    if (!chapter || role === "teacher") return null;
    try { const stored = JSON.parse(localStorage.getItem(OPEN_KEY(chapter.id)) ?? "null"); if (Array.isArray(stored)) return stored.filter((item): item is string => typeof item === "string"); } catch { /* ohne Speicher */ }
    return null;
  });
  // „Frei üben“ je Klasse: Kapitel, das für die Klasse nicht freigegeben ist
  const chapterBook = chapter ? books.find((book) => book.chapters.some((item) => item.id === chapter.id)) : undefined;
  if (chapter && role === "student" && chapterBook && !frei.kapitel(chapterBook.grade, chapter.number)) return <main className="page narrow kid-page"><Breadcrumb items={[{ label: profil.fach, href: href.home() }]} /><p className="calm-note">{FREI_KAPITEL_GESPERRT_TEXT}</p><p><a className="button primary" href={href.home()}>Zur Startseite</a></p></main>;
  if (!chapter || (niveau === "gA" && role === "student" && chapter.sections.length === 0)) return <main className="page narrow"><Breadcrumb items={[{ label: profil.fach, href: href.home() }]} /><p className="calm-note">{chapter ? "Dieses Kapitel gehört nicht zu deinem Kurs." : "Dieses Kapitel gibt es nicht."}</p></main>;
  const hidden = chapter.sections.length - sections.length;
  // Vorgabe: der Abschnitt mit der zuletzt geübten Übung, sonst der erste
  const latest = role === "student" ? sections.map((section) => ({
    id: section.id,
    at: readyBlocks(section).map((block) => progressFor(progress, block.id)?.lastPracticed ?? "").sort().at(-1) ?? "",
  })).sort((a, b) => b.at.localeCompare(a.at))[0] : undefined;
  const openIds = open ?? (latest?.at ? [latest.id] : sections[0] ? [sections[0].id] : []);
  const toggle = (id: string, isOpen: boolean) => {
    const next = isOpen ? [...new Set([...openIds, id])] : openIds.filter((item) => item !== id);
    setOpen(next);
    try { localStorage.setItem(OPEN_KEY(chapter.id), JSON.stringify(next)); } catch { /* ohne Speicher */ }
  };
  const sum = role === "student" ? tally(countedSections(chapter).flatMap((section) => section.blocks), progress) : null;
  return (
    <main className={"page" + (role === "student" ? " kid-page" : "")}>
      <Breadcrumb items={[{ label: profil.fach, href: role === "teacher" ? href.tryout() : href.home() }, { label: `Kapitel ${chapter.number}` }]} />
      <header className="chapter-head">
        <span className="chapter-number large" aria-hidden="true">{chapter.number}</span>
        <span className="chapter-head-text">
          <h1><RichText text={chapter.title} />{chapter.level === "eA" && <EaBadge />}{role === "teacher" && chapterIsDraft(chapter) && <EntwurfBadge />}</h1>
          {sum && <ChapterMeter practiced={sum.practiced} mastered={sum.mastered} total={sum.total} idle={`${sum.total} Übungen · noch nicht geübt`} />}
        </span>
      </header>
      {role === "teacher" && <EntwurfLeiste chapter={chapter} />}
      {role === "teacher" && <div className="niveau-bar"><ToolFilter /></div>}
      {sections.length === 0 && <p className="calm-note">{role === "teacher" && tool !== "all" ? "Keine Übung mit diesem Hilfsmittel in diesem Kapitel." : "Hier kommen bald Übungen."}</p>}
      <div className="section-list">
        {sections.map((section) => (
          <SectionItem
            key={section.id}
            chapter={chapter}
            section={section}
            role={role}
            progress={progress}
            summary={summary}
            open={role === "teacher" ? readyBlocks(section, role).length > 0 : openIds.includes(section.id)}
            onToggle={role === "teacher" ? undefined : (isOpen) => toggle(section.id, isOpen)}
            paused={paused}
          />
        ))}
      </div>
      {hidden > 0 && role === "student" && <p className="muted small-print">Weitere Abschnitte kommen noch.</p>}
      <KapitelKurse kurse={KURSE} kapitelId={chapter.id} freigeben={role === "teacher" ? href.teacherCourses() : undefined} />
      {role === "teacher" && (
        <div className="suggest-line">
          <SuggestButton className="link-button muted" label="Fehlt ein Aufgabentyp? Vorschlagen" preset={{ grade: books.find((book) => book.chapters.some((item) => item.id === chapter.id))?.grade ?? null, chapterId: chapter.id }} />
        </div>
      )}
    </main>
  );
}

function SectionItem({ chapter, section, role, progress, summary, open, onToggle, paused }: { chapter: Chapter; section: Section; role: Role; progress: BlockProgress[] | null; summary?: ProgressSummary | null; open: boolean; onToggle?: (open: boolean) => void; paused?: Map<string, PausedSummary> }) {
  const frei = useFrei(role);
  const grade = books.find((book) => book.chapters.some((item) => item.id === chapter.id))?.grade;
  if (section.knobeln && !frei.knobeln(grade, chapter.number)) {
    return (
      <div className="section-item knobel-zu">
        <div className="section-summary-static">
          <span className="section-number"><Lock size={20} aria-label="gesperrt" /></span>
          <span className="section-title">{section.title}<span className="badge">Extra</span></span>
          <span className="section-count">{KNOBELN_GESPERRT_TEXT}</span>
        </div>
      </div>
    );
  }
  const blocks = role === "teacher" ? section.blocks : readyBlocks(section);
  const ready = readyBlocks(section, role).length;
  const sum = role === "student" ? tally(section.blocks, progress) : null;
  return (
    <details className="section-item" open={open || blocks.some((block) => paused?.has("block:" + block.id)) || undefined} onToggle={(event) => onToggle?.((event.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <span className="section-number">{section.number || (section.knobeln ? <Gamepad2 size={20} aria-label="Knobeln und Spielen" /> : <Compass size={20} aria-label="Extra" />)}</span>
        <span className="section-title">
          {section.number ? section.title : section.title.replace(/^Streifzug:\s*/, "")}
          {section.optional && <span className="badge">Extra</span>}
          {eaSection(chapter, section) && chapter.level !== "eA" && <EaBadge />}
        </span>
        <span className="section-count">
          {sum ? (sum.practiced ? `${sum.practiced} geübt` : `${ready} ${ready === 1 ? "Übung" : "Übungen"}`) : ready ? `${ready} ${ready === 1 ? "Übung" : "Übungen"}` : "kommt noch"}
        </span>
      </summary>
      <ul className="block-list">
        {blocks.map((block) => <BlockRow key={block.id} block={block} ea={block.level === "eA" && !eaSection(chapter, section)} role={role} progress={progressFor(progress, block.id)} last={summary?.last.find((item) => item.blockId === block.id) ?? null} paused={paused?.get("block:" + block.id)} />)}
      </ul>
    </details>
  );
}

function BlockRow({ block, ea = false, role, progress, last, paused }: { block: BlockInfo; /** einzelne eA-Übung in einem gemeinsamen Abschnitt */ ea?: boolean; role: Role; progress: BlockProgress | undefined; last: HistoryRun | null; paused?: PausedSummary }) {
  const ready = role === "teacher" ? isViewable(block.id) : isReady(block.id);
  if (!ready) {
    return (
      <li className="block-row disabled">
        <span className="block-row-main">
          <span className="block-row-title"><RichText text={block.title} />{ea && <EaBadge />}</span>
          <span className="block-stand untouched small">noch keine Aufgaben</span>
        </span>
      </li>
    );
  }
  if (role === "student") {
    // ganze Zeile tippbar → Übungsseite; rechts nur der Stand
    return (
      <li className={"block-row kid-row" + (paused ? " has-resume" : "")}>
        <a className="block-row-main" href={href.block(block.id)}>
          <span className="block-row-title"><ChallengeMark blockId={block.id} /><RichText text={block.title} />{ea && <EaBadge />}<ToolBadge blockId={block.id} /></span>
          {paused && (!progress || progress.attempts === 0)
            ? <span className="block-stand small">angefangen, {paused.open ? `${paused.done} fertig` : `${paused.done} von ${paused.count} fertig`}</span>
            : <StandLine progress={progress} levels={blockLevels(block.id)} last={last} />}
        </a>
        {paused
          ? <ResumeButton paused={paused} className="button primary small block-row-go" short />
          : <ChevronRight size={20} aria-hidden="true" className="kid-row-chevron" />}
      </li>
    );
  }
  return (
    <li className="block-row">
      <a className="block-row-main" href={href.block(block.id)}>
        <span className="block-row-title"><RichText text={block.title} />{ea && <EaBadge />}{isDraftBlockId(block.id) && <EntwurfBadge />}<ToolBadge blockId={block.id} /><ReviewBadge blockId={block.id} levels={blockLevels(block.id)} /></span>
        <span className="block-stand small muted"><span><RichText text={block.description} /></span></span>
      </a>
      <a className="button primary small block-row-go" href={href.practice(block.id)} aria-label={`${block.title}${isWorkshopBlock(block.id) ? " (Werkstatt)" : ""} üben, Stufe wählen`}>Üben</a>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Block-Seite (Übungsseite)

/** Stand-Karte: gemeistert · zuletzt · letzte Runden (gleiche Stufe) · „Darauf achten“ (Fehler in ≥ 2 der letzten 3 Runden) */
function StandCard({ own, history, levels }: { own: BlockProgress | undefined; history: BlockHistory | null; /** Stufen der Übung (nur eine: keine Stufenwörter) */ levels: readonly Level[] }) {
  if (!own || own.attempts === 0) return null;
  const latest = history?.runs[0];
  const same = latest ? history!.runs.filter((run) => run.level === latest.level).slice(0, 5) : [];
  const watch = (history?.mistakes ?? []).filter((item) => item.rounds >= 2).slice(0, 2);
  if (!latest && watch.length === 0) return null;
  return (
    <div className="stand-card kid-stand-card">
      <dl className="stand-rows">
        {latest && <div><dt>Zuletzt</dt><dd>{runText(latest, levels)}</dd></div>}
        {same.length >= 2 && <div><dt>Letzte Runden</dt><dd className="stand-history"><History runs={[...same].reverse()} label={levels.length > 1 ? `deine letzten Runden auf ${LEVEL_LABELS[latest!.level]}` : "deine letzten Runden"} />{levels.length > 1 && <span className="muted small-print">auf {LEVEL_LABELS[latest!.level]}</span>}</dd></div>}
      </dl>
      {watch.length > 0 && (
        <div className="stand-watch">
          <p className="watch-head">Darauf achten</p>
          {watch.map((item) => (
            <p key={item.code} className="watch-item"><span className="fb-tag">{item.tag}</span>{item.rule && <span> {item.rule}</span>}</p>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Übungsseite. Für Kinder gilt „Frei üben“ je Klasse: Ist das Kapitel nicht freigegeben, öffnet die Seite nur, wenn die Übung
 * zugewiesen ist (Server-Abfrage); sonst eine ruhige Meldung. Die Übungsroute (App.tsx) prüft ebenso.
 */
export function BlockPage(props: { blockId: string; role: Role; progress: BlockProgress[] | null; back?: { href: string; label: string } }) {
  const view = <BlockPageView {...props} />;
  if (props.role !== "student") return view;
  return (
    <FreiBlockGate blockId={props.blockId} role="student" blocked={<main className="page narrow kid-page"><Breadcrumb items={[{ label: profil.fach, href: href.home() }]} /><p className="calm-note">{FREI_GESPERRT_TEXT}</p><p><a className="button primary" href={href.home()}>Zur Startseite</a></p></main>}>
      {view}
    </FreiBlockGate>
  );
}

function BlockPageView({ blockId, role, progress, back }: { blockId: string; role: Role; progress: BlockProgress[] | null; /** aus einer Klasse geöffnet („Übung ansehen ›“): steht unter dem Klassenreiter, oben „‹ Fragen“ statt der Brotkrume */ back?: { href: string; label: string } }) {
  /** vom Kind gewählte Stufe (bis dahin: Vorauswahl aus dem Stand) */
  const [picked, setLevel] = useState<Level | null>(null);
  const [count, setCount] = useState<number>(DEFAULT_START_COUNT);
  /** Rundenart „bis ich sicher bin“ gewählt (statt einer Anzahl) */
  const [until, setUntil] = useState(false);
  const [history, setHistory] = useState<BlockHistory | null>(null);
  const paused = usePausedList(role === "student" ? { role } : null).get("block:" + blockId);
  const niveau = useVisibleNiveau(role);
  const own = progressFor(progress, blockId);
  useEffect(() => {
    if (role !== "student" || !own || own.attempts === 0) return;
    api.blockHistory(blockId, 20).then(setHistory).catch(() => setHistory(null));
  }, [role, blockId, own?.attempts]); // eslint-disable-line react-hooks/exhaustive-deps
  const reviewer = useReviewState();
  const pending = useWorkshopPending();
  const failed = useWorkshopFailed();
  const location = locateBlock(blockId);
  // in der Klasse: ohne eigenes <main> (das hat die Klassenseite) und mit Rückweg statt Brotkrume
  const shell = (className: string, children: ReactNode) => (back ? <div className="block-in-class">{children}</div> : <main className={className}>{children}</main>);
  const crumbs = (items: Parameters<typeof Breadcrumb>[0]["items"]) => (back ? <BackLink href={back.href} label={back.label} /> : <Breadcrumb items={items} />);
  // Werkstatt-Übung, die der Server noch nicht geliefert hat: „Lädt …“ statt „gibt es nicht“
  if (!location && pending) return <div className="center-screen"><WorkshopLoading /></div>;
  // Laden gescheitert (Server nicht erreichbar): nicht „gibt es nicht“ behaupten; der Neuversuch läuft auch von selbst
  if (!location && failed) return shell("page narrow", <>{crumbs([{ label: profil.fach, href: href.home() }])}<ErrorBox message="Die Übung konnte nicht geladen werden." onRetry={() => void reloadWorkshopBlocks()} /></>);
  // Entwurf: für Kinder, die Kindersicht und Lehrkräfte ohne Recht wie eine unbekannte Übung
  if (!location || (isDraftBlockId(blockId) && !(role === "teacher" && draftsVisible()))) return shell("page narrow", <>{crumbs([{ label: profil.fach, href: href.home() }])}<p className="calm-note">Diese Übung ist gerade nicht verfügbar.</p></>);
  const { book, chapter, section, block } = location;
  const spiel = spielZuBlock(blockId);
  if (spiel) {
    return shell("page" + (role === "student" ? " kid-page" : ""), (
      <>
        {crumbs([
          { label: profil.fach, href: role === "teacher" ? href.tryout() : href.home() },
          { label: `Kapitel ${chapter.number}`, href: href.chapter(chapter.id) },
          { label: sectionLabel(section), href: href.chapter(chapter.id) },
        ])}
        <div className="spiel-seite">
          <h1 className="block-title"><RichText text={block.title} /></h1>
          <p className="block-description"><RichText text={block.description} /></p>
          <SpielBereich spiel={spiel} angemeldet />
        </div>
      </>
    ));
  }
  if (role === "student" && location.eaOnly && niveau === "gA") return <main className="page narrow kid-page"><Breadcrumb items={[{ label: profil.fach, href: href.home() }]} /><p className="calm-note">Diese Übung gehört nicht zu deinem Kurs.</p></main>;
  const ready = role === "teacher" ? isViewable(blockId) : isReady(blockId);
  const raetsel = istRaetsel(blockId);
  const levels = blockLevels(blockId);
  // Vorschlag: die niedrigste noch nicht sichere Stufe (Lernstand-Regel); ganz neu: die leichteste
  const level = picked ?? (role === "student" ? recommendedLevel(blockId, own) : preselectLevel(blockId, own));
  return shell("page narrow" + (role === "student" ? " kid-page" : ""), (
    <>
      {crumbs([
        { label: profil.fach, href: role === "teacher" ? href.tryout() : href.home() },
        { label: `Kapitel ${chapter.number}`, href: href.chapter(chapter.id) },
        { label: sectionLabel(section), href: href.chapter(chapter.id) },
      ])}
      <h1 className="block-title"><RichText text={block.title} />{location.eaOnly && <EaBadge />}<ToolBadge blockId={blockId} />{role === "teacher" && isDraftBlockId(blockId) && <EntwurfBadge />}{role === "teacher" && <ReviewBadge blockId={blockId} levels={levels} />}</h1>
      {role === "teacher" && <EntwurfLeiste chapter={chapter} block={block} />}
      <p className="block-description"><RichText text={block.description} /></p>
      {role === "student" && <StandCard own={own} history={history} levels={levels} />}
      {ready ? (
        <>
          {paused && (
            <div className="paused-box">
              <p className="paused-line"><Pause size={18} aria-hidden="true" /> Angefangen: {paused.open ? `${paused.done} fertig` : `${paused.done} von ${paused.count} fertig`}</p>
              <ResumeButton paused={paused} className="button primary big practice-button" />
            </div>
          )}
          <LevelChoice blockId={blockId} value={level} onChange={setLevel} mastered={sureTop(own) as Level | 0} label={paused ? "Neue Runde: wie schwer?" : "Wie schwer?"} />
          {role === "student" && <GoalBarFor blockId={blockId} progress={own} />}
          {role === "student" && !raetsel && <div className="example-row"><ExampleOpener blockId={blockId} level={level} /></div>}
          {role === "student" ? (
            <div className={"start-row" + (paused ? "" : " sticky-start")}>
              {raetsel ? <span className="start-count muted">Ein Rätsel. Du darfst so oft probieren, wie du willst.</span> : <span className="start-count"><span className="start-count-label">Wie viele Aufgaben?</span><CountSeg counts={CHILD_COUNTS} value={count} onChange={(n) => { setCount(n); setUntil(false); }} open={untilSureOfferedFor(blockId, own) ? { label: UNTIL_SURE_LABEL, on: until, onPick: () => setUntil(true) } : undefined} /></span>}
              {(() => {
                const go = until && untilSureOfferedFor(blockId, own) ? href.practiceUntilSure(blockId, level) : href.practice(blockId, level, count);
                return paused
                  ? <NewRoundLink paused={paused} href={go} />
                  : <a className="button primary big practice-button" href={go}>Üben <ChevronRight size={22} aria-hidden="true" /></a>;
              })()}
            </div>
          ) : (
            <div className="topic-start">
              <a className="button primary big practice-button" href={href.practice(blockId, level)}>Üben</a>
              <p className="muted small-print">{raetsel ? <>Ein Rätsel auf Stufe {LEVEL_LABELS[level]}. Danach bietet die App noch eines an.</> : <>{DEFAULT_COUNT} Aufgaben auf Stufe {LEVEL_LABELS[level]}. Bei guten oder schlechten Ergebnissen fragt die App, ob schwerer oder leichter geübt werden soll.</>}</p>
            </div>
          )}
          {role === "teacher" && (
            <section className="section" aria-labelledby="preview-heading">
              <h2 id="preview-heading" className="preview-heading">Beispielaufgaben{reviewer.admin && <a className="button secondary small review-open" href={href.teacherReview(blockId, level)}><ClipboardCheck size={16} aria-hidden="true" /> Aufgaben prüfen</a>}</h2>
              <div className="preview-card"><TaskPreview key={level} blockId={blockId} initialLevel={level} showHeader={false} /></div>
            </section>
          )}
        </>
      ) : (
        <>
          <p className="calm-note">Für diese Übung gibt es noch keine Aufgaben.</p>
          <section className="section">
            <h2>Stufen</h2>
            <ul className="level-info">
              {levels.filter((item) => block.levels[item]).map((item) => (
                <li key={item}><strong>{LEVEL_LABELS[item]}:</strong> <RichText text={block.levels[item]} /></li>
              ))}
            </ul>
          </section>
        </>
      )}
      {role === "teacher" && (
        <div className="suggest-line">
          <SuggestButton className="link-button muted" label="Fehlt ein Aufgabentyp? Vorschlagen" preset={{ grade: book.grade ?? null, chapterId: chapter.id, sectionId: section.id }} fromBlockId={blockId} />
        </div>
      )}
    </>
  ));
}
