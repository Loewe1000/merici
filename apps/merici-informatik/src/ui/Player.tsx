// Aufgaben-Player (Merici Informatik): der Rahmen einer Runde (Kopfband, Ansicht der Aufgabe, Weiter, Pausieren, Zwischenkarten) liegt im Kern
// (@schule/kern/src/ui/player/RoundFrame.tsx); hier das Rundenende, die Übung zu einem Block (Stufe wählen, Runde, Ende, Speichern)
// und die Verträge unter dem bisherigen Pfad. Wie viele Versuche eine Aufgabe hat, entscheidet die Ansicht der Übungsart selbst.
import { learningHints } from "./learningHints";
import { NutrottoSays, showNutrotto } from "@schule/kern/src/ui/Nutrotto";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronRight, Sprout, Star, TrendingUp } from "lucide-react";
import { RoundTeamResult } from "@schule/kern/src/ui/challenge/RoundTeamResult";
import { prefetchBlockCounts } from "@schule/kern/src/ui/challenge/blockCounts";
import {
  BlockSession, type BlockSessionSnapshot, getBlockDef, LEVEL_LABELS, roundMastery, runScore, clampLevel,
  type Level, type Outcome, type RoundMistake,
} from "../content";
import type { BlockProgress, HistoryRun, RoundStand, SessionResult, TaskLog, User } from "../shared/api-types";
import { sureTopOf, type LsItem } from "../shared/sure";
import { CHILD_COUNTS } from "../shared/api-types";
import type { OpenRound } from "./untilSure";
import { api, ApiError, errorMessage, forgetPendingResult, rememberPendingResult } from "../api";
import { aufgaben, ConfirmDialog } from "@schule/kern/src/ui/common";
import { RichText } from "./content/richText";
import { ExampleOpener } from "@schule/luecken/src/ui/ExampleSheet";
import { LevelChoice, preselectLevel } from "./LevelChoice";
import { CountSeg, History, RunCounts, RunMark, RunStrip, sureTop } from "./kid";
import type { OpenCount } from "@schule/kern/src/ui/CountSegOpen";
import { homeworkAfterRound, type HomeworkNext } from "@schule/kern/src/ui/starts";
import { PauseGate, pauseSource, type PausedRound, type Pauser } from "./pause";
import { leaveTo, leaveToPlan, nextInPlace } from "@schule/kern/src/ui/returnTo";
import { profil } from "@schule/kern/src/shared/profil";
import { PracticeRound as FramePracticeRound } from "@schule/kern/src/ui/player/RoundFrame";
import {
  FixedTaskSource, partLetter,
  type PausePos, type PlayerSnapshot, type RoundCard, type RoundPause, type RoundRecord, type RoundSource, type SeriesPart,
} from "@schule/kern/src/ui/player/types";

export { FixedTaskSource, partLetter };
export type { PausePos, PlayerSnapshot, RoundCard, RoundPause, RoundRecord, RoundSource, SeriesPart };

/** Eine Runde: der Rahmen des Kerns (Ansichten melden sich über ui/exercise an) */
export const PracticeRound = FramePracticeRound;

// ---------------------------------------------------------------------------
// Rundenende

export interface RoundSummary {
  /** Übung bzw. Serie (Kicker oben) */
  title?: string;
  solved: number;
  total: number;
  outcomes: Outcome[];
  /** geübte Stufen in Reihenfolge (mehrere, wenn das Kind gewechselt hat); leer = ohne Stufen */
  levels: Level[];
  /** Stufen der Übung (für „eine Stufe höher/leichter“); fehlt = ohne Stufenwechsel */
  blockLevels?: Level[];
  /** in dieser Runde NEU sicher gewordene Stufe (Lernstand-Regel, 0 = keine) – nur dann „Stufe sicher“ und „Eine Stufe höher“ */
  newSure: Level | 0;
  mistakes: RoundMistake[];
  /** Aufgabenserie: Marken je Teil */
  parts?: { label: string; outcomes: Outcome[] }[];
  /** Punkte in Prozent (nur intern/Lehrkraft) */
  score: number;
  /** Satz zum Ziel am Ende einer Runde „bis ich sicher bin“: sure = Ziel erreicht, near = noch nicht ganz, below = unten geblieben */
  closing?: { kind: "sure" | "near" | "below"; text: string };
}

