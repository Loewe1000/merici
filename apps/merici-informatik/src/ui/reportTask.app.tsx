// Weiche: Aufgabenansicht einer Meldung in der Verwaltung (Ansicht der Übungsart im Modus „review“ mit dem Protokoll bis zum Melden, sonst Text).
import { getBlockDef, taskFromSeed, type Task } from "../content";
import { KODIER_KIND } from "../content/kodier/defs";
import type { Report } from "../shared/api-types";
import { kodierTipps } from "./reportDraft.app";
import type { CompareResult } from "@schule/kern/src/ui/reports/compareTypes";
import { diffList, diffWords, DiffText, type Run } from "@schule/kern/src/ui/reports/diff";
import "./reportTask.css";
import { BrokenNode, ErrorBoundary } from "@schule/kern/src/ui/ErrorBoundary";
import { ExerciseBody } from "./exercise/registry";

/** Beschriftung der Kennung in den Rohdaten */
export const RAW_ID_LABEL = "Übung";

/** Die gespeicherte Aufgabe (nur aufrufen, wenn report.context.task da ist) */
export function ReportTaskView({ report }: { report: Report }) {
  const context = report.context;
  const task = context?.task;
  if (!task) return null;
  const text = (): string => { try { return task ? getBlockDef(task.blockId)?.summarize?.(task, context?.log) ?? "" : ""; } catch { return ""; } };
  return (
    <ErrorBoundary where="rueckmeldung" fallback={() => text() ? <p className="review-text">{text()}</p> : <BrokenNode />}>
      <ExerciseBody task={task} mode="review" log={context?.log} onResult={() => {}} />
    </ErrorBoundary>
  );
}

/** Zeigt der betroffene Inhalt schon die ganze Aufgabe (dann entfällt in der Karte „Ganze Aufgabe ansehen“)? Bei Aufgabe, Eingabe, Lösung und Sonstigem ja. */
export const FOCUS_SHOWS_TASK = (report: Report): boolean => report.category !== "hint" && report.category !== "feedback";

/**
 * Der betroffene Inhalt in normaler Schrift: Aufgabe bzw. Lösung über die Ansicht der Übungsart. Zum Tipp einer Kodier-Aufgabe stehen
 * die beim Melden geöffneten Tipps groß da (Aufgabendaten + context.hintLevel); bei Kurs-Aufgaben wird der Tipp nicht gespeichert (kurzer Hinweis).
 * Zur Rückmeldung liegen keine Einzelheiten vor.
 */
export function ReportFocus({ report }: { report: Report }) {
  const context = report.context;
  const below = context?.task ? " Die ganze Aufgabe steht unten bei „Ganze Aufgabe ansehen“." : "";
  if (report.category === "hint") {
    const tipps = kodierTipps(context?.task);
    const level = context?.hintLevel;
    if (tipps && level) return <TippListe tipps={tipps.slice(0, level)} note={below ? below.trim() : undefined} />;
    // ältere Meldung: Tipp war offen, aber nicht, welcher
    if (tipps && context?.hintShown) return <TippListe tipps={tipps} note={`Welcher Tipp offen war, ist nicht bekannt. Hier stehen alle drei.${below}`} />;
    if (tipps) return <p className="report-focus-note">Der Tipp war beim Melden noch nicht geöffnet.{below}</p>;
    if (level) return <p className="report-focus-note">Das Kind hatte {level === 1 ? "einen Tipp" : `${level} Tipps`} geöffnet. Der Text der Tipps wurde nicht mitgespeichert.{below}</p>;
    return <p className="report-focus-note">{context?.hintShown ? "Das Kind hatte den Tipp geöffnet." : "Der Tipp war beim Melden noch nicht geöffnet."} Der Text des Tipps wird nicht mitgespeichert.{below}</p>;
  }
  if (report.category === "feedback") return <p className="report-focus-note">Zur Rückmeldung wird nichts Einzelnes mitgespeichert.{context?.task ? " Die ganze Aufgabe mit dem Protokoll steht unten bei „Ganze Aufgabe ansehen“." : ""}</p>;
  if (!context?.task) return <p className="calm-note">{report.role === null ? "Ohne Anmeldung gemeldet, die Aufgabe wird nicht gespeichert." : "Die Aufgabe wurde nicht mitgeschickt (zu groß oder fehlerhaft)."}</p>;
  return <ReportTaskView report={report} />;
}

