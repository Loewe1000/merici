// Gemischte Runde (Eintrag „ganzer Abschnitt/ganzes Kapitel, gemischt“ eines Trainingsplans): Aufgaben aus mehreren
// Übungen in zufälliger, gleichmäßig verteilter Reihenfolge, alle auf der gewählten Stufe (je Übung begrenzt).
// Vorschläge „schwerer?/leichter?“ wie bei einer Übung – sie beziehen sich auf die gewählte Stufe der ganzen Runde.
import {
  applyOutcome, clampLevel, createRng, contextOf, drawFresh, generateTask, getBlockDef, stepsOf, suggestLevel,
  type Adjustment, type BlockState, type ItemResult, type Level, type LevelSuggestion, type Outcome, type Rng, type Task,
} from "../content";
import type { RoundSource } from "@schule/luecken/src/ui/Player";
import { partOrder, type MixPart } from "@schule/kern/src/shared/mixParts";

const ALL_LEVELS: Level[] = [1, 2, 3];

/** n Übungen aus der Liste: jede kommt vor (bei n ≥ Anzahl), sonst gleichmäßig verteilt; Reihenfolge gemischt */
export function mixOrder(blockIds: readonly string[], count: number, rng: Rng): string[] {
  const ids = blockIds.filter((id) => getBlockDef(id));
  if (!ids.length) return [];
  const shuffled = [...ids];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  // dieselbe gemischte Folge wiederholt: jede Übung kommt vor, nie zweimal direkt nacheinander (ab zwei Übungen)
  const out: string[] = [];
  while (out.length < count) out.push(...shuffled.slice(0, count - out.length));
  return out;
}

export class MixSession implements RoundSource {
  readonly blockIds: string[];
  readonly count: number;
  readonly items: ItemResult[] = [];
  readonly startLevel: Level;
  readonly setLevel?: (level: Level) => void;
  private readonly order: string[];
  /** eigene Stufe je Übung („Runde für heute“) */
  private readonly levelOf: ReadonlyMap<string, Level>;
  private readonly rng: Rng;
  private readonly seen: Set<string>;
  /** Inhaltsschlüssel der Sitzung (Wiederholungssperre) */
  private readonly seenContent = new Set<string>();
  private readonly asked: string[] = [];
  /** Sachkontexte der bisherigen Aufgaben (gegen Kontext-Wiederholungen) */
  private contexts: string[] = [];
  private current: { task: Task; adjustment: Adjustment; index: number } | null = null;
  private state: BlockState;
  private lastLevel: Level | null = null;

  constructor({ blockIds, count, level, parts, fixed = false, recentKeys, seed, restore }: {
    blockIds: readonly string[];
    count: number;
    level: Level;
    /** eigene Stufe und Anzahl je Übung; bei anderer Gesamtzahl (count) gilt nur die Stufe */
    parts?: readonly MixPart[];
    /** Stufe fest: keine Vorschläge zum Wechseln */
    fixed?: boolean;
    recentKeys?: Iterable<string>;
    seed?: number;
    /** pausierte Runde fortsetzen (gleiche Reihenfolge, gleiche laufende Aufgabe) */
    restore?: MixSnapshot;
  }) {
    this.rng = createRng(seed);
    this.order = restore ? restore.order.filter((id) => getBlockDef(id))
      : parts && parts.reduce((n, part) => n + part.count, 0) === count ? partOrder(parts.filter((part) => getBlockDef(part.blockId)), this.rng) : mixOrder(blockIds, count, this.rng);
    this.levelOf = new Map(parts?.map((part) => [part.blockId, part.level]));
    this.blockIds = [...new Set(this.order)];
    this.count = this.order.length;
    this.seen = new Set(recentKeys ?? []);
    this.startLevel = level;
    this.state = { blockId: "mix", level, streak: 0, mastered: 0, attempts: 0, solved: 0, bestScore: 0, lastPracticed: null };
    if (restore) {
      this.items.push(...restore.items);
      this.state = restore.state;
      for (const key of restore.asked) { this.seen.add(key); this.asked.push(key); }
      this.current = restore.current;
      this.contexts = restore.contexts ? [...restore.contexts] : restore.current && contextOf(restore.current.task) ? [contextOf(restore.current.task)!] : [];
      this.lastLevel = restore.lastLevel;
    }
    if (!fixed) {
      this.setLevel = (next: Level) => {
        const chosen = clampLevel(next, ALL_LEVELS);
        if (chosen === this.state.level) return;
        this.state = { ...this.state, level: chosen, streak: 0 };
        this.current = null;
      };
    }
  }

  get finished(): boolean {
    return this.items.length >= this.count;
  }

  get solvedCount(): number {
    return this.items.filter((item) => item.outcome !== "failed").length;
  }

  /** gewählte Stufe (für „Nochmal“) */
  get level(): Level {
    return this.state.level;
  }

  next() {
    if (this.finished) return null;
    if (!this.current) {
      const index = this.items.length;
      const def = getBlockDef(this.order[index])!;
      const level = clampLevel(this.levelOf.get(def.id) ?? this.state.level, def.levels);
      const task = drawFresh(() => generateTask(def, level, this.rng, this.seen), this.asked[this.asked.length - 1], this.seenContent, 40, this.contexts);
      this.seen.add(task.key);
      this.asked.push(task.key);
      const adjustment: Adjustment = this.lastLevel !== null && this.state.level !== this.lastLevel ? (this.state.level > this.lastLevel ? "harder" : "easier") : null;
      this.lastLevel = this.state.level;
      this.current = { task, adjustment, index };
    }
    return this.current;
  }

  record(outcome: Outcome): LevelSuggestion {
    const current = this.next();
    if (!current) return null;
    this.items.push({ level: current.task.level, outcome, blockId: current.task.blockId, ...stepsOf(current.task) });
    this.current = null;
    if (!this.setLevel) return null;
    this.state = applyOutcome(this.state, { level: this.state.level, outcome }, { levels: ALL_LEVELS });
    return this.finished ? null : suggestLevel(this.state, this.items.map((entry) => entry.outcome), { levels: ALL_LEVELS });
  }

  /** ähnliche Aufgabe zur gerade gelösten (gleiche Übung, gleiche Stufe), zählt nicht */
  twin(level: Level, blockId?: string): Task | null {
    const def = getBlockDef(blockId ?? this.order[Math.max(0, this.items.length - 1)]);
    if (!def) return null;
    const chosen = clampLevel(level, def.levels);
    const task = drawFresh(() => generateTask(def, chosen, this.rng, this.seen), this.asked[this.asked.length - 1], this.seenContent, 40, this.contexts);
    this.seen.add(task.key);
    this.asked.push(task.key);
    return task;
  }

  askedKeys(): string[] {
    return [...this.asked];
  }

  /** Zustand zum Pausieren (JSON-tauglich) */
  snapshot(): MixSnapshot {
    return { order: [...this.order], items: [...this.items], state: this.state, asked: [...this.asked], contexts: [...this.contexts], current: this.current, lastLevel: this.lastLevel };
  }
}

export interface MixSnapshot {
  order: string[];
  items: ItemResult[];
  state: BlockState;
  asked: string[];
  contexts?: string[];
  current: { task: Task; adjustment: Adjustment; index: number } | null;
  lastLevel: Level | null;
}