/** Zusammenfassung aus dem, was die Runde ergeben hat */
export function roundSummary(record: RoundRecord, options: { title?: string; blockLevels?: Level[]; newSure?: Level | 0; parts?: readonly SeriesPart[]; withLevels?: boolean } = {}): RoundSummary {
  const levels = options.withLevels === false ? [] : record.levels.filter((level, index, list) => index === 0 || list[index - 1] !== level);
  return {
    title: options.title,
    solved: record.outcomes.filter((outcome) => outcome !== "failed").length,
    total: record.outcomes.length,
    outcomes: record.outcomes,
    levels,
    blockLevels: options.blockLevels,
    newSure: options.newSure ?? 0,
    mistakes: record.mistakes,
    parts: options.parts && options.parts.length > 1 ? options.parts.map((part, index) => ({ label: `Teil ${partLetter(index)}`, outcomes: record.outcomes.slice(part.at, part.at + part.count) })) : undefined,
    score: runScore(record.outcomes.map((outcome, index) => ({ level: record.levels[index] ?? 1, outcome }))),
  };
}

/** Aufgaben einer Sitzung als Lernstand-Aufgaben (ohne ähnliche Aufgaben); run = Nummer der Runde im Besuch */
export function sessionLsItems(items: readonly ItemResultLike[], block: { levels: readonly Level[] }, run: number): LsItem[] {
  return items.filter((item) => !item.twin).map((item) => ({ level: clampLevel(item.level, block.levels), ok: item.outcome !== "failed", first: item.outcome === "first", at: "", run }));
}
type ItemResultLike = { level: Level; outcome: Outcome; twin?: true };

/**
 * Runde einer Übung: Stufe NEU sicher gegenüber dem Stand vorher (Lernstand-Regel). Hier lokal aus den Aufgaben dieser
 * Sitzung (+ frühere Runden des Besuchs in `earlier`) – für Lehrkräfte und öffentliche Pläne ohne Server-Stand. Angemeldete
 * Kinder: SavedRoundEnd ersetzt das durch den Stand, den der Server nach dem Speichern liefert (alle gespeicherten Runden).
 */
export function summarize(session: BlockSession, before: { sureLevel?: number } | null, record: RoundRecord, title?: string, earlier: readonly LsItem[] = []): RoundSummary {
  const levels = session.block.levels;
  const run = (earlier.at(-1)?.run ?? 0) + 1;
  const top = sureTopOf([...earlier, ...sessionLsItems(session.items, session.block, run)], levels);
  const was = Math.max(before?.sureLevel ?? 0, sureTopOf(earlier, levels));
  return roundSummary(record, { title, blockLevels: levels, newSure: top > was ? top : 0 });
}

/** Stufe, die diese Runde nach Serverstand neu sicher geworden ist (0 = keine) */
export function newSureFrom(stand: readonly RoundStand[] | undefined, blockId: string | null | undefined): Level | 0 {
  const own = blockId ? stand?.find((entry) => entry.blockId === blockId) : undefined;
  return own && own.after.sureLevel > own.before.sureLevel ? own.after.sureLevel : 0;
}

/** Wie es nach der Runde weitergeht (genau ein Hauptknopf; KINDER-SPEC §2.5 + ENTSCHEIDUNGEN) */
export interface RoundActions {
  onAgain: () => void;
  /** „Andere Stufe“ (fehlt bei Runden ohne Stufen bzw. mit fester Stufe) */
  onChoose?: () => void;
  onDone: () => void;
  /** neue Runde eine Stufe höher bzw. leichter / mit Tipp (fehlt = geht hier nicht) */
  onLevel?: (level: Level) => void;
  onHintRound?: () => void;
  doneLabel?: string;
}

