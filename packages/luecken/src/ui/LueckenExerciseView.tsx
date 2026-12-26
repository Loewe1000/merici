// Ansicht der Übungsart „luecken“ für den Rahmen des Kerns (kern/ui/player): eine Aufgabe mit ihren Schritten – Einleitung, Felder,
// Hinweise, Fehlerkarten, Lösungsweg. Tastenfeld, Rückmeldung und Hauptknopf setzt sie in den Bereich unten des Rahmens (host.setDock),
// Kopfband, Punkte, Stufe, Weiter, Ähnliche Aufgabe, Pausieren und Aufhören gehören dem Rahmen.
// Teile (parts/), Hooks und Logik: Zustand und Abläufe der Aufgabe; die Verbindung zum Rahmen steht in hooks/embed.ts.
import { useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Lightbulb } from "lucide-react";
import type { ExerciseViewProps } from "@schule/kern/src/ui/player/types";
import { type GapInput, type Task } from "../content/types";
import { AufgabeBlockContext } from "./content/aufgabeKontext";
import { ContentView } from "./content/ContentView";
import { MathMarks } from "./content/MathView";
import { ExampleSheet } from "./ExampleSheet";
import { fromCore } from "../adapter";
import { type EmbedLink } from "../hooks/embed";
import { type PracticeRoundProps } from "../hooks/useRoundState";
import { useRound } from "../hooks/useRound";
import { useEmbedBridge } from "../hooks/useEmbedBridge";
import { taskOutcome } from "../logic/stepRun";
import { attemptCards } from "../parts/AttemptCards";
import { StepList } from "../parts/StepList";
import { introInCard } from "../logic/situation";
import { lueckenBadges, lueckenSpiel } from "../registry";
import { type PlayerSnapshotV1 } from "./round";
import { ReadOnlyLuecken } from "./ReadOnlyLuecken";
import { type LueckenResultLog, type LueckenViewState, withVerfahren } from "./snapshotCompat";
import "@app/src/ui/luecken.app";

export function LueckenExerciseView(props: ExerciseViewProps) {
  const Spiel = useMemo(() => (props.mode === "play" && props.host ? lueckenSpiel(fromCore(props.task as never) as Task) : null), [props.mode, props.host, props.task]);
  return (
    <AufgabeBlockContext.Provider value={(props.task as { blockId?: string }).blockId ?? null}>
      {Spiel && props.host ? <Spiel {...props} host={props.host} /> : props.mode === "play" && props.host ? <EmbeddedLuecken {...props} host={props.host} /> : <ReadOnlyLuecken {...props} />}
    </AufgabeBlockContext.Provider>
  );
}

function EmbeddedLuecken({ task: core, host, viewState, draft, onDraft, onResult, onViewState, autoHint }: ExerciseViewProps & { host: NonNullable<ExerciseViewProps["host"]> }) {
  const anchor = useRef<HTMLElement | null>(null);
  const hostRef = useRef(host);
  hostRef.current = host;
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const original = useMemo(() => fromCore(core as never) as Task, [core]);
  const embed = useMemo<EmbedLink>(() => {
    const state = viewState as LueckenViewState | undefined;
    const shown = withVerfahren(original, state?.verfahren);
    const key = host.index + ":" + original.key;
    const resultLog = host.resumedResult?.log as LueckenResultLog | undefined;
    const steps = state?.steps ?? resultLog?.steps ?? [];
    const example = state?.example ?? resultLog?.example;
    const current = { task: shown, adjustment: null, index: host.index, ...(host.twin ? { twin: true } : {}) };
    const resume: PlayerSnapshotV1 | null = state ? {
      v: 1, current, cardsSeen: host.index, stepIdx: state.stepIdx, runs: state.runs, hintLevel: state.hintLevel,
      marks: { outcomes: [], twins: {} }, record: { outcomes: [], levels: [], twins: [], mistakes: [], fixedSteps: 0 },
      suggested: { harder: false, easier: false }, suggestion: null, pendingEasier: null, pendingLevel: null,
      recorded: host.resumedResult ? key : null,
      log: { key: steps.length || example || host.resumedResult ? key : "", steps, ...(example ? { example } : {}) },
    } : null;
    return {
      get host() { return hostRef.current; },
      current, resume, draft: (draft as GapInput[] | null | undefined) ?? null, anchor,
      result: (outcome, log, mistakes, extra) => onResultRef.current(outcome, log, mistakes, extra),
    } satisfies EmbedLink;
    // Zustand und Entwurf zählen nur beim Einhängen der Aufgabe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const source = useMemo<PracticeRoundProps["source"]>(() => ({
    get count() { return hostRef.current.count; },
    ...(host.askedKeys ? { askedKeys: () => hostRef.current.askedKeys!() } : {}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  const r = useRound({ source, autoHint, examples: host.examples, embed });
  useEmbedBridge(r, original, (state, pos, checked) => onViewState?.(state, pos, checked), onDraft);
  const { task, stepIdx, runs, taskKey, resumeNoteKey, editing, isLastStep, current, exampleOpen, canExample, exampleStore, closeExample, setExampleOpen, introRef, askOp, variants, taskFresh, stepIsBroken, mainRef } = r;
  const attempts = attemptCards(r);
  void mainRef;

  if (stepIsBroken) {
    // kaputter Knoten in der Aufgabe (z. B. Werkstatt-Entwurf): nicht prüfbar – das Kind kommt ohne Wertung weiter (Knopf im Rahmen)
    return (
      <>
        <span ref={anchor} hidden />
        <section className="crash">
          <h1>Diese Aufgabe hat einen Fehler.</h1>
          <p className="muted">Melde sie bitte, und mach mit der nächsten weiter.</p>
        </section>
      </>
    );
  }

  return (
    <>
      <span ref={anchor} hidden />
      {resumeNoteKey === taskKey && !editing && isLastStep && taskOutcome(runs) !== "failed" && <p className="resume-note">{current.twin ? "Diese Aufgabe hattest du schon geschafft" : `Aufgabe ${current.index + 1} hattest du schon geschafft`}. Weiter mit „{host.nextLabel}“.</p>}
      {task.intro && task.intro.length > 0 && !introInCard(task.intro) && <section ref={introRef} className="task-intro" aria-label="Situation"><MathMarks ids={runs.slice(0, stepIdx + 1).flatMap((run) => (run?.hits ?? []).flatMap((hit) => (hit.mark ? [hit.mark] : [])))}><ContentView content={task.intro} /></MathMarks></section>}
      <StepList r={r} attempts={attempts} />
      {host.headerSlot && createPortal(
        <>
          {lueckenBadges().map((Badge, index) => <Badge key={index} task={task} />)}
          {canExample && (
            <button type="button" className="example-button" onClick={() => setExampleOpen(true)} aria-haspopup="dialog" title="Ein ähnliches Beispiel ansehen" data-keep-enter>
              <Lightbulb size={18} aria-hidden="true" /><span className="example-cap">So geht’s</span>
            </button>
          )}
        </>,
        host.headerSlot,
      )}
      {host.footSlot && task.alt && !askOp && variants && createPortal(<variants.Switch key={taskKey} task={task} locked={!taskFresh} />, host.footSlot)}
      {exampleOpen && canExample && (() => {
        if (exampleStore.current.key !== taskKey) exampleStore.current = { key: taskKey, list: [] };
        return <ExampleSheet blockId={task.blockId} level={task.level} own={task} avoid={host.askedKeys!()} store={exampleStore.current.list} onClose={closeExample} />;
      })()}
      {askOp && variants && <variants.Question op={askOp} />}
    </>
  );
}
