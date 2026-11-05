// Bausteine der Lehrkraft-Übersicht, die auch die Klassenseite (Reiter „Lernstand“) zeigt: Karten „Braucht
// Aufmerksamkeit“ und „Am meisten geübt“ mit Zeitraum-Auswahl (gemeinsam gemerkt), Protokoll-Dialog eines Kindes.
import { useEffect, useState, type ReactNode } from "react";
import { AlertCircle, ChevronRight, Info } from "lucide-react";
import type { ClassHighlights, DashboardAttention, DashboardStudent } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { Dialog, dueText, ErrorBox, formatClassName } from "./common";
import { useShortNamesFor } from "./kidNames";
import { ResultRing } from "./Grade";
import { StudentRuns } from "@app/src/ui/RunLog";
import { href } from "@app/src/ui/router";
import { useEntryState } from "./returnTo";
import { Pop } from "./layout";
import { Select } from "./Select";
import { profil } from "../shared/profil";

/** „Braucht Aufmerksamkeit“: höchstens so viele Zeilen, dann „Alle zeigen“ */
const ATTENTION_FIRST = 5;

export function Panel({ title, count, countUnit, children, className = "", foot, aside }: { title: string; count?: number; countUnit?: [string, string]; children: ReactNode; className?: string; foot?: ReactNode; aside?: ReactNode }) {
  return (
    <section className={"dash-panel " + className} aria-label={title}>
      <div className="dash-panel-head">
        <h2 className="section-title">{title}{count !== undefined && count > 0 && <span className="tabs-count">{countUnit ? `${count} ${count === 1 ? countUnit[0] : countUnit[1]}` : count}</span>}</h2>
        {aside}
      </div>
      {children}
      {foot && <div className="dash-foot">{foot}</div>}
    </section>
  );
}

/** mehr als eine Klasse in der Liste? Sonst lassen wir die Klasse weg. */
const manyClasses = (list: readonly { classId: string }[]) => new Set(list.map((item) => item.classId)).size > 1;

// ---------------------------------------------------------------------------
// Zeitraum für „Am meisten geübt“ (Übersicht und Klassenseite teilen sich den gemerkten Wert)

export type ActivePeriod = "today" | "week" | "month" | "all";
const PERIOD_KEY = `${profil.storage.dot}.dashboard.aktiv`;
const ACTIVE_PERIODS: { value: ActivePeriod; label: string; empty: string }[] = [
  { value: "today", label: "heute", empty: "Heute wurde noch nicht geübt." },
  { value: "week", label: "diese Woche", empty: "Diese Woche wurde noch nicht geübt." },
  { value: "month", label: "diesen Monat", empty: "Diesen Monat wurde noch nicht geübt." },
  { value: "all", label: "insgesamt", empty: "Es wurde noch nicht geübt." },
];

export function useActivePeriod(): [ActivePeriod, (value: ActivePeriod) => void] {
  const [period, setPeriod] = useState<ActivePeriod>(() => {
    try { const saved = localStorage.getItem(PERIOD_KEY); return ACTIVE_PERIODS.some((item) => item.value === saved) ? (saved as ActivePeriod) : "week"; } catch { return "week"; }
  });
  const choose = (value: ActivePeriod) => {
    setPeriod(value);
    try { localStorage.setItem(PERIOD_KEY, value); } catch { /* ohne Speicher: nur für diese Sitzung */ }
  };
  return [period, choose];
}

// ---------------------------------------------------------------------------
// Protokoll eines Kindes zu einem Block bzw. Blatt

export type RunsTarget = { classId: string; studentId: string; name: string; title: string; blockId: string | null; worksheetId: string | null };

export function RunsDialog({ runs, onClose }: { runs: RunsTarget; onClose: () => void }) {
  const short = useShortNamesFor([runs]);
  return (
    <Dialog title={`${short(runs)} · ${runs.title}`} onClose={onClose} wide>
      {runs.blockId || runs.worksheetId
        ? <StudentRuns classId={runs.classId} studentId={runs.studentId} {...(runs.worksheetId ? { worksheetId: runs.worksheetId } : { blockId: runs.blockId! })} />
        : <p className="muted">Noch keine Runde zu dieser Übung. <a href={href.teacherClass(runs.classId)}>Zur Klasse</a></p>}
    </Dialog>
  );
}