type NextStep = { label: string; run: () => void; href?: string; tag?: string };

function nextStep(summary: RoundSummary, actions: RoundActions, homework: HomeworkNext | null | undefined, noRepeat = false, againLabel = "Noch eine Runde"): NextStep {
  // Übung zurückgezogen: nichts zu wiederholen
  if (noRepeat) return { label: actions.doneLabel ?? "Fertig", run: actions.onDone };
  if (homework) {
    if (homework.done && homework.next) return { label: homework.next.label, run: () => nextInPlace(homework.next!.href), href: homework.next.href, tag: "Teil erledigt" };
    if (homework.done) return { label: "Zur Startseite", run: actions.onDone, tag: "Hausaufgabe erledigt" };
    return { label: "Weiter mit der Hausaufgabe", run: actions.onAgain };
  }
  const levels = summary.blockLevels;
  const level = summary.levels.at(-1);
  const ratio = summary.total ? summary.solved / summary.total : 0;
  if (levels && level && actions.onLevel) {
    const max = levels[levels.length - 1];
    const min = levels[0];
    if (summary.newSure && summary.newSure === level && level < max) return { label: `Eine Stufe höher: ${LEVEL_LABELS[(level + 1) as Level]}`, run: () => actions.onLevel!((level + 1) as Level) };
    if (ratio <= 1 / 3 && level > min) return { label: "Leichter weiter üben", run: () => actions.onLevel!((level - 1) as Level) };
  }
  if (ratio <= 1 / 3 && actions.onHintRound && (!levels || !level || level === levels[0])) return { label: "Mit Tipp noch 3 Aufgaben", run: actions.onHintRound };
  return { label: againLabel, run: actions.onAgain };
}

