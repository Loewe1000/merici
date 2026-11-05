import type { Direction, Point } from "./engine.ts";

/**
 * Höhen im Garten (docs/HOEHEN_KONZEPT.md): gemeinsame Regeln für Engine, Prüfung und Darstellung.
 * Eine Stufe ist ein halbes Feld hoch. Hinunter geht es mit einem Hüpfer über genau eine Stufe, hinauf nur durch einen
 * Bau oder über eine Rampe (umgekipptes Steintor, das an einer Wand lehnt).
 */
export const STEP_HEIGHT = 0.5;
export const MAX_HEIGHT = 3;

type WithHeights = { heights?: number[][] };
type WithGates = WithHeights & { world: string[] };

const OFFSETS: Record<Direction, [number, number]> = { 0: [0, -1], 1: [1, 0], 2: [0, 1], 3: [-1, 0] };

/** Höhenstufe eines Feldes (außerhalb der Karte oder ohne Angabe: 0). */
export function heightAt(task: WithHeights, p: Point): number {
  return task.heights?.[p.z]?.[p.x] ?? 0;
}

export const hasHeights = (task: WithHeights) => !!task.heights?.some((row) => row.some((h) => h > 0));

/** Art des Übergangs zwischen zwei Nachbarfeldern: gleich hoch, eine Stufe hinunter (Hüpfer), zu tief oder Wand. */
export type HeightStep = "flat" | "hop" | "tooDeep" | "wall";
export function heightStep(task: WithHeights, from: Point, to: Point): HeightStep {
  const diff = heightAt(task, to) - heightAt(task, from);
  if (diff === 0) return "flat";
  if (diff === -1) return "hop";
  if (diff < -1) return "tooDeep";
  return "wall";
}

/**
 * Richtung, in der ein Steintor als Rampe an eine Wand kippt: der Nachbar entlang der Laufachse des Tors, der genau eine
 * Stufe höher liegt. Ohne solchen Nachbarn ist das Tor keine Rampe (es kippt wie bisher flach).
 */
export function rampDirection(task: WithGates, gate: Point): Direction | undefined {
  for (const direction of [0, 1, 2, 3] as Direction[]) {
    const [dx, dz] = OFFSETS[direction];
    const next = { x: gate.x + dx, z: gate.z + dz };
    const tile = task.world[next.z]?.[next.x];
    if (tile === undefined || tile === "~" || tile === "#" || tile === "=") continue;
    if (heightAt(task, next) === heightAt(task, gate) + 1) return direction;
  }
  return undefined;
}

/** Ob ein Schritt von `from` nach `to` über eine gekippte Rampe führt (beide Richtungen erlaubt). */
export function crossesRamp(_task: WithGates, from: Point, to: Point, rampGate: Point, direction: Direction): boolean {
  const [dx, dz] = OFFSETS[direction];
  const top = { x: rampGate.x + dx, z: rampGate.z + dz };
  const same = (a: Point, b: Point) => a.x === b.x && a.z === b.z;
  return (same(from, rampGate) && same(to, top)) || (same(from, top) && same(to, rampGate));
}

/** Das Nachbarfeld am Fuß der Rampe: gegenüber der Wand (entgegen der Rampenrichtung). */
export function rampFoot(gate: Point, direction: Direction): Point {
  const [dx, dz] = OFFSETS[direction];
  return { x: gate.x - dx, z: gate.z - dz };
}

/**
 * Wie ein Schritt das gekippte Rampenfeld berührt: "ramp" zwischen Rampenfeld und oberem Feld, "foot" zwischen Rampenfeld
 * und Fuß (beides in Rampenrichtung erlaubt), "side" quer zur Rampe (verweigert). `undefined`: der Schritt berührt das
 * Rampenfeld nicht. Auf dem Rampenfeld darf man sich drehen; das ist kein Schritt.
 */
export type RampStep = "ramp" | "foot" | "side";
export function rampStep(from: Point, to: Point, gate: Point, direction: Direction): RampStep | undefined {
  const same = (a: Point, b: Point) => a.x === b.x && a.z === b.z;
  const other = same(to, gate) ? from : same(from, gate) ? to : undefined;
  if (!other) return undefined;
  const [dx, dz] = OFFSETS[direction];
  if (same(other, { x: gate.x + dx, z: gate.z + dz })) return "ramp";
  if (same(other, rampFoot(gate, direction))) return "foot";
  return "side";
}
