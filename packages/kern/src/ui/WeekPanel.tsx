// Startseite und Klassen-Überblick: „Diese Woche“, 7 schmale Säulen (Kinder je Tag) und zwei Kennzahlen, alles in Akzentfarbe.
// Eine Säule antippen öffnet die Liste „An diesem Tag geübt“ (wer, wie viele Aufgaben, welche Übungen; Name › Schüler:in).
import { useEffect, useState, type KeyboardEvent } from "react";
import { Users, CalendarCheck, ChevronLeft, ChevronRight, CalendarX } from "lucide-react";
import type { DashboardDay, DashboardWeek } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { href, type StudentFrom } from "@app/src/ui/router";
import { Dialog, ErrorBox, Loading, aufgaben, formatClassName } from "./common";
import { Empty } from "./layout";
import { Panel } from "@schule/kern/src/ui/DashboardPanels";
import "./dashboard-home.css";

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const wdOf = (date: string) => new Date(date + "T12:00:00Z").getUTCDay();
const germanDate = (date: string) => `${date.slice(8)}.${date.slice(5, 7)}.`;

const BAR_W = 22, GAP = 8, H = 56;
/** so weit lässt sich zurückblättern (ein halbes Schuljahr) */
const MAX_BACK = 26;

/** Woche einer Klasse laden; settled = Antwort oder Fehler ist da (für ein gemeinsames Warten mit den anderen Karten) */
export function useClassWeek(classId: string, enabled = true): { week: DashboardWeek | null; settled: boolean } {
  const [state, setState] = useState<{ classId: string; week: DashboardWeek | null } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setState(null);
    void api.classWeek(classId, 0).then((w) => { if (alive) setState({ classId, week: w }); }).catch(() => { if (alive) setState({ classId, week: null }); });
    return () => { alive = false; };
  }, [classId, enabled]);
  return { week: state?.classId === classId ? state.week : null, settled: state?.classId === classId };
}

/** Grafik einer Klasse (Lernstand → Übersicht): lädt die aktuelle Woche selbst, oder zeigt die übergebene (`week`, dann ohne eigenen Abruf) */
export function ClassWeekPanel({ classId, today, week: given, hidePracticed = false }: { classId: string; today: string; week?: DashboardWeek | null; hidePracticed?: boolean }) {
  const own = useClassWeek(classId, given === undefined);
  const week = given === undefined ? own.week : given;
  return week ? <WeekPanel week={week} today={today} load={(back) => api.classWeek(classId, back)} loadDay={(date) => api.classDay(classId, date)} hidePracticed={hidePracticed} kidFrom={{ kind: "ueberblick" }} /> : null;
}

