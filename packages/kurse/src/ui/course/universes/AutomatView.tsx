import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AutomatonDef,
  AutomatonRun,
} from "../../../course/universes/automatTypes";
import type { UniverseViewProps } from "./UniverseView";
import { animate, createStage, type Stage } from "./stage3d";
import {
  WORKSHOP_BOX,
  WORKSHOP_BOX_COMPACT,
  WORKSHOP_VIEW,
  buildWorkshop,
  machineKind,
  verdictOf,
  wordText,
  type Verdict,
  type Workshop,
} from "./automat3d";
import { parseValue, readSetup } from "./automatonModel";
import { latestDef, onDef, onPlay, sendTrace } from "./automatBus";
import AutomatTester from "./AutomatTester";
import "./automat.css";

/**
 * Automatenwerkstatt: 3D-Werkstatt (Maschine, Eingabeband, Zustandstafel, Ausgabe
 * bzw. Kellerröhre) plus HTML-Überlagerung mit der Wortliste und dem Urteil.
 *
 * Kamera: orthografisch mit "tilt". Band, Tafel und Maschine sind flache,
 * nebeneinander lesbare Elemente; ohne Perspektive bleiben Zellen gleich breit
 * und die Schrift auf dem Band unverzerrt. Die Szene dreht sich nie, damit das
 * Band immer von rechts nach links läuft.
 *
 * Der Weltzustand (`state.universe`) wird defensiv gelesen: `definition`,
 * `runs`, `error`. Die Abbildung Automat -> Szene steht in automat3d.ts.
 */

