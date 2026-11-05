// Verwaltung → „Schulüberblick“ (nur Admins): Zahlen der ganzen Schule, nie Namen von Kindern (Lehrkräfte stehen nur in der
// Klassentabelle). Fünf Abschnitte; jeder lässt sich ausblenden (Knopf „Ansicht anpassen …“ oder das Auge am Abschnitt) –
// die Wahl liegt je Admin auf dem Server und gilt damit auch am Beamer-Laptop. Rechenwege: server/admin-school.ts.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowUp, ClipboardList, EyeOff, SlidersHorizontal, User } from "lucide-react";
import { SCHOOL_SECTIONS, SCHOOL_SECTION_LABEL, type SchoolOverview, type SchoolSection, type SchoolWeekBar } from "../shared/admin-school";
import { dayLabel } from "@app/src/shared/lernstand";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Empty, Meter, Pop } from "@schule/kern/src/ui/layout";
import { Panel } from "@schule/kern/src/ui/DashboardPanels";
import { InfoTip } from "@app/src/ui/lernstand/LernstandTab";
import "@schule/kern/src/ui/adminschool.css";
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
  const toggle = (id: SchoolSection) => change(isHidden(id) ? hidden.filter((h) => h !== id) : SCHOOL_SECTIONS.filter((s) => s === id || hidden.includes(s)));

  if (!data) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading />;
  const hide = (id: SchoolSection) => <HideButton onClick={() => toggle(id)} />;
  const shown = SCHOOL_SECTIONS.filter((s) => !isHidden(s));
  return (
    <div className="sch">
      <div className="sch-toolbar">
        <p className="muted small-print">Zahlen der ganzen Schule, ohne Namen von Kindern.</p>
        <Pop label="Ansicht anpassen" className="sch-view" button={<><SlidersHorizontal size={16} aria-hidden="true" /> Ansicht anpassen …</>}>
          {() => (
            <div className="sch-view-menu">
              <strong>Das soll zu sehen sein</strong>
              {SCHOOL_SECTIONS.map((id) => (
                <label key={id} className="sch-check">
                  <input type="checkbox" checked={!isHidden(id)} onChange={() => toggle(id)} />
                  <span>{SCHOOL_SECTION_LABEL[id]}</span>
                </label>
              ))}
              <button type="button" className="button ghost small" disabled={!hidden.length} onClick={() => change([])}>Alles zeigen</button>
            </div>
          )}
        </Pop>
      </div>
      {saveError && <ErrorBox message={saveError} />}
      {shown.length === 0 && <Empty icon={<EyeOff size={28} />} title="Alle Abschnitte sind ausgeblendet" text="Mit „Ansicht anpassen …“ holst du sie zurück."><button type="button" className="button" onClick={() => change([])}>Alles zeigen</button></Empty>}
      {!isHidden("zahlen") && <Numbers data={data} hide={hide("zahlen")} />}
      {!isHidden("verlauf") && <Course data={data} hide={hide("verlauf")} />}
      {!isHidden("klassen") && <Classes data={data} hide={hide("klassen")} />}
      {!isHidden("inhalte") && <Content data={data} hide={hide("inhalte")} />}
      {!isHidden("rekorde") && <Records data={data} hide={hide("rekorde")} />}
    </div>
  );
}

function HideButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="icon-button small sch-hide" onClick={onClick} aria-label="ausblenden" title="ausblenden"><EyeOff size={16} aria-hidden="true" /></button>;
}

/** Abschnitt mit stabiler Kennung (id/data-section), Erklärung und „ausblenden“ */
function Section({ id, title, info, hide, className = "", children }: { id: SchoolSection; title: string; info: string[]; hide: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div id={`schule-${id}`} data-section={id} className="sch-section">
      <Panel title={title} className={"sch-panel " + className} aside={<span className="sch-aside"><InfoTip title={title} text={info} />{hide}</span>}>
        {children}
      </Panel>
    </div>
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
      `Montag ${dm(data.weekFrom)} bis heute. Darunter steht die ganze Vorwoche (Montag bis Sonntag) zum Vergleich; der Pfeil erscheint, sobald diese Woche schon höher liegt.`,
      `Aufgaben und Runden: alles, was Kinder ${profil.gerechnet} haben.`,
      ...(z.levels ? ["Level in Kursen: gelöste Programmier-Level der Kurse (nicht Übungsaufgaben)."] : []),
      "Aktive Kinder: mindestens eine Runde, gemessen an den Kindern, die sich schon angemeldet haben.",
      "Aktive Lehrkräfte: haben Hausaufgaben gestellt, Lob geschickt oder sich angemeldet (bei der Vorwoche zählt nur die letzte Anmeldung).",
      "Neu sicher: Übungen, die ein Kind in dieser Woche nach der Lernstand-Regel sicher geschafft hat, über alle Kinder summiert.",
    ]}>
      <div className="sch-tiles">
        <Tile label={`Aufgaben ${profil.gerechnet}`} now={z.tasks.now} before={z.tasks.before} />
        {z.levels && <Tile label="Level in Kursen gelöst" now={z.levels.now} before={z.levels.before} />}
        <Tile label="Runden" now={z.rounds.now} before={z.rounds.before} />
        <Tile label="Aktive Kinder" now={z.activeKids.now} before={z.activeKids.before} of={`von ${num(z.kidsTotal)} angemeldeten`} />
        <Tile label="Aktive Lehrkräfte" now={z.activeTeachers.now} before={z.activeTeachers.before} of={`von ${num(z.teachersTotal)}`} />
        <Tile label="Übungen neu sicher" now={z.newSure.now} before={z.newSure.before} />
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 2. Verlauf