function TippListe({ tipps, note }: { tipps: readonly string[]; note?: string }) {
  return (
    <>
      <ol className="report-tipps" aria-label="Geöffnete Tipps">
        {tipps.map((text, index) => (
          <li key={index}><strong>Tipp {index + 1}</strong><span>{text}</span></li>
        ))}
      </ol>
      {note && <p className="report-focus-note report-focus-note--small">{note}</p>}
    </>
  );
}

// ---- Damals und heute für Kodier-Aufgaben ----

/** Die Textteile einer Kodier-Aufgabe, die Kinder lesen */
interface Fassung {
  titel: string;
  auftrag: string;
  regel: { titel: string; schritte: readonly string[] } | null;
  tipps: readonly string[];
  erklaerung: string;
}

/** Markierungen (wortweise) je Textteil; nur die Teile, die sich unterscheiden */
interface FassungMarks { titel?: Run[]; auftrag?: Run[]; regelTitel?: Run[]; schritte?: Run[][]; tipps?: Run[][]; erklaerung?: Run[] }

function fassungOf(task: Task | undefined | null): Fassung | null {
  if (!task || task.kind !== KODIER_KIND || !task.data || typeof task.data !== "object") return null;
  const data = task.data as Record<string, unknown>;
  const tipps = kodierTipps(task);
  if (!tipps || typeof data.auftrag !== "string") return null;
  const regel = data.regel as { titel?: unknown; schritte?: unknown } | undefined;
  return {
    titel: typeof data.titel === "string" ? data.titel : "",
    auftrag: data.auftrag,
    regel: regel && typeof regel.titel === "string" && Array.isArray(regel.schritte) ? { titel: regel.titel, schritte: regel.schritte.map(String) } : null,
    tipps,
    erklaerung: typeof data.erklaerung === "string" ? data.erklaerung : "",
  };
}

/** Unterschiede zweier Fassungen als Markierungen je Seite (changed = es gibt welche) */
function markenOf(vorher: Fassung, jetzt: Fassung): { changed: boolean; before: FassungMarks; after: FassungMarks } {
  const before: FassungMarks = {};
  const after: FassungMarks = {};
  let changed = false;
  for (const feld of ["titel", "auftrag", "erklaerung"] as const) {
    const diff = diffWords(vorher[feld], jetzt[feld]);
    if (diff.changed) { before[feld] = diff.before; after[feld] = diff.after; changed = true; }
  }
  const regel = diffWords(vorher.regel?.titel ?? "", jetzt.regel?.titel ?? "");
  if (regel.changed) { before.regelTitel = regel.before; after.regelTitel = regel.after; changed = true; }
  const schritte = diffList(vorher.regel?.schritte ?? [], jetzt.regel?.schritte ?? []);
  if (schritte.changed) { before.schritte = schritte.before; after.schritte = schritte.after; changed = true; }
  const tipps = diffList(vorher.tipps, jetzt.tipps);
  if (tipps.changed) { before.tipps = tipps.before; after.tipps = tipps.after; changed = true; }
  return { changed, before, after };
}

type Heute = { kind: "gone" } | { kind: "error" } | { kind: "ok"; fassung: Fassung; gleiche: boolean };

