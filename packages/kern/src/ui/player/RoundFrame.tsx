// Rahmen einer Aufgaben-Runde (fachunabhängig): Kopfband mit Punkten und Stufenwahl, die Ansicht der Aufgabe (registrierte
// Ansicht der Übungsart), der Bereich unten (Weiter, Vorschlag „schwerer/leichter“, „Ähnliche probieren“, Tastenfeld der Ansicht),
// Zwischenkarten einer Aufgabenserie, Pausieren/Fortsetzen (PlayerSnapshot v2) und Aufhören.
// Wie viele Versuche eine Aufgabe hat, entscheidet die Ansicht selbst (ExerciseViewProps.onResult).
import { beiSichern } from "../../leerlauf/leerlauf-kern.mjs";
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode, type RefObject } from "react";
import { Check, ChevronRight, Info, X } from "lucide-react";
import { ConfirmDialog, Dialog } from "../common";
import { ErrorBoundary, setErrorContext } from "../ErrorBoundary";
import { LevelPop } from "../kit/LevelPop";
import { ReportButton } from "../kit/ReportButton";
import { TwinOffer } from "../kit/TwinOffer";
import "../playerhead.css";
import { createDockStore, useDockLayout, useDockSpec, type DockStore } from "./dockStore";
import { ExerciseBody } from "./registry";
import { PlayerChallenge } from "../challenge/PlayerChallenge";
import { frameSlots } from "./slots";
import {
  partLetter,
  type Adjustment, type DockSpec, type ExerciseHost, type ExerciseMistake, type FrameLog, type Level, type LevelSuggestion,
  type Outcome, type PausePos, type PlayerSnapshot, type RoundCard, type RoundMistake, type RoundPause, type RoundRecord,
  type RoundSource, type SeriesPart, type Task,
} from "./types";

const SUGGESTION_TEXT: Record<"easier" | "harder", { question: string; yes: string; no: string }> = {
  harder: { question: "Läuft gut. Möchtest du schwerere?", yes: "Ja, schwerer", no: "Nein, so weiter" },
  easier: { question: "Möchtest du ein paar leichtere Aufgaben?", yes: "Ja, leichter", no: "Nein, so weiter" },
};

export interface RoundFrameProps {
  source: RoundSource;
  /** Runde pausierbar (angemeldete Kinder): automatisch sichern, fortsetzen, „Später weitermachen“ */
  pause?: RoundPause;
  /** eigener Inhalt des Kopfbands statt Punkte und Stufen-Chip („Ausprobieren“: Titel, Stufe, Neue Aufgabe) */
  top?: ReactNode;
  /** Streifen über der Aufgabe (z. B. Punkteleiste „Ziel sicher“); wird bei jedem Rendern des Rahmens neu aufgerufen, also nach jeder Aufgabe */
  aboveTask?: () => ReactNode;
  /** Hauptknopf nach der letzten Aufgabe (sonst „Ergebnis ansehen“) */
  endLabel?: string;
  /** × bzw. Esc schließen ohne Rückfrage, solange in der laufenden Aufgabe nichts getan ist bzw. sie fertig ist */
  quietQuit?: boolean;
  /** ohne „Aufgabe melden“ */
  noReport?: boolean;
  title: string;
  /** Woher die Runde kommt („Hausaufgabe“, „Übungsplan“) – steht in der Kopfzeile vor „Aufgabe 1 von 6“ */
  context?: string;
  onQuit: () => void;
  onFinish: (record: RoundRecord) => void;
  /** Protokoll je fertiger (gezählter) Aufgabe */
  onLog?: (entry: FrameLog) => void;
  /** Zwischenkarten vor der Aufgabe mit diesem Index (erscheinen über der Aufgabe, „Los geht’s“ schließt sie) */
  cards?: (index: number) => readonly RoundCard[] | null;
  /** Teile einer Aufgabenserie (aus den Zwischenüberschriften) */
  parts?: readonly SeriesPart[];
  /** „Mit Tipp“: der Tipp steht bei jeder Aufgabe gleich offen */
  autoHint?: boolean;
  /** Stufe von der Lehrkraft festgelegt (Chip gesperrt, mit kurzem Grund) */
  levelLocked?: boolean;
  /** Knopf „So geht’s“ (Beispiel vor dem Lösen) erlaubt – die Ansicht zeigt ihn, wenn sie Beispiele kann */
  examples?: boolean;
  /**
   * Rätsel: die Runde ist eine einzige Aufgabe. Nach dem Ergebnis ist sie gleich zu Ende (onFinish), das Brett bleibt stehen, und unten
   * steht `ende`. Keine Punkte, keine Vorschläge, keine ähnliche Aufgabe; eine andere Stufe startet sofort ein neues Rätsel (onStufe).
   */
  raetsel?: { ende?: ReactNode; onStufe?: (level: Level) => void };
  /** Enter schließt die Zwischenkarte, Esc fragt „Aufhören?“ (Ansichten mit eigener Tastensteuerung) */
  cardKeys?: boolean;
}

