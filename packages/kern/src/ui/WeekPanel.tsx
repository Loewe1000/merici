// Startseite und Lernstand → Übersicht der Klasse: „Diese Woche“ – 7 schmale Säulen (Kinder je Tag) und zwei Kennzahlen, alles in Akzentfarbe
import { useEffect, useState } from "react";
import { Users, CalendarCheck, ChevronLeft, ChevronRight } from "lucide-react";
import type { DashboardWeek } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { Panel } from "@schule/kern/src/ui/DashboardPanels";
import "./dashboard-home.css";

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const wdOf = (date: string) => new Date(date + "T12:00:00Z").getUTCDay();
const germanDate = (date: string) => `${date.slice(8)}.${date.slice(5, 7)}.`;

const BAR_W = 22, GAP = 8, H = 56;
/** so weit lässt sich zurückblättern (ein halbes Schuljahr) */
const MAX_BACK = 26;

/** Grafik einer Klasse (Lernstand → Übersicht): lädt auch die aktuelle Woche selbst */
export function ClassWeekPanel({ classId, today }: { classId: string; today: string }) {
  const [week, setWeek] = useState<DashboardWeek | null>(null);
  useEffect(() => {
    let alive = true;
    void api.classWeek(classId, 0).then((w) => { if (alive) setWeek(w); }).catch(() => { /* ohne Grafik */ });
    return () => { alive = false; };
  }, [classId]);
  return week ? <WeekPanel week={week} today={today} load={(back) => api.classWeek(classId, back)} /> : null;
}

export function WeekPanel({ week: current, today, load = api.dashboardWeek }: { week: DashboardWeek; today: string; /** frühere Wochen laden (Startseite: alle eigenen Klassen) */ load?: (weeksBack: number) => Promise<DashboardWeek> }) {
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
  const range = `${germanDate(week.days[0].date)} bis ${germanDate(week.days[week.days.length - 1].date)}`;
  // frühere Wochen: der Zeitraum selbst ist die Überschrift
  const title = back === 0 ? "Diese Woche" : range;
  const span = back === 0 ? "in den letzten 7 Tagen" : `vom ${range}`;
  const nav = (
    <span className="week-nav">
      <button type="button" className="icon-button small" onClick={() => setBack((n) => Math.min(MAX_BACK, n + 1))} disabled={back >= MAX_BACK} aria-label="Woche davor" title="Woche davor"><ChevronLeft size={18} aria-hidden="true" /></button>
      <button type="button" className="icon-button small" onClick={() => setBack((n) => Math.max(0, n - 1))} disabled={back === 0} aria-label="Woche danach" title="Woche danach"><ChevronRight size={18} aria-hidden="true" /></button>
    </span>
  );
  const max = Math.max(1, ...week.days.map((d) => d.kids));
  const width = week.days.length * BAR_W + (week.days.length - 1) * GAP;
  const tip = (d: DashboardWeek["days"][number]) => `${WD[wdOf(d.date)]} ${germanDate(d.date)}${d.schoolDay ? "" : " (frei)"}: ${d.kids} ${d.kids === 1 ? "Kind" : "Kinder"} · ${d.tasks} Aufgaben${d.levels ? ` · ${d.levels} Level gelöst` : ""}`;
  const levels = week.days.reduce((n, d) => n + (d.levels ?? 0), 0);
  const label = `${title}: ${week.practiced} von ${week.total} Kindern geübt, ${week.regular} an mindestens 3 von 7 Tagen. ` + week.days.map((d) => `${WD[wdOf(d.date)]} ${d.kids}`).join(", ") + (levels > 0 ? `. ${levels} Level in Kursen gelöst.` : "");
  return (
    <Panel title={title} className="dash-week" aside={nav}>
      <div className="week-stats">
        <span className="week-stat" title={`Kinder, die ${span} mindestens eine Runde geübt haben`}>
          <Users size={16} aria-hidden="true" /><strong>{week.practiced}/{week.total}</strong> geübt
        </span>
        <span className="week-stat" title={`Kinder, die ${span} an mindestens 3 Tagen geübt haben`}>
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
            <g key={d.date} className={"week-day" + (isToday ? " today" : "")}>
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
    </Panel>
  );
}
