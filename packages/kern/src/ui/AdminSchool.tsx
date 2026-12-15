// Verwaltung → „Schulüberblick“ (nur Admins): Zahlen der ganzen Schule, nie Namen von Kindern (Lehrkräfte stehen nur in der
// Klassentabelle). Fünf Abschnitte; jeder lässt sich ausblenden (Knopf „Ansicht anpassen …“ oder das Auge am Abschnitt) –
// die Wahl liegt je Admin auf dem Server und gilt damit auch am Beamer-Laptop. Rechenwege: server/admin-school.ts.
// Teil „Schulname“ (Paket 17.3): Mit der Verwaltung an der Wurzel (Konto-Sitzung und KONTO_VERWALTUNG) zeigt der Reiter den Namen für alle Fächer nur an
// und verlinkt in die Verwaltung; dort ist derselbe Teil mit `quelle` bearbeitbar. Im Einzel-Container bleibt der Reiter wie vorher (ohne den Teil).
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { inVerwaltung, verwaltungHref, verwaltungZentral } from "./verwaltung/adressen";
import { ArrowUp, ClipboardList, EyeOff, SlidersHorizontal, User } from "lucide-react";
import { SCHOOL_SECTIONS, SCHOOL_SECTION_LABEL, type SchoolDayBar, type SchoolHourBar, type SchoolLive, type SchoolOverview, type SchoolSection, type SchoolWeekBar } from "../shared/admin-school";
import { dayLabel } from "@app/src/shared/lernstand";
import { api, apiRequest, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Empty, Meter, Pop } from "@schule/kern/src/ui/layout";
import { Panel } from "@schule/kern/src/ui/DashboardPanels";
import { InfoTip } from "./lernstand/LernstandTab";
import "@schule/kern/src/ui/adminschool.css";
import { Segment, Toggle } from "./controls";
import { LiveCount, useLivePoll } from "./live";
import { profil } from "@schule/kern/src/shared/profil";

const num = (n: number) => n.toLocaleString("de-DE");
const dm = (day: string) => `${Number(day.slice(8))}.${Number(day.slice(5, 7))}.`;
const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** „heute“, „gestern“ oder „Mo 26.10.“ */
function lastLabel(day: string | null, today: string): string {
  if (!day) return "noch nie";
  const diff = Math.round((Date.parse(today + "T12:00:00Z") - Date.parse(day + "T12:00:00Z")) / 86_400_000);
  if (diff === 0) return "heute";
  if (diff === 1) return "gestern";
  return dayLabel(day);
}

export function AdminSchool() {
  const [data, setData] = useState<SchoolOverview | null>(null);
  const [hidden, setHidden] = useState<readonly SchoolSection[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [overview, view] = await Promise.all([api.schoolOverview(), api.schoolView()]);
      setData(overview);
      setHidden(view.hidden);
    } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  /** neue Auswahl sofort zeigen und auf dem Server merken (schlägt es fehl, kommt der alte Stand zurück) */
  const change = (next: readonly SchoolSection[]) => {
    const before = hidden;
    setHidden(next);
    setSaveError(null);
    void api.saveSchoolView(next).catch((err) => { setHidden(before); setSaveError(errorMessage(err)); });
  };
  const isHidden = (id: SchoolSection) => hidden.includes(id);
  // „Letzte Aktivität“ und die Spalte „Jetzt“ der Klassentabelle teilen sich einen Abruf, im selben Takt wie die Startseite (live.tsx)
  const live = useLivePoll(api.schoolLive, "schule", !isHidden("jetzt") || !isHidden("klassen"));
  const toggle = (id: SchoolSection) => change(isHidden(id) ? hidden.filter((h) => h !== id) : SCHOOL_SECTIONS.filter((s) => s === id || hidden.includes(s)));

  if (!data) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading />;
  const hide = (id: SchoolSection) => <HideButton onClick={() => toggle(id)} />;
  const shown = SCHOOL_SECTIONS.filter((s) => !isHidden(s));
  return (
    <div className="sch">
      <Schulname />
      <div className="sch-toolbar">
        <p className="muted small-print">Zahlen der ganzen Schule, ohne Namen von Schüler:innen.</p>
        <Pop label="Ansicht anpassen" className="sch-view" button={<><SlidersHorizontal size={16} aria-hidden="true" /> Ansicht anpassen …</>}>
          {() => (
            <div className="sch-view-menu">
              <strong>Das soll zu sehen sein</strong>
              {SCHOOL_SECTIONS.map((id) => (
                <Toggle key={id} className="sch-check" checked={!isHidden(id)} onChange={() => toggle(id)} label={SCHOOL_SECTION_LABEL[id]} />
              ))}
              <button type="button" className="button ghost small" disabled={!hidden.length} onClick={() => change([])}>Alles zeigen</button>
            </div>
          )}
        </Pop>
      </div>
      {saveError && <ErrorBox message={saveError} />}
      {shown.length === 0 && <Empty icon={<EyeOff size={28} />} title="Alle Abschnitte sind ausgeblendet" text="Mit „Ansicht anpassen …“ holst du sie zurück."><button type="button" className="button" onClick={() => change([])}>Alles zeigen</button></Empty>}
      {!isHidden("jetzt") && <Activity data={data} live={live} hide={hide("jetzt")} />}
      {!isHidden("zahlen") && <Numbers data={data} hide={hide("zahlen")} />}
      {!isHidden("klassen") && <Classes data={data} live={live} hide={hide("klassen")} />}
      {!isHidden("inhalte") && <Content data={data} hide={hide("inhalte")} />}
      {!isHidden("rekorde") && <Records data={data} hide={hide("rekorde")} />}
    </div>
  );
}

