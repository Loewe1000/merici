// Eine Aufgabe im Test (Merici „Testmodus“, docs/TEST-MODUS.md): Schritte ausfüllen, ohne jede Rückmeldung.
// Schlanke Ansicht neben dem Übungsablauf: gleiche Felder (ContentView, GapProvider), gleiche Tastenfelder und Tastatur-Hooks
// (useRoundState, useNumberKeys, useTermKeys, useGapFocus, useHardwareKeys) und dieselbe Prüf-Logik (logic/examStep.ts), aber
// ohne Prüfen-Knopf, Marken, Fehlerkarten, Tipps, „So geht’s“, Lösung und Lob. Geprüft wird still bei jeder Änderung; das
// Ergebnis geht als CheckLog je Schritt an onChange. Der nächste Schritt erscheint, sobald der vorige ausgefüllt ist.
// Tastenfeld und die Leiste (bar) kommen über ein Portal in den Eingabebereich der Testseite (dock).
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MapPin } from "lucide-react";
import { type ChainInput, chainDraft, chainSubmit } from "../content/eqchain";
import { type GapInput, type Step, type Task } from "../content/types";
import { collectGaps, emptyInput } from "../content/check";
import { type CheckLog } from "@app/src/shared/api-types";
import { ContentView } from "./content/ContentView";
import { RichText } from "./content/richText";
import { type EmbedLink } from "../hooks/embed";
import { useGapFocus } from "../hooks/useGapFocus";
import { useHardwareKeys } from "../hooks/useHardwareKeys";
import { useNumberKeys } from "../hooks/useNumberKeys";
import { useRoundState } from "../hooks/useRoundState";
import { useTermKeys } from "../hooks/useTermKeys";
import { conditionInputs as conditionInputsFor, nextShownStep, stepShown } from "../content/steps";
import { examCheckLog, examStepState } from "../logic/examStep";
import { firstField, padPlan } from "../logic/padPlan";
import { introInCard, situationLine } from "../logic/situation";
import { stepLabel } from "../logic/stepLabel";
import { withInput } from "../logic/stepReducer";
import { newRun, type StepRun } from "../logic/stepRun";
import { SituationBand } from "../parts/Situation";
import { PadArea, type PadRound } from "../parts/PadArea";
import { useFloatingPad } from "./FloatingPad";
import { useEinheitenfeldOffen } from "../logic/tastenfeldWahl";
import { usePadLayout, usePadOffer } from "./padPrefs";
import { GapProvider } from "./content/gaps";
import { AufgabeBlockContext } from "./content/aufgabeKontext";
import { type PlayerSnapshotV1 } from "./round";
import "@app/src/ui/luecken.app";

export interface ExamTaskProps {
  /** Aufgabe des Kindes (Test-Aufgabensatz); die Fassungen für andere Rechenwege (Task.alt) werden nicht genutzt */
  task: Task;
  /** Nummer der Aufgabe im Test (0-basiert) */
  index: number;
  /** gespeicherter Stand je Schritt (null = noch leer) */
  saved: readonly (CheckLog | null)[];
  /** nach jeder Änderung: stille Prüfung je Schritt (null = Schritt leer oder noch nicht erreicht); nur bei echter Änderung */
  onChange(steps: (CheckLog | null)[]): void;
  /** Eingabebereich der Testseite (Element `.player-dock`): Tastenfeld und `bar` kommen als Kinder hinein */
  dock: HTMLElement | null;
  /** Leiste im Eingabebereich unter dem Tastenfeld (z. B. Zurück/Weiter), ein `.dock-bar` */
  bar?: ReactNode;
  /** Form des Rahmens (Klassen with-pad / pad-floating am `.player`); null beim Verlassen */
  onLayout?(layout: { withPad: boolean; floating: boolean } | null): void;
}

type Run = StepRun;

const skippedRun = (step: Step): Run => ({ ...newRun(step), mode: "done", result: "first", skipped: true });

