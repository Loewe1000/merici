// Lehrkraft-Ansicht: Kopfzeile mit Avatar-Menü und die Klassenseite mit den Reitern „Überblick“ (ClassOverview.tsx), „Aufgaben“ (alles, was die
// Klasse bekommen hat, einmal je Ding: offene Hausaufgaben mit „fehlt: …“, frei zum Üben, vorbei), „Lernstand“
// (packages/kern/src/ui/lernstand/LernstandTab.tsx, Fachteil in lernstand.app.tsx) und „Einstellungen“ (Unterrichtsstunden, Klassenliste, teilen, Betreuung).
import { AbmeldenEintraege, type Abmelder } from "@schule/kern/src/ui/AbmeldenEintraege";
import { useUebersichtVerfuegbar } from "@schule/kern/src/ui/uebersicht/UebersichtSeite";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Award, CalendarDays, Check, Eye, Hammer, ChevronRight, ClipboardCheck, EyeOff, GraduationCap, Inbox, LayoutDashboard, Settings, Layers, ListChecks, ListOrdered, MessageCircleQuestion, MoreHorizontal, Pencil, Send, Share2, SlidersHorizontal, Sparkles, Target, Trash2, Undo2, TriangleAlert, Upload, Users, ClipboardList, Trophy, Bell, BookOpen, KeyRound, UserRound, LayoutGrid } from "lucide-react";
import { MailSettingsDialog } from "@schule/kern/src/ui/MailSettings";
import { LoginCodesDialog } from "@schule/kern/src/ui/LoginCodes";
import { startUrl } from "@schule/kern/src/shared/start";
import { ClassCodesLink } from "@schule/kern/src/ui/ClassCodesLink";
import { LEVEL_LABELS, locateBlock } from "../content";
import { hasLevels } from "./LevelChoice";
import type { Assignment, ClassAccess, ClassGroupSummary, ClassInfo, ClassProgress, ClassSharing, PausedBy, StudentInfo, User } from "../shared/api-types";
import { AccessBadge, accessError, DeleteClassDialog, NoAccessPage, SharingDialog, TransferDialog, useSharing } from "@schule/kern/src/ui/ClassAccess";
import { api, errorMessage, kontoSitzungAktiv, kontoUebersichtAktiv } from "../api";
import { examApi } from "../api-exam";
import type { Exam } from "../shared/exam-types";
import { punkteText, STATE_LABEL } from "./exam/TeacherExamData";
import "./exam/teacher-exam.css";
import { CLASSES_CHANGED, ConfirmDialog, daysUntil, Dialog, ErrorBox, formatClassName, Loading, Logo, aufgaben, planGoneNote, todayIso } from "@schule/kern/src/ui/common";
import { shortNames } from "@schule/kern/src/shared/names";
import { blockTitle, sectionLabel } from "./Book";
import { href, navigate, type ChapterFilter, type ClassTab, type HistoryRef, type KidListFilter, type LernstandSub, type Route, type StudentFrom, type StudentTab } from "./router";
import { useNewReportCount } from "./TeacherReports";
import { PadSettingsDialog } from "./PadSettings";
import { assignService, shortDue } from "@schule/kern/src/ui/assign/service";
import { takeFresh } from "@schule/kern/src/ui/assign/useDistribute";
import { AdminBanner } from "@schule/kern/src/ui/AdminAccess";
import { TeacherQuestionsPage, useQuestionCounts } from "@schule/kern/src/ui/TeacherQuestions";
import { PraiseOverview } from "@schule/kern/src/ui/PraiseOverview";
import { useMyUnread } from "@schule/kern/src/ui/Tickets";
import { RemovedStudents } from "@schule/kern/src/ui/lernstand/LeaveClass";
import { KidPicker, KidsBadge, kidsText } from "@schule/kern/src/ui/assign/KidPicker";
import { LernstandTab } from "@schule/kern/src/ui/lernstand/LernstandTab";
import { ClassOverview, OverviewSkeleton } from "./ClassOverview";
import { ClassPageSkeleton } from "@schule/kern/src/ui/ClassPageSkeleton";
import { GroupListSkeleton, ListSkeleton } from "@schule/kern/src/ui/Skeleton";
import { CLASS_TAB_LABEL } from "@schule/kern/src/ui/classBack";
import { BEGRIFF } from "@schule/kern/src/shared/begriffe";

/** Überschrift des Platzhalters je Unterreiter des Lernstands */
const LS_SKELETON_TITLE: Partial<Record<LernstandSub, string>> = { kapitel: "Kapitel", kinder: "Schüler:innen", fehler: "Häufige Fehler", kurse: "Kurse" } as Partial<Record<LernstandSub, string>>;
/** Kapitelseite und Seite einer Schüler:in im Lernstand, wie sie aus der Adresse kommen */
type LernstandChapterPage = { key: string; filter: ChapterFilter; history?: HistoryRef; block?: string };
type LernstandStudent = { id: string; tab: StudentTab; show?: Exclude<KidListFilter, "alle">; from?: StudentFrom; history?: string };
import { ItemOverviewPage } from "@schule/kern/src/ui/ItemOverview";
import { AssignmentPage } from "@schule/kern/src/ui/AssignmentPage";
import { HomeworkErrors } from "@schule/luecken/src/ui/lernstand/HomeworkErrors";
import { wdm } from "@schule/kern/src/ui/lernstand/parts";
import { KidSearch } from "@schule/kern/src/ui/KidSearch";
import { Empty, FreeTag, Hint, HomeworkTag, MenuGroup, MenuItem, Meter, PageHead, Pop, Tabs } from "@schule/kern/src/ui/layout";
import { guessLessonDays, lessonDaysLong, lessonDaysText, SCHOOL_WEEKDAYS, WEEKDAY_SHORT } from "@schule/kern/src/shared/schedule";
import { hasNiveau } from "@schule/kern/src/shared/grades";
import { Select } from "@schule/kern/src/ui/Select";
import { CheckChips, Segment } from "@schule/kern/src/ui/controls";
import { CourseHomeworkSection } from "@schule/kurse/src/ui/teacher-course/CourseHomeworkSection";
import { ChallengePrefs } from "@schule/kern/src/ui/challenge/TeacherChallengePrefs";
import { FreiUebenEinstellung, KnobelnEinstellung } from "@schule/kern/src/ui/FreiUebenEinstellung";
import { DueDialog } from "@schule/kern/src/ui/DueDialog";
import { profil } from "@schule/kern/src/shared/profil";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { BuildStamp } from "@schule/kern/src/ui/BuildStamp";
import { KlasseInAllenFaechern } from "@schule/kern/src/ui/verwaltung/KlasseInAllenFaechern";

export function useClasses() {
  const [classes, setClasses] = useState<ClassInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setClasses(await api.classes()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const reload = () => { void api.classes().then(setClasses).catch(() => { /* bleibt beim alten Stand */ }); };
    window.addEventListener(CLASSES_CHANGED, reload);
    return () => window.removeEventListener(CLASSES_CHANGED, reload);
  }, []);
  return { classes, error, reload: load, setClasses };
}

/** Titel einer Zuweisung (Block oder Aufgabenserie) */
export const assignmentLabel = (item: Pick<Assignment, "title" | "blockId">) => item.title || (item.blockId ? blockTitle(item.blockId) : "Aufgabenserie");

const byName = (a: StudentInfo, b: StudentInfo) => a.name.localeCompare(b.name, "de");

