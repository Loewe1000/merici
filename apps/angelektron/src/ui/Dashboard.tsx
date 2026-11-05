// Startseite der Lehrkraft (PLAN-LERNSTAND-2, Gutachten 21.10.2026): links „Jetzt wichtig“ über alle Klassen (je Zeile
// Klasse + genau eine Aktion) und die Hausaufgaben nach Termin; rechts „Meine Klassen“ mit nächster Unterrichtsstunde und
// „Kinder je Stand“ im aktuellen Kapitel. Keine Ranglisten, keine Rundenpunkte – dieselben Wörter wie die Klassenseiten.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Award, CalendarDays, Check, ChevronRight, CircleDot, ClipboardCheck, Flag, MessageCircleQuestion, UserX, Users } from "lucide-react";
import type { CourseStuckKid } from "@schule/kurse/src/shared/course-teacher";
import type { ClassInfo, DashboardActivity, DashboardAssignment, DashboardGroup, LiveActivity, TeacherDashboard } from "../shared/api-types";
import { problemWhy, type ProblemRef, type TeacherLernstandOverview } from "../shared/lernstand";
import { InfoTip, PraiseButton, ProblemPopup } from "./lernstand/LernstandTab";
import { freeDayName, holidayNote, nextLessonDay, wdDate } from "@schule/kern/src/shared/lessons";
import { api, errorMessage } from "../api";
import { hasNiveau } from "@schule/kern/src/shared/grades";
import { aufgaben, daysUntil, ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { GradeBadge } from "@schule/kern/src/ui/Grade";
import { WeekPanel } from "@schule/kern/src/ui/WeekPanel";
import { Panel, RunsDialog, type RunsTarget } from "@schule/kern/src/ui/DashboardPanels";
import { useEntryState } from "@schule/kern/src/ui/returnTo";
import { href } from "./router";
import { Empty, HomeworkTag, Meter, PageHead } from "@schule/kern/src/ui/layout";
import { DueDialog } from "@schule/kern/src/ui/DueDialog";
import { shortDue } from "@schule/kern/src/ui/assign/service";
import { KidsBadge } from "@schule/kern/src/ui/assign/KidPicker";
import { useShortNamesFor } from "@schule/kern/src/ui/kidNames";
import { useQuestionCounts } from "@schule/kern/src/ui/TeacherQuestions";
import { lernstandApi } from "./lernstand/api";
import { KidBar, StatusIcon, StatusKey } from "./lernstand/Status";
import { LiveDot, liveProgress, liveText, useLive } from "@schule/kern/src/ui/live";
import { StuckTip } from "@schule/kurse/src/ui/teacher-course/StuckTip";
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
const BUCKET_LABEL = { heute: "Heute fällig", morgen: "Morgen fällig", woche: "Diese Woche", naechste: "Nächste Woche", spaeter: "Später / ohne Termin", vorbei: "Vorbei (letzte 7 Tage)" } as const;
const homeworkHref = (row: HomeworkRow) => (row.a && row.a.kind !== "worksheet" ? href.teacherHomework(row.a.classId, row.a.id) : href.teacherClass((row.a ?? row.g)!.classId, "aufgaben"));

/** Kinder kurz: „Ben A., Jonas F. +2“ */
const kidNames = (names: readonly string[], max = 2) => names.slice(0, max).join(", ") + (names.length > max ? ` +${names.length - max}` : "");

/** „Nachfragen“ mit Grund: nicht angemeldet · noch nie geübt · länger nicht geübt (Gründe getrennt gezählt) */
type FollowUp = TeacherLernstandOverview["classes"][number]["followUp"];
const followUpReasons = (list: FollowUp) => {
  const never = list.filter((f) => f.never).length;
  const none = list.filter((f) => !f.never && !f.since).length;
  const pause = list.length - never - none;
  return [never && { key: "never", n: never, word: "nicht angemeldet" }, none && { key: "none", n: none, word: "noch nie geübt" }, pause && { key: "pause", n: pause, word: "länger nicht geübt" }].filter(Boolean) as { key: string; n: number; word: string }[];
};
const followUpIcon = (list: FollowUp) => (list.every((f) => f.never) ? <UserX size={17} aria-hidden="true" /> : <MessageCircleQuestion size={17} aria-hidden="true" />);
const followUpKidWords = (f: FollowUp[number], single: boolean, name: string) => (single && (f.never || !f.since) ? name : `${name} (${f.never ? "noch nie angemeldet" : !f.since ? "noch nie geübt" : `zuletzt ${wdDate(f.since)}`})`);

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

/** `compact` (Klassen-Übersicht): Titel „Gerade aktiv“, höchstens `compact` Zeilen insgesamt (wer übt, zählt mit), kein „Mehr zeigen“ */
export function RecentPanel({ items, many, live, compact }: { items: readonly DashboardActivity[]; many: boolean; /** „übt gerade“ (server/live.ts), oben */ live: LiveActivity | null; compact?: number }) {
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
      title={compact ? "Gerade aktiv" : "Zuletzt geübt"}
      className="dash-recent"
      foot={!compact && rows.length > shown ? <button type="button" className="button ghost small" onClick={() => setShown((n) => n + RECENT_MORE)}>Mehr zeigen</button> : undefined}
    >
      {running.length > 0 && (
        <ul className="dash-list dash-live" aria-label="Übt gerade">
          {running.map((s) => {
            const progress = liveProgress(s);
            return (
              <li key={s.studentId}>
                <a className="dash-lrow" href={href.teacherStudent(s.classId, s.studentId)} title={`${s.studentName} ${liveText(s)} · letzte Antwort ${relative(s.at)}. Klick: Seite der Schüler:in`}>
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
                      <a className="dash-rname" href={href.teacherStudent(last.classId, last.studentId)} title={`Seite von ${last.studentName}`}><strong>{shortOf(last)}</strong></a>
                      <span className="dash-rtime">{relative(last.at)}</span>
                    </span>
                    <button type="button" className="dash-rtitle" title={last.kind === "level" ? "Level dieses Kindes ansehen" : n > 1 ? `${n} Runden hintereinander; angezeigt wird die beste (${row.best} %), Zeit der letzten Runde. Klick: Protokoll` : "Protokoll dieser Übung öffnen"} onClick={() => openRuns(last)}>{last.kind === "level" ? `Kurs · ${last.title}` : last.title}</button>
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

/** Hausaufgaben nach Termin gruppiert: heute · morgen · diese Woche · später · vorbei */
function HomeworkPanel({ data, many, onChanged }: { data: TeacherDashboard; many: boolean; onChanged: (text: string) => void }) {
  const rows: HomeworkRow[] = [
    ...data.assignments.map((item) => ({ key: item.id, due: item.dueDate, a: item as DashboardAssignment | null, g: null as DashboardGroup | null })),
    ...(data.groups ?? []).map((item) => ({ key: "g" + item.id, due: item.dueDate, a: null, g: item })),
  ].sort((x, y) => (x.due === null ? 1 : 0) - (y.due === null ? 1 : 0) || (x.due ?? "").localeCompare(y.due ?? ""));
  const open = rows.filter((row) => bucketOf(row.due) !== "vorbei").length;
  const gone = data.withdrawnList ?? [];
  const narrow = useNarrow();
  if (rows.length === 0 && !data.withdrawnAssignments) return <p className="dash-assignments dash-hw-none muted">Keine Hausaufgaben offen.</p>;
  return (
    <Panel title="Hausaufgaben" count={rows.length} className="dash-assignments">
      {rows.length > 0 && <p className="muted small-print dash-count">{open} offen</p>}
      <BreakDue rows={rows} many={many} classes={data.classes} onChanged={onChanged} />
      {rows.length === 0 ? <p className="muted">Gerade keine Hausaufgaben offen.</p> : (
        (["heute", "morgen", "woche", "naechste", "spaeter", "vorbei"] as const).map((bucket) => {
          const items = rows.filter((row) => bucketOf(row.due) === bucket);
          if (!items.length) return null;
          // Handy: „Heute“, „Morgen“ und „Diese Woche“ offen, Späteres und Vorbeigegangenes eingeklappt
          const fold = narrow && (bucket === "spaeter" || bucket === "vorbei");
          const head = <>{BUCKET_LABEL[bucket]} <span className="muted">({items.length})</span></>;
          const Wrap = ({ children }: { children: ReactNode }) => fold
            ? <details className="dash-bucket dash-fold"><summary className="dash-subhead">{head}</summary>{children}</details>
            : <section className="dash-bucket"><h3 className={"dash-subhead" + (bucket === "heute" ? " hot" : "")}>{head}</h3>{children}</section>;
          return (
            <Wrap key={bucket}>
              <ul className="dash-list">
                {items.map((row) => {
                  const item = (row.a ?? row.g)!;
                  const missing = item.studentCount - item.doneCount;
                  return (
                    <li key={row.key}>
                      <a className="dash-row" href={homeworkHref(row)}>
                        {many && <span className="dash-class-chip">{formatClassName(item.className)}</span>}
                        <span className="dash-main">
                          <strong>{item.title}</strong>
                          <span className="dash-sub">
                            <span>{row.g ? (row.g.kind === "plan" ? "Trainingsplan" : `${row.g.partCount} ${row.g.partCount === 1 ? "Übung" : "Übungen"}`) : row.a!.kind === "worksheet" ? "Aufgabenserie" : "Übung"}</span>
                            <HomeworkTag due={item.dueDate} open={bucket !== "vorbei"} />
                                                        {item.recipients && <KidsBadge ids={item.recipients} />}
                          </span>
                          <span className="dash-progress">
                            <Meter value={item.doneCount} total={item.studentCount} />
                            <span className="small-print"><strong>{item.doneCount}/{item.studentCount}</strong> {item.dueDate && dayDiff(item.dueDate) > 0 ? "vorzeitig erledigt" : "erledigt"}{missing > 0 ? <span className="muted"> · {missing} offen</span> : ""}</span>
                          </span>
                        </span>
                        <ChevronRight size={20} aria-hidden="true" className="chapter-chevron" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </Wrap>
          );
        })
      )}
      {!!data.withdrawnAssignments && (
        <p className="muted small-print dash-more">
          {data.withdrawnAssignments === 1 ? "1 Hausaufgabe zurückgezogen" : `${data.withdrawnAssignments} Hausaufgaben zurückgezogen`}
          {gone.length > 0 && <>: {gone.map((item, index) => <span key={index}>{index > 0 && "; "}<a href={href.teacherClass(item.classId, "aufgaben")}>{item.title}</a> ({formatClassName(item.className)})</span>)}{data.withdrawnAssignments > gone.length && " u. a."}</>}
          {" "}– die Schüler:innen sehen sie nicht.
        </p>
      )}
    </Panel>
  );
}

/** schmaler Bildschirm (Handy) */
function useNarrow(): boolean {
  const q = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(max-width: 640px)") : null;
  const [narrow, setNarrow] = useState(!!q?.matches);
  useEffect(() => {
    if (!q) return;
    const on = () => setNarrow(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, [q]);
  return narrow;
}

const isoToday = () => new Date().toLocaleDateString("sv-SE");

/** „heute“, „morgen“ oder Wochentag mit Datum (Di 3.11.) */
function lessonWords(day: string): string {
  const n = daysUntil(day);
  return n === 0 ? "heute" : n === 1 ? "morgen" : wdDate(day);
}

type NowItem = { key: string; rank: number; icon: ReactNode; tone: string; classId: string; className: string; title: ReactNode; sub?: ReactNode; tip?: string; /** Titel als Link */ link?: string; action: { label: string; href: string } | { problem: ProblemRef } | { praise: { studentId: string; name: string; blocks: string[] }[] } | { course: CourseStuckKid } };

/** „Jetzt wichtig“ über alle Klassen: fällige Hausaufgaben, Fragen, Problemstellen, Nachfragen, Loben – je eine Aktion */
function NowPanel({ data, overview, questions, many }: { data: TeacherDashboard; overview: TeacherLernstandOverview | null; questions: ReturnType<typeof useQuestionCounts>; many: boolean }) {
  const [all, setAll] = useState(false);
  const [problem, setProblem] = useState<{ classId: string; ref: ProblemRef } | null>(null);
  const [course, setCourse] = useState<CourseStuckKid | null>(null);
  // Kurznamen („Lea K.“) je Klasse eindeutig; Namenslisten der häufigen Fehler kommen nur als Text (Konto-Nr. „n:…“)
  const short = useShortNamesFor((overview?.classes ?? []).flatMap((c) => [
    ...c.followUp.map((f) => ({ classId: c.classId, studentId: f.studentId, name: f.name })),
    ...c.praise.map((f) => ({ classId: c.classId, studentId: f.studentId, name: f.name })),
    ...c.problems.slice(0, 2).flatMap((p) => (p.names ?? []).map((name) => ({ classId: c.classId, studentId: "n:" + name, name }))),
  ]).concat((data.courseStuck ?? []).map((k) => ({ classId: k.classId, studentId: k.studentId, name: k.name }))));
  const items: NowItem[] = [];
  const homework: HomeworkRow[] = [
    ...data.assignments.map((item) => ({ key: item.id, due: item.dueDate, a: item as DashboardAssignment | null, g: null as DashboardGroup | null })),
    ...(data.groups ?? []).map((item) => ({ key: "g" + item.id, due: item.dueDate, a: null, g: item })),
  ];
  for (const row of homework) {
    const item = (row.a ?? row.g)!;
    const missing = item.studentCount - item.doneCount;
    if (!row.due || missing <= 0) continue;
    const n = dayDiff(row.due);
    if (n < -2 || n > 1) continue;
    items.push({
      key: "hw" + row.key, rank: n < 0 ? 0 : 1, icon: <ClipboardCheck size={17} aria-hidden="true" />, tone: "due", classId: item.classId, className: item.className,
      title: <>{item.title}</>, sub: <>{n < 0 ? `war fällig ${wdDate(row.due)}` : n === 0 ? "heute fällig" : "morgen fällig"} · {missing} von {item.studentCount} offen</>,
      link: homeworkHref(row), action: { label: "Ansehen ›", href: homeworkHref(row) },
    });
  }
  for (const q of questions?.byClass ?? []) {
    if (!q.newCount) continue;
    items.push({ key: "q" + q.classId, rank: 2, icon: <Flag size={17} aria-hidden="true" />, tone: "ask", classId: q.classId, className: q.className, title: <>{q.newCount === 1 ? "1 offene Frage" : `${q.newCount} offene Fragen`}</>, link: href.teacherQuestions(q.classId), action: { label: "Lesen ›", href: href.teacherQuestions(q.classId) } });
  }
  for (const c of overview?.classes ?? []) {
    for (const p of c.problems.slice(0, 2)) {
      items.push({ key: "p" + c.classId + p.blockId, rank: 3, icon: <Flag size={17} aria-hidden="true" />, tone: "problem", classId: c.classId, className: c.name, title: <>{p.title}</>, sub: <>Häufiger Fehler · {p.kids} {p.kids === 1 ? "Kind" : "Kinder"}</>, tip: problemWhy(p) + (p.names?.length ? `: ${p.names.join(", ")}` : ""), action: { problem: p } });
    }
    if (c.followUp.length) {
      const reasons = followUpReasons(c.followUp);
      const one = c.followUp.length === 1;
      const kid = (f: FollowUp[number]) => short({ classId: c.classId, studentId: f.studentId, name: f.name });
      const target = one ? href.teacherStudent(c.classId, c.followUp[0].studentId) : href.lernstand(c.classId, "kinder");
      const title = one ? `${reasons[0].word[0].toUpperCase() + reasons[0].word.slice(1)}: ${kid(c.followUp[0])}` : reasons.length === 1 ? `${c.followUp.length} ${reasons[0].word}` : `Nachfragen: ${c.followUp.length} Schüler:innen`;
      items.push({ key: "f" + c.classId, rank: 4, icon: followUpIcon(c.followUp), tone: "", classId: c.classId, className: c.name, title: <>{title}</>, sub: one ? undefined : <>{kidNames(c.followUp.map(kid), 3)}</>, tip: c.followUp.map((f) => followUpKidWords(f, false, f.name)).join(", "), link: target, action: { label: "Ansehen ›", href: target } });
    }
    if (c.praise.length) {
      items.push({ key: "l" + c.classId, rank: 5, icon: <Award size={17} aria-hidden="true" />, tone: "up", classId: c.classId, className: c.name, title: <>Lob: {c.praise.length} {c.praise.length === 1 ? "Schüler:in" : "Schüler:innen"}</>, sub: <>{kidNames(c.praise.map((n) => short({ classId: c.classId, studentId: n.studentId, name: n.name })), 3)}</>, tip: c.praise.map((n) => n.name).join(", "), action: { praise: c.praise } });
    }
  }
  // Kinder, die in einem Kurs-Level hängen: eigene Zeilen (zählen als Hinweise mit); bei Kappung des Servers ein Resthinweis
  for (const k of data.courseStuck ?? []) {
    const name = short({ classId: k.classId, studentId: k.studentId, name: k.name });
    items.push({
      key: "cs" + k.studentId + k.taskId, rank: 3.5, icon: <CircleDot size={17} aria-hidden="true" />, tone: "problem", classId: k.classId, className: k.className,
      title: <>Kurs: {name} hängt bei „{k.taskTitle}“ ({k.attempts} {k.attempts === 1 ? "Abgabe" : "Abgaben"})</>, tip: k.name, action: { course: k },
    });
  }
  const courseMore = Math.max(0, (data.courseStuckTotal ?? 0) - (data.courseStuck?.length ?? 0));
  items.sort((x, y) => x.rank - y.rank);
  const shown = all ? items : items.slice(0, 8);
  return (
    <Panel title="Jetzt wichtig" count={items.length || undefined} className="dash-now" aside={<InfoTip title="Jetzt wichtig" text={["Hausaufgaben, die gerade fällig oder gerade vorbei sind und noch offen.", "Häufiger Fehler: mehrere Kinder machen immer wieder denselben Fehler oder kommen in einer Übung nicht weiter.", "Nachfragen: Kinder, die sich nicht angemeldet oder lange nicht geübt haben.", "Lob: Kinder, die sicher geworden sind, deutlich besser wurden oder viel geübt haben.", "Kurs: „hängt“ heißt: nicht geschafft, aber viele Abgaben oder Tipp 3 gebraucht. Das gilt nur für Abgaben der letzten 14 Tage."]} />}>
      {!overview && !items.length ? <Loading /> : items.length === 0 ? <p className="muted">Gerade nichts Dringendes: keine fällige Hausaufgabe, keine häufigen Fehler, alle üben.</p> : (
        <ul className="ls-now-list">
          {shown.map((it, index) => (
            <li key={it.key} className="ls-now-item dash-now-item">
              <span className={"ls-now-ico " + it.tone}>{it.icon}</span>
              <span className="ls-now-main">
                <b>{many && <><span className="dash-class-chip">{formatClassName(it.className)}</span>{" "}</>}
                  {it.link ? <a className="ls-now-title" href={it.link}>{it.title}</a>
                    : "course" in it.action ? <><button type="button" className="ls-now-title" title={it.tip} onClick={() => setCourse((it.action as { course: CourseStuckKid }).course)}>{it.title}</button><StuckTip /></>
                    : "problem" in it.action ? <button type="button" className="ls-now-title" onClick={() => setProblem({ classId: it.classId, ref: (it.action as { problem: ProblemRef }).problem })}>{it.title}</button>
                      : it.title}</b>
                {it.sub && <small title={it.tip}>{it.sub}</small>}
              </span>
              {"course" in it.action
                ? <button type="button" className={"button small " + (index === 0 ? "primary" : "secondary")} onClick={() => setCourse((it.action as { course: CourseStuckKid }).course)}>Ansehen ›</button>
                : "problem" in it.action
                ? <button type="button" className={"button small " + (index === 0 ? "primary" : "secondary")} onClick={() => setProblem({ classId: it.classId, ref: (it.action as { problem: ProblemRef }).problem })}>Wiederholen …</button>
                : "praise" in it.action
                  ? <PraiseButton classId={it.classId} names={it.action.praise} primary={index === 0} label="Loben …" />
                  : <a className={"button small " + (index === 0 ? "primary" : "secondary")} href={it.action.href}>{it.action.label}</a>}
            </li>
          ))}
        </ul>
      )}
      {courseMore > 0 && <p className="muted small-print">+ {courseMore} weitere {courseMore === 1 ? "Kind hängt" : "Kinder hängen"} in Kursen.</p>}
      {items.length > 8 && <button type="button" className="button ghost small" onClick={() => setAll(!all)}>{all ? "Weniger zeigen" : `Alle ${items.length} zeigen`}</button>}
      {problem && <ProblemPopup classId={problem.classId} problem={problem.ref} classes={data.classes} onClose={() => setProblem(null)} />}
      {course && <CourseCellDialog classId={course.classId} studentId={course.studentId} taskId={course.taskId} onClose={() => setCourse(null)} />}
    </Panel>
  );
}

export function Dashboard() {
  const [data, setData] = useState<TeacherDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const questions = useQuestionCounts("home");
  const [overview, setOverview] = useState<TeacherLernstandOverview | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const live = useLive();
  const load = async () => {
    setError(null);
    try { setData(await api.dashboard()); } catch (err) { setError(errorMessage(err)); }
  };
  useEffect(() => {
    void load();
    lernstandApi.overview().then(setOverview).catch(() => setOverview({ classes: [] }));
  }, []);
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
  const note = holidayNote(today);
  const many = (data?.classes.length ?? 0) > 1;
  return (
    <main className="page teacher-page dashboard">
      <PageHead
        title="Übersicht"
        meta={<><span>{wdDate(today)}</span>{data && <span>{data.classes.length === 1 ? "1 Klasse" : `${data.classes.length} Klassen`}</span>}</>}
      />
      {note && (
        <p className="dash-holiday" role="status"><CalendarDays size={16} aria-hidden="true" /> {note}</p>
      )}
      {notice && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> {notice}</p>}
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!data && !error && <Loading />}
      {data && data.classes.length === 0 && data.assignments.length === 0 && (
        <Empty icon={<Users size={28} />} title="Noch keine Aufgaben gestellt." text="Wähle eine Klasse und verteile die erste Aufgabe.">
          <a className="button primary" href={href.teacherClasses()}>Zu den Klassen</a>
        </Empty>
      )}
      {data && (data.classes.length > 0 || data.assignments.length > 0) && (
        <div className="dash-grid">
          <div className="dash-col">
            <NowPanel data={data} overview={overview} questions={questions} many={many} />
            <Panel title="Meine Klassen" className="dash-classes" foot={classes.some((c) => c.ov?.chapter) ? <span className="dash-key"><StatusKey glossary={false} /></span> : undefined}>
              {data.classes.length === 0 ? <p className="muted">Noch keine Klassen mit Aufgaben.</p> : (
                <ul className="dash-class-grid">
                  {classes.map(({ item, ov, next }) => {
                    const since = ov?.lastLesson && ov.sinceLesson ? ov.sinceLesson : null;
                    // zwei Kennzahlen statt Satz: geübt (Personen) und neu sicher; voller Satz im Tooltip
                    const practiced = since && ov?.lastLesson ? since.practiced : item.activeThisWeek;
                    const students = since && ov?.lastLesson ? ov.students : item.studentCount;
                    const newSure = since && ov?.lastLesson ? since.newSure : (ov?.trendSure ?? 0);
                    const sinceText = `${since && ov?.lastLesson ? `Seit ${wdDate(ov.lastLesson)}` : "Letzte 7 Tage"}: ${practiced} von ${students} Schüler:innen geübt${newSure > 0 ? `, ${newSure} ${newSure === 1 ? "Übung" : "Übungen"} neu sicher` : ""}. Jede Übung zählt je Schüler:in einmal.`;
                    const sinceChips = ov && students > 0 ? (
                      <span className="dash-since-chips" role="img" aria-label={sinceText} title={sinceText}>
                        <span><Users size={13} aria-hidden="true" />{practiced}/{students}</span>
                        {newSure > 0 && <span><StatusIcon status="sicher" size={13} />+{newSure}</span>}
                      </span>
                    ) : null;
                    return (
                      <li key={item.id}>
                        <a className="dash-class-card" href={href.teacherClass(item.id)}>
                          <span className="dash-main">
                            <span className="dash-class-head">
                              <strong className="dash-class-name">{formatClassName(item.name)}{item.level && <span className="badge ea" title={item.level === "eA" ? "Leistungskurs (erhöhtes Niveau)" : "Grundkurs"}>{item.level}</span>}</strong>
                              {next && <small className="muted dash-next" title={`Nächste ${profil.stunde}`} aria-label={`Nächste Stunde ${lessonWords(next)}`}>{lessonWords(next)}</small>}
                            </span>
                            {ov?.chapter && (
                              <span className="dash-stand">
                                <span className="dash-sub dash-chapter">Kapitel {ov.chapter.number} · {ov.chapter.title}</span>
                                <KidBar kids={ov.chapter.kids} size="md" sure={false} extra={sinceChips} />
                              </span>
                            )}
                            {ov && !ov.chapter && <span className="dash-since">{sinceChips}</span>}
                            {ov && (ov.problems.length > 0 || ov.followUp.length > 0) && (
                              <span className="dash-sub dash-flags">
                                {ov.problems.length > 0 && <span className="warn"><Flag size={13} aria-hidden="true" /> {ov.problems.length} {ov.problems.length === 1 ? "häufiger Fehler" : "häufige Fehler"}</span>}
                                {followUpReasons(ov.followUp).map((r) => <span key={r.key}>{r.key === "never" ? <UserX size={13} aria-hidden="true" /> : <MessageCircleQuestion size={13} aria-hidden="true" />} {r.n} {r.word}</span>)}
                              </span>
                            )}
                          </span>
                          <ChevronRight size={20} aria-hidden="true" className="chapter-chevron" />
                        </a>
                        {hasNiveau(item.grade) && !item.level && item.canAssign && (
                          <p className="niveau-hint">Kursniveau fehlt. Bis dahin sehen die Schüler:innen alle Inhalte. <a href={href.teacherClass(item.id, "einstellungen")}>Kursniveau festlegen</a></p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
            <HomeworkPanel data={data} many={many} onChanged={(text) => { setNotice(text); void load(); }} />
          </div>
          <div className="dash-col">
            <WeekPanel week={data.week} today={today} />
            <RecentPanel items={data.recent} many={many} live={live} />
          </div>
        </div>
      )}
    </main>
  );
}
