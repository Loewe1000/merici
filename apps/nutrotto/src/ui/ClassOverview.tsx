// Reiter „Übersicht“ der Klasse (erster Reiter, Wunsch Lehrkraft 28.10.): links „Jetzt wichtig“, rechts schmal „Diese Woche“
// und „Gerade aktiv“; darunter „Nächste Termine“ und das aktuelle Kapitel auf einen Blick. Am Handy alles untereinander.
// „Häufige Fehler“ in „Jetzt wichtig“ folgen dem gemerkten Zeitraum des Lernstands (Standard: seit Schuljahresbeginn);
// er lässt sich im Reiter „Lernstand“ ändern, hier steht er in der grauen Zeile unter dem Titel.
import { getBlockDef, practiceNote } from "../content";
import { useCallback, useEffect, useState } from "react";
import { ListChecks, ChevronRight, CircleCheck, ClipboardCheck, Users } from "lucide-react";
import type { ClassInfo, ClassProgress, DashboardActivity } from "../shared/api-types";
import type { ClassLernstand, ProblemDetail, ProblemRef } from "../shared/lernstand";
import type { ClassYearStats } from "@schule/kern/src/shared/admin-school";
import { api, errorMessage } from "../api";
import { assignableClasses, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { shortDue } from "@schule/kern/src/ui/assign/service";
import { blockTitle } from "./Book";
import { daysUntil, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { RecentPanel } from "./Dashboard";
import { Panel } from "@schule/kern/src/ui/DashboardPanels";
import { Empty, Meter } from "@schule/kern/src/ui/layout";
import { lernstandApi } from "./lernstand/api";
import { NowImportant, ProblemSheet } from "./lernstand/LernstandTab";
import { Card, SCOPE_NOW, useRangePreset } from "@schule/kern/src/ui/lernstand/parts";
import { KidBar, StatusKey } from "./lernstand/Status";
import { useEntryState } from "@schule/kern/src/ui/returnTo";
import { href } from "./router";
import { useLive } from "@schule/kern/src/ui/live";
import { ClassWeekPanel } from "@schule/kern/src/ui/WeekPanel";
import { ClassCoursePanel } from "@schule/kurse/src/ui/teacher-course/ClassCoursePanel";
import "./lernstand/lernstand.css";
import "@schule/kern/src/ui/dashboard-home.css";
import "@schule/kern/src/ui/overview.css";
import { profil } from "@schule/kern/src/shared/profil";

/** so viele Termine, dann „Alle Aufgaben ›“ */
const MAX_DATES = 5;

interface DateRow { key: string; title: string; due: string; href: string; done: number; total: number }

/** Offene Hausaufgaben und Pläne mit Termin (heute und später), früheste zuerst – ohne zurückgezogene */
function nextDates(classId: string, data: ClassProgress): DateRow[] {
  const total = data.students.length;
  const rows: DateRow[] = [];
  for (const group of data.groups ?? []) {
    if (!group.dueDate || daysUntil(group.dueDate) < 0) continue;
    if (group.partCount === 0 && group.withdrawnParts) continue;
    rows.push({
      key: "g" + group.id, title: group.title, due: group.dueDate,
      href: group.kind === "plan" && group.sheetId ? href.teacherPlanOverview(classId, group.sheetId) : href.teacherClass(classId, "aufgaben"),
      done: group.doneBy.length, total: group.recipients ? group.recipients.length : total,
    });
  }
  for (const item of data.assignments) {
    if (!item.dueDate || daysUntil(item.dueDate) < 0 || item.withdrawn) continue;
    const series = item.kind === "worksheet" && item.worksheetId;
    rows.push({
      key: "a" + item.id, title: item.title || (item.blockId ? blockTitle(item.blockId) : "Aufgabenserie"), due: item.dueDate,
      href: series ? href.teacherSeriesOverview(classId, item.worksheetId!) : href.teacherHomework(classId, item.id),
      done: item.doneBy.length, total: item.recipients ? item.recipients.length : total,
    });
  }
  return rows.sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title, "de"));
}

