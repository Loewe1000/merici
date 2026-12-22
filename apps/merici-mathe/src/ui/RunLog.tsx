// Lehrkraft: Runden eines Kindes in einem Block mit jedem Lösungsversuch – die Aufgabe genau so, wie das Kind
// sie gesehen hat, mit den abgeschickten Eingaben (rot = falsch, grün = richtig, gelb = Hinweis) und der Lösung.
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, Lightbulb, RotateCcw, SeparatorVertical, X } from "lucide-react";
import { useKidReview } from "@schule/kern/src/ui/kidReview";
import { multiLevel } from "@schule/kern/src/ui/levelWord";
import { hasLevels } from "./LevelChoice";
import { checkStep, collectGaps, LEVEL_LABELS, locateBlock, solutionInput, type GapInput, type Level, type Outcome, type Step } from "../content";
import type { CheckLog, RunDetail, StepLog, TaskLog } from "../shared/api-types";
import { api, errorMessage } from "../api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { FilterChips, Toggle } from "@schule/kern/src/ui/controls";
import { ContentView } from "./content/ContentView";
import { ReviewBodyView } from "@schule/luecken/src/ui/TaskBody";
import { GapProvider } from "@schule/luecken/src/ui/content/gaps";
import { hitsOf, ownText, WorkedWay } from "@schule/luecken/src/ui/worked";
import { hintPicture } from "@schule/luecken/src/logic/cardDetail";
import { TwoStepHint } from "@schule/kern/src/ui/kit/TwoStepHint";
import { RichText } from "./content/richText";
import { GlossaryLink } from "@schule/kern/src/ui/lernstand/Status";
import { comboLabel } from "@schule/luecken/src/ui/methodPrefs";
import { dayLabel } from "../shared/lernstand";
import "@schule/kern/src/ui/lernstand/studentpage.css";
import "@schule/luecken/src/ui/example.css";

// ✓ voll = sofort richtig · ↺ hell = selbst verbessert (2. Versuch) · Buch grau = mit Lösungsweg (kein „falsch“)
const OUTCOME: Record<Outcome, { text: string; short: string }> = {
  first: { text: "im 1. Versuch richtig", short: "sofort richtig" },
  second: { text: "im 2. Versuch richtig", short: "selbst verbessert" },
  failed: { text: "mit Lösungsweg", short: "mit Lösungsweg" },
};

function OutcomeIcon({ outcome, big = false }: { outcome: Outcome; big?: boolean }) {
  const size = big ? 20 : 17;
  return (
    <span className={"outcome o-" + outcome + (big ? " big" : "")} aria-hidden="true">
      {outcome === "failed" ? <BookOpen size={size - 1} strokeWidth={2.4} /> : outcome === "second" ? <RotateCcw size={size - 1} strokeWidth={2.8} /> : <Check size={size} strokeWidth={3} />}
    </span>
  );
}

/** Marke „Beispiel angesehen“ („So geht’s“ vor der Aufgabe) – ohne Wirkung auf Ergebnis und Lernstand */
function ExampleMark({ label = "Beispiel angesehen" }: { label?: string }) {
  return <span className="run-example" role="img" title={label} aria-label={label}><Lightbulb size={11} strokeWidth={2.6} aria-hidden="true" /></span>;
}

/** Was ein Kästchen heißt (Zeichen + Erklärung in Worten) */
const KEY_TEXT: Record<Outcome, string> = {
  first: "sofort richtig",
  second: "selbst verbessert",
  failed: "mit Lösungsweg",
};

/** Legende über einer Rundenliste: die drei Kästchen als kurze Liste, darunter, wie man die Liste liest. Je Seite nur einmal zeigen. */
export function OutcomeLegend() {
  // eine ruhige Zeile: drei Zeichen + Stufenwechsel; alles Weitere (Beispiel, Antippen) im Glossar
  return (
    <p className="run-legend run-key run-key-line">
      {(["first", "second", "failed"] as Outcome[]).map((o) => <span key={o}><OutcomeIcon outcome={o} /> {KEY_TEXT[o]}</span>)}
      <span><SeparatorVertical size={13} aria-hidden="true" /> Stufenwechsel</span>
      <span><Lightbulb size={13} aria-hidden="true" /> Beispiel angesehen</span>
      <GlossaryLink />
    </p>
  );
}