/** Eine Runde; ein Darstellungsfehler in einer Aufgabe zeigt eine Meldung statt einer weißen Seite (und wird gemeldet). */
export function PracticeRound(props: RoundFrameProps) {
  return (
    <ErrorBoundary
      where="aufgabe"
      fallback={() => (
        <main className="page narrow crash">
          <h1>Diese Aufgabe lässt sich gerade nicht anzeigen.</h1>
          <p className="muted">Der Fehler wurde gemeldet. Beende die Runde und starte neu, dann kommt eine andere Aufgabe.</p>
          <p className="crash-actions">
            <button type="button" className="button primary big" onClick={props.pause ? props.pause.onDiscard : props.onQuit}>Runde beenden</button>
          </p>
        </main>
      )}
    >
      <RoundFrameInner {...props} />
    </ErrorBoundary>
  );
}

type Current = { task: Task; adjustment: Adjustment; index: number; twin?: boolean };

/** Fehlerart einer Aufgabe in die Runde eintragen: je Aufgabe jede Art einmal; selbst verbessert, wenn sie im 2. Versuch gelang */
function collectMistakes(target: Map<string, RoundMistake>, outcome: Outcome, found: readonly ExerciseMistake[] | undefined) {
  for (const mistake of found ?? []) {
    const code = mistake.code.trim().slice(0, 60);
    if (!code) continue;
    const entry = target.get(code) ?? { code, tag: (mistake.tag || code).slice(0, 60), n: 0, fixed: 0, ...(mistake.rule ? { rule: mistake.rule } : {}) };
    entry.n += 1;
    if (mistake.fixed ?? outcome === "second") entry.fixed += 1;
    if (!entry.rule && mistake.rule) entry.rule = mistake.rule;
    target.set(code, entry);
  }
}

/** Text im Pause-Dialog: „Gespeichert“ erst, wenn der Server den Stand bestätigt hat */
function PauseSavedText({ pause, gone, next, step = 0, raetsel = false }: { pause: RoundPause; gone: boolean; next: number; raetsel?: boolean; /** Schritt (1-basiert), wenn mitten in einer Aufgabe; sonst 0 */ step?: number }) {
  const [, bump] = useState(0);
  useEffect(() => pause.watchSaved?.(() => bump((n) => n + 1)), [pause]);
  const saved = pause.isSaved ? pause.isSaved() : true;
  if (gone) return <p className="dialog-text">Diese Übung ist gerade nicht verfügbar. Die Runde lässt sich später nicht fortsetzen.</p>;
  return (
    <p className="dialog-text" role="status">
      {saved && raetsel ? "Gespeichert. Nächstes Mal steht dein Versuch wieder da." : saved ? <>Gespeichert. Nächstes Mal geht’s bei Aufgabe {next}{step > 0 ? `, Schritt ${step}` : ""} weiter.</> : "Wird gespeichert, sobald wieder Verbindung besteht."}
    </p>
  );
}

/** Der Bereich unten: Tastenfeld der Ansicht, Statuszeile, Hauptknopf – liest den Speicher selbst, der Rahmen bleibt beim Tippen ruhig */
function Dock({ ende, store, task, result, suggestion, canTwin, nextLabel, primaryRef, keepRef, onAdvance, onNext, onTwin, onAccept, onProceed }: {
  /** Rätsel zu Ende: Angebote statt Statuszeile und Hauptknopf */
  ende?: ReactNode;
  store: DockStore;
  task: Task;
  result: { outcome: Outcome; log?: unknown } | null;
  suggestion: LevelSuggestion;
  canTwin: boolean;
  nextLabel: string;
  primaryRef: RefObject<HTMLButtonElement | null>;
  keepRef: RefObject<HTMLButtonElement | null>;
  onAdvance: () => void;
  onNext: () => void;
  onTwin: () => void;
  onAccept: () => void;
  onProceed: () => void;
}) {
  const spec = useDockSpec(store);
  const asking = result !== null && suggestion !== null;
  if (ende) return <aside className="player-dock" aria-label="Weiter"><div className="dock-bar">{ende}</div></aside>;
  const waiting = spec ? !!spec.waiting : !result && task.kind === "kodier";
  let action: ReactNode;
  if (asking && suggestion) {
    action = (
      <div className="dock-suggest" role="group" aria-label="Stufe wechseln?">
        <p className="suggest-question">{(suggestion.text ?? SUGGESTION_TEXT[suggestion.direction]).question}</p>
        <div className="suggest-actions">
          <button type="button" className="button secondary suggest-yes" onClick={onAccept} data-keep-enter>
            {(suggestion.text ?? SUGGESTION_TEXT[suggestion.direction]).yes}
          </button>
          <button ref={keepRef} type="button" className="button primary suggest-no" onClick={onProceed}>
            {(suggestion.text ?? SUGGESTION_TEXT[suggestion.direction]).no}
          </button>
        </div>
      </div>
    );
  } else if (result && canTwin) {
    action = <TwinOffer nextLabel={nextLabel} onNext={onNext} onTwin={onTwin} twinRef={primaryRef} />;
  } else if (!result && spec && spec.primary !== undefined) {
    const primary = spec.primary;
    action = primary ? (
      <button ref={primary.ref} type="button" className="button primary big check-button" onClick={primary.onClick} aria-disabled={primary.ariaDisabled || undefined}>{primary.label}</button>
    ) : null;
  } else {
    action = (
      <button ref={primaryRef} type="button" className="button primary big check-button" onClick={onAdvance} aria-disabled={!result || undefined} disabled={!result}>
        {nextLabel}
      </button>
    );
  }
  return (
    <aside className="player-dock" aria-label={spec?.ariaLabel ?? "Weiter"} data-wartet={waiting ? "" : undefined}>
      {spec?.pad}
      <div className={"dock-bar" + (asking ? " asking" : "")}>
        {spec?.status ?? <div className="dock-status" role="status" aria-live="polite" />}
        {action}
      </div>
    </aside>
  );
}

