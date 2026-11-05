import { fromCode } from "../code.ts";
import {
  runProgram,
  type ConceptCheck,
  type GoalSpec,
  type Requirements,
  type Task,
} from "../engine.ts";
import type { UniverseId } from "./types.ts";

/** Authoring format for a task in a non-garden world. Programs are written in Python. */
export interface WorldTaskSpec {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  concept: string;
  difficulty: number;
  /** Authored rounds; the first is the reference round, all are evaluated. */
  setups: unknown[];
  /** Telling names of the authored cases (shown when a case fails); same order as `setups`. */
  caseNames?: string[];
  /** World commands/sensors and language features offered in the toolbox. */
  available: string[];
  /** Bewusst überflüssige Bausteine (höchstens zwei). */
  distractors?: string[];
  /** Language of starter and solution (default Python; SQL for the archive). */
  language?: "python" | "sql" | "automaton";
  starter?: string;
  solution: string;
  hint: string;
  tips: [string, string, string];
  check: {
    prompt: string;
    answer: string;
    distractors: [string, string];
    explanation: string;
    misconception: string;
  };
  role?: Task["role"];
  /** Inhaltsversion der Aufgabe (Standard 1); bei inhaltlicher Änderung erhöhen. */
  version?: number;
  requirements?: Requirements;
  maxBlocks?: number;
  /** Programmschritte bis zum Abbruch (Standard in den Welten: `WORLD_EXECUTION_LIMIT`). */
  stepLimit?: number;
  expected?: GoalSpec;
  inputs?: Task["inputs"];
}

function conceptCheck(id: string, spec: WorldTaskSpec["check"]): ConceptCheck {
  // FNV-1a spreads the correct option evenly over the three positions.
  let hash = 0x811c9dc5;
  for (const char of id)
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  const correctIndex = (hash >>> 0) % 3;
  const labels = [...spec.distractors];
  labels.splice(correctIndex, 0, spec.answer);
  return {
    id: `${id}-check`,
    prompt: spec.prompt,
    options: labels.map((label, i) => ({ id: String(i), label })),
    correct: String(correctIndex),
    explanation: spec.explanation,
    misconception: spec.misconception,
  };
}

/** The garden fields of a world task stay neutral; the world lives in universeSetup. */
const neutralWorld = ["...", "...", "..."];
const neutralStart = { x: 1, z: 1, direction: 1 as const };
const neutralExpected: GoalSpec = { position: false, collected: 0 };

export function worldTasks(
  universe: UniverseId,
  chapterId: string,
  specs: WorldTaskSpec[],
): Task[] {
  return specs.map((spec) => {
    const base: Task = {
      id: spec.id,
      title: spec.title,
      subtitle: spec.subtitle,
      description: spec.description,
      concept: spec.concept,
      difficulty: spec.difficulty,
      universe,
      ...(spec.language === "sql" || spec.language === "automaton"
        ? { languages: [spec.language] }
        : {}),
      universeSetup: structuredClone(spec.setups[0]),
      world: [...neutralWorld],
      start: { ...neutralStart },
      goal: { x: 1, z: 1 },
      carrots: [],
      available: spec.available,
      ...(spec.distractors?.length ? { distractors: [...spec.distractors] } : {}),
      hint: spec.hint,
      starter: [],
      solution: [],
      optimalSteps: 0,
      chapterId,
      role: spec.role ?? "core",
      version: spec.version ?? 1,
      tips: [...spec.tips],
      check: conceptCheck(spec.id, spec.check),
      expected: { ...neutralExpected, ...spec.expected },
      ...(spec.maxBlocks !== undefined ? { maxBlocks: spec.maxBlocks } : {}),
      ...(spec.stepLimit !== undefined ? { stepLimit: spec.stepLimit } : {}),
      ...(spec.requirements ? { requirements: spec.requirements } : {}),
      ...(spec.inputs ? { inputs: spec.inputs } : {}),
      cases: spec.setups.map((setup, index) => ({
        id: `${spec.id}-runde-${index + 1}`,
        name:
          spec.caseNames?.[index] ??
          (index ? `Runde ${index + 1}` : "Startrunde"),
        world: [...neutralWorld],
        start: { ...neutralStart },
        goal: { x: 1, z: 1 },
        carrots: [],
        universeSetup: structuredClone(setup),
        expected: { ...neutralExpected, ...spec.expected },
        ...(spec.inputs ? { inputs: spec.inputs } : {}),
      })),
    };
    const language = spec.language ?? "python";
    base.starter = spec.starter ? fromCode(spec.starter, language, base) : [];
    base.solution = fromCode(spec.solution, language, base);
    base.optimalSteps = runProgram(base, base.solution).steps;
    return base;
  });
}
