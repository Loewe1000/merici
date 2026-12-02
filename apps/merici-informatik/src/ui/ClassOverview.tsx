// Erster Reiter der Klasse (Wunsch Lehrkraft 28.10., UI-Plan P4): Kopfsatz „8 von 10 haben … geübt“, links „Jetzt wichtig“
// (Kern-Baustein, derselbe wie auf der Startseite), rechts schmal „Diese Woche“ mit „Kapitel im Blick“ (Grund, „Ändern …“,
// „Auch aktiv“) und „Zuletzt geübt“; darunter „Nächste Termine“ (Kern-Baustein). Am Handy alles untereinander.
// „Häufige Fehler“ in „Jetzt wichtig“ folgen dem gemerkten Zeitraum des Lernstands; er steht an der Karte.
import { BEGRIFF } from "@schule/kern/src/shared/begriffe";
import { useCallback, useEffect, useState } from "react";
import { ListChecks, CircleCheck, ClipboardCheck, Users } from "lucide-react";
import type { ClassInfo, ClassProgress, DashboardActivity } from "../shared/api-types";
import type { ClassLernstand, ProblemRef } from "../shared/lernstand";
import type { ClassYearStats } from "@schule/kern/src/shared/admin-school";
import { api, errorMessage } from "../api";
import { blockTitle } from "./Book";
import { daysUntil, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { ClassLead, ClassNow, useClassQuestions } from "@schule/kern/src/ui/lernstand/ClassNow";
import { ClassChallengeCard } from "@schule/kern/src/ui/challenge/ClassChallengeCard";
import { SkNowPanel } from "@schule/kern/src/ui/NowList";
import { NextDates, SkNextDates, type DateRow } from "@schule/kern/src/ui/NextDates";
import { RecentPanel } from "./Dashboard";
import { Empty } from "@schule/kern/src/ui/layout";
import { lernstandApi } from "@schule/kern/src/ui/lernstand/api";
import { Card, useRangePreset } from "@schule/kern/src/ui/lernstand/parts";
import { KidBar } from "@schule/kern/src/ui/lernstand/Status";
import { ProblemPopup } from "@schule/kern/src/ui/lernstand/LernstandTab";
import { FocusCard } from "@schule/kern/src/ui/lernstand/ChapterFocus";
import { href } from "./router";
import { useLive } from "@schule/kern/src/ui/live";
import { ClassCoursePanel, useClassCourseOverview } from "@schule/kurse/src/ui/teacher-course/ClassCoursePanel";
import { CourseCellDialog } from "@schule/kurse/src/ui/teacher-course/CourseCellDialog";
import { courseStuckEntry } from "@schule/kurse/src/ui/teacher-course/nowCourse";
import type { CourseStuckKid } from "@schule/kurse/src/shared/course-teacher";
import { shortNames } from "@schule/kern/src/shared/names";
import { ClassWeekPanel, useClassWeek } from "@schule/kern/src/ui/WeekPanel";
import { Reveal, Sk, SkPanel, useGate } from "@schule/kern/src/ui/Skeleton";
import "@schule/kern/src/ui/lernstand/lernstand.css";
import "@schule/kern/src/ui/dashboard-home.css";
import "@schule/kern/src/ui/overview.css";
import { profil } from "@schule/kern/src/shared/profil";

/** Offene Hausaufgaben und Pläne mit Termin (heute und später), früheste zuerst – ohne zurückgezogene */
function nextDates(classId: string, data: ClassProgress): DateRow[] {
  const total = data.students.length;
  const rows: DateRow[] = [];
  for (const group of data.groups ?? []) {
    if (!group.dueDate || daysUntil(group.dueDate) < 0) continue;
    if (group.partCount === 0 && group.withdrawnParts) continue;
    rows.push({
      key: "g" + group.id, title: group.title, due: group.dueDate, kind: group.kind === "plan" ? "Plan" : undefined,
      href: group.kind === "plan" && group.sheetId ? href.teacherPlanOverview(classId, group.sheetId) : href.teacherClass(classId, "aufgaben"),
      done: group.doneBy.length, total: group.recipients ? group.recipients.length : total,
    });
  }
  for (const item of data.assignments) {
    if (!item.dueDate || daysUntil(item.dueDate) < 0 || item.withdrawn) continue;
    const series = item.kind === "worksheet" && item.worksheetId;
    rows.push({
      key: "a" + item.id, title: item.title || (item.blockId ? blockTitle(item.blockId) : "Aufgabenserie"), due: item.dueDate, kind: series ? "Serie" : undefined,
      href: series ? href.teacherSeriesOverview(classId, item.worksheetId!) : href.teacherHomework(classId, item.id),
      done: item.doneBy.length, total: item.recipients ? item.recipients.length : total,
    });
  }
  return rows.sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title, "de"));
}

