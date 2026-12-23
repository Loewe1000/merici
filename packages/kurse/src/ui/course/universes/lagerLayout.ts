import * as THREE from "three";
import type { LagerSetup, LagerState } from "../../../course/universes/lager";

/**
 * Greifarm-Lager: Maße und Orte, ohne Browser (im Test prüfbar).
 *
 * Welt → Szene (y nach oben, Kamera vorn, Blick nach −z):
 *  - x: Platz i steht bei i · SPACING.
 *  - z: Die Reihe steht bei z = 0 auf der Rampe (y = 0), das Hilfsregal dahinter bei −AUX_Z auf einer höheren Rampe
 *    (AUX_Y). Vor der Rampe liegt der Kai bei KAI_Y.
 *  - Das Band läuft längs x nach rechts zu seinem Platz, die vorderste Kiste liegt bei seinem Platz.
 *  - Der Suchbaum steht rechts neben der Reihe: Wurzel oben, linkes Kind links (Heap-Ordnung).
 *  - Der Kran fährt auf Schienen HINTER der Reihe; sein Ausleger reicht nach vorn. Vor den Kisten steht nichts.
 */
export const SPACING = 1.2;
export const CRATE_WIDTH = 1;
export const AUX_Z = 2.3;
/** So hoch, dass auch die größte Kiste der vorderen Reihe die Nummern des Hilfsregals nicht verdeckt */
export const AUX_Y = 1.1;
export const KAI_Y = -0.36;
export const BELT_STEP = 0.92;
export const BELT_SCALE = 0.85;
export const BELT_TOP = 0.3;
/** Abstand Greifer (Unterkante des Kopfs) zur Oberkante der gehaltenen Kiste */
export const HANG = 0.07;
/** Abstellplätze beim Tauschen: vor und hinter der Reihe */
const PARK_VORN = 1.36;
const PARK_HINTEN = 1.08;

interface TowerNode {
  x: number;
  /** Oberkante der Plattform */
  y: number;
}
interface TowerLayout {
  depth: number;
  nodes: TowerNode[];
  /** Größe der Kisten im Turm */
  scale: number;
  /** Raum für die Nummernschildchen unter den Plattformen (Höhe) */
  schild: number;
  left: number;
  right: number;
  rootY: number;
}
export interface LagerLayout {
  count: number;
  stacks: number[];
  beltSlot: number;
  beltCapacity: number;
  aux: number;
  tower: TowerLayout | null;
  maxValue: number;
  /** Auf Stapeln sind alle Kisten gleich hoch, damit Türme niedrig bleiben. */
  uniform: boolean;
  /** Hanoi: runde Scheiben verschiedener Breite auf einem Stab */
  discs: boolean;
  /** Größte Scheibe (die Breiten beziehen sich darauf) */
  discMax: number;
  /** Beim Suchbaum sind die Kisten flacher, damit die Ebenen dicht übereinander passen. */
  flat: boolean;
  railY: number;
  restY: number;
  xMax: number;
  xMin: number;
  zBack: number;
  zFront: number;
  /** Höchste mögliche Stapelhöhe */
  peak: number;
  /** Oberkante der Führungen und Stäbe (0 ohne Stapel) */
  pfosten: number;
}

const nodeLevel = (i: number) => Math.floor(Math.log2(i + 1));
type Hoehenmass = Pick<LagerLayout, "discs" | "uniform" | "flat" | "maxValue">;

/** Höhe einer Kiste (Scheibe) in der Reihe, vor der Skalierung: zeigt die Größe der Zahl */
export const crateHeight = (layout: Hoehenmass, value: number) =>
  layout.discs
    ? 0.44
    : layout.uniform
      ? 0.62
      : layout.flat
        ? 0.52 + 0.36 * Math.min(1, value / layout.maxValue)
        : 0.45 + 0.81 * Math.min(1, value / layout.maxValue);
const discWidth = (layout: LagerLayout, value: number) =>
  layout.discMax > 1
    ? 0.46 + 0.62 * Math.min(1, Math.max(0, value - 1) / (layout.discMax - 1))
    : 1;
export const crateWidth = (layout: LagerLayout, value: number) =>
  layout.discs ? discWidth(layout, value) : CRATE_WIDTH;

