/**
 * Laufzeitmessung des Inhalts-Audits (K1 und die Rückmeldung für V). Bewusst ohne Blockly-Import,
 * damit Worker-Threads schlank starten. Alles hier ist deterministisch: gleiche
 * Seeds, gleiche Ergebnisse.
 *
 * - K1: Die Musterlösung wird wie im Spiel über `gradedRound` + `evaluateProgram`
 *   bewertet (inklusive requirements, maxBlocks, Zusatzrunden und Fälle).
 * - Zusätzlich wird die Aktionsspur der Musterlösung je Welt gezählt (nur als Info;
 *   die früheren Vielfalts-Kriterien K2/K5 sind entfallen).
 */
import { createHash } from "node:crypto";
import {
  PROGRAM_NODE_LIMIT,
  createExecution,
  evaluateProgram,
  type Program,
  type Task,
  type WorldState,
} from "../../src/course/engine.ts";
import { getTask } from "../../src/course/tasks.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { UNIVERSES } from "../../src/course/universes/index.ts";

export interface RuntimeRequest {
  ids: string[];
  seeds: number[];
  /** Level, für die zusätzlich das gerade Programm (K5) gemessen wird. */
  straightIds: string[];
}
export interface RuntimeMeasure {
  id: string;
  k1: { ok: number; total: number; cases: number; fails: { seed: number; message: string }[] };
  k2: { distinct: number; counted: number; sample: string[] };
  k5?: {
    status: "ok" | "unmeasurable";
    why?: string;
    straightNodes?: number;
    failSeeds?: number;
    tested?: number;
  };
  emptyFeedback: string;
}

const PRIMS = new Set(["move", "left", "right", "collect", "build", "interact", "putDown"]);

/** Kopie des Programms mit eindeutigen Knoten-IDs (für die Zuordnung activeId → Knoten). */
function withIds(program: Program): Program {
  let n = 0;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) o[k] = walk(x);
      if (typeof o.type === "string") o.id = `audit:${n++}`;
      return o;
    }
    return v;
  };
  return walk(program) as Program;
}
function nodeIndex(program: Program) {
  const map = new Map<string, { type: string }>();
  const walk = (v: unknown) => {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) return v.forEach(walk);
    const o = v as Record<string, unknown>;
    if (typeof o.id === "string" && typeof o.type === "string")
      map.set(o.id, o as { type: string });
    Object.values(o).forEach(walk);
  };
  walk(program);
  return map;
}

// Mitschnitt der Weltbefehle: die Universen werden einmal eingewickelt.
const commandLog: { name: string; args: unknown[] }[] = [];
let capturing = false;
const wrapped: { u: any; run: any }[] = [];
function installCapture() {
  if (wrapped.length) return;
  for (const u of UNIVERSES as any[]) {
    const original = u.run;
    wrapped.push({ u, run: original });
    u.run = (state: unknown, name: string, args: unknown[], setup: unknown) => {
      if (capturing) commandLog.push({ name, args: structuredClone(args) });
      return original.call(u, state, name, args, setup);
    };
  }
}
function removeCapture() {
  for (const { u, run } of wrapped) u.run = run;
  wrapped.length = 0;
}

interface Trace {
  ops: Program;
  final: WorldState;
}
/** Führt die Musterlösung in einer Welt aus und gibt die Spur als gerades Programm zurück. */
function traceOf(world: Task, program: Program, index: Map<string, { type: string }>): Trace {
  commandLog.length = 0;
  capturing = true;
  const out: any[] = [];
  let final: WorldState;
  try {
    const it = createExecution(
      { ...world, requirements: undefined, maxBlocks: undefined, cases: undefined },
      program,
    );
    let prev: WorldState | null = null;
    let cmd = 0;
    let outLen = 0;
    let next = it.next();
    for (;;) {
      const st = next.value;
      while (cmd < commandLog.length) {
        const c = commandLog[cmd++];
        out.push({ type: "do", name: c.name, args: c.args });
      }
      if (prev && !world.universe && st.steps > prev.steps) {
        const node = st.activeId ? index.get(st.activeId) : undefined;
        if (node && PRIMS.has(node.type))
          for (let k = prev.steps; k < st.steps; k++) out.push({ type: node.type });
      }
      const len = st.output?.length ?? 0;
      if (len > outLen) {
        for (const v of st.output.slice(outLen)) out.push({ type: "write", value: v });
        outLen = len;
      }
      prev = st;
      if (next.done) {
        final = st;
        break;
      }
      next = it.next();
    }
  } finally {
    capturing = false;
  }
  const variables = world.expected?.variables ?? {};
  for (const name of Object.keys(variables))
    if (final.variables?.[name] !== undefined)
      out.push({ type: "set", name, value: final.variables[name] });
  return { ops: out as Program, final };
}