const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

/** Säulen je Woche (HTML statt SVG: wächst mit der Breite, Beschriftung bleibt gleich groß) */
function WeekChart({ weeks }: { weeks: SchoolWeekBar[] }) {
  // gewählte Woche (Antippen/Tastatur) für die Zeile unter dem Diagramm. Darüberfahren zeigt nur das Schild über der
  // Säule – reines CSS (:hover), ohne React-Zustand: in Safari löste jede Änderung am Seitenbaum ein spürbares Neuberechnen
  // der Stilregeln aus (viele :has()-Regeln), das Diagramm wirkte träge
  const [picked, setPicked] = useState<string | null>(null);
  const max = Math.max(1, ...weeks.map((w) => w.tasks));
  const sel = weeks.find((w) => w.from === picked) ?? weeks[weeks.length - 1];
  const caption = (w: SchoolWeekBar) => `Woche ab ${dayLabel(w.from)}${w.current ? " (läuft)" : ""}: ${w.ferien ? "Ferien: " : ""}${num(w.tasks)} Aufgaben · ${num(w.kids)} ${w.kids === 1 ? "Kind" : "Kinder"}${w.levels ? ` · ${num(w.levels)} Level` : ""}`;
  return (
    <div className="sch-chart">
      <div className="sch-cols" role="group" aria-label="Aufgaben pro Woche seit Schuljahresbeginn">
        {weeks.map((w, i) => {
          const month = Number(w.from.slice(5, 7));
          const newMonth = i === 0 || Number(weeks[i - 1].from.slice(5, 7)) !== month;
          return (
            <button key={w.from} type="button" className={"sch-col" + (w.ferien ? " free" : "") + (w.current ? " current" : "") + (w.from === sel.from ? " picked" : "")}
              onClick={() => setPicked(w.from)} onFocus={() => setPicked(w.from)} aria-label={caption(w)}>
              {w.tasks > 0 && (
                <span className="sch-col-nums" aria-hidden="true">
                  <span><ClipboardList size={12} />{num(w.tasks)}</span>
                  <span><User size={12} />{num(w.kids)}</span>
                </span>
              )}
              <span className="sch-col-bar" style={{ height: w.tasks ? `max(2px, calc((100% - var(--sch-nums)) * ${(w.tasks / max).toFixed(4)}))` : 0 }} />
              <span className={"sch-col-tip" + (i < 2 ? " start" : i > weeks.length - 3 ? " end" : "")} aria-hidden="true">
                <b>{num(w.tasks)}</b> Aufgaben · {num(w.kids)} {w.kids === 1 ? "Kind" : "Kinder"}{w.levels ? ` · ${num(w.levels)} Level` : ""}{w.ferien ? " · Ferien" : ""}
              </span>
              {newMonth && <span className="sch-col-month" aria-hidden="true">{MONTHS[month - 1]}</span>}
            </button>
          );
        })}
      </div>
      <p className="sch-caption" aria-live="polite">{caption(sel)}</p>
      <p className="sch-legend"><ClipboardList size={14} aria-hidden="true" /> Aufgaben <User size={14} aria-hidden="true" /> Kinder, die geübt haben <span className="sch-swatch bar" /> Aufgaben pro Woche <span className="sch-swatch ferien" /> Ferien (ganze Schulwoche frei)</p>
    </div>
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

function Course({ data, hide }: { data: SchoolOverview; hide: ReactNode }) {
  return (
    <Section id="verlauf" title="Verlauf im Schuljahr" hide={hide} info={[
      "Aufgaben pro Woche seit Schuljahresbeginn (Montag bis Sonntag). Antippen oder darüberfahren zeigt auch, wie viele Kinder geübt haben.",
      "Schraffiert: Wochen, in denen alle Schultage Ferien oder Feiertage sind.",
      "Wann wird geübt? Anteil aller Aufgaben im Schuljahr nach Uhrzeit der Runde.",
    ]}>
      <WeekChart weeks={data.verlauf.weeks} />
      <TimeSplit times={data.verlauf.times} />
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 3. Klassen

function Classes({ data, hide }: { data: SchoolOverview; hide: ReactNode }) {
  return (
    <Section id="klassen" title="Klassen" hide={hide} info={[
      "Eine Zeile je Klasse mit Kindern, nach Klassenname sortiert, keine Rangfolge.",
      "Aktiv: Kinder mit mindestens einer Runde seit Montag. Aufgaben pro Kind: alle Aufgaben dieser Woche geteilt durch die Zahl der Kinder der Klasse.",
      "Offene Hausaufgaben: Hausaufgaben der Klasse mit Termin heute oder später.",
      `„Ruhig“ steht, wenn die Klasse seit mindestens 14 Tagen keine Runde ${profil.geuebt} hat (Ferien zählen mit).`,
    ]}>
      {data.klassen.length === 0 ? <p className="muted">Es gibt noch keine Klassen mit Kindern.</p> : (
        <div className="sch-scroll" tabIndex={0} role="region" aria-label="Tabelle der Klassen, seitlich scrollbar">
          <table className="sch-table">
            <thead>
              <tr><th scope="col">Klasse</th><th scope="col">Lehrkraft</th><th scope="col" className="num">Kinder</th><th scope="col">Aktiv diese Woche</th><th scope="col" className="num">Aufgaben pro Kind</th><th scope="col" className="num">Offene Hausaufgaben</th><th scope="col">Zuletzt aktiv</th></tr>
            </thead>
            <tbody>
              {data.klassen.map((k) => (
                <tr key={k.classId}>
                  <th scope="row">{k.name}</th>
                  <td>{k.teacher ?? <span className="muted">–</span>}</td>
                  <td className="num">{num(k.students)}</td>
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
      "Meistgeübt: die zehn Übungen mit den meisten Aufgaben seit Schuljahresbeginn, dazu die Zahl der Kinder.",
      "Vielleicht hakelig: Übungen mit besonders vielen Aufgaben, die nicht im ersten Versuch gelöst wurden (mindestens 50 Aufgaben von mindestens 5 Kindern). Das ist nur ein Hinweis, dass Aufgaben missverständlich sein könnten, kein Urteil über Kinder oder Klassen.",
      "Übungen aus der Werkstatt sind nicht dabei.",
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
                  <span className="sch-rank-num">{num(p.tasks)} Aufgaben · {num(p.kids)} {p.kids === 1 ? "Kind" : "Kinder"}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <h3 className="sch-sub">Vielleicht hakelig</h3>
          {tricky.length === 0 ? <p className="muted">Zur Zeit fällt keine Übung auf (es braucht mindestens 50 Aufgaben von 5 Kindern).</p> : (
            <>
              <ul className="sch-tricky">
                {tricky.map((t) => (
                  <li key={t.blockId}>
                    <span className="sch-rank-title">{t.title}</span>
                    <span className="sch-rank-num">{t.share} % nicht im ersten Versuch · {num(t.tasks)} Aufgaben, {num(t.kids)} Kinder</span>
                  </li>
                ))}
              </ul>
              <p className="muted small-print">Ein Hinweis, dass die Aufgaben vielleicht missverständlich sind, oder einfach schwer.</p>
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
      "Alles seit dem 1. August, über die ganze Schule.",
      ...(r.levels ? ["Level gelöst: gelöste Programmier-Level der Kurse (nicht Übungsaufgaben)."] : []),
      "Hausaufgaben pünktlich: Anteil der fälligen Hausaufgaben (je Kind), die bis zum Termin erledigt waren.",
      "Lob-Karten: verschickte Karten, davon von den Kindern geöffnet.",
    ]}>
      <div className="sch-fame">
        <Fame value={num(r.tasks)} label={`Aufgaben ${profil.gerechnet}`} />
        {r.levels ? <Fame value={num(r.levels)} label="Level gelöst" sub="in Kursen" /> : null}
        <Fame value={num(r.rounds)} label="Runden geübt" />
        <Fame value={num(r.kids)} label="Kinder haben geübt" />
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