/** Hausaufgabe aus mehreren Teilen: je Kind erledigte Teile */
function GroupResults({ group, students, onClose }: { group: ClassGroupSummary; students: StudentInfo[]; onClose: () => void }) {
  const doneOf = (id: string) => group.partsDone[id] ?? 0;
  const sorted = [...students].sort((a, b) => doneOf(b.id) - doneOf(a.id) || byName(a, b));
  const short = shortNames(students);
  return (
    <Dialog title={`Stand: ${group.title}`} subtitle={`${group.doneBy.length} von ${students.length} ganz erledigt · ${group.partCount} ${group.kind === "plan" ? "Teile" : "Übungen"}`} onClose={onClose} wide>
      <ul className="result-students">
        {sorted.map((student) => {
          const done = doneOf(student.id);
          const all = done >= group.partCount;
          return (
            <li key={student.id}>
              <span className="result-student static">
                <span className="result-name" title={student.name}>{short.get(student.id) ?? student.name}</span>
                <span className={"tag " + (all ? "free" : "neutral")}>{all ? <><Check size={14} strokeWidth={3} aria-hidden="true" /> erledigt</> : `${done} von ${group.partCount} ${group.kind === "plan" ? "Einträgen" : "Übungen"}`}</span>
                {!all && group.pausedBy?.[student.id] && <span className="tag paused-tag">{startedText(group.pausedBy[student.id])}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

const startedText = (paused: PausedBy) => `angefangen ${wdm(new Date(paused.since).toLocaleDateString("sv-SE"))}${paused.what ? `, bei ${paused.what}` : ""}, ${paused.done} von ${paused.count}`;

// ---------------------------------------------------------------------------
// Kopfzeile

type TeacherArea = "home" | "classes" | "assign" | "challenges" | "workshop" | "admin" | null;

function areaOf(route: Route): TeacherArea {
  switch (route.name) {
    case "home": return "home";
    case "teacherClass": case "teacherClasses": case "teacherPlanOverview": case "teacherSeriesOverview": case "teacherHomework": case "teacherStudent": case "teacherTalkSheet": return "classes";
    case "teacherExam": case "teacherExamReview": return "classes";
    // „Aufgaben“ mit den Reitern Kapitel & Übungen, Aufgabenserien, Trainingspläne (samt Editoren); aus einer Klasse heraus bleibt „Klassen“ markiert
    case "teacherAssign": case "teacherCourses": case "teacherWorksheets": case "teacherTests": case "teacherSheets": return route.classId ? "classes" : "assign";
    case "teacherWorksheet": case "teacherSheet": return route.back ? "classes" : "assign";
    // früher „Selbst ausprobieren“ (Buch wie bei Kindern); jetzt direkt an den Karten unter „Aufgaben“
    case "tryout": case "chapter": return "assign";
    case "block": return route.back ? "classes" : "assign";
    case "teacherChallenges": return route.back ? "classes" : "challenges";
    case "teacherChallenge": case "teacherDuel": return route.back ? "classes" : "challenges";
    case "teacherAdmin": return "admin";
    case "teacherWorkshop": return "workshop";
    case "teacherTextFixes": return "workshop";
    case "teacherQuestions": case "redirect": return "classes";
    default: return null;
  }
}

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
};

/** Kopfzeile der Lehrkraft (eine Zeile): Start · Klassen · Aufgaben, rechts das Avatar-Menü („Ausprobieren“ steht an den Übungskarten) */
export function TeacherHeader({ user, route, onLogout }: { user: User; route: Route; onLogout: Abmelder }) {
  const alleFaecher = useUebersichtVerfuegbar(); // Menüeintrag „Alle Fächer“: nur mit Konto-Sitzung, Übersicht an und etwas zu zeigen
  const area = areaOf(route);
  const newReports = useNewReportCount(!!user.isAdmin, route.name);
  const myUnread = useMyUnread(route.name);
  const [padSettings, setPadSettings] = useState(false);
  const [mailSettings, setMailSettings] = useState(false);
  const link = (target: TeacherArea, label: string, url: string) => (
    <a className={"nav-link" + (area === target ? " active" : "")} href={url} aria-current={area === target ? "page" : undefined}>{label}</a>
  );
  const canReview = !!user.rights?.includes("review");
  // Aufgaben-Werkstatt: Admins und Lehrkräfte mit Autor-, Moderations- oder Themen-Recht
  const canWorkshop = !!user.isAdmin || !!user.rights?.some((right) => right === "author" || right === "moderator" || right === "topics");
  const role = ["Lehrkraft", user.isAdmin ? "Admin" : null, !user.isAdmin && canReview ? "Prüfung" : null, user.mcp ? "MCP" : null].filter(Boolean).join(" · ");
  return (
    <header className="topbar teacher-bar">
      <a className="topbar-home" href="#/" aria-label={BEGRIFF.start}><Logo /></a>
      <nav className="teacher-nav" aria-label="Bereiche">
        {link("home", BEGRIFF.start, href.home())}
        {link("classes", "Klassen", href.teacherClasses())}
        {link("assign", "Aufgaben", href.teacherAssign())}
        <a className={"nav-link nav-challenges" + (area === "challenges" ? " active" : "")} href={href.teacherChallenges()} aria-current={area === "challenges" ? "page" : undefined}>Challenges</a>
        {canWorkshop && <a className={"nav-link nav-workshop" + (area === "workshop" ? " active" : "")} href={href.teacherWorkshop()} aria-current={area === "workshop" ? "page" : undefined}>Werkstatt</a>}
        {/* „Alle Fächer“ gehört zu keinem Fach: auf der Seite selbst ein eigener, aktiver Reiter, damit die Kopfleiste nicht „Start“ meint */}
        {route.name === "alleFaecher" && <a className="nav-link nav-alle-faecher active" href={href.alleFaecher()} aria-current="page">Alle Fächer</a>}
      </nav>
      <div className="topbar-right">
        <Pop
          label={`${user.name}: Menü${newReports ? `, ${newReports} ${newReports === 1 ? "neue Rückmeldung" : "neue Rückmeldungen"}` : ""}${myUnread ? `, ${myUnread} ${myUnread === 1 ? "neue Antwort" : "neue Antworten"} auf deine Nachrichten` : ""}`}
          className="user-menu"
          button={<span className={"avatar" + (area === "admin" || route.name === "teacherTours" || route.name === "teacherHandbook" || route.name === "alleFaecher" || route.name === "myKonto" ? " active" : "")}>{initials(user.name)}{(!!newReports || !!myUnread) && <i className="nav-dot" aria-hidden="true" />}</span>}
        >
          {(close) => (
            <>
              <div className="user-menu-head">
                <strong>{user.name}</strong>
                <span className="muted small-print">{role}</span>
              </div>
              <MenuGroup label="Einstellungen">
                <MenuItem icon={<Settings size={18} />} label={BEGRIFF.tastenfeldAnzeige} onClick={() => { close(); setPadSettings(true); }} />
                <MenuItem icon={<Bell size={18} />} label="Mitteilungen und E-Mails" onClick={() => { close(); setMailSettings(true); }} />
                {kontoSitzungAktiv() && <MenuItem icon={<UserRound size={18} />} label="Mein Konto" href={href.myKonto()} onClick={close} active={route.name === "myKonto"} />}
              </MenuGroup>
              <MenuGroup label="Klassen">
                {(alleFaecher || route.name === "alleFaecher") && <MenuItem icon={<Layers size={18} />} label="Klassen über alle Fächer" href={href.alleFaecher()} onClick={close} active={route.name === "alleFaecher"} />}
                {kontoSitzungAktiv() && kontoUebersichtAktiv() && <MenuItem icon={<Users size={18} />} label="Klassenleitung" href={href.myKonto()} onClick={close} />}
              </MenuGroup>
              <MenuGroup label="Hilfe">
                <MenuItem icon={<BookOpen size={18} />} label="Handbuch" href={href.teacherHandbook()} onClick={close} />
                <MenuItem icon={<Sparkles size={18} />} label="Touren" href={href.teacherTours()} onClick={close} />
                <MenuItem icon={<Inbox size={18} />} label={BEGRIFF.meineNachrichten} href={href.myFeedback()} onClick={close} count={myUnread} />
              </MenuGroup>
              <MenuGroup label="Bereiche" narrowOnly>
                <MenuItem icon={<Trophy size={18} />} label="Challenges" href={href.teacherChallenges()} onClick={close} narrowOnly />
                {canWorkshop && <MenuItem icon={<Hammer size={18} />} label="Werkstatt" href={href.teacherWorkshop()} onClick={close} narrowOnly />}
              </MenuGroup>
              <MenuGroup label="Schule">
                {(user.isAdmin || user.mcp || canReview) && <MenuItem icon={<SlidersHorizontal size={18} />} label="Verwaltung" href={href.teacherAdmin()} onClick={close} count={user.isAdmin ? newReports : undefined} />}
              </MenuGroup>
              <hr className="menu-sep" />
              <MenuItem icon={<LayoutGrid size={18} />} label="Fach wechseln" href={startUrl()} onClick={close} />
              <AbmeldenEintraege onLogout={onLogout} close={close} lehrkraft />
              <BuildStamp />
            </>
          )}
        </Pop>
      </div>
      {padSettings && <PadSettingsDialog title={BEGRIFF.tastenfeldAnzeige} workshop={canWorkshop} onClose={() => setPadSettings(false)} />}
      {mailSettings && <MailSettingsDialog student={false} onClose={() => setMailSettings(false)} />}
    </header>
  );
}

export function NewClassDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (item: ClassInfo) => void }) {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("5");
  const [level, setLevel] = useState<"" | "gA" | "eA">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) { setError("Bitte gib einen Namen ein, z. B. „5a“."); return; }
    setBusy(true);
    setError(null);
    try {
      onCreated(await api.createClass({ name: name.trim(), grade: grade ? Number(grade) : null, ...(hasNiveau(Number(grade)) && level ? { level } : {}) }));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  return (
    <Dialog title="Klasse anlegen" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label className="field">
          <span>Name</span>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="z. B. 5a" autoFocus />
        </label>
        <label className="field">
          <span>Jahrgang</span>
          <Select wide value={grade} onChange={setGrade} options={[{ value: "", label: "–" }, ...[5, 6, 7, 8, 9, 10, 11, 12, 13].map((value) => ({ value: String(value), label: String(value) }))]} />
        </label>
        {hasNiveau(Number(grade)) && (
          <div className="field">
            <span id="new-class-level">Kursniveau</span>
            <Segment<"" | "gA" | "eA">
              wide
              aria-labelledby="new-class-level"
              value={level}
              onChange={setLevel}
              options={[{ value: "", label: "Noch offen" }, { value: "gA", label: "Grundkurs (gA)" }, { value: "eA", label: "Leistungskurs (eA)" }]}
            />
          </div>
        )}
        {error && <ErrorBox message={error} />}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={busy}>{busy ? "Wird angelegt …" : "Anlegen"}</button>
        </div>
      </form>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Klassenseite

/** Klassenseite: ohne Zugriff nur die Info (keine Daten), sonst Aufgaben, Lernstand und Einstellungen */
export type ClassTask = { kind: "assignment" | "plan" | "series"; id: string };

export function ClassView({ classId, tab, sub, world, show, kapitel, errorBlocks, chapterPage, toFocus, lsOpen, student, task, kidFilter, inner, innerWide, classes, onClassChanged, onClassRemoved }: {
  classId: string;
  tab: ClassTab;
  /** Seite unter einem Reiter, die nicht zur Klassenseite selbst gehört (Test, Nachkorrektur, Übung ansehen): Klassenkopf und Reiter bleiben */
  inner?: ReactNode;
  /** innere Seite braucht die volle Breite (Tabelle der Nachkorrektur) */
  innerWide?: boolean;
  /** Lernstand › Kurse: gewählter Kurs */
  world?: string;
  sub?: LernstandSub;
  /** Schülerliste im Lernstand: gesetzter Filter aus der Adresse */
  show?: KidListFilter;
  /** Lernstand › Schüler:innen: Kapitelwahl aus der Adresse („alle“ oder ein Kapitelschlüssel) */
  kapitel?: string;
  /** Häufige Fehler: nur diese Übungen (aus der Adresse) */
  errorBlocks?: string[];
  /** Kapitelseite im Lernstand (aus der Adresse) */
  chapterPage?: LernstandChapterPage;
  /** alte Adresse „Raster“: weiter zur Kapitelseite des Kapitels im Blick */
  toFocus?: boolean;
  /** Lernstand: offenes Fenster bzw. offener Eintrag aus der Adresse */
  lsOpen?: { problem?: string; error?: string };
  /** Reiter Fragen/Lob: nur dieses Kind */
  kidFilter?: string;
  /** Seite eines Kindes im Reiter Lernstand (Unter-Reiter „Kinder“) */
  student?: LernstandStudent;
  /** Detailseite im Reiter „Verteilt“: Hausaufgabe/Freigabe, Trainingsplan oder Aufgabenserie */
  task?: ClassTask;
  classes: ClassInfo[] | null;
  onClassChanged: (item: ClassInfo) => void;
  onClassRemoved: (classId: string) => void;
}) {
  // Klassenliste lädt noch: Kopf und Reiter als Platzhalter, im Überblick auch dessen Karten (nicht leer)
  if (!classes) return <ClassPageSkeleton wide={tab === "uebersicht" || tab === "aufgaben" || (tab === "lernstand" && !student)}>{tab === "uebersicht" && !inner ? <OverviewSkeleton /> : <Loading />}</ClassPageSkeleton>;
  const info = classes.find((item) => item.id === classId);
  if (info && info.access === "none" && !info.adminAccess) return <NoAccessPage item={info} onChanged={onClassChanged} />;
  return <ClassDetail classId={classId} tab={tab} sub={sub} world={world} show={show} kapitel={kapitel} errorBlocks={errorBlocks} chapterPage={chapterPage} toFocus={toFocus} lsOpen={lsOpen} kidFilter={kidFilter} student={student} task={task} inner={inner} innerWide={innerWide} classes={classes} access={info?.adminAccess ? "admin" : info?.access ?? "owner"} onClassChanged={onClassChanged} onClassRemoved={onClassRemoved} />;
}

/** Klassendaten je Klasse, solange die Seite offen ist (nur für den ersten Moment nach einem Seitenwechsel; neu geladen wird immer) */
const classProgressCache = new Map<string, ClassProgress>();

function ClassDetail({ classId, tab, sub, world, show, kapitel, errorBlocks, chapterPage, toFocus, lsOpen, student, task, kidFilter, inner, innerWide, classes, access: accessProp, onClassChanged, onClassRemoved }: {
  classId: string;
  tab: ClassTab;
  inner?: ReactNode;
  innerWide?: boolean;
  /** Lernstand › Kurse: gewählter Kurs */
  world?: string;
  sub?: LernstandSub;
  show?: KidListFilter;
  /** Lernstand › Schüler:innen: Kapitelwahl aus der Adresse („alle“ oder ein Kapitelschlüssel) */
  kapitel?: string;
  /** Häufige Fehler: nur diese Übungen (aus der Adresse) */
  errorBlocks?: string[];
  chapterPage?: LernstandChapterPage;
  toFocus?: boolean;
  /** Lernstand: offenes Fenster bzw. offener Eintrag aus der Adresse */
  lsOpen?: { problem?: string; error?: string };
  kidFilter?: string;
  student?: LernstandStudent;
  task?: ClassTask;
  classes: ClassInfo[];
  access: ClassAccess;
  onClassChanged: (item: ClassInfo) => void;
  onClassRemoved: (classId: string) => void;
}) {
  // zuletzt geladene Klassendaten (Seitenwechsel innerhalb der Klasse, z. B. vom Gesprächsbogen zurück): Kopf mit Zählern sofort, ohne Springen
  const [data, setData] = useState<ClassProgress | null>(() => classProgressCache.get(classId) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "roster" | "share">(null);
  /** nach „Klasse teilen“: Einstellungen neu laden („Geteilt mit“) */
  const [sharingVersion, setSharingVersion] = useState(0);

  const load = useCallback(async () => {
    setError(null);
    try { const next = await api.classProgress(classId, todayIso()); classProgressCache.set(classId, next); setData(next); return next; } catch (err) { setError(accessError(err)); return null; }
  }, [classId]);
  useEffect(() => { setData(classProgressCache.get(classId) ?? null); setNotice(null); void load(); }, [load, classId]);

  const classInfo = classes.find((item) => item.id === classId) ?? data?.classInfo ?? null;
  // Admin in einer fremden Klasse (nicht in der eigenen Liste): Zugriff kommt erst mit den Klassendaten
  const access: ClassAccess = classInfo ? (classInfo.adminAccess ? "admin" : classInfo.access) : accessProp;
  const canEdit = access === "owner" || access === "shared-edit" || access === "admin";
  const isOwner = access === "owner";
  const questions = useQuestionCounts(classId)?.byClass.find((item) => item.classId === classId);
  const studentCount = data?.students.length ?? classInfo?.studentCount ?? 0;
  const lessonDays = classInfo?.lessonDays ?? [];
  const tasks = useMemo(() => (data ? countTasks(data) : null), [data]);

  async function hide() {
    if (!classInfo) return;
    try { onClassChanged(await api.setClassHidden(classInfo.id, true)); navigate(href.teacherClasses()); } catch (err) { setError(errorMessage(err)); }
  }
  /** Klasse abgegeben/übergeben: zurück zur Liste */
  const changed = (item: ClassInfo) => { onClassChanged(item); if (item.access === "none") navigate(href.teacherClasses()); };

  const meta = classInfo && (
    <>
      <span><Users size={15} aria-hidden="true" /> {studentCount} Schüler:innen</span>
      {lessonDays.length > 0 && <span><CalendarDays size={15} aria-hidden="true" /> {profil.fach} {lessonDaysText(lessonDays)}</span>}
      {classInfo.source === "iserv" && <span>aus IServ</span>}
      {classInfo.source === "demo" && <span className="tag neutral">Beispieldaten</span>}
      {!isOwner && <span className="access-line"><AccessBadge access={access} />{classInfo.ownerName ? (access === "admin" ? ` Lehrkraft: ${classInfo.ownerName}` : ` geteilt von ${classInfo.ownerName}`) : ""}</span>}
      <KlasseInAllenFaechern klasseId={classInfo.id} />
    </>
  );
  // Teilen, Klassenliste, Unterrichtsstunden und Ausblenden stehen im Reiter „Einstellungen“
  // auf allen Seiten der Klasse gleich (Kopf springt beim Wechsel der Reiter nicht)
  // „So sieht es ein Kind“: Vorschau der Startseite eines neutralen Beispielkindes dieser Klasse (nur lesen)
  const actions = (
    <>
      {data && <KidSearch key={classId} classId={classId} students={data.students} />}
      <a className="button secondary" href={href.teacherClassPreview(classId)} aria-label="So sieht es ein Kind" title="So sieht es ein Kind"><Eye size={18} aria-hidden="true" /> <span className="kind-ansicht-text">So sieht es ein Kind</span></a>
      {canEdit && <a className="button primary" href={href.teacherAssign(classId)}><Send size={18} aria-hidden="true" /> {BEGRIFF.verteilen}</a>}
    </>
  );
  const className = classInfo ? formatClassName(classInfo.name) : null;
  // eine Navigationszeile: Überblick · Verteilt · Lernstand │ Fragen · Lob · Einstellungen
  const navCurrent = tab;

  return (
    <main className={"page teacher-page" + ((tab === "uebersicht" || tab === "aufgaben" || (tab === "lernstand" && !student)) && (!inner || innerWide) ? " page--wide" : "")}>
      <PageHead
        title={className ? (tab === "uebersicht" ? className : <a className="class-title-link" href={href.teacherClass(classId)}>{className}</a>) : "Klasse"}
        meta={meta}
        actions={actions}
        help={tab === "lob" ? { id: "lob", label: "Tour: Lob schicken" } : tab === "lernstand" && student ? { id: "kind", label: "Tour: Eine Schüler:in genauer ansehen" } : tab === "lernstand" || tab === "uebersicht" ? { id: "lernstand", label: "Tour: Die Klasse im Blick" } : tab === "einstellungen" ? { id: "klasse", label: "Tour: Klasse einrichten" } : { id: "hausaufgaben", label: "Tour: Hausaufgabe verteilen" }}
        tabs={(
          <Tabs
            label="Bereiche der Klasse"
            current={navCurrent}
            className="class-nav"
            items={[
              { id: "uebersicht", label: CLASS_TAB_LABEL.uebersicht, icon: <LayoutDashboard size={18} aria-hidden="true" />, href: href.teacherClass(classId) },
              { id: "aufgaben", label: CLASS_TAB_LABEL.aufgaben, icon: <ClipboardCheck size={18} aria-hidden="true" />, href: href.teacherClass(classId, "aufgaben"), count: tasks, countTitle: tasks ? (tasks === 1 ? "1 offene Hausaufgabe" : `${tasks} offene Hausaufgaben und Pläne`) : undefined },
              // Kapitel (mit Kapitelseite), Schüler:innen und Häufige Fehler sind Unterreiter des Lernstands (LernstandTab); der Reiter öffnet immer die Kapitel
              { id: "lernstand", label: CLASS_TAB_LABEL.lernstand, icon: <GraduationCap size={18} aria-hidden="true" />, href: href.lernstand(classId) },
              { id: "fragen", label: CLASS_TAB_LABEL.fragen, icon: <MessageCircleQuestion size={18} aria-hidden="true" />, href: href.teacherQuestions(classId), count: questions?.newCount ?? null, sep: true },
              { id: "lob", label: CLASS_TAB_LABEL.lob, icon: <Award size={18} aria-hidden="true" />, href: href.teacherClass(classId, "lob") },
              { id: "einstellungen", label: CLASS_TAB_LABEL.einstellungen, short: "", icon: <SlidersHorizontal size={18} aria-hidden="true" />, href: href.teacherClass(classId, "einstellungen") },
            ]}
          />
        )}
      />

      {access === "admin" && <AdminBanner />}
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {notice && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> {notice}</p>}
      {/* Platzhalter in der Form der Seite (wie auf der Startseite), bis die Klassendaten da sind */}
      {!data && !error && !inner && (tab === "uebersicht" ? <OverviewSkeleton /> : tab === "lernstand" ? <ListSkeleton title={student ? "Schüler:in" : LS_SKELETON_TITLE[sub ?? "kapitel"] ?? "Lernstand"} /> : tab === "aufgaben" && !task ? <GroupListSkeleton /> : <Loading />)}
      {inner}

      {!inner && data && classInfo && tab === "uebersicht" && <ClassOverview classId={classId} classes={classes} data={data} canEdit={canEdit} onImport={() => setDialog("roster")} />}
      {!inner && data && tab === "aufgaben" && task && task.kind !== "assignment" && (
        <ItemOverviewPage key={task.id} classId={classId} kind={task.kind} id={task.id} classes={classes} />
      )}
      {!inner && data && tab === "aufgaben" && task?.kind === "assignment" && (() => {
        const item = data.assignments.find((a) => a.id === task.id);
        return item ? <AssignmentPage classId={classId} item={item} students={data.students} progress={data.progress}
          errors={item.blockId ? <HomeworkErrors classId={classId} classes={classes ?? []} assignmentId={item.id} blockId={item.blockId} level={item.level} since={new Date(item.createdAt).toLocaleDateString("sv-SE")} kids={item.recipients ?? undefined} /> : undefined} /> : <ErrorBox message="Diese Aufgabe gibt es in der Klasse nicht mehr." />;
      })()}
      {!inner && data && classInfo && tab === "aufgaben" && !task && (
        <ClassTasks classId={classId} data={data} classInfo={classInfo} canEdit={canEdit} onReload={() => void load()} />
      )}
      {!inner && data && tab === "lernstand" && (
        <LernstandTab classId={classId} classes={classes} sub={sub ?? "kapitel"} world={world} show={show} kapitel={kapitel} errorBlocks={errorBlocks} chapterPage={chapterPage} toFocus={toFocus} lsOpen={lsOpen} student={student} data={data} canEdit={canEdit} onImport={() => setDialog("roster")} onReload={() => void load()} />
      )}
      {!inner && tab === "fragen" && <TeacherQuestionsPage classId={classId} classes={classes} studentId={kidFilter} />}
      {!inner && tab === "lob" && <PraiseOverview classId={classId} canEdit={canEdit} studentId={kidFilter} />}
      {!inner && data && classInfo && tab === "einstellungen" && (
        <ClassSettings
          key={sharingVersion}
          classInfo={classInfo}
          access={access}
          studentCount={studentCount}
          pastDue={[...data.assignments.map((item) => item.dueDate), ...(data.groups ?? []).map((group) => group.dueDate)]}
          onRoster={() => setDialog("roster")}
          onShare={() => setDialog("share")}
          onClassChanged={onClassChanged}
          onGradeChanged={(item) => { onClassChanged(item); void load(); }}
          onGone={changed}
          onStudentsChanged={() => void load()}
          onHide={() => void hide()}
          onDeleted={() => { onClassRemoved(classId); navigate(href.teacherClasses()); }}
        />
      )}


      {dialog === "share" && classInfo && (
        <SharingDialog item={{ ...classInfo, access }} asAdmin={classInfo.manageAsAdmin === true} onClose={() => setDialog(null)} onChanged={() => { setSharingVersion((n) => n + 1); if (classInfo.manageAsAdmin) void load().then((next) => { if (next) onClassChanged(next.classInfo); }); }} />
      )}
      {dialog === "roster" && (
        <RosterDialog
          classId={classId}
          onClose={() => setDialog(null)}
          onImported={(added) => { setDialog(null); setNotice(added === 1 ? "1 Schüler:in hinzugefügt." : `${added} Schüler:innen hinzugefügt.`); void load(); }}
        />
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Reiter „Verteilt“: eine Liste, ein Ding je Zeile, gruppiert nach offen · frei · vorbei

interface TaskItem {
  /** a:/g:/s:/p: + ID (wie takeFresh); r: + Jahrgang:Kapitel für einzeln freigegebene Übungen */
  key: string;
  /** einzeln freigegebene Übungen dieser Zeile (Hervorhebung nach dem Verteilen, Zurücknehmen) */
  blockIds?: string[];
  kind: "plan" | "series" | "block" | "multi";
  kicker: string;
  title: string;
  meta: string[];
  note?: string;
  /** Warnhinweis (z. B. zurückgezogene Einträge: die Kinder sehen sie nicht) */
  warn?: string;
  homework: { due: string | null; open: boolean } | null;
  free: boolean;
  /** alle Übungen dahinter zurückgezogen: die Kinder sehen sie nicht (zählt nicht als offen) */
  gone?: boolean;
  /** Hausaufgabe: Kinder, die alles erledigt haben */
  doneBy?: string[];
  /** Hausaufgabe: angefangene (pausierte) Runden je Kind – zählen nicht */
  pausedBy?: Record<string, PausedBy>;
  /** Hausaufgabe auf eine Übung: Kinder, die sie nur frei (ohne die Hausaufgabe) geübt haben */
  freeBy?: string[];
  stand: { href: string } | { onClick: () => void };
  editHref?: string;
  onDelete?: () => void;
  onRevoke?: () => void;
  onDue?: () => void;
  /** Hausaufgabe aus mehreren Übungen: deren Titel */
  parts?: string[];
  /** Hausaufgabe an einzelne Kinder: die Empfänger (Nenner, „fehlt“, Stand nur für sie) */
  recipients?: string[];
  onKids?: () => void;
}

const isOpen = (due: string | null) => !due || daysUntil(due) >= 0;

const groupGone = (group: ClassGroupSummary) => group.partCount === 0 && !!group.withdrawnParts;

/** Anzahl für den Reiter: offene Hausaufgaben (Einzelne, Mehrere, Pläne) – dieselbe Zahl wie „Offene Hausaufgaben“ in der Liste */
function countTasks(data: ClassProgress): number {
  // zurückgezogene Hausaufgaben (die Kinder sehen sie nicht) zählen nicht mit – wie der Abschnitt „Offene Hausaufgaben“
  const openGroups = (data.groups ?? []).filter((group) => isOpen(group.dueDate) && !groupGone(group));
  const openAssignments = data.assignments.filter((item) => isOpen(item.dueDate) && !item.withdrawn);
  // Freigaben, die schon an einer (auch zurückgezogenen) Hausaufgabe stehen, zählen nicht noch einmal als „frei“
  return openGroups.length + openAssignments.length;
}

/** Zeitraum der Termine in „Vorbei“: „Termine Mo 12.10. – Fr 16.10.“ */
function pastRange(list: readonly { homework: { due: string | null } | null }[]): string {
  const dues = list.map((item) => item.homework?.due).filter((d): d is string => !!d).sort();
  if (!dues.length) return "";
  const a = shortDue(dues[0]);
  const b = shortDue(dues[dues.length - 1]);
  return a === b ? `Termin ${a}` : `Termine ${a} bis ${b}`;
}

const TASK_ICON = { plan: ListChecks, series: ListOrdered, block: Target, multi: Layers } as const;

/** Tests je Klasse, solange die Seite offen ist (Rückweg in die Liste ohne Springen) */
const classExamsCache = new Map<string, Exam[]>();

function ClassTasks({ classId, data, classInfo, canEdit, onReload }: {
  classId: string;
  data: ClassProgress;
  classInfo: ClassInfo;
  canEdit: boolean;
  onReload: () => void;
}) {
  const [toDelete, setToDelete] = useState<ClassProgress["assignments"][number] | ClassGroupSummary | null>(null);
  const [toRevoke, setToRevoke] = useState<{ type: "plan" | "series"; id: string; title: string } | { type: "blocks"; blockIds: string[]; title: string } | null>(null);
  const [dueEdit, setDueEdit] = useState<{ kind: "assignment" | "group"; id: string; title: string; due: string | null } | null>(null);
  const [kidsEdit, setKidsEdit] = useState<{ target: { assignmentId: string } | { groupId: string }; title: string; recipients: string[] } | null>(null);
  const [groupResults, setGroupResults] = useState<ClassGroupSummary | null>(null);
  const [notice, setNotice] = useState<{ text: string; undo?: () => void } | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Tests der Klasse (Gruppe „Tests“ oben) und der, der gerade gelöscht werden soll */
  // null = noch nicht geladen: die Liste erscheint erst zusammen mit den Tests (sonst schiebt sich „Tests“ nachträglich darüber)
  const [examsState, setExamsState] = useState<Exam[] | null>(() => classExamsCache.get(classId) ?? null);
  const exams = examsState ?? [];
  const setExams = (update: (list: Exam[]) => Exam[]) => setExamsState((list) => { const next = update(list ?? []); classExamsCache.set(classId, next); return next; });
  const [examToDelete, setExamToDelete] = useState<Exam | null>(null);
  useEffect(() => {
    let alive = true;
    const done = (list: Exam[]) => { classExamsCache.set(classId, list); if (alive) setExamsState(list); };
    examApi.ofClass(classId).then(done).catch(() => done([]) /* ohne Tests: Gruppe fehlt einfach */);
    return () => { alive = false; };
  }, [classId, data]);
  /** eben verteilt (Rückweg aus „Aufgaben verteilen …“): kurz hervorheben */
  const [fresh] = useState(() => takeFresh(classId));
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!fresh.size) return;
    const first = listRef.current?.querySelector(".row.fresh");
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [fresh, examsState === null]);

  const students = data.students;
  /** Rückweg aus den Editoren („Bearbeiten“): zurück in diese Liste der Klasse */
  const back = href.teacherClass(classId, "aufgaben");
  const items = useMemo(() => {
    const plans = new Map((data.plans ?? []).map((item) => [item.id, item]));
    const series = new Map((data.series ?? []).map((item) => [item.id, item]));
    /** Freigabe schon an einer offenen Hausaufgabe gezeigt */
    const merged = new Set<string>();
    const list: TaskItem[] = [];
    for (const group of data.groups ?? []) {
      const open = isOpen(group.dueDate);
      const plan = group.kind === "plan" && group.sheetId ? plans.get(group.sheetId) : undefined;
      const free = !!plan?.released && open && !merged.has("p:" + plan.id);
      if (free) merged.add("p:" + plan!.id);
      // Plan-Hausaufgabe mit bekanntem Plan: dieselbe Aussage wie im Plan-Stand (nicht verfügbare Einträge) statt der Übungszählung
      const planGone = group.kind === "plan" && !!plan && group.partCount > 0;
      list.push({
        key: "g:" + group.id,
        kind: group.kind === "plan" ? "plan" : "multi",
        kicker: group.kind === "plan" ? "Trainingsplan" : "Mehrere Übungen",
        title: group.title,
        meta: [
          ...(group.kind === "plan" ? [`${group.partCount} ${group.partCount === 1 ? "Eintrag" : "Einträge"}`] : []),
          // Teile mit zurückgezogener Werkstatt-Übung sehen die Kinder nicht – sonst wirkt „0 Einträge, fehlt: alle“ unerklärlich
          ...(!planGone && group.withdrawnParts ? [group.partCount === 0 ? `${(group.withdrawnBlocks ?? group.withdrawnParts) === 1 ? "Übung wurde" : "Übungen wurden"} zurückgezogen. Die Schüler:innen sehen diese Hausaufgabe nicht` : `${group.withdrawnBlocks ?? group.withdrawnParts} ${(group.withdrawnBlocks ?? group.withdrawnParts) === 1 ? "Übung wurde" : "Übungen wurden"} zurückgezogen`] : []),
          // gemischte Runde mit einzelnen zurückgezogenen Übungen: die Kinder üben mit dem Rest
          ...(!planGone && group.withdrawnInMix ? [`In ${group.withdrawnInMix} gemischten ${group.withdrawnInMix === 1 ? "Eintrag" : "Einträgen"} fehlt eine zurückgezogene Übung. Die Schüler:innen üben mit dem Rest`] : []),
        ],
        parts: group.kind !== "plan" ? (group.partBlockIds ?? []).map(blockTitle) : undefined,
        // die Meta-Zeile oben erklärt den Rückzug schon – kein zweiter Hinweis zum selben Vorgang
        warn: !planGone && (group.withdrawnParts || group.withdrawnInMix) ? undefined : planGoneNote(plan?.withdrawnEntries),
        note: group.note,
        homework: { due: group.dueDate, open },
        free,
        gone: groupGone(group),
        doneBy: group.partCount === 0 && group.withdrawnParts ? undefined : group.doneBy,
        pausedBy: group.pausedBy,
        recipients: group.recipients,
        onKids: canEdit && group.recipients ? () => setKidsEdit({ target: { groupId: group.id }, title: group.title, recipients: group.recipients! }) : undefined,
        stand: group.kind === "plan" && group.sheetId ? { href: href.teacherPlanOverview(classId, group.sheetId) } : { onClick: () => setGroupResults(group) },
        editHref: group.kind === "plan" && group.sheetId ? href.teacherSheet(group.sheetId, back) : undefined,
        onDelete: canEdit ? () => setToDelete(group) : undefined,
        onDue: canEdit ? () => setDueEdit({ kind: "group", id: group.id, title: group.title, due: group.dueDate }) : undefined,
      });
    }
    for (const item of data.assignments) {
      const open = isOpen(item.dueDate);
      const isSeries = item.kind === "worksheet";
      const use = isSeries && item.worksheetId ? series.get(item.worksheetId) : undefined;
      const free = !!use?.released && open && !merged.has("s:" + use.id);
      if (free) merged.add("s:" + use!.id);
      const where = item.blockId ? locateBlock(item.blockId) : null;
      list.push({
        key: "a:" + item.id,
        kind: isSeries ? "series" : "block",
        kicker: isSeries ? "Aufgabenserie" : `Übung${where ? " · " + sectionLabel(where.section) : ""}`,
        title: assignmentLabel(item),
        meta: [isSeries || !hasLevels(item.blockId) ? null : `Stufe ${LEVEL_LABELS[item.level]}`, item.withdrawnItems ? `${aufgaben(item.count)} (${item.withdrawnItems} zurückgezogen)` : aufgaben(item.count), item.withdrawn ? "Übung wurde zurückgezogen. Die Schüler:innen sehen diese Hausaufgabe nicht" : null].filter((part): part is string => !!part),
        note: item.note,
        homework: { due: item.dueDate, open },
        free,
        gone: !!item.withdrawn,
        doneBy: item.withdrawn ? undefined : item.doneBy,
        pausedBy: item.pausedBy && Object.fromEntries(Object.entries(item.pausedBy).map(([id, { what: _what, ...rest }]) => [id, rest])),
        freeBy: item.blockId && !item.withdrawn ? data.students.filter((student) => (data.progress[student.id] ?? []).some((p) => p.blockId === item.blockId && p.attempts > 0)).map((student) => student.id) : undefined,
        recipients: item.recipients,
        onKids: canEdit && item.recipients ? () => setKidsEdit({ target: { assignmentId: item.id }, title: assignmentLabel(item), recipients: item.recipients! }) : undefined,
        stand: isSeries && item.worksheetId ? { href: href.teacherSeriesOverview(classId, item.worksheetId) } : { href: href.teacherHomework(classId, item.id) },
        editHref: isSeries && item.worksheetId ? href.teacherWorksheet(item.worksheetId, back) : undefined,
        onDelete: canEdit ? () => setToDelete(item) : undefined,
        onDue: canEdit ? () => setDueEdit({ kind: "assignment", id: item.id, title: assignmentLabel(item), due: item.dueDate }) : undefined,
      });
    }
    const freeRow = (type: "plan" | "series", use: { id: string; title: string }): TaskItem => ({
      key: (type === "plan" ? "p:" : "s:") + use.id,
      kind: type,
      kicker: type === "plan" ? "Trainingsplan" : "Aufgabenserie",
      title: use.title,
      meta: [],
      warn: type === "plan" ? planGoneNote((use as { withdrawnEntries?: number }).withdrawnEntries) : undefined,
      homework: null,
      free: true,
      stand: { href: type === "plan" ? href.teacherPlanOverview(classId, use.id) : href.teacherSeriesOverview(classId, use.id) },
      editHref: type === "plan" ? href.teacherSheet(use.id, back) : href.teacherWorksheet(use.id, back),
      onRevoke: canEdit ? () => setToRevoke({ type, id: use.id, title: use.title }) : undefined,
    });
    for (const use of data.plans ?? []) if (use.released && !merged.has("p:" + use.id)) list.push(freeRow("plan", use));
    for (const use of data.series ?? []) if (use.released && !merged.has("s:" + use.id)) list.push(freeRow("series", use));
    // einzeln freigegebene Übungen: eine Zeile je Kapitel (wie die Kinder sie unter „Zum Üben“ sehen)
    const releasedSet = new Set(data.released ?? []);
    const chapters = new Map<string, NonNullable<ReturnType<typeof locateBlock>>[]>();
    for (const id of releasedSet) {
      const where = locateBlock(id);
      if (!where) continue;
      const key = `r:${where.book.grade}:${where.chapter.number}`;
      chapters.set(key, [...(chapters.get(key) ?? []), where]);
    }
    for (const [key, found] of chapters) {
      const { chapter, section, block } = found[0];
      // Buchreihenfolge
      const ordered = chapter.sections.flatMap((sec) => sec.blocks).filter((b) => releasedSet.has(b.id));
      const one = ordered.length === 1;
      const title = one ? block.title : `Kapitel ${chapter.number}: ${chapter.title}`;
      list.push({
        key,
        blockIds: ordered.map((b) => b.id),
        kind: one ? "block" : "multi",
        kicker: one ? `Übung · ${sectionLabel(section)}` : "Übungen",
        title,
        meta: one ? [] : [`${ordered.length} Übungen`],
        parts: one ? undefined : ordered.map((b) => b.title),
        homework: null,
        free: true,
        stand: { href: href.lernstand(classId) },
        onRevoke: canEdit ? () => setToRevoke({ type: "blocks", blockIds: ordered.map((b) => b.id), title }) : undefined,
      });
    }
    return list;
  }, [data, classId, canEdit, back]);

  /** frei gegebene Pläne: wie viele Kinder alles erledigt haben (aus der Plan-Übersicht), damit sie wie Hausaufgaben „x/y erledigt“ zeigen */
  const [planDone, setPlanDone] = useState<Record<string, { done: number; total: number }>>({});
  const planKeys = items.filter((item) => item.kind === "plan" && !item.doneBy && item.key.startsWith("p:")).map((item) => item.key.slice(2)).join(",");
  useEffect(() => {
    let alive = true;
    for (const id of planKeys ? planKeys.split(",") : []) {
      api.planOverview(classId, id, todayIso()).then((ov) => {
        if (!alive) return;
        const only = ov.homeworkKids ? new Set(ov.homeworkKids) : null;
        const kids = only ? ov.students.filter((kid) => only.has(kid.id)) : ov.students;
        const done = kids.filter((kid) => ov.columns.length > 0 && ov.columns.every((column) => ov.cells[kid.id]?.[column.key]?.done)).length;
        setPlanDone((now) => ({ ...now, [id]: { done, total: kids.length } }));
      }).catch(() => undefined);
    }
    return () => { alive = false; };
  }, [classId, planKeys, data]);

  const dueKey = (item: TaskItem) => item.homework?.due ?? "9999";
  const goneItems = items.filter((item) => item.gone && item.homework);
  const openHomework = items.filter((item) => item.homework?.open && !item.gone).sort((a, b) => dueKey(a).localeCompare(dueKey(b)) || a.title.localeCompare(b.title, "de"));
  const freeOnly = items.filter((item) => !item.homework).sort((a, b) => a.title.localeCompare(b.title, "de"));
  const past = items.filter((item) => item.homework && !item.homework.open && !item.gone).sort((a, b) => dueKey(b).localeCompare(dueKey(a)));

  async function remove() {
    if (!toDelete) return;
    const item = toDelete;
    setToDelete(null);
    try {
      if ("partCount" in item) await api.deleteGroup(item.id);
      else await api.deleteAssignment(item.id);
      setNotice({ text: "Hausaufgabe gelöscht." });
      onReload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }
  async function removeExam() {
    if (!examToDelete) return;
    const item = examToDelete;
    setExamToDelete(null);
    try {
      await examApi.remove(item.id);
      setExams((list) => list.filter((entry) => entry.id !== item.id));
      setNotice({ text: `Test „${item.title}“ gelöscht.` });
    } catch (err) {
      setError(errorMessage(err));
    }
  }
  async function revoke() {
    if (!toRevoke) return;
    const item = toRevoke;
    setToRevoke(null);
    try {
      const result = item.type === "blocks" ? await assignService.revoke(classId, item.blockIds)
        : await assignService.revokeItem(classId, item.type === "plan" ? { sheetId: item.id } : { worksheetId: item.id });
      setNotice({ text: item.type === "blocks" && item.blockIds.length > 1 ? `Die ${item.blockIds.length} Übungen aus „${item.title}“ werden nicht mehr freiwillig angeboten.` : `„${item.title}“ wird nicht mehr freiwillig angeboten.`, undo: () => { setNotice(null); void assignService.undo(result.undo).then(onReload).catch((err) => setError(errorMessage(err))); } });
      onReload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  /** Zeile eines Tests: Zustand, Link zur Steuerseite, Löschen im ⋯-Menü */
  const examRow = (exam: Exam) => {
    const review = exam.state === "closed" || exam.state === "released";
    const points = exam.items.reduce((sum, entry) => sum + entry.points, 0);
    return (
      <li key={exam.id} className="row task-row exam-row">
        <ClipboardList size={20} aria-hidden="true" className="row-icon block" />
        <div className="row-main">
          <span className="row-kicker"><b>Test</b></span>
          <a className="row-title row-link" href={href.teacherExam(classId, exam.id)}>{exam.title}</a>
          <span className="row-meta">{aufgaben(exam.items.length)} · {punkteText(points)}</span>
          <span className="row-tags"><span className={"te-state-tag " + exam.state}>{STATE_LABEL[exam.state]}</span></span>
        </div>
        <div className="row-status" />
        <span className="row-actions">
          <a className="button ghost small row-stand" href={review ? href.teacherExamReview(classId, exam.id) : href.teacherExam(classId, exam.id)} tabIndex={-1}>
            {exam.state === "planned" ? "Starten ›" : exam.state === "open" ? "Steuern ›" : exam.state === "closed" ? "Nachkorrektur ›" : "Ergebnisse ›"}
          </a>
          {canEdit && (
            <Pop label={`${exam.title}: weitere Aktionen`} className="row-more" button={<MoreHorizontal size={20} />}>
              {(close) => <MenuItem icon={<Trash2 size={18} />} label="Test löschen …" danger onClick={() => { close(); setExamToDelete(exam); }} />}
            </Pop>
          )}
          <ChevronRight size={20} aria-hidden="true" className="row-chevron" />
        </span>
      </li>
    );
  };

  const row = (item: TaskItem) => {
    const Icon = TASK_ICON[item.kind];
    const freePlan = !item.doneBy && item.key.startsWith("p:") ? planDone[item.key.slice(2)] : undefined;
    const done = item.doneBy?.length ?? freePlan?.done ?? 0;
    // Teil-Hausaufgabe: nur die Empfänger zählen („x/4 erledigt“, „fehlt: …“)
    const who = item.recipients ? students.filter((student) => item.recipients!.includes(student.id)) : students;
    const whoCount = freePlan ? freePlan.total : who.length;
    const standLabel = <>Ansehen ›</>;
    return (
      <li key={item.key} className={"row task-row" + (fresh.has(item.key) || item.blockIds?.some((id) => fresh.has("b:" + id)) ? " fresh" : "")}>
        <Icon size={20} aria-hidden="true" className={"row-icon " + item.kind} />
        <div className="row-main">
          <span className="row-kicker"><b>{item.kicker.split(" · ")[0]}</b>{item.kicker.includes(" · ") ? " · " + item.kicker.split(" · ").slice(1).join(" · ") : ""}</span>
          {/* die ganze Zeile führt zum Stand */}
          {"href" in item.stand
            ? <a className="row-title row-link" href={item.stand.href}>{item.title}</a>
            : <button type="button" className="row-title row-link plain-button" onClick={item.stand.onClick}>{item.title}</button>}
          {item.parts && item.parts.length > 0 && <Parts titles={item.parts} />}
          {(item.meta.length > 0 || item.note) && <span className="row-meta">{[...item.meta, item.note ? `„${item.note}“` : null].filter(Boolean).join(" · ")}</span>}
          {item.warn && <span className="row-warn"><TriangleAlert size={15} aria-hidden="true" /> {item.warn}</span>}
          <span className="row-tags">
            {item.homework && <HomeworkTag due={item.homework.due} open={item.homework.open} dimmed={item.gone} />}
            {item.recipients && <KidsBadge ids={item.recipients} students={students} />}
            {item.free && <FreeTag />}
          </span>
          {item.doneBy && <Missing students={who} doneBy={item.doneBy} pausedBy={item.pausedBy} freeBy={item.freeBy} />}
          {item.pausedBy && <Started students={who} doneBy={item.doneBy ?? []} pausedBy={item.pausedBy} />}
        </div>
        <div className="row-status" title={item.doneBy || freePlan ? `${done} von ${whoCount} erledigt` : undefined}>
          {(item.doneBy || freePlan) && (
            <>
              <span><strong>{done} von {whoCount}</strong> erledigt</span>
              <Meter value={done} total={whoCount} />
            </>
          )}
        </div>
        <span className="row-actions">
          {"href" in item.stand
            ? <a className="button ghost small row-stand" href={item.stand.href} tabIndex={-1}>{standLabel}</a>
            : <button type="button" className="button ghost small row-stand" tabIndex={-1} onClick={item.stand.onClick}>{standLabel}</button>}
          {(item.editHref || item.onDelete || item.onRevoke || item.onDue || item.onKids) && (
            <Pop label={`${item.title}: weitere Aktionen`} className="row-more" button={<MoreHorizontal size={20} />}>
              {(close) => (
                <>
                  {item.onDue && item.homework && <MenuItem icon={<CalendarDays size={18} />} label="Termin ändern …" onClick={() => { close(); item.onDue!(); }} />}
                  {item.onKids && <MenuItem icon={<Users size={18} />} label="Schüler:innen ändern …" onClick={() => { close(); item.onKids!(); }} />}
                  {item.editHref && <MenuItem icon={<Pencil size={18} />} label="Bearbeiten" href={item.editHref} onClick={close} />}
                  {item.onRevoke && <MenuItem icon={<Undo2 size={18} />} label="Nicht mehr anbieten …" onClick={() => { close(); item.onRevoke!(); }} />}
                  {item.onDelete && <MenuItem icon={<Trash2 size={18} />} label="Hausaufgabe löschen …" danger onClick={() => { close(); item.onDelete!(); }} />}
                </>
              )}
            </Pop>
          )}
          <ChevronRight size={20} aria-hidden="true" className="row-chevron" />
        </span>
      </li>
    );
  };

  if (examsState === null) return <GroupListSkeleton />;
  return (
    <div className="class-tasks" ref={listRef}>
      {error && <ErrorBox message={error} />}
      {notice && (
        <p className="notice notice-ok" role="status">
          <Check size={18} aria-hidden="true" /> <span>{notice.text}</span>
          {notice.undo && <button type="button" className="button ghost small" onClick={notice.undo}><Undo2 size={16} aria-hidden="true" /> Rückgängig</button>}
        </p>
      )}
      {items.length === 0 && exams.length === 0 && (
        <Empty icon={<ClipboardCheck size={28} />} title="Diese Klasse hat noch keine Aufgaben.">
          {canEdit && <a className="button primary" href={href.teacherAssign(classId)}><Send size={20} aria-hidden="true" /> Aufgaben verteilen …</a>}
        </Empty>
      )}
      {openHomework.length > 0 && (
        <section className="task-group" aria-labelledby="hw-open">
          <h2 className="group-title" id="hw-open">Offene Hausaufgaben · {openHomework.length}</h2>
          <ul className="list">{openHomework.map(row)}</ul>
        </section>
      )}
      <CourseHomeworkSection classId={classId} students={students} canEdit={canEdit} onChanged={onReload} />
      {exams.length > 0 && (
        <section className="task-group" aria-labelledby="hw-exams">
          <h2 className="group-title" id="hw-exams">Tests · {exams.length}</h2>
          <ul className="list">{exams.map(examRow)}</ul>
        </section>
      )}
      {freeOnly.length > 0 && (
        <section className="task-group" aria-labelledby="hw-free">
          <h2 className="group-title" id="hw-free">{BEGRIFF.freiwillig} · {freeOnly.length}</h2>
          <ul className="list">{freeOnly.map(row)}</ul>
        </section>
      )}
      {goneItems.length > 0 && (
        <details className="task-group fold" open>
          <summary><ChevronRight size={18} aria-hidden="true" className="fold-chevron" /> Zurückgezogen (die Schüler:innen sehen sie nicht) <span className="fold-count">{goneItems.length}</span></summary>
          <p className="muted small-print">{goneItems.length === 1 ? "1 Hausaufgabe wurde zurückgezogen" : `${goneItems.length} Hausaufgaben wurden zurückgezogen`}, weil die Übung nicht mehr im Katalog steht. Sie erscheint wieder, sobald die Übung freigegeben ist.</p>
          <ul className="list">{goneItems.map(row)}</ul>
        </details>
      )}
      {past.length > 0 && (
        <details className="task-group fold">
          <summary><ChevronRight size={18} aria-hidden="true" className="fold-chevron" /> Vorbei{pastRange(past) && <span className="muted"> ({pastRange(past)})</span>} <span className="fold-count">{past.length}</span></summary>
          <ul className="list">{past.map(row)}</ul>
        </details>
      )}

      {groupResults && <GroupResults group={groupResults} students={groupResults.recipients ? students.filter((s) => groupResults.recipients!.includes(s.id)) : students} onClose={() => setGroupResults(null)} />}
      {kidsEdit && (
        <KidsDialog
          title={kidsEdit.title}
          students={students}
          current={kidsEdit.recipients}
          onClose={() => setKidsEdit(null)}
          onSave={async (ids) => {
            const result = await api.setRecipients(kidsEdit.target, ids);
            setKidsEdit(null);
            setNotice({
              text: `„${kidsEdit.title}“: jetzt ${kidsText(result.recipients.length)}.`,
              undo: result.added.length + result.removed.length ? () => { setNotice(null); void assignService.undo(result.undo).then(onReload).catch((err) => setError(errorMessage(err))); } : undefined,
            });
            onReload();
          }}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title="Hausaufgabe löschen?"
          text={`„${"partCount" in toDelete ? toDelete.title : assignmentLabel(toDelete)}“ verschwindet bei allen Schüler:innen. Was sie schon geübt haben, bleibt im Lernstand erhalten.${Object.keys(toDelete.pausedBy ?? {}).length ? " Angefangene Runden werden gelöscht." : ""}`}
          confirmLabel="Hausaufgabe löschen"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={() => void remove()}
        />
      )}
      {dueEdit && (
        <DueDialog
          classInfo={classInfo}
          title={dueEdit.title}
          current={dueEdit.due}
          onClose={() => setDueEdit(null)}
          onSave={async (dueDate) => {
            if (dueEdit.kind === "group") await api.setGroupDue(dueEdit.id, dueDate);
            else await api.setAssignmentDue(dueEdit.id, dueDate);
            setDueEdit(null);
            setNotice({ text: `Neuer Termin für „${dueEdit.title}“: bis ${shortDue(dueDate)}.` });
            onReload();
          }}
        />
      )}
      {examToDelete && (
        <ConfirmDialog
          title="Test löschen?"
          text={`„${examToDelete.title}“ wird mit allen Antworten und Punkten gelöscht. Das lässt sich nicht rückgängig machen.`}
          confirmLabel="Test löschen"
          danger
          onCancel={() => setExamToDelete(null)}
          onConfirm={() => void removeExam()}
        />
      )}
      {toRevoke && (
        <ConfirmDialog
          title="Nicht mehr anbieten?"
          text={`„${toRevoke.title}“ steht bei den Schüler:innen dann nicht mehr unter „Von deiner Lehrkraft“. Ihre Ergebnisse bleiben erhalten.`}
          confirmLabel="Nicht mehr anbieten"
          onCancel={() => setToRevoke(null)}
          onConfirm={() => void revoke()}
        />
      )}
    </div>
  );
}

/** Übungen einer Hausaufgabe aus mehreren Teilen: „Runden · Zahlenstrahl“, bei mehr als zwei aufklappbar */
function Parts({ titles }: { titles: readonly string[] }) {
  const [open, setOpen] = useState(false);
  const shown = open || titles.length <= 2 ? titles : titles.slice(0, 2);
  return (
    <span className="row-meta row-parts">
      {shown.join(" · ")}
      {titles.length > 2 && (
        <button type="button" className="link-button small missing-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "weniger" : `+ ${titles.length - 2}`}</button>
      )}
    </span>
  );
}

/** „Kinder ändern …“ an einer Hausaufgabe für einzelne Kinder – dieselben Chips wie beim Verteilen */
function KidsDialog({ title, students, current, onClose, onSave }: { title: string; students: StudentInfo[]; current: readonly string[]; onClose: () => void; onSave: (ids: string[]) => Promise<void> }) {
  const [picked, setPicked] = useState<string[]>(() => current.filter((id) => students.some((s) => s.id === id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const same = picked.length === current.length && picked.every((id) => current.includes(id));
  async function save() {
    setBusy(true);
    setError(null);
    try { await onSave(picked); } catch (err) { setError(errorMessage(err)); setBusy(false); }
  }
  return (
    <Dialog
      title="Schüler:innen ändern"
      subtitle={title}
      onClose={onClose}
      className="assign-dialog due-dialog"
      actions={<>
        {!picked.length && <p className="hint dialog-blocked" role="status"><span className="hint-text">Wähle mindestens eine Schüler:in.</span></p>}
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={busy || !picked.length || same} onClick={() => void save()}><Users size={20} aria-hidden="true" /> {`Für ${kidsText(picked.length)} speichern`}</button>
      </>}
    >
      <div className="vt-settings">
        <KidPicker students={students} picked={picked} onChange={setPicked} />
        {error && <ErrorBox message={error} />}
      </div>
    </Dialog>
  );
}

/** „angefangen: Ben A. 4 von 6“ – pausierte Hausaufgaben-Runden (zählen noch nicht) */
function Started({ students, doneBy, pausedBy }: { students: readonly StudentInfo[]; doneBy: readonly string[]; pausedBy: Record<string, PausedBy> }) {
  const list = students.filter((student) => pausedBy[student.id] && !doneBy.includes(student.id)).sort(byName);
  if (!list.length) return null;
  const short = shortNames(students);
  return (
    <span className="missing started">
      <span className="missing-label">angefangen:</span>{" "}
      <span>{list.map((student) => `${short.get(student.id) ?? student.name} (${startedText(pausedBy[student.id]).replace(/^angefangen /, "")})`).join(", ")}</span>
    </span>
  );
}

/** „nicht begonnen: Ben A., Frieda L. + 3“ und „nur selbst gewählt: …“ (wie die Zustände auf der Hausaufgaben-Seite); angefangene stehen in „angefangen:“ */
function Missing({ students, doneBy, pausedBy, freeBy }: { students: readonly StudentInfo[]; doneBy: readonly string[]; pausedBy?: Record<string, PausedBy>; freeBy?: readonly string[] }) {
  if (!students.length) return null;
  const notDone = students.filter((student) => !doneBy.includes(student.id));
  if (!notDone.length) return <span className="missing all-done"><Check size={15} strokeWidth={3} aria-hidden="true" /> alle erledigt</span>;
  const idle = notDone.filter((student) => !pausedBy?.[student.id]);
  const free = idle.filter((student) => freeBy?.includes(student.id));
  const none = idle.filter((student) => !freeBy?.includes(student.id));
  return (
    <>
      <NameList label="nicht begonnen" list={none} all={students} total={students.length} />
      <NameList label="selbst gewählt, nicht als Hausaufgabe" list={free} all={students} total={students.length} />
    </>
  );
}

function NameList({ label, title, list, all, total }: { label: string; title?: string; list: StudentInfo[]; /** ganze Klasse (für eindeutige Kurznamen) */ all: readonly StudentInfo[]; total: number }) {
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  const short = shortNames(all);
  const names = [...list].sort(byName).map((student) => short.get(student.id) ?? student.name);
  const everyone = list.length === total;
  const shown = open ? names : everyone ? [] : names.slice(0, 3);
  const rest = names.length - shown.length;
  return (
    <span className="missing">
      <span className="missing-label" title={title}>{label}:</span>{" "}
      {!open && everyone ? <span>alle {names.length}</span> : <span>{shown.join(", ")}</span>}
      {rest > 0 && (
        <button type="button" className="link-button small missing-more" aria-expanded={false} onClick={() => setOpen(true)}>
          {everyone ? "Namen zeigen" : `+ ${rest}`}
        </button>
      )}
      {open && <button type="button" className="link-button small missing-more" aria-expanded onClick={() => setOpen(false)}>weniger</button>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Unterrichtsstunden (Grundlage der Termine „bis zur Unterrichtsstunde“ beim Verteilen)

function useLessonDays(classInfo: ClassInfo, onChanged: (item: ClassInfo) => void) {
  const [days, setDays] = useState<number[]>(() => classInfo.lessonDays ?? []);
  const [state, setState] = useState<{ kind: "saving" | "saved" } | { kind: "error"; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function save(next: number[]) {
    const before = days;
    setDays(next);
    setState({ kind: "saving" });
    window.clearTimeout(timer.current);
    try {
      const item = await api.setLessonDays(classInfo.id, next);
      setDays(item.lessonDays ?? next);
      onChanged(item);
      setState({ kind: "saved" });
      timer.current = window.setTimeout(() => setState(null), 2500);
    } catch (err) {
      setDays(before);
      setState({ kind: "error", text: errorMessage(err) });
    }
  }
  return { days, state, save };
}

// ---------------------------------------------------------------------------
// Jahrgang (automatisch aus dem Klassennamen oder von Hand)

const GRADE_CHOICES = [5, 6, 7, 8, 9, 10, 11, 12, 13];

function useClassGrade(classInfo: ClassInfo, onChanged: (item: ClassInfo) => void) {
  const [override, setOverride] = useState<number | null>(() => classInfo.gradeOverride ?? null);
  const [state, setState] = useState<{ kind: "saving" | "saved" } | { kind: "error"; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function save(next: number | null) {
    const before = override;
    setOverride(next);
    setState({ kind: "saving" });
    window.clearTimeout(timer.current);
    try {
      const item = await api.setClassGrade(classInfo.id, next);
      setOverride(item.gradeOverride ?? null);
      onChanged(item);
      setState({ kind: "saved" });
      timer.current = window.setTimeout(() => setState(null), 2500);
    } catch (err) {
      setOverride(before);
      setState({ kind: "error", text: errorMessage(err) });
    }
  }
  return { override, state, save };
}

/** Kursniveau (nur Jahrgang 12/13): automatisch aus dem Gruppennamen oder von Hand */
function useClassLevel(classInfo: ClassInfo, onChanged: (item: ClassInfo) => void) {
  const [override, setOverride] = useState<"gA" | "eA" | null>(() => classInfo.levelOverride ?? null);
  const [state, setState] = useState<{ kind: "saving" | "saved" } | { kind: "error"; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function save(next: "gA" | "eA" | null) {
    const before = override;
    setOverride(next);
    setState({ kind: "saving" });
    window.clearTimeout(timer.current);
    try {
      const item = await api.setClassLevel(classInfo.id, next);
      setOverride(item.levelOverride ?? null);
      onChanged(item);
      setState({ kind: "saved" });
      timer.current = window.setTimeout(() => setState(null), 2500);
    } catch (err) {
      setOverride(before);
      setState({ kind: "error", text: errorMessage(err) });
    }
  }
  return { override, state, save };
}

const LEVEL_TEXT = { gA: "Grundkurs (gA)", eA: "Leistungskurs (eA)" } as const;


// ---------------------------------------------------------------------------
// Reiter „Einstellungen“

function SettingsRow({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="settings-row">
      <span className="settings-label">{label}</span>
      <div className="settings-value">{children}</div>
      {action && <div className="settings-action">{action}</div>}
    </div>
  );
}

function sharingText(data: ClassSharing | null, asAdmin: boolean): string {
  if (!data) return "…";
  if (!data.shares.length) return asAdmin ? "Mit niemandem" : "Nur du";
  return data.shares.map((entry) => `${entry.name} (${entry.access === "edit" ? "Einsicht + Aufgaben" : "nur Einsicht"})`).join(", ");
}

function ClassSettings({ classInfo, access, studentCount, pastDue, onRoster, onShare, onClassChanged, onGradeChanged, onGone, onHide, onDeleted, onStudentsChanged }: {
  classInfo: ClassInfo;
  access: ClassAccess;
  studentCount: number;
  pastDue: readonly (string | null)[];
  onRoster: () => void;
  onShare: () => void;
  onClassChanged: (item: ClassInfo) => void;
  /** Jahrgang gespeichert (Lernstand neu laden) */
  onGradeChanged: (item: ClassInfo) => void;
  /** Betreuung abgegeben/übergeben */
  onGone: (item: ClassInfo) => void;
  /** Kind wieder aufgenommen: Klassendaten neu laden */
  onStudentsChanged: () => void;
  onHide: () => void;
  onDeleted: () => void;
}) {
  const canEdit = access === "owner" || access === "shared-edit";
  const isOwner = access === "owner";
  const asAdmin = !isOwner && classInfo.manageAsAdmin === true;
  /** teilen geht erst, wenn jemand die Klasse betreut */
  const mayShare = isOwner || (asAdmin && !!classInfo.ownerName);
  const { days, state, save } = useLessonDays(classInfo, onClassChanged);
  const grade = useClassGrade(classInfo, onGradeChanged);
  const level = useClassLevel(classInfo, onGradeChanged);
  const gradeAuto = classInfo.gradeAuto ?? null;
  const sharing = useSharing(classInfo.id, mayShare);
  const [dialog, setDialog] = useState<null | "transfer" | "release" | "delete" | "codes">(null);
  const [error, setError] = useState<string | null>(null);
  const name = formatClassName(classInfo.name);
  const guess = days.length === 0 ? guessLessonDays(pastDue) : [];
  const toggle = (day: number) => void save(days.includes(day) ? days.filter((item) => item !== day) : [...days, day].sort((a, b) => a - b));

  async function release() {
    setDialog(null);
    try { onGone(await api.releaseClass(classInfo.id)); } catch (err) { setError(accessError(err)); }
  }
  async function remove() {
    setDialog(null);
    try { await api.deleteClass(classInfo.id); onDeleted(); } catch (err) { setError(errorMessage(err)); }
  }

  return (
    <section className="settings-list" aria-label="Einstellungen der Klasse">
      {error && <ErrorBox message={error} />}
      <SettingsRow
        label={profil.stunden}
        action={state?.kind === "saved" ? <span className="state-ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> gespeichert</span> : state?.kind === "error" ? <span className="state-error" role="alert">{state.text}</span> : null}
      >
        {canEdit ? (
          <>
            <CheckChips className="day-chips" aria-label={profil.stunden} values={days} disabled={state?.kind === "saving"} onToggle={toggle} options={SCHOOL_WEEKDAYS.map((day) => ({ value: day, label: WEEKDAY_SHORT[day] }))} />
            <Hint>
              {days.length ? <>Für Termine „bis zur {profil.stunde}“ beim Verteilen.</> : <>Noch nicht eingestellt. Termine „bis zur {profil.stunde}“ werden beim Verteilen geschätzt.</>}
              {guess.length > 0 && <> Vorschlag: {lessonDaysLong(guess)} als {profil.tag}{guess.length > 1 ? "e" : ""}. <button type="button" className="link-button small" onClick={() => void save(guess)}>Übernehmen</button></>}
            </Hint>
          </>
        ) : <span>{days.length ? lessonDaysText(days) : "nicht eingestellt"}</span>}
      </SettingsRow>

      <SettingsRow
        label="Jahrgang"
        action={grade.state?.kind === "saved" ? <span className="state-ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> gespeichert</span> : grade.state?.kind === "error" ? <span className="state-error" role="alert">{grade.state.text}</span> : null}
      >
        {canEdit ? (
          <>
            <Select
              className="settings-select"
              aria-label="Jahrgang"
              value={grade.override === null ? "" : String(grade.override)}
              disabled={grade.state?.kind === "saving"}
              onChange={(value) => void grade.save(value ? Number(value) : null)}
              options={[{ value: "", label: `automatisch (${gradeAuto ?? "unbekannt"})` }, ...GRADE_CHOICES.map((value) => ({ value: String(value), label: String(value) }))]}
            />
            <Hint>Automatisch aus dem Klassennamen.</Hint>
          </>
        ) : <span>{classInfo.grade ?? "unbekannt"}{classInfo.gradeOverride == null ? " · automatisch" : ""}</span>}
      </SettingsRow>

      {hasNiveau(classInfo.grade) && (
        <SettingsRow
          label="Kursniveau"
          action={level.state?.kind === "saved" ? <span className="state-ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> gespeichert</span> : level.state?.kind === "error" ? <span className="state-error" role="alert">{level.state.text}</span> : null}
        >
          {canEdit ? (
            <>
              <Segment<"" | "gA" | "eA">
                size="sm"
                aria-label="Kursniveau"
                value={level.override ?? ""}
                disabled={level.state?.kind === "saving"}
                onChange={(value) => void level.save(value === "" ? null : value)}
                options={[
                  { value: "", label: `Automatisch (${classInfo.levelAuto ?? "nicht erkannt"})` },
                  { value: "gA", label: LEVEL_TEXT.gA },
                  { value: "eA", label: LEVEL_TEXT.eA },
                ]}
              />
              <Hint>Grundkurs: die Schüler:innen sehen keine Übungen nur für den Leistungskurs. Ohne Angabe sehen sie alles.</Hint>
            </>
          ) : <span>{classInfo.level ? LEVEL_TEXT[classInfo.level] : "nicht festgelegt"}{classInfo.levelOverride == null && classInfo.levelAuto ? " · automatisch" : ""}</span>}
        </SettingsRow>
      )}

      <SettingsRow label="Selbst gewählte Übungen">
        <FreiUebenEinstellung classId={classInfo.id} canEdit={canEdit} />
      </SettingsRow>

      <SettingsRow label="Knobeln und Spielen">
        <KnobelnEinstellung classId={classInfo.id} canEdit={canEdit} />
      </SettingsRow>

      <SettingsRow
        label="Schüler:innen"
        action={canEdit || access === "admin" ? <button type="button" className="button secondary small" onClick={onRoster}><Upload size={18} aria-hidden="true" /> Klassenliste importieren …</button> : undefined}
      >
        <span>{studentCount}{classInfo.source === "iserv" ? " · aus IServ" : classInfo.source === "demo" ? " · Beispieldaten" : ""}</span>
        {canEdit && <RemovedStudents classId={classInfo.id} onRestored={onStudentsChanged} />}
        {(canEdit || access === "admin") && studentCount > 0 && (
          <p className="lc-entry">
            <button type="button" className="button secondary small" onClick={() => setDialog("codes")}><KeyRound size={18} aria-hidden="true" /> Anmeldecodes …</button>
            <span className="muted small-print">für Kinder ohne IServ-Zugang</span>
          </p>
        )}
        {studentCount > 0 && <ClassCodesLink classId={classInfo.id} />}
      </SettingsRow>

      <SettingsRow label="Challenges">
        <ChallengePrefs classId={classInfo.id} canEdit={canEdit} />
      </SettingsRow>

      <SettingsRow
        label="Geteilt mit"
        action={mayShare ? <button type="button" className="button secondary small" onClick={onShare}><Share2 size={18} aria-hidden="true" /> Klasse teilen …</button> : undefined}
      >
        {mayShare ? (
          <>
            <span>{sharingText(sharing.data, asAdmin)}</span>
            <span className="muted small-print">{asAdmin ? "Fällt die Lehrkraft nur kurz aus, teile die Klasse mit der Vertretung. Das steht mit deinem Namen im Protokoll." : "Andere Lehrkräfte sehen Namen und Ergebnisse erst, wenn du die Klasse mit ihnen teilst."}</span>
          </>
        ) : (
          <span className="access-line"><AccessBadge access={access} /> {classInfo.ownerName ? (access === "admin" ? `Lehrkraft: ${classInfo.ownerName}` : `geteilt von ${classInfo.ownerName}`) : (access === "admin" ? "" : "geteilt")}</span>
        )}
      </SettingsRow>

      <SettingsRow
        label="Betreuung"
        action={isOwner ? (
          <>
            <button type="button" className="button secondary small" onClick={() => setDialog("transfer")}>Übergeben …</button>
            <button type="button" className="button ghost small danger-text" onClick={() => setDialog("release")}>Betreuung beenden …</button>
          </>
        ) : asAdmin ? <button type="button" className="button secondary small" onClick={() => setDialog("transfer")}>Übergeben …</button> : undefined}
      >
        <span>{isOwner ? `Du betreust ${name}.` : classInfo.ownerName ? `${classInfo.ownerName} betreut ${name}.` : "noch niemand"}</span>
        <span className="muted small-print">Wer betreut, entscheidet, mit wem die Klasse geteilt wird.</span>
      </SettingsRow>

      <SettingsRow
        label="Meine Liste"
        action={(
          <>
            <button type="button" className="button secondary small" onClick={onHide}><EyeOff size={18} aria-hidden="true" /> Aus meiner Liste ausblenden</button>
            {classInfo.canDelete && <button type="button" className="button ghost small danger-text" onClick={() => setDialog("delete")}><Trash2 size={18} aria-hidden="true" /> Klasse löschen …</button>}
          </>
        )}
      >
        <span className="muted small-print">Zugriff, Aufgaben und Ergebnisse bleiben bestehen.</span>
      </SettingsRow>

      {dialog === "transfer" && <TransferDialog item={classInfo} asAdmin={asAdmin} onClose={() => setDialog(null)} onChanged={(item) => { setDialog(null); if (asAdmin) { onClassChanged(item); void sharing.reload(); } else onGone(item); }} />}
      {dialog === "release" && (
        <ConfirmDialog
          title="Betreuung beenden?"
          text={`Du siehst ${name} danach nicht mehr. Aufgaben und Ergebnisse der Schüler:innen bleiben erhalten, bis jemand die Klasse übernimmt.`}
          confirmLabel="Betreuung beenden"
          danger
          onCancel={() => setDialog(null)}
          onConfirm={() => void release()}
        />
      )}
      {dialog === "codes" && <LoginCodesDialog classId={classInfo.id} className={name} onClose={() => setDialog(null)} />}
      {dialog === "delete" && <DeleteClassDialog item={classInfo} onCancel={() => setDialog(null)} onConfirm={() => void remove()} />}
    </section>
  );
}

function RosterDialog({ classId, onClose, onImported }: { classId: string; onClose: () => void; onImported: (added: number) => void }) {
  const [csv, setCsv] = useState("");
  useUngespeichert(csv.trim() !== "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function readFile(file: File | undefined) {
    if (!file) return;
    try { setCsv(await file.text()); } catch { setError("Die Datei konnte nicht gelesen werden."); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!csv.trim()) { setError("Bitte wähle eine CSV-Datei aus oder füge die Liste ein."); return; }
    setBusy(true);
    setError(null);
    try {
      const result = await api.importRoster(classId, csv);
      onImported(result.added);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Klassenliste importieren" onClose={onClose} wide>
      <form className="form" onSubmit={submit}>
        <p>Exportiere die Schüler:innen in IServ als CSV-Datei (Verwaltung → Benutzer → Exportieren) und wähle sie hier aus, oder füge den Inhalt ein. Erkannt werden Spalten wie Vorname, Nachname, Account und E-Mail.</p>
        <label className="field">
          <span>CSV-Datei</span>
          <input type="file" accept=".csv,text/csv,text/plain" onChange={(event) => void readFile(event.target.files?.[0])} />
        </label>
        <label className="field">
          <span>oder Inhalt einfügen</span>
          <textarea rows={8} value={csv} onChange={(event) => setCsv(event.target.value)} placeholder={"Nachname;Vorname;Account\nMuster;Mia;mia.muster"} />
        </label>
        {error && <ErrorBox message={error} />}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={busy}>{busy ? "Wird importiert …" : "Importieren"}</button>
        </div>
      </form>
    </Dialog>
  );
}

