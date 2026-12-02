// Startseite der Lehrkraft (PLAN-LERNSTAND-2, UI-Plan P4): links „Jetzt wichtig“ über alle Klassen (Kern-Baustein NowList, derselbe
// wie im Klassen-Überblick), „Meine Klassen“ (Karte mit beschrifteten Zahlen und drei Klickzielen: Klasse, Kapitel, Warnzahl) und
// „Nächste Termine“; rechts die Woche und „Zuletzt geübt“. Keine Ranglisten, keine Rundenpunkte, dieselben Wörter wie die Klassenseiten.
import { BEGRIFF } from "@schule/kern/src/shared/begriffe";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, Check, CircleDot, Flag, Users } from "lucide-react";
import { STUCK_HINT_LEVEL, STUCK_RECENT_DAYS } from "@schule/kurse/src/shared/course-stand";
import type { CourseStuckKid } from "@schule/kurse/src/shared/course-teacher";
import type { ClassInfo, DashboardActivity, DashboardAssignment, DashboardGroup, LiveActivity, TeacherDashboard } from "../shared/api-types";
import { problemWhy, type ProblemRef, type TeacherLernstandOverview } from "../shared/lernstand";
import { InfoTip, PraiseButton, ProblemPopup } from "@schule/kern/src/ui/lernstand/LernstandTab";
import { followUpIcon, followUpEntry, homeworkEntry, inNowWindow, NowPanel, praiseEntry, problemEntry, questionEntry, SkNowPanel, type NowEntry } from "@schule/kern/src/ui/NowList";
import { NextDates, SkNextDates, type DateRow } from "@schule/kern/src/ui/NextDates";
import { useRangePreset } from "@schule/kern/src/ui/lernstand/parts";
import type { RangePreset } from "../shared/lernstand";
import { freeDayName, holidayNote, nextLessonDay, wdDate } from "@schule/kern/src/shared/lessons";
import { api, errorMessage } from "../api";
import { hasNiveau } from "@schule/kern/src/shared/grades";
import { ChapterLine } from "@schule/kern/src/ui/lernstand/ChapterLine";
import { aufgaben, daysUntil, ErrorBox, formatClassName } from "@schule/kern/src/ui/common";
import { GradeBadge } from "@schule/kern/src/ui/Grade";
import { WeekPanel } from "@schule/kern/src/ui/WeekPanel";
import { Reveal, Sk, SkPanel, useGate } from "@schule/kern/src/ui/Skeleton";
import { Panel, RunsDialog, type RunsTarget } from "@schule/kern/src/ui/DashboardPanels";
import { useEntryState } from "@schule/kern/src/ui/returnTo";
import { href, navigate, type StudentFrom } from "./router";
import { Empty, PageHead } from "@schule/kern/src/ui/layout";
import { DueDialog } from "@schule/kern/src/ui/DueDialog";
import { shortDue } from "@schule/kern/src/ui/assign/service";
import { useShortNamesFor } from "@schule/kern/src/ui/kidNames";
import { useQuestionCounts } from "@schule/kern/src/ui/TeacherQuestions";
import { lernstandApi } from "@schule/kern/src/ui/lernstand/api";
import { KidBar } from "@schule/kern/src/ui/lernstand/Status";
import { LiveDot, liveProgress, useLive } from "@schule/kern/src/ui/live";
import { courseStuckEntry } from "@schule/kurse/src/ui/teacher-course/nowCourse";
import { CourseCellDialog } from "@schule/kurse/src/ui/teacher-course/CourseCellDialog";
import "@schule/kern/src/ui/dashboard-home.css";
import "@schule/kurse/src/ui/teacher-course/class-course-panel.css";
import { profil } from "@schule/kern/src/shared/profil";

type HomeworkRow = { key: string; due: string | null; a: DashboardAssignment | null; g: DashboardGroup | null };

