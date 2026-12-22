// Probearbeit: Aufgaben ziehen (Plan: docs/PROBEARBEIT-PLAN.md, Abschnitt 3). Rein rechnerisch bis auf generateTask.
//   1. Quelle → Übungen mit Gewicht (und bei einem Plan fester Stufe): sectionExercises / planExercises
//   2. ownTestPlan: Übung und Stufe je Position (gleichmäßig verteilt, keine Übung zweimal direkt hintereinander,
//      „wie in der Arbeit“ von Stufe 1 bis 3, nur Stufen, die die Übung hat)
//   3. drawOwnTestItems: Aufgaben erzeugen (drawFresh wie in der gemischten Runde: keine doppelten Aufgaben)
import { arbeitLevel, type OwnTestDifficulty, type OwnTestItem, type OwnTestSpec } from "@schule/kern/src/shared/own-tests";
import { books, createRng, drawFresh, generateTask, getBlockDef, type Level, type Rng, type Task } from "../../content";
import { entryRules, planRows, type PracticeSheet } from "../../shared/api-types";
import { mixOrder } from "@schule/kern/src/ui/player/MixSession";

/** eine Übung der Probearbeit: weight = Anteil an den Aufgaben, level = feste Stufe (Plan), sonst nach Schwierigkeit */
export interface Exercise { blockId: string; weight: number; level?: Level }
/** Übung und Stufe an einer Position */
export interface PlannedTask { blockId: string; level: Level }

const ALL_LEVELS: readonly Level[] = [1, 2, 3];
const levelsOfDef = (blockId: string): readonly Level[] => getBlockDef(blockId)?.levels ?? ALL_LEVELS;

/** nächste Stufe, die die Übung hat (bei Gleichstand die leichtere) */
export function nearestLevel(levels: readonly Level[], wanted: number): Level {
  const list = levels.length ? levels : ALL_LEVELS;
  return list.reduce((best, level) => (Math.abs(level - wanted) < Math.abs(best - wanted) ? level : best), list[0]);
}

/** Übungen der gewählten Unterkapitel (Abschnitt-IDs des Katalogs); allow lässt nur freigegebene Übungen zu */
export function sectionExercises(sectionIds: readonly string[], allow: (blockId: string) => boolean): Exercise[] {
  const wanted = new Set(sectionIds);
  const out: Exercise[] = [];
  const seen = new Set<string>();
  for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections) {
    if (!wanted.has(section.id) || section.knobeln) continue;
    for (const block of section.blocks) {
      if (seen.has(block.id) || !allow(block.id) || !getBlockDef(block.id)) continue;
      seen.add(block.id);
      out.push({ blockId: block.id, weight: 1 });
    }
  }
  return out;
}

/**
 * Übungen eines Plans: je Planzeile Stufe und Gewicht aus den Regeln (Anzahl, Startstufe). Eine gemischte Zeile teilt ihr
 * Gewicht auf ihre Übungen. Aufgabenserien und Hinweise zählen nicht.
 */
export function planExercises(sheet: PracticeSheet, allow: (blockId: string) => boolean = () => true): Exercise[] {
  const ready = (blockId: string) => allow(blockId) && !!getBlockDef(blockId);
  const byBlock = new Map<string, Exercise>();
  for (const row of planRows(sheet.sections, ready)) {
    if (row.item.worksheetId) continue;
    const rules = entryRules(sheet, row.item);
    const ids = row.blockId ? [row.blockId] : row.item.blockIds.filter(ready);
    if (!ids.length) continue;
    const weight = Math.max(1, rules.count) / ids.length;
    for (const blockId of ids) {
      const known = byBlock.get(blockId);
      if (known) known.weight += weight;
      else byBlock.set(blockId, { blockId, weight, level: rules.startLevel });
    }
  }
  return [...byBlock.values()];
}