/** `nummern`: Unter den Plattformen des Suchbaums hängen Nummern, die Ebenen brauchen dann mehr Abstand. */
export function layoutFor(setup: LagerSetup, state: LagerState, nummern = true): LagerLayout {
  const count = state.slots.length;
  const values = [
    ...setup.crates,
    ...Object.values(setup.stackCrates ?? {}).flat(),
    ...(setup.belt?.incoming ?? []),
    ...(setup.tower?.values ?? []),
  ];
  const maxValue = Math.max(9, ...values);
  const stacks = state.stacks ?? [];
  const total = values.filter(Boolean).length;
  const discs = !!setup.noBiggerOnSmaller;
  const uniform = stacks.length > 0;
  const mass = { discs, uniform, flat: !!state.tower, maxValue };
  const peak = stacks.length
    ? Math.min(setup.stackMax ?? 8, Math.max(total, 1)) * crateHeight(mass, 1)
    : 0;
  const pfosten = stacks.length ? Math.max(discs ? 1.4 : 0, peak + 0.3) : 0;
  const xMax = (count - 1) * SPACING;
  const beltCapacity = state.belt
    ? Math.min(
        10,
        Math.max(5, state.belt.queue.length + state.belt.coming.length + 1),
      )
    : 0;
  // Der Greifer trägt eine Kiste über die höchste Kiste oder über den höchsten Stapel.
  const tallest = crateHeight(mass, Math.max(0, ...values));
  // Bei Stapeln liegen die Schienen so niedrig wie möglich: Dann bleiben auch auf dem Handy die Zahlen groß.
  const restY = Math.max(
    stacks.length ? 1.9 : 2.35,
    (state.aux ? AUX_Y : 0) + 2 * tallest + 0.4,
    stacks.length ? Math.max(peak + tallest + 0.12, pfosten + (discs ? 0.75 : 0.5)) : 0,
  );
  let railY = Math.max(stacks.length ? 0 : 3.4, restY + 0.42);
  let tower: TowerLayout | null = null;
  if (state.tower) {
    const depth = state.tower.depth;
    // Fünf Ebenen gibt es nur für entartete Ketten (höchstens eine Kiste je Ebene): schmale Blätter, große Kisten.
    const leaf = depth <= 3 ? 1.15 : depth === 4 ? 0.96 : 0.62;
    const scale = depth <= 3 ? 0.86 : depth === 4 ? 0.8 : 0.9;
    const schild = !nummern ? 0.24 : depth <= 4 ? 0.46 : 0.42;
    const gap = schild + 0.94;
    const width = 2 ** (depth - 1) * leaf;
    const left = xMax + 1.15;
    const nodes: TowerNode[] = state.tower.nodes.map((_, i) => {
      const level = nodeLevel(i);
      return {
        x: left + ((i - (2 ** level - 1) + 0.5) * width) / 2 ** level,
        y: schild + 0.16 + (depth - 1 - level) * gap,
      };
    });
    tower = { depth, nodes, scale, schild, left, right: left + width, rootY: nodes[0].y };
    railY = Math.max(railY, tower.rootY + towerHover(tower) + 0.42);
  }
  return {
    count,
    stacks,
    beltSlot: state.belt?.slot ?? -1,
    beltCapacity,
    aux: state.aux?.length ?? 0,
    tower,
    ...mass,
    discMax: Math.max(1, ...values),
    railY,
    restY,
    xMax,
    xMin: state.belt
      ? state.belt.slot * SPACING - beltCapacity * BELT_STEP - 0.35
      : 0,
    zBack: state.aux ? -AUX_Z - 1.75 : -1.7,
    zFront: 0.8,
    peak,
    pfosten,
  };
}
/** Platz für die Kiste auf dem Knoten und die im Greifer */
export const towerHover = (tower: TowerLayout) => (2 * 0.88 + 0.25) * tower.scale;
export const rightEdge = (layout: LagerLayout) =>
  Math.max(layout.xMax, layout.tower?.right ?? 0);

/** Kistenfarbe: Die Farbe zeigt den Wert, von Honiggelb (klein) über Grün und Blau bis Pflaume (groß). */
const STUFEN = ["#f0ae32", "#d3bd3e", "#7fb84f", "#35a07f", "#2c86b4", "#4457ad", "#7d3f96"];
export function crateColour(value: number, maxValue = 9): string {
  const t = Math.min(1, Math.max(0, (value - 1) / Math.max(maxValue - 1, 1))) * (STUFEN.length - 1);
  const i = Math.min(STUFEN.length - 2, Math.floor(t));
  const teil = (hex: string, k: number) => parseInt(hex.slice(1 + 2 * k, 3 + 2 * k), 16);
  return `#${[0, 1, 2]
    .map((k) => Math.round(teil(STUFEN[i], k) + (teil(STUFEN[i + 1], k) - teil(STUFEN[i], k)) * (t - i)).toString(16).padStart(2, "0"))
    .join("")}`;
}

