// Prüfbericht eines Testlaufs: Gesamtergebnis, Fehler zuerst (gleiche Meldungen zusammengefasst, mit Fundstellen), Hinweise,
// Vielfalt je Stufe. Ein Klick auf eine Fundstelle zeigt genau diese Aufgabe (Stufe und Zufallsstart) in der Vorschau.
import { useMemo, useState } from "react";
import { Check, CircleAlert, TriangleAlert } from "lucide-react";
import type { Level } from "../../content/types";
import type { WorkshopTestReport } from "@app/src/shared/api-types";
import { LEVEL_LABELS } from "../../content/types";

/** Zufallsstart, mit dem der Prüflauf „Beispiel n“ der Stufe l erzeugt hat (siehe validate.ts) */
const reportSeed = (example: number, level: number) => example * 7919 + level;

export interface ReportPick { level: Level; seed: number | null }

/** Stufe und Beispiel aus „Stufe 2, Beispiel 7, Schritt 1“ */
function parseWhere(where: string): ReportPick | null {
  const level = /Stufe (\d)/.exec(where);
  if (!level) return null;
  const example = /Beispiel (\d+)/.exec(where);
  return { level: Number(level[1]) as Level, seed: example ? reportSeed(Number(example[1]), Number(level[1])) : null };
}

/** Pflicht sind 5 verschiedene Aufgaben je Stufe, gut 20 (src/content/workshop/FORMAT.md); ab 60 ist es gut */
const ENOUGH = 20;
const GOOD = 60;

/** Gleiche Meldungen aus verschiedenen Beispielen zusammenfassen (eine Zeile, dahinter die Fundstellen) */
interface IssueGroup { level: "error" | "warning"; message: string; wheres: string[] }
function groupIssues(issues: WorkshopTestReport["issues"]): IssueGroup[] {
  const groups = new Map<string, IssueGroup>();
  for (const issue of issues) {
    const key = issue.level + "\u0000" + issue.message;
    const group = groups.get(key) ?? { level: issue.level, message: issue.message, wheres: [] };
    if (issue.where) group.wheres.push(issue.where);
    groups.set(key, group);
  }
  // Fehler vor Hinweisen, sonst in der Reihenfolge des Berichts
  return [...groups.values()].sort((a, b) => (a.level === b.level ? 0 : a.level === "error" ? -1 : 1));
}

const SHOWN_WHERES = 5;

/** Bewertung der Vielfalt in einem Wort, immer in derselben Form („119 verschiedene – sehr gut“) */
function rating(state: "good" | "ok" | "low", distinct: number): string {
  if (state === "good") return "sehr gut";
  if (state === "ok") return "ausreichend (60 wären besser)";
  return distinct < 5 ? "zu wenig (Pflicht sind 5)" : "knapp (gut sind 20)";
}

export function TestReport({ report, stale, unsaved = false, onPick }: { report: WorkshopTestReport; stale: boolean; /** geprüft wurde der ungespeicherte Stand aus dem Editor (nicht die gespeicherte Version) */ unsaved?: boolean; onPick: (pick: ReportPick) => void }) {
  const groups = useMemo(() => groupIssues(report.issues), [report]);
  const errors = report.issues.filter((issue) => issue.level === "error").length;
  const warnings = report.issues.length - errors;
  return (
    <section className="ws-card ws-report" aria-label="Prüfbericht">
      <div className="ws-report-head">
        <h2 className="ws-card-title">Prüfbericht</h2>
        {report.ok
          ? <span className="ws-chip test-ok"><Check size={14} strokeWidth={3} aria-hidden="true" /> bestanden{warnings ? ` · ${warnings} Hinweis${warnings > 1 ? "e" : ""}` : ""}</span>
          : <span className="ws-chip test-bad"><TriangleAlert size={14} aria-hidden="true" /> {errors} Fehler{warnings ? ` · ${warnings} Hinweis${warnings > 1 ? "e" : ""}` : ""}</span>}
        {unsaved && !stale && <span className="ws-chip test-none">ungespeicherter Stand, nicht das Ergebnis der gespeicherten Version</span>}
        {stale && <span className="ws-chip test-none">veraltet, die Vorlage wurde seitdem geändert</span>}
      </div>
      {groups.length === 0 ? (
        <p className="muted small-print">Keine Fehler und keine Hinweise.</p>
      ) : (
        <ul className="ws-issues">
          {groups.map((group, index) => (
            <IssueRow key={index} group={group} onPick={onPick} />
          ))}
        </ul>
      )}
      {report.variety.length > 0 && (
        <ul className="ws-variety" aria-label="Vielfalt der Aufgaben je Stufe">
          {report.variety.map((row) => {
            const share = Math.min(100, (row.distinct / Math.max(1, Math.min(row.tried, GOOD))) * 100);
            const state = row.distinct >= GOOD ? "good" : row.distinct >= ENOUGH ? "ok" : "low";
            // alle ausprobierten Aufgaben waren verschieden: es sind vermutlich noch mehr möglich
            const atLeast = row.distinct === row.tried ? "mindestens " : "";
            return (
              <li key={row.level}>
                <span className="ws-variety-name">{LEVEL_LABELS[row.level as Level] ?? "Stufe " + row.level}</span>
                <span className={"ws-variety-bar " + state} aria-hidden="true"><i style={{ width: share + "%" }} /></span>
                <span className="small-print">{atLeast}{row.distinct} verschiedene, {rating(state, row.distinct)}{atLeast && state === "good" ? " (mehr wurden nicht gezählt)" : ""}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function IssueRow({ group, onPick }: { group: IssueGroup; onPick: (pick: ReportPick) => void }) {
  const [all, setAll] = useState(false);
  const wheres = all ? group.wheres : group.wheres.slice(0, SHOWN_WHERES);
  return (
    <li className={group.level}>
      <div className="ws-issue">
        {group.level === "error" ? <CircleAlert size={18} aria-hidden="true" className="ws-issue-icon err" /> : <TriangleAlert size={18} aria-hidden="true" className="ws-issue-icon warn" />}
        <span className="ws-issue-text">
          <span>{group.message}</span>
          {group.level === "warning" && /nennt vielleicht/.test(group.message) && group.wheres.length > 0 && <span className="small-print muted">Ein Klick auf die Fundstelle zeigt die Aufgabe mit genau diesen Werten.</span>}
          {wheres.length > 0 && (
            <span className="ws-issue-wheres">
              {wheres.map((where, index) => {
                const pick = parseWhere(where);
                return pick
                  ? <button key={index} type="button" className="ws-where" onClick={() => onPick(pick)} title="Diese Aufgabe in der Vorschau zeigen">{where}</button>
                  : <span key={index} className="ws-where plain">{where}</span>;
              })}
              {group.wheres.length > SHOWN_WHERES && (
                <button type="button" className="ws-where more" onClick={() => setAll(!all)}>{all ? "weniger" : `+ ${group.wheres.length - SHOWN_WHERES} weitere`}</button>
              )}
            </span>
          )}
        </span>
      </div>
    </li>
  );
}
