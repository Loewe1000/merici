// Übungs-Sitzung eines Kindes (Stufe, Aufgabenfolge, Speichern, Pausieren/Fortsetzen) und gespeichertes Rundenende.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronRight } from "lucide-react";
import { useWorkshopHold } from "./workshopLoader";
import { BlockSession, type BlockSessionSnapshot, LEVEL_LABELS, type Level, getBlockDef, roundMastery, runScore } from "@app/src/content";
import { type BlockProgress, CHILD_COUNTS, type HistoryRun, type RoundStand, type SessionResult, type TaskLog, type User } from "@app/src/shared/api-types";
import { sureTopOf } from "@app/src/shared/sure";
import { ApiError, api, errorMessage, forgetPendingResult, rememberPendingResult } from "@app/src/api";
import { ConfirmDialog, aufgaben } from "@schule/kern/src/ui/common";
import { RichText } from "@app/src/ui/content/richText";
import { LevelChoice, preselectLevel } from "@app/src/ui/LevelChoice";
import { CountSeg, sureTop } from "@app/src/ui/kid";
import { type HomeworkNext, homeworkAfterRound } from "@schule/kern/src/ui/starts";
import { PauseGate, type PausedRound, type Pauser, pauseSource } from "@app/src/ui/pause";
import { ExampleOpener } from "./ExampleSheet";
import { leaveTo, leaveToPlan } from "@schule/kern/src/ui/returnTo";
import { profil } from "@schule/kern/src/shared/profil";
import { PracticeRound } from "./PracticeRound";
import { RoundEnd, newSureFrom, sessionLsItems, summarize, type RoundActions, type RoundSummary } from "./RoundEnd";
import { type PausePos, type PlayerSnapshot, type RoundPause, type RoundRecord, type RoundSource } from "./round";

export type SaveState = { status: "idle" | "saving" | "saved" | "withdrawn" | "elsewhere" | "duplicate" } | { status: "error"; message: string; offline?: boolean };

/** Kindgerechte Meldung ohne Netz (Ergebnis wird automatisch erneut gesendet) */
export const OFFLINE_TEXT = "Gerade gibt es keine Internetverbindung. Wir versuchen es gleich nochmal.";
/** Wiederholungen ohne Netz: beim online-Ereignis und alle 20 s, höchstens so oft */
export const OFFLINE_RETRY_MS = 20_000;
export const OFFLINE_RETRY_MAX = 30;

export const RECENT_LIMIT = 300;
export const recentKey = (userId: string, blockId: string) => `${profil.storage.dot}.recent.${userId}.${blockId}`;

