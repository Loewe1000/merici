// Stand je Block – gemeinsam für Browser und Server.
// Ein Block ist genau eine Kompetenz; jedes Kind hat pro Block eine eigene Stufe.
// Die Stufe ändert sich NIE automatisch: Das Kind wählt sie selbst. Läuft es gut oder schlecht,
// schlägt die Übungsrunde einen Wechsel nur vor (suggestLevel) – das Kind entscheidet.

import type { BlockDef, Level } from "./types";

/** Wie eine Aufgabe ausging (über alle Schritte): alles im 1. Versuch · mit 2. Versuch · mind. ein Schritt nicht gelöst */
export type Outcome = "first" | "second" | "failed";

export interface ItemResult {
  level: Level;
  outcome: Outcome;
  /** nur bei Übungsblättern (Aufgaben aus verschiedenen Blöcken): zu welchem Block die Aufgabe gehört */
  blockId?: string;
  /**
   * „Ähnliche Aufgabe“ nach einem Lösungsweg: Lernhilfe, kein Nachweis – zählt NICHT für „x von y“, Stand, Meisterung
   * und „erledigt“ (der Server lässt sie weg).
   */
  twin?: true;
  /** Zahl der Schritte der Aufgabe („Schritt 1 von 2“), nur wenn mehr als einer; fehlt = 1 (Challenges: „Mehr Schritte, mehr Punkte“) */
  steps?: number;
}

/** `steps` für ein ItemResult: nur bei Aufgaben mit mehreren Schritten gesetzt (sonst bleibt das Ergebnis unverändert) */
export const stepsOf = (task: { steps: readonly unknown[] }): { steps?: number } => (task.steps.length > 1 ? { steps: task.steps.length } : {});

export interface BlockState {
  blockId: string;
  /** zuletzt geübte Stufe (wird beim nächsten Mal vorgeschlagen) */
  level: Level;
  /** Aufgaben in Folge im 1. Versuch gelöst (auf der aktuellen Stufe) */
  streak: number;
  /** höchste gemeisterte Stufe (siehe roundMastery; geht nie verloren, „bis mittel“ schließt leicht ein), 0 = noch keine */
  mastered: Level | 0;
  attempts: number;
  /** im 1. oder 2. Versuch gelöst */
  solved: number;
  /** Punkte der besten Runde in Prozent (2 je Aufgabe im 1. Versuch, 1 im 2. Versuch) */
  bestScore: number;
  lastPracticed: string | null;
}

export const PROMOTE_AFTER = 2;
export const DEFAULT_RUN_LENGTH = 6;

export function clampLevel(level: number, levels: readonly Level[]): Level {
  const min = levels[0] ?? 1;
  const max = levels[levels.length - 1] ?? 3;
  return Math.min(max, Math.max(min, Math.round(level))) as Level;
}

export function initialBlockState(block: Pick<BlockDef, "id" | "levels">, startLevel: Level): BlockState {
  return {
    blockId: block.id,
    level: clampLevel(startLevel, block.levels),
    streak: 0,
    mastered: 0,
    attempts: 0,
    solved: 0,
    bestScore: 0,
    lastPracticed: null,
  };
}

/**
 * Trägt das Ergebnis einer Aufgabe ein. Die Stufe bleibt die der Aufgabe (keine automatische Änderung).
 * - 1. Versuch: Serie +1 (Grundlage für den Vorschlag „schwerer?“).
 * - 2. Versuch oder nicht gelöst: Serie beginnt neu.
 * Gemeistert wird eine Stufe nur über eine ganze Runde (roundMastery in applyRun), nicht über einzelne Aufgaben.
 */
export function applyOutcome(state: BlockState, item: ItemResult, block: Pick<BlockDef, "levels">, now = new Date().toISOString()): BlockState {
  const base = clampLevel(item.level, block.levels);
  const streak = item.outcome === "first" ? (base === state.level ? state.streak : 0) + 1 : 0;
  return {
    ...state,
    level: base,
    streak,
    attempts: state.attempts + 1,
    solved: state.solved + (item.outcome === "failed" ? 0 : 1),
    lastPracticed: now,
  };
}

/** Meisterung: mindestens so viele Aufgaben einer Stufe in einer Runde … */
export const MASTERY_MIN_TASKS = 3;
/** … davon mindestens dieser Anteil ohne Lösungsweg geschafft (5 von 6, 4 von 5, 8 von 10, 3 von 3) */
export const MASTERY_RATIO = 0.8;

/**
 * Höchste Stufe, die diese Runde meistert (0 = keine): je Stufe mindestens MASTERY_MIN_TASKS Aufgaben, davon
 * ≥ MASTERY_RATIO im 1. oder 2. Versuch gelöst. Ähnliche Aufgaben (twin) zählen nicht.
 */
export function roundMastery(items: readonly ItemResult[], block: Pick<BlockDef, "levels">): Level | 0 {
  let best: Level | 0 = 0;
  for (const level of block.levels) {
    const own = items.filter((item) => !item.twin && clampLevel(item.level, block.levels) === level);
    if (own.length < MASTERY_MIN_TASKS) continue;
    const solved = own.filter((item) => item.outcome !== "failed").length;
    if (solved / own.length >= MASTERY_RATIO - 1e-9 && level > best) best = level;
  }
  return best;
}

