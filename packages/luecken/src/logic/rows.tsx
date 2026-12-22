// Frühere Zeilen eines Schritts („Stimmt, aber noch nicht fertig“): Kürzungen, Ausrichtung, gesperrte und aktuelle Zeile.
import { type ReactNode } from "react";
import { type AnyGap } from "../content/check";
import { type Step } from "../content/types";
import { ContentNode, type LineAlign, type LineSwap, LineUp } from "../ui/content/ContentView";
import { type Trimmed, lineTrims } from "../content/lines";
import { GapProvider } from "../ui/content/gaps";
import { type StepRun } from "./stepRun";

/** „1. Versuch [4][0][1][2] Spalte verrutscht“ – über dem Lösungsweg (S2); Zeilen ohne Inhalt fallen weg */
/** Kürzungen je Zeilenfolge (Index des Inhalts → Block 0 ganz, weitere nur mit den neu geöffneten Feldern) */
export function lineTrimsOf(step: Step, run: StepRun, gaps: readonly AnyGap[]): Record<number, (Trimmed | null)[]> {
  const out: Record<number, (Trimmed | null)[]> = {};
  if (!run.lines?.length) return out;
  for (const row of new Set(run.lines.map((line) => line.row))) {
    const node = step.content[row];
    if (node) out[row] = lineTrims(node, run.lines.filter((line) => line.row === row), gaps);
  }
  return out;
}

/** Ausrichtung des Blocks j am „=“ des Blocks davor */
export function alignOf(trims: readonly (Trimmed | null)[], j: number): LineAlign | undefined {
  const own = trims[j];
  if (!own) return undefined;
  return { aligned: own.aligned, index: own.cut - (trims[j - 1]?.cut ?? 0) };
}

/** frühere Zeilen (Stimmt, aber noch nicht fertig): vor der Zeile, in der weitergerechnet wird – gesperrt, wie richtig gelöst; ab der zweiten nur die neue Zeile, nicht die Aufgabe noch einmal */
export function frozenLines(step: Step, run: StepRun, map: ReadonlyMap<object, number>, trims: Record<number, (Trimmed | null)[]>): Record<number, ReactNode> | undefined {
  if (!run.lines?.length) return undefined;
  const out: Record<number, ReactNode> = {};
  for (const row of new Set(run.lines.map((line) => line.row))) {
    const node = step.content[row];
    if (!node) continue;
    out[row] = (
      <div className="ct-lines" role="group" aria-label="deine Zeilen davor">
        {run.lines.filter((line) => line.row === row).map((line, index) => (
          <LineUp key={index} align={index > 0 ? alignOf(trims[row], index) : undefined}>
            <GapProvider value={{ indexOf: (gap) => map.get(gap) ?? -1, inputs: line.inputs, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done", frozen: true }}>
              <ContentNode node={index > 0 ? trims[row]?.[index]?.node ?? node : node} />
            </GapProvider>
          </LineUp>
        ))}
      </div>
    );
  }
  return out;
}

/** die Zeile, in der weitergerechnet wird: nur die neue Zeile (ohne die Aufgabe darüber) */
export function liveLines(step: Step, run: StepRun, trims: Record<number, (Trimmed | null)[]>): Record<number, LineSwap> | undefined {
  if (!run.lines?.length) return undefined;
  const out: Record<number, LineSwap> = {};
  for (const [key, list] of Object.entries(trims)) {
    const own = list[list.length - 1];
    const align = alignOf(list, list.length - 1);
    if (own && align && step.content[Number(key)]) out[Number(key)] = { node: own.node, align };
  }
  return out;
}