/** Stand und Speichern des Schulnamens für alle Fächer (Verwaltung an der Wurzel) */
export interface SchulnameQuelle {
  /** gespeichert für alle Fächer; umgebung: SCHOOL_NAME hat Vorrang; bisher: Wert aus der Einrichtung des Wurzel-Fachs */
  stand: { wert: string | null; umgebung: string | null; bisher: string | null };
  speichern: (wert: string | null) => Promise<void>;
}

/**
 * Schulname. Ohne `quelle` (Fach-Verwaltung): nur mit der Verwaltung an der Wurzel, dann nur lesend mit Link dorthin; sonst nichts (wie vorher).
 * Mit `quelle` (Verwaltung): Feld zum Ändern, außer SCHOOL_NAME aus der Umgebung gilt.
 */
export function Schulname({ quelle }: { quelle?: SchulnameQuelle }) {
  const zentral = !quelle && verwaltungZentral();
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (!zentral) return;
    let alive = true;
    apiRequest<{ schoolName?: string }>("GET", "/api/config").then((c) => { if (alive) setName(c.schoolName ?? null); }, () => undefined);
    return () => { alive = false; };
  }, [zentral]);
  if (!quelle) {
    if (!zentral || name === null) return null;
    return (
      <p className="muted small-print sch-schulname">
        Schulname: <strong>{name}</strong>. Er gilt für alle Fächer und lässt sich in der <a href={inVerwaltung(verwaltungHref.einstellungen())}>Verwaltung unter „Einstellungen“</a> ändern.
      </p>
    );
  }
  return <SchulnameFeld quelle={quelle} />;
}