/** % überall dasselbe Maß: Punkte der Runde */
const POINTS_TEXT = "% = Punkte (1. Versuch 2, 2. Versuch 1)";
const WHERE_TEXT: Record<NonNullable<DashboardAttention["bestWhere"]>, string> = { homework: "(in der Hausaufgabe)", plan: "(im Trainingsplan)", free: "(frei geübt)" };
const notStartedText = (item: DashboardAttention) => `${item.started ? `Hausaufgabe angefangen, ${item.started.done} von ${item.started.count} fertig` : "Hausaufgabe noch nicht begonnen"}${item.dueDate ? " · " + (dueText(item.dueDate) ?? "") : ""}`;

const attentionRuns = (item: DashboardAttention): RunsTarget =>
  ({ classId: item.classId, studentId: item.studentId, name: item.name, title: item.title, blockId: item.blockId, worksheetId: item.worksheetId });

// ---------------------------------------------------------------------------
// Braucht Aufmerksamkeit

/** gleiche Ursache zusammenfassen: mehrere Kinder mit derselben nicht begonnenen Hausaufgabe → eine Zeile */
function attentionRows(list: readonly DashboardAttention[]): { key: string; items: DashboardAttention[] }[] {
  const rows: { key: string; items: DashboardAttention[] }[] = [];
  const byKey = new Map<string, { key: string; items: DashboardAttention[] }>();
  for (const item of list) {
    const key = item.reason === "not-started" && !item.started ? "n:" + item.assignmentId : "s:" + item.assignmentId + ":" + item.studentId;
    const row = byKey.get(key);
    if (row) { row.items.push(item); continue; }
    const next = { key, items: [item] };
    byKey.set(key, next);
    rows.push(next);
  }
  return rows;
}