export function RoundEnd({ summary, previous, homework, children, noRepeat = false, againLabel = "Noch eine Runde", ...actions }: RoundActions & {
  /** Text des Wiederholen-Knopfs (z. B. „Noch eine Runde fürs Team“) */
  againLabel?: string;
  /** Übung zurückgezogen: weder „Noch eine Runde“ noch „Andere Stufe“ */
  noRepeat?: boolean;
  summary: RoundSummary;
  /** frühere Runden dieser Übung, neueste zuerst (alle Stufen; verglichen wird nur mit derselben Stufe) */
  previous?: HistoryRun[] | null;
  /** Hausaufgabe: erledigt? nächster Teil? (undefined = keine Hausaufgabe, null = wird geladen) */
  homework?: HomeworkNext | null;
  children?: ReactNode;
}) {
  const level = summary.levels.at(-1);
  const levelWord = summary.levels.length ? " · auf " + summary.levels.map((item) => LEVEL_LABELS[item]).join(", dann ") : "";
  // Vergleich nur mit Runden derselben Stufe – und nicht, wenn heute die Stufe gewechselt wurde
  const oneLevel = summary.levels.length === 1;
  const same = oneLevel && level && previous ? previous.filter((run) => run.level === level) : [];
  const last = same[0];
  const ratio = summary.total ? summary.solved / summary.total : 0;
  const lastRatio = last && last.total ? last.correct / last.total : 0;
  const better = !!last && ratio > lastRatio;
  const best = same.length > 0 && summary.total > 0 && same.every((run) => ratio > (run.total ? run.correct / run.total : 0));
  // Rundenlob ohne das Wort „sicher“: viel richtig, aber die Stufe ist (noch) nicht neu sicher geworden – und kein „so viele wie noch nie“ daneben
  const praise = summary.total >= 3 && ratio >= 0.8 && !best;
  // Fehlerarten mit derselben Regel (bzw. demselben Code) zusammenführen, dann getrennt: noch offen / selbst gemerkt
  const merged: RoundMistake[] = [];
  for (const item of summary.mistakes) {
    const found = merged.find((entry) => entry.code === item.code || (!!item.rule && entry.rule === item.rule));
    if (found) { found.n += item.n; found.fixed += item.fixed; }
    else merged.push({ ...item });
  }
  const open = merged.filter((item) => item.n - item.fixed > 0).sort((a, b) => (b.n - b.fixed) - (a.n - a.fixed)).slice(0, 2);
  // „selbst gemerkt“ nur, wenn Nutrotto das Verbessern nicht schon lobt – sonst steht es doppelt da
  const hints = learningHints(summary, previous);
  const noticed = hints[0]?.kind === "fixed" ? [] : merged.filter((item) => item.fixed > 0).slice(0, 3);
  const waiting = homework === null;
  const step = waiting ? null : nextStep(summary, actions, homework, noRepeat, againLabel);
  const showAgain = !noRepeat && step && step.label !== againLabel && step.label !== "Weiter mit der Hausaufgabe";
  // Lernverhalten benennen (selbst verbessert, schwerer gewagt, aufgefrischt, drangeblieben) – nur ein Satz, mit Nutrotto bis Kl. 10
  const mascot = showNutrotto();
  return (
    <div className="practice-end">
      <div className="end-card">
        {step?.tag && <span className="tag free end-tag"><Check size={14} strokeWidth={3} aria-hidden="true" /> {step.tag}</span>}
        {(summary.title || levelWord) && <p className="end-kicker"><RichText text={summary.title} />{levelWord}</p>}
        <h1><span className="end-number">{summary.solved}</span> von {summary.total} geschafft</h1>
        {summary.parts ? (
          <div className="end-parts">
            {summary.parts.map((part) => (
              <p key={part.label} className="end-part"><span className="end-part-label">{part.label}</span><RunStrip outcomes={part.outcomes} size={28} animate /></p>
            ))}
          </div>
        ) : <RunStrip outcomes={summary.outcomes} animate />}
        <RunCounts outcomes={summary.outcomes} />

        {hints.length > 0 && (mascot
          ? <div className="end-habit"><NutrottoSays mood={summary.newSure ? "wave" : "happy"} size={64}>{hints[0].text}</NutrottoSays></div>
          : <div className="end-habit plain">{hints.slice(0, 1).map((h) => <p key={h.kind} className="end-line"><Sprout size={18} aria-hidden="true" /> {h.text}</p>)}</div>)}

        <div className="end-boxes">
          {summary.closing && (
            <p className={"end-box closing " + summary.closing.kind} role="status">
              {summary.closing.kind === "sure" ? <Star size={20} aria-hidden="true" /> : <TrendingUp size={20} aria-hidden="true" />} {summary.closing.text}
            </p>
          )}
          {summary.newSure !== 0
            ? !(summary.closing?.kind === "sure") && <p className="end-box star"><Star size={20} aria-hidden="true" /> Stufe {LEVEL_LABELS[summary.newSure as Level]} neu sicher</p>
            : praise && !summary.closing && <p className="end-box star"><Star size={20} aria-hidden="true" /> {summary.solved} von {summary.total} richtig, stark!</p>}
          {best && <p className="end-box star"><Star size={20} aria-hidden="true" /> So viele wie noch nie: {summary.solved} von {summary.total}{level ? ` auf ${LEVEL_LABELS[level]}` : ""}</p>}
          {oneLevel && level && previous && previous.length > 0 && (
            last ? (
              <div className="end-box compare">
                {better && <TrendingUp size={20} aria-hidden="true" className="compare-ic" />}
                <span className="compare-text">
                  <span>{better ? `Letztes Mal ${last.correct} von ${last.total}, heute ${summary.solved} von ${summary.total}` : `Letztes Mal ${last.correct} von ${last.total} auf ${LEVEL_LABELS[level]}`}</span>
                </span>
                {better && <History runs={[...same.slice(0, 4).reverse(), { correct: summary.solved, total: summary.total }]} />}
              </div>
            ) : <p className="end-box compare">Erste Runde auf {LEVEL_LABELS[level]}</p>
          )}
          {open.length > 0 && (
            <div className="end-box watch">
              <p className="watch-head">Darauf achten</p>
              {open.map((item) => (
                <div key={item.code} className="watch-item">
                  <p><span className="fb-tag">{item.tag}</span> <span className="muted">{item.fixed ? `${item.n - item.fixed}× mit Lösungsweg · ${item.fixed}× selbst gemerkt` : `${item.n - item.fixed}×`}</span></p>
                  {item.rule && <p className="watch-rule"><RichText text={item.rule} /></p>}
                </div>
              ))}
            </div>
          )}
          {/* derselbe Fehler nur einmal: was schon unter „Darauf achten“ steht, fehlt hier */}
          {noticed.filter((item) => !open.some((o) => o.code === item.code)).length > 0 && (
            <p className="end-box noticed"><RunMark outcome="second" size={26} /> <span>Hast du selbst gemerkt: {noticed.filter((item) => !open.some((o) => o.code === item.code)).map((item) => `${item.tag} (${item.fixed}×)`).join(", ")}</span></p>
          )}
        </div>
        {children}
        <div className="end-actions">
          {step
            ? <button type="button" className="button primary big end-main" onClick={step.run}>{step.label} <ChevronRight size={22} aria-hidden="true" /></button>
            : <span className="end-main-wait" aria-hidden="true" />}
          <div className="end-links">
            {showAgain && <button type="button" className="link-button" onClick={actions.onAgain}>{againLabel}</button>}
            {!noRepeat && actions.onChoose && <button type="button" className="link-button" onClick={actions.onChoose}>Andere Stufe</button>}
            {step?.run !== actions.onDone && <button type="button" className="link-button" onClick={actions.onDone}>{actions.doneLabel ?? "Fertig"}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Ganze Übung zu einem Block: Stufe wählen, Runde, Ende, Speichern

type SaveState = { status: "idle" | "saving" | "saved" | "withdrawn" | "elsewhere" | "duplicate" } | { status: "error"; message: string; offline?: boolean };

/** Kindgerechte Meldung ohne Netz (Ergebnis wird automatisch erneut gesendet) */
const OFFLINE_TEXT = "Gerade gibt es keine Internetverbindung. Wir versuchen es gleich nochmal.";
/** Wiederholungen ohne Netz: beim online-Ereignis und alle 20 s, höchstens so oft */
const OFFLINE_RETRY_MS = 20_000;
const OFFLINE_RETRY_MAX = 30;

const RECENT_LIMIT = 300;
const recentKey = (userId: string, blockId: string) => `${profil.storage.dot}.recent.${userId}.${blockId}`;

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

/** Zahl aus einer alten Adresse (z. B. /6) für die Startseite auf die nächste Auswahl der Kinder runden (startet die Adresse sofort mit Stufe, bleibt die Zahl: 6 läuft mit 6) */
export const snapCount = (count: number): number => (CHILD_COUNTS as readonly number[]).reduce((best, item) => (Math.abs(item - count) < Math.abs(best - count) ? item : best), CHILD_COUNTS[0] as number);

/** Läuft die Sitzung als Runde mit offenem Ende („bis ich sicher bin“)? */
const isOpen = (session: BlockSession): boolean => session.openEnd;

/** Startseite einer Übung: Stufe (und ggf. Anzahl) wählen, dann „Los geht’s“ */
export function LevelStart({ blockId, title, place, note, count, value, mastered, backHref, backLabel = "Zurück", onChange, onStart, onCount, examples = false, open, levelExtra }: {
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
  /** Anzahl frei wählbar (CHILD_COUNTS) */
  onCount?: (count: number) => void;
  /** Zweitknopf „Erst ein Beispiel ansehen“ (Beispiele erlaubt) */
  examples?: boolean;
  /** weiterer Knopf in der Anzahl-Auswahl („bis ich sicher bin“); nur zusammen mit onCount */
  open?: OpenCount;
  /** unter der Stufenwahl (Punkteleiste des Ziels) */
  levelExtra?: ReactNode;
}) {
  // „Zählt für dein Team“ schon vor dem Start holen, damit das Band im Player sofort da ist
  useEffect(() => { prefetchBlockCounts([blockId]); }, [blockId]);
  return (
    <main className="page narrow level-start">
      <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> {backLabel}</a>
      {place && <p className="assignment-place">{place}</p>}
      <h1 className="block-title"><RichText text={title} /></h1>
      {note && <p className="assignment-note"><b>Deine Lehrkraft schreibt:</b> {note}</p>}
      <LevelChoice blockId={blockId} value={value} onChange={onChange} mastered={mastered} label="Wie schwer?" />
      {levelExtra}
      {examples && <div className="example-row"><ExampleOpener blockId={blockId} level={value} /></div>}
      <div className="start-row">
        {onCount ? <span className="start-count"><span className="start-count-label">Wie viele?</span><CountSeg counts={CHILD_COUNTS} value={count} onChange={onCount} open={open} /></span> : <span className="muted">{aufgaben(count)}</span>}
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
    >
      {(paused, pauser) => <PracticeSessionBody {...props} resume={paused} pauser={pauser} />}
    </PauseGate>
  );
}

const pauseSourceOf = (props: { blockId: string; assignmentId?: string | null; sheetId?: string | null; entryKey?: string | null; mixEntry?: boolean }) =>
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
    gesendet: () => pauser.gesendet(),
    homework: pauser.source.startsWith("hw:"),
    isSaved: () => pauser.isSaved(),
    watchSaved: (listener) => pauser.onSyncChange(listener),
  };
}

function PracticeSessionBody({ user, blockId, title, place, note, level, preselect, count: initialCount, countChoice = false, openRound, untilSure = false, assignmentId, sheetId, entryKey, mixEntry, progress, exitHref, onSaved, onRoundDone, levelLocked = false, noRepeat = false, examples = true, resume, pauser }: {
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
  /** freies Üben: Anzahl auf der Startseite wählbar (CHILD_COUNTS) */
  countChoice?: boolean;
  /** freies Üben: zusätzlich die Rundenart „bis ich sicher bin“, nur mit countChoice, nie bei Hausaufgaben mit festen Anzahlen */
  openRound?: OpenRound;
  /** die Runde startet als „bis ich sicher bin“ (Adresse …/sicher), sofern angeboten */
  untilSure?: boolean;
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
  /** Beispiele („So geht’s“) erlaubt; die Lehrkraft kann sie bei einer Hausaufgabe ausschalten (Standard: ja) */
  examples?: boolean;
}) {
  const block = getBlockDef(blockId)!;
  /** Stand vor der laufenden Runde (für „Nochmal“, „gemeistert“ und die Häkchen bei der Stufenwahl) */
  const [before, setBefore] = useState<BlockProgress | null>(progress);
  const [saved, setSaved] = useState<BlockProgress | null>(null);
  const [count, setCount] = useState(() => (countChoice && level === null ? snapCount(initialCount) : initialCount));
  const [autoHint, setAutoHint] = useState(() => !!resume?.state.autoHint);
  /** gewählte Rundenart „bis ich sicher bin“ (Startseite) bzw. laufende Runde dieser Art */
  const [until, setUntil] = useState(() => !!openRound && countChoice && (untilSure || !!resume?.state.session.until));
  const create = (state: BlockProgress | null, startLevel: Level, n: number, open = until) => (open && openRound?.offered(blockId, state)
    ? openRound.create({ block, startLevel, state, recentKeys: readRecent(user.id, blockId) })
    : new BlockSession({ block, count: n, startLevel, state, recentKeys: readRecent(user.id, blockId) }));
  const [chosen, setChosen] = useState<Level>(() => level ?? preselectLevel(blockId, progress, preselect));
  const [session, setSession] = useState<BlockSession | null>(() => (resume
    ? (openRound ? openRound.restore(block, resume.state.session, readRecent(user.id, blockId), progress) : BlockSession.restore(block, resume.state.session, readRecent(user.id, blockId)))
    : level ? create(progress, level, initialCount) : null));
  const logRef = useRef<TaskLog[]>(resume?.state.logs ?? []);
  const [round, setRound] = useState(0);
  const [record, setRecord] = useState<RoundRecord | null>(null);

  /** Stand nach der Runde: vom Server, sonst lokal berechnet (Lehrkraft, nicht gespeichert) */
  const afterRound = (current: BlockSession): BlockProgress => {
    if (saved) return saved;
    const local: BlockProgress = {
      ...current.currentState,
      sureLevel: Math.max(before?.sureLevel ?? 0, sureTopOf(sessionLsItems(current.items, block, 1), block.levels)) as Level | 0,
      mastered: Math.max(before?.mastered ?? 0, roundMastery(current.items, block)) as Level | 0,
      bestScore: Math.max(before?.bestScore ?? 0, runScore(current.items)),
      sessions: (before?.sessions ?? 0) + 1,
    };
    return openRound ? openRound.advance(before, current, local) : local;
  };

  const start = (state: BlockProgress | null, startLevel: Level, n = count, hint = false, open = until) => {
    logRef.current = [];
    setCount(n);
    setAutoHint(hint);
    setSession(create(state, startLevel, n, open));
    setRecord(null);
    setRound((value) => value + 1);
  };

  const restart = (startLevel: Level, n = initialCount, hint = false, open = until) => {
    if (!session) return;
    const next = afterRound(session);
    setBefore(next);
    setSaved(null);
    start(next, startLevel, n, hint, open);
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
        onCount={countChoice ? (n) => { setCount(n); setUntil(false); } : undefined}
        open={countChoice && openRound?.offered(blockId, before) ? { label: openRound.label, on: until, onPick: () => setUntil(true) } : undefined}
        levelExtra={openRound ? openRound.bar({ blockId, progress: before, session: null, compact: false }) : undefined}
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
        aboveTask={openRound && isOpen(session) ? () => openRound.bar({ blockId, progress: before, session, compact: true }) : undefined}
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
      summary={(() => {
        const base = summarize(session, before, record, title);
        const closing = openRound && isOpen(session) ? openRound.ending(session) : null;
        return closing ? { ...base, closing } : base;
      })()}
      historyOf={blockId}
      blockId={blockId}
      onSaved={(item) => { setSaved(item); onSaved?.(item); }}
      onAgain={() => restart(last)}
      onChoose={levelLocked ? undefined : choose}
      onLevel={levelLocked ? undefined : (next) => restart(next)}
      onHintRound={() => restart(last, 3, true, false)}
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
  /** Beitrag fürs Team bzw. die Klasse angezeigt (RoundTeamResult): Wiederholen-Knopf spricht dann vom Team */
  const [teamKind, setTeamKind] = useState<"team" | "duel" | null>(null);
  const roundBlockIds = [...new Set([...(result.mix ?? []), ...(result.blockId ? [result.blockId] : []), ...result.items.map((item) => item.blockId).filter((id): id is string => !!id)])];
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
        againLabel={teamKind === "team" ? "Noch eine Runde fürs Team" : teamKind === "duel" ? "Noch eine Runde für deine Klasse" : undefined}
      >
        {isStudent && save.status === "saved" && <RoundTeamResult blockIds={roundBlockIds} onKind={setTeamKind} />}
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

