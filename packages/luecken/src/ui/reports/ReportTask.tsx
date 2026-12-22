// Eine Meldung in der Verwaltung, für Fächer im Kern-Modell (Musik, Informatik): betroffener Inhalt, ganze Aufgabe mit den Eingaben
// des Kindes und Vergleich „Damals und heute“. Aufgaben aus der Zeit vor dem gemeinsamen Format bringt die App mit `gemeinsameForm`
// in die Schritte-Form; die Ansicht selbst kennt beide Formen (Ansicht der Übungsart).
import type { ReactNode } from "react";
import type { Task } from "@schule/kern/src/content/exercise";
import { BrokenNode, ErrorBoundary } from "@schule/kern/src/ui/ErrorBoundary";
import { ExerciseBody } from "@schule/kern/src/ui/player/registry";
import type { CompareResult } from "@schule/kern/src/ui/reports/compareTypes";
import { diffList, diffWords, DiffText, type Run } from "@schule/kern/src/ui/reports/diff";
import { getBlockDef, taskFromSeed } from "@app/src/content";
import { fassungOf, type Fassung } from "../../logic/textfassung";
import { RichText } from "../content/richText";
import "./reportTask.css";

/** Was die Anzeige von einer Meldung braucht */
export interface LueckenReport {
  category: string;
  role: string | null;
  blockId: string | null;
  stepIndex: number | null;
  context: { task?: Task; log?: unknown; hintShown?: boolean; hintLevel?: number } | null;
}

interface SchrittMarks { auftrag?: Run[]; tipps?: Run[][]; erklaerung?: Run[] }
interface FassungMarks { titel?: Run[]; regelTitel?: Run[]; regel?: Run[][]; schritte: SchrittMarks[] }

/** Unterschiede zweier Fassungen als Markierungen je Seite (changed = es gibt welche) */
function markenOf(vorher: Fassung, jetzt: Fassung): { changed: boolean; before: FassungMarks; after: FassungMarks } {
  const before: FassungMarks = { schritte: [] };
  const after: FassungMarks = { schritte: [] };
  let changed = false;
  const titel = diffWords(vorher.titel, jetzt.titel);
  if (titel.changed) { before.titel = titel.before; after.titel = titel.after; changed = true; }
  const kopf = diffWords(vorher.regel?.titel ?? "", jetzt.regel?.titel ?? "");
  if (kopf.changed) { before.regelTitel = kopf.before; after.regelTitel = kopf.after; changed = true; }
  const regel = diffList(vorher.regel?.schritte ?? [], jetzt.regel?.schritte ?? []);
  if (regel.changed) { before.regel = regel.before; after.regel = regel.after; changed = true; }
  const leer = { auftrag: "", tipps: [], erklaerung: "" };
  for (let i = 0; i < Math.max(vorher.schritte.length, jetzt.schritte.length); i++) {
    const v = vorher.schritte[i] ?? leer;
    const j = jetzt.schritte[i] ?? leer;
    const b: SchrittMarks = {};
    const a: SchrittMarks = {};
    for (const feld of ["auftrag", "erklaerung"] as const) {
      const diff = diffWords(v[feld], j[feld]);
      if (diff.changed) { b[feld] = diff.before; a[feld] = diff.after; changed = true; }
    }
    const tipps = diffList(v.tipps, j.tipps);
    if (tipps.changed) { b.tipps = tipps.before; a.tipps = tipps.after; changed = true; }
    before.schritte[i] = b;
    after.schritte[i] = a;
  }
  return { changed, before, after };
}

const text = (runs: Run[] | undefined, plain: string): ReactNode => (runs ? <DiffText runs={runs} render={(part) => <RichText text={part} />} /> : <RichText text={plain} />);

function TippListe({ tipps, note }: { tipps: readonly string[]; note?: string }) {
  return (
    <>
      <ol className="report-tipps" aria-label="Geöffnete Tipps">
        {tipps.map((tipp, index) => <li key={index}><strong>Tipp {index + 1}</strong><span><RichText text={tipp} /></span></li>)}
      </ol>
      {note && <p className="report-focus-note report-focus-note--small">{note}</p>}
    </>
  );
}

/** `offen`: so viele Tipps des gemeldeten Schritts waren offen */
function FassungAnsicht({ fassung, offen, stepIndex, marks }: { fassung: Fassung; offen?: number; stepIndex?: number; marks?: FassungMarks }) {
  return (
    <div className="report-compare__spalte">
      {fassung.titel && <p className="report-compare__feld"><strong>{text(marks?.titel, fassung.titel)}</strong></p>}
      {fassung.regel && (
        <div className="report-compare__feld">
          <p className="report-compare__kopf">{text(marks?.regelTitel, fassung.regel.titel)}</p>
          <ol>{fassung.regel.schritte.map((schritt, index) => <li key={index}>{text(marks?.regel?.[index], schritt)}</li>)}</ol>
        </div>
      )}
      {fassung.schritte.map((schritt, s) => {
        const m = marks?.schritte[s];
        const auf = offen !== undefined && s === (stepIndex ?? 0) ? offen : 0;
        return (
          <div key={s} className="report-compare__spalte">
            {fassung.schritte.length > 1 && <p className="report-compare__kopf">Schritt {s + 1}</p>}
            <p className="report-compare__feld">{text(m?.auftrag, schritt.auftrag)}</p>
            {schritt.tipps.length > 0 && (
              <div className="report-compare__feld">
                <p className="report-compare__kopf">Tipps</p>
                <ol className="report-tipps">
                  {schritt.tipps.map((tipp, index) => (
                    <li key={index} data-offen={index < auf ? "ja" : undefined}><strong>Tipp {index + 1}{index < auf ? ", offen" : ""}</strong><span>{text(m?.tipps?.[index], tipp)}</span></li>
                  ))}
                </ol>
              </div>
            )}
            {schritt.erklaerung && <p className="report-compare__feld"><span className="report-compare__kopf">So geht es</span>{text(m?.erklaerung, schritt.erklaerung)}</p>}
          </div>
        );
      })}
    </div>
  );
}