// ------------------------------------------------------------------ Haltung des Greifers

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Größe des ganzen Greifers (im Turm kleiner) */
  grip: number;
  /** Größe der gehaltenen Kiste gegenüber dem Greifer */
  hold: number;
}
export const inside = (state: LagerState) => !!state.tower && state.tower.at >= 0;

export function poseOf(layout: LagerLayout, state: LagerState): Pose {
  if (layout.tower && state.tower && inside(state)) {
    const node = layout.tower.nodes[state.tower.at];
    return {
      x: node.x,
      y: node.y + towerHover(layout.tower),
      z: 0,
      grip: layout.tower.scale,
      hold: 1,
    };
  }
  return {
    x: state.arm * SPACING,
    y: layout.restY,
    z: state.row === 1 ? -AUX_Z : 0,
    grip: 1,
    hold: 1,
  };
}

const pileHeight = (layout: LagerLayout, pile: number[]) =>
  pile.reduce((sum, value) => sum + crateHeight(layout, value), 0);

/** Oberkante dessen, was dort steht, wo der Greifer arbeitet */
export function touchedTop(layout: LagerLayout, state: LagerState): number {
  if (layout.tower && state.tower && inside(state)) {
    const value = state.tower.nodes[state.tower.at];
    return (
      layout.tower.nodes[state.tower.at].y +
      (value ? crateHeight(layout, value) * layout.tower.scale : 0)
    );
  }
  if (state.row === 1) {
    const value = state.aux?.[state.arm] ?? 0;
    return AUX_Y + (value ? crateHeight(layout, value) : 0);
  }
  if (state.piles && state.stacks?.includes(state.arm))
    return pileHeight(layout, state.piles[state.arm]);
  if (state.belt && state.belt.slot === state.arm) {
    const front = state.belt.queue[0];
    return BELT_TOP + (front ? crateHeight(layout, front) * BELT_SCALE : 0);
  }
  const value = state.slots[state.arm];
  return value ? crateHeight(layout, value) : 0;
}

/** Orte beim Tauschen (Reihe, Abstellplatz vorn und hinten) mit der Höhe des Bodens dort */
export function parkOrte(back: boolean): Record<"slot" | "front" | "back", { z: number; y: number }> {
  return back
    ? { slot: { z: -AUX_Z, y: AUX_Y }, front: { z: -PARK_HINTEN, y: 0 }, back: { z: -AUX_Z - PARK_HINTEN, y: AUX_Y } }
    : { slot: { z: 0, y: 0 }, front: { z: PARK_VORN, y: KAI_Y }, back: { z: -PARK_HINTEN, y: 0 } };
}

interface Placement {
  value: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  tag?: number;
  /** Lage in der Warteschlange des Bands (0 = vorn) */
  beltIndex?: number;
}
/** Alle stehenden Kisten eines Stands; `beltShift` lässt das Band während einer Bewegung laufen. */
export function placementsOf(
  layout: LagerLayout,
  state: LagerState,
  beltShift = 0,
): Placement[] {
  const out: Placement[] = [];
  state.slots.forEach((value, i) => {
    if (!value || state.stacks?.includes(i) || state.belt?.slot === i) return;
    out.push({ value, x: i * SPACING, y: 0, z: 0, scale: 1, tag: state.tags?.[i] || undefined });
  });
  state.piles?.forEach((pile, i) => {
    let y = 0;
    for (const value of pile) {
      out.push({ value, x: i * SPACING, y, z: 0, scale: 1 });
      y += crateHeight(layout, value);
    }
  });
  state.belt?.queue.forEach((value, k) =>
    out.push({
      value,
      x: state.belt!.slot * SPACING - k * BELT_STEP - beltShift,
      y: BELT_TOP,
      z: 0,
      scale: BELT_SCALE,
      beltIndex: k,
    }),
  );
  state.aux?.forEach((value, i) => {
    if (value) out.push({ value, x: i * SPACING, y: AUX_Y, z: -AUX_Z, scale: 1 });
  });
  if (layout.tower)
    state.tower?.nodes.forEach((value, i) => {
      if (value) out.push({ value, ...layout.tower!.nodes[i], z: 0, scale: layout.tower!.scale });
    });
  return out;
}

/** Kasten um alles Wichtige, für die Kamera: Rampe, Kisten, Kran mit Kabine */
export function sceneBox(layout: LagerLayout): THREE.Box3 {
  return new THREE.Box3(
    new THREE.Vector3(Math.min(-0.95, layout.xMin - 0.3), KAI_Y, layout.zBack - 0.3),
    new THREE.Vector3(rightEdge(layout) + 1.1, layout.railY + 1.25, layout.zFront),
  );
}