const dueHint = (due: string) => { const n = daysUntil(due); return n === 0 ? "heute" : n === 1 ? "morgen" : null; };

export function ClassOverview({ classId, classes, data, canEdit, onImport }: { classId: string; classes: readonly ClassInfo[]; data: ClassProgress; canEdit: boolean; onImport: () => void }) {
  const [preset] = useRangePreset();
  const [ls, setLs] = useState<ClassLernstand | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setLs(await lernstandApi.classLernstand(classId, preset)); } catch (err) { setError(errorMessage(err)); }
  }, [classId, preset]);
  useEffect(() => { void load(); }, [load]);

  const [year, setYear] = useState<ClassYearStats | null>(null);
  useEffect(() => {
    let alive = true;
    setYear(null);
    api.classYear(classId).then((stats) => { if (alive) setYear(stats); }).catch(() => { /* ohne Leiste */ });
    return () => { alive = false; };
  }, [classId]);

  const live = useLive(classId);
  const [recent, setRecent] = useState<DashboardActivity[]>([]);
  useEffect(() => {
    let alive = true;
    setRecent([]);
    api.classRecent(classId).then((list) => { if (alive) setRecent(list); }).catch(() => { /* ohne Liste */ });
    return () => { alive = false; };
  }, [classId]);

  // Detailblatt „Häufiger Fehler“ wie im Lernstand: öffnet sofort, die Daten kommen nach; im Eintrag gemerkt
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null, onChanged: () => void load() });
  const [problem, setProblem] = useState<{ ref: ProblemRef; detail: ProblemDetail | null; error: string | null } | null>(null);
  const [problemRef, setProblemRef] = useEntryState<ProblemRef | null>("ls.problem", null);
  useEffect(() => { if (problemRef) void openProblem(problemRef); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function openProblem(ref: ProblemRef) {
    setProblemRef(ref);
    setProblem({ ref, detail: null, error: null });
    try {
      const detail = await lernstandApi.problem(classId, ref.blockId, preset);
      setProblem((current) => (current?.ref.blockId === ref.blockId ? { ref, detail, error: null } : current));
    } catch (err) {
      setProblem((current) => (current?.ref.blockId === ref.blockId ? { ref, detail: null, error: errorMessage(err) } : current));
    }
  }
  /** „Wiederholen …“: betroffene Kinder vorgewählt (Hausaufgabe an einzelne Kinder); ohne Betroffene die ganze Klasse */
  function repeat(p: Pick<ProblemDetail, "blockId" | "title" | "level" | "studentIds">) {
    distribute.open({ type: "blocks", blockIds: [p.blockId], label: `„${p.title}“` }, {
      classIds: [classId], note: practiceNote(getBlockDef(p.blockId), p.level),
      ...(p.studentIds?.length ? { studentIds: p.studentIds } : {}),
    });
  }
  async function repeatProblem(ref: ProblemRef) {
    try { repeat(await lernstandApi.problem(classId, ref.blockId, preset)); } catch (err) { setError(errorMessage(err)); }
  }

  if (data.students.length === 0) {
    return (
      <Empty icon={<Users size={28} />} title="Noch keine Schüler:innen in dieser Klasse." text="Sie erscheinen, sobald sie sich anmelden.">
        {canEdit && <button type="button" className="button secondary" onClick={onImport}>Klassenliste importieren …</button>}
      </Empty>
    );
  }

  const dates = nextDates(classId, data);
  const chapter = ls?.chapters.find((c) => c.key === ls.currentChapter) ?? null;
  const today = new Date().toLocaleDateString("sv-SE");
  return (
    <div className="co">
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {year && <YearStrip stats={year} />}
      <div className="co-grid">
        <div className="co-main">
          {ls ? <NowImportant ls={ls} classId={classId} data={data} preset={preset} onProblem={(ref) => void openProblem(ref)} onRepeat={(ref) => void repeatProblem(ref)} /> : !error && <Loading />}
          <ClassCoursePanel classId={classId} students={data.students} canEdit={canEdit} />
        </div>
        <div className="co-side">
          <ClassWeekPanel classId={classId} today={today} />
          <RecentPanel items={recent} many={false} live={live} compact={6} />
        </div>
        <Panel title="Nächste Termine" className="co-dates" foot={<a className="ls-tile-link" href={href.teacherClass(classId, "aufgaben")}>Alle Aufgaben ›</a>}>
          {dates.length === 0 ? <p className="muted">Keine Hausaufgabe mit Termin in Sicht.</p> : (
            <ul className="co-date-list">
              {dates.slice(0, MAX_DATES).map((row) => (
                <li key={row.key}>
                  <a className="co-date" href={row.href}>
                    <ClipboardCheck size={17} aria-hidden="true" className="co-date-ico" />
                    <span className="co-date-main">
                      <strong>{row.title}</strong>
                      <small>bis {shortDue(row.due)}{dueHint(row.due) ? ` · ${dueHint(row.due)}` : ""}</small>
                    </span>
                    <span className="co-date-done" role="img" aria-label={`${row.done} von ${row.total} erledigt`}>
                      <Meter value={row.done} total={row.total} />
                      <span aria-hidden="true">{row.done} von {row.total} erledigt</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Card
          className="co-chapter"
          title="Aktuelles Kapitel"
          scope={SCOPE_NOW}
          aside={<a className="ls-tile-link" href={href.lernstand(classId, "kapitel")}>Lernstand → Kapitel <ChevronRight size={14} aria-hidden="true" /></a>}
        >
          {!ls ? (error ? null : <Loading />) : !chapter ? <p className="muted">Noch nichts verteilt oder geübt.</p> : (
            <>
              <p className="co-chapter-name"><b>Kapitel {chapter.number} · {chapter.title}</b></p>
              <KidBar kids={chapter.kids} />
              <p className="ls-cov-key"><StatusKey glossary={false} /></p>
            </>
          )}
        </Card>
      </div>
      {problem && (
        <ProblemSheet
          ref_={problem.ref}
          classId={classId}
          detail={problem.detail}
          error={problem.error}
          canEdit={canEdit}
          onClose={() => { setProblem(null); setProblemRef(null); }}
          onLeave={() => setProblem(null)}
          onRepeat={() => {
            const p = problem.detail;
            if (!p) return;
            setProblem(null);
            setProblemRef(null);
            repeat(p);
          }}
        />
      )}
      {distribute.element}
    </div>
  );
}

/** Schmale Leiste oben: „Seit Schuljahresbeginn“ – Aufgaben, sicher geworden, Hausaufgaben pünktlich (ohne Namen, auch für die Tafel) */
function YearStrip({ stats }: { stats: ClassYearStats }) {
  const [, m, d] = stats.from.split("-");
  const n = (value: number) => value.toLocaleString("de-DE");
  const share = stats.homework.due ? Math.round((stats.homework.onTime / stats.homework.due) * 100) : null;
  return (
    <section className="co-year" aria-label="Seit Schuljahresbeginn">
      <span className="co-year-since">Seit {Number(d)}.{Number(m)}.</span>
      <span className="co-year-item" title="Alle Aufgaben der Klasse seit Schuljahresbeginn">
        <ListChecks size={18} aria-hidden="true" /><b>{n(stats.tasks)}</b> Aufgaben {profil.gerechnet}
      </span>
      <span className="co-year-item" title="Übungen, die Schüler:innen seit Schuljahresbeginn sicher können (je Kind und Übung gezählt, Lernstand-Regel)">
        <CircleCheck size={18} aria-hidden="true" /><b>{n(stats.sure)}</b> {stats.sure === 1 ? "Übung" : "Übungen"} sicher geworden
      </span>
      {share !== null && (
        <span className="co-year-item" title={`${stats.homework.onTime} von ${stats.homework.due} fälligen Hausaufgaben pünktlich erledigt`}>
          <ClipboardCheck size={18} aria-hidden="true" /><b>{share} %</b> Hausaufgaben pünktlich
        </span>
      )}
    </section>
  );
}