/** Ergebnis-Schlüssel für Archiv (Abfrageergebnis) und Automat (Testwörter/Urteile). */
function resultKey(world: Task, final: WorldState): unknown {
  const u = final.universe as any;
  if (!u) return null;
  if (world.universe === "archiv") return u.result ?? null;
  if (world.universe === "automat")
    return {
      runs: (u.runs ?? []).map((r: any) => [r.word, r.accepted, r.output ?? r.emitted ?? null]),
      tape: u.tape,
      emitted: u.emitted,
      verdict: u.verdict,
    };
  return null;
}
const digest = (value: unknown) =>
  createHash("sha1").update(JSON.stringify(value) ?? "null").digest("hex").slice(0, 16);

/** Nur die Welt entscheidet: keine requirements, kein maxBlocks, nur ein Fall. */
function solvesWorldOnly(world: Task, program: Program): boolean {
  const available = [
    ...new Set([
      ...world.available,
      "move", "left", "right", "collect", "build", "interact", "putDown", "set", "write",
    ]),
  ];
  const ev = evaluateProgram(
    { ...world, cases: undefined, requirements: undefined, maxBlocks: undefined, available },
    program,
  );
  return ev.passed === ev.total;
}

export function measureTask(
  id: string,
  seeds: number[],
  straight: boolean,
): RuntimeMeasure {
  const task = getTask(id);
  if (!task) throw new Error(`Unbekanntes Level ${id}`);
  // Eine Welt darf ihre eigene Musterlösung mitbringen (z. B. Reihenfolge-Level,
  // deren Weg von der Welt abhängt); sonst gilt die Lösung des Levels.
  const prepared = new Map<unknown, { program: ReturnType<typeof withIds>; index: ReturnType<typeof nodeIndex> }>();
  const programFor = (solution: Task["solution"]) => {
    let hit = prepared.get(solution);
    if (!hit) {
      const program = withIds(solution);
      hit = { program, index: nodeIndex(program) };
      prepared.set(solution, hit);
    }
    return hit;
  };
  const k1: RuntimeMeasure["k1"] = { ok: 0, total: seeds.length, cases: 0, fails: [] };
  const keys = new Set<string>();
  const sample: string[] = [];
  let seedOne: Trace | undefined;
  for (const seed of seeds) {
    try {
      const graded = gradedRound(task, seed);
      const ev = evaluateProgram(graded, graded.solution);
      k1.cases += ev.total;
      if (ev.status === "success") k1.ok++;
      else if (k1.fails.length < 3)
        k1.fails.push({
          seed,
          message: [ev.message, ...ev.requirements].filter(Boolean).join(" | ").slice(0, 240),
        });
    } catch (error) {
      if (k1.fails.length < 3)
        k1.fails.push({ seed, message: `Ausnahme: ${(error as Error).message}`.slice(0, 240) });
    }
    try {
      const world = instantiateWorld(task, seed);
      const { program, index } = programFor(world.solution);
      const trace = traceOf(world, program, index);
      if (seed === seeds[0]) seedOne = trace;
      if (trace.final.status === "success") {
        const key = digest([trace.ops, resultKey(world, trace.final)]);
        keys.add(key);
        if (sample.length < 3 && !sample.includes(key)) sample.push(key);
      }
    } catch {
      /* zählt nicht als verschiedene Welt */
    }
  }
  const measure: RuntimeMeasure = {
    id,
    k1,
    k2: { distinct: keys.size, counted: seeds.length, sample },
    emptyFeedback: "",
  };
  try {
    const empty = evaluateProgram(gradedRound(task, seeds[0] ?? 1), []);
    measure.emptyFeedback = [empty.message, ...empty.requirements].join(" | ");
  } catch {
    measure.emptyFeedback = "";
  }
  if (straight) {
    if (!seedOne || seedOne.final.status !== "success") {
      measure.k5 = { status: "unmeasurable", why: "Musterlösung löst Seed 1 nicht" };
    } else if (seedOne.ops.length > PROGRAM_NODE_LIMIT) {
      measure.k5 = {
        status: "unmeasurable",
        why: `gerades Programm hat ${seedOne.ops.length} Knoten (Limit ${PROGRAM_NODE_LIMIT})`,
        straightNodes: seedOne.ops.length,
      };
    } else if (!solvesWorldOnly(instantiateWorld(task, seeds[0] ?? 1), seedOne.ops)) {
      measure.k5 = {
        status: "unmeasurable",
        why: "Rekonstruktion löst Seed 1 nicht",
        straightNodes: seedOne.ops.length,
      };
    } else {
      let failSeeds = 0;
      for (const seed of seeds) {
        try {
          if (!solvesWorldOnly(instantiateWorld(task, seed), seedOne.ops)) failSeeds++;
        } catch {
          failSeeds++;
        }
      }
      measure.k5 = {
        status: "ok",
        straightNodes: seedOne.ops.length,
        failSeeds,
        tested: seeds.length,
      };
    }
  }
  return measure;
}

export function measureRuntime(request: RuntimeRequest): RuntimeMeasure[] {
  installCapture();
  try {
    const straight = new Set(request.straightIds);
    return request.ids.map((id) => measureTask(id, request.seeds, straight.has(id)));
  } finally {
    removeCapture();
  }
}