const dayDiff = (due: string) => daysUntil(due);
/** Tage bis Sonntag der laufenden Woche (Montag = 6, Sonntag = 0) */
const daysToSunday = () => 6 - ((new Date().getDay() + 6) % 7);
const bucketOf = (due: string | null): "heute" | "morgen" | "woche" | "naechste" | "spaeter" | "vorbei" => {
  if (!due) return "spaeter";
  const n = dayDiff(due);
  if (n < 0) return "vorbei";
  if (n === 0) return "heute";
  if (n === 1) return "morgen";
  const sunday = daysToSunday();
  return n <= sunday ? "woche" : n <= sunday + 7 ? "naechste" : "spaeter";
};
/** jede Hausaufgabe führt auf ihre Seite: Übung → Hausaufgabenseite, Serie → Serienseite, Plan → Planseite, sonst „Verteilt“ */
const homeworkHref = (row: HomeworkRow): string => {
  if (row.a) {
    if (row.a.kind !== "worksheet") return href.teacherHomework(row.a.classId, row.a.id);
    if (row.a.worksheetId) return href.teacherSeriesOverview(row.a.classId, row.a.worksheetId);
    return href.teacherClass(row.a.classId, "aufgaben");
  }
  const g = row.g!;
  return g.kind === "plan" && g.sheetId ? href.teacherPlanOverview(g.classId, g.sheetId) : href.teacherClass(g.classId, "aufgaben");
};
const homeworkRows = (data: TeacherDashboard): HomeworkRow[] => [
  ...data.assignments.map((item) => ({ key: item.id, due: item.dueDate, a: item as DashboardAssignment | null, g: null as DashboardGroup | null })),
  ...(data.groups ?? []).map((item) => ({ key: "g" + item.id, due: item.dueDate, a: null, g: item })),
];