function RoundFrameInner({ source, title, context, onQuit, onFinish, onLog, cards, parts, autoHint = false, levelLocked = false, top, aboveTask, endLabel, quietQuit = false, pause, noReport = false, examples = false, cardKeys = false, raetsel }: RoundFrameProps) {
  const slots = frameSlots();
  slots.useWatchBlocks?.();
  /** fortgesetzte Runde: Stand beim Pausieren (nur beim ersten Rendern gelesen) */
  const resumed = pause?.resume ?? null;
  const [current, setCurrent] = useState<Current>(() => resumed?.current ?? source.next()!);
  const [cardsSeen, setCardsSeen] = useState(() => resumed?.cardsSeen ?? -1);
  const pendingCards = cardsSeen !== current.index && !current.twin ? cards?.(current.index) ?? null : null;
  const showCards = !!pendingCards && pendingCards.length > 0;
  const cardButtonRef = useRef<HTMLButtonElement>(null);
  const task = current.task;
  const blockLevels = slots.blockLevels(task.blockId);
  const blockGone = !blockLevels;
  useEffect(() => { setErrorContext({ blockId: task.blockId, level: task.level, key: task.key, index: current.index, task: JSON.stringify(task).slice(0, 6000) }); }, [task, current.index]);
  const taskKey = current.index + ":" + task.key;
  /** Ergebnis der laufenden Aufgabe (null = offen) */
  const [result, setResult] = useState<{ outcome: Outcome; log?: unknown } | null>(() => resumed?.result ?? null);
  /** Entwurf der Ansicht (zum Pausieren) und Zeichen „es wurde etwas getan“ */
  const draftRef = useRef<unknown>(null);
  const [acted, setActed] = useState(false);
  /** die Ansicht hat schon etwas getan, ohne dass es als „angefasst“ zum Pausieren zählt (Eingaben) / schon geprüft */
  const [begun, setBegun] = useState(false);
  const [checked, setChecked] = useState(false);
  /** letzter Zustand der Ansicht der laufenden Aufgabe und ihre Stelle */
  const viewRef = useRef<{ state: unknown; pos: { step: number; tries: number } } | null>(resumed?.view ?? null);
  const [viewTick, setViewTick] = useState(0);
  /** die Aufgabe, bei der die Runde fortgesetzt wurde: bekommt den gesicherten Entwurf und Zustand */
  const resumedKey = useRef<string | null>(resumed ? resumed.current.index + ":" + resumed.current.task.key : null);
  const recordedRef = useRef<string | null>(resumed?.recorded ?? null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [locked, setLocked] = useState(false);
  const [reporting, setReporting] = useState<unknown>(null);
  const reportRead = useRef<(() => unknown) | null>(null);
  const [suggestion, setSuggestion] = useState<LevelSuggestion>(null);
  const pendingEasier = useRef<LevelSuggestion>(resumed?.pendingEasier ?? null);
  const suggested = useRef(resumed?.suggested ?? { harder: false, easier: false });
  const keepRef = useRef<HTMLButtonElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const [pendingLevel, setPendingLevel] = useState<Level | null>(() => resumed?.pendingLevel ?? null);
  const [levelNote, setLevelNote] = useState(false);
  const [marks, setMarks] = useState<{ outcomes: Outcome[]; twins: Record<number, Outcome> }>(() => ({ outcomes: resumed?.marks.outcomes ?? [], twins: resumed?.marks.twins ?? {} }));
  const recordRef = useRef<{ outcomes: Outcome[]; levels: Level[]; twins: Outcome[]; mistakes: Map<string, RoundMistake>; fixedSteps: number }>(null!);
  if (!recordRef.current) {
    const saved = resumed?.record;
    recordRef.current = saved
      ? { outcomes: [...saved.outcomes], levels: [...saved.levels], twins: [...(saved.twins ?? [])], mistakes: new Map(saved.mistakes.map((item) => [item.code, { ...item }])), fixedSteps: saved.fixedSteps ?? 0 }
      : { outcomes: [], levels: [], twins: [], mistakes: new Map(), fixedSteps: 0 };
  }
  const logRef = useRef<{ key: string; log?: unknown }>(resumed ? { key: resumed.log.key, log: resumed.log.log ?? resumed.result?.log } : { key: "" });
  // Runde ohne feste Länge: letzte Aufgabe ist die, nach der die Quelle fertig meldet (Ziel erreicht oder Obergrenze)
  const isLastTask = current.index >= source.count - 1 || (!!source.openEnd && !!source.finished);
  const touched = !!resumed || current.index > 0 || !!current.twin || result !== null || acted || checked || marks.outcomes.length > 0;
  const canTwin = !raetsel && !current.twin && !!source.twin && recordRef.current.twins.length < 2 && result?.outcome === "failed";

  // Speicher für den Bereich unten, Platz im Kopfband und in der Fußzeile (Elemente, in die die Ansicht zeichnen darf)
  const dock = useMemo(() => createDockStore(), []);
  const layout = useDockLayout(dock);
  const [headerEl, setHeaderEl] = useState<HTMLElement | null>(null);
  const [footEl, setFootEl] = useState<HTMLElement | null>(null);

  /** Die Ansicht meldet das Ergebnis der Aufgabe (genau einmal je Aufgabe) */
  const onResult = (outcome: Outcome, log?: unknown, found?: ExerciseMistake[], extra?: { fixedSteps?: number }) => {
    if (recordedRef.current === taskKey) return;
    recordedRef.current = taskKey;
    logRef.current = { key: taskKey, log };
    const record = recordRef.current;
    if (current.twin) {
      record.twins.push(outcome);
      setMarks((value) => ({ ...value, twins: { ...value.twins, [current.index]: outcome } }));
    } else {
      onLog?.({ task, outcome, ...(log !== undefined ? { log } : {}) });
      record.outcomes.push(outcome);
      record.levels.push(task.level);
      collectMistakes(record.mistakes, outcome, found);
      if (outcome === "failed") record.fixedSteps += extra?.fixedSteps ?? 0;
      setMarks((value) => ({ ...value, outcomes: [...value.outcomes, outcome] }));
      const proposal = source.record(outcome);
      if (proposal && source.setLevel && !raetsel) {
        // eigene Frage der Quelle (z. B. „Weiter auf mittel?“): die Quelle sorgt selbst dafür, dass sie nicht zu oft kommt
        if (proposal.text) setSuggestion(proposal);
        else if (!suggested.current[proposal.direction]) {
          if (proposal.direction === "harder") { suggested.current.harder = true; setSuggestion(proposal); }
          else pendingEasier.current = proposal;
        }
      }
    }
    setResult({ outcome, log });
  };

  function showTask(upcoming: Current) {
    setCurrent(upcoming);
    setResult(null);
    setActed(false);
    setBegun(false);
    setChecked(false);
    viewRef.current = null;
    draftRef.current = null;
    reportRead.current = null;
    setLevelNote(upcoming.adjustment !== null);
  }

  function finish() {
    const record = recordRef.current;
    onFinish({
      outcomes: [...record.outcomes],
      levels: [...record.levels],
      twins: [...record.twins],
      mistakes: [...record.mistakes.values()].sort((a, b) => b.n - a.n),
      fixedSteps: record.fixedSteps,
    });
  }

  /** weiter zur nächsten Aufgabe (gewählte Stufe gilt ab jetzt) */
  function proceed() {
    setSuggestion(null);
    if (pendingLevel !== null) { source.setLevel?.(pendingLevel); setPendingLevel(null); }
    const upcoming = source.next();
    if (!upcoming) { finish(); return; }
    showTask(upcoming);
  }

  function nextTask() {
    // „leichter?“ erst jetzt – nach der Aufgabe (bzw. dem Lösungsweg), als eigene Frage
    const easier = pendingEasier.current;
    pendingEasier.current = null;
    if (easier && !suggestion && !suggested.current.easier && current.index < source.count - 1) {
      suggested.current.easier = true;
      setSuggestion(easier);
      return;
    }
    proceed();
  }

  /** Vorschlag angenommen: ab jetzt die andere Stufe */
  function acceptSuggestion() {
    if (!suggestion) return;
    setPendingLevel(null);
    source.setLevel?.(suggestion.level);
    setSuggestion(null);
    const upcoming = source.next();
    if (!upcoming) { finish(); return; }
    showTask(upcoming);
  }

  /** ähnliche Aufgabe (zählt nicht) */
  function startTwin() {
    const twin = source.twin?.(task.level, task.blockId);
    if (!twin) { nextTask(); return; }
    showTask({ task: twin, adjustment: null, index: current.index, twin: true });
  }

  /** Weiter-Knopf: bei offenem Vorschlag = neutrale Antwort „so weiter“, bei nicht geschaffter Aufgabe ggf. die ähnliche */
  const advance = () => {
    if (!result) return;
    if (suggestion) { proceed(); return; }
    if (canTwin) { startTwin(); return; }
    nextTask();
  };

  /** Vor der Frage „Bist du noch da?“ gesichert, obwohl noch nichts geprüft war: Wer dann doch weitermacht und aufhört, soll keine Runde zum Fortsetzen vorfinden */
  const nurGesichert = useRef(false);
  const quitUnchecked = () => { if (pause && nurGesichert.current) pause.onDiscard(); else onQuit(); };
  /** Aufhören: mit Rückfrage – bei quietQuit nur, wenn die laufende Aufgabe begonnen und nicht fertig ist */
  const requestQuit = () => {
    if (raetsel && result) { onQuit(); return; }
    const did = acted || begun;
    const begunNow = result === null && did;
    if (pause && !touched) { if (did) setConfirmQuit(true); else quitUnchecked(); return; }
    if (quietQuit && !begunNow) onQuit();
    else setConfirmQuit(true);
  };

  // Pausieren: der ganze Stand nach jeder Änderung an der Stelle (Ergebnis, Aufgabe, Vorschlag, Stufe, Schritt der Ansicht) – die
  // gezeigte Aufgabe selbst ist dabei, sie wird beim Fortsetzen nie neu gewürfelt. Der Entwurf der Ansicht läuft zwischendurch separat.
  const snapshotRef = useRef<() => { snapshot: PlayerSnapshot; pos: PausePos; draft: unknown }>(null!);
  snapshotRef.current = () => {
    const record = recordRef.current;
    const view = viewRef.current;
    return {
      snapshot: {
        v: 2,
        current,
        cardsSeen, result,
        marks: { outcomes: marks.outcomes, ...(Object.keys(marks.twins).length ? { twins: marks.twins } : {}) },
        record: {
          outcomes: [...record.outcomes], levels: [...record.levels], mistakes: [...record.mistakes.values()],
          ...(record.twins.length ? { twins: [...record.twins] } : {}), ...(record.fixedSteps ? { fixedSteps: record.fixedSteps } : {}),
        },
        suggested: { ...suggested.current }, suggestion, pendingEasier: pendingEasier.current, pendingLevel, recorded: recordedRef.current, log: { key: logRef.current.key },
        ...(view ? { view: { state: view.state, pos: { ...view.pos } } } : {}),
      },
      pos: { index: current.index, phase: (current.twin ? 2 : 0) + (result ? 1 : 0), key: task.key, step: view?.pos.step ?? 0, tries: view?.pos.tries ?? 0 },
      draft: result ? null : draftRef.current,
    };
  };
  const pauseKey = [taskKey, current.twin ? "t" : "", marks.outcomes.length, Object.keys(marks.twins).length, result?.outcome ?? "", suggestion?.direction ?? "", pendingLevel ?? "", cardsSeen, viewTick].join("|");
  useEffect(() => {
    if (!pause) return;
    pause.begin();
    return pause.watchStale(() => setLocked(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!pause || !touched) return;
    const { snapshot, pos } = snapshotRef.current();
    pause.save(snapshot, pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pauseKey, touched]);
  // Rätsel: mit dem Ergebnis ist die Runde zu Ende (nach dem Sichern oben, sonst käme der Stand nach dem Ende)
  const beendet = useRef(false);
  useEffect(() => {
    if (!raetsel || !result || beendet.current) return;
    beendet.current = true;
    finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);
  /** Rätsel: gewählte andere Stufe, solange nachgefragt wird (das jetzige Rätsel ist schon angefangen) */
  const [stufenfrage, setStufenfrage] = useState<Level | null>(null);
  const touchedRef = useRef(touched);
  touchedRef.current = touched;
  const draftTimer = useRef<number>(0);
  const onDraft = (draft: unknown) => {
    draftRef.current = draft;
    if (!pause) return;
    if (draftTimer.current) window.clearTimeout(draftTimer.current);
    draftTimer.current = window.setTimeout(() => { const { pos, draft: value } = snapshotRef.current(); if (value != null) pause.draftInputs(value, pos, false); }, 2500);
  };
  useEffect(() => {
    if (!pause) return;
    // Safari entlädt Tabs im Hintergrund: beim Verstecken/Verlassen den Entwurf der laufenden Aufgabe sichern
    const away = (event?: Event) => {
      if (event?.type === "visibilitychange" && document.visibilityState !== "hidden") return;
      const { pos, draft } = snapshotRef.current();
      if (touchedRef.current && draft != null) pause.draftInputs(draft, pos, true);
    };
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", away);
    // Kurz vor dem Abmelden durch Inaktivität auch Eingaben der ersten Aufgabe, die noch nie geprüft wurde (sonst gäbe es dafür keine gesicherte Runde).
    // Erst nach den anderen Hörern: Die Ansicht meldet ihre Eingaben auf dasselbe Ereignis hin (onDraft).
    const sichern = async () => {
      await Promise.resolve();
      const { snapshot, pos, draft } = snapshotRef.current();
      if (draft != null) {
        if (!touchedRef.current) { pause.save(snapshot, pos); nurGesichert.current = true; }
        pause.draftInputs(draft, pos, false);
      }
      await pause.gesendet?.();
    };
    const abbestellen = beiSichern(sichern);
    return () => { document.removeEventListener("visibilitychange", away); window.removeEventListener("pagehide", away); abbestellen(); away(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (result) (suggestion ? keepRef : primaryRef).current?.focus({ preventScroll: true });
  }, [result, suggestion]);

  // Ansichten mit eigener Tastensteuerung: Zwischenkarte per Enter schließen, Esc fragt „Aufhören?“
  const cardKeyRef = useRef<(event: KeyboardEvent) => void>(() => {});
  cardKeyRef.current = (event) => {
    if (!cardKeys || !showCards || confirmQuit || confirmDelete || locked || reporting || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Enter") { event.preventDefault(); setCardsSeen(current.index); }
    else if (event.key === "Escape") window.setTimeout(requestQuit, 0);
  };
  useEffect(() => {
    if (!cardKeys) return;
    const listener = (event: KeyboardEvent) => cardKeyRef.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [cardKeys]);

  // Teile einer Aufgabenserie: Punkte und „B · 2 / 4“ je Teil
  const partIndex = parts?.length ? parts.reduce((found, part, index) => (part.at <= current.index ? index : found), 0) : -1;
  const part = partIndex >= 0 ? parts![partIndex] : null;
  const dotFrom = part ? part.at : 0;
  const dotCount = part ? part.count : source.count;
  const dotClass = (index: number) => {
    const outcome = marks.outcomes[index];
    if (outcome) return " " + outcome;
    return index === current.index ? " current" : "";
  };
  const shownLevel = pendingLevel ?? task.level;
  const openEnd = !!source.openEnd;
  // Übungen mit nur einer Stufe zeigen keine Stufenwahl
  const hasLevel = (!!source.setLevel || levelLocked) && (blockLevels?.length ?? 3) > 1;
  const primaryLabel = isLastTask ? endLabel ?? "Ergebnis ansehen" : "Nächste Aufgabe";
  const isResumedTask = resumedKey.current === taskKey;
  /** fortgesetzt bei einer schon geschafften Aufgabe, deren Ansicht keinen Zustand kennt: nur lesend anzeigen */
  const alreadyDone = result !== null && isResumedTask && resumed?.view === undefined;
  const draft = isResumedTask ? pause?.draft : undefined;

  const praise = useRef(-1);
  const overlayRef = useRef(false);
  overlayRef.current = showCards || stufenfrage !== null || confirmQuit || confirmDelete || locked || !!reporting;
  const latest = useRef({ advance, requestQuit, skip: nextTask });
  latest.current = { advance, requestQuit, skip: nextTask };

  const host: ExerciseHost = useMemo(() => ({
    index: current.index,
    count: source.count,
    isLast: isLastTask,
    level: task.level,
    twin: !!current.twin,
    examples,
    resumedResult: isResumedTask ? resumed?.result ?? null : null,
    askedKeys: source.askedKeys ? () => source.askedKeys!() : undefined,
    setDock: (spec: DockSpec | null) => dock.set(spec),
    headerSlot: headerEl,
    footSlot: footEl,
    praise,
    overlay: () => overlayRef.current,
    advance: () => latest.current.advance(),
    nextLabel: primaryLabel,
    skip: () => latest.current.skip(),
    requestQuit: () => latest.current.requestQuit(),
    setReportContext: (read) => { reportRead.current = read; },
    setBegun,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [current, source, isLastTask, examples, headerEl, footEl, dock, taskKey, primaryLabel]);

  const report = () => {
    const Report = slots.report;
    if (!Report) return;
    setReporting(Report.draft({
      task, title, taskNumber: current.index + 1, taskCount: source.count,
      result, draft: result ? undefined : draftRef.current ?? undefined, hintShown: autoHint, context: reportRead.current?.() ?? null,
    }));
  };
  const ReportDialog = slots.report?.Dialog as ComponentType<{ draft: unknown; onClose: () => void }> | undefined;

  return (
    <div className={"player" + (layout & 1 ? " with-pad" : "") + (layout & 2 ? " pad-floating" : "")}>
      <header className="player-top">
        <button type="button" className="icon-button quit-button" onClick={requestQuit} aria-label="Aufhören" data-keep-enter>
          <X size={26} aria-hidden="true" />
        </button>
        {top ?? (<>
        {raetsel ? (
          <div className="player-progress">
            <span className="progress-text">{context && <><span>{context}</span><span className="sep"> · </span></>}<span>Rätsel</span></span>
            <span className="progress-title" title={title}><slots.Text text={title} />{slots.TitleSuffix && <slots.TitleSuffix task={task} />}</span>
          </div>
        ) : <div className="player-progress" title={openEnd ? `Aufgabe ${current.index + 1}, höchstens ${source.count}` : `Aufgabe ${current.index - dotFrom + 1} von ${dotCount}`} aria-label={openEnd ? `Aufgabe ${current.index + 1}, höchstens ${source.count}` : `Aufgabe ${current.index - dotFrom + 1} von ${dotCount}${part ? `, Teil ${partLetter(partIndex)}` : ""}`}>
          <div className="progress-dots" aria-hidden="true">
            {!openEnd && Array.from({ length: dotCount }, (_, offset) => {
              const index = dotFrom + offset;
              const twinDone = marks.twins[index] as Outcome | undefined;
              const twin = twinDone ?? (current.twin && current.index === index ? "open" : undefined);
              return (
                <span key={index} className="dot-slot">
                  <span className={"dot" + dotClass(index)} />
                  {twin && <span className={"dot twin" + (twin === "open" ? " current" : " " + twin)} />}
                </span>
              );
            })}
          </div>
          <span className="progress-text">{[context, part ? `Teil ${partLetter(partIndex)}` : null, openEnd ? `Aufgabe ${current.index + 1} · höchstens ${source.count}` : `Aufgabe ${current.index - dotFrom + 1} von ${dotCount}`].filter(Boolean).map((text, index) => <span key={index}>{index > 0 && <span className="sep"> · </span>}{text}</span>)}</span>
          <span className="progress-title" title={current.twin ? "Ähnliche Aufgabe (zählt nicht)" : title}>{current.twin ? "Ähnliche Aufgabe (zählt nicht)" : <slots.Text text={title} />}{slots.TitleSuffix && <slots.TitleSuffix task={task} />}</span>
        </div>}
        <div className="player-top-end">
        <span className="header-slot" style={{ display: "contents" }} ref={setHeaderEl} />
        {hasLevel ? (
          <LevelPop
            shownLabel={slots.levelLabel(shownLevel)}
            changed={!!(levelNote && current.adjustment)}
            locked={levelLocked}
            canChange={!(levelLocked || !source.setLevel || (raetsel && !raetsel.onStufe))}
            picker={(close) => (
              <slots.LevelSeg
                levels={blockLevels ?? [1, 2, 3]}
                value={shownLevel}
                onChange={(level) => { if (raetsel) { close(); if (level !== task.level) { if (!result && (acted || begun)) setStufenfrage(level); else raetsel.onStufe?.(level); } return; } setPendingLevel(level === task.level && !current.twin ? null : level); close(); }}
              />
            )}
          />
        ) : null}
        </div>
        </>)}
      </header>

      {aboveTask && <div className="round-above">{aboveTask()}</div>}
      {/* angemeldete Kinder (Runde pausierbar): zählt diese Übung gerade für eine Challenge? Ähnliche Aufgaben zählen nie */}
      {pause && <PlayerChallenge blockId={task.blockId} twin={!!current.twin} done={result && !alreadyDone && !current.twin ? { key: taskKey, outcome: result.outcome, level: task.level, steps: slots.stepCount?.(task) ?? 1 } : null} />}

      <div className="player-body">
        <main className="player-main">
          <ExerciseBody
            key={taskKey}
            task={task}
            mode={alreadyDone ? "review" : "play"}
            log={alreadyDone ? result?.log : undefined}
            draft={draft}
            autoHint={autoHint}
            onDraft={onDraft}
            onTouched={() => setActed(true)}
            onResult={onResult}
            host={host}
            viewState={isResumedTask ? resumed?.view?.state : undefined}
            onViewState={(state, pos, isChecked) => {
              viewRef.current = { state, pos };
              setChecked(isChecked);
              setViewTick((n) => n + 1);
            }}
          />
          <div className="task-foot" ref={setFootEl}>
            {!noReport && slots.report && <ReportButton onClick={report} />}
          </div>
        </main>

        <Dock
          ende={raetsel && result ? raetsel.ende : undefined}
          store={dock} task={task} result={result} suggestion={suggestion} canTwin={canTwin} nextLabel={primaryLabel}
          primaryRef={primaryRef} keepRef={keepRef}
          onAdvance={advance} onNext={nextTask} onTwin={startTwin} onAccept={acceptSuggestion} onProceed={proceed}
        />
      </div>

      {showCards && (
        <div className="round-cards" role="dialog" aria-modal="true" aria-labelledby="round-card-title">
          <div className="round-card">
            {part && partIndex > 0 && (() => {
              const previous = parts![partIndex - 1];
              const outcomes = marks.outcomes.slice(previous.at, previous.at + previous.count);
              const solved = outcomes.filter((outcome) => outcome !== "failed").length;
              return (
                <div className="part-done">
                  <p className="part-done-text"><Check size={18} strokeWidth={3} aria-hidden="true" /> Teil {partLetter(partIndex - 1)} geschafft · {solved} von {outcomes.length}</p>
                  <slots.RunStrip outcomes={outcomes} size={26} />
                </div>
              );
            })()}
            {part && parts!.length > 1 && (
              <div className="part-segments" aria-hidden="true">
                {parts!.map((_, index) => <i key={index} className={index < partIndex ? "done" : index === partIndex ? "now" : ""} />)}
              </div>
            )}
            {part && parts!.length > 1 && <p className="round-card-kicker">Teil {partLetter(partIndex)} von {parts!.length}</p>}
            {pendingCards!.map((card, index) => (
              card.kind === "head"
                ? <h1 key={index} id={index === 0 ? "round-card-title" : undefined} className="round-card-head"><slots.TeacherText text={card.text} /></h1>
                : (
                  <p key={index} id={index === 0 ? "round-card-title" : undefined} className="round-card-note">
                    <Info size={22} aria-hidden="true" /> <span><slots.TeacherText text={card.text} /></span>
                  </p>
                )
            ))}
            <p className="muted round-card-count">{part ? `${part.count} ${part.count === 1 ? "Aufgabe" : "Aufgaben"}` : current.index === 0 ? `${source.count} ${source.count === 1 ? "Aufgabe" : "Aufgaben"}` : `weiter mit Aufgabe ${current.index + 1} von ${source.count}`}</p>
            <button ref={cardButtonRef} type="button" className="button primary big" onClick={() => setCardsSeen(current.index)} autoFocus>
              Los geht’s <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {stufenfrage !== null && (
        <ConfirmDialog
          title="Neues Rätsel?" text="Dein Versuch geht dabei verloren." confirmLabel="Neues Rätsel" cancelLabel="Weiter knobeln" safeDefault
          onCancel={() => setStufenfrage(null)} onConfirm={() => { const level = stufenfrage; setStufenfrage(null); raetsel?.onStufe?.(level); }}
        />
      )}
      {reporting && ReportDialog ? <ReportDialog draft={reporting} onClose={() => setReporting(null)} /> : null}
      {confirmQuit && pause && touched && !confirmDelete && (
        <Dialog title="Aufhören?" onClose={() => setConfirmQuit(false)} className="pause-dialog">
          <PauseSavedText raetsel={!!raetsel} pause={pause} gone={blockGone} next={Math.min(source.count, marks.outcomes.length + 1)} step={(() => { const pos = snapshotRef.current().pos; return pos.phase === 0 && pos.index === marks.outcomes.length && pos.step > 0 ? pos.step + 1 : 0; })()} />
          <div className="pause-actions">
            <button type="button" className="button primary big" data-autofocus onClick={() => { setConfirmQuit(false); const { snapshot, pos } = snapshotRef.current(); pause.onPause(snapshot, pos); }}>{blockGone ? "Aufhören" : "Später weitermachen"}</button>
            <button type="button" className="button ghost" onClick={() => setConfirmQuit(false)}>Weiter üben</button>
          </div>
          <p className="pause-delete"><button type="button" className="link-button small" onClick={() => setConfirmDelete(true)}>Neu anfangen</button></p>
        </Dialog>
      )}
      {confirmDelete && pause && (
        <ConfirmDialog
          title="Neu anfangen?"
          text={<>{marks.outcomes.length === 0 ? "Du fängst dann neu an." : `${marks.outcomes.length} ${marks.outcomes.length === 1 ? "fertige Aufgabe wird" : "fertige Aufgaben werden"} nicht gespeichert.`}{pause.homework ? " Die Hausaufgabe bleibt offen." : ""}</>}
          cancelLabel="Weiterspielen"
          confirmLabel="Neu anfangen"
          safeDefault
          onCancel={() => setConfirmDelete(false)}
          onCancelButton={() => { setConfirmDelete(false); setConfirmQuit(false); }}
          onConfirm={() => { setConfirmDelete(false); setConfirmQuit(false); pause.onDiscard(); }}
        />
      )}
      {locked && (
        <div className="round-cards pause-locked" role="dialog" aria-modal="true" aria-labelledby="pause-locked-title">
          <div className="round-card">
            <h1 id="pause-locked-title" className="round-card-head">Diese Runde läuft in einem anderen Fenster weiter.</h1>
            <button type="button" className="button primary big" onClick={() => window.location.reload()} autoFocus>Hier weitermachen</button>
          </div>
        </div>
      )}
      {confirmQuit && (!pause || !touched) && (
        <ConfirmDialog
          title="Aufhören?"
          text={quietQuit || pause ? "Deine Eingaben in dieser Aufgabe werden nicht gespeichert." : "Diese Runde wird dann nicht gespeichert."}
          cancelLabel="Weiter üben"
          confirmLabel="Aufhören"
          safeDefault
          onCancel={() => setConfirmQuit(false)}
          onConfirm={() => { setConfirmQuit(false); if (pause) quitUnchecked(); else onQuit(); }}
        />
      )}
    </div>
  );
}