interface AutomatWorld {
  definition?: AutomatonDef;
  runs?: AutomatonRun[];
  error?: unknown;
  counterexample?: unknown;
  /** Program mode: tape, head position, accept()/reject() and emit() results. */
  tape?: string;
  head?: number;
  verdict?: "accept" | "reject";
  emitted?: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const text = (value: unknown) =>
  typeof value === "string"
    ? value
    : isRecord(value) && typeof value.message === "string"
      ? value.message
      : "";

const GLYPH = { ok: "✓", wrong: "✗", stuck: "!", plain: "•" } as const;
const VIEW = WORKSHOP_VIEW;
/** Below this width the frame closes in on machine, gate and board (labels stay readable). */
const COMPACT_WIDTH = 640;

export default function AutomatView({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<{ stage: Stage; shop: Workshop } | null>(null);
  const shown = useRef<unknown>(null);
  const stop = useRef<() => void>(() => {});
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const busyRef = useRef(onAnimationBusyChange);
  busyRef.current = onAnimationBusyChange;
  const universe = state.universe as AutomatWorld | undefined;
  const latest = useRef(universe);
  latest.current = universe;
  const [noGl, setNoGl] = useState(false);
  const [selected, setSelected] = useState(0);
  /** A word the learner typed in the editor: played here, never part of the grading. */
  const [own, setOwn] = useState<{
    run: AutomatonRun;
    def: AutomatonDef;
  } | null>(null);
  const [showPassed, setShowPassed] = useState(false);
  const [tab, setTab] = useState<"run" | "tests" | "own">("tests");
  const [showTable, setShowTable] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [liveDef, setLiveDef] = useState<AutomatonDef | null>(latestDef());
  useEffect(() => {
    setLiveDef(latestDef());
    return onDef(() => setLiveDef(latestDef()));
  }, []);
  const [cursor, setCursor] = useState<{ word: number; step: number } | null>(
    null,
  );

  const setup = useMemo(
    () => readSetup(task.universeSetup),
    [task.universeSetup],
  );
  const raw = isRecord(task.universeSetup) ? task.universeSetup : {};
  const machineInfo = isRecord(raw.machine) ? raw.machine : {};
  const machine = machineKind(
    typeof raw.machine === "string" ? raw.machine : machineInfo.name,
  );
  const story =
    typeof machineInfo.context === "string" ? machineInfo.context : "";
  const program = raw.mode === "program";
  const grammar =
    isRecord(raw.grammar) && typeof raw.grammar.aufgabe === "string"
      ? raw.grammar.aufgabe
      : "";
  /** Grammar tasks speak of generating and deriving, not of accepting. */
  const said = (word: string) =>
    !grammar
      ? word
      : grammar === "ableiten"
        ? word === "akzeptiert"
          ? "stimmt"
          : word === "abgelehnt"
            ? "stimmt nicht"
            : word
        : word === "akzeptiert"
          ? "erzeugt"
          : word === "abgelehnt"
            ? "nicht erzeugt"
            : word;
  const labels = isRecord(raw.machineLabels)
    ? Object.entries(raw.machineLabels).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      )
    : [];
  const definition = universe?.definition ?? setup.given;
  const kind = definition?.kind ?? setup.kind;
  const runs = useMemo(
    () =>
      Array.isArray(universe?.runs)
        ? universe.runs.filter(
            (run) =>
              run && typeof run.word === "string" && Array.isArray(run.steps),
          )
        : [],
    [universe?.runs],
  );
  const error =
    text(universe?.error) ||
    (state.status === "error" ? text(state.error?.message) : "");
  const counterexample = text(universe?.counterexample);
  const startName = useMemo(() => {
    const call = task.starter?.[0] as { args?: unknown[] } | undefined;
    const value = call?.args?.[0];
    const start = typeof value === "string" ? parseValue(value, setup).def : null;
    return start?.states.find((s) => s.id === start.start)?.name;
  }, [task, setup]);
  const defRef = useRef(definition);
  defRef.current = definition;
  const runsRef = useRef(runs);
  runsRef.current = runs;

  // Build the scene once per task; the effect below updates it.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const stage = createStage(element, {
      background: "#e8eef8",
      projection: "orthographic",
      rotate: "tilt",
      view: VIEW,
    });
    if (!stage) {
      setNoGl(true);
      return;
    }
    setNoGl(false);
    const shop = buildWorkshop(stage, machine, kind, setup.startStack);
    shop.reset(program ? undefined : defRef.current, startName);
    let compact = element.clientWidth < COMPACT_WIDTH;
    stage.fit(compact ? WORKSHOP_BOX_COMPACT : WORKSHOP_BOX, VIEW, 0.2);
    // Re-frame only when the width crosses the threshold, so the learner's zoom and tilt survive resizing.
    const watcher = new ResizeObserver(() => {
      const narrow = element.clientWidth < COMPACT_WIDTH;
      if (!element.clientWidth || narrow === compact) return;
      compact = narrow;
      stage.fit(compact ? WORKSHOP_BOX_COMPACT : WORKSHOP_BOX, VIEW, 0.2);
    });
    watcher.observe(element);
    world.current = { stage, shop };
    shown.current = null;
    onReady?.(true);
    return () => {
      stop.current();
      stop.current = () => {};
      watcher.disconnect();
      onReady?.(false);
      world.current = null;
      shown.current = null;
      shop.dispose();
      stage.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  const lastStep = (run: AutomatonRun | undefined) =>
    run ? Math.max(0, run.steps.length - 1) : 0;

  /** Shows the finished state of one word at once (no animation). */
  const showFinal = (index: number) => {
    const current = world.current;
    const run = runsRef.current[index];
    if (!current || !run) return;
    const { shop, stage } = current;
    shop.loadWord(run, defRef.current);
    for (let i = 1; i < run.steps.length; i++) shop.stepFrame(i)(1);
    shop.verdict(verdictOf(run, kind).state)(1);
    stage.render();
  };

  /** Stops on the first wrong word, so the sign never shows ✓ above a failed test. */
  const showFailure = () => {
    const index = runsRef.current.findIndex((run) => {
      const { state } = verdictOf(run, kind);
      return state === "wrong" || state === "stuck";
    });
    if (index < 0) return false;
    setSelected(index);
    setCursor({ word: index, step: lastStep(runsRef.current[index]) });
    showFinal(index);
    return true;
  };

  // Show a new result: play the words one after another.
  useEffect(() => {
    const current = world.current;
    if (!runs.length) {
      setCursor(null);
      setSelected(0);
    }
    const tapeText = typeof universe?.tape === "string" ? universe.tape : "";
    const head = typeof universe?.head === "number" ? universe.head : 0;
    if (!current) {
      if (runs.length) setCursor({ word: 0, step: lastStep(runs[0]) });
      return;
    }
    if (shown.current === universe) return;
    const firstTime = shown.current === null;
    shown.current = universe;
    const { stage, shop } = current;
    stop.current();
    if (program) {
      // One command moves the head; show the transition from the last shown head.
      if (state.steps === 0 || firstTime) {
        shop.reset(undefined);
        shop.showTape(tapeText, head + 1);
        if (state.steps > 0)
          shop.program(
            tapeText,
            head,
            universe?.verdict,
            universe?.emitted ?? [],
          )(1);
        stage.render();
        return;
      }
      let dead = false;
      let cancel = () => {};
      busyRef.current(true);
      let busy = true;
      const finish = () => {
        if (busy) {
          busy = false;
          busyRef.current(false);
        }
      };
      stop.current = () => {
        dead = true;
        cancel();
        finish();
      };
      cancel = animate(
        stage,
        320 / speedRef.current,
        shop.program(
          tapeText,
          head,
          universe?.verdict,
          universe?.emitted ?? [],
        ),
        () => {
          if (!dead) finish();
        },
      );
      return () => stop.current();
    }
    if (!runs.length) {
      shop.reset(defRef.current, startName);
      shop.showTape(tapeText, 0);
      stage.render();
      return;
    }
    if (firstTime && state.steps === 0) {
      if (!showFailure()) {
        setSelected(0);
        setCursor({ word: 0, step: lastStep(runs[0]) });
        showFinal(0);
      }
      return;
    }
    let dead = false;
    let cancel = () => {};
    let busy = true;
    busyRef.current(true);
    const finish = () => {
      if (busy) {
        busy = false;
        busyRef.current(false);
      }
    };
    stop.current = () => {
      dead = true;
      cancel();
      finish();
    };
    const playWord = (index: number) => {
      if (dead) return;
      if (index >= runs.length) {
        showFailure();
        finish();
        return;
      }
      const run = runs[index];
      const fast = index >= 2;
      const stepMs = (fast ? 150 : 380) / speedRef.current;
      setSelected(index);
      shop.loadWord(run, defRef.current);
      setCursor({ word: index, step: 0 });
      stage.render();
      const next = (i: number) => {
        if (dead) return;
        if (i >= run.steps.length) {
          const verdict = shop.verdict(verdictOf(run, kind).state);
          cancel = animate(
            stage,
            (fast ? 180 : 420) / speedRef.current,
            (t) => verdict(t),
            () => {
              if (dead) return;
              cancel = animate(
                stage,
                (fast ? 220 : 650) / speedRef.current,
                () => {},
                () => playWord(index + 1),
              );
            },
          );
          return;
        }
        setCursor({ word: index, step: i });
        cancel = animate(stage, stepMs, shop.stepFrame(i), () => {
          if (dead) return;
          next(i + 1);
        });
      };
      next(1);
    };
    setOwn(null);
    setTab((old) => (old === "own" ? old : "tests"));
    playWord(0);
    return () => stop.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task, universe, state.steps]);

  /** Plays one run on the machine (a click on a row, or an own word from the editor). */
  const replayRun = (
    run: AutomatonRun,
    def: AutomatonDef | undefined,
    word: number,
  ) => {
    const current = world.current;
    setSelected(word);
    setCursor({ word, step: 0 });
    if (!current) return;
    stop.current();
    let dead = false;
    let cancel = () => {};
    stop.current = () => {
      dead = true;
      cancel();
    };
    const { shop, stage } = current;
    shop.loadWord(run, def);
    stage.render();
    const next = (i: number) => {
      if (dead) return;
      if (i >= run.steps.length) {
        const state = word === -1 ? "plain" : verdictOf(run, kind).state;
        const verdict = shop.verdict(state);
        cancel = animate(stage, 420 / speedRef.current, (t) => verdict(t));
        return;
      }
      setCursor({ word, step: i });
      cancel = animate(stage, 380 / speedRef.current, shop.stepFrame(i), () => {
        if (dead) return;
        next(i + 1);
      });
    };
    next(1);
  };
  const replay = (index: number) => {
    const run = runsRef.current[index];
    if (!run) return;
    setOwn(null);
    replayRun(run, defRef.current, index);
  };
  const replayRef = useRef(replayRun);
  replayRef.current = replayRun;
  useEffect(
    () =>
      onPlay(({ run, def }) => {
        setOwn({ run, def });
        replayRef.current(run, def, -1);
      }),
    [],
  );

  const shownDef = selected === -1 && own ? own.def : definition;
  const nameOf = (id: string) =>
    shownDef?.states.find((s) => s.id === id)?.name ?? id;
  const run =
    selected === -1 && own
      ? own.run
      : runs[Math.min(Math.max(0, selected), Math.max(0, runs.length - 1))];
  const stepNow = run
    ? cursor && cursor.word === (selected === -1 ? -1 : selected)
      ? Math.min(cursor.step, run.steps.length - 1)
      : lastStep(run)
    : 0;
  const readAt = (index: number) =>
    run
      ? run.steps.slice(0, index + 1).filter((step) => step.symbol).length
      : 0;
  const verdicts: Verdict[] = useMemo(
    () => runs.map((item) => verdictOf(item, kind)),
    [runs, kind],
  );
  const passed = verdicts.filter((item) => item.state === "ok").length;
  const judged = verdicts.filter((item) => item.state !== "plain").length;
  const failing = runs
    .map((_, i) => i)
    .filter(
      (i) => verdicts[i].state === "wrong" || verdicts[i].state === "stuck",
    );
  const neutral = runs
    .map((_, i) => i)
    .filter((i) => verdicts[i].state === "plain")
    // Falsch beurteilte Probewörter zeigen die Grenze des Automaten: Sie stehen zuerst.
    .sort((a, b) => Number(runs[a].ok !== false) - Number(runs[b].ok !== false));
  const wrongProbe = neutral.find((i) => runs[i].extra && runs[i].ok === false);
  const good = runs.map((_, i) => i).filter((i) => verdicts[i].state === "ok");
  const listed = [...failing, ...neutral, ...(showPassed ? good : [])];

  // The graph in the editor highlights the state (and arrow) the machine is in.
  useEffect(() => {
    if (!run || program) return;
    const step = run.steps[stepNow];
    sendTrace({
      state: step?.state ?? null,
      previous: stepNow > 0 ? run.steps[stepNow - 1]?.state : null,
    });
  }, [run, stepNow, program]);
  useEffect(() => () => sendTrace({ state: null }), []);

  const label = grammar
    ? `Automatenwerkstatt: Grammatikaufgabe${runs.length ? `, ${runs.length} Wörter` : ""}`
    : `Automatenwerkstatt: ${kind === "dea" ? "endlicher Automat" : kind === "mealy" ? "Mealy-Automat" : "Kellerautomat"} mit ${definition?.states.length ?? 0} Zuständen, Eingabeband und Zustandstafel${runs.length ? `, ${runs.length} Testwörter` : ""}`;
  const read = readAt(stepNow);

  const row = (i: number) => {
    const item = runs[i];
    const verdict = verdicts[i];
    return (
      <tr
        key={`${i}:${item.word}`}
        className={`is-${verdict.state} ${i === selected ? "is-picked" : ""}`}
        onClick={() => replay(i)}
      >
        <td>
          <button
            type="button"
            className="automat-rowbtn"
            aria-pressed={i === selected}
            aria-label={`Wort ${item.word === "" ? "ε, das leere Wort" : item.word} noch einmal abspielen`}
            title="Noch einmal abspielen"
            onClick={(event) => {
              event.stopPropagation();
              replay(i);
            }}
          >
            <code title={item.word === "" ? "ε (leeres Wort)" : undefined}>
              {wordText(item.word)}
            </code>
          </button>
          {item.extra && (
            <small className="automat-extra">
              {item.ok === false ? "Probe: falsch" : "Probe"}
            </small>
          )}
        </td>
        <td>{verdict.expected !== "" ? said(verdict.expected) : "–"}</td>
        <td>
          {said(verdict.got)}
          {item.note && <small className="automat-note">{item.note}</small>}
        </td>
        <td className="automat-status">
          <span className="automat-glyph" aria-hidden="true">
            {GLYPH[verdict.state]}
          </span>
          <span className="automat-sr">
            {verdict.state === "ok"
              ? "richtig"
              : verdict.state === "wrong"
                ? "falsch"
                : verdict.state === "stuck"
                  ? "steckt fest"
                  : "nur zur Probe"}
          </span>
        </td>
      </tr>
    );
  };

  const stripEl = run && (
    <div
      className="automat-strip"
      ref={(element) => {
        if (element) element.scrollLeft = element.scrollWidth;
      }}
      role="group"
      aria-label="Ablauf in einer Zeile"
    >
      {run.steps.slice(0, stepNow + 1).map((step, i) => (
        <span key={i} className="automat-strip-item">
          {i > 0 && (
            <span className="automat-strip-arrow" aria-hidden="true">
              {grammar ? "⇒" : `–${step.symbol || "ε"}${step.output ? `/${step.output}` : ""}→`}
            </span>
          )}
          <span
            className={`automat-strip-state ${i === stepNow ? "is-now" : ""}`}
          >
            {nameOf(step.state)}
            {kind === "keller" && step.stack !== undefined
              ? ` [${step.stack === "" ? "leer" : step.stack}]`
              : ""}
          </span>
        </span>
      ))}
    </div>
  );

  const tabs: { id: "run" | "tests" | "own"; name: string }[] = program
    ? [{ id: "run", name: "Ablauf" }]
    : [
        { id: "run", name: "Ablauf" },
        {
          id: "tests",
          name: judged > 0 ? `Tests (${passed}/${judged})` : "Tests",
        },
        ...(grammar ? [] : [{ id: "own" as const, name: "Eigenes Wort" }]),
      ];
  const activeTab = program ? "run" : tab;

  const stepsTable = run && (
    <table className="automat-config">
      <thead>
        <tr>
          <th scope="col">{grammar ? "Satzform" : "Zustand"}</th>
          {!grammar && <th scope="col">gelesen</th>}
          {!grammar && <th scope="col">Rest</th>}
          {kind === "mealy" && <th scope="col">Ausgabe</th>}
          {kind === "keller" && <th scope="col">Keller</th>}
        </tr>
      </thead>
      <tbody>
        {run.steps.slice(0, stepNow + 1).map((step, i) => (
          <tr
            key={i}
            className={i === stepNow ? "is-now" : ""}
            aria-current={i === stepNow ? "step" : undefined}
          >
            <td>{nameOf(step.state)}</td>
            {!grammar && (
              <td>
                <code>{i === 0 ? "–" : step.symbol || "ε"}</code>
              </td>
            )}
            {!grammar && (
              <td>
                <code>{wordText(run.word.slice(readAt(i)))}</code>
              </td>
            )}
            {kind === "mealy" && <td>{step.output ?? ""}</td>}
            {kind === "keller" && (
              <td>
                {step.stack === undefined
                  ? ""
                  : step.stack === ""
                    ? "leer"
                    : step.stack}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="automat-view">
      <div className="automat-stage">
        <div
          ref={host}
          className="universe-canvas automat-3d"
          role="img"
          aria-label={label}
          hidden={noGl}
        />
        {run && !program && (!grammar || run.steps.length > 1) && (
          <span className="automat-tapelabel" aria-live="polite">
            {grammar
              ? `Schritt ${stepNow} von ${run.steps.length - 1}`
              : `Zeichen ${read} von ${run.word.length}`}
          </span>
        )}
      </div>
      <section className="automat-panel" aria-label="Ablauf und Tests">
        <div className="automat-tabs" role="tablist" aria-label="Ansicht">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`automat-tab-${item.id}`}
              aria-selected={activeTab === item.id}
              aria-controls="automat-tabpanel"
              className={activeTab === item.id ? "is-on" : ""}
              onClick={() => setTab(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div
          className="automat-tabpanel"
          id="automat-tabpanel"
          role="tabpanel"
          aria-labelledby={`automat-tab-${activeTab}`}
        >
          {activeTab === "run" &&
            (program ? (
              universe ? (
                <p className="automat-trace" aria-live="polite">
                  Band <b>{wordText(universe.tape ?? "")}</b>, Kopf bei Position{" "}
                  {universe.head ?? 0}
                  {universe.verdict && (
                    <>
                      {" "}
                      · Urteil:{" "}
                      <b>
                        {universe.verdict === "accept"
                          ? "akzeptiert"
                          : "abgelehnt"}
                      </b>
                    </>
                  )}
                  {(universe.emitted?.length ?? 0) > 0 && (
                    <>
                      {" "}
                      · Ausgabe: <b>{universe.emitted!.join(",")}</b>
                    </>
                  )}
                </p>
              ) : (
                <p className="automat-hint">Noch kein Befehl ausgeführt.</p>
              )
            ) : run ? (
              <>
                <div className="automat-runhead">
                  <span>
                    {selected === -1 ? "Eigenes Wort" : "Wort"}{" "}
                    <code>{wordText(run.word)}</code>
                  </span>
                  <button
                    type="button"
                    className="automat-more"
                    aria-expanded={showTable}
                    onClick={() => setShowTable((on) => !on)}
                  >
                    {showTable ? "Nur eine Zeile" : "Als Tabelle"}
                  </button>
                </div>
                {showTable ? (
                  <div className="automat-tablescroll">{stepsTable}</div>
                ) : (
                  stripEl
                )}
              </>
            ) : (
              <p className="automat-hint">
                Noch kein Wort gelesen. Wähle bei „Tests“ eine Zeile oder teste
                ein eigenes Wort.
              </p>
            ))}
          {activeTab === "tests" && (
            <>
              {(runs.length === 0 ? error : "") || counterexample ? (
                <p className="automat-error" role="alert">
                  {runs.length === 0 ? error : ""}
                  {counterexample &&
                    ` Gegenbeispiel: ${wordText(counterexample)}`}
                </p>
              ) : null}
              {runs.length === 0 ? (
                !error && (
                  <p className="automat-hint">
                    Starte den Automaten, dann erscheinen hier die Testwörter.
                  </p>
                )
              ) : (
                <>
                  <p className="automat-summary">
                    {judged > 0 ? (
                      <>
                        <b>
                          {passed} von {judged}
                        </b>{" "}
                        richtig{passed === judged ? " ✓" : ""}
                      </>
                    ) : (
                      <b>{runs.length} Läufe</b>
                    )}
                    {wrongProbe !== undefined && (
                      <span className="automat-probe">
                        Probewort <code>{wordText(runs[wrongProbe].word)}</code>{" "}
                        falsch beurteilt
                      </span>
                    )}
                  </p>
                  {listed.length > 0 && (
                    <table className="automat-testtable">
                      <thead>
                        <tr>
                          <th scope="col">Wort</th>
                          <th scope="col">erwartet</th>
                          <th scope="col">
                            {grammar === "ableiten"
                              ? "Ableitung"
                              : grammar
                                ? "dein Urteil"
                                : "erhalten"}
                          </th>
                          <th scope="col">
                            <span className="automat-sr">Ergebnis</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>{listed.map(row)}</tbody>
                    </table>
                  )}
                  {good.length > 0 && (
                    <button
                      type="button"
                      className="automat-more"
                      aria-expanded={showPassed}
                      onClick={() => setShowPassed((on) => !on)}
                    >
                      {showPassed
                        ? "Richtige ausblenden"
                        : failing.length || neutral.length
                          ? `${good.length} weitere richtig: zeigen`
                          : `Alle ${good.length} zeigen`}
                    </button>
                  )}
                </>
              )}
            </>
          )}
          <div hidden={activeTab !== "own"} className="automat-ownwrap">
            <AutomatTester
              def={liveDef ?? definition ?? null}
              setup={setup}
              rawSetup={task.universeSetup}
              legend={labels}
              story={story}
              onAnnounce={setAnnounce}
            />
            {own && selected === -1 && stripEl}
          </div>
        </div>
        <p className="automat-sr" role="status" aria-live="polite">
          {announce}
        </p>
      </section>
    </div>
  );
}