export function AttentionPanel({ items, total, onOpen, className = "", empty = "Gerade nichts, alle sind im Plan." }: {
  items: readonly DashboardAttention[];
  /** echte Zahl der Kinder (die Liste ist gekürzt) */
  total?: number;
  onOpen: (target: RunsTarget) => void;
  className?: string;
  empty?: string;
}) {
  const [all, setAll] = useEntryState("attention.all" + className, false);
  const [openGroup, setOpenGroup] = useEntryState<string | null>("attention.group" + className, null);
  const rows = attentionRows(items);
  const showClass = manyClasses(items);
  const short = useShortNamesFor(items);
  const classSuffix = (item: DashboardAttention) => showClass ? <span className="muted"> · {formatClassName(item.className)}</span> : null;
  return (
    <Panel
      title="Braucht Aufmerksamkeit"
      count={total ?? items.length}
      countUnit={["Kind", "Kinder"]}
      className={"dash-attention " + className}
      aside={
        <Pop label="Erklärung zu „Braucht Aufmerksamkeit“" className="legend-pop dash-info" button={<Info size={18} aria-hidden="true" />}>
          {() => (
            <div className="legend-body">
              <p>Hausaufgabe heute (oder schon) fällig und noch nicht geübt, oder beste Runde unter 50 Punkten (weniger als alles im 2. Versuch selbst gelöst).</p>
              <p className="muted">{POINTS_TEXT}</p>
            </div>
          )}
        </Pop>
      }
    >
      {items.length === 0 ? <p className="muted">{empty}</p> : (
        <ul className="dash-list">
          {rows.slice(0, all ? undefined : ATTENTION_FIRST).map((row) => {
            if (row.items.length > 1) {
              const first = row.items[0];
              const open = openGroup === row.key;
              const groupSize = Math.max(first.groupTotal ?? 0, row.items.length);
              const rest = groupSize - row.items.length;
              return (
                <li key={row.key}>
                  <button type="button" className="dash-row" aria-expanded={open} onClick={() => setOpenGroup(open ? null : row.key)}>
                    <AlertCircle size={20} aria-hidden="true" className="dash-icon" />
                    <span className="dash-main">
                      <span className="dash-line"><strong>{groupSize} Kinder</strong>{classSuffix(first)}</span>
                      <span className="dash-sub">{first.title} · {notStartedText(first)}</span>
                      <span className="dash-sub dash-names">{row.items.map((item) => short(item)).join(", ")}{rest > 0 ? ` und ${rest} weitere` : ""}</span>
                    </span>
                    <span className="dash-end"><ChevronRight size={20} aria-hidden="true" className={"chapter-chevron fold-chevron" + (open ? " open" : "")} /></span>
                  </button>
                </li>
              );
            }
            const item = row.items[0];
            return (
              <li key={row.key}>
                <button type="button" className="dash-row" onClick={() => onOpen(attentionRuns(item))}>
                  <AlertCircle size={20} aria-hidden="true" className={"dash-icon " + item.reason} />
                  <span className="dash-main">
                    <span className="dash-line"><strong title={item.name}>{short(item)}</strong>{classSuffix(item)}</span>
                    <span className="dash-sub">
                      {item.title} · {item.reason === "not-started"
                        ? notStartedText(item)
                        : `beste Runde ${item.bestScore ?? 0} %${item.bestWhere ? " " + WHERE_TEXT[item.bestWhere] : ""}`}
                    </span>
                  </span>
                  <span className="dash-end" title={item.bestScore !== null ? POINTS_TEXT : undefined}>{item.bestScore !== null && <ResultRing score={item.bestScore} size={32} />}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {total !== undefined && total > rows.reduce((n, row) => n + Math.max(row.items[0].groupTotal ?? 0, row.items.length), 0) && (
        <p className="muted dash-more">
          Weitere {total - rows.reduce((n, row) => n + Math.max(row.items[0].groupTotal ?? 0, row.items.length), 0)} Kinder sind hier nicht aufgelistet.
          {!showClass && items[0] && <> <a href={href.teacherClass(items[0].classId)}>Zur Klasse</a> für alle Kinder.</>}
        </p>
      )}
      {!all && rows.length > ATTENTION_FIRST && <div className="dash-foot"><button type="button" className="button ghost small" onClick={() => setAll(true)}>Alle zeigen</button></div>}
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Am meisten geübt: kleine Tabelle Name | Klasse | Aufgaben (Klasse nur, wenn mehrere vorkommen)

export function MostActivePanel({ items, period, onPeriod, className = "" }: {
  items: readonly DashboardStudent[];
  period: ActivePeriod;
  onPeriod: (value: ActivePeriod) => void;
  className?: string;
}) {
  const showClass = manyClasses(items);
  const short = useShortNamesFor(items);
  return (
    <Panel
      title="Am meisten geübt"
      className={"dash-active " + className}
      aside={
        <Select<ActivePeriod> size="sm" className="dash-period" aria-label="Zeitraum" value={period} onChange={onPeriod} options={ACTIVE_PERIODS.map((item) => ({ value: item.value, label: item.label }))} />
      }
    >
      {items.length === 0 ? <p className="muted">{ACTIVE_PERIODS.find((item) => item.value === period)!.empty}</p> : (
        <table className="dash-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              {showClass && <th scope="col">Klasse</th>}
              <th scope="col" className="num">Aufgaben</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.studentId}>
                <td className="dash-table-name" title={item.name}>{short(item)}</td>
                {showClass && <td className="muted">{formatClassName(item.className)}</td>}
                <td className="num"><strong>{item.tasks}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Klassenseite: beide Karten nur für diese Klasse

export function ClassHighlightsPanels({ classId }: { classId: string }) {
  const [period, setPeriod] = useActivePeriod();
  const [data, setData] = useState<ClassHighlights | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runs, setRuns] = useState<RunsTarget | null>(null);
  const load = async (active: ActivePeriod) => {
    setError(null);
    try { setData(await api.classHighlights(classId, active)); } catch (err) { setError(errorMessage(err)); }
  };
  useEffect(() => { setData(null); void load(period); }, [classId]);
  if (error) return <ErrorBox message={error} onRetry={() => void load(period)} />;
  if (!data) return null;
  return (
    <div className="dash-pair">
      <AttentionPanel items={data.attention} total={data.attentionTotal} onOpen={setRuns} />
      <MostActivePanel items={data.mostActive} period={period} onPeriod={(value) => { setPeriod(value); void load(value); }} />
      {runs && <RunsDialog runs={runs} onClose={() => setRuns(null)} />}
    </div>
  );
}
