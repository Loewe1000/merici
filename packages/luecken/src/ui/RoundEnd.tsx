// Rundenende (Zusammenfassung, nächster Schritt) und was daraus berechnet wird.
import { learningHints } from "@app/src/ui/learningHints";
import { NutrottoSays, showNutrotto } from "@schule/kern/src/ui/Nutrotto";
import { type ReactNode } from "react";
import { Check, ChevronRight, Sprout, Star, TrendingUp } from "lucide-react";
import { BlockSession, type Outcome, type RoundMistake, clampLevel, runScore } from "@app/src/content";
import { LEVEL_LABELS, type Level } from "../content/types";
import { type HistoryRun, type RoundStand } from "@app/src/shared/api-types";
import { type LsItem, sureTopOf } from "@app/src/shared/sure";
import { RichText } from "./content/richText";
import { History, RunCounts, RunMark, RunStrip } from "@app/src/ui/kid";
import { type HomeworkNext } from "@schule/kern/src/ui/starts";
import { nextInPlace } from "@schule/kern/src/ui/returnTo";
import { partLetter, type RoundRecord, type SeriesPart } from "./round";

// ---------------------------------------------------------------------------
// Rundenende

export interface RoundSummary {
  /** Übung bzw. Serie (Kicker oben) */
  title?: string;
  solved: number;
  total: number;
  outcomes: Outcome[];
  /** ähnliche Aufgaben (zählen nicht) */
  twins: Outcome[];
  /** geübte Stufen in Reihenfolge (mehrere, wenn das Kind gewechselt hat); leer = ohne Stufen */
  levels: Level[];
  /** Stufen der Übung (für „eine Stufe höher/leichter“); fehlt = ohne Stufenwechsel */
  blockLevels?: Level[];
  /** in dieser Runde NEU sicher gewordene Stufe (Lernstand-Regel, 0 = keine) – nur dann „Stufe sicher“ und „Eine Stufe höher“ */
  newSure: Level | 0;
  mistakes: RoundMistake[];
  fixedSteps: number;
  /** Aufgabenserie: Marken je Teil */
  parts?: { label: string; outcomes: Outcome[] }[];
  /** Punkte in Prozent (nur intern/Lehrkraft) */
  score: number;
  /** Satz zum Ziel am Ende einer Runde „bis ich sicher bin“ (nur Merici): sure = Ziel erreicht, near = noch nicht ganz, below = unten geblieben */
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
    twins: record.twins,
    levels,
    blockLevels: options.blockLevels,
    newSure: options.newSure ?? 0,
    mistakes: record.mistakes,
    fixedSteps: record.fixedSteps,
    parts: options.parts && options.parts.length > 1 ? options.parts.map((part, index) => ({ label: `Teil ${partLetter(index)}`, outcomes: record.outcomes.slice(part.at, part.at + part.count) })) : undefined,
    score: runScore(record.outcomes.map((outcome, index) => ({ level: record.levels[index] ?? 1, outcome }))),
  };
}

/** Aufgaben einer Sitzung als Lernstand-Aufgaben (ohne ähnliche Aufgaben); run = Nummer der Runde im Besuch */
export function sessionLsItems(items: readonly ItemResultLike[], block: { levels: readonly Level[] }, run: number): LsItem[] {
  return items.filter((item) => !item.twin).map((item) => ({ level: clampLevel(item.level, block.levels), ok: item.outcome !== "failed", first: item.outcome === "first", at: "", run }));
}
export type ItemResultLike = { level: Level; outcome: Outcome; twin?: true };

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

export type NextStep = { label: string; run: () => void; href?: string; tag?: string };

export function nextStep(summary: RoundSummary, actions: RoundActions, homework: HomeworkNext | null | undefined, noRepeat = false, againLabel = "Noch eine Runde"): NextStep {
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
  const twinsSolved = summary.twins.filter((outcome) => outcome !== "failed").length;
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
        {summary.solved === 0 && summary.fixedSteps > 0 && <p className="end-line">{summary.fixedSteps} {summary.fixedSteps === 1 ? "Schritt" : "Schritte"} selbst verbessert</p>}
        {twinsSolved > 0 && <p className="end-line">{twinsSolved} {twinsSolved === 1 ? "ähnliche Aufgabe" : "ähnliche Aufgaben"} danach gelöst</p>}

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