/** Fristen von offenen Hausaufgaben, die in Ferien oder auf Feiertage fallen: Hinweis mit Link zur Hausaufgabe und zum Termin ändern */
function BreakDue({ rows, many, classes, onChanged }: { rows: HomeworkRow[]; many: boolean; classes: ClassInfo[]; onChanged: (text: string) => void }) {
  const [edit, setEdit] = useState<HomeworkRow | null>(null);
  const editItem = edit && (edit.a ?? edit.g)!;
  const editClass = editItem && classes.find((c) => c.id === editItem.classId);
  const hit = rows.filter((row) => row.due && bucketOf(row.due) !== "vorbei" && freeDayName(row.due));
  if (!hit.length) return null;
  const names = [...new Set(hit.map((row) => freeDayName(row.due!)!))];
  return (
    <div className="dash-break" role="status">
      <p className="dash-break-head"><CalendarDays size={16} aria-hidden="true" /> <span><strong>{hit.length === 1 ? "1 Frist liegt" : `${hit.length} Fristen liegen`} in den {names.length === 1 && names[0] !== "Feiertag" ? names[0] : "Ferien"}</strong>{names.length === 1 && names[0] === "Feiertag" ? " (Feiertag)" : ""}, die Schüler:innen haben dann keine {profil.stunde}.</span></p>
      <ul>
        {hit.map((row) => {
          const item = (row.a ?? row.g)!;
          return (
            <li key={row.key}>
              <button type="button" className="button secondary small" aria-label={`Termin ändern: ${item.title}`} onClick={() => setEdit(row)}>
                Termin ändern …{hit.length > 1 && <span className="dash-break-what muted"> {many && <>{formatClassName(item.className)}: </>}{item.title}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {edit && editItem && editClass && (
        <DueDialog
          classInfo={editClass}
          title={editItem.title}
          current={edit.due}
          onClose={() => setEdit(null)}
          onSave={async (dueDate) => {
            if (edit.g) await api.setGroupDue(edit.g.id, dueDate);
            else await api.setAssignmentDue(edit.a!.id, dueDate);
            setEdit(null);
            onChanged(`Neuer Termin für „${editItem.title}“: bis ${shortDue(dueDate)}.`);
          }}
        />
      )}
    </div>
  );
}

/** „Zuletzt geübt“: so viele Zeilen, „Mehr zeigen“ je 20 weitere */
const RECENT_FIRST = 8;
const RECENT_MORE = 20;
/** Runden derselben Person an derselben Übung gehören zusammen, wenn zwischen ihnen höchstens so viel Zeit liegt */
const RECENT_GAP_MS = 12 * 3_600_000;

const relative = (iso: string): string => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "gerade eben";
  if (minutes < 60) return `vor ${minutes} Min.`;
  const hours = Math.round(minutes / 60);
  // Kalendertage statt 24-h-Blöcke: „gestern“ nur für den Vortag
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(new Date()) - day(new Date(iso))) / 86_400_000);
  if (days === 0) return `vor ${hours} Std.`;
  if (days === 1) return "gestern";
  if (days < 7) return `vor ${days} Tagen`;
  return new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" });
};

/** eine Zeile in „Zuletzt geübt“: eine oder mehrere Runden (neueste zuerst in `rounds`) */
type RecentRow = { key: string; rounds: DashboardActivity[]; last: DashboardActivity; best: number; tasks: number };

/** Aufeinanderfolgende Runden derselben Person an derselben Übung (ohne andere Übung dieser Person dazwischen) → eine Zeile.
 *  Eingabe: neueste zuerst. Die Zeile steht an der Stelle ihrer neuesten Runde. */
function groupRecent(list: readonly DashboardActivity[]): RecentRow[] {
  const rows: RecentRow[] = [];
  const open = new Map<string, RecentRow>(); // Person → ihre zuletzt (= neueste) begonnene Zeile
  for (const item of list) {
    const key = item.studentId + ":" + (item.kind === "level" ? "level:" + (item.taskId ?? item.title) : (item.blockId ?? item.worksheetId ?? item.title));
    const row = open.get(item.studentId);
    if (row && row.key === key && new Date(row.rounds[row.rounds.length - 1].at).getTime() - new Date(item.at).getTime() <= RECENT_GAP_MS) {
      row.rounds.push(item);
      row.best = Math.max(row.best, item.score);
      row.tasks += item.tasks;
      continue;
    }
    const next: RecentRow = { key, rounds: [item], last: item, best: item.score, tasks: item.tasks };
    rows.push(next);
    open.set(item.studentId, next);
  }
  return rows;
}

/** `compact` (Klassen-Übersicht): derselbe Titel „Zuletzt geübt“ wie auf der Startseite, höchstens `compact` Zeilen insgesamt (wer übt, zählt mit), kein „Mehr zeigen“ */
export function RecentPanel({ items, many, live, compact, kidFrom = { kind: "start" } }: { items: readonly DashboardActivity[]; many: boolean; /** „übt gerade“ (server/live.ts), oben */ live: LiveActivity | null; compact?: number;
  /** Herkunft für die Seite der Schüler:in: Start bzw. Klassen-Überblick */ kidFrom?: StudentFrom }) {
  const [shownState, setShown] = useEntryState("dash.recent", RECENT_FIRST);
  const [cell, setCell] = useState<DashboardActivity | null>(null);
  const openRuns = (a: DashboardActivity) => a.kind === "level" && a.taskId ? setCell(a) : setRuns({ classId: a.classId, studentId: a.studentId, name: a.studentName, title: a.title, blockId: a.blockId, worksheetId: a.worksheetId });
  const [runs, setRuns] = useState<RunsTarget | null>(null);
  const rows = groupRecent(items);
  const running = (live?.students ?? []).filter((s) => s.state === "uebt").slice(0, compact ?? Infinity);
  const shown = compact ? Math.max(2, compact - running.length) : shownState;
  const short = useShortNamesFor([...running, ...items].map((a) => ({ classId: a.classId, studentId: a.studentId, name: a.studentName })));
  const shortOf = (a: { classId: string; studentId: string; studentName: string }) => short({ classId: a.classId, studentId: a.studentId, name: a.studentName });
  return (
    <Panel
      title={BEGRIFF.zuletztAktiv}
      className="dash-recent"
      foot={!compact && rows.length > shown ? <button type="button" className="button ghost small" onClick={() => setShown((n) => n + RECENT_MORE)}>Mehr zeigen</button> : undefined}
    >
      {running.length > 0 && (
        <ul className="dash-list dash-live" aria-label="Übt gerade">
          {running.map((s) => {
            const progress = liveProgress(s);
            return (
              <li key={s.studentId}>
                <a className="dash-lrow" href={href.teacherStudent(s.classId, s.studentId, "kapitel", "alle", { from: kidFrom })}>
                  <span className="dash-lico"><LiveDot s={s} label={false} /></span>
                  <span className="dash-rmain">
                    <span className="dash-rtop"><strong>{shortOf(s)}</strong><span className="dash-lstate">übt gerade</span></span>
                    <span className="dash-rtitle">{s.title}</span>
                    <span className="dash-rmeta">{many && <>{formatClassName(s.className)} · </>}{s.homework ? "Hausaufgabe · " : ""}{progress}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {rows.length === 0 ? (running.length ? null : <p className="muted">Noch keine Aktivitäten.</p>) : (
        <ul className="dash-list">
          {rows.slice(0, shown).map((row) => {
            const { last } = row;
            const n = row.rounds.length;
            return (
              <li key={row.key + last.at}>
                {/* schmale rechte Spalte: Ring links, Name und Zeit in einer Zeile, Übung darunter (höchstens zwei Zeilen).
                    Name → Seite der Schüler:in, Übung (und Ring) → Protokoll dieser Runden */}
                <div className="dash-row dash-rrow">
                  <button type="button" className="dash-rbadge" aria-label={`${last.kind === "level" ? "Level ansehen" : "Protokoll"}: ${last.studentName}, ${last.title}`} onClick={() => openRuns(last)}>
                    {last.kind === "level"
                      ? <span className={"dash-lvl " + (row.rounds.some((r) => r.levelStatus === "success") ? "ok" : "")} aria-hidden="true">{row.rounds.some((r) => r.levelStatus === "success") ? <Check size={17} strokeWidth={3} /> : <CircleDot size={15} />}</span>
                      : <GradeBadge score={row.best} size={30} label={false} />}
                  </button>
                  <span className="dash-rmain">
                    <span className="dash-rtop">
                      <a className="dash-rname" href={href.teacherStudent(last.classId, last.studentId, "kapitel", "alle", { from: kidFrom })}><strong>{shortOf(last)}</strong></a>
                      <span className="dash-rtime">{relative(last.at)}</span>
                    </span>
                    <button type="button" className="dash-rtitle" onClick={() => openRuns(last)}>{last.kind === "level" ? `Kurs · ${last.title}` : last.title}</button>
                    <span className="dash-rmeta">{many && <>{formatClassName(last.className)} · </>}{last.kind === "level"
                      ? `${row.rounds.some((r) => r.levelStatus === "success") ? "geschafft · " : ""}${n} ${n === 1 ? "Versuch" : "Versuche"}`
                      : <>{n > 1 ? `${n} Runden · ` : ""}{aufgaben(row.tasks)}</>}</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {runs && <RunsDialog runs={runs} onClose={() => setRuns(null)} />}
      {cell?.taskId && <CourseCellDialog classId={cell.classId} studentId={cell.studentId} taskId={cell.taskId} onClose={() => setCell(null)} />}
    </Panel>
  );
}

/** „Nächste Termine“ der Startseite (ersetzt das frühere Panel „Hausaufgaben“): offene Hausaufgaben, Serien und Pläne ab heute */
function DatesPanel({ data, many, onChanged }: { data: TeacherDashboard; many: boolean; onChanged: (text: string) => void }) {
  const rows = homeworkRows(data);
  const dates: DateRow[] = rows.filter((row) => row.due).map((row) => {
    const item = (row.a ?? row.g)!;
    return {
      key: row.key, title: item.title, due: row.due!, href: homeworkHref(row), done: item.doneCount, total: item.studentCount, className: item.className,
      kind: row.g ? (row.g.kind === "plan" ? "Plan" : `${row.g.partCount} ${row.g.partCount === 1 ? "Übung" : "Übungen"}`) : row.a!.kind === "worksheet" ? "Serie" : undefined,
    };
  });
  return <NextDates rows={dates} many={many} className="dash-dates" head={<BreakDue rows={rows} many={many} classes={data.classes} onChanged={onChanged} />} />;
}

const isoToday = () => new Date().toLocaleDateString("sv-SE");

/** „heute“, „morgen“ oder Wochentag mit Datum (Di 3.11.) */
function lessonWords(day: string): string {
  const n = daysUntil(day);
  return n === 0 ? "heute" : n === 1 ? "morgen" : wdDate(day);
}

/** „Jetzt wichtig“ über alle Klassen (Kern-Baustein): Fragen, fällige Hausaufgaben (±2 Tage, auch Pläne), häufige Fehler, Lange nicht geübt, Lob passt */
function StartNow({ data, overview, questions, many, preset, onPreset }: { data: TeacherDashboard; overview: TeacherLernstandOverview | null; questions: ReturnType<typeof useQuestionCounts>; many: boolean; preset: RangePreset; onPreset: (value: RangePreset) => void }) {
  const [problem, setProblem] = useState<{ classId: string; ref: ProblemRef } | null>(null);
  const [course, setCourse] = useState<CourseStuckKid | null>(null);
  // Kurznamen („Lea K.“) je Klasse eindeutig
  const short = useShortNamesFor((overview?.classes ?? []).flatMap((c) => [
    ...c.followUp.map((f) => ({ classId: c.classId, studentId: f.studentId, name: f.name })),
    ...c.praise.map((f) => ({ classId: c.classId, studentId: f.studentId, name: f.name })),
  ]).concat((data.courseStuck ?? []).map((k) => ({ classId: k.classId, studentId: k.studentId, name: k.name }))));
  const entries: NowEntry[] = [];
  for (const row of homeworkRows(data)) {
    const item = (row.a ?? row.g)!;
    const missing = item.studentCount - item.doneCount;
    if (!inNowWindow(row.due) || missing <= 0) continue;
    entries.push(homeworkEntry({ key: row.key, classId: item.classId, className: item.className, title: item.title, due: row.due, missing, total: item.studentCount, href: homeworkHref(row) }));
  }
  for (const q of questions?.byClass ?? []) {
    if (q.newCount) entries.push(questionEntry({ classId: q.classId, className: q.className, count: q.newCount, href: href.teacherQuestions(q.classId) }));
  }
  for (const c of overview?.classes ?? []) {
    for (const p of c.problems.slice(0, 2)) {
      entries.push(problemEntry({ classId: c.classId, className: c.name, blockId: p.blockId, title: p.title, kids: p.kids, why: problemWhy(p) + (p.names?.length ? `: ${p.names.join(", ")}` : ""), href: href.lernstandErrors(c.classId, [p.blockId]), onRepeat: () => setProblem({ classId: c.classId, ref: p }) }));
    }
    if (c.followUp.length) {
      entries.push(followUpEntry({ classId: c.classId, className: c.name, list: c.followUp, short: (f) => short({ classId: c.classId, studentId: f.studentId, name: f.name }), href: href.lernstandKids(c.classId, "lange") }));
    }
    if (c.praise.length) {
      entries.push(praiseEntry({ classId: c.classId, className: c.name, names: c.praise, short: (n) => short({ classId: c.classId, studentId: n.studentId, name: n.name }), href: href.lernstandKids(c.classId, "loben"), button: <PraiseButton classId={c.classId} names={c.praise} icon={false} /> }));
    }
  }
  // Schüler:innen, die in einem Kurs-Level hängen: eigene Zeilen (Art „Kurs“); bei Kappung des Servers ein Resthinweis
  for (const k of data.courseStuck ?? []) {
    const name = short({ classId: k.classId, studentId: k.studentId, name: k.name });
    const open = () => setCourse(k);
    entries.push(courseStuckEntry(k, { shortName: name, many: true, onOpen: open }));
  }
  const courseMore = Math.max(0, (data.courseStuckTotal ?? 0) - (data.courseStuck?.length ?? 0));
  return (
    <>
      <NowPanel
        entries={entries}
        many={many}
        loading={!overview}
        className="dash-now"
        info={<InfoTip title="Jetzt wichtig" text={["Was jetzt Aufmerksamkeit braucht, klassenübergreifend.", `Häufige Fehler: gewählter Zeitraum. „Hängt“ im Kurs: nicht geschafft, viele Abgaben oder Tipp ${STUCK_HINT_LEVEL}, letzte Abgabe höchstens ${STUCK_RECENT_DAYS} Tage her.`]} />}
        range={{ value: preset === "frei" ? "jahr" : preset, onChange: onPreset }}
        empty="Gerade nichts Dringendes: keine fällige Hausaufgabe, keine häufigen Fehler, alle üben."
      />
      {courseMore > 0 && <p className="muted small-print">+ {courseMore} weitere {courseMore === 1 ? "Schüler:in hängt" : "Schüler:innen hängen"} in Kursen.</p>}
      {problem && <ProblemPopup classId={problem.classId} problem={problem.ref} classes={data.classes} preset={preset} onClose={() => setProblem(null)} />}
      {course && <CourseCellDialog classId={course.classId} studentId={course.studentId} taskId={course.taskId} onClose={() => setCourse(null)} />}
    </>
  );
}

/** „Meine Klassen“ als graue Karten: je Klasse eine Karte im selben Raster; mit Kapitel hoch (Kapitel, Grund, Zählung, geübt,
 *  Warnzahlen), ohne Kapitel niedrig. Solange der Lernstand fehlt, gilt jede Klasse als „mit Kapitel“ */
function SkClasses({ tall }: { tall: readonly boolean[] }) {
  return (
    <Panel title="Meine Klassen" className="dash-classes sk-panel">
      <ul className="dash-class-grid" aria-hidden="true">
        {tall.map((big, i) => (
          <li key={i}>
            <div className="dash-class-card dash-class-sk">
              <span className="dash-top">
                <Sk w={90} h={26} />
                {big ? <Sk w="75%" h={22} /> : <Sk w="55%" h={18} />}
              </span>
              <span className="dash-zone">
                {big && <><Sk h={10} style={{ borderRadius: 999 }} /><Sk w="60%" h={16} /></>}
                <Sk w="70%" h={26} style={{ borderRadius: 999 }} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** Graue Flächen in der Form der Übersicht, bis Klassen, Lernstand, Fragen und „Zuletzt geübt“ da sind */
function DashboardSkeleton({ tall }: { tall: readonly boolean[] }) {
  return (
    <div className="dash-grid" role="status" aria-label="Wird geladen">
      <div className="dash-col">
        <SkNowPanel className="dash-now" />
        <SkClasses tall={tall} />
        <SkNextDates className="dash-dates" rows={3} />
      </div>
      <div className="dash-col">
        <SkPanel title="Diese Woche" className="dash-week" h={150} />
        <SkPanel title={BEGRIFF.zuletztAktiv} className="dash-recent" rows={5} />
      </div>
    </div>
  );
}

export function Dashboard() {
  const [data, setData] = useState<TeacherDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const questions = useQuestionCounts("home");
  const [overview, setOverview] = useState<TeacherLernstandOverview | null>(null);
  // Zeitraum der häufigen Fehler: derselbe gemerkte Wert wie im Lernstand (nicht mehr fest „seit Schuljahresbeginn“)
  const [preset, setPreset] = useRangePreset();
  const [notice, setNotice] = useState<string | null>(null);
  const live = useLive();
  const load = async () => {
    setError(null);
    try { setData(await api.dashboard()); } catch (err) { setError(errorMessage(err)); }
  };
  useEffect(() => { void load(); }, []);
  // anderer Zeitraum: die Karten behalten ihre Zahlen, nur „Jetzt wichtig“ zeigt graue Zeilen, bis die neuen Daten da sind
  const [overviewBusy, setOverviewBusy] = useState(true);
  useEffect(() => {
    let alive = true;
    setOverviewBusy(true);
    lernstandApi.overview(preset)
      .then((o) => { if (alive) setOverview(o); })
      .catch(() => { if (alive) setOverview((old) => old ?? { classes: [] }); })
      .finally(() => { if (alive) setOverviewBusy(false); });
    return () => { alive = false; };
  }, [preset]);
  // „Zuletzt geübt“ aktuell halten: bei jedem Live-Takt (alle 45 s, nur sichtbarer Tab) still neu laden – fertige Runden
  // erscheinen, „übt gerade“ wandert in die Liste; Fehler dabei nicht anzeigen (beim nächsten Takt neuer Versuch)
  const liveTicks = useRef(0);
  useEffect(() => {
    if (!live || liveTicks.current++ === 0) return;
    api.dashboard().then(setData).catch(() => { /* still */ });
  }, [live]);
  // „vor 5 Min.“ → „vor 6 Min.“: Zeitangaben jede halbe Minute neu berechnen
  const [, setClock] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") setClock((n) => n + 1); }, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = isoToday();
  // Klassen mit Unterrichtsstunde heute zuerst, dann nach nächster Stunde; ohne Stunden alphabetisch ans Ende
  const classes = (data?.classes ?? []).map((item) => ({ item, ov: overview?.classes.find((c) => c.classId === item.id), next: nextLessonDay(item.lessonDays ?? [], today) }))
    .sort((x, y) => (x.next ?? "9999").localeCompare(y.next ?? "9999") || x.item.name.localeCompare(y.item.name, "de", { numeric: true }));
  // Erst alles zusammen zeigen (graue Flächen an den Endplätzen), damit Karten nicht nachträglich dazwischenrutschen; höchstens 3 Sekunden
  // einmal gezeigt, bleibt die Seite stehen (ein anderer Zeitraum lädt nur „Jetzt wichtig“ neu)
  const gate = useGate((data !== null || error !== null) && overview !== null && live !== null && questions !== null, 3000);
  const shownOnce = useRef(false);
  if (gate) shownOnce.current = true;
  const ready = gate || shownOnce.current;
  const note = holidayNote(today);
  const many = (data?.classes.length ?? 0) > 1;
  return (
    <main className="page teacher-page page--wide dashboard">
      <PageHead
        title={BEGRIFF.start}
        meta={<><span>{wdDate(today)}</span><span>{ready && data ? (data.classes.length === 1 ? "1 Klasse" : `${data.classes.length} Klassen`) : "\u00a0"}</span></>}
      />
      {note && (
        <p className="dash-holiday" role="status"><CalendarDays size={16} aria-hidden="true" /> {note}</p>
      )}
      {notice && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> {notice}</p>}
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!ready && !error && <DashboardSkeleton tall={data ? classes.map(({ ov }) => !overview || !!ov?.chapter) : [true, true]} />}
      {ready && data && data.classes.length === 0 && data.assignments.length === 0 && (
        <Empty icon={<Users size={28} />} title="Noch keine Aufgaben gestellt." text="Wähle eine Klasse und verteile die erste Aufgabe.">
          <a className="button primary" href={href.teacherClasses()}>Zu den Klassen</a>
        </Empty>
      )}
      {ready && data && (data.classes.length > 0 || data.assignments.length > 0) && (
        <Reveal className="dash-grid">
          <div className="dash-col">
            <StartNow data={data} overview={overviewBusy ? null : overview} questions={questions} many={many} preset={preset} onPreset={setPreset} />
            <Panel title="Meine Klassen" className="dash-classes">
              {data.classes.length === 0 ? <p className="muted">Noch keine Klassen mit Aufgaben.</p> : (
                <ul className="dash-class-grid">
                  {classes.map(({ item, ov, next }) => {
                    const since = ov?.lastLesson && ov.sinceLesson ? ov.sinceLesson : null;
                    // beschriftete Zahl statt Symbol: „Seit Di 3.11. geübt: 8 von 10“ (Schüler:innen; die Zählung darüber zählt auch
                    // Schüler:innen, deshalb hier keine Zahl von Übungen daneben)
                    const practiced = since && ov?.lastLesson ? since.practiced : item.activeThisWeek;
                    const students = since && ov?.lastLesson ? ov.students : item.studentCount;
                    const practicedLine = ov && students > 0 ? (
                      <span className="dash-practiced">
                        {since && ov.lastLesson ? `Seit ${wdDate(ov.lastLesson)}` : "Letzte 7 Tage"} geübt: <b>{practiced} von {students}</b>
                      </span>
                    ) : null;
                    return (
                      <li key={item.id}>
                        {/* drei Klickziele: Fläche und Name → Überblick der Klasse, Kapitelzeile → Tabelle des Kapitels, Warnzahl → gefilterte Liste */}
                        <div className="dash-class-card" onClick={(event) => { if (!(event.target as Element).closest("a, button")) navigate(href.teacherClass(item.id)); }}>
                          <span className="dash-top">
                              <span className="dash-class-head">
                                <a className="dash-class-link" href={href.teacherClass(item.id)}><strong className="dash-class-name">{formatClassName(item.name)}{item.level && <span className="badge ea" title={item.level === "eA" ? "Leistungskurs (erhöhtes Niveau)" : "Grundkurs"}>{item.level}</span>}</strong></a>
                                {next && <small className="muted dash-next" aria-label={`Nächste Stunde ${lessonWords(next)}`}>{lessonWords(next)}</small>}
                              </span>
                            {ov?.chapter && (
                              /* Kapitelzeile: Titel (Link zur Tabelle des Kapitels im Lernstand) und rundes Grund-Zeichen; Jahrgang nur bei Abweichung von der Klasse */
                              <ChapterLine chapter={ov.chapter} href={href.lernstandChapter(item.id, ov.chapter.key)} classGrade={item.grade} reason={ov.chapter.reason} due={ov.chapter.due} />
                            )}
                            {ov && !ov.chapter && <span className="dash-chapter-none">Noch kein Kapitel verteilt</span>}
                          </span>
                          {ov && (ov.chapter || practicedLine || ov.problems.length > 0 || ov.followUp.length > 0) && (
                            <span className="dash-zone">
                              {ov.chapter && <KidBar kids={ov.chapter.kids} size="md" sure={false} labelled />}
                              {(practicedLine || ov.problems.length > 0 || ov.followUp.length > 0) && (
                                <span className="dash-zone-row">
                                  {practicedLine}
                                  {(ov.problems.length > 0 || ov.followUp.length > 0) && (
                                    <span className="dash-flags">
                                        {ov.problems.length > 0 && <a className="dash-flag-link warn" href={href.lernstandErrors(item.id, ov.problems.map((p) => p.blockId))}><Flag size={13} aria-hidden="true" /> {ov.problems.length} {ov.problems.length === 1 ? "häufiger Fehler" : "häufige Fehler"}</a>}
                                        {ov.followUp.length > 0 && <a className="dash-flag-link" href={href.lernstandKids(item.id, "lange")}>{followUpIcon(ov.followUp, 13)} {ov.followUp.length} lange nicht geübt</a>}
                                    </span>
                                  )}
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                        {hasNiveau(item.grade) && !item.level && item.canAssign && (
                          <p className="niveau-hint">Kursniveau fehlt. Bis dahin sehen die Schüler:innen alle Inhalte. <a href={href.teacherClass(item.id, "einstellungen")}>Kursniveau festlegen</a></p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
            <DatesPanel data={data} many={many} onChanged={(text) => { setNotice(text); void load(); }} />
          </div>
          <div className="dash-col">
            <WeekPanel week={data.week} today={today} />
            <RecentPanel items={data.recent} many={many} live={live} />
          </div>
        </Reveal>
      )}
    </main>
  );
}