export function WeekPanel({ week: current, today, load = api.dashboardWeek, loadDay = api.dashboardDay, hidePracticed = false, kidFrom = { kind: "start" } }: { week: DashboardWeek; today: string;
  /** Herkunft für die Seite der Schüler:in (Zurück führt auf Start bzw. den Klassen-Überblick) */ kidFrom?: StudentFrom; /** frühere Wochen laden (Startseite: alle eigenen Klassen) */ load?: (weeksBack: number) => Promise<DashboardWeek>;
  /** Säule angetippt: wer an diesem Tag geübt hat (Startseite: alle eigenen Klassen, mit Klassennamen) */ loadDay?: (date: string) => Promise<DashboardDay>;
  /** „x/y geübt“ der laufenden Woche weglassen (Klassen-Überblick: steht schon im Kopfsatz); frühere Wochen zeigen es weiter */
  hidePracticed?: boolean }) {
  // ‹ › blättern: 0 = die letzten 7 Tage (kommt mit der Übersicht), sonst vom Server nachgeladen
  const [back, setBack] = useState(0);
  const [loaded, setLoaded] = useState<{ back: number; week: DashboardWeek } | null>(null);
  useEffect(() => {
    if (back === 0) return;
    let alive = true;
    void load(back).then((week) => { if (alive) setLoaded({ back, week }); }).catch(() => { /* bleibt bei der alten Anzeige */ });
    return () => { alive = false; };
    // load ist je Ort fest (Startseite bzw. eine Klasse)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [back]);
  const week = back === 0 ? current : loaded?.back === back ? loaded.week : loaded?.week ?? current;
  const [day, setDay] = useState<string | null>(null);
  const range = `${germanDate(week.days[0].date)} bis ${germanDate(week.days[week.days.length - 1].date)}`;
  // frühere Wochen: der Zeitraum selbst ist die Überschrift
  const title = back === 0 ? "Diese Woche" : range;
  const nav = (
    <span className="week-nav">
      <button type="button" className="icon-button small" onClick={() => setBack((n) => Math.min(MAX_BACK, n + 1))} disabled={back >= MAX_BACK} aria-label="Woche davor" title="Woche davor"><ChevronLeft size={18} aria-hidden="true" /></button>
      <button type="button" className="icon-button small" onClick={() => setBack((n) => Math.max(0, n - 1))} disabled={back === 0} aria-label="Woche danach" title="Woche danach"><ChevronRight size={18} aria-hidden="true" /></button>
    </span>
  );
  const max = Math.max(1, ...week.days.map((d) => d.kids));
  const width = week.days.length * BAR_W + (week.days.length - 1) * GAP;
  const tip = (d: DashboardWeek["days"][number]) => `${WD[wdOf(d.date)]} ${germanDate(d.date)}${d.schoolDay ? "" : " (frei)"}: ${d.kids} ${d.kids === 1 ? "Schüler:in" : "Schüler:innen"} · ${d.tasks} Aufgaben${d.levels ? ` · ${d.levels} Level gelöst` : ""}`;
  const levels = week.days.reduce((n, d) => n + (d.levels ?? 0), 0);
  const label = `${title}: ${week.practiced} von ${week.total} Schüler:innen geübt, ${week.regular} an mindestens 3 von 7 Tagen. ` + week.days.map((d) => `${WD[wdOf(d.date)]} ${d.kids}`).join(", ") + (levels > 0 ? `. ${levels} Level in Kursen gelöst.` : "");
  return (
    <Panel title={title} className="dash-week" aside={nav}>
      <div className="week-stats">
        {!(hidePracticed && back === 0) && (
          <span className="week-stat">
            <Users size={16} aria-hidden="true" /><strong>{week.practiced}/{week.total}</strong> geübt
          </span>
        )}
        <span className="week-stat">
          <CalendarCheck size={16} aria-hidden="true" /><strong>{week.regular}</strong> an 3+ Tagen
        </span>
      </div>
      <svg className="week-chart" viewBox={`0 0 ${width} ${H + 14}`} role="img" aria-label={label}>
        <defs>
          <pattern id="week-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="4" height="4" className="week-free-bg" />
            <rect width="1.6" height="4" className="week-free-line" />
          </pattern>
        {week.days.map((d, i) => { const h = d.kids ? Math.max(4, Math.round((d.kids / max) * H)) : 0; return <clipPath key={d.date} id={`week-clip-${i}`}><rect x={i * (BAR_W + GAP)} y={H - h} width={BAR_W} height={h} rx={3} /></clipPath>; })}
        </defs>
        {week.days.map((d, i) => {
          const x = i * (BAR_W + GAP);
          const h = d.kids ? Math.max(4, Math.round((d.kids / max) * H)) : 0;
          const isToday = d.date === today;
          return (
            <g key={d.date} className={"week-day" + (isToday ? " today" : "") + (d.kids > 0 ? " tap" : "") + (day === d.date ? " on" : "")}
              {...(d.kids > 0 ? {
                role: "button", tabIndex: 0, "aria-label": `${tip(d)}. Liste öffnen`,
                onClick: () => setDay(d.date),
                onKeyDown: (event: KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setDay(d.date); } },
              } : {})}>
              <title>{tip(d)}</title>
              <rect x={x} y={0} width={BAR_W} height={H} rx={3} className={d.schoolDay ? "week-track" : "week-track free"} fill={d.schoolDay ? undefined : "url(#week-hatch)"} />
              {h > 0 && (
                <g clipPath={`url(#week-clip-${i})`}>
                  <rect x={x} y={H - h} width={BAR_W} height={h} className="week-bar" />
                </g>
              )}
              {/* Anzahl oben in der Säule; ist sie zu niedrig, darüber */}
              {d.kids > 0 && (h >= 14
                ? <text x={x + BAR_W / 2} y={H - h + 9} textAnchor="middle" className="week-num in" aria-hidden="true">{d.kids}</text>
                : <text x={x + BAR_W / 2} y={H - h - 2.5} textAnchor="middle" className="week-num" aria-hidden="true">{d.kids}</text>)}
              <text x={x + BAR_W / 2} y={H + 11} textAnchor="middle" className="week-wd">{WD[wdOf(d.date)]}</text>
            </g>
          );
        })}
      </svg>
      {levels > 0 && <p className="muted small-print week-levels">{levels} Level in Kursen gelöst</p>}
      {day && <DayDialog date={day} load={loadDay} kidFrom={kidFrom} onClose={() => setDay(null)} />}
    </Panel>
  );
}

/** „An diesem Tag geübt“: Liste der Schüler:innen eines Tages (Säule in „Diese Woche“ angetippt); Name › Seite der Schüler:in */
function DayDialog({ date, load, kidFrom, onClose }: { date: string; load: (date: string) => Promise<DashboardDay>; kidFrom: StudentFrom; onClose: () => void }) {
  const [data, setData] = useState<DashboardDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setData(null); setError(null);
    load(date).then((d) => { if (alive) setData(d); }).catch((err) => { if (alive) setError(errorMessage(err)); });
    return () => { alive = false; };
    // load ist je Ort fest (Startseite bzw. eine Klasse)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);
  const n = data?.students.length ?? 0;
  // Startseite (mehrere Klassen): Klasse je Zeile dazuschreiben
  const manyClasses = new Set(data?.students.map((s) => s.classId)).size > 1;
  const subtitle = `${WD[wdOf(date)]} ${germanDate(date)}${data && !data.schoolDay ? " (frei)" : ""}${data ? ` · ${n} ${n === 1 ? "Schüler:in" : "Schüler:innen"}` : ""}`;
  return (
    <Dialog title="An diesem Tag geübt" subtitle={subtitle} onClose={onClose}>
      {error && <ErrorBox message={error} />}
      {!data && !error && <Loading />}
      {data && n === 0 && <Empty icon={<CalendarX size={28} />} title="An diesem Tag hat niemand geübt." />}
      {data && n > 0 && (
        <ul className="week-daylist">
          {data.students.map((s) => (
            <li key={s.studentId}>
              <a href={href.teacherStudent(s.classId, s.studentId, "kapitel", "alle", { from: kidFrom })} onClick={onClose}>
                <span className="week-daylist-name">{s.name}{manyClasses && <small className="week-daylist-class">{formatClassName(s.className)}</small>}</span>
                <span className="week-daylist-count">{[s.tasks > 0 ? aufgaben(s.tasks) : "", s.rounds > 0 ? (s.rounds === 1 ? "1 Runde" : `${s.rounds} Runden`) : "", s.levels ? (s.levels === 1 ? "1 Abgabe im Kurs" : `${s.levels} Abgaben im Kurs`) : ""].filter(Boolean).join(" · ")}</span>
                <ChevronRight size={16} aria-hidden="true" className="week-daylist-chev" />
              </a>
              {s.titles.length > 0 && <p className="week-daylist-titles">{s.titles.join(", ")}{s.moreTitles > 0 ? ` und ${s.moreTitles} weitere` : ""}</p>}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
