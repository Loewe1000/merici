// Läuft ein Level: Welt vom Server holen, Entwurf laden und sichern, Programm lokal animiert ausführen, zum Prüfen
// abgeben, Rückmeldung/Tipps/Verständnisfrage. Ersetzt den Level-Teil des App.tsx-Monoliths aus Nutrotto; die Ansicht
// (TaskScreen) bekommt alles als Props. Die Prüfung gilt nur auf dem Server (POST /api/course/submit, Welt-Token).
import { beiSichern } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  createExecution,
  createState,
  validateProgram,
  type Evaluation,
  type Program,
  type WorldState,
  type Task,
} from "../../course/engine";
import { fromCode, toCode, type TextLanguage } from "../../course/code";
import type { BlockWorkspace } from "../../course/blockProgram";
import { getUniverse } from "../../course/universes";
import { SLOW_MOTION } from "../../course/slowMotion";
import { COMMAND_LANGUAGES, COMMAND_LANGUAGE_LABEL, getCommandLanguage, setCommandLanguage, translateNames, writeCommandLanguage, type CommandLanguage } from "../../course/commandNames";
import { useCommandLanguage } from "../../course/useCommandLanguage";
import { ApiError } from "@app/src/api";
import type { MenuEntry } from "./ds";
import type { BlockEditorHandle } from "./BlockEditor";
import type { TaskScreenProps } from "./TaskScreen";
import { courseApi, isRetryable, type SubmitResponse, type WorldRound } from "./courseApi";
import {
  DraftSaver,
  draftPayload,
  fitLanguage,
  forgetPending,
  fromServerDraft,
  newSubmissionKey,
  pickDraft,
  readLocalDraft,
  readPending,
  rememberPending,
  writeLocalDraft,
  type LocalDraft,
  type Mode,
} from "./draftStore";

export interface ConceptState {
  prompt: string;
  options: { id: string; label: string }[];
  answer: string | null;
  sending: boolean;
  result: { correct: boolean | null; explanation: string } | null;
}

export type Phase =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "locked"; message: string }
  | { kind: "ready" };

/** Was die Seite um den TaskScreen herum selbst liefert (Navigation, Kopfzeile). */
export type NavigationProps = "position" | "chapterTitle" | "pflicht" | "hasNext" | "chapterDone" | "onNext" | "onBack" | "onReport" | "backLabel";

export interface RunnerArgs {
  taskId: string;
  version: number;
  userId: string;
  /** Nach jeder geprüften Abgabe: Fortschritt und Freischaltung für die Seite */
  onResult: (response: SubmitResponse) => void;
}

export interface Runner {
  phase: Phase;
  task: Task | null;
  screen: Omit<TaskScreenProps, NavigationProps> | null;
  success: boolean;
  reload: () => void;
}

const store = () => {
  try { return window.localStorage; } catch { return undefined; }
};

/** Meldung der Engine → Text im Kopf der Rückmeldung (nur für Tests/Bausteine ausgelagert). */
export const lineOf = (activeId: string | undefined): number | null => (activeId?.startsWith("line:") ? Number(activeId.slice(5)) : null);

/** Zwei Programme gleich, ohne Block-Ids? (Blöcke ⇄ Text: ein Wechsel soll den Arbeitsbereich nur dann behalten.) */
export const normalizeProgram = (value: unknown): string =>
  JSON.stringify(value, (key, item) => (key === "id" || (key === "negate" && item === false) ? undefined : item));

