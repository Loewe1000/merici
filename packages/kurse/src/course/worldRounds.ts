import type { Task, WorldCase } from "./engine.ts";
import { instantiateWorld } from "./worldVariants.ts";

/** The playable part of an instantiated world as an evaluation case. */
function caseOf(world: Task, id: string, name: string): WorldCase {
  return {
    id,
    name,
    world: world.world,
    start: world.start,
    goal: world.goal,
    carrots: world.carrots,
    bridges: world.bridges,
    switches: world.switches,
    stations: world.stations,
    babies: world.babies,
    nest: world.nest,
    burrows: world.burrows,
    turnips: world.turnips,
    heights: world.heights,
    inputs: world.inputs,
    initialVariables: world.initialVariables,
    expected: world.expected,
    universeSetup: world.universeSetup,
  };
}

/**
 * The graded task of one round. Usually exactly the learner's visible world.
 * Tasks whose result is a single answer (search, verdicts, keys) set
 * `requirements.extraRounds`: the server then also grades hidden random
 * rounds, so guessing a constant answer no longer passes. World tasks also
 * grade their authored rounds. Case 0 is always the visible world.
 */
export function gradedRound(source: Task, seed: number): Task {
  const visible = instantiateWorld(source, seed);
  const extra = source.requirements?.extraRounds ?? 0;
  // In variable worlds every authored round is a test case (edge cases, other sizes);
  // a task may opt out with authoredCases: false. Garden cases are templates.
  const authoredOn =
    source.requirements?.authoredCases ??
    (!!source.universe && !!source.variableWorld);
  const authored = authoredOn
    ? (source.cases ?? []).map((item, i) => ({ ...item, id: `fall-${i + 1}` }))
    : [];
  if (!extra && !authored.length) return { ...visible, cases: undefined };
  return {
    ...visible,
    cases: [
      caseOf(visible, "deine-welt", "Deine Welt"),
      ...authored,
      ...Array.from({ length: extra }, (_, i) =>
        caseOf(
          instantiateWorld(source, (seed + 7919 * (i + 1)) >>> 0, {
            allowEmpty: true,
            testRound: true,
          }),
          `weitere-welt-${i + 1}`,
          `Weitere Zufallswelt ${i + 1}`,
        ),
      ),
    ],
  };
}