/** Die Teile der Weiche reportTask.app.tsx. `gemeinsameForm`: Aufgabe aus dem Speicher in der Schritte-Form (kaputt: darf werfen) */
export function lueckenReportTeile<R extends LueckenReport>(gemeinsameForm: (task: Task) => Task) {
  const fassungVon = (task: Task | undefined | null): Fassung | null => { try { return task ? fassungOf(gemeinsameForm(task)) : null; } catch { return null; } };

  /** Die gespeicherte Aufgabe (nur aufrufen, wenn report.context.task da ist) */
  function ReportTaskView({ report }: { report: R }) {
    const task = report.context?.task;
    if (!task) return null;
    const kurz = (): string => { try { return getBlockDef(task.blockId)?.summarize?.(task as never, report.context?.log) ?? ""; } catch { return ""; } };
    return (
      <ErrorBoundary where="rueckmeldung" fallback={() => kurz() ? <p className="review-text">{kurz()}</p> : <BrokenNode />}>
        <ExerciseBody task={task} mode="review" log={report.context?.log} onResult={() => {}} />
      </ErrorBoundary>
    );
  }

  /** Der betroffene Inhalt in normaler Schrift: beim Tipp die geöffneten Tipps groß, sonst die Aufgabe in der Ansicht der Übungsart */
  function ReportFocus({ report }: { report: R }) {
    const context = report.context;
    const below = context?.task ? " Die ganze Aufgabe steht unten bei „Ganze Aufgabe ansehen“." : "";
    if (report.category === "hint") {
      const tipps = fassungVon(context?.task)?.schritte[report.stepIndex ?? 0]?.tipps;
      const level = context?.hintLevel;
      if (tipps?.length && level) return <TippListe tipps={tipps.slice(0, level)} note={below ? below.trim() : undefined} />;
      // ältere Meldung: Tipp war offen, aber nicht, welcher
      if (tipps?.length && context?.hintShown) return <TippListe tipps={tipps} note={`Welcher Tipp offen war, ist nicht bekannt. Hier stehen alle.${below}`} />;
      if (level) return <p className="report-focus-note">Das Kind hatte {level === 1 ? "einen Tipp" : `${level} Tipps`} geöffnet. Der Text der Tipps wurde nicht mitgespeichert.{below}</p>;
      return <p className="report-focus-note">{context?.hintShown ? "Das Kind hatte den Tipp geöffnet." : "Der Tipp war beim Melden noch nicht geöffnet."}{below}</p>;
    }
    if (report.category === "feedback") return <p className="report-focus-note">Zur Rückmeldung wird nichts Einzelnes mitgespeichert.{context?.task ? " Die ganze Aufgabe mit den Eingaben steht unten bei „Ganze Aufgabe ansehen“." : ""}</p>;
    if (!context?.task) return <p className="calm-note">{report.role === null ? "Ohne Anmeldung gemeldet, die Aufgabe wird nicht gespeichert." : "Die Aufgabe wurde nicht mitgeschickt (zu groß oder fehlerhaft)."}</p>;
    return <ReportTaskView report={report} />;
  }

  /**
   * „Damals und heute“: die gemeldete Momentaufnahme und die heutige Fassung. Dieselbe Aufgabe (Seed ergibt gleichen Fingerabdruck):
   * Textunterschiede wortweise markiert; gibt es sie so nicht mehr, steht eine ähnliche Aufgabe derselben Übung da (ohne Markierungen).
   */
  function compareOf(report: R): CompareResult {
    const task = report.context?.task;
    const blockId = report.blockId ?? task?.blockId ?? null;
    const vorher = fassungVon(task);
    const plain = <ReportFocus report={report} />;
    if (!task || !vorher || !blockId) return { kind: "none", before: plain, after: null };
    const def = getBlockDef(blockId);
    if (!def) return { kind: "gone", before: plain, after: null };
    let neu: Task | null = null;
    try { neu = taskFromSeed(def, task.level ?? 1, typeof task.seed === "number" ? task.seed : 1) as Task; } catch { /* unten */ }
    const jetzt = fassungVon(neu);
    if (!neu || !jetzt) return { kind: "error", before: plain, after: null };
    if (!task.key || neu.key !== task.key) return { kind: "similar", before: plain, after: <FassungAnsicht fassung={jetzt} /> };
    const marks = markenOf(vorher, jetzt);
    const gemeldet = { fassung: vorher, offen: report.context?.hintLevel, stepIndex: report.stepIndex ?? undefined };
    if (!marks.changed) return { kind: "same", before: <FassungAnsicht {...gemeldet} />, after: null };
    return { kind: "changed", before: <FassungAnsicht {...gemeldet} marks={marks.before} />, after: <FassungAnsicht fassung={jetzt} marks={marks.after} /> };
  }

  return {
    ReportTaskView,
    ReportFocus,
    compareOf,
    /** Ist ein Vergleich möglich? Nur mit lesbarer gespeicherter Aufgabe. */
    canCompare: (report: R): boolean => !!fassungVon(report.context?.task),
    /** Zeigt der betroffene Inhalt schon die ganze Aufgabe (dann entfällt „Ganze Aufgabe ansehen“)? */
    FOCUS_SHOWS_TASK: (report: R): boolean => report.category !== "hint" && report.category !== "feedback",
  };
}