/** Aufgaben je Übung nach Gewicht (größter Rest), Summe = total; bei gleichem Rest entscheidet der Zufall */
export function apportion(weights: readonly number[], total: number, rng: Rng): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!weights.length || sum <= 0 || total <= 0) return weights.map(() => 0);
  const quotas = weights.map((weight) => (total * weight) / sum);
  const counts = quotas.map(Math.floor);
  let rest = total - counts.reduce((a, b) => a + b, 0);
  const order = quotas.map((quota, index) => ({ index, remainder: quota - Math.floor(quota) + rng() * 1e-6 })).sort((a, b) => b.remainder - a.remainder);
  for (const { index } of order) { if (rest <= 0) break; counts[index] += 1; rest -= 1; }
  return counts;
}

/** Reihenfolge nach Anzahl: immer die Übung mit den meisten offenen Aufgaben, nie dieselbe wie davor (solange es geht) */
function orderByCounts(ids: readonly string[], counts: readonly number[], rng: Rng): string[] {
  const left = [...counts];
  const out: string[] = [];
  let previous = -1;
  for (let step = 0; step < counts.reduce((a, b) => a + b, 0); step++) {
    const open = left.map((n, index) => ({ index, n })).filter((item) => item.n > 0);
    const other = open.filter((item) => item.index !== previous);
    const pool = other.length ? other : open;
    const top = Math.max(...pool.map((item) => item.n));
    const best = pool.filter((item) => item.n === top);
    const pick = best[Math.floor(rng() * best.length)].index;
    left[pick] -= 1;
    previous = pick;
    out.push(ids[pick]);
  }
  return out;
}

/** Stufe an Position index: feste Stufe der Zeile (Plan), „wie in der Arbeit“ steigend, sonst die feste Wahl */
function levelAt(exercise: Exercise | undefined, difficulty: OwnTestDifficulty, index: number, count: number, levels: readonly Level[]): Level {
  if (exercise?.level) return nearestLevel(levels, exercise.level);
  return nearestLevel(levels, difficulty === "arbeit" ? arbeitLevel(index, count) : difficulty);
}

/**
 * Übung und Stufe für jede Position der Probearbeit. Bei gleichem Gewicht (Unterkapitel) liefert mixOrder die Reihenfolge,
 * sonst die Verteilung nach Gewicht. Gibt es mehr Übungen als Aufgaben, trifft der Zufall die Auswahl.
 */
export function ownTestPlan(exercises: readonly Exercise[], spec: Pick<OwnTestSpec, "count" | "difficulty">, rng: Rng, levelsOf: (blockId: string) => readonly Level[] = levelsOfDef): PlannedTask[] {
  const merged = new Map<string, Exercise>();
  for (const exercise of exercises) {
    const known = merged.get(exercise.blockId);
    if (known) known.weight += exercise.weight;
    else if (levelsOf(exercise.blockId).length) merged.set(exercise.blockId, { ...exercise });
  }
  const list = [...merged.values()].filter((exercise) => exercise.weight > 0);
  if (!list.length) return [];
  const ids = list.map((exercise) => exercise.blockId);
  const even = list.every((exercise) => exercise.weight === list[0].weight);
  const order = even ? mixOrder(ids, spec.count, rng) : orderByCounts(ids, apportion(list.map((exercise) => exercise.weight), spec.count, rng), rng);
  return order.map((blockId, index) => ({ blockId, level: levelAt(merged.get(blockId), spec.difficulty, index, order.length, levelsOf(blockId)) }));
}

/**
 * Aufgaben erzeugen wie in der gemischten Runde (drawFresh): nie dieselbe Aufgabe direkt nacheinander, derselbe Inhalt höchstens
 * einmal. avoid = Fingerabdrücke früherer Durchgänge („Noch eine Runde“ zieht neue Aufgaben).
 */
export function drawOwnTestItems(plan: readonly PlannedTask[], rng: Rng = createRng(), avoid: Iterable<string> = []): OwnTestItem<Task>[] {
  const seen = new Set<string>(avoid);
  const seenContent = new Set<string>();
  const contexts: string[] = [];
  const items: OwnTestItem<Task>[] = [];
  let previous: string | undefined;
  for (const step of plan) {
    const def = getBlockDef(step.blockId);
    if (!def) continue;
    const task = drawFresh(() => generateTask(def, step.level, rng, seen), previous, seenContent, 40, contexts);
    seen.add(task.key);
    previous = task.key;
    items.push({ blockId: step.blockId, level: task.level, task });
  }
  return items;
}
