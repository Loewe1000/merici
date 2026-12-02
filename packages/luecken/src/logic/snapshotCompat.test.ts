// Pausen-Stand v1 (früherer Player, nur noch zum Lesen) → v2 (Rahmen des Kerns): Gespeicherte v1-Stände setzen sich fort (upgradeSnapshot), der Server
// liest v1 und v2 gleich (Stelle, Phase, gezählte Ergebnisse). toV1 (v2 → v1, testkit/snapshotV1.ts) erzeugt die v1-Muster, gegen die geprüft wird
// (die Umwandlung muss verlustfrei sein, sonst ginge beim Fortsetzen etwas verloren). Aufruf: npm run test:logic (in der App).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@schule/kern/src/content/rng";
import { generateTask } from "@app/src/content/blocks/registry";
import { blockDefs } from "@app/src/content/blocks/index";
import { type Task } from "@app/src/content";
import { pausePosOf } from "@app/server/paused.ts";
import { newRun, type StepRun } from "./stepRun";
import { type PlayerSnapshotV1 } from "../ui/round";
import { toV2, upgradeSnapshot, withVerfahren } from "../ui/snapshotCompat";
import { toV1 } from "../testkit/snapshotV1";


function sample(): Task[] {
  const stride = Math.max(1, Math.floor(blockDefs.length / 40));
  const tasks: Task[] = [];
  blockDefs.forEach((def, index) => {
    if (index % stride) return;
    tasks.push(generateTask(def, def.levels[0], createRng(def.levels[0] * 1000 + 5)));
  });
  return tasks;
}
const tasks = sample();
const withAlt = (() => { for (const def of blockDefs) { for (const level of def.levels) { for (let s = 1; s < 30; s++) { const t = generateTask(def, level, createRng(level * 1000 + s)); if (t.alt) return t; } } } return null; })();

const check = (stepIdx: number, errors = 0): StepRun["tries"] => Array.from({ length: errors }, () => ({ inputs: [], verdicts: [] }));

function snap(task: Task, o: { index?: number; twin?: boolean; stepIdx?: number; errors?: number; recorded?: boolean; example?: boolean } = {}): PlayerSnapshotV1 {
  const index = o.index ?? 0;
  const key = `${index}:${task.key}`;
  const stepIdx = Math.min(o.stepIdx ?? 0, task.steps.length - 1);
  const runs = task.steps.slice(0, stepIdx + 1).map((step) => newRun(step));
  const run = runs[stepIdx];
  run.errors = o.errors ?? 0;
  if (o.errors) run.tries = check(stepIdx, o.errors);
  if (o.recorded) { run.mode = "done"; run.result = o.errors ? "second" : "first"; }
  const steps = runs.map((_, i) => ({ checks: i === stepIdx && (o.errors || o.recorded) ? [{ inputs: [], status: ["ok"], at: "2026-01-01T00:00:00.000Z", codes: [null], targeted: [false] }] : [], hintOpened: i === 0, solutionShown: false }));
  const example = o.example ? { at: "2026-01-01T00:00:00.000Z", steps: 1, total: 2 } : undefined;
  return {
    v: 1, current: { task, adjustment: null, index, ...(o.twin ? { twin: true } : {}) }, cardsSeen: index, stepIdx, runs, hintLevel: 1,
    marks: { outcomes: Array.from({ length: index }, () => "first" as const), twins: {} },
    record: { outcomes: Array.from({ length: index }, () => "first" as const), levels: Array.from({ length: index }, () => task.level), twins: [], mistakes: [], fixedSteps: 0 },
    suggested: { harder: false, easier: false }, suggestion: null, pendingEasier: null, pendingLevel: null,
    recorded: o.recorded ? key : null,
    log: { key: o.errors || o.recorded || o.example ? key : "", steps: o.errors || o.recorded || o.example ? steps : [], ...(example ? { example } : {}) },
  };
}

const cases = (task: Task) => [
  snap(task), snap(task, { index: 2 }), snap(task, { errors: 1 }), snap(task, { stepIdx: 1, errors: 1 }), snap(task, { recorded: true, stepIdx: 5 }),
  snap(task, { index: 1, twin: true, recorded: true }), snap(task, { example: true }),
];

test("v1 → v2 → v1 ist verlustfrei (Stichprobe über den Katalog)", () => {
  for (const task of tasks) for (const v1 of cases(task)) assert.deepEqual(toV1(toV2(v1)), v1, task.blockId);
});

test("v2 → v1 → v2 ist verlustfrei", () => {
  for (const task of tasks) for (const v1 of cases(task)) { const v2 = toV2(v1); assert.deepEqual(toV2(toV1(v2)), v2, task.blockId); }
});

/** Felder mit undefined fallen beim Speichern als JSON weg, das ist kein Verlust (z. B. Zeilen ohne Rechenzeichen in schriftlichen Verfahren) */
function withoutUndefined(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutUndefined);
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => [key, withoutUndefined(item)]));
  return value;
}

test("v2 ist JSON-tauglich und trägt Stelle und Zustand der Ansicht", () => {
  for (const task of tasks.slice(0, 10)) {
    const v1 = snap(task, { stepIdx: 1, errors: 2 });
    const v2 = toV2(v1);
    assert.equal(v2.v, 2);
    assert.deepEqual(JSON.parse(JSON.stringify(v2)), withoutUndefined(v2));
    assert.equal(v2.view?.pos.step, v1.stepIdx);
    assert.equal(v2.view?.pos.tries, 2);
    assert.equal(v2.current.task.kind, "luecken");
    assert.equal(v2.current.task.key, task.key, "Fingerabdruck wird mitgetragen");
  }
});

test("Server liest v1 und v2 gleich (Stelle und Ergebnisse)", () => {
  for (const task of tasks) for (const v1 of cases(task)) {
    const a = pausePosOf({ player: v1 } as never), b = pausePosOf({ player: toV2(v1) } as never);
    assert.ok(a && b, task.blockId);
    assert.deepEqual(b, a, task.blockId);
  }
});

test("Fassung nach Verfahrenswahl bleibt erhalten (nur wenn die Übung Fassungen hat)", { skip: !withAlt }, () => {
  const alt = withAlt!;
  const keys = Object.keys(alt.alt!);
  const other = keys.find((k) => k !== alt.verfahren) ?? keys[0];
  const shown = withVerfahren(alt, other);
  const v1 = snap(shown, { errors: 1 });
  assert.deepEqual(toV1(toV2(v1)), v1);
  // v2 des neuen Rahmens: Aufgabe des Rahmens ist die Schlüssel-Fassung, die gewählte steht in view.state.verfahren
  const v2 = toV2(snap(alt, { errors: 1 }));
  (v2.view!.state as { verfahren?: string }).verfahren = other;
  assert.equal(toV1(v2).current.task.verfahren, other);
  assert.deepEqual(toV1(v2).current.task.steps, alt.alt![other].steps);
});

test("v2 ohne Zustand der Ansicht (noch nichts gemeldet) → frischer Lauf in v1", () => {
  const task = tasks[0];
  const v2 = toV2(snap(task));
  delete v2.view;
  const v1 = toV1(v2);
  assert.equal(v1.stepIdx, 0);
  assert.equal(v1.runs.length, 1);
  assert.deepEqual(upgradeSnapshot(null), null);
  assert.equal(upgradeSnapshot(v1)?.v, 2);
});
