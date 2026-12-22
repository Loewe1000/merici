// Die Schritte der Aufgabe bis zum aktuellen: Anweisung, Felder, Hinweise, Hilfe-Leiste.
import { CircleHelp, MapPin } from "lucide-react";
import { collectGaps } from "../content/check";
import { ContentView } from "../ui/content/ContentView";
import { MathMarks } from "../ui/content/MathView";
import { type GapMark, GapProvider } from "../ui/content/gaps";
import { RichText } from "../ui/content/richText";
import { FieldNote } from "@schule/kern/src/ui/kit/FeedbackCard";
import { type Round } from "../hooks/useRound";
import { cardDetail } from "../logic/cardDetail";
import { frozenLines, lineTrimsOf, liveLines } from "../logic/rows";
import { stepLabel } from "../logic/stepLabel";
import { introInCard, situationLine } from "../logic/situation";
import { SituationBand } from "./Situation";
import { type Attempts } from "./AttemptCards";
import { StepHelp } from "./StepHelp";

export function StepList({ r, attempts }: { r: Round; attempts: Attempts }) {
  const { task, stepIdx, runs, gaps, gapIndex, rowTrims, active, setActive, stepRefs, whyRef, dim, setDim, unfold, taskKey, activeSub, activeSel, setCaret, updateRunAt, setInput, move, primary } = r;
  const { attemptInfo } = attempts;
  // reine Textsituation steht in der Karte von Schritt 1 (sonst wird sie über der Karte leicht überlesen); ab Schritt 2 eine Kurzzeile
  const inCard = introInCard(task.intro);
  const situation = situationLine(task.intro);
  return (
    <>
          {task.steps.slice(0, stepIdx + 1).map((item, index) => {
            const itemRun = runs[index];
            if (!itemRun || itemRun.skipped) return null;
            const isCurrent = index === stepIdx;
            const itemGaps = isCurrent ? gaps : collectGaps(item);
            const map = isCurrent ? gapIndex : new Map<object, number>(itemGaps.map((gap, i) => [gap, i]));
            // nach dem 2. Fehlversuch: Ansicht „1. Versuch“ / „2. Versuch“ (eigene Eingabe, nur lesend, mit Rückmeldung) statt „So geht’s“
            const tryCount = itemRun.mode === "solution" ? itemRun.tries?.length ?? 0 : 0;
            const viewNow = tryCount ? Math.min(itemRun.view ?? tryCount, tryCount) : 0;
            const info = tryCount && viewNow < tryCount ? attemptInfo(index, viewNow) : null;
            const attempt = info ? info.attempt : null;
            const attemptGap = info?.gap;
            const attemptMarks: GapMark[] = info?.marks ?? [];
            const attemptGroup = info?.group ?? [];
            // Tippen/Tab auf ein anderes falsches Feld: dessen Karte (gleicher Fehler: dieselbe Karte bleibt)
            const pickField = (target: EventTarget | null) => {
              if (!attempt || !(target instanceof Element)) return;
              const field = target.closest("[data-gap]");
              if (!field) return;
              const gi = Number(field.getAttribute("data-gap"));
              if (attemptMarks[gi] !== "error" || attemptGroup.includes(gi) || gi === attemptGap) return;
              if (!cardDetail(item, itemGaps, attempt.inputs, attempt.verdicts, gi)) return;
              updateRunAt(index, (run) => ({ ...run, pick: { view: viewNow, gap: gi }, showWhy: false }));
            };
            const showWayNow = tryCount ? viewNow === tryCount : itemRun.showWay;
            return (
              <section
                key={taskKey + ":" + index}
                ref={(element) => { stepRefs.current[index] = element; }}
                className={"step-box" + (isCurrent ? " current" : " past") + " mode-" + itemRun.mode}
                aria-label={task.steps.length > 1 ? stepLabel(task, runs, index) : "Aufgabe"}
                onClick={attempt ? (event) => pickField(event.target) : undefined}
                onFocus={attempt ? (event) => pickField(event.target) : undefined}
              >
                {index === 0 && inCard && (
                  <SituationBand intro={task.intro!}>
                    <MathMarks ids={runs.slice(0, stepIdx + 1).flatMap((run) => (run?.hits ?? []).flatMap((hit) => (hit.mark ? [hit.mark] : [])))}><ContentView content={task.intro!} /></MathMarks>
                  </SituationBand>
                )}
                {index > 0 && situation && (
                  <p className="step-situation-ref"><MapPin size={15} aria-hidden="true" /><span><RichText text={situation} formulas /></span></p>
                )}
                <div className="step-head">
                  {task.steps.length > 1 && <span className="step-number">{stepLabel(task, runs, index)}</span>}
                  <h1 className="step-instruction"><RichText text={item.instruction} formulas /></h1>
                </div>
                <GapProvider
                  value={{
                    indexOf: (gap) => map.get(gap) ?? -1,
                    inputs: attempt ? attempt.inputs : itemRun.inputs,
                    set: isCurrent ? setInput : () => {},
                    compact: true,
                    hintLevel: isCurrent ? r.hintLevel : undefined,
                    ...(attempt ? { review: attempt.verdicts.map((verdict) => (verdict.status === "empty" ? "error" : verdict.status)), frozen: false } : {}),
                    active: isCurrent && !dim ? active : null,
                    activate: (gapIndex) => { if (isCurrent) { if (gapIndex !== active || dim) unfold(); setDim(false); setActive(gapIndex); } },
                    marks: itemRun.marks,
                    mode: attempt ? "done" : itemRun.mode,
                    caret: isCurrent && !dim && active !== null && activeSel ? { index: active, sub: activeSub, sel: activeSel } : null,
                    setCaret: isCurrent ? setCaret : undefined,
                    move: isCurrent ? (direction) => move(direction) : undefined,
                    submit: isCurrent ? () => primary(true) : undefined,
                  }}
                >
                  <MathMarks ids={showWayNow ? (itemRun.hits ?? []).flatMap((hit) => (hit.mark ? [hit.mark] : [])) : []}><ContentView content={item.content} before={isCurrent ? frozenLines(item, itemRun, map, rowTrims) : frozenLines(item, itemRun, map, lineTrimsOf(item, itemRun, itemGaps))} swap={isCurrent ? liveLines(item, itemRun, rowTrims) : liveLines(item, itemRun, lineTrimsOf(item, itemRun, itemGaps))} /></MathMarks>
                </GapProvider>
                {(() => {
                  // Hinweis zur Schreibweise nach dem Lösen („Richtig – schreibe aber …“), direkt am Feld
                  const fb = itemRun.feedback;
                  if (!isCurrent || !fb || fb.at === undefined || fb.at < 0 || fb.tone !== "good" || !fb.note) return null;
                  const at = fb.at;
                  return <FieldNote key={fb.text + ":" + at} text={fb.note} tone="ok" anchor={() => stepRefs.current[index]?.querySelector(`[data-gap="${at}"]`) ?? null} />;
                })()}
                <StepHelp r={r} attempts={attempts} item={item} index={index} itemRun={itemRun} isCurrent={isCurrent} tryCount={tryCount} viewNow={viewNow} />
                {isCurrent && itemRun.showWhy && itemRun.feedback?.why && (
                  <p ref={whyRef} className="note-line why" aria-label="Warum?">
                    <CircleHelp size={20} aria-hidden="true" /> <span><RichText text={itemRun.feedback.why} formulas /></span>
                  </p>
                )}
              </section>
            );
          })}
    </>
  );
}
