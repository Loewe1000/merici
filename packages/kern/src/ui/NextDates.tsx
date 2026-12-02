// „Nächste Termine“ (UI-Plan P4): offene Hausaufgaben, Serien und Pläne mit Termin ab heute, früheste zuerst. Ein Baustein für
// die Startseite (alle Klassen, mit Klassenmarke; ersetzt dort das Panel „Hausaufgaben“) und den Klassen-Überblick.
// Jeder Eintrag führt auf seine Seite (Hausaufgabe, Serie, Plan). Fällige und gerade vorbei gegangene stehen in „Jetzt wichtig“.
import { useState, type ReactNode } from "react";
import { ClipboardCheck } from "lucide-react";
import { Panel } from "./DashboardPanels";
import { daysUntil, formatClassName } from "./common";
import { Meter } from "./layout";
import { shortDue } from "./assign/service";
import { SkRow } from "./Skeleton";
import { homeworkMissingWords } from "./NowList";
import "./overview.css";

export interface DateRow { key: string; title: string; due: string; href: string; done: number; total: number; /** Startseite mit mehreren Klassen */ className?: string; /** „Plan“, „Serie“ … */ kind?: string }

/** so viele Termine, dann „Alle n zeigen“ */
export const MAX_DATES = 5;

const dueHint = (due: string) => { const n = daysUntil(due); return n === 0 ? "heute" : n === 1 ? "morgen" : null; };

/** nur Termine ab heute, früheste zuerst */
export const upcoming = (rows: readonly DateRow[]): DateRow[] =>
  rows.filter((row) => daysUntil(row.due) >= 0).sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title, "de"));

export function NextDates({ rows, many = false, foot, head, className = "" }: { rows: readonly DateRow[]; many?: boolean; foot?: ReactNode; /** Hinweis über der Liste (z. B. Fristen in den Ferien) */ head?: ReactNode; className?: string }) {
  const [all, setAll] = useState(false);
  const list = upcoming(rows);
  const shown = all ? list : list.slice(0, MAX_DATES);
  return (
    <Panel title="Nächste Termine" className={"co-dates " + className} foot={foot}>
      {head}
      {list.length === 0 ? <p className="muted">Keine Hausaufgabe mit Termin in Sicht.</p> : (
        <ul className="co-date-list">
          {shown.map((row) => (
            <li key={row.key}>
              <a className="co-date" href={row.href}>
                <ClipboardCheck size={17} aria-hidden="true" className="co-date-ico" />
                <span className="co-date-main">
                  <strong>{many && row.className && <span className="dash-class-chip">{formatClassName(row.className)}</span>}{row.title}</strong>
                  <small>bis {shortDue(row.due)}{dueHint(row.due) ? ` · ${dueHint(row.due)}` : ""}{row.kind ? ` · ${row.kind}` : ""}</small>
                </span>
                <span className="co-date-done" role="img" aria-label={homeworkMissingWords(row.total - row.done, row.total)}>
                  <Meter value={row.done} total={row.total} />
                  {/* dieselben Wörter wie „Jetzt wichtig“: „4 von 10 fehlen“ */}
                  <span aria-hidden="true">{homeworkMissingWords(row.total - row.done, row.total)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {list.length > MAX_DATES && (
        <button type="button" className="button ghost small co-dates-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Weniger zeigen" : `Alle ${list.length} zeigen`}</button>
      )}
    </Panel>
  );
}

/** Lade-Platzhalter mit echter Überschrift */
export function SkNextDates({ className = "", rows = 2 }: { className?: string; rows?: number }) {
  return (
    <Panel title="Nächste Termine" className={"co-dates sk-panel " + className}>
      <div className="sk-body" aria-hidden="true">{Array.from({ length: rows }, (_, i) => <SkRow key={i} size={22} />)}</div>
    </Panel>
  );
}
