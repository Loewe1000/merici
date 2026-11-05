// Übungsrunde zu genau einem Block: gleiche Kompetenz, jede Aufgabe ein anderes Beispiel.
// Die Stufe wählt das Kind. record() liefert höchstens einen VORSCHLAG („schwerer?“ / „leichter?“);
// nur wenn das Kind zustimmt, stellt die Oberfläche mit setLevel() um.

import { createRng } from "./rng";
import { contentKey, generateTask } from "./blocks/registry";
import { applyOutcome, clampLevel, DEFAULT_RUN_LENGTH, initialBlockState, suggestLevel, type BlockState, type ItemResult, type LevelSuggestion, type Outcome } from "./progress";
import type { BlockDef, Level, Rng, Task } from "./types";

/** Kontextschlüssel einer Aufgabe (Block + task.context); undefined, wenn der Block keinen Kontext setzt. */
export const contextOf = (task: Task): string | undefined => (task.context ? `${task.blockId}|${task.context}` : undefined);

/**
 * Neue Aufgabe würfeln mit Wiederholungssperre: nie dieselbe Aufgabe (taskKey) direkt nacheinander und in der ganzen
 * Sitzung kein zweites Mal derselbe Inhalt (contentKey: ohne Namen, Funktionsnamen f/g/h…, Reihenfolge der Optionen).
 * Gelingt das nach `tries` Würfen nicht (kleine Blöcke), genügt ein anderer Inhalt als direkt davor.
 * Mit `contexts` (bisherige Kontexte der Runde, in Reihenfolge; wird ergänzt) werden unter den Versuchen Aufgaben
 * bevorzugt, deren Sachkontext (task.context) in der Runde noch nicht dran war; sonst mindestens nicht einer der
 * letzten 2; sonst gilt nur die Inhaltssperre. Es bleibt bei `tries` Versuchen (keine Endlosschleife).
 * taskKey/entry_key bleiben unverändert – contentKey und Kontext dienen nur der Sperre.
 */
export function drawFresh(generate: () => Task, previousKey: string | undefined, seenContent: Set<string>, tries = 40, contexts?: string[]): Task {
  const last = lastOf(seenContent);
  const recent = new Set(contexts ? contexts.slice(-2) : []);
  const all = new Set(contexts ?? []);
  let fallback: Task | null = null;
  let freshRecent: Task | null = null; // frischer Inhalt, Kontext nicht in den letzten 2
  let fresh: Task | null = null; // frischer Inhalt, beliebiger Kontext
  let chosen: Task | null = null;
  let task = generate();
  for (let attempt = 0; attempt <= tries; attempt++) {
    if (attempt > 0) task = generate();
    if (task.key === previousKey) continue;
    const key = contentKey(task);
    if (!seenContent.has(key)) {
      const ctx = contextOf(task);
      if (!ctx || !all.has(ctx)) { chosen = task; break; }
      fresh ??= task;
      if (!recent.has(ctx)) freshRecent ??= task;
    } else if (!fallback && key !== last) fallback = task;
  }
  const result = chosen ?? freshRecent ?? fresh ?? fallback ?? task;
  const key = contentKey(result);
  seenContent.delete(key); // zuletzt gesehen = am Ende (für den Rückgriff „anders als direkt davor“)
  seenContent.add(key);
  const ctx = contextOf(result);
  if (contexts && ctx) contexts.push(ctx);
  return result;
}
const lastOf = (set: Set<string>) => { let last: string | undefined; for (const item of set) last = item; return last; };

export interface BlockSessionOptions {
  block: BlockDef;
  count?: number;
  /** gewählte Stufe (vom Kind; vorbelegt mit der zuletzt geübten bzw. der Startstufe der Zuweisung) */
  startLevel: Level;
  state?: BlockState | null;
  /** zuletzt gesehene Aufgaben (Fingerabdrücke) */
  recentKeys?: Iterable<string>;
  seed?: number;
}

/** Stufenwechsel gegenüber der vorigen Aufgabe (nur nach Zustimmung des Kindes) */
export type Adjustment = "easier" | "harder" | null;

export interface SessionTask {
  task: Task;
  /** gegenüber der vorigen Aufgabe leichter/schwerer (weil das Kind es so gewählt hat)? */
  adjustment: Adjustment;
  /** 0-basiert */
  index: number;
}

export class BlockSession {
  readonly block: BlockDef;
  readonly count: number;
  readonly items: ItemResult[] = [];
  readonly startState: BlockState;
  private state: BlockState;
  private readonly rng: Rng;
  private readonly seen: Set<string>;
  /** Inhaltsschlüssel der Sitzung (Wiederholungssperre, ohne Namen/Funktionsnamen/Reihenfolge) */
  private readonly seenContent = new Set<string>();
  private readonly asked: string[] = [];
  /** Sachkontexte der bisherigen Aufgaben (Reihenfolge) – gegen Kontext-Wiederholungen */
  private contexts: string[] = [];
  private current: SessionTask | null = null;
  private lastLevel: Level;

