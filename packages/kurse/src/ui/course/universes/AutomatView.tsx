import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AutomatonDef,
  AutomatonRun,
} from "../../../course/universes/automatTypes";
import type { UniverseViewProps } from "./UniverseView";
import { createStage, reducedMotion, type Stage } from "./stage3d";
import {
  WORKSHOP_BOX,
  WORKSHOP_VIEW,
  buildWorkshop,
  verdictOf,
  wordText,
  type Verdict,
  type Workshop,
} from "./automat3d";
import { parseValue, readSetup } from "./automatonModel";
import { latestDef, onDef, onPlay, sendTrace } from "./automatBus";
import { gegenbeispiel } from "./automatGegenbeispiel";
import AutomatTester from "./AutomatTester";
import "./automat.css";

/**
 * Automatenwerkstatt: die 3D-Werkstatt (automat3d.ts) füllt den ganzen Rahmen, darüber liegt unten ein Blatt Papier mit
 * Ablauf, Testwörtern und dem eigenen Wort. Die Kamera hält die Fläche des Blatts frei (`--w-unten`), die Szene bleibt also
 * immer ganz zu sehen. In niedrigen Rahmen (Handy) sind nur die Reiter zu sehen; Antippen klappt das Blatt auf.
 *
 * Der Weltzustand (`state.universe`) wird defensiv gelesen: `definition`, `runs`, `error`; ein Gegenbeispiel steht nur
 * in der Rückmeldung (automatGegenbeispiel.ts).
 */