const dateTime = (iso: string) => `${dayLabel(iso)} ${new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;
const time = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Bewertung einer Prüfung als Wort (so, wie das Kind sie erlebt hat) */
function checkVerdict(check: CheckLog): { word: string; tone: "ok" | "error" | "remark" | "empty"; note: string } {
  if (check.status.some((status) => status === "empty")) return { word: "unvollständig", tone: "empty", note: "Nicht alle Felder ausgefüllt. Das zählt nicht als Versuch." };
  if (check.status.some((status) => status === "error")) return { word: "falsch", tone: "error", note: "Zählt als Fehlversuch." };
  if (check.newLine) return { word: "Zwischenzeile", tone: "remark", note: "Richtig, aber noch nicht fertig (z. B. nicht zusammengefasst), weiter ging es in einer neuen Zeile. Zählt nicht als Fehlversuch." };
  if (check.status.some((status) => status === "remark")) return { word: "Hinweis", tone: "remark", note: "Fast richtig (z. B. Schreibweise). Zählt nicht als Fehlversuch." };
  return { word: "richtig", tone: "ok", note: "" };
}

type RunsTarget = { blockId: string } | { worksheetId: string } | { planId: string; entry: string };
const RUNS_CACHE = new Map<string, RunDetail[]>();
const runsKey = (classId: string, studentId: string, target: RunsTarget) => `${classId}|${studentId}|${JSON.stringify(target)}`;
async function fetchRuns(classId: string, studentId: string, target: RunsTarget): Promise<RunDetail[]> {
  const runs = await api.studentRuns(classId, studentId, target);
  RUNS_CACHE.set(runsKey(classId, studentId, target), runs);
  if (RUNS_CACHE.size > 200) RUNS_CACHE.delete(RUNS_CACHE.keys().next().value!);
  return runs;
}
/** Runden schon laden (z. B. die Nachbarkinder im Popup), damit das Blättern nicht springt */
export function prefetchRuns(classId: string, studentId: string, target: RunsTarget) {
  if (!RUNS_CACHE.has(runsKey(classId, studentId, target))) void fetchRuns(classId, studentId, target).catch(() => { /* nur Vorrat */ });
}

/** Runden eines Kindes: in einer Übung, einer Aufgabenserie oder einer Zeile eines Trainingsplans (plan) */
export function StudentRuns({ classId, studentId, blockId, worksheetId, plan, showTitle = false, legend = true, assignmentId, initialLimit, since }: {
  /** nur die letzten n Runden, dazu „Alle zeigen“ und der Filter „nur Runden mit Fehlern“ (Seite des Kindes) */
  initialLimit?: number;
  /** nur Runden ab diesem Tag (JJJJ-MM-TT, Zeitraum der Seite des Kindes) */
  since?: string;
  /** Seite einer Hausaufgabe: oben nur ihre Runden, die übrigen dieser Übung eingeklappt darunter */
  assignmentId?: string;
  classId: string;
  studentId: string;
  /** Legende über der Liste (aus, wenn die Seite sie schon einmal zeigt – z. B. mehrere Kinder untereinander) */
  legend?: boolean;
  /** Übung bzw. Serie je Runde nennen (Liste über alle Übungen) */
  showTitle?: boolean;
  blockId?: string;
  worksheetId?: string;
  plan?: { planId: string; entry: string };
}) {
  const target = plan ?? (worksheetId ? { worksheetId } : { blockId: blockId ?? "" });
  const key = runsKey(classId, studentId, target);
  // zwischengespeichert: beim Blättern sofort da; sonst bleiben die alten Runden stehen, bis die neuen geladen sind
  const [runs, setRuns] = useState<RunDetail[] | null>(() => RUNS_CACHE.get(key) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [onlyMistakes, setOnlyMistakes] = useState(false);
  /** Filter der Seite des Kindes: Ergebnis (Runde enthält so eine Aufgabe) und Ereignis, beide zusammen */
  const [outcomeFilter, setOutcomeFilter] = useState<"alle" | Outcome>("alle");
  const [eventFilter, setEventFilter] = useState<"alle" | "stufe" | "beispiel">("alle");
  const latest = useRef("");
  const load = async () => {
    latest.current = key;
    setError(null);
    const cached = RUNS_CACHE.get(key);
    if (cached) setRuns(cached);
    try {
      const next = await fetchRuns(classId, studentId, target);
      if (latest.current === key) setRuns(next);
    } catch (err) { if (latest.current === key) setError(errorMessage(err)); }
  };
  useEffect(() => { void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, studentId, blockId, worksheetId, plan?.planId, plan?.entry]);

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!runs) return <Loading />;
  if (runs.length === 0) return <p className="calm-note">{plan ? "Noch keine Runden in dieser Zeile." : initialLimit !== undefined ? "Noch keine Runden." : "Noch keine Runden in dieser Übung."}</p>;
  return (
    <>
      {legend && initialLimit === undefined && <OutcomeLegend />}
      {assignmentId ? (() => {
        const own = runs.filter((run) => run.assignmentId === assignmentId);
        const rest = runs.filter((run) => run.assignmentId !== assignmentId);
        return (
          <>
            {own.length
              ? <ul className="run-list">{own.map((run) => <RunItem key={run.id} run={run} showTitle={showTitle} plain />)}</ul>
              : <p className="calm-note">Noch keine Runde über diese Hausaufgabe.{rest.length > 0 && " Der Lernstand stammt aus freiem Üben."}</p>}
            {rest.length > 0 && (
              <details className="run-more" open={own.length === 0}>
                <summary>Weitere Runden in dieser Übung ({rest.length}): selbst gewählt oder aus anderen Aufgaben</summary>
                <ul className="run-list">{rest.map((run) => <RunItem key={run.id} run={run} showTitle={showTitle} other />)}</ul>
              </details>
            )}
          </>
        );
      })() : (() => {
        const withMistakes = (run: RunDetail) => run.items.some((item) => item.outcome !== "first");
        const levelChange = (run: RunDetail) => new Set(run.items.map((item) => item.level)).size > 1;
        const withExample = (run: RunDetail) => !!run.log?.some((entry) => entry.example);
        const inRange = since ? runs.filter((run) => new Date(run.createdAt) >= new Date(`${since}T00:00:00`)) : runs;
        const filtered = initialLimit !== undefined;
        const pool = inRange
          .filter((run) => !filtered || !onlyMistakes || withMistakes(run))
          .filter((run) => !filtered || outcomeFilter === "alle" || run.items.some((item) => item.outcome === outcomeFilter))
          .filter((run) => !filtered || eventFilter === "alle" || (eventFilter === "stufe" ? levelChange(run) : withExample(run)));
        const shown = initialLimit && !showAll ? pool.slice(0, initialLimit) : pool;
        const outcomeCount = (outcome: Outcome) => inRange.filter((run) => run.items.some((item) => item.outcome === outcome)).length;
        const chipLabel = (outcome: Outcome) => <span className="run-chip-label"><OutcomeIcon outcome={outcome} /> {OUTCOME[outcome].short}</span>;
        return (
          <>
            {filtered && (
              <div className="run-filters">
                <div className="run-filter-group">
                  <span className="run-filter-label">Ergebnis</span>
                  <FilterChips<"alle" | Outcome> aria-label="Ergebnis" value={outcomeFilter} onChange={setOutcomeFilter} options={[
                    { value: "alle", label: "Alle", count: inRange.length },
                    ...(["first", "second", "failed"] as Outcome[]).map((outcome) => ({ value: outcome, label: chipLabel(outcome), count: outcomeCount(outcome), disabled: outcomeCount(outcome) === 0 })),
                  ]} />
                </div>
                <div className="run-filter-group">
                  <span className="run-filter-label">Ereignis</span>
                  <FilterChips<"alle" | "stufe" | "beispiel"> aria-label="Ereignis" value={eventFilter} onChange={setEventFilter} options={[
                    { value: "alle", label: "Alle", count: inRange.length },
                    { value: "stufe", label: <span className="run-chip-label"><SeparatorVertical size={13} aria-hidden="true" /> Stufenwechsel</span>, count: inRange.filter(levelChange).length, disabled: !inRange.some(levelChange) },
                    { value: "beispiel", label: <span className="run-chip-label"><Lightbulb size={13} aria-hidden="true" /> Beispiel angesehen</span>, count: inRange.filter(withExample).length, disabled: !inRange.some(withExample) },
                  ]} />
                </div>
                <Toggle checked={onlyMistakes} onChange={setOnlyMistakes} label="Nur Runden mit Fehlern" />
                <GlossaryLink />
              </div>
            )}
            {pool.length === 0 ? <p className="calm-note">{inRange.length === 0 ? "Keine Runden im gewählten Zeitraum." : "Keine Runden mit dieser Auswahl."}</p> : <ul className="run-list">{shown.map((run) => <RunItem key={run.id} run={run} showTitle={showTitle} />)}</ul>}
            {initialLimit !== undefined && pool.length > initialLimit && (
              <button type="button" className="button ghost small" onClick={() => setShowAll(!showAll)}>{showAll ? `Nur die letzten ${initialLimit} zeigen` : `Alle ${pool.length} Runden zeigen`}</button>
            )}
          </>
        );
      })()}
    </>
  );
}

/** „Stufe mittel“ bzw. „Aufgaben: leicht 3, mittel 3“ (je Stufe die Anzahl, in der Reihenfolge der Runde) */
function levelSummary(parts: readonly { level: Level; items: readonly unknown[] }[]): string {
  const order: Level[] = [];
  const count = new Map<Level, number>();
  for (const part of parts) { if (!count.has(part.level)) order.push(part.level); count.set(part.level, (count.get(part.level) ?? 0) + part.items.length); }
  return order.length === 1 ? `Stufe ${LEVEL_LABELS[order[0]]}` : `Aufgaben: ${order.map((l) => `${LEVEL_LABELS[l]} ${count.get(l)}`).join(", ")}`;
}

function ProbeRunItem({ run }: { run: RunDetail }) {
  // Probearbeit: nur das Ergebnis, keine Aufgabenliste
  const total = run.total ?? 0;
  const correct = run.correct ?? 0;
  return (
    <li className="run run-probe">
      <div className="run-head">
        <span className="run-when"><b className="run-title">Probearbeit</b> <span className="run-date">{dateTime(run.createdAt)}</span></span>
        <span className="run-meta">
          <b className="run-solved">{correct} von {total} richtig{total > 0 ? ` (${Math.round((correct / total) * 100)} %)` : ""}</b>
          <span className="badge">Probearbeit</span>
        </span>
      </div>
    </li>
  );
}

function RunItem(props: { run: RunDetail; showTitle?: boolean; other?: boolean; plain?: boolean }) {
  return props.run.probe ? <ProbeRunItem run={props.run} /> : <RunItemBody {...props} />;
}

function RunItemBody({ run, showTitle = false, other = false, plain = false }: { run: RunDetail; showTitle?: boolean; /** Liste „weitere Runden“: Herkunft nennen */ other?: boolean; /** ohne Herkunftsmarke (Runden der gerade gezeigten Aufgabe) */ plain?: boolean }) {
  const [open, setOpen] = useState(false);
  const solved = run.items.filter((item) => item.outcome !== "failed").length;
  // Abschnitte gleicher Stufe in Reihenfolge (das Kind kann unterwegs wechseln): „leicht 2 · mittel 2 · schwer 2“
  const parts: { level: Level; items: typeof run.items }[] = [];
  for (const item of run.items) {
    const last = parts.at(-1);
    if (last && last.level === item.level) last.items.push(item); else parts.push({ level: item.level, items: [item] });
  }
  if (!parts.length) parts.push({ level: run.level, items: [] });
  const mixed = run.items.some((item) => item.blockId);
  // Eine Stufe: keine Stufenwörter in Runde und Kästchen
  const staged = mixed || multiLevel(run.blockId);
  return (
    <li className="run">
      <details onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}>
        <summary className="run-head">
          <span className="run-when">
            {showTitle && run.title ? <><b className="run-title">{mixed ? "Gemischte Runde" : run.title}</b> <span className="run-date">{dateTime(run.createdAt)}</span></> : <>{dateTime(run.createdAt)}{run.kind === "worksheet" && run.title ? ` · ${run.title}` : ""}{!showTitle && mixed ? " · gemischt" : ""}</>}
          </span>
          <span className="run-meta">
            <b className="run-solved">{solved} von {run.items.length}</b>{solved < run.items.length && <span className="badge run-tag">ohne Lösungsweg</span>}
            {staged && <span className="run-levels">{levelSummary(parts)}</span>}
            {other
              ? <span className="badge">{run.assignmentId ? "andere Aufgabe" : "selbst gewählt"}</span>
              : !plain && run.assignmentId && <span className="badge">verteilt</span>}
          </span>
          <span className="run-outcomes" aria-label={run.items.map((item, index) => `Aufgabe ${index + 1}: ${OUTCOME[item.outcome].text}${staged ? `, Stufe ${LEVEL_LABELS[item.level]}` : ""}${run.log?.[index]?.example ? ", Beispiel angesehen" : ""}`).join(", ")}>
            {parts.map((part, index) => (
              <span key={index} className={"run-part" + (parts.length > 1 ? " switch" : "")} title={staged ? `Stufe ${LEVEL_LABELS[part.level]}` : undefined}>
                {/* nur bei Stufenwechsel in der Runde: Stufenname über dem ersten Kästchen der Stufe, davor ein dünner Trenner */}
                {staged && parts.length > 1 && <small className="run-part-lv" aria-hidden="true">{LEVEL_LABELS[part.level]}</small>}
                <span className="run-part-icons">{part.items.map((item, i) => {
                  const position = parts.slice(0, index).reduce((sum, earlier) => sum + earlier.items.length, 0) + i;
                  return run.log?.[position]?.example ? <span key={i} className="run-icon-wrap"><OutcomeIcon outcome={item.outcome} /><ExampleMark /></span> : <OutcomeIcon key={i} outcome={item.outcome} />;
                })}</span>
              </span>
            ))}
          </span>
        </summary>
        {open && (
          <div className="run-body">
            {run.mistakes && run.mistakes.length > 0 && (
              <p className="review-tags">
                <span className="muted small-print">Fehlerarten:</span>
                {run.mistakes.map((item) => <span key={item.code} className="review-tag">{item.tag} · {item.n}×{item.fixed ? ` (${item.fixed}× selbst verbessert)` : ""}</span>)}
              </p>
            )}
            {!run.log || run.log.length === 0
              ? <p className="calm-note">Für diese Runde gibt es kein Protokoll.</p>
              : run.log.map((entry, index) => <TaskReview key={index} number={index + 1} entry={entry} showBlock={run.kind === "worksheet" || run.items.some((item) => item.blockId)} />)}
          </div>
        )}
      </details>
    </li>
  );
}

/** Eine Aufgabe aus dem Protokoll mit allen Versuchen (Lehrkraft; Kinder in „Stärken und Fehler“) */
export function TaskReview({ number, entry, showBlock = false }: { number: number; entry: TaskLog; showBlock?: boolean }) {
  const outcome = OUTCOME[entry.outcome];
  return (
    <section className="review-task">
      <header className="review-task-head">
        <OutcomeIcon outcome={entry.outcome} big />
        <h4>Aufgabe {number}</h4>
        <span className="muted">{outcome.text}{hasLevels(entry.task.blockId) ? ` · Stufe ${LEVEL_LABELS[entry.task.level]}` : ""}{showBlock ? ` · ${locateBlock(entry.task.blockId)?.block.title ?? entry.task.blockId}` : ""}</span>
        {comboLabel(entry.task.verfahren) && <span className="review-method small-print muted">gerechnet mit {comboLabel(entry.task.verfahren)}</span>}
        {entry.example && <span className="review-example"><ExampleMark /> Beispiel angesehen{entry.example.total > 0 ? ` (${entry.example.all ? "alle Schritte gezeigt" : `${entry.example.steps} von ${entry.example.total} Schritten`}${entry.example.again ? ", zweites Beispiel" : ""})` : ""}</span>}
      </header>
      <ReviewBodyView task={entry.task} steps={entry.steps} />
    </section>
  );
}

function safeCheck(step: Step, inputs: readonly GapInput[]) {
  try { return checkStep(step, inputs); } catch { return []; }
}

type FeedbackItem = { verdict: Extract<ReturnType<typeof checkStep>[number], { status: "error" | "remark" }>; own: string | undefined };

/** Rückmeldungen (Fehler, Hinweis) einer Prüfung, gleiche Texte nur einmal */
function feedbackItems(step: Step, inputs: readonly GapInput[]): FeedbackItem[] {
  const gaps = collectGaps(step);
  const verdicts = safeCheck(step, inputs);
  const seen = new Set<string>();
  return verdicts.flatMap((verdict, index) => {
    if (verdict.status !== "error" && verdict.status !== "remark") return [];
    const key = [verdict.message, verdict.why, verdict.tag].join("|");
    if (seen.has(key) || (!verdict.message && !verdict.why)) return [];
    seen.add(key);
    return [{ verdict, own: ownText(gaps[index], inputs[index]) }];
  });
}

/** Gab es bei dieser Prüfung eine Rückmeldung? */
export const hasCheckFeedback = (step: Step, inputs: readonly GapInput[]): boolean => feedbackItems(step, inputs).length > 0;

/** Rückmeldung, die das Kind bei dieser Prüfung bekommen hat (Fehlerkarte am Feld: Meldung, Stichwort, Warum, Regel, nächster Schritt) – in normaler Schrift */
export function CheckFeedback({ step, inputs }: { step: Step; inputs: readonly GapInput[] }) {
  const items = feedbackItems(step, inputs);
  const kid = useKidReview();
  if (!items.length) return null;
  // Kind: nur, was passiert ist und wie es weitergeht; die Regel auf Wunsch
  if (kid) return (
    <div className="review-feedback">
      {items.map(({ verdict }, index) => (
        <div key={index} className="review-fb">
          {(verdict.why || verdict.message) && <p><RichText text={verdict.why || verdict.message || ""} /></p>}
          {verdict.next && <p><strong>So kommst du weiter:</strong> <RichText text={verdict.next} /></p>}
          {verdict.rule && <details className="review-rule"><summary>Regel zeigen</summary><p><RichText text={verdict.rule} /></p></details>}
        </div>
      ))}
    </div>
  );
  return (
    <div className="review-feedback">
      {items.map(({ verdict, own }, index) => (
        <div key={index} className="review-fb">
          <p>
            <strong>{verdict.status === "remark" ? "Hinweis" : "Rückmeldung"}{own ? ` zu ${own}` : ""}:</strong>{" "}
            {verdict.message && <RichText text={verdict.message} />}
            {verdict.tag && <span className="review-fb-tag"> · {verdict.tag}</span>}
          </p>
          {verdict.why && <p><strong>Was ist passiert:</strong> <RichText text={verdict.why} /></p>}
          {verdict.rule && <p><strong>Regel:</strong> <RichText text={verdict.rule} /></p>}
          {verdict.next && <p><strong>So kommst du weiter:</strong> <RichText text={verdict.next} /></p>}
        </div>
      ))}
    </div>
  );
}

/** Tipp, wie ihn das Kind geöffnet hatte: Stufe 1 der Satz, Stufe 2 zusätzlich das Bild */
export function StepHint({ step, level, log }: { step: Step; level: 1 | 2; log?: StepLog }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const picture = useMemo(() => hintPicture(step, gaps), [step, gaps]);
  // Gezeigt wurde nach dem 1. Fehler der zweite Tipp; der Bericht zeigt dieselbe Fassung.
  const text = log?.hintRetryShown && step.hintRetry?.trim() ? step.hintRetry : step.hint;
  if (!text.trim()) return null;
  return <TwoStepHint level={level} text={<RichText text={text} formulas />} picture={picture ? <ContentView content={picture} /> : null} />;
}

/** Lösung des Schritts (ausgefüllt) mit Lösungsweg; war die Lösung angezeigt, mit den Zeilen markiert, die falsch waren */
export function StepSolution({ step, log }: { step: Step; log: StepLog | undefined }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const indexOf = useMemo(() => { const map = new Map<object, number>(gaps.map((gap, index) => [gap, index])); return (gap: object) => map.get(gap) ?? -1; }, [gaps]);
  const solution = useMemo<GapInput[]>(() => gaps.map(solutionInput), [gaps]);
  const lastFailed = [...(log?.checks ?? [])].reverse().find((item) => item.status.includes("error"));
  return (
    <>
      <div className="review-content" role="tabpanel">
        <GapProvider value={{ indexOf, inputs: solution, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done" }}>
          <ContentView content={step.content} />
        </GapProvider>
      </div>
      {step.worked?.length
        ? <WorkedWay step={step} className="review-worked" hits={lastFailed && log?.solutionShown ? hitsOf(gaps, lastFailed.inputs, safeCheck(step, lastFailed.inputs)) : []} />
        : step.explanation && <p className="review-explanation"><RichText text={step.explanation} /></p>}
    </>
  );
}

export function StepReview({ step, log, number, total, initialView }: { step: Step; log: StepLog | undefined; number: number | null; total: number; /** „solution“: der Reiter „Lösung“ ist vorgewählt (Meldung zum Lösungsweg) */ initialView?: "solution" }) {
  const kid = useKidReview();
  const checks = log?.checks ?? [];
  const gaps = useMemo(() => collectGaps(step), [step]);
  const indexOf = useMemo(() => { const map = new Map<object, number>(gaps.map((gap, index) => [gap, index])); return (gap: object) => map.get(gap) ?? -1; }, [gaps]);
  /** Nummer der gezeigten Prüfung; checks.length = Lösung */
  const [view, setView] = useState(initialView === "solution" || !checks.length ? checks.length : 0);
  const check = checks[view];
  const verdict = check ? checkVerdict(check) : null;
  const hintLevel: 0 | 1 | 2 = log?.hintLevel === 2 ? 2 : log?.hintOpened ? 1 : 0;
  return (
    <div className="review-step">
      {number !== null && <p className="step-number">Schritt {number} von {total}</p>}
      <p className="review-instruction"><RichText text={step.instruction} formulas /></p>
      {!kid && (log?.hintOpened || log?.whyOpened || log?.solutionShown || !log) && (
        <p className="review-tags">
          {log?.hintOpened && <span className="review-tag hint">{log.hintRetryShown ? "Zweiter Tipp geöffnet" : log.hintLevel === 2 ? "Tipp mit Bild geöffnet" : "Tipp geöffnet"}</span>}
          {log?.whyOpened && <span className="review-tag hint">„Warum?“ geöffnet</span>}
          {log?.solutionShown && <span className="review-tag solution">Lösung angezeigt</span>}
          {!log && <span className="review-tag">nicht bearbeitet</span>}
        </p>
      )}
      {!kid && hintLevel !== 0 && <StepHint step={step} level={hintLevel} log={log} />}
      <div className="review-tabs" role="tablist" aria-label="Versuche">
        {checks.map((item, index) => {
          const tone = checkVerdict(item);
          return (
            <button key={index} type="button" role="tab" aria-selected={view === index} className={"review-tab t-" + tone.tone + (view === index ? " selected" : "")} onClick={() => setView(index)}>
              {kid ? <>{tone.tone === "ok" ? <Check size={16} strokeWidth={3} role="img" aria-label="richtig" /> : tone.tone === "error" ? <X size={16} strokeWidth={3} role="img" aria-label="noch nicht richtig" /> : null} Versuch {index + 1}</> : `${index + 1}. ${tone.word}`}
            </button>
          );
        })}
        <button type="button" role="tab" aria-selected={view === checks.length} className={"review-tab t-solution" + (view === checks.length ? " selected" : "")} onClick={() => setView(checks.length)}>
          Lösung
        </button>
      </div>
      {!kid && check && verdict && (
        <p className="review-when muted small-print">Abgeschickt um {time(check.at)}{verdict.note ? " · " + verdict.note : ""}</p>
      )}
      {check ? (
        <>
          <div className="review-content" role="tabpanel">
            <GapProvider value={{ indexOf, inputs: check.inputs, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done", review: check.status }}>
              <ContentView content={step.content} />
            </GapProvider>
          </div>
          <CheckFeedback step={step} inputs={check.inputs} />
        </>
      ) : <StepSolution step={step} log={log} />}
    </div>
  );
}