/** Vorschlag nach einer Aufgabe: „schwerer?“ nach PROMOTE_AFTER Treffern in Folge, „leichter?“ siehe suggestLevel. */
export type LevelSuggestion = {
  direction: "harder" | "easier";
  level: Level;
  /** eigene Frage und Knöpfe statt „Läuft gut. Möchtest du schwerere?“ (Runde „bis ich sicher bin“: Weiter auf der Zielstufe?) */
  text?: { question: string; yes: string; no: string };
} | null;

/** „leichter?“ frühestens nach so vielen Aufgaben der Runde */
export const EASIER_FROM = 3;

/**
 * Vorschlag nach der letzten Aufgabe (outcomes = alle Ergebnisse dieser Runde, die letzte zuletzt):
 * - „schwerer?“: PROMOTE_AFTER in Folge im 1. Versuch auf dieser Stufe (in dieser Runde).
 * - „leichter?“: erst ab der EASIER_FROM. Aufgabe, wenn die letzte nicht gelöst war UND (die davor auch nicht ODER
 *   2 der letzten 3 nicht gelöst). Einzelne Ausrutscher lösen keinen Vorschlag aus.
 * Die Oberfläche zeigt je Richtung höchstens einen Vorschlag pro Runde.
 */
export function suggestLevel(state: BlockState, outcomes: readonly Outcome[], block: Pick<BlockDef, "levels">): LevelSuggestion {
  const max = block.levels[block.levels.length - 1];
  const min = block.levels[0];
  const last = outcomes[outcomes.length - 1];
  // „schwerer?“ nur nach Treffern IN DIESER Runde (nicht gleich bei Aufgabe 1 wegen einer Serie von früher)
  const inRound = outcomes.length >= PROMOTE_AFTER && outcomes.slice(-PROMOTE_AFTER).every((outcome) => outcome === "first");
  if (last === "first" && inRound && state.streak > 0 && state.streak % PROMOTE_AFTER === 0 && state.level < max) {
    return { direction: "harder", level: (state.level + 1) as Level };
  }
  if (last === "failed" && state.level > min && outcomes.length >= EASIER_FROM) {
    const recent = outcomes.slice(-3);
    const twoInRow = outcomes[outcomes.length - 2] === "failed";
    if (twoInRow || recent.filter((outcome) => outcome === "failed").length >= 2) return { direction: "easier", level: (state.level - 1) as Level };
  }
  return null;
}

/** Punkte einer Runde in Prozent: 2 je Aufgabe im 1. Versuch, 1 im 2. Versuch. */
export function runScore(all: readonly ItemResult[]): number {
  const items = all.filter((item) => !item.twin);
  if (!items.length) return 0;
  const points = items.reduce((sum, item) => sum + (item.outcome === "first" ? 2 : item.outcome === "second" ? 1 : 0), 0);
  return Math.round((points / (items.length * 2)) * 100);
}

/** Wendet eine ganze Runde an (Server und Selbsttests). */
export function applyRun(state: BlockState, all: readonly ItemResult[], block: Pick<BlockDef, "levels">, now = new Date().toISOString()): BlockState {
  const items = all.filter((item) => !item.twin);
  let next = state;
  for (const item of items) next = applyOutcome(next, item, block, now);
  const mastered = Math.max(state.mastered, roundMastery(items, block)) as Level | 0;
  return { ...next, mastered, bestScore: Math.max(state.bestScore, runScore(items)) };
}

// ---------------------------------------------------------------------------
// Fehlerarten (für „Darauf achten“, Verlauf und Lehrkraft): stabiler Code je Fehlvorstellung

/**
 * Code einer Fehlermeldung: MistakeDetail.code, sonst das Stichwort (tag) normalisiert – klein, ohne Ziffern und
 * Sonderzeichen, ohne Bindestrich am Rand („10-mal“ → „mal …“; dynamische Zahlen im Stichwort zählen so als derselbe Fehler).
 * null = unbekannter Fehler.
 */
export function mistakeCode(detail: { code?: string; tag?: string } | null | undefined): string | null {
  if (!detail) return null;
  if (detail.code && detail.code.trim()) return detail.code.trim().slice(0, 60);
  const tag = (detail.tag ?? "").toLowerCase().normalize("NFKC").replace(/[0-9]/g, " ").replace(/[^\p{L}\s-]/gu, " ").replace(/\s+/g, " ").trim().replace(/^[-\s]+|[-\s]+$/g, "");
  return tag ? tag.slice(0, 60) : null;
}

/** Fehlerart einer Runde (Zusammenfassung ohne Eingaben): Code, Stichwort, Regel, wie oft, davon selbst verbessert */
export interface RoundMistake {
  code: string;
  tag: string;
  rule?: string;
  /** Aufgaben(schritte) mit diesem Fehler im 1. oder 2. Versuch */
  n: number;
  /** davon im 2. Versuch selbst verbessert */
  fixed: number;
}

/** höchstens so viele Fehlerarten je Runde speichern */
export const MAX_ROUND_MISTAKES = 5;

const LEVEL_WORD: Record<number, string> = { 1: "leicht", 2: "mittel", 3: "schwer" };

/** Hinweis „Bitte auf Stufe … üben.“; bei Übungen mit nur einer Stufe ohne Stufe */
export function practiceNote(block: Pick<BlockDef, "levels"> | undefined, level: number): string {
  return block && block.levels.length <= 1 ? "Bitte noch einmal üben." : `Bitte auf Stufe ${LEVEL_WORD[level] ?? "leicht"} üben.`;
}