  constructor(options: BlockSessionOptions) {
    this.block = options.block;
    this.count = options.count ?? DEFAULT_RUN_LENGTH;
    this.rng = createRng(options.seed);
    this.seen = new Set(options.recentKeys ?? []);
    const base = options.state ? { ...options.state } : initialBlockState(options.block, options.startLevel);
    // Die gewählte Stufe gilt – auch wenn zuletzt eine andere geübt wurde.
    const chosen = clampLevel(options.startLevel, options.block.levels);
    this.state = base.level === chosen ? base : { ...base, level: chosen, streak: 0 };
    this.startState = this.state;
    this.lastLevel = this.state.level;
  }

  get finished(): boolean {
    return this.items.length >= this.count;
  }

  get solvedCount(): number {
    return this.items.filter((item) => item.outcome !== "failed").length;
  }

  get currentState(): BlockState {
    return this.state;
  }

  /** Aktuelle Aufgabe (wird beim ersten Aufruf bzw. nach record() erzeugt). */
  next(): SessionTask | null {
    if (this.finished) return null;
    if (!this.current) {
      // harte Regel: nie dieselbe Aufgabe direkt nacheinander, kein Inhalt zweimal in der Sitzung – notfalls weiter würfeln
      const task = drawFresh(() => generateTask(this.block, this.state.level, this.rng, this.seen), this.asked[this.asked.length - 1], this.seenContent, 40, this.contexts);
      this.seen.add(task.key);
      this.asked.push(task.key);
      const adjustment: Adjustment = this.items.length === 0 ? null : task.level < this.lastLevel ? "easier" : task.level > this.lastLevel ? "harder" : null;
      this.lastLevel = task.level;
      this.current = { task, adjustment, index: this.items.length };
    }
    return this.current;
  }

  /** Ergebnis der aktuellen Aufgabe eintragen; liefert ggf. einen Vorschlag „schwerer?“ / „leichter?“. */
  record(outcome: Outcome): LevelSuggestion {
    const current = this.next();
    if (!current) return null;
    const item: ItemResult = { level: current.task.level, outcome };
    this.items.push(item);
    this.state = applyOutcome(this.state, item, this.block);
    this.current = null;
    return this.finished ? null : suggestLevel(this.state, this.items.map((entry) => entry.outcome), this.block);
  }

  /**
   * „Ähnliche Aufgabe“ nach einem Lösungsweg: gleiche Übung, gleiche Stufe wie die gerade gelöste Aufgabe, neues
   * Beispiel. Zählt nicht (kein record) – das Ergebnis trägt die Oberfläche als twin ein.
   */
  twin(level: Level): Task {
    const chosen = clampLevel(level, this.block.levels);
    const task = drawFresh(() => generateTask(this.block, chosen, this.rng, this.seen), this.asked[this.asked.length - 1], this.seenContent, 40, this.contexts);
    this.seen.add(task.key);
    this.asked.push(task.key);
    return task;
  }

  /** Das Kind hat einem Vorschlag zugestimmt (oder selbst umgestellt): ab der nächsten Aufgabe gilt diese Stufe. */
  setLevel(level: Level): void {
    const chosen = clampLevel(level, this.block.levels);
    if (chosen === this.state.level) return;
    this.state = { ...this.state, level: chosen, streak: 0 };
    this.current = null;
  }

  /** Fingerabdrücke dieser Runde (zum Merken für die nächste). */
  askedKeys(): string[] {
    return [...this.asked];
  }

  /** Zustand zum Pausieren (JSON-tauglich): Ergebnisse, Stufe, gestellte Aufgaben und die laufende Aufgabe selbst. */
  snapshot(): BlockSessionSnapshot {
    return { count: this.count, startState: this.startState, state: this.state, items: [...this.items], asked: [...this.asked], contexts: [...this.contexts], current: this.current, lastLevel: this.lastLevel };
  }

  /** Pausierte Runde fortsetzen: dieselbe laufende Aufgabe (nie neu gewürfelt), dieselben Ergebnisse und Stufe. */
  static restore(block: BlockDef, snap: BlockSessionSnapshot, recentKeys?: Iterable<string>): BlockSession {
    const session = new BlockSession({ block, count: snap.count, startLevel: snap.startState.level, state: snap.startState, recentKeys });
    session.items.push(...snap.items);
    session.state = snap.state;
    for (const key of snap.asked) { session.seen.add(key); session.asked.push(key); }
    session.current = snap.current;
    if (snap.current) session.seenContent.add(contentKey(snap.current.task));
    // ältere Snapshots kennen nur die laufende Aufgabe
    session.contexts = snap.contexts ? [...snap.contexts] : snap.current && contextOf(snap.current.task) ? [contextOf(snap.current.task)!] : [];
    session.lastLevel = snap.lastLevel;
    return session;
  }
}

/** Gesicherter Zustand einer BlockSession (pausierte Runde) */
export interface BlockSessionSnapshot {
  count: number;
  startState: BlockState;
  state: BlockState;
  items: ItemResult[];
  asked: string[];
  /** Sachkontexte der bisherigen Aufgaben (fehlt in älteren Snapshots) */
  contexts?: string[];
  current: SessionTask | null;
  lastLevel: Level;
}