export function ClassOverview({ classId, classes, data, canEdit, onImport }: { classId: string; classes: readonly ClassInfo[]; data: ClassProgress; canEdit: boolean; onImport: () => void }) {
  const [preset, setPreset] = useRangePreset();
  const [ls, setLs] = useState<ClassLernstand | null>(null);
  const [error, setError] = useState<string | null>(null);
  // für welche Klasse und welchen Zeitraum `ls` gilt: anderer Zeitraum gewählt → „Jetzt wichtig“ grau, bis die neuen Fehler da sind
  const [lsFor, setLsFor] = useState("");
  const load = useCallback(async () => {
    setError(null);
    try { setLs(await lernstandApi.classLernstand(classId, preset)); } catch (err) { setError(errorMessage(err)); }
    setLsFor(classId + "|" + preset);
  }, [classId, preset]);
  useEffect(() => { void load(); }, [load]);

  const [year, setYear] = useState<ClassYearStats | null>(null);
  const [yearSettled, setYearSettled] = useState(false);
  useEffect(() => {
    let alive = true;
    setYear(null);
    setYearSettled(false);
    api.classYear(classId).then((stats) => { if (alive) { setYear(stats); setYearSettled(true); } }).catch(() => { if (alive) setYearSettled(true); /* ohne Leiste */ });
    return () => { alive = false; };
  }, [classId]);

  const live = useLive(classId);
  const [recent, setRecent] = useState<DashboardActivity[]>([]);
  const [recentSettled, setRecentSettled] = useState(false);
  const week = useClassWeek(classId);
  useEffect(() => {
    let alive = true;
    setRecent([]);
    setRecentSettled(false);
    api.classRecent(classId).then((list) => { if (alive) { setRecent(list); setRecentSettled(true); } }).catch(() => { if (alive) setRecentSettled(true); /* ohne Liste */ });
    return () => { alive = false; };
  }, [classId]);

  // „Ansehen …“ am häufigen Fehler: dasselbe Fenster wie auf der Startseite (Fehler und Betroffene, dort „Als Hausaufgabe wiederholen …“)
  const [problem, setProblem] = useState<ProblemRef | null>(null);
  const questions = useClassQuestions(classId);
  // Kurs-Level, in denen jemand hängt: Zeilen „Kurs“ in „Jetzt wichtig“ wie auf der Startseite (der Block „Kurse“ zeigt sie dann nicht noch einmal)
  const course = useClassCourseOverview(classId);
  const [stuckKid, setStuckKid] = useState<CourseStuckKid | null>(null);

  // Erst alles zusammen zeigen: bis Kennzahlen, „Jetzt wichtig“, Woche und „Zuletzt geübt“ da sind, stehen graue Flächen an den
  // Endplätzen (nichts rutscht nach); ein hängender Abruf hält die Seite höchstens 3 Sekunden auf
  const ready = useGate((ls !== null || error !== null) && questions !== null && course.settled && yearSettled && recentSettled && week.settled && live !== null, 3000, classId);

  if (data.students.length === 0) {
    return (
      <Empty icon={<Users size={28} />} title="Noch keine Schüler:innen in dieser Klasse." text="Sie erscheinen, sobald sie sich anmelden.">
        {canEdit && <button type="button" className="button secondary" onClick={onImport}>Klassenliste importieren …</button>}
      </Empty>
    );
  }

  if (!ready) return <OverviewSkeleton />;
  const dates = nextDates(classId, data);
  const chapter = ls?.chapters.find((c) => c.key === ls.currentChapter) ?? null;
  const today = new Date().toLocaleDateString("sv-SE");
  const short = shortNames(data.students);
  const courseRows = (course.data?.stuck ?? []).map((k) => courseStuckEntry(k, { shortName: short.get(k.studentId) ?? k.name, onOpen: () => setStuckKid(k) }));
  return (
    <Reveal className="co">
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {ls && <ClassLead ls={ls} />}
      {year && <YearStrip stats={year} />}
      <div className="co-grid">
        <div className="co-main">
          {ls ? <ClassNow ls={ls} classId={classId} data={data} questions={questions} loading={lsFor !== classId + "|" + preset} preset={preset} onPreset={setPreset} onRepeat={setProblem} extra={courseRows} /> : !error && <SkNowPanel />}
          <ClassChallengeCard classId={classId} />
          <ClassCoursePanel classId={classId} students={data.students} canEdit={canEdit} data={course.data} showStuck={false} />
        </div>
        <div className="co-side">
          <ClassWeekPanel classId={classId} today={today} week={week.week} hidePracticed />
          <Card
            className="co-chapter"
            title={BEGRIFF.kapitelImBlick}
          >
            {!ls ? (error ? null : <Loading />) : !chapter ? <p className="muted">Noch nichts verteilt oder geübt.</p> : (
              <FocusCard
                classId={classId}
                classGrade={classes.find((c) => c.id === classId)?.grade ?? null}
                chapter={chapter}
                chapterHref={href.lernstandChapter(classId, chapter.key)}
                focus={ls.focus}
                chapters={ls.focusChoices}
                alsoActive={ls.alsoActive}
                alsoHref={(key) => href.lernstandChapter(classId, key)}
                allHref={href.lernstand(classId, "kapitel")}
                canEdit={canEdit}
                onChanged={() => void load()}
                /* dieselbe beschriftete Zählung wie auf der Klassenkarte der Startseite (ohne Legende) */
                bar={<KidBar kids={chapter.kids} sure={false} labelled />}
              />
            )}
          </Card>
          <RecentPanel kidFrom={{ kind: "ueberblick" }} items={recent} many={false} live={live} compact={6} />
        </div>
        <NextDates rows={dates} foot={<a className="ls-tile-link" href={href.teacherClass(classId, "aufgaben")}>Alles Verteilte ›</a>} />
      </div>
      {stuckKid && <CourseCellDialog classId={classId} studentId={stuckKid.studentId} taskId={stuckKid.taskId} onClose={() => setStuckKid(null)} />}
      {problem && <ProblemPopup classId={classId} problem={problem} classes={classes} preset={preset} onClose={() => setProblem(null)} />}
    </Reveal>
  );
}