interface AutomatWorld {
  definition?: AutomatonDef;
  runs?: AutomatonRun[];
  error?: unknown;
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
/** Niedriger oder schmaler: Das Blatt ist zugeklappt, damit die Werkstatt groß genug bleibt. */
const LOW = { width: 440, height: 400 };

export default function AutomatView({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const world = useRef<{ stage: Stage; shop: Workshop } | null>(null);
  const shown = useRef<unknown>(null);
  /** Runs that were played to the end (as JSON) */
  const played = useRef("");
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
  const [low, setLow] = useState(false);
  const [open, setOpen] = useState(false);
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
  const machine =
    typeof raw.machine === "string" ? raw.machine : machineInfo.name;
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
  /** Das Wort aus der Rückmeldung, wenn die Aufgabe noch nicht gelöst ist (muss kein Testwort sein). */
  const built = universe?.definition;
  const counter = useMemo(
    () =>
      state.status === "error" && state.error?.code === "goal" && built
        ? gegenbeispiel(task.universeSetup, built, state.error.message)
        : undefined,
    [state.status, state.error, built, task.universeSetup],
  );
  const startName = useMemo(() => {
    if (setup.grammar) return setup.grammar.start;
    const call = task.starter?.[0] as { args?: unknown[] } | undefined;
    const value = call?.args?.[0];
    const start = typeof value === "string" ? parseValue(value, setup).def : null;
    return start?.states.find((s) => s.id === start.start)?.name;
  }, [task, setup]);
  // Vor dem ersten Lauf zeigt die Tafel den Automaten, wie er gerade im Editor steht.
  const boardDef = definition ?? (program || grammar ? undefined : (liveDef ?? undefined));
  const defRef = useRef(boardDef);
  defRef.current = boardDef;
  const runsRef = useRef(runs);
  runsRef.current = runs;

  // Build the scene once per task; the effect below updates it.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const stage = createStage(element, {
      background: "#e9cfa4",
      rotate: "limited",
      randlos: true,
      view: WORKSHOP_VIEW,
    });
    if (!stage) {
      // Ohne WebGL bleibt das Blatt mit Ablauf und Tests: Starten geht trotzdem.
      setNoGl(true);
      onReady?.(true);
      return () => onReady?.(false);
    }
    setNoGl(false);
    const shop = buildWorkshop(stage, {
      machine,
      kind,
      alphabet: setup.alphabet,
      outputs: setup.outputs,
      stackAlphabet: setup.stackAlphabet,
      startStack: setup.startStack,
      labels: setup.labels,
    });
    shop.reset(program ? undefined : defRef.current, startName);
    stage.fit(WORKSHOP_BOX, WORKSHOP_VIEW, 0.12);
    world.current = { stage, shop };
    shown.current = null;
    onReady?.(true);
    return () => {
      stop.current();
      stop.current = () => {};
      onReady?.(false);
      world.current = null;
      shown.current = null;
      shop.dispose();
      stage.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Das Blatt unten und die Kamera teilen sich den Platz: Die Bühne erfährt die Höhe des Blatts als `--w-unten`.
  useEffect(() => {
    const [element, sheet] = [root.current, panel.current];
    if (!element || !sheet || typeof ResizeObserver === "undefined") return;
    let before = "";
    const measure = () => {
      const { clientWidth, clientHeight } = element;
      if (!clientHeight) return;
      const flat = clientHeight < LOW.height || clientWidth < LOW.width;
      setLow(flat);
      const tabs = sheet.firstElementChild as HTMLElement | null;
      const covered = `${(flat ? (tabs?.offsetHeight ?? 40) : sheet.offsetHeight) + 8}px`;
      if (covered === before) return;
      element.style.setProperty("--w-unten", (before = covered));
      window.dispatchEvent(new Event("weltrand"));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(sheet);
    measure();
    return () => observer.disconnect();
  }, []);

  const lastStep = (run: AutomatonRun | undefined) =>
    run ? Math.max(0, run.steps.length - 1) : 0;

  /** Words on the sign: what the machine said, below it what the task expected. */
  const showVerdict = (run: AutomatonRun, ms: number, plain = false) => {
    const { state, got, expected } = verdictOf(run, kind);
    const mealy = kind === "mealy" && state !== "stuck";
    const short = (word: string) =>
      word.length > 22 ? `${word.slice(0, 21)}…` : word;
    const big =
      mealy && !plain && state !== "plain"
        ? state === "ok"
          ? "Ausgabe stimmt"
          : "Ausgabe falsch"
        : short(said(got));
    const small =
      plain || expected === "" || state === "plain"
        ? run.extra
          ? "Probewort"
          : plain
            ? "eigenes Wort"
            : ""
        : state === "ok"
          ? mealy
            ? ""
            : "wie erwartet"
          : `erwartet: ${short(said(expected))}`;
    return world.current?.shop.verdict(
      plain && state !== "stuck" ? "plain" : state,
      big,
      small,
      ms,
    );
  };

  /** Shows the finished state of one word at once (no animation). */
  const showFinal = (index: number) => {
    const current = world.current;
    const run = runsRef.current[index];
    if (!current || !run) return;
    const { shop, stage } = current;
    shop.loadWord(run, defRef.current);
    for (let i = 1; i < run.steps.length; i++) void shop.step(i, 0);
    void showVerdict(run, 0);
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
      played.current = "";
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
    // The runner hands over an equal copy when it finishes: do not play the same words a second time.
    if (runs.length && !firstTime && played.current === JSON.stringify(runs))
      return;
    const { stage, shop } = current;
    stop.current();
    if (program) {
      // One command moves the head; show the transition from the last shown head.
      if (state.steps === 0 || firstTime) {
        shop.reset(undefined);
        shop.showTape(tapeText, head + 1);
        if (state.steps > 0)
          void shop.program(
            tapeText,
            head,
            universe?.verdict,
            universe?.emitted ?? [],
            0,
          );
        stage.render();
        return;
      }
      let busy = true;
      busyRef.current(true);
      const finish = () => {
        if (busy) {
          busy = false;
          busyRef.current(false);
        }
      };
      // Kein `halt`: Zettel und Maschine schwingen aus, auch wenn bei hohem Tempo schon der nächste Befehl kommt.
      stop.current = finish;
      void shop
        .program(
          tapeText,
          head,
          universe?.verdict,
          universe?.emitted ?? [],
          320 / speedRef.current,
        )
        .then(finish);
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
      shop.regie.halt();
      finish();
    };
    const play = async () => {
      // Reduzierte Bewegung: gleich das letzte Wort im Endstand
      const last = runs.length - 1;
      if (reducedMotion()) {
        setSelected(last);
        setCursor({ word: last, step: lastStep(runs[last]) });
        showFinal(last);
      } else for (const [index, run] of runs.entries()) {
        const fast = index >= 2;
        setSelected(index);
        shop.loadWord(run, defRef.current);
        setCursor({ word: index, step: 0 });
        for (let i = 1; i < run.steps.length; i++) {
          setCursor({ word: index, step: i });
          await shop.step(i, (fast ? 150 : 380) / speedRef.current);
          if (dead) return;
        }
        await showVerdict(run, (fast ? 180 : 420) / speedRef.current);
        if (dead) return;
        await shop.regie.fahre(
          (fast ? 220 : 650) / speedRef.current,
          () => {},
          { name: "pause" },
        );
        if (dead) return;
      }
      showFailure();
      played.current = JSON.stringify(runs);
      finish();
      settleRef.current();
    };
    setOwn(null);
    setTab((old) => (old === "own" ? old : "tests"));
    void play();
    return () => stop.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task, universe, state.steps]);

  /**
   * Schlussbild, sobald der Lauf gespielt ist UND die Prüfung ihr Ergebnis hat: Gefeiert wird nur eine gelöste Aufgabe. Sonst
   * steht das Wort aus der Rückmeldung auf dem Band, auch wenn alle Testwörter stimmen.
   */
  const settled = useRef("");
  const settle = () => {
    const key = runs.length ? JSON.stringify(runs) : "";
    if (!key) settled.current = "";
    if (program || !key || settled.current === key || (played.current !== key && !noGl)) return;
    if (state.status === "success") {
      settled.current = key;
      world.current?.shop.celebrate();
    } else if (counter && built) {
      settled.current = key;
      const index = runs.findIndex((run) => run.word === counter.word);
      if (index < 0) {
        setOwn({ run: counter, def: built });
        replayRun(counter, built, -1);
      } else {
        setSelected(index);
        setCursor({ word: index, step: lastStep(runs[index]) });
        showFinal(index);
      }
    }
  };
  const settleRef = useRef(settle);
  settleRef.current = settle;
  useEffect(() => settleRef.current(), [state.status, counter, runs, noGl]);

  useEffect(() => {
    const current = world.current;
    if (!current || definition || program || runs.length || selected === -1)
      return;
    current.shop.reset(boardDef, startName);
    current.stage.render();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardDef]);

  /** Plays one run on the machine (a click on a row, or an own word from the editor). */
  const replayRun = (
    run: AutomatonRun,
    def: AutomatonDef | undefined,
    word: number,
  ) => {
    const current = world.current;
    setSelected(word);
    setCursor({ word, step: current ? 0 : lastStep(run) });
    if (!current) return;
    stop.current();
    let dead = false;
    const { shop } = current;
    stop.current = () => {
      dead = true;
      shop.regie.halt();
    };
    shop.loadWord(run, def);
    void (async () => {
      for (let i = 1; i < run.steps.length; i++) {
        setCursor({ word, step: i });
        await shop.step(i, 380 / speedRef.current);
        if (dead) return;
      }
      await showVerdict(run, 420 / speedRef.current, word === -1 && run.ok === undefined);
    })();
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
  const listed = [...failing, ...neutral, ...(showPassed || noGl ? good : [])];

  // The graph in the editor highlights the state (and arrow) the machine is in.
  useEffect(() => {
    if (program) return;
    // Ohne Lauf (zurückgesetzt, neue Welt) erlischt auch der Graph.
    if (!run) return sendTrace({ state: null });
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
    <div
      ref={root}
      className={`automat-view w-voll ${noGl ? "is-flat" : ""} ${low ? "is-low" : ""}`}
    >
      <div
        ref={host}
        className="universe-canvas automat-3d"
        role="img"
        aria-label={label}
        hidden={noGl}
      />
      <section
        ref={panel}
        className="automat-panel"
        aria-label="Ablauf und Tests"
      >
        <div className="automat-tabrow">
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
                aria-expanded={low ? open && activeTab === item.id : undefined}
                onClick={() => {
                  setOpen(!(open && activeTab === item.id));
                  setTab(item.id);
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
          {run && !program && (!grammar || run.steps.length > 1) && (
            <span className="automat-tapelabel" aria-live="polite">
              <span className="automat-tapeword">
                {grammar ? "Schritt " : "Zeichen "}
              </span>
              {grammar
                ? `${stepNow} von ${run.steps.length - 1}`
                : `${read} von ${run.word.length}`}
            </span>
          )}
        </div>
        <div
          className="automat-tabpanel"
          hidden={low && !open && !noGl}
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
                    {selected !== -1 ? "Wort" : run.ok === false ? "Gegenbeispiel" : "Eigenes Wort"}{" "}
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
              {runs.length === 0 && error && (
                <p className="automat-error" role="alert">
                  {error}
                </p>
              )}
              {runs.length === 0 ? (
                !error && (
                  <p className="automat-hint">
                    Starte den Automaten, dann erscheinen hier die Testwörter.
                  </p>
                )
              ) : (
                <>
                  <div className="automat-results">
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
                  </div>
                  {counter && !runs.some((item) => item.word === counter.word) && (
                    <p className="automat-error">
                      Gegenbeispiel: <code>{wordText(counter.word)}</code>
                    </p>
                  )}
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