export function readRecent(userId: string, blockId: string): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(recentKey(userId, blockId)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function writeRecent(userId: string, blockId: string, keys: string[]) {
  try {
    const merged = [...readRecent(userId, blockId).filter((key) => !keys.includes(key)), ...keys];
    localStorage.setItem(recentKey(userId, blockId), JSON.stringify(merged.slice(-RECENT_LIMIT)));
  } catch {
    // Speicher voll/gesperrt – dann wiederholen sich Aufgaben eben etwas eher.
  }
}

/** Startseite einer Übung: Stufe (und ggf. Anzahl) wählen, dann „Los geht’s“ */
export function LevelStart({ blockId, title, place, note, count, value, mastered, backHref, backLabel = "Zurück", onChange, onStart, onCount, examples = false }: {
  blockId: string;
  title: string;
  place?: string;
  note?: string;
  count: number;
  value: Level;
  mastered: Level | 0;
  backHref: string;
  backLabel?: string;
  onChange: (level: Level) => void;
  onStart: () => void;
  /** Anzahl frei wählbar (3 · 6 · 10) */
  onCount?: (count: number) => void;
  /** Zweitknopf „Erst ein Beispiel ansehen“ (Beispiele erlaubt) */
  examples?: boolean;
}) {
  return (
    <main className="page narrow level-start">
      <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> {backLabel}</a>
      {place && <p className="assignment-place">{place}</p>}
      <h1 className="block-title"><RichText text={title} /></h1>
      {note && <p className="assignment-note"><b>Deine Lehrkraft schreibt:</b> {note}</p>}
      <LevelChoice blockId={blockId} value={value} onChange={onChange} mastered={mastered} label="Wie schwer?" />
      {examples && <div className="example-row"><ExampleOpener blockId={blockId} level={value} /></div>}
      <div className="start-row">
        {onCount ? <span className="start-count"><span className="start-count-label">Wie viele?</span><CountSeg counts={CHILD_COUNTS} value={count} onChange={onCount} /></span> : <span className="muted">{aufgaben(count)}</span>}
        <button type="button" className="button primary big practice-button" onClick={onStart}>Üben <ChevronRight size={22} aria-hidden="true" /></button>
      </div>
    </main>
  );
}

/** Stufe fest (Vorgabe der Lehrkraft): dieselbe Runde, aber ohne Vorschläge „schwerer?/leichter?“ */
export function lockLevel(session: BlockSession): RoundSource {
  return { count: session.count, next: () => session.next(), record: (outcome) => { session.record(outcome); return null; }, twin: (level) => session.twin(level), askedKeys: () => session.askedKeys() };
}

/** Übung üben – mit pausierter Runde (Kinder): erst fragen bzw. direkt an derselben Stelle weiter */
export function PracticeSession(props: Omit<Parameters<typeof PracticeSessionBody>[0], "resume" | "pauser">) {
  const source = pauseSourceOf(props);
  return (
    <PauseGate<BlockSessionSnapshot>
      user={props.user}
      source={source}
      kind="block"
      title={props.title}
      place={props.place}
      backHref={props.exitHref}
      valid={(state) => !!getBlockDef(props.blockId) && state.session.count > 0}
      levelNote={(paused) => {
        // Der Link wollte eine Stufe, die angefangene Runde läuft aber auf einer anderen: nicht stillschweigend die Wahl ignorieren
        const mine = paused.state.session.state?.level;
        if (!props.level || !mine || props.level === mine) return null;
        return `Du hast die Stufe ${LEVEL_LABELS[props.level]} gewählt. Deine angefangene Runde läuft auf Stufe ${LEVEL_LABELS[mine]}. Mit „Neu anfangen“ startest du auf Stufe ${LEVEL_LABELS[props.level]}.`;
      }}
    >
      {(paused, pauser) => <PracticeSessionBody {...props} resume={paused} pauser={pauser} />}
    </PauseGate>
  );
}

export const pauseSourceOf = (props: { blockId: string; assignmentId?: string | null; sheetId?: string | null; entryKey?: string | null; mixEntry?: boolean }) =>
  pauseSource({ assignmentId: props.assignmentId, sheetId: props.sheetId, entryKey: props.entryKey, blockId: props.blockId, mix: props.mixEntry });

/** RoundPause für eine Runde aus Pauser + Zustand der Aufgabenquelle (Übung, gemischt, Serie) */
export function roundPause<S>({ pauser, resume, round, kind, title, count, done, session, logs, extra, leave }: {
  pauser: Pauser | null;
  resume: PausedRound<S> | null;
  /** erste Runde = die fortgesetzte */
  round: number;
  kind: "block" | "mix" | "series";
  title: string;
  count: number;
  done: () => number;
  session: () => S;
  logs: () => TaskLog[];
  extra?: () => { autoHint?: boolean; startLevel?: Level };
  leave: () => void;
}): RoundPause | undefined {
  if (!pauser) return undefined;
  const href = resume && round === 0 ? resume.href : window.location.hash || "#/";
  const payload = (player: PlayerSnapshot, pos: PausePos) => ({
    href, title, count, done: done(), pos,
    state: { v: 1 as const, kind, session: session(), player, logs: logs(), ...(extra?.() ?? {}) },
  });
  return {
    resume: round === 0 ? resume?.state.player ?? null : null,
    draft: round === 0 ? resume?.draft ?? null : null,
    save: (player, pos) => pauser.save(payload(player, pos)),
    draftInputs: (inputs, pos, leaving) => pauser.draft(inputs, pos, leaving),
    onPause: (player, pos) => { pauser.save(payload(player, pos)); void pauser.pause().finally(leave); },
    onDiscard: () => { void pauser.discard().finally(leave); },
    begin: () => pauser.reset(),
    watchStale: (onStale) => pauser.onStale(onStale),
    homework: pauser.source.startsWith("hw:"),
    isSaved: () => pauser.isSaved(),
    watchSaved: (listener) => pauser.onSyncChange(listener),
  };
}

export function PracticeSessionBody({ user, blockId, title, place, note, level, preselect, count: initialCount, countChoice = false, assignmentId, sheetId, entryKey, mixEntry, progress, exitHref, onSaved, onRoundDone, levelLocked = false, noRepeat = false, examples = true, resume, pauser }: {
  /** pausierte Runde, an der es weitergeht (null = neu) */
  resume: PausedRound<BlockSessionSnapshot> | null;
  /** Sichern (null = nicht pausierbar: Lehrkraft) */
  pauser: Pauser | null;
  user: User;
  blockId: string;
  title: string;
  place?: string;
  /** Notiz der Lehrkraft (Zuweisung) */
  note?: string;
  /** schon gewählte Stufe → gleich los; null → erst die Stufe wählen */
  level: Level | null;
  /** Vorauswahl bei der Stufenwahl (Zuweisung: Startstufe der Lehrkraft); sonst zuletzt geübte bzw. leicht */
  preselect?: Level | null;
  count: number;
  /** freies Üben: Anzahl auf der Startseite wählbar (3 · 6 · 10) */
  countChoice?: boolean;
  assignmentId?: string | null;
  /** geübt über eine für die Klasse freigegebene Übungsseite (freiwillig, kein To-do) */
  sheetId?: string | null;
  /** Zeile des Plans (planEntryKey) – daraus leitet der Server „geschafft“ ab */
  entryKey?: string | null;
  /** Zeile ist ein gemischter Eintrag (hier mit nur einer verfügbaren Übung): eigene Pause-Quelle */
  mixEntry?: boolean;
  /** bisheriger Stand in diesem Block (null = keiner/Lehrkraft) */
  progress: BlockProgress | null;
  exitHref: string;
  onSaved?: (progress: BlockProgress) => void;
  /** Runde fertig (Anzahl Aufgaben) – z. B. um einen Eintrag eines Plans auf diesem Gerät als geschafft zu merken */
  onRoundDone?: (tasks: number) => void;
  /** Stufe fest (Plan „Stufe: Fest“): keine Vorschläge zum Wechseln, kein „Andere Stufe“ */
  levelLocked?: boolean;
  /** Hausaufgabe inzwischen nicht mehr verfügbar: am Ende nur „Fertig“ (keine weitere Runde, keine andere Stufe) */
  noRepeat?: boolean;
  /** Beispiele („So geht’s“) erlaubt – die Lehrkraft kann sie bei einer Hausaufgabe ausschalten (Standard: ja) */
  examples?: boolean;
}) {
  useWorkshopHold(); // laufende Runde: der Werkstatt-Stand bleibt stehen, bis sie zu Ende ist
  const block = getBlockDef(blockId)!;
  /** Stand vor der laufenden Runde (für „Nochmal“, „gemeistert“ und die Häkchen bei der Stufenwahl) */
  const [before, setBefore] = useState<BlockProgress | null>(progress);
  const [saved, setSaved] = useState<BlockProgress | null>(null);
  const [count, setCount] = useState(initialCount);
  const [autoHint, setAutoHint] = useState(() => !!resume?.state.autoHint);
  const create = (state: BlockProgress | null, startLevel: Level, n: number) => new BlockSession({ block, count: n, startLevel, state, recentKeys: readRecent(user.id, blockId) });
  const [chosen, setChosen] = useState<Level>(() => level ?? preselectLevel(blockId, progress, preselect));
  const [session, setSession] = useState<BlockSession | null>(() => (resume
    ? BlockSession.restore(block, resume.state.session, readRecent(user.id, blockId))
    : level ? create(progress, level, initialCount) : null));
  const logRef = useRef<TaskLog[]>(resume?.state.logs ?? []);
  const [round, setRound] = useState(0);
  const [record, setRecord] = useState<RoundRecord | null>(null);

  /** Stand nach der Runde: vom Server, sonst lokal berechnet (Lehrkraft, nicht gespeichert) */
  const afterRound = (current: BlockSession): BlockProgress => saved ?? {
    ...current.currentState,
    sureLevel: Math.max(before?.sureLevel ?? 0, sureTopOf(sessionLsItems(current.items, block, 1), block.levels)) as Level | 0,
    mastered: Math.max(before?.mastered ?? 0, roundMastery(current.items, block)) as Level | 0,
    bestScore: Math.max(before?.bestScore ?? 0, runScore(current.items)),
    sessions: (before?.sessions ?? 0) + 1,
  };

  const start = (state: BlockProgress | null, startLevel: Level, n = count, hint = false) => {
    logRef.current = [];
    setCount(n);
    setAutoHint(hint);
    setSession(create(state, startLevel, n));
    setRecord(null);
    setRound((value) => value + 1);
  };

  const restart = (startLevel: Level, n = initialCount, hint = false) => {
    if (!session) return;
    const next = afterRound(session);
    setBefore(next);
    setSaved(null);
    start(next, startLevel, n, hint);
  };

  const choose = () => {
    if (!session) return;
    const next = afterRound(session);
    setBefore(next);
    setSaved(null);
    setChosen(session.currentState.level);
    setSession(null);
    setRecord(null);
  };

  const leave = () => leaveTo(exitHref);

  if (!session) {
    return (
      <LevelStart
        blockId={blockId}
        title={title}
        place={place}
        note={note}
        count={count}
        value={chosen}
        mastered={sureTop(before) as Level | 0}
        backHref={exitHref}
        onChange={setChosen}
        onCount={countChoice ? setCount : undefined}
        examples={examples}
        onStart={() => start(before, chosen, count)}
      />
    );
  }

  if (!record) {
    return (
      <PracticeRound
        key={round}
        source={levelLocked ? lockLevel(session) : session}
        title={title}
        context={assignmentId ? "Hausaufgabe" : sheetId ? "Übungsplan" : undefined}
        autoHint={autoHint}
        levelLocked={levelLocked}
        examples={examples}
        onQuit={leave}
        onLog={(entry) => { logRef.current = [...logRef.current, entry]; }}
        onFinish={(result) => { pauser?.finished(); writeRecent(user.id, blockId, session.askedKeys()); onRoundDone?.(session.items.length); setRecord(result); }}
        pause={roundPause({
          pauser, resume, round, kind: "block", title, count: session.count, leave: sheetId ? () => leaveToPlan(exitHref) : leave,
          done: () => session.items.length, session: () => session.snapshot(), logs: () => logRef.current, extra: () => ({ autoHint }),
        })}
      />
    );
  }

  const last = session.currentState.level;
  return (
    <SavedRoundEnd
      key={round}
      user={user}
      result={{
        kind: "block", blockId, level: session.startState.level, assignmentId: assignmentId ?? null,
        ...(sheetId ? { sheetId, ...(entryKey ? { entryKey } : {}), ...(mixEntry ? { mixEntry: true } : {}) } : {}),
        items: [...session.items],
        log: logRef.current.length === session.items.length ? [...logRef.current] : undefined,
        ...(record.mistakes.length ? { mistakes: record.mistakes.slice(0, 5) } : {}),
      }}
      summary={summarize(session, before, record, title)}
      historyOf={blockId}
      blockId={blockId}
      onSaved={(item) => { setSaved(item); onSaved?.(item); }}
      onAgain={() => restart(last)}
      onChoose={levelLocked ? undefined : choose}
      onLevel={levelLocked ? undefined : (next) => restart(next)}
      onHintRound={() => restart(last, 3, true)}
      onDone={leave}
      noRepeat={noRepeat}
    />
  );
}

export function SavedRoundEnd({ user, result, summary, historyOf, blockId, onSaved, noRepeat = false, ...actions }: RoundActions & {
  /** nichts zu wiederholen (z. B. Hausaufgabe nicht mehr verfügbar): nur „Fertig“ */
  noRepeat?: boolean;
  user: User;
  result: SessionResult;
  summary: RoundSummary;
  /** Übung, deren Verlauf zum Vergleich geladen wird (nur Runden einer Übung) */
  historyOf?: string;
  /** Übung der Runde: für sie zeigt der Server-Stand „Stufe neu sicher“ (nur Runden einer Übung) */
  blockId?: string;
  onSaved?: (progress: BlockProgress) => void;
}) {
  const isStudent = user.role === "student";
  const [save, setSave] = useState<SaveState>({ status: "idle" });
  const [confirmLeave, setConfirmLeave] = useState<null | (() => void)>(null);
  const [previous, setPrevious] = useState<HistoryRun[] | null>(null);
  /** Stand der Übungen nach dem Speichern (Lernstand-Regel, vom Server) – daraus „Stufe neu sicher“ */
  const [stand, setStand] = useState<RoundStand[] | null>(null);
  const [homework, setHomework] = useState<HomeworkNext | null | undefined>(isStudent && result.assignmentId ? null : undefined);
  const keyRef = useRef(Math.random().toString(36).slice(2) + Date.now().toString(36));
  const startedRef = useRef(false);
  const retriesRef = useRef(0);

  async function store(silent = false) {
    if (!silent) setSave({ status: "saving" });
    rememberPendingResult(user.id, keyRef.current, result);
    try {
      const progress = await api.saveResult(result);
      forgetPendingResult(user.id, keyRef.current);
      // war „Noch nicht gespeichert“ offen und das automatische Speichern klappt jetzt: Dialog schließen
      setConfirmLeave(null);
      // Übung(en) inzwischen ganz zurückgezogen: nichts gespeichert, aber auch nichts zu wiederholen
      if ("saved" in progress) {
        // dieselbe Runde ist auf einem anderen Gerät schon beendet und gewertet: hier nicht noch einmal
        if (progress.reason === "duplicate") {
          setSave({ status: "duplicate" });
          setHomework(undefined);
          return;
        }
        setSave({ status: "withdrawn" });
        setHomework(undefined);
        return;
      }
      setSave({ status: "saved" });
      setStand(progress.stand ?? []);
      onSaved?.(progress);
      // Vergleich mit früheren Runden (ohne die eben gespeicherte) und Stand der Hausaufgabe – still, ohne Fehlermeldung
      if (historyOf) api.blockHistory(historyOf, 20).then((history) => setPrevious(history.runs.slice(1))).catch(() => setPrevious(null));
      if (result.assignmentId) homeworkAfterRound(result.assignmentId, result.items.filter((item) => !item.twin).length).then(setHomework).catch(() => setHomework(undefined));
    } catch (error) {
      // 409: dieselbe Runde ist in einem anderen Fenster weiter – dort wird sie gespeichert, hier nichts zu wiederholen
      if (error instanceof ApiError && !error.offline && error.status === 409) {
        forgetPendingResult(user.id, keyRef.current);
        setConfirmLeave(null);
        setSave({ status: "elsewhere" });
        setHomework(undefined);
        return;
      }
      // Kindern nie Server-Fehlertexte zeigen
      setSave({ status: "error", message: error instanceof ApiError && error.offline ? OFFLINE_TEXT : isStudent ? "Das hat gerade nicht geklappt. Versuch es gleich nochmal." : errorMessage(error), offline: error instanceof ApiError && error.offline });
      setHomework(undefined);
    }
  }

  useEffect(() => {
    if (!isStudent || startedRef.current) return;
    startedRef.current = true;
    void store();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ohne Netz: beim online-Ereignis und alle 20 s von selbst nochmal (begrenzt); die Meldung verschwindet nach Erfolg
  const offlineError = isStudent && save.status === "error" && !!save.offline;
  useEffect(() => {
    if (!offlineError) return;
    // nur die Zeit-Versuche sind begrenzt; „wieder online“ versucht es immer und setzt die Zählung zurück
    const tick = () => { if (++retriesRef.current > OFFLINE_RETRY_MAX) { window.clearInterval(timer); return; } void store(true); };
    const online = () => { retriesRef.current = 0; void store(true); };
    const timer = window.setInterval(tick, OFFLINE_RETRY_MS);
    window.addEventListener("online", online);
    return () => { window.clearInterval(timer); window.removeEventListener("online", online); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offlineError]);

  const guard = (action: (() => void) | undefined) => action && (() => {
    if (isStudent && save.status === "error") setConfirmLeave(() => action);
    else action();
  });
  const onLevel = actions.onLevel;

  return (
    <>
      <RoundEnd
        // Kinder: „Stufe neu sicher“ erst nach dem Speichern, nach dem Stand des Servers (alle Runden); bei einer Runde, die schon auf einem anderen Gerät gewertet wurde, bleibt stand leer
        summary={isStudent ? { ...summary, newSure: stand ? newSureFrom(stand, blockId) : 0 } : summary}
        previous={previous}
        homework={homework}
        onAgain={guard(actions.onAgain)!}
        onChoose={guard(actions.onChoose)}
        onDone={guard(actions.onDone)!}
        onLevel={isStudent && save.status === "duplicate" ? undefined : onLevel && ((level) => guard(() => onLevel(level))!())}
        onHintRound={guard(actions.onHintRound)}
        doneLabel={actions.doneLabel}
        noRepeat={noRepeat || (isStudent && (save.status === "withdrawn" || save.status === "elsewhere"))}
      >
        {!isStudent && <p className="save-note">Du bist als Lehrkraft angemeldet. Dieses Ergebnis wird nicht gespeichert.</p>}
        {isStudent && homework?.next?.skipped && <p className="save-note" role="status">{homework.next.skipped}</p>}
        {isStudent && save.status === "withdrawn" && (
          <p className="save-note" role="status">Diese Übungen wurden inzwischen zurückgezogen. Dein Ergebnis zählt diesmal nicht.</p>
        )}
        {isStudent && noRepeat && save.status === "saved" && (
          <p className="save-note ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> Dein Ergebnis ist gespeichert.</p>
        )}
        {isStudent && save.status === "duplicate" && (
          <p className="save-note" role="status">Diese Runde wurde schon auf einem anderen Gerät beendet.</p>
        )}
        {isStudent && save.status === "elsewhere" && (
          <p className="save-note" role="status">Diese Runde läuft in einem anderen Fenster weiter. Dort wird dein Ergebnis gespeichert.</p>
        )}
        {isStudent && save.status === "error" && (
          <div className="notice notice-error save-error" role="alert">
            <p>Dein Ergebnis ist noch nicht gespeichert. {save.message}</p>
            <button type="button" className="button secondary" onClick={() => void store()}>Nochmal speichern</button>
          </div>
        )}
      </RoundEnd>
      {confirmLeave && (
        <ConfirmDialog
          title="Noch nicht gespeichert"
          text="Keine Sorge: Dein Ergebnis bleibt auf diesem Gerät und wird beim nächsten Öffnen automatisch gespeichert."
          cancelLabel="Hierbleiben"
          confirmLabel="Trotzdem weiter"
          onCancel={() => setConfirmLeave(null)}
          onConfirm={() => { const action = confirmLeave; setConfirmLeave(null); action(); }}
        />
      )}
    </>
  );
}