/** Läufe aus dem gespeicherten Stand: Eingaben je Schritt, soweit sie noch zur Aufgabe passen */
function restoreRuns(task: Task, saved: readonly (CheckLog | null)[]): Run[] {
  let last = 0;
  saved.forEach((log, index) => { if (log && index < task.steps.length) last = index; });
  const runs: Run[] = [];
  for (let index = 0; index <= last; index++) {
    const step = task.steps[index];
    const log = saved[index];
    if (!log && !stepShown(task, index, (at) => runs[at]?.inputs)) { runs.push(skippedRun(step)); continue; }
    const run = newRun(step);
    if (log) {
      const gaps = collectGaps(step);
      if (log.inputs.length === gaps.length && log.inputs.every((input, at) => input?.kind === emptyInput(gaps[at]).kind)) run.inputs = log.inputs.map((input) => structuredClone(input));
    }
    runs.push(run);
  }
  return runs;
}

/** Schritt, in dem es weitergeht: der erste nicht ausgefüllte, sonst der letzte */
function firstOpenStep(task: Task, runs: readonly Run[]): number {
  const open = runs.findIndex((run, index) => !run.skipped && !examStepState(task.steps[index], run.inputs).filled);
  if (open >= 0) return open;
  for (let index = runs.length - 1; index >= 0; index--) if (!runs[index].skipped) return index;
  return 0;
}

