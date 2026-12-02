// Durchführung eines Übungsblatts (konkrete Aufgaben der Lehrkraft) als Aufgabenquelle für den Player.
//   fixed              → genau die gespeicherten Aufgaben in Reihenfolge
//   variant-same-level → je Aufgabe eine neue Variante desselben Blocks auf derselben Stufe
//   variant-free-level → je Aufgabe eine neue Variante; die Stufe wählt das Kind (auf den Block begrenzt),
//                        mit Vorschlägen „schwerer?/leichter?“ wie bei den Aufgabenserien
import {
  activeMethodPrefs, activeNameGuard, applyOutcome, clampLevel, contextOf, createRng, generateTask, getBlockDef, guardTask, resolveMethods, stepsOf, suggestLevel,
  type Adjustment, type BlockState, type ItemResult, type Level, type LevelSuggestion, type Outcome, type Rng, type Task,
} from "../content";
import type { Worksheet } from "../shared/api-types";
import type { RoundSource } from "@schule/luecken/src/ui/Player";

const ALL_LEVELS: Level[] = [1, 2, 3];

export class WorksheetSession implements RoundSource {
  readonly worksheet: Worksheet;
  readonly count: number;
  readonly items: ItemResult[] = [];
  /** nur im Modus „Stufe wählt das Kind“ */
  readonly setLevel?: (level: Level) => void;
  private readonly rng: Rng;
  private readonly seen: Set<string>;
  private readonly asked: string[] = [];
  private readonly contexts: string[] = [];
  private current: { task: Task; adjustment: Adjustment; index: number } | null = null;
  /** gewählte Stufe (Modus variant-free-level) samt Serie für die Vorschläge */
  private state: BlockState;
  private lastLevel: Level | null = null;
  readonly startLevel: Level;

  constructor({ worksheet, level = 1, recentKeys, seed, restore }: { worksheet: Worksheet; level?: Level; recentKeys?: Iterable<string>; seed?: number; restore?: WorksheetSnapshot }) {
    this.worksheet = worksheet;
    this.count = worksheet.items.length;
    this.rng = createRng(seed);
    this.seen = new Set(recentKeys ?? []);
    for (const item of worksheet.items) this.seen.add(item.task.key);
    this.startLevel = worksheet.mode === "variant-free-level" ? level : 1;
    this.state = { blockId: worksheet.id, level: this.startLevel, streak: 0, mastered: 0, attempts: 0, solved: 0, bestScore: 0, lastPracticed: null };
    if (restore) {
      this.items.push(...restore.items);
      this.state = restore.state;
      for (const key of restore.asked) { this.seen.add(key); this.asked.push(key); }
      this.current = restore.current;
      this.lastLevel = restore.lastLevel;
    }
    if (worksheet.mode === "variant-free-level") {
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

  private build(index: number): Task {
    const item = this.worksheet.items[index];
    const def = getBlockDef(item.blockId);
    // gespeicherte Aufgaben: Namenssperre und Fassung nach der Verfahrenswahl wie bei generateTask (nur Anzeige)
    if (this.worksheet.mode === "fixed" || !def) return resolveMethods(guardTask(structuredClone(item.task), activeNameGuard()), activeMethodPrefs());
    const level = this.worksheet.mode === "variant-free-level" ? clampLevel(this.state.level, def.levels) : clampLevel(item.level, def.levels);
    let task = generateTask(def, level, this.rng, this.seen);
    // nie dieselbe Aufgabe direkt nacheinander; Sachkontext nicht wie in den letzten 2 Aufgaben (soweit möglich)
    const previous = this.asked[this.asked.length - 1];
    const recent = new Set(this.contexts.slice(-2));
    for (let attempt = 0; attempt < 50 && (task.key === previous || (attempt < 15 && recent.has(contextOf(task) ?? ""))); attempt++) task = generateTask(def, level, this.rng, this.seen);
    const ctx = contextOf(task);
    if (ctx) this.contexts.push(ctx);
    this.seen.add(task.key);
    return task;
  }

  next() {
    if (this.finished) return null;
    if (!this.current) {
      const index = this.items.length;
      const task = this.build(index);
      this.asked.push(task.key);
      // Wechsel nur anzeigen, wenn das Kind die Stufe gewechselt hat (nicht, weil die Aufgaben unterschiedliche Stufen haben)
      const adjustment: Adjustment = this.setLevel && this.lastLevel !== null && this.state.level !== this.lastLevel
        ? (this.state.level > this.lastLevel ? "harder" : "easier")
        : null;
      this.lastLevel = this.state.level;
      this.current = { task, adjustment, index };
    }
    return this.current;
  }

  record(outcome: Outcome): LevelSuggestion {
    const current = this.next();
    if (!current) return null;
    const item = this.worksheet.items[current.index];
    this.items.push({ level: current.task.level, outcome, blockId: item.blockId, ...stepsOf(current.task) });
    this.current = null;
    if (!this.setLevel) return null;
    // Vorschläge beziehen sich auf die gewählte Stufe (nicht auf einzelne Blöcke)
    this.state = applyOutcome(this.state, { level: this.state.level, outcome }, { levels: ALL_LEVELS });
    return this.finished ? null : suggestLevel(this.state, this.items.map((entry) => entry.outcome), { levels: ALL_LEVELS });
  }

  askedKeys(): string[] {
    return [...this.asked];
  }

  /** Zustand zum Pausieren (JSON-tauglich) */
  snapshot(): WorksheetSnapshot {
    return { count: this.count, items: [...this.items], state: this.state, asked: [...this.asked], current: this.current, lastLevel: this.lastLevel };
  }
}

export interface WorksheetSnapshot {
  /** Anzahl der Aufgaben der Serie beim Pausieren (hat die Lehrkraft sie geändert, passt der Zustand nicht mehr) */
  count: number;
  items: ItemResult[];
  state: BlockState;
  asked: string[];
  current: { task: Task; adjustment: Adjustment; index: number } | null;
  lastLevel: Level | null;
}