export function useCourseRunner({ taskId, version, userId, onResult }: RunnerArgs): Runner {
  const names = useCommandLanguage();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [round, setRound] = useState<WorldRound | null>(null);
  const [worldLoading, setWorldLoading] = useState(true);
  const [editorReady, setEditorReady] = useState(false);
  const [worldReady, setWorldReady] = useState(false);
  const [program, setProgram] = useState<Program>([]);
  const [mode, setMode] = useState<Mode>("blocks");
  const [code, setCode] = useState("");
  const [workspace, setWorkspace] = useState<BlockWorkspace | undefined>();
  const [hintLevel, setHintLevel] = useState(0);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [state, setState] = useState<WorldState | null>(null);
  const [running, setRunning] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [notice, setNotice] = useState("");
  const [saveState, setSaveState] = useState("");
  const [pendingCount, setPendingCount] = useState(0);
  const [editRevision, setEditRevision] = useState(0);
  const [grade, setGrade] = useState<Evaluation | null>(null);
  const [checking, setChecking] = useState(false);
  const [concept, setConcept] = useState<ConceptState | null>(null);
  const [loadTick, setLoadTick] = useState(0);
  // Welten mit eigenem Zeitplan (Musik): Block und Zeile leuchten erst, wenn der Ton klingt.
  const [shownActive, setShownActive] = useState<string | undefined>();
  const shownTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finalTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const shownAt = useRef(0);
  const holdFinal = useRef(false);

  const editor = useRef<BlockEditorHandle>(null);
  const worldFocus = useRef<HTMLDivElement>(null);
  const execution = useRef<Generator<WorldState, WorldState, void> | null>(null);
  const started = useRef(false);
  const finished = useRef(false);
  const attemptToken = useRef(0);
  const worldTicket = useRef(0);
  const gradeRef = useRef<Evaluation | null>(null);
  const draft = useRef<LocalDraft | null>(null);
  const saver = useRef<DraftSaver | null>(null);
  const lastSubmit = useRef<Record<string, unknown> | null>(null);
  const conceptSolved = useRef(false);
  const loadedOnce = useRef(false);
  const roundRef = useRef<WorldRound | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const task = round?.task ?? null;
  roundRef.current = round;

  // ------------------------------------------------------------------ Speichern
  useEffect(() => {
    const instance = new DraftSaver({
      send: async (value) => {
        await courseApi.saveDraft(taskId, draftPayload(value, roundRef.current?.seed ?? null));
        writeLocalDraft(store(), userId, taskId, { ...value, unsynced: false });
      },
      onStatus: (status) => { setSaveState(status); setPendingCount(instance.pending); },
      retryable: isRetryable,
      message: (error) => (error as Error).message,
      online: () => navigator.onLine,
    });
    saver.current = instance;
    const resume = () => instance.resume();
    window.addEventListener("online", resume);
    window.addEventListener("focus", resume);
    return () => {
      window.removeEventListener("online", resume);
      window.removeEventListener("focus", resume);
      instance.dispose();
      if (saver.current === instance) saver.current = null;
    };
  }, [taskId, userId]);

  /** Aktueller Stand des Editors als Entwurf (und lokale Kopie). */
  const snapshot = useCallback((): LocalDraft | undefined => {
    const current = roundRef.current?.task;
    if (!current) return undefined;
    let value = program;
    let raw = workspace;
    if (mode === "blocks") {
      try {
        raw = editor.current?.getWorkspace() ?? raw;
        value = editor.current?.getProgram() ?? value;
      } catch { /* unvollständige Blöcke: der letzte gültige Stand und der Rohstand bleiben */ }
    } else {
      try { value = fromCode(code, mode as TextLanguage, current); } catch { /* unfertiger Text wird so gespeichert */ }
    }
    const previous = draft.current;
    const source = mode === "blocks" ? JSON.stringify(raw ?? value) : code;
    const changed = !previous || previous.language !== mode || previous.source !== source || previous.hintLevel !== hintLevel;
    const next: LocalDraft = {
      version,
      language: mode,
      source: mode === "blocks" ? "" : source,
      program: value,
      workspace: mode === "blocks" ? raw : previous?.workspace,
      texts: { ...previous?.texts, ...(mode !== "blocks" ? { [mode]: code } : {}) },
      hintLevel,
      blockProgram: mode === "blocks" ? value : previous?.blockProgram,
      updatedAt: changed ? new Date().toISOString() : (previous?.updatedAt ?? new Date().toISOString()),
      unsynced: changed || previous?.unsynced === true,
    };
    draft.current = next;
    writeLocalDraft(store(), userId, taskId, next);
    return next;
  }, [program, workspace, mode, code, hintLevel, version, userId, taskId]);

  // ------------------------------------------------------------------ Welt und Entwurf laden
  const resetRun = useCallback((world?: Task) => {
    for (const timer of finalTimers.current) clearTimeout(timer);
    finalTimers.current = [];
    holdFinal.current = false;
    for (const timer of shownTimers.current) clearTimeout(timer);
    shownTimers.current = [];
    shownAt.current = 0;
    setShownActive(undefined);
    execution.current = null;
    started.current = false;
    finished.current = false;
    attemptToken.current++;
    gradeRef.current = null;
    setRunning(false);
    setGrade(null);
    setChecking(false);
    setNotice("");
    setConcept(null);
    if (world) setState(createState(world));
    editor.current?.highlight();
  }, []);

  const loadWorld = useCallback(async (first: boolean) => {
    const ticket = ++worldTicket.current;
    setWorldLoading(true);
    try {
      const [next, serverDraft] = await Promise.all([
        courseApi.world(taskId, version),
        first ? courseApi.draft(taskId).then((answer) => answer.draft).catch(() => null) : Promise.resolve(null),
      ]);
      if (ticket !== worldTicket.current) return;
      if (first) {
        const local = readLocalDraft(store(), userId, taskId, version);
        const chosen = pickDraft(serverDraft && serverDraft.version === version ? fromServerDraft(serverDraft) : null, local);
        const fitted = fitLanguage(next.task, chosen ?? { version, language: "blocks", source: "", program: next.task.starter, texts: {}, hintLevel: 0 });
        draft.current = chosen ? fitted : null;
        const names = getCommandLanguage();
        const shown = fitted.language === "blocks" ? "" : translateNames(fitted.source, fitted.language as "python" | "javascript", names, next.task.universe ?? "garten");
        setProgram(fitted.program ?? next.task.starter);
        setMode(fitted.language);
        setCode(shown);
        setWorkspace(fitted.workspace);
        setHintLevel(fitted.hintLevel);
        // Ein lokaler, noch nicht gesendeter Stand geht gleich zum Server.
        if (chosen?.unsynced) saver.current?.schedule({ ...fitted, source: fitted.language === "blocks" ? "" : fitted.source });
      }
      resetRun(next.task);
      roundRef.current = next;
      setRound(next);
      setPhase({ kind: "ready" });
    } catch (error) {
      if (ticket !== worldTicket.current) return;
      const api = error instanceof ApiError ? error : null;
      if (api?.status === 403) setPhase({ kind: "locked", message: api.message });
      else if (first) setPhase({ kind: "error", message: (error as Error).message });
      else setNotice((error as Error).message);
    } finally {
      if (ticket === worldTicket.current) setWorldLoading(false);
    }
  }, [taskId, version, userId, resetRun]);

  useEffect(() => {
    loadedOnce.current = false;
    setPhase({ kind: "loading" });
    void loadWorld(true);
    return () => { worldTicket.current++; attemptToken.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, version, loadTick]);

  // Liegengebliebene Abgaben (Netz weg) nachsenden.
  useEffect(() => {
    let stopped = false;
    const flush = async () => {
      if (!navigator.onLine) return;
      for (const item of readPending(store(), userId)) {
        try {
          const response = await courseApi.submit({ ...item.body, idempotencyKey: item.key });
          forgetPending(store(), userId, item.key);
          if (!stopped) onResultRef.current(response);
        } catch (error) {
          if (!isRetryable(error)) forgetPending(store(), userId, item.key);
          else break;
        }
      }
      if (!stopped) setPendingCount(readPending(store(), userId).length);
    };
    setPendingCount(readPending(store(), userId).length);
    void flush();
    window.addEventListener("online", flush);
    return () => { stopped = true; window.removeEventListener("online", flush); };
  }, [userId]);

  // ------------------------------------------------------------------ Entwurf sichern
  useEffect(() => {
    if (!editRevision || running || !round) return;
    const value = snapshot();
    if (value) saver.current?.schedule(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRevision, running, round?.worldToken]);
  useEffect(() => {
    const flush = () => { snapshot(); };
    window.addEventListener("pagehide", flush);
    // vor dem Abmelden: eine noch wartende Änderung gleich ins Konto senden, das Abmelden wartet darauf
    const abbestellen = beiSichern(() => {
      const value = snapshot();
      return value && saver.current?.pending ? saver.current.flush(value) : undefined;
    });
    return () => { window.removeEventListener("pagehide", flush); abbestellen(); };
  }, [snapshot]);

  const touch = useCallback(() => {
    setEditRevision((previous) => previous + 1);
    setSaveState("Ungespeicherte Änderungen");
  }, []);

  // ------------------------------------------------------------------ Editor-Ereignisse
  const sameWorkspace = useRef(false);
  const loadedWorkspace = useRef<{ task: string; json: string } | null>(null);
  const changed = (value: Program) => {
    if (sameWorkspace.current) {
      sameWorkspace.current = false;
      setProgram(value);
      return;
    }
    setProgram(value);
    resetRun(roundRef.current?.task);
    touch();
  };
  const workspaceChanged = (value: BlockWorkspace) => {
    const json = JSON.stringify(value);
    // Das erste Ereignis ohne gespeicherten Arbeitsbereich ist das Laden selbst: Es dient als Ausgangsstand.
    if (!workspace && loadedWorkspace.current?.task !== taskId) loadedWorkspace.current = { task: taskId, json };
    sameWorkspace.current = json === (workspace ? JSON.stringify(workspace) : loadedWorkspace.current?.task === taskId ? loadedWorkspace.current.json : "");
    setWorkspace(value);
    if (sameWorkspace.current) return;
    resetRun(roundRef.current?.task);
    touch();
  };
  const textChanged = (text: string) => {
    setCode(text);
    resetRun(roundRef.current?.task);
    if (task) { try { setProgram(fromCode(text, mode as TextLanguage, task)); } catch { /* unfertig */ } }
    touch();
  };

  // ------------------------------------------------------------------ Abgabe
  const submit = async (value: LocalDraft, token: number) => {
    if (!task) return;
    setChecking(true);
    const blocks = value.language === "blocks";
    const body = {
      taskId,
      version,
      language: value.language,
      source: blocks ? undefined : value.source,
      ...(blocks ? { workspace: value.workspace, program: value.workspace === undefined ? (value.program ?? []) : undefined } : {}),
      worldToken: roundRef.current?.worldToken,
      hintLevel,
    };
    lastSubmit.current = body;
    const key = newSubmissionKey();
    try {
      const response = await courseApi.submit({ ...body, idempotencyKey: key });
      onResultRef.current(response);
      if (token !== attemptToken.current) return;
      gradeRef.current = response.evaluation;
      setGrade(response.evaluation);
      setChecking(false);
      if (response.evaluation.status === "success" && task.check && !conceptSolved.current && response.progress?.conceptOk !== true) {
        setConcept({ prompt: task.check.prompt, options: task.check.options, answer: null, sending: false, result: null });
      }
      if (finished.current || !execution.current) {
        setState((previous) => previous && ({
          ...previous,
          status: response.evaluation.status,
          message: response.evaluation.message,
          error: response.evaluation.status === "error" ? (response.result?.error ?? previous.error) : undefined,
        }));
      }
    } catch (error) {
      if (token !== attemptToken.current) return;
      setChecking(false);
      const api = error instanceof ApiError ? error : null;
      if (api?.status === 409 && (api.body as { code?: string } | undefined)?.code === "world_expired") {
        setNotice("Die Welt war abgelaufen und wurde neu geladen. Starte noch einmal.");
        void loadWorld(false);
        return;
      }
      if (isRetryable(error) && rememberPending(store(), userId, { key, taskId, body, at: new Date().toISOString() })) {
        setPendingCount(readPending(store(), userId).length);
        setSaveState("Wartet auf Verbindung");
        setNotice("Du bist gerade offline. Dein Ergebnis wird gesendet, sobald die Verbindung wieder da ist.");
      } else setNotice(`Dein Entwurf bleibt erhalten. ${(error as Error).message}`);
    }
  };

  const answerConcept = async (optionId: string) => {
    if (!concept || !lastSubmit.current || concept.sending) return;
    setConcept({ ...concept, answer: optionId, sending: true });
    try {
      const response = await courseApi.submit({ ...lastSubmit.current, conceptAnswer: optionId, idempotencyKey: newSubmissionKey() });
      onResultRef.current(response);
      if (response.concept?.correct) conceptSolved.current = true;
      setConcept((previous) => previous && ({ ...previous, sending: false, result: { correct: response.concept?.correct ?? null, explanation: response.concept?.explanation ?? "" } }));
    } catch (error) {
      setConcept((previous) => previous && ({ ...previous, sending: false, answer: null }));
      setNotice((error as Error).message);
    }
  };

  // ------------------------------------------------------------------ Ausführen
  const prepare = (): boolean => {
    if (!task || phase.kind !== "ready") return false;
    if (worldLoading) {
      setNotice(task.variableWorld ? "Lade zuerst eine Welt mit „Neue Welt“." : "Die Welt lädt noch, einen Moment.");
      return false;
    }
    if (execution.current) return true;
    const value = snapshot();
    if (!value) return false;
    if (!started.current) {
      started.current = true;
      const token = ++attemptToken.current;
      gradeRef.current = null;
      setGrade(null);
      void submit(value, token);
    }
    try {
      const parsed = mode === "blocks" ? (editor.current?.getProgram() ?? program) : fromCode(code, mode as TextLanguage, task);
      validateProgram(parsed, task);
      if (!parsed.length) throw new Error("Verbinde einen Befehl mit Start oder schreibe dein erstes Programm.");
      execution.current = createExecution(task, parsed);
      setNotice("");
      finished.current = false;
      return true;
    } catch (error) {
      const diagnostic = error as Error & { code?: string; nodeId?: string; line?: number };
      setState({
        ...createState(task),
        status: "error",
        message: diagnostic.message,
        error: { code: diagnostic.code ?? "syntax", message: diagnostic.message, nodeId: diagnostic.nodeId, line: diagnostic.line },
      });
      setRunning(false);
      execution.current = null;
      finished.current = true;
      return false;
    }
  };

  /**
   * Rechnet das Programm lange, ohne dass in der Welt etwas passiert (Endlosschleife, große Suche), zeigt ein Lauf mehrere
   * Schritte auf einmal. Sobald ein Befehl wirkt oder etwas ausgegeben wird, geht es wieder Schritt für Schritt.
   */
  const quiet = useRef({ steps: 0, output: 0, since: 0 });
  const quietStride = (value: WorldState) => {
    const seen = quiet.current;
    if (value.steps !== seen.steps || value.output.length !== seen.output || value.ticks < seen.since)
      quiet.current = { steps: value.steps, output: value.output.length, since: value.ticks };
    const silent = value.ticks - quiet.current.since;
    return silent < 80 ? 1 : silent < 240 ? 5 : 40;
  };
  const advanceRun = () => advance(state ? quietStride(state) : 1);
  const advance = (stride = 1) => {
    if (!task || holdFinal.current) return;
    if (finished.current) resetRun(task);
    if (!execution.current && !prepare()) return;
    let next = execution.current!.next();
    for (let i = 1; i < stride && !next.done && next.value.status === "running"; i++) {
      if (quietStride(next.value) === 1) break;
      next = execution.current!.next();
    }
    const commit = () => setState(next.value.status === "success"
      ? { ...next.value, status: gradeRef.current?.status ?? "ready", message: gradeRef.current?.message ?? "Deine Lösung wird geprüft." }
      : next.value);
    const over = next.done || next.value.status === "success" || next.value.status === "error";
    // Welten mit eigenem Zeitplan (Musik): Erfolg oder Fehler erscheinen erst, wenn der letzte Ton verklungen ist.
    const end = over ? timedUniverse?.endeZeit?.() : undefined;
    if (over && end !== undefined && end - performance.now() > 30) {
      execution.current = null;
      holdFinal.current = true;
      finalTimers.current.push(setTimeout(() => {
        holdFinal.current = false;
        finished.current = true;
        commit();
        setRunning(false);
      }, end - performance.now()));
      return;
    }
    commit();
    if (over) {
      setRunning(false);
      finished.current = true;
      execution.current = null;
    }
  };

  const run = () => {
    if (!task) return;
    if (holdFinal.current) resetRun(task);
    if (running) { setRunning(false); return; }
    if (finished.current || state?.status === "success" || state?.status === "error") resetRun(task);
    if (prepare()) {
      if (saveState === "Ungespeicherte Änderungen") { const value = snapshot(); if (value) saver.current?.schedule(value); }
      setRunning(true);
    }
  };

  useEffect(() => {
    if (!running || animating || !task) return;
    const base = (task.universe && getUniverse(task.universe)?.stepMs?.()) || 250;
    const timer = setTimeout(advanceRun, base / (speed * SLOW_MOTION));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, state, speed, animating]);

  const timedUniverse = task?.universe ? getUniverse(task.universe) : undefined;
  const timed = !!timedUniverse?.anzeigeZeit;
  // Welten mit eigenem Zeitplan (Musik): Der Lauf rechnet dem Klang voraus; Block und Zeile leuchten erst, wenn der Ton klingt.
  useEffect(() => {
    if (!timed || !state) return;
    if (state.steps === 0 || !state.activeId) {
      // Ohne Befehl (Anfang oder Ende des Laufs) leuchtet nichts mehr.
      if (state.steps === 0 || !running) {
        for (const timer of shownTimers.current) clearTimeout(timer);
        shownTimers.current = [];
        shownAt.current = 0;
        setShownActive(undefined);
      }
      return;
    }
    const id = state.activeId;
    const own = timedUniverse?.anzeigeZeit?.(state.steps);
    // Schritte ohne Ton (Schleifenkopf, Variable) lassen die Hervorhebung beim klingenden Block.
    if (own === undefined) {
      if (!running) setShownActive(id);
      return;
    }
    const when = Math.max(shownAt.current, own);
    shownAt.current = when;
    const wait = when - performance.now();
    if (wait <= 8) setShownActive(id);
    else shownTimers.current.push(setTimeout(() => setShownActive(id), wait));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.steps, state?.activeId, running, timed]);
  useEffect(() => () => {
    for (const timer of shownTimers.current) clearTimeout(timer);
    for (const timer of finalTimers.current) clearTimeout(timer);
  }, []);

  // Block und Zeile leuchten, solange das Programm läuft; ein Fehler hat eine eigene Markierung.
  const shown = timed ? shownActive : state?.activeId;
  useEffect(() => {
    if (!state) return;
    const failed = state.status === "error" ? state.error?.nodeId : undefined;
    editor.current?.highlight(failed ? undefined : shown);
    editor.current?.markError(failed, state.error?.message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, state?.error?.nodeId, state?.error?.message, state?.status, mode]);

  // ------------------------------------------------------------------ Sprache und Programm
  const switchMode = (next: Mode) => {
    if (next === mode || !task) return;
    const previous = snapshot();
    if (!previous) return;
    saver.current?.schedule(previous);
    touch();
    let valid = previous.program ?? program;
    let warning = "";
    let incomplete = false;
    try {
      valid = mode === "blocks" ? (editor.current?.getProgram() ?? valid) : fromCode(code, mode as TextLanguage, task);
      validateProgram(valid, task);
    } catch {
      incomplete = true;
      warning = "Dein unvollständiger Entwurf bleibt erhalten.";
    }
    resetRun(task);
    setNotice(warning);
    setProgram(valid);
    setMode(next);
    if (next === "blocks") {
      const preserve = previous.workspace && (incomplete || normalizeProgram(valid) === normalizeProgram(previous.blockProgram ?? valid));
      setWorkspace(preserve ? previous.workspace : undefined);
      if (!preserve) draft.current = { ...previous, workspace: undefined, blockProgram: valid };
    } else {
      const cached = previous.texts[next as TextLanguage];
      let restored = toCode(valid, next as TextLanguage);
      if (cached !== undefined) {
        try {
          if (normalizeProgram(fromCode(cached, next as TextLanguage, task)) === normalizeProgram(valid)) restored = cached;
        } catch { restored = cached; }
      }
      setCode(restored);
    }
  };

  const resetProgram = () => {
    if (!task) return;
    touch();
    resetRun(task);
    setProgram(task.starter);
    setWorkspace(undefined);
    if (mode === "blocks") editor.current?.loadProgram(task.starter);
    else setCode(toCode(task.starter, mode as TextLanguage));
    draft.current = { version, language: mode, source: mode === "blocks" ? "" : toCode(task.starter, mode as TextLanguage), program: task.starter, texts: {}, hintLevel };
  };

  const chooseCommandLanguage = (next: CommandLanguage) => {
    if (next === getCommandLanguage()) return;
    writeCommandLanguage(userId, next);
    setCommandLanguage(next);
    if ((mode === "python" || mode === "javascript") && task) setCode((current) => translateNames(current, mode, next, task.universe ?? "garten"));
  };
  const commandLanguageEntries: MenuEntry[] = [
    { kind: "separator" },
    { kind: "label", label: "Befehlssprache" },
    ...COMMAND_LANGUAGES.map((language): MenuEntry => ({ label: COMMAND_LANGUAGE_LABEL[language], current: names === language, onSelect: () => chooseCommandLanguage(language) })),
  ];

  // ------------------------------------------------------------------ Ergebnis für die Ansicht
  const hints = task ? (task.tips ?? [task.hint]) : [];
  const terminal = finished.current || state?.status === "error";
  const success = !!task && terminal && grade?.status === "success";

  if (!task || !state) return { phase, task: null, screen: null, success: false, reload: () => setLoadTick((tick) => tick + 1) };

  const screen: Omit<TaskScreenProps, NavigationProps> = {
    userId,
    task,
    worldTask: task,
    taskOpen: true,
    state,
    speed,
    onSpeed: setSpeed,
    running,
    animating,
    busy: false,
    worldLoading,
    roundReady: !!round,
    worldReady,
    editorReady,
    onAnimationBusy: setAnimating,
    onWorldReady: setWorldReady,
    worldFocus: worldFocus as RefObject<HTMLDivElement | null>,
    onNewWorld: () => void loadWorld(false),
    mode,
    program,
    code,
    workspace,
    detailsReady: true,
    editorRef: editor,
    onSwitchMode: switchMode,
    onProgramChange: changed,
    onWorkspaceChange: workspaceChanged,
    onTextChange: textChanged,
    onEditorReady: setEditorReady,
    onResetProgram: resetProgram,
    commandLanguageEntries,
    onReloadDetails: () => void loadWorld(false),
    activeLine: lineOf(shown),
    onRun: run,
    onStep: () => advance(),
    onResetWorld: () => resetRun(task),
    grade,
    checking,
    terminal,
    hints,
    hintLevel,
    hintsOpen,
    onHintsOpen: () => { setHintsOpen(true); if (hintLevel < 1) { setHintLevel(1); touch(); } },
    onHintNext: () => { setHintLevel(hintLevel + 1); touch(); },
    onHintsClose: () => setHintsOpen(false),
    concept,
    onConceptAnswer: (optionId) => void answerConcept(optionId),
    saveState,
    pendingCount,
    notice,
    onDismissNotice: () => setNotice(""),
  };
  return { phase, task, screen, success, reload: () => setLoadTick((tick) => tick + 1) };
}