export function ExamTask({ task: given, index, saved, onChange, dock, bar, onLayout }: ExamTaskProps) {
  const anchor = useRef<HTMLElement | null>(null);
  const first = useMemo(() => (given.alt ? ({ ...given, alt: undefined } as Task) : given), [given]);
  const embed = useMemo<EmbedLink>(() => {
    const runs = restoreRuns(first, saved);
    const current = { task: first, adjustment: null, index };
    const resume: PlayerSnapshotV1 = {
      v: 1, current, cardsSeen: index, stepIdx: firstOpenStep(first, runs), runs, hintLevel: 0,
      marks: { outcomes: [], twins: {} }, record: { outcomes: [], levels: [], twins: [], mistakes: [], fixedSteps: 0 },
      suggested: { harder: false, easier: false }, suggestion: null, pendingEasier: null, pendingLevel: null,
      recorded: null, log: { key: "", steps: [] },
    };
    return {
      host: {
        index, count: 1, isLast: true, level: first.level, twin: false, examples: false, resumedResult: null,
        setDock: () => {}, headerSlot: null, footSlot: null, praise: { current: 0 }, overlay: () => false,
        advance: () => {}, nextLabel: "", skip: () => {}, requestQuit: () => {}, setReportContext: () => {}, setBegun: () => {},
      },
      current, resume, draft: null, anchor, result: () => {},
    };
    // nur beim Einhängen der Aufgabe (die Testseite hängt sie je Aufgabe neu ein)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const state = useRoundState({ source: { count: 1 }, embed });
  // Die Gruppen der Felder gehören zu dieser Aufgabe (nicht zu einer neu gebildeten Kopie): sonst findet GapProvider die Felder nicht
  const task = state.task;
  const numberKeys = useNumberKeys(state);
  const termKeys = useTermKeys(state);
  const gapFocus = useGapFocus(state);
  const { runs, setRuns, stepIdx, setStepIdx, active, setActive, setDim, hasPad, editing, gaps, plan, padGaps, padHidden, activeInterval, taskKey } = state;
  const { nextPending, goNext } = gapFocus;

  /** zu einem anderen Schritt der Aufgabe wechseln (Tippen auf sein Feld bzw. „Fertig“) */
  const switchTo = (at: number, gap?: number | null) => {
    const step = task.steps[at];
    const stepGaps = collectGaps(step);
    setStepIdx(at);
    setActive(gap ?? firstField(padPlan(step, stepGaps).order, stepGaps));
    setDim(false);
    setRuns((list) => list.map((item, i) => (i === at ? { ...item, padFolded: false } : item)));
  };
  /** Enter und „Fertig“: nächstes leeres Feld, sonst der nächste Schritt, sonst Tastenfeld zu */
  const primary = () => {
    // Zeile in der Kette eintragen (Enter, „Zeile eintragen“), ohne Rückmeldung
    if (state.activeChain && state.chainInput && active !== null && chainDraft(state.chainInput)) {
      setAt(stepIdx)(active, chainSubmit(state.activeChain, state.chainInput as ChainInput));
      return;
    }
    if (nextPending !== null) { goNext(); return; }
    const later = runs.findIndex((run, at) => at > stepIdx && !run.skipped);
    if (later >= 0) switchTo(later);
    else state.closePad();
  };
  const showPad = editing && hasPad;
  const keys = useHardwareKeys({ ...state, askOp: null, showPad, ...numberKeys, ...termKeys, ...gapFocus, primary });
  void keys;

  // Nächster Schritt: erscheint, sobald der letzte sichtbare ausgefüllt ist (egal ob richtig); der Fokus bleibt, wo er ist
  const lastBox = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const last = runs.length - 1;
    if (last < 0 || !examStepState(task.steps[last], runs[last].inputs).filled) return;
    const next = nextShownStep(task, last, (at) => conditionInputsFor(task.steps[at], runs[at]));
    if (next < 0) return;
    const skipped = task.steps.slice(last + 1, next).map(skippedRun);
    setRuns((list) => (list.length === last + 1 ? [...list, ...skipped, newRun(task.steps[next])] : list));
  }, [runs, task, setRuns]);
  const shownCount = useRef(runs.length);
  useEffect(() => {
    if (runs.length > shownCount.current) lastBox.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    shownCount.current = runs.length;
  }, [runs.length]);
  // aktives Feld im Blick halten (Tastenfeld, Tab, Weiter-Feld)
  const boxes = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    if (active === null) return;
    boxes.current[stepIdx]?.querySelector(`[data-gap="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, stepIdx]);

  // Stille Prüfung: bei jeder Änderung neu bewerten, nur eine echte Änderung melden
  const atRef = useRef<Record<number, { key: string; at: string }>>({});
  const lastSig = useRef<string | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  if (lastSig.current === null) {
    const first = restoreRuns(task, saved);
    const initial = task.steps.map((_, at) => {
      const log = saved[at];
      const run = first[at];
      if (log && run && JSON.stringify(run.inputs) === JSON.stringify(log.inputs)) atRef.current[at] = { key: JSON.stringify(run.inputs), at: log.at };
      return log ?? null;
    });
    lastSig.current = JSON.stringify(initial);
  }
  useEffect(() => {
    const logs = task.steps.map((step, at): CheckLog | null => {
      const run = runs[at];
      if (!run || run.skipped) return null;
      const result = examStepState(step, run.inputs);
      if (!result.touched) return null;
      const key = JSON.stringify(run.inputs);
      const before = atRef.current[at];
      const stamp = before && before.key === key ? before.at : new Date().toISOString();
      atRef.current[at] = { key, at: stamp };
      return examCheckLog(result.verdicts, run.inputs, stamp);
    });
    const signature = JSON.stringify(logs);
    if (signature === lastSig.current) return;
    lastSig.current = signature;
    onChangeRef.current(logs);
  }, [runs, task]);

  // Tastenfeld wie im Übungsablauf (Anordnung nach Einstellung des Kindes)
  const padLayout = usePadLayout();
  const floatFits = useFloatingPad();
  const padOffer = usePadOffer();
  const einheitOffen = useEinheitenfeldOffen();
  const folded = padHidden || einheitOffen;
  const floating = showPad && !folded && padLayout === "float" && floatFits && !activeInterval;
  const offerLayoutButton = padOffer === "all" || (padOffer === "term" && (!!state.activeTerm || !!state.activeChain || !!state.activeWork));
  const dockLayout = padLayout === "layers" ? "layers" : "block";
  const floatAnchor = () => boxes.current[stepIdx]?.querySelector(`[data-gap="${active}"]`) ?? boxes.current[stepIdx]?.querySelector(".step-instruction") ?? null;
  const padAction = (
    <button type="button" className="button primary pad-go" onClick={primary}>{state.chainInput && chainDraft(state.chainInput) ? "Zeile eintragen" : nextPending !== null ? "Nächstes Feld" : "Fertig"}</button>
  );
  const padRound: PadRound = {
    stepIdx, plan, active, narrow: state.narrow, openPad: state.openPad, hidePad: state.hidePad, tastenZu: state.tastenZu, einheitOffen, gaps, activeGap: state.activeGap, activeWork: state.activeWork, activeTerm: state.activeTerm,
    activeInterval, activeChain: state.activeChain, chainInput: state.chainInput, pasteKey: state.pasteKey, pressKey: numberKeys.pressKey,
    intervalOptions: termKeys.intervalOptions, pressTermKey: termKeys.pressTermKey, showPad, folded, floating, offerLayoutButton, dockLayout, floatAnchor,
    padAction, onNextField: padGaps.length > 1 ? () => gapFocus.move(1) : undefined,
  };
  const layoutRef = useRef(onLayout);
  layoutRef.current = onLayout;
  useLayoutEffect(() => { layoutRef.current?.({ withPad: hasPad, floating }); }, [hasPad, floating]);
  useLayoutEffect(() => () => layoutRef.current?.(null), []);

  const inCard = introInCard(task.intro);
  const situation = situationLine(task.intro);
  const shown = runs.map((run, at) => ({ run, at })).filter(({ run }) => !run.skipped);
  /**
   * Eingabe eintragen. Rechenketten (eqchain) melden sonst im Feld, ob eine Zeile stimmt: im Test fällt jede Meldung weg.
   * Termwert-Ketten übernehmen auch eine falsche Zeile still (sie bleibt in der Kette, die Prüfung bewertet sie später);
   * Umformungsketten behalten sie im Feld, weil eine falsche Zeile dort nicht Teil der Kette sein kann.
   */
  const quiet = (at: number, gap: number, input: GapInput): GapInput => {
    if (input.kind !== "eqchain" || !input.note) return input;
    const node = collectGaps(task.steps[at])[gap] as { eval?: unknown } | undefined;
    if (input.note.tone === "error" && node?.eval && input.line.trim()) return { ...input, steps: [...input.steps, { op: "", line: input.line.trim() }], op: "", line: "", field: "line", note: null };
    return { ...input, note: null };
  };
  const setAt = (at: number) => (gap: number, input: GapInput) => setRuns((list) => list.map((item, i) => (i === at ? withInput(item, gap, quiet(at, gap, input)) : item)));

  return (
    <AufgabeBlockContext.Provider value={task.blockId}>
      <span ref={anchor} hidden />
      {task.intro && task.intro.length > 0 && !inCard && <section className="task-intro" aria-label="Situation"><ContentView content={task.intro} /></section>}
      {shown.map(({ run, at }, position) => {
        const step = task.steps[at];
        const isCurrent = at === stepIdx;
        const stepGaps = isCurrent ? gaps : collectGaps(step);
        const map = isCurrent ? state.gapIndex : new Map<object, number>(stepGaps.map((gap, i) => [gap, i]));
        return (
          <section
            key={taskKey + ":" + at}
            ref={(element) => { boxes.current[at] = element; if (position === shown.length - 1) lastBox.current = element; }}
            className={"step-box exam-step" + (isCurrent ? " current" : " past") + " mode-edit"}
            aria-label={task.steps.length > 1 ? stepLabel(task, runs, at) : "Aufgabe"}
          >
            {position === 0 && inCard && <SituationBand intro={task.intro!}><ContentView content={task.intro!} /></SituationBand>}
            {position > 0 && situation && <p className="step-situation-ref"><MapPin size={15} aria-hidden="true" /><span><RichText text={situation} formulas /></span></p>}
            <div className="step-head">
              {task.steps.length > 1 && <span className="step-number">{stepLabel(task, runs, at)}</span>}
              <h1 className="step-instruction"><RichText text={step.instruction} formulas /></h1>
            </div>
            <GapProvider
              value={{
                indexOf: (gap) => map.get(gap) ?? -1,
                inputs: run.inputs,
                set: setAt(at),
                compact: true,
                active: isCurrent && !state.dim ? active : null,
                activate: (gap) => {
                  if (!isCurrent) { switchTo(at, gap); return; }
                  if (gap !== active || state.dim) state.unfold();
                  setDim(false);
                  setActive(gap);
                },
                marks: run.marks,
                mode: "edit",
                caret: isCurrent && !state.dim && active !== null && state.activeSel ? { index: active, sub: state.activeSub, sel: state.activeSel } : null,
                setCaret: isCurrent ? state.setCaret : undefined,
                move: isCurrent ? (direction) => gapFocus.move(direction) : undefined,
                submit: isCurrent ? primary : undefined,
              }}
            >
              <ContentView content={step.content} />
            </GapProvider>
          </section>
        );
      })}
      {dock && createPortal(<><PadArea r={padRound} />{bar}</>, dock)}
    </AufgabeBlockContext.Provider>
  );
}
