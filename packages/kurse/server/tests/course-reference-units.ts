import { taskForCase, type Task } from "../../src/course/engine.ts";

/**
 * Levels whose worlds bring their own solution (WorldCase.solution) are checked
 * world by world: each case becomes its own one-world task with its own reference.
 * Its id carries `#<case>`; the step metric of the level belongs to the first world only.
 */
export function referenceUnits(t: Task): Task[] {
  if (!t.cases?.some((item) => item.solution)) return [t];
  return t.cases.map((item, i) => {
    return {
      ...taskForCase(t, i),
      id: `${t.id}#${i}`,
      cases: [item],
      solution: item.solution ?? t.solution,
    };
  });
}