/** Heutige Fassung zur gemeldeten Aufgabe: gleicher Seed, gleicher Fingerabdruck = dieselbe Aufgabe; sonst ähnliche Aufgabe derselben Übung */
function heute(task: Task, blockId: string): Heute {
  const def = getBlockDef(blockId);
  if (!def) return { kind: "gone" };
  if (def.kind !== KODIER_KIND) return { kind: "error" };
  try {
    const level = (task.level ?? 1) as Task["level"];
    const neu = taskFromSeed(def, level, typeof task.seed === "number" ? task.seed : 1);
    const fassung = fassungOf(neu);
    return fassung ? { kind: "ok", fassung, gleiche: !!task.key && neu.key === task.key } : { kind: "error" };
  } catch {
    return { kind: "error" };
  }
}

function FassungAnsicht({ fassung, offen, marks }: { fassung: Fassung; offen?: number; marks?: FassungMarks }) {
  const text = (runs: Run[] | undefined, plain: string) => (runs ? <DiffText runs={runs} /> : plain);
  return (
    <div className="report-compare__spalte">
      {fassung.titel && <p className="report-compare__feld"><strong>{text(marks?.titel, fassung.titel)}</strong></p>}
      <p className="report-compare__feld">{text(marks?.auftrag, fassung.auftrag)}</p>
      {fassung.regel && (
        <div className="report-compare__feld">
          <p className="report-compare__kopf">{text(marks?.regelTitel, fassung.regel.titel)}</p>
          <ol>{fassung.regel.schritte.map((schritt, index) => <li key={index}>{text(marks?.schritte?.[index], schritt)}</li>)}</ol>
        </div>
      )}
      <div className="report-compare__feld">
        <p className="report-compare__kopf">Tipps</p>
        <ol className="report-tipps">
          {fassung.tipps.map((tipp, index) => (
            <li key={index} data-offen={offen !== undefined && index < offen ? "ja" : undefined}>
              <strong>Tipp {index + 1}{offen !== undefined && index < offen ? ", offen" : ""}</strong><span>{text(marks?.tipps?.[index], tipp)}</span>
            </li>
          ))}
        </ol>
      </div>
      {fassung.erklaerung && <p className="report-compare__feld"><span className="report-compare__kopf">So geht es</span>{text(marks?.erklaerung, fassung.erklaerung)}</p>}
    </div>
  );
}

/** Ist ein Vergleich möglich? Nur bei Kodier-Aufgaben mit gespeicherten Tipps (Kurs-Aufgaben nicht). */
export const canCompare = (report: Report): boolean => !!fassungOf(report.context?.task);

/**
 * „Damals und heute“ einer Kodier-Aufgabe: die gemeldete Momentaufnahme und die heutige Fassung. Dieselbe Aufgabe (Seed → gleicher
 * Fingerabdruck): Textunterschiede wortweise markiert; gibt es sie so nicht mehr, steht eine ähnliche Aufgabe derselben Übung da
 * (ohne Markierungen). Kurs-Aufgaben und fehlende Aufgabendaten: kein Vergleich (none), dann zeigt die Meldung nur die Fassung von damals.
 */
export function compareOf(report: Report): CompareResult {
  const task = report.context?.task;
  const blockId = report.blockId ?? task?.blockId ?? null;
  const vorher = fassungOf(task);
  const plain = <ReportFocus report={report} />;
  if (!task || !vorher || !blockId) return { kind: "none", before: plain, after: null };
  const jetzt = heute(task, blockId);
  if (jetzt.kind !== "ok") return { kind: jetzt.kind, before: plain, after: null };
  const offen = report.context?.hintLevel;
  if (!jetzt.gleiche) return { kind: "similar", before: plain, after: <FassungAnsicht fassung={jetzt.fassung} /> };
  const marks = markenOf(vorher, jetzt.fassung);
  if (!marks.changed) return { kind: "same", before: <FassungAnsicht fassung={vorher} offen={offen} />, after: null };
  return {
    kind: "changed",
    before: <FassungAnsicht fassung={vorher} offen={offen} marks={marks.before} />,
    after: <FassungAnsicht fassung={jetzt.fassung} marks={marks.after} />,
  };
}