/** Graue Flächen in der Form der Übersicht (Leiste, „Jetzt wichtig“, Woche, „Zuletzt geübt“, Termine, Kapitel) bis alle Daten da sind */
export function OverviewSkeleton() {
  return (
    <div className="co" role="status" aria-label="Wird geladen">
      <p className="co-lead" aria-hidden="true"><Sk w={260} h={18} /></p>
      <div className="sk-year" aria-hidden="true"><Sk w={70} h={14} /><Sk w={150} h={20} /><Sk w={170} h={20} /><Sk w={140} h={20} /></div>
      <div className="co-grid">
        <div className="co-main"><SkNowPanel /></div>
        <div className="co-side">
          {/* Höhen wie die fertigen Karten (iPad quer): Woche mit Grafik, Kapitel mit Grund und beschrifteter Zählung, 6 Zeilen „Zuletzt geübt“ */}
          <SkPanel title="Diese Woche" className="dash-week" h={166} />
          <SkPanel title="Kapitel im Blick" className="co-chapter" h={240} />
          <SkPanel title={BEGRIFF.zuletztAktiv} className="dash-recent" h={520} />
        </div>
        <SkNextDates />
      </div>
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
      <span className="co-year-item">
        <ListChecks size={18} aria-hidden="true" /><b>{n(stats.tasks)}</b> Aufgaben {profil.gerechnet}
      </span>
      <span className="co-year-item">
        <CircleCheck size={18} aria-hidden="true" /><b>{n(stats.sure)}</b> {stats.sure === 1 ? "Übung" : "Übungen"} sicher geworden
      </span>
      {share !== null && (
        <span className="co-year-item">
          <ClipboardCheck size={18} aria-hidden="true" /><b>{share} %</b> Hausaufgaben pünktlich
        </span>
      )}
    </section>
  );
}
