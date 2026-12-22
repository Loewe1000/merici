// Rückschau eines Schritts aus dem Protokoll (Lehrkraft; Kinder in „Fehler und Runden“): die Versuche mit Bewertung und Rückmeldung,
// der geöffnete Tipp und die Lösung. Gemeinsam für alle Fächer; die Rundenliste der Apps (ui/RunLog.tsx) reicht die Teile weiter.
import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { useKidReview } from "@schule/kern/src/ui/kidReview";
import { TwoStepHint } from "@schule/kern/src/ui/kit/TwoStepHint";
import { checkStep, collectGaps, solutionInput } from "../content/check";
import type { GapInput, Step } from "../content/types";
import { hintPicture } from "../logic/cardDetail";
import type { CheckLog, StepLog } from "../shared/logs";
import { ContentView } from "./content/ContentView";
import { GapProvider } from "./content/gaps";
import { RichText } from "./content/richText";
import { HintLadder } from "./HintLadder";
import { hitsOf, ownText, WorkedWay } from "./worked";

const time = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Bewertung einer Prüfung als Wort (so, wie das Kind sie erlebt hat) */
function checkVerdict(check: CheckLog): { word: string; tone: "ok" | "error" | "remark" | "empty"; note: string } {
  if (check.status.some((status) => status === "empty")) return { word: "unvollständig", tone: "empty", note: "Nicht alle Felder ausgefüllt. Das zählt nicht als Versuch." };
  if (check.status.some((status) => status === "error")) return { word: "falsch", tone: "error", note: "Zählt als Fehlversuch." };
  if (check.newLine) return { word: "Zwischenzeile", tone: "remark", note: "Richtig, aber noch nicht fertig (z. B. nicht zusammengefasst), weiter ging es in einer neuen Zeile. Zählt nicht als Fehlversuch." };
  if (check.status.some((status) => status === "remark")) return { word: "Hinweis", tone: "remark", note: "Fast richtig (z. B. Schreibweise). Zählt nicht als Fehlversuch." };
  return { word: "richtig", tone: "ok", note: "" };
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
export function StepHint({ step, level, log }: { step: Step; level: 1 | 2 | 3; log?: StepLog }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const picture = useMemo(() => hintPicture(step, gaps), [step, gaps]);
  // Gezeigt wurde nach dem 1. Fehler der zweite Tipp; der Bericht zeigt dieselbe Fassung.
  const text = log?.hintRetryShown && step.hintRetry?.trim() ? step.hintRetry : step.hint;
  if (!text.trim()) return null;
  if (step.hintMore?.length) return <HintLadder step={step} level={level} errors={1} />;
  return <TwoStepHint level={level === 1 ? 1 : 2} text={<RichText text={text} formulas />} picture={picture ? <ContentView content={picture} /> : null} />;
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
  const hintLevel: 0 | 1 | 2 | 3 = log?.hintLevel ? log.hintLevel : log?.hintOpened ? 1 : 0;
  return (
    <div className="review-step">
      {number !== null && <p className="step-number">Schritt {number} von {total}</p>}
      <p className="review-instruction"><RichText text={step.instruction} formulas /></p>
      {!kid && (log?.hintOpened || log?.whyOpened || log?.solutionShown || !log) && (
        <p className="review-tags">
          {log?.hintOpened && <span className="review-tag hint">{step.hintMore?.length ? `${hintLevel} von ${1 + step.hintMore.length} Tipps geöffnet` : log.hintRetryShown ? "Zweiter Tipp geöffnet" : log.hintLevel === 2 ? "Tipp mit Bild geöffnet" : "Tipp geöffnet"}</span>}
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