function SchulnameFeld({ quelle }: { quelle: SchulnameQuelle }) {
  const { wert, umgebung, bisher } = quelle.stand;
  const [text, setText] = useState(wert ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { setText(wert ?? ""); }, [wert]);
  if (umgebung) {
    return <p className="small-print">Schulname: <strong>{umgebung}</strong>. Er steht in der Einstellung des Servers (SCHOOL_NAME) und gilt dort für alle Fächer.</p>;
  }
  const geaendert = text.trim() !== (wert ?? "");
  async function speichern() {
    setBusy(true); setError(null); setSaved(false);
    try { await quelle.speichern(text.trim() ? text.trim() : null); setSaved(true); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return (
    <div className="vw-feld">
      <label className="code-ips-field">
        <span>Name der Schule (erscheint auf der Anmeldeseite aller Fächer)</span>
        <input type="text" value={text} maxLength={120} onChange={(e) => { setText(e.target.value); setSaved(false); }} placeholder={bisher ?? ""} />
      </label>
      {!wert && <p className="muted small-print">{bisher ? `Noch nicht für alle Fächer festgelegt. Bis dahin zeigt jedes Fach seinen eigenen Namen, hier etwa „${bisher}“.` : "Noch nicht für alle Fächer festgelegt. Bis dahin zeigt jedes Fach seinen eigenen Namen."}</p>}
      {error && <p className="report-problem" role="alert">{error}</p>}
      <div className="sso-actions">
        <button type="button" className="button primary small" disabled={busy || !geaendert} onClick={() => void speichern()}>Speichern</button>
        {saved && !geaendert && <span className="small-print">Gespeichert</span>}
      </div>
    </div>
  );
}

function HideButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="icon-button small sch-hide" onClick={onClick} aria-label="ausblenden" title="ausblenden"><EyeOff size={16} aria-hidden="true" /></button>;
}

/** Abschnitt mit stabiler Kennung (id/data-section), Erklärung und „ausblenden“ */
function Section({ id, title, info, hide, extra, className = "", children }: { id: SchoolSection; title: string; info: string[]; hide: ReactNode; /** rechts in der Kopfzeile vor dem Info-Knopf (Letzte Aktivität: „3 üben gerade“) */ extra?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div id={`schule-${id}`} data-section={id} className="sch-section">
      <Panel title={title} className={"sch-panel " + className} aside={<span className="sch-aside">{extra}<InfoTip title={title} text={info} />{hide}</span>}>
        {children}
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 0. Aktivität: EINE Karte zum Umschalten (letzte 24 Stunden, Tage der letzten Wochen, Wochen des Schuljahrs); Kopfzeile rechts
// „● 3 üben gerade“ in allen drei Ansichten. Die Wahl merkt sich das Gerät (nur eine Bequemlichkeit: ohne Speicher „24 Stunden“).

const clock = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

type ActivityView = "stunden" | "tage" | "wochen";
const ACTIVITY_VIEWS: readonly { value: ActivityView; label: string }[] = [
  { value: "stunden", label: "24 Stunden" },
  { value: "tage", label: "5 Wochen" },
  { value: "wochen", label: "Schuljahr" },
];
const VIEW_KEY = `${profil.storage.dot}.schule.aktivitaet`;
function readView(): ActivityView {
  try { const v = localStorage.getItem(VIEW_KEY); return v === "tage" || v === "wochen" ? v : "stunden"; } catch { return "stunden"; }
}

function Activity({ data, live, hide }: { data: SchoolOverview; live: SchoolLive | null; hide: ReactNode }) {
  const [view, setView] = useState<ActivityView>(readView);
  const pick = (next: ActivityView) => { setView(next); try { localStorage.setItem(VIEW_KEY, next); } catch { /* nur für jetzt */ } };
  const extra = live && (
    <span className="sch-now-live" title={`${num(live.online)} eben fertig · von ${num(data.zahlen.kidsTotal)} angemeldeten Schüler:innen · Stand ${clock(live.at)} Uhr`}>
      <span className={"live-dot " + (live.practicing ? "uebt" : "online")} aria-hidden="true" />
      <strong>{num(live.practicing)}</strong> {live.practicing === 1 ? "übt" : "üben"} gerade
      {live.online > 0 && <span className="muted"> · {num(live.online)} eben fertig</span>}
    </span>
  );
  return (
    <Section id="jetzt" title={SCHOOL_SECTION_LABEL.jetzt} hide={hide} extra={extra} info={[
      live ? `Üben gerade: eine Runde läuft und wurde in den letzten ${live.minutes} Minuten gesichert. Eben fertig: Runde in dieser Zeit abgeschlossen.` : "Üben gerade: eine Runde läuft und wurde in den letzten Minuten gesichert.",
      "24 Stunden: je volle Stunde in Ortszeit, lädt sich alle 45 Sekunden neu. 5 Wochen: je Tag, Wochenenden und Ferien schraffiert. Schuljahr: je Woche (Montag bis Sonntag).",
    ]}>
      <Segment<ActivityView> size="sm" className="sch-switch" aria-label="Zeitraum der Säulen" value={view} options={ACTIVITY_VIEWS} onChange={pick} />
      {view === "stunden" && (!live ? <Loading /> : <HourChart hours={live.hours} today={live.today} kidsTotal={data.zahlen.kidsTotal} />)}
      {view === "tage" && <DayChart days={data.verlauf.days} live={live} kidsTotal={data.zahlen.kidsTotal} />}
      {view === "wochen" && <><WeekChart weeks={data.verlauf.weeks} kidsTotal={data.zahlen.kidsTotal} /><TimeSplit times={data.verlauf.times} /></>}
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 1. Diese Woche

function Tile({ label, now, before, unit, of }: { label: string; now: number; before: number; unit?: string; of?: string }) {
  return (
    <div className="sch-tile">
      <span className="sch-tile-label">{label}</span>
      <strong className="sch-big">{num(now)}</strong>
      {of && <span className="sch-tile-of">{of}</span>}
      <span className="sch-tile-before" title="Vergleich mit der ganzen Vorwoche (Montag bis Sonntag)">
        {now > before && <ArrowUp size={13} aria-label="schon mehr als" />}
        Vorwoche: {num(before)}{unit ? ` ${unit}` : ""}
      </span>
    </div>
  );
}

function Numbers({ data, hide }: { data: SchoolOverview; hide: ReactNode }) {
  const z = data.zahlen;
  return (
    <Section id="zahlen" title="Diese Woche" hide={hide} info={[
      `Montag ${dm(data.weekFrom)} bis heute, darunter die Vorwoche zum Vergleich.`,
      "Aktiv: mindestens eine Runde. Neu sicher: je Schüler:in und Übung einmal gezählt.",
    ]}>
      <div className="sch-tiles">
        <Tile label={`Aufgaben ${profil.gerechnet}`} now={z.tasks.now} before={z.tasks.before} />
        {z.levels && <Tile label="Level in Kursen gelöst" now={z.levels.now} before={z.levels.before} />}
        <Tile label="Runden" now={z.rounds.now} before={z.rounds.before} />
        <Tile label="Aktive Schüler:innen" now={z.activeKids.now} before={z.activeKids.before} of={`von ${num(z.kidsTotal)} angemeldeten`} />
        <Tile label="Aktive Lehrkräfte" now={z.activeTeachers.now} before={z.activeTeachers.before} of={`von ${num(z.teachersTotal)}`} />
        <Tile label="Übungen neu sicher" now={z.newSure.now} before={z.newSure.before} />
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 2. Verlauf

const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

/** Eine Säule des Diagramms (Woche oder Stunde) */
interface Col {
  key: string;
  tasks: number;
  kids: number;
  levels?: number;
  /** schraffiert (Ferien) */
  free?: boolean;
  /** läuft noch */
  current?: boolean;
  /** Beschriftung unter der Säule */
  axis?: string;
  /** ganzer Satz für die Zeile unter dem Diagramm und den Vorleser */
  caption: string;
  /** Zusatz im Schild über der Säule */
  note?: string;
  /** erste Säule einer Woche (Tagesansicht: etwas Abstand davor) */
  weekStart?: boolean;
  /** Name der Ferien oben in der schraffierten Fläche (nur an der ersten Säule einer Folge), `span` = Säulen der Folge */
  holiday?: { name: string; span: number };
}

const kidsText = (n: number) => `${num(n)} ${n === 1 ? "Schüler:in" : "Schüler:innen"}`;
/** „18 von 240 Schüler:innen“: nur im Satz unter dem Diagramm, nicht im Schild über der Säule */
const kidsOf = (n: number, total: number) => `${num(n)} von ${num(total)} ${total === 1 ? "Schüler:in" : "Schüler:innen"}`;
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T12:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);

/** Säulen (HTML statt SVG: wächst mit der Breite, Beschriftung bleibt gleich groß); Wochen und Stunden teilen sich Form und Stil */
function Columns({ cols, label, legend }: { cols: Col[]; label: string; legend: ReactNode }) {
  // gewählte Säule (Antippen/Tastatur) für die Zeile unter dem Diagramm. Darüberfahren zeigt nur das Schild über der
  // Säule – reines CSS (:hover), ohne React-Zustand: in Safari löste jede Änderung am Seitenbaum ein spürbares Neuberechnen
  // der Stilregeln aus (viele :has()-Regeln), das Diagramm wirkte träge
  const [picked, setPicked] = useState<string | null>(null);
  const max = Math.max(1, ...cols.map((w) => w.tasks));
  const sel = cols.find((w) => w.key === picked) ?? cols[cols.length - 1];
  return (
    <div className="sch-chart">
      <div className="sch-cols" role="group" aria-label={label}>
        {cols.map((w, i) => (
          <button key={w.key} type="button" className={"sch-col" + (w.free ? " free" : "") + (w.current ? " current" : "") + (w.weekStart && i > 0 ? " week-start" : "") + (w.key === sel.key ? " picked" : "")}
            onClick={() => setPicked(w.key)} onFocus={() => setPicked(w.key)} aria-label={w.caption}>
            {w.tasks > 0 && (
              <span className="sch-col-nums" aria-hidden="true">
                <span><ClipboardList size={12} />{num(w.tasks)}</span>
                <span><User size={12} />{num(w.kids)}</span>
              </span>
            )}
            <span className="sch-col-bar" style={{ height: w.tasks ? `max(2px, calc((100% - var(--sch-nums)) * ${(w.tasks / max).toFixed(4)}))` : 0 }} />
            <span className={"sch-col-tip" + (i < 2 ? " start" : i > cols.length - 3 ? " end" : "")} aria-hidden="true">
              <b>{num(w.tasks)}</b> Aufgaben · {kidsText(w.kids)}{w.levels ? ` · ${num(w.levels)} Level` : ""}{w.note ? ` · ${w.note}` : ""}
            </span>
            {w.holiday && <span className="sch-col-holiday" aria-hidden="true" style={{ width: `calc(${w.holiday.span} * 100% + ${(w.holiday.span - 1) * 2}px)` }}>{w.holiday.name}</span>}
            {w.axis && <span className={"sch-col-month" + (w.current ? " now" : i > cols.length - 7 ? " near-end" : "") + (i < 2 ? " start" : i > cols.length - 3 ? " end" : "")} aria-hidden="true">{w.axis.startsWith("Mo ") ? <><span className="sch-wd">Mo </span>{w.axis.slice(3)}</> : w.axis}</span>}
          </button>
        ))}
      </div>
      <p className="sch-caption" aria-live="polite">{sel.caption}</p>
      <p className="sch-legend">{legend}</p>
    </div>
  );
}

function WeekChart({ weeks, kidsTotal }: { weeks: SchoolWeekBar[]; kidsTotal: number }) {
  const cols: Col[] = weeks.map((w, i) => {
    const month = Number(w.from.slice(5, 7));
    const newMonth = i === 0 || Number(weeks[i - 1].from.slice(5, 7)) !== month;
    return {
      key: w.from, tasks: w.tasks, kids: w.kids, levels: w.levels, free: !!w.ferien, current: w.current, ...(newMonth ? { axis: MONTHS[month - 1] } : {}), ...(w.ferien ? { note: "Ferien" } : {}),
      caption: `Woche ab ${dayLabel(w.from)}${w.current ? " (läuft)" : ""}: ${w.ferien ? "Ferien: " : ""}${num(w.tasks)} Aufgaben · ${kidsOf(w.kids, kidsTotal)}${w.levels ? ` · ${num(w.levels)} Level` : ""}${i > 0 ? ` · Vorwoche: ${num(weeks[i - 1].tasks)}` : ""}`,
    };
  });
  return (
    <Columns cols={cols} label="Aufgaben pro Woche seit Schuljahresbeginn" legend={<>
      <span className="sch-leg"><ClipboardList size={14} aria-hidden="true" /> Aufgaben</span> <span className="sch-leg"><User size={14} aria-hidden="true" /> Schüler:innen, die geübt haben</span> <span className="sch-leg"><span className="sch-swatch bar" /> Aufgaben pro Woche</span> <span className="sch-leg"><span className="sch-swatch ferien" /> Ferien (ganze Schulwoche frei)</span>
    </>} />
  );
}

const WEEKDAY = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

/** Säulen je Tag (laufende Woche und die vier davor): Montag beschriftet und mit etwas Abstand, freie Tage schraffiert.
 *  Heute zählt mit den laufenden Runden (live), damit die Zahl zu „3 üben gerade“ passt. */
function DayChart({ days, live, kidsTotal }: { days: SchoolDayBar[]; live: SchoolLive | null; kidsTotal: number }) {
  const holidayName = (d: SchoolDayBar) => (d.free && d.free !== "Wochenende" && d.free !== "Feiertag" ? d.free : null);
  const cols: Col[] = days.map((d, i) => {
    const weekday = new Date(d.date + "T12:00:00Z").getUTCDay();
    let tasks = d.tasks;
    let kids = d.kids;
    if (live && d.date === live.today) {
      const hoursToday = live.hours.filter((h) => h.date === live.today);
      tasks = hoursToday.reduce((sum, h) => sum + h.tasks, 0);
      kids = Math.max(d.kids, ...hoursToday.map((h) => h.kids), live.practicing);
    }
    const before = days.find((x) => x.date === addDays(d.date, -7));
    // Ferienname einmal pro Folge: an der ersten Säule; ein Wochenende mitten in den Ferien unterbricht die Folge nicht
    const name = holidayName(d);
    let holiday: Col["holiday"];
    if (name) {
      let prev = i - 1;
      while (prev >= 0 && days[prev].free === "Wochenende") prev--;
      if (prev < 0 || holidayName(days[prev]) !== name) {
        let last = i;
        for (let k = i + 1; k < days.length; k++) { if (holidayName(days[k]) === name) last = k; else if (days[k].free !== "Wochenende") break; }
        holiday = { name, span: last - i + 1 };
      }
    }
    return {
      key: d.date, tasks, kids, levels: d.levels, free: !!d.free, current: d.current, weekStart: weekday === 1, ...(holiday ? { holiday } : {}),
      ...(d.current ? { axis: "heute" } : weekday === 1 ? { axis: `Mo ${dm(d.date)}` } : {}), ...(d.free ? { note: d.free } : {}),
      caption: `${WEEKDAY[weekday]} ${dm(d.date)}${d.current ? " (heute, läuft)" : ""}: ${d.free ? d.free + ", " : ""}${num(tasks)} Aufgaben · ${kidsOf(kids, kidsTotal)}${d.levels ? ` · ${num(d.levels)} Level` : ""}${before ? ` · Vorwoche: ${num(before.tasks)}` : ""}`,
    };
  });
  return (
    <Columns cols={cols} label="Aufgaben pro Tag in den letzten fünf Wochen" legend={<>
      <span className="sch-leg"><ClipboardList size={14} aria-hidden="true" /> Aufgaben</span> <span className="sch-leg"><User size={14} aria-hidden="true" /> Schüler:innen, die an dem Tag geübt haben</span> <span className="sch-leg"><span className="sch-swatch bar" /> Aufgaben pro Tag</span> <span className="sch-leg"><span className="sch-swatch ferien" /> Wochenende, Ferien, Feiertag</span>
    </>} />
  );
}

/** Säulen je Stunde der letzten 24 Stunden (Ortszeit): Aufgaben als Höhe, verschiedene Schüler:innen als Zahl */
function HourChart({ hours, today, kidsTotal }: { hours: SchoolHourBar[]; today: string; kidsTotal: number }) {
  const cols: Col[] = hours.map((h) => ({
    key: h.from, tasks: h.tasks, kids: h.kids, levels: h.levels, current: h.current, ...(h.hour === 0 ? { axis: `${WEEKDAY[new Date(h.date + "T12:00:00Z").getUTCDay()]} ${dm(h.date)}` } : h.hour % 6 === 0 ? { axis: `${h.hour} Uhr` } : {}),
    caption: `${h.date === today ? "Heute" : "Gestern"} ${h.hour} bis ${h.hour + 1} Uhr${h.current ? " (läuft)" : ""}: ${num(h.tasks)} Aufgaben · ${kidsOf(h.kids, kidsTotal)}${h.levels ? ` · ${num(h.levels)} Level` : ""}`,
  }));
  return (
    <Columns cols={cols} label="Aufgaben pro Stunde in den letzten 24 Stunden" legend={<>
      <span className="sch-leg"><ClipboardList size={14} aria-hidden="true" /> Aufgaben</span> <span className="sch-leg"><User size={14} aria-hidden="true" /> Schüler:innen, die in der Stunde geübt haben</span> <span className="sch-leg"><span className="sch-swatch bar" /> Aufgaben pro Stunde</span>
    </>} />
  );
}

const TIME_PARTS = [
  { key: "morning", label: "Schulvormittag", hint: "Mo–Fr 7 bis 14 Uhr" },
  { key: "afternoon", label: "Nachmittag", hint: "Mo–Fr 14 bis 18 Uhr" },
  { key: "evening", label: "Abend", hint: "Mo–Fr 18 bis 7 Uhr" },
  { key: "free", label: "Wochenende/Ferien", hint: "Samstag, Sonntag, Ferien und Feiertage" },
] as const;

function TimeSplit({ times }: { times: SchoolOverview["verlauf"]["times"] }) {
  const total = times.morning + times.afternoon + times.evening + times.free;
  if (!total) return <p className="muted">Seit Schuljahresbeginn wurde noch nicht geübt.</p>;
  return (
    <div className="sch-times">
      <h3 className="sch-sub">Wann wird geübt?</h3>
      <div className="sch-stack" role="img" aria-label={"Anteil der Aufgaben: " + TIME_PARTS.map((p) => `${p.label} ${percent(times[p.key], total)} %`).join(", ")}>
        {TIME_PARTS.map((p) => times[p.key] > 0 && <span key={p.key} className={"sch-seg " + p.key} style={{ flexGrow: times[p.key] }} title={`${p.label} (${p.hint}): ${num(times[p.key])} Aufgaben`} />)}
      </div>
      <ul className="sch-legend-list">
        {TIME_PARTS.map((p) => (
          <li key={p.key} title={p.hint}><span className={"sch-swatch " + p.key} /> {p.label} <strong>{percent(times[p.key], total)} %</strong></li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Klassen

function Classes({ data, live, hide }: { data: SchoolOverview; live: SchoolLive | null; hide: ReactNode }) {
  const nowByClass = new Map((live?.classes ?? []).map((c) => [c.classId, c]));
  return (
    <Section id="klassen" title="Klassen" hide={hide} info={[
      "Jetzt: wie viele Schüler:innen der Klasse gerade üben. Aktiv: mindestens eine Runde seit Montag. Aufgaben pro Schüler:in: nur diese Woche.",
      `„Ruhig“: seit 14 Tagen keine Runde ${profil.geuebt}, Ferien zählen mit.`,
    ]}>
      {data.klassen.length === 0 ? <p className="muted">Es gibt noch keine Klassen mit Schüler:innen.</p> : (
        <div className="sch-scroll" tabIndex={0} role="region" aria-label="Tabelle der Klassen, seitlich scrollbar">
          <table className="sch-table">
            <thead>
              <tr><th scope="col">Klasse</th><th scope="col">Lehrkraft</th><th scope="col" className="num">Schüler:innen</th><th scope="col">Jetzt</th><th scope="col">Aktiv diese Woche</th><th scope="col" className="num">Aufgaben pro Schüler:in</th><th scope="col" className="num">Offene Hausaufgaben</th><th scope="col">Zuletzt aktiv</th></tr>
            </thead>
            <tbody>
              {data.klassen.map((k) => (
                <tr key={k.classId}>
                  <th scope="row">{k.name}</th>
                  <td>{k.teacher ?? <span className="muted">–</span>}</td>
                  <td className="num">{num(k.students)}</td>
                  <td>{(() => { const n = nowByClass.get(k.classId)?.practicing ?? 0; return n > 0 ? <LiveCount state="uebt" count={n} text={n === 1 ? "1 Schüler:in übt gerade" : `${n} Schüler:innen üben gerade`} /> : <span className="muted">–</span>; })()}</td>
                  <td><span className="sch-active"><Meter value={k.active} total={k.students} /><span>{k.active} von {k.students}</span></span></td>
                  <td className="num">{k.tasksPerKid.toLocaleString("de-DE", { maximumFractionDigits: 1 })}</td>
                  <td className="num">{k.openHomework || <span className="muted">–</span>}</td>
                  <td>
                    {lastLabel(k.lastActive, data.today)}
                    {k.quietDays !== null && <span className="sch-quiet">seit {Math.floor(k.quietDays / 7)} Wochen ruhig</span>}
                    {k.lastActive === null && <span className="sch-quiet">noch nicht geübt</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 4. Übungen

function Content({ data, hide }: { data: SchoolOverview; hide: ReactNode }) {
  const { popular, tricky } = data.inhalte;
  const top = Math.max(1, ...popular.map((p) => p.tasks));
  return (
    <Section id="inhalte" title="Übungen" hide={hide} info={[
      "Meistgeübt: die zehn Übungen mit den meisten Aufgaben seit Schuljahresbeginn. Werkstatt-Übungen sind nicht dabei.",
      "Vielleicht hakelig: oft nicht im ersten Versuch gelöst. Ab 50 Aufgaben von 5 Schüler:innen, höchster Anteil zuerst.",
    ]}>
      <div className="sch-two">
        <div>
          <h3 className="sch-sub">Meistgeübt</h3>
          {popular.length === 0 ? <p className="muted">Noch keine Daten.</p> : (
            <ol className="sch-rank">
              {popular.map((p) => (
                <li key={p.blockId}>
                  <span className="sch-rank-title">{p.title}</span>
                  <span className="sch-rank-bar" aria-hidden="true"><span style={{ width: Math.max(3, Math.round((p.tasks / top) * 100)) + "%" }} /></span>
                  <span className="sch-rank-num">{num(p.tasks)} Aufgaben · {num(p.kids)} {p.kids === 1 ? "Schüler:in" : "Schüler:innen"}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <h3 className="sch-sub">Vielleicht hakelig</h3>
          {tricky.length === 0 ? <p className="muted">Zur Zeit fällt keine Übung auf (es braucht mindestens 50 Aufgaben von 5 Schüler:innen).</p> : (
            <>
              <ul className="sch-tricky">
                {tricky.map((t) => (
                  <li key={t.blockId}>
                    <span className="sch-rank-title">{t.title}</span>
                    <span className="sch-rank-num">{t.share} % nicht im ersten Versuch · {num(t.tasks)} Aufgaben, {num(t.kids)} Schüler:innen</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 5. Rekorde

function Records({ data, hide }: { data: SchoolOverview; hide: ReactNode }) {
  const r = data.rekorde;
  return (
    <Section id="rekorde" title={`Seit Schuljahresbeginn (${dm(data.yearFrom)})`} className="sch-records" hide={hide} info={[
      "Über die ganze Schule, jedes Kind nur einmal gezählt.",
      "Hausaufgaben pünktlich: Anteil der fälligen Hausaufgaben, die bis zum Termin erledigt waren.",
    ]}>
      <div className="sch-fame">
        <Fame value={num(r.tasks)} label={`Aufgaben ${profil.gerechnet}`} />
        {r.levels ? <Fame value={num(r.levels)} label="Level gelöst" sub="in Kursen" /> : null}
        <Fame value={num(r.rounds)} label="Runden geübt" />
        <Fame value={num(r.kids)} label="Schüler:innen haben geübt" />
        <Fame value={num(r.praiseSent)} label="Lob-Karten verschickt" sub={r.praiseSent ? `davon ${num(r.praiseOpened)} geöffnet` : undefined} />
        {r.homeworkDue > 0 && <Fame value={`${percent(r.homeworkOnTime, r.homeworkDue)} %`} label="Hausaufgaben pünktlich" sub={`${num(r.homeworkOnTime)} von ${num(r.homeworkDue)} fälligen`} />}
      </div>
    </Section>
  );
}

function Fame({ value, label, sub }: { value: string; label: string; sub?: string }) {
  return (
    <div className="sch-fame-item">
      <strong>{value}</strong>
      <span>{label}</span>
      {sub && <small>{sub}</small>}
    </div>
  );
}
