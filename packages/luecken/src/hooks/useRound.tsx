// Zustand und Abläufe einer Runde des Lücken-Players: setzt die Runden-Hooks zusammen und gibt alles, was die Ansicht braucht, in einer Tasche zurück.
import { useEffect, useMemo } from "react";
import { type GapInput, type Step } from "../content/types";
import { solutionInput } from "../content/check";
import { useFloatingPad } from "../ui/FloatingPad";
import { useEinheitenfeldOffen } from "../logic/tastenfeldWahl";
import { usePadLayout, usePadOffer } from "../ui/padPrefs";
import { chainDraft } from "../content/eqchain";
import { fullWayAvailable } from "../ui/content/fullway";
import { useGapFocus } from "./useGapFocus";
import { useHardwareKeys } from "./useHardwareKeys";
import { useNumberKeys } from "./useNumberKeys";
import { type PracticeRoundProps, useRoundState } from "./useRoundState";
import { useStepRunner } from "./useStepRunner";
import { useStepScroll } from "./useStepScroll";
import { useTermKeys } from "./useTermKeys";
import { hintPicture } from "../logic/cardDetail";
import { chainIsEval } from "../logic/chain";


export function useRound(props: PracticeRoundProps) {
  const state = useRoundState(props);
  const { embed, source, autoHint, examples, resumed, current, setCurrent, task, stepIdx, setStepIdx, runs, setRuns, step, run, gaps, stepIsBroken, gapIndex, plan, rowTrims, hiddenGaps, padGaps, active, setActive, hintLevel, setHintLevel, barSel, setBarSel, recordedRef, stepRefs, wayRef, whyRef, cardRef, revealCard, revealWay, switchAt, switchTime, revealActive, mainRef, primaryRef, praiseRef, narrow, padHidden, tastenZu, setPadHidden, openPad, hidePad, foldAt, dim, setDim, playerRef, closePad, unfold, logRef, taskKey, exampleOpen, setExampleOpen, exampleTick, setExampleTick, exampleStore, resumeNoteKey, stepLog, noteExample, editing, requestQuit, variants, methodPrefs, methodAsk, methodOps, blankInputs, taskFresh, askOp, conditionInputs, nextShown, isLastStep, checkedAny, canExample, closeExample, isLastTask, activeField, activeGap, activeWork, activeTerm, activeInterval, activeChain, chainInput, caretStep, caretState, setCaretState, fieldText, activeSub, activeText, clampSel, activeSel, setCaret, writeField, moveCaret, updateRun, updateRunAt, setInput, pasteRef, pasteEnabledRef, pasteHere, canPaste, pasteKey, chainsDone, hasPad, showPad } = state;
  const numberKeys = useNumberKeys(state);
  const { pressKey } = numberKeys;
  const termKeys = useTermKeys(state);
  const { intervalOptions, stepHasExp, stepHasLn, pressTermKey } = termKeys;
  const gapFocus = useGapFocus(state);
  const { skipped, setSkipped, stepKey, skippedNow, isEmptyInput, chainOptional, countsAsField, blankish, leading, pending, nextPending, goNext, answerFields, nothingYet, move, nudgeEmpty, fillOn } = gapFocus;

  const stepRunner = useStepRunner({ ...state, ...gapFocus });
  const { evalDraft, checkAfterSubmit, primary, check, advance, openHint, unchanged } = stepRunner;

  const stepScroll = useStepScroll({ ...state, ...gapFocus });
  const { viewKey, sideQuery, introSide, setIntroSide, introBeside, introRef } = stepScroll;

  const hardwareKeys = useHardwareKeys({ ...state, ...numberKeys, ...termKeys, ...gapFocus, ...stepRunner });
  const { keyHandler, typedWord, outsideRef } = hardwareKeys;

  // Änderungen an der Stelle (Prüfen, Schritt, Tipp, Beispiel): der Rahmen sichert dann den Zustand der Ansicht (useEmbedBridge)
  const pauseKey = [taskKey, stepIdx, runs.map((item) => item.errors + item.mode + (item.showWay ? "w" : "") + (item.view ?? "") + (item.lines?.length ? "l" + item.lines.length : "")).join(","),
    recordedRef.current === taskKey, hintLevel, exampleTick].join("|");

  // Nur Entwicklung: Testzugriff für automatisierte Durchläufe (füllt die Musterlösung ein)
  if (import.meta.env?.DEV) {
    (window as unknown as { __mmPlayer?: unknown }).__mmPlayer = {
      task, stepIdx, mode: run.mode, gaps,
      fill: (inputs: GapInput[]) => updateRun((item) => ({ ...item, inputs })),
      solution: () => gaps.map(solutionInput),
      advance,
      check: (force = false) => check(force),
      isTwin: !!current.twin,
    };
  }

  // Auswahl ohne Wertung (choice.free: Vorhersage, Vermutung): nichts wird geprüft, also „Weiter“
  const unrated = gaps.length > 0 && gaps.every((gap) => "t" in gap && gap.t === "choice" && !!(gap as { free?: boolean }).free);
  const primaryLabel = editing ? (chainInput && chainDraft(chainInput) && !chainIsEval(activeChain) ? "Umformen" : unrated ? "Weiter" : "Prüfen") : !isLastStep ? "Nächster Schritt" : isLastTask ? "Ergebnis ansehen" : "Nächste Aufgabe";
  const einheitOffen = useEinheitenfeldOffen();
  const folded = padHidden || einheitOffen;
  // Einstellung „Tastenfeld“: Schwebend nur ab Tablet-Größe (sonst unten angedockt wie Block); Intervall-Tastenfeld bleibt immer unten
  const padLayout = usePadLayout();
  const floatFits = useFloatingPad();
  const floating = showPad && !folded && padLayout === "float" && floatFits && !activeInterval;
  const padOffer = usePadOffer();
  const offerLayoutButton = padOffer === "all" || (padOffer === "term" && (!!activeTerm || !!activeChain || !!activeWork));
  const dockLayout = padLayout === "layers" ? "layers" : "block";
  const floatAnchor = () => stepRefs.current[stepIdx]?.querySelector(`[data-gap="${active}"]`) ?? stepRefs.current[stepIdx]?.querySelector(".step-instruction") ?? null;
  const feedback = run.feedback;
  // Anmerkungen („Stimmt, aber …“) stehen am Feld, nicht unten in der Leiste
  const dockFeedback = feedback && !(feedback.tone === "remark" && feedback.at !== undefined && feedback.at >= 0) ? feedback : null;
  const picture = useMemo(() => hintPicture(step, gaps), [step, gaps]);
  // Nach dem 1. Fehler zeigt der Tipp-Reiter hintRetry; das protokolliert die Lehrkraft-Ansicht.
  useEffect(() => {
    if (editing && run.errors === 1 && hintLevel >= 1 && step.hintRetry?.trim() && step.hintRetry.trim() !== step.hint.trim()) stepLog(stepIdx).hintRetryShown = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, run.errors, hintLevel, stepIdx, taskKey, step.hint, step.hintRetry]);
  /** Die Rückmeldung zum Fehlversuch bleibt bis zur nächsten Prüfung lesbar, auch wenn das Kind das Feld ändert */
  const cardKept = editing && !!run.failed && run.cardGap != null;
  
  /** Anmerkung („Stimmt, aber …“) der letzten Prüfung – bleibt bis zur nächsten Prüfung sichtbar */
  const remarkKept = editing && !run.failed && run.feedback?.tone === "remark" && run.feedback.at !== undefined && run.feedback.at >= 0;
  // Mit Tastenblock steht der Hauptknopf IM Block, sonst in der Leiste
  const padAction = (
    <button type="button" className="button primary pad-go" onClick={() => (nothingYet && (primaryLabel === "Prüfen" || primaryLabel === "Weiter") ? nudgeEmpty() : primary())} aria-disabled={nothingYet || unchanged || undefined}>{primaryLabel}</button>
  );

  // ---------- Hilfe-Ansichten A/B/C: gemeinsame Bausteine (Inhalte und Ereignisse wie bisher, nur anders angeordnet) ----------
  const stepsForAll = task.steps.map((item, index) => ({ step: item, skipped: !runs[index] || runs[index].skipped }));
  const allAvailable = !editing && isLastStep && fullWayAvailable(stepsForAll);
  const hasWayOf = (item: Step) => !!(item.explanation || item.worked?.length);
  /** Ansicht eines Schritts wählen: view = Versuch (0 …), tries.length = Lösung in den Feldern */
  const setView = (index: number, view: number, way?: boolean) => {
    const box = stepRefs.current[index]?.querySelector(".attempt-switch");
    switchAt.current = box ? { index, top: box.getBoundingClientRect().top } : null;
    switchTime.current = Date.now();
    updateRunAt(index, (item) => ({ ...item, view, showWay: way ?? view === (item.tries?.length ?? 0), showWhy: false }));
  };
  const onNextField = padGaps.length > 1 ? () => move(1) : undefined;


  return { embed, source, autoHint, examples, resumed, current, setCurrent, task, stepIdx, setStepIdx, runs, setRuns, step, run, gaps, stepIsBroken, gapIndex, plan, rowTrims, hiddenGaps, padGaps, active, setActive, hintLevel, setHintLevel, barSel, setBarSel, recordedRef, stepRefs, wayRef, whyRef, cardRef, revealCard, revealWay, switchAt, switchTime, revealActive, mainRef, primaryRef, praiseRef, narrow, padHidden, tastenZu, setPadHidden, openPad, hidePad, foldAt, dim, setDim, playerRef, closePad, unfold, logRef, taskKey, exampleOpen, setExampleOpen, exampleTick, setExampleTick, exampleStore, resumeNoteKey, stepLog, noteExample, editing, requestQuit, variants, methodPrefs, methodAsk, methodOps, blankInputs, taskFresh, askOp, conditionInputs, nextShown, isLastStep, checkedAny, canExample, closeExample, isLastTask, activeField, activeGap, activeWork, activeTerm, activeInterval, activeChain, chainInput, caretStep, caretState, setCaretState, fieldText, activeSub, activeText, clampSel, activeSel, setCaret, writeField, moveCaret, updateRun, updateRunAt, setInput, pasteRef, pasteEnabledRef, pasteHere, canPaste, pasteKey, pressKey, intervalOptions, stepHasExp, stepHasLn, pressTermKey, skipped, setSkipped, stepKey, skippedNow, isEmptyInput, chainOptional, countsAsField, blankish, leading, pending, nextPending, goNext, answerFields, nothingYet, evalDraft, checkAfterSubmit, primary, move, nudgeEmpty, fillOn, check, advance, openHint, viewKey, sideQuery, introSide, setIntroSide, introBeside, introRef, keyHandler, typedWord, outsideRef, pauseKey, primaryLabel, chainsDone, hasPad, showPad, unchanged, folded, einheitOffen, padLayout, floatFits, floating, padOffer, offerLayoutButton, dockLayout, floatAnchor, feedback, dockFeedback, picture, cardKept, remarkKept, padAction, stepsForAll, allAvailable, hasWayOf, setView, onNextField } as const;
}

export type Round = ReturnType<typeof useRound>;
