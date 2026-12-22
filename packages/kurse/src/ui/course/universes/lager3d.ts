import * as THREE from "three";
import { animate, material, mesh, textTexture, type Stage } from "./stage3d";
import { Crane, HANG } from "./lagerCrane";
import type { LagerSetup, LagerState } from "../../../course/universes/lager";

/**
 * 3D model of the Greifarm-Lager.
 *
 * Mapping world → scene (y up, camera in front looking towards −z):
 *  - x: slot i stands at x = i · SPACING; the arm runs along x.
 *  - z: the shelf (front row) is at z = 0, the auxiliary shelf behind it at
 *    z = −AUX_Z; the belt lies along z with its front end (the outlet below the
 *    arm) at z = 0 and later crates further back.
 *  - y: crates stand on y = 0. Stacks grow upwards. The sorting tower stands to
 *    the right of the shelf; its root is the highest platform, children lie one
 *    level lower, left child to the left (heap order, node i at level
 *    ⌊log₂(i+1)⌋, position i − (2^level − 1) from the left).
 *  - The crane: rail with trolley along x, a bridge along z (auxiliary row,
 *    belt), cable and gripper hanging below.
 * Everything in this file except the `LagerScene` class is pure geometry and
 * works without a DOM, so the layout can be tested in Node.
 */
export const SPACING = 1.25;
export const AUX_Z = 2;
export const BELT_STEP = 0.74;
export const BELT_SCALE = 0.74;
export const BELT_TOP = 0.3;
/** z of the front girder of the crane; the parking strip for swapping lies in front of the shelf. */
export const RAIL_FRONT = 1.8;
const TAG_COLOURS = [
  "#e4572e",
  "#2a9d8f",
  "#e9c46a",
  "#6a4c93",
  "#3a86ff",
  "#f4a261",
  "#8d99ae",
  "#06a77d",
];

export interface TowerNode {
  x: number;
  /** Height of the platform's top surface. */
  y: number;
}
export interface TowerLayout {
  depth: number;
  nodes: TowerNode[];
  /** Scale of crates standing in the tower. */
  scale: number;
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
  /** Crates of stack tasks are equally high so towers of them stay low. */
  uniform: boolean;
  /** Hanoi: flat discs of different widths on a peg. */
  discs: boolean;
  /** Value of the largest disc of the world (disc widths are relative to it). */
  discMax: number;
  railY: number;
  restY: number;
  xMax: number;
  /** Leftmost point: the belt runs sideways to the left of its outlet. */
  xMin: number;
  zBack: number;
  zFront: number;
  /** Highest point a stack can reach. */
  peak: number;
  stackMax: number;
}

export const nodeLevel = (i: number) => Math.floor(Math.log2(i + 1));

export function layoutFor(setup: LagerSetup, state: LagerState): LagerLayout {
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
  const stackMax = setup.stackMax ?? 8;
  const discs = !!setup.noBiggerOnSmaller;
  const uniform = stacks.length > 0;
  const unit = discs ? 0.3 : 0.5;
  const peak = stacks.length
    ? Math.min(stackMax, Math.max(total, 1)) * unit
    : 0;
  const xMax = (count - 1) * SPACING;
  const beltCapacity = state.belt
    ? Math.min(
        10,
        Math.max(5, state.belt.queue.length + state.belt.coming.length + 1),
      )
    : 0;
  let zBack = -0.6;
  if (state.aux) zBack = Math.min(zBack, -AUX_Z - 2.2);
  // The gripper carries a crate over the highest crate, or over the highest stack.
  const tallest = crateHeight(
    { discs, uniform, maxValue } as LagerLayout,
    Math.max(0, ...values),
  );
  let restY = Math.max(
    2.35,
    2 * tallest + 0.45,
    stacks.length ? peak + 1.25 : 0,
  );
  let railY = Math.max(3.4, restY + 0.8);
  let tower: TowerLayout | null = null;
  if (state.tower) {
    const depth = state.tower.depth;
    // Depth 5 is only used for degenerate chains (at most one crate on the lowest
    // level), so its leaf slots may be narrow and the crates large enough to read.
    const leaf = depth <= 3 ? 1.2 : depth === 4 ? 0.98 : 0.4;
    // Depth 5 (one crate per level, vertical gap 1.08) can afford larger crates: on a 340 px wide portrait view
    // the edge grows from 21 px to 26 px, the digits with it.
    const scale = depth <= 3 ? 0.8 : depth === 4 ? 0.72 : 1;
    const gap = depth <= 3 ? 1.6 : depth === 4 ? 1.35 : 1.08;
    const leaves = 2 ** (depth - 1);
    const width = leaves * leaf;
    const left = xMax + (depth >= 5 ? 2.4 : 2.6);
    const centre = left + width / 2;
    const nodes: TowerNode[] = [];
    for (let i = 0; i < state.tower.nodes.length; i++) {
      const level = nodeLevel(i);
      const k = i - (2 ** level - 1);
      const span = width / 2 ** level;
      nodes.push({
        x: centre - width / 2 + (k + 0.5) * span,
        y: 0.5 + (depth - 1 - level) * gap,
      });
    }
    tower = {
      depth,
      nodes,
      scale,
      left,
      right: left + width,
      rootY: nodes[0].y,
    };
    restY = Math.max(restY, 2.35);
    // The gripper hovers (2 * 1.26 + 0.35) * scale above a node (see poseOf) and must stay below the rail.
    railY = Math.max(
      railY,
      tower.rootY + 1.5 + 1.1,
      tower.rootY + (2 * 1.26 + 0.35) * scale + 0.5,
    );
  }
  return {
    count,
    stacks,
    beltSlot: state.belt?.slot ?? -1,
    beltCapacity,
    aux: state.aux?.length ?? 0,
    tower,
    maxValue,
    uniform,
    discs,
    discMax: Math.max(1, ...values),
    railY,
    restY,
    xMax,
    xMin: state.belt
      ? state.belt.slot * SPACING - beltCapacity * BELT_STEP - 0.6
      : 0,
    zBack,
    zFront: 2.05,
    peak,
    stackMax,
  };
}

/** Height of a crate (disc) in the shelf, before scaling. */
export const crateHeight = (layout: LagerLayout, value: number) =>
  layout.discs
    ? 0.3
    : layout.uniform
      ? 0.5
      : 0.45 + 0.81 * Math.min(1, value / layout.maxValue);
export const discWidth = (layout: LagerLayout, value: number) =>
  layout.discMax > 1
    ? 0.4 + 0.6 * Math.min(1, Math.max(0, value - 1) / (layout.discMax - 1))
    : 1;

/** Colour encodes the value so an unsorted row looks visibly unsorted. */
export const crateColour = (value: number, maxValue = 9) =>
  `hsl(${28 + (value - 1) * (192 / Math.max(maxValue - 1, 1))}, 62%, ${58 - (13.5 * value) / maxValue}%)`;

// ------------------------------------------------------------------ poses

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Scale of the whole gripper (smaller inside the tower). */
  grip: number;
  /** Scale of the held crate relative to the gripper. */
  hold: number;
}
export const beltBackX = (layout: LagerLayout, queueLength: number) =>
  -Math.min(queueLength, layout.beltCapacity) * BELT_STEP;
const inside = (state: LagerState) => !!state.tower && state.tower.at >= 0;

/** Where the gripper head hovers while the state is shown. */
export function poseOf(layout: LagerLayout, state: LagerState): Pose {
  if (layout.tower && state.tower && inside(state)) {
    const node = layout.tower.nodes[state.tower.at];
    // Room for the crate on the node and the crate in the gripper.
    const hover = (2 * 1.26 + 0.35) * layout.tower.scale;
    return {
      x: node.x,
      y: node.y + hover,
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

/** Pile height of a stack slot. */
export const pileHeight = (layout: LagerLayout, pile: number[]) =>
  pile.reduce((sum, value) => sum + crateHeight(layout, value), 0);

/** Top of whatever stands where the gripper works, in this state. */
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
    return value ? crateHeight(layout, value) : 0;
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

/** Positions of crates for a state: used by the scene and by tests. */
export interface Placement {
  value: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  tag?: number;
  /** Lies on a pile: its number is only on the front. */
  piled?: boolean;
  /** Position in the belt queue (0 = front). */
  beltIndex?: number;
}
export function placementsOf(
  layout: LagerLayout,
  state: LagerState,
  beltShift = 0,
): Placement[] {
  const out: Placement[] = [];
  state.slots.forEach((value, i) => {
    if (state.stacks?.includes(i) || state.belt?.slot === i) return;
    if (value)
      out.push({
        value,
        x: i * SPACING,
        y: 0,
        z: 0,
        scale: 1,
        tag: state.tags?.[i] || undefined,
      });
  });
  state.piles?.forEach((pile, i) => {
    let y = 0;
    for (const value of pile) {
      out.push({ value, x: i * SPACING, y, z: 0, scale: 1, piled: true });
      y += crateHeight(layout, value);
    }
  });
  if (state.belt) {
    // Front crate first at z = 0; `beltShift` lets the belt run during an animation.
    state.belt.queue.forEach((value, k) =>
      out.push({
        value,
        x: state.belt!.slot * SPACING - k * BELT_STEP - beltShift,
        y: BELT_TOP,
        z: 0,
        scale: BELT_SCALE,
        beltIndex: k,
      }),
    );
  }
  state.aux?.forEach((value, i) => {
    if (value) out.push({ value, x: i * SPACING, y: 0, z: -AUX_Z, scale: 1 });
  });
  if (layout.tower)
    state.tower?.nodes.forEach((value, i) => {
      if (value)
        out.push({
          value,
          x: layout.tower!.nodes[i].x,
          y: layout.tower!.nodes[i].y,
          z: 0,
          scale: layout.tower!.scale,
        });
    });
  return out;
}

/** Axis aligned bounds of the whole scene, for the camera. */
export function sceneBox(layout: LagerLayout): THREE.Box3 {
  const right = Math.max(layout.xMax, layout.tower?.right ?? 0);
  return new THREE.Box3(
    new THREE.Vector3(Math.min(-1.2, layout.xMin - 0.6), 0, layout.zBack - 0.4),
    new THREE.Vector3(right + 1.2, layout.railY + 1, layout.zFront),
  );
}

// ------------------------------------------------------------------ scene

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** Smooth progress of `raw` inside [from, to]. */
const seg = (raw: number, from: number, to: number) => {
  const t = clamp01((raw - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Base durations (ms at tempo 1) of the animation kinds. */
export const DURATION = { move: 340, handle: 900, belt: 1500, swap: 3600 };
/** Distance of the two parking places from the row (a crate and a little more). */
const SWAP_GAP = 1.1;

export class LagerScene {
  readonly stage: Stage;
  private layout: LagerLayout;
  private crates = new THREE.Group();
  private crane: Crane;
  private beltCrates: { group: THREE.Group; k: number }[] = [];
  private rollers: THREE.Mesh[] = [];
  private ring: THREE.Mesh | null = null;
  private edges: THREE.Mesh[] = [];
  private platforms: THREE.Mesh[] = [];
  private platformFull = material("#f4f6fa", { roughness: 0.7 });
  private platformEmpty = material("#c9d3e6", { roughness: 0.9 });
  /** Frames around the places the camera has already looked at (keys as in state.seen). */
  private marks = new Map<string, THREE.Object3D>();
  private markMaterial = material("#d9700f", { roughness: 0.6 });
  private numberNodes: boolean;
  private edgeOn = material("#27509b", { roughness: 0.5 });
  private edgeOff = material("#b4bdcc", { roughness: 0.9 });
  private textures = new Map<string, THREE.Texture>();
  private materials = new Map<string, THREE.Material[]>();
  private geometries = new Map<string, THREE.BufferGeometry>();
  private disposables: { dispose(): void }[] = [];

  constructor(
    stage: Stage,
    setup: LagerSetup,
    initial: LagerState,
    numberNodes = false,
  ) {
    this.stage = stage;
    this.numberNodes = numberNodes;
    this.layout = layoutFor(setup, initial);
    const L = this.layout;
    const scene = stage.scene;
    const right = Math.max(L.xMax, L.tower?.right ?? 0);

    // Floor under shelf, auxiliary shelf, belt, tower and the parking strip in front.
    const floorLeft = Math.min(-1.3, L.xMin - 0.6),
      floorRight = right + 1.3,
      floorFront = L.zFront,
      floorBack = L.zBack - 0.5;
    const floor = mesh(
      new THREE.BoxGeometry(
        floorRight - floorLeft,
        0.2,
        floorFront - floorBack,
      ),
      material("#c9ced8", { roughness: 0.95 }),
      [(floorLeft + floorRight) / 2, -0.1, (floorFront + floorBack) / 2],
    );
    floor.castShadow = false;
    scene.add(floor);

    for (let i = 0; i < L.count; i++) this.buildSlot(i);
    if (L.aux) this.buildAux();
    if (L.beltSlot >= 0) this.buildBelt();
    if (L.tower) this.buildTower();
    this.crane = new Crane(scene, {
      xLeft: Math.min(-0.9, L.xMin - 0.3),
      xRight: right + 0.9,
      zBack: L.zBack - 0.35,
      zFront: RAIL_FRONT,
      railY: L.railY,
    });
    scene.add(this.crates);
    this.frame();
    this.show(initial);
  }

  /** Camera: the whole shelf with belt, stacks and tower, centred, from an angle that keeps every number readable. */
  private frame() {
    const L = this.layout,
      stage = this.stage;
    // Flat from the front for a plain shelf or the tower; steeper when something stands behind the row.
    const steep = L.aux > 0;
    const view = L.tower
      ? new THREE.Vector3(0, 0.42, 1)
      : steep
        ? new THREE.Vector3(0, 0.8, 1)
        : new THREE.Vector3(0, 0.55, 1);
    const right = Math.max(L.xMax, L.tower?.right ?? 0);
    // Portrait screens frame the crates and the gripper, not the whole portal.
    const crop = new THREE.Box3(
      new THREE.Vector3(Math.min(-0.95, L.xMin - 0.3), 0, L.zBack - 0.4),
      new THREE.Vector3(right + 0.95, L.restY + 0.9, L.zFront),
    );
    const narrow = L.tower
      ? new THREE.Box3(
          new THREE.Vector3(
            Math.min(L.tower.left, L.beltSlot >= 0 ? L.xMin : Infinity) - 1,
            0,
            L.zBack - 0.4,
          ),
          new THREE.Vector3(L.tower.right + 1, L.railY + 0.4, L.zFront),
        )
      : crop;
    // Tower, stacks and belt have small numbers: move closer than the whole portal.
    const close = L.tower
      ? new THREE.Box3(
          new THREE.Vector3(Math.min(-0.95, L.xMin - 0.3), 0, L.zBack - 0.4),
          new THREE.Vector3(right + 0.7, L.railY + 0.35, L.zFront),
        )
      : L.stacks.length || L.beltSlot >= 0
        ? crop
        : null;
    stage.fit(close ?? sceneBox(L), view, close ? 0.12 : 0.35, narrow);
  }

  // ---- static parts

  private buildSlot(i: number) {
    const L = this.layout,
      scene = this.stage.scene;
    if (i === L.beltSlot) return;
    const stack = L.stacks.includes(i);
    const pad = mesh(
      new THREE.BoxGeometry(1.05, 0.04, 1.05),
      material(stack ? "#cfdcf2" : "#f4f6fa"),
      [i * SPACING, 0.02, 0],
    );
    pad.castShadow = false;
    scene.add(pad);
    if (stack) {
      if (L.discs) {
        // A peg for the discs.
        const peg = mesh(
          new THREE.CylinderGeometry(
            0.05,
            0.05,
            Math.max(1.6, L.peak + 0.4),
            12,
          ),
          material("#8a6a3a", { roughness: 0.6 }),
          [i * SPACING, Math.max(1.6, L.peak + 0.4) / 2, 0],
        );
        scene.add(peg);
      } else {
        // Four slim corner posts mark a stack place; they are low so they hide nothing.
        const height = 0.55;
        for (const dx of [-0.5, 0.5])
          for (const dz of [-0.5, 0.5])
            scene.add(
              mesh(
                new THREE.BoxGeometry(0.06, height, 0.06),
                material("#6f95d6", { roughness: 0.5, metalness: 0.2 }),
                [i * SPACING + dx, height / 2, dz],
              ),
            );
      }
      this.sign(L.discs ? "Stab" : "Stapel", i * SPACING, 0.05, 1.45, 1.4);
    }
    this.number(String(i), i * SPACING, 0.85);
    this.frameMark(`f${i}`, i * SPACING, 0);
  }

  /** A square frame on the floor around a place, hidden until it was looked at. */
  private frameMark(key: string, x: number, z: number) {
    const group = new THREE.Group();
    const along = this.geometry(1.16, 0.06, 0.08),
      across = this.geometry(0.08, 0.06, 1.08);
    for (const side of [-0.54, 0.54]) {
      const a = new THREE.Mesh(along, this.markMaterial);
      a.position.set(0, 0, side);
      const b = new THREE.Mesh(across, this.markMaterial);
      b.position.set(side, 0, 0);
      group.add(a, b);
    }
    group.position.set(x, 0.07, z);
    group.visible = false;
    this.stage.scene.add(group);
    this.marks.set(key, group);
  }

  private setMarks(state: LagerState) {
    const seen = new Set(state.seen ?? []);
    for (const [key, mark] of this.marks) mark.visible = seen.has(key);
  }

  /** A number lying on the floor, read from the front. */
  private number(text: string, x: number, z: number, wide = false) {
    const texture = textTexture(text, { colour: "#27509b", size: 256 });
    this.sharpen(texture);
    this.disposables.push(texture);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(wide ? 1.4 : 0.8, wide ? 1.4 : 0.8),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.05, z);
    this.stage.scene.add(plane);
    this.disposables.push(plane.geometry, plane.material as THREE.Material);
  }

  private sharpen(texture: THREE.Texture) {
    texture.anisotropy = Math.min(
      8,
      this.stage.renderer.capabilities.getMaxAnisotropy(),
    );
  }

  /** A text plate; flat on the floor (y small) or upright on a wall. */
  private sign(text: string, x: number, y: number, z: number, width: number) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#27509b";
    ctx.font = "700 76px DM Sans Variable, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 68);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.sharpen(texture);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(width, width / 4),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
    );
    if (y < 0.5) plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y, z);
    this.stage.scene.add(plane);
    this.disposables.push(
      texture,
      plane.geometry,
      plane.material as THREE.Material,
    );
  }

  private buildAux() {
    const L = this.layout,
      scene = this.stage.scene;
    for (let i = 0; i < L.aux; i++) {
      const pad = mesh(
        new THREE.BoxGeometry(1.05, 0.04, 1.05),
        material("#e8ecf4"),
        [i * SPACING, 0.02, -AUX_Z],
      );
      pad.castShadow = false;
      scene.add(pad);
      this.number(String(i), i * SPACING, -AUX_Z + 0.85);
      this.frameMark(`a${i}`, i * SPACING, -AUX_Z);
    }
    // A low back wall makes the second row read as a shelf.
    const wall = mesh(
      new THREE.BoxGeometry(L.aux * SPACING + 0.4, 1.7, 0.12),
      material("#aab8d0", { roughness: 0.9 }),
      [((L.aux - 1) * SPACING) / 2, 0.85, -AUX_Z - 1.75],
    );
    scene.add(wall);
    this.sign(
      "Hilfsregal",
      ((L.aux - 1) * SPACING) / 2,
      1.3,
      -AUX_Z - 1.68,
      Math.min(3.2, L.aux * SPACING),
    );
  }

  private buildBelt() {
    const L = this.layout,
      scene = this.stage.scene;
    const x = L.beltSlot * SPACING;
    const length = L.beltCapacity * BELT_STEP + 0.6;
    // The belt runs along x towards its outlet under the arm at x; its back end is on the left.
    const centreX = x + 0.6 - length / 2;
    const body = mesh(
      new THREE.BoxGeometry(length, 0.2, 1.05),
      material("#4b5568", { roughness: 0.8 }),
      [centreX, 0.1, 0],
    );
    body.castShadow = false;
    scene.add(body);
    for (const side of [-1, 1])
      scene.add(
        mesh(
          new THREE.BoxGeometry(length, 0.34, 0.07),
          material("#27509b", { roughness: 0.5 }),
          [centreX, 0.17, side * 0.56],
        ),
      );
    scene.add(
      mesh(
        new THREE.BoxGeometry(0.12, 0.5, 1.19),
        material("#27509b", { roughness: 0.5 }),
        [centreX - length / 2 - 0.06, 0.25, 0],
      ),
    );
    // Rollers: small cylinders across the belt; they turn while it runs.
    const rollerGeometry = new THREE.CylinderGeometry(0.07, 0.07, 0.98, 12);
    rollerGeometry.rotateX(Math.PI / 2);
    const rollerMaterial = material("#9aa4b5", {
      roughness: 0.4,
      metalness: 0.4,
    });
    const markGeometry = new THREE.BoxGeometry(0.03, 0.02, 0.99);
    const markMaterial = new THREE.MeshStandardMaterial({ color: "#374766" });
    this.disposables.push(
      rollerGeometry,
      rollerMaterial,
      markGeometry,
      markMaterial,
    );
    const rollerCount = Math.round(length / 0.34);
    for (let r = 0; r < rollerCount; r++) {
      const roller = new THREE.Mesh(rollerGeometry, rollerMaterial);
      roller.position.set(x + 0.55 - r * 0.34, 0.23, 0);
      // A stripe on each roller shows the rotation.
      const mark = new THREE.Mesh(markGeometry, markMaterial);
      mark.position.y = 0.07;
      roller.add(mark);
      roller.receiveShadow = true;
      scene.add(roller);
      this.rollers.push(roller);
    }
    this.number(String(L.beltSlot), x, 0.85);
    this.sign("Band", x - length / 2 + 0.3, 0.05, 0.95, 1.6);
    this.sign("vorn", x - 0.45, 0.05, 1.45, 1.3);
    this.sign("hinten", x - length + 1.3, 0.05, 1.45, 1.3);
  }

  private buildTower() {
    const L = this.layout,
      T = L.tower!,
      scene = this.stage.scene;
    const centre = (T.left + T.right) / 2;
    const top = T.rootY + 1.1;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(T.right - T.left + 1.4, top + 0.2),
      new THREE.MeshStandardMaterial({ color: "#dfe6f2", roughness: 1 }),
    );
    panel.position.set(centre, (top + 0.2) / 2 - 0.1, -0.55);
    panel.receiveShadow = true;
    scene.add(panel);
    scene.add(
      mesh(
        new THREE.BoxGeometry(T.right - T.left + 1.2, 0.16, 1.5),
        material("#aab8d0"),
        [centre, 0.08, 0],
      ),
    );
    for (const x of [T.left - 0.5, T.right + 0.5])
      scene.add(
        mesh(
          new THREE.BoxGeometry(0.14, top, 0.14),
          material("#27509b", { roughness: 0.5, metalness: 0.3 }),
          [x, top / 2, -0.5],
        ),
      );
    const radius = 0.68 * T.scale;
    const platformGeometry = new THREE.CylinderGeometry(
      radius,
      radius,
      0.12,
      20,
    );
    this.disposables.push(
      platformGeometry,
      this.platformFull,
      this.platformEmpty,
    );
    for (let i = 0; i < T.nodes.length; i++) {
      const node = T.nodes[i];
      const platform = new THREE.Mesh(platformGeometry, this.platformFull);
      platform.position.set(node.x, node.y - 0.06, 0);
      platform.receiveShadow = true;
      platform.castShadow = true;
      scene.add(platform);
      this.platforms[i] = platform;
      const around = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 1.12, 0.035, 8, 32),
        this.markMaterial,
      );
      around.rotation.x = Math.PI / 2;
      around.position.set(node.x, node.y - 0.04, 0);
      around.visible = false;
      scene.add(around);
      this.marks.set(`n${i}`, around);
      this.disposables.push(around.geometry);
      if (this.numberNodes) this.nodeNumber(i, node, radius);
      if (i > 0) {
        const parent = T.nodes[Math.floor((i - 1) / 2)];
        this.edges[i] = this.bar(
          new THREE.Vector3(parent.x, parent.y - 0.06, 0),
          new THREE.Vector3(node.x, node.y - 0.06, 0),
          i,
        );
      }
    }
    // Marks the node where the gripper works.
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.2, radius * 1.2, 0.05, 24),
      new THREE.MeshBasicMaterial({ color: "#f1c45f" }),
    );
    ring.visible = false;
    scene.add(ring);
    this.ring = ring;
    this.disposables.push(ring.geometry, ring.material as THREE.Material);
  }

  /** The index of a node, on a small plate below its platform. */
  private nodeNumber(i: number, node: TowerNode, radius: number) {
    const texture = textTexture(String(i), {
      background: "#ffffff",
      colour: "#27509b",
      size: 128,
      font: 0.68,
    });
    this.sharpen(texture);
    const size = this.layout.tower!.depth > 4 ? 0.34 : 0.4;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    plane.position.set(node.x, node.y - 0.14 - size / 2, radius);
    this.stage.scene.add(plane);
    this.disposables.push(
      texture,
      plane.geometry,
      plane.material as THREE.Material,
    );
  }

  private bar(a: THREE.Vector3, b: THREE.Vector3, key: number) {
    const direction = b.clone().sub(a);
    const length = direction.length();
    const geometry = new THREE.CylinderGeometry(0.035, 0.035, length, 8);
    const bar = new THREE.Mesh(geometry, this.edgeOff);
    bar.position.copy(a).addScaledVector(direction, 0.5);
    bar.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );
    bar.userData.key = key;
    this.stage.scene.add(bar);
    this.disposables.push(geometry);
    return bar;
  }

  // ---- crates

  private geometry(width: number, height: number, depth = width) {
    const key = `${width.toFixed(3)}x${height.toFixed(3)}x${depth.toFixed(3)}`;
    let geometry = this.geometries.get(key);
    if (!geometry) {
      geometry = new THREE.BoxGeometry(width, height, depth);
      this.geometries.set(key, geometry);
    }
    return geometry;
  }
  private surfaces(value: number, flat: boolean): THREE.Material[] {
    const key = `${value}/${flat}`;
    let list = this.materials.get(key);
    if (!list) {
      const colour = crateColour(value, this.layout.maxValue);
      const texture = textTexture(String(value), {
        background: colour,
        colour: "#fffaf0",
        size: 256,
        font: this.layout.tower ? 0.74 : 0.62,
      });
      this.sharpen(texture);
      this.textures.set(key, texture);
      const label = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.8,
      });
      const side = new THREE.MeshStandardMaterial({
        color: colour,
        roughness: 0.85,
      });
      // Piles and discs: a number on every lid is noise, the front face has it.
      const top = flat ? side : label;
      list = [side, side, top, side, label, label];
      this.materials.set(key, list);
    }
    return list;
  }
  private lid(tag: number, width: number): THREE.Mesh {
    const key = `tag${tag}`;
    let list = this.materials.get(key);
    if (!list) {
      const colour = TAG_COLOURS[(tag - 1) % TAG_COLOURS.length];
      const texture = textTexture(String(tag), {
        background: colour,
        colour: "#ffffff",
        size: 128,
        font: 0.55,
      });
      this.textures.set(key, texture);
      const top = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.7,
      });
      const side = new THREE.MeshStandardMaterial({
        color: colour,
        roughness: 0.7,
      });
      list = [side, side, top, side, side, side];
      this.materials.set(key, list);
    }
    return new THREE.Mesh(
      this.geometry(width * 0.72, 0.08, width * 0.72),
      list,
    );
  }

  /** A crate (or disc) group standing on y = 0 in its own origin. */
  private crate(value: number, tag?: number, piled = false): THREE.Group {
    const L = this.layout;
    const group = new THREE.Group();
    const height = crateHeight(L, value);
    const width = L.discs ? discWidth(L, value) : 0.9;
    const body = new THREE.Mesh(
      this.geometry(width, height, width),
      this.surfaces(value, L.discs || piled),
    );
    body.position.y = height / 2;
    body.castShadow = true;
    group.add(body);
    if (tag) {
      const lid = this.lid(tag, width);
      lid.position.y = height + 0.04;
      group.add(lid);
    }
    group.userData.height = height;
    group.userData.width = width;
    return group;
  }

  private clear(group: THREE.Group) {
    // Geometries and materials are shared and kept until the scene ends.
    group.clear();
  }

  /** Rebuild all crates of a state (not the one in the gripper). */
  private setCrates(state: LagerState, beltShift = 0) {
    this.clear(this.crates);
    this.beltCrates = [];
    for (const place of placementsOf(this.layout, state, beltShift)) {
      const crate = this.crate(place.value, place.tag, place.piled);
      crate.position.set(place.x, place.y, place.z);
      crate.scale.setScalar(place.scale);
      this.crates.add(crate);
      if (place.beltIndex !== undefined)
        this.beltCrates.push({ group: crate, k: place.beltIndex });
    }
  }

  private shiftBelt(shift: number) {
    for (const { group, k } of this.beltCrates)
      group.position.x = this.layout.beltSlot * SPACING - k * BELT_STEP - shift;
  }

  /** Put the crate of a state into the gripper and set the jaws. */
  private hold(
    value: number,
    tag: number | undefined,
    hold: number,
    open: number,
  ) {
    const holder = this.crane.holder;
    this.clear(holder);
    this.heldWidth = 0.9;
    if (value) {
      const crate = this.crate(value, tag);
      crate.position.y = -crate.userData.height - HANG;
      holder.add(crate);
      this.heldWidth = crate.userData.width;
    }
    holder.scale.setScalar(hold);
    this.crane.setJaw(this.heldWidth * hold, value ? 0 : open);
  }

  private heldWidth = 0.9;

  private setPose(pose: Pose) {
    this.crane.setPose(pose.x, pose.y, pose.z, pose.grip);
    this.crane.holder.scale.setScalar(pose.hold);
    const holding = this.crane.holder.children.length > 0;
    this.crane.setJaw(this.heldWidth * pose.hold, holding ? 0 : 0.5);
  }

  private setTower(state: LagerState) {
    const T = this.layout.tower;
    if (!T || !state.tower) return;
    state.tower.nodes.forEach((value, i) => {
      const platform = this.platforms[i];
      if (platform) {
        platform.material = value ? this.platformFull : this.platformEmpty;
        platform.scale.set(value ? 1 : 0.6, 1, value ? 1 : 0.6);
      }
      const edge = this.edges[i];
      if (!edge) return;
      edge.material = value ? this.edgeOn : this.edgeOff;
      edge.scale.set(value ? 1.9 : 1, 1, value ? 1.9 : 1);
    });
    if (this.ring) {
      const at = state.tower.at;
      this.ring.visible = at >= 0;
      if (at >= 0)
        this.ring.position.set(T.nodes[at].x, T.nodes[at].y - 0.1, 0);
    }
  }

  /** Show a state at once. */
  show(state: LagerState) {
    this.setCrates(state);
    this.setTower(state);
    this.setMarks(state);
    this.hold(state.held, state.heldTag || undefined, 1, 0.5);
    this.setPose(poseOf(this.layout, state));
    this.stage.render();
  }

  private spin(angle: number) {
    for (const roller of this.rollers) roller.rotation.z = angle;
  }

  /** Base duration (ms at tempo 1) of the move from one state to the next. */
  durationFor(from: LagerState, to: LagerState): number {
    if (from.handling === to.handling) return DURATION.move;
    if (from.held && to.held) return DURATION.swap;
    return this.atBelt(to) && !!from.held && !to.held
      ? DURATION.belt
      : DURATION.handle;
  }

  private atBelt(state: LagerState) {
    return (
      !!state.belt &&
      state.belt.slot === state.arm &&
      !inside(state) &&
      state.row !== 1
    );
  }

  /** Animate the move from one state to the next; returns a cancel function. */
  transition(
    from: LagerState,
    to: LagerState,
    duration: number,
    done: () => void,
  ): () => void {
    const L = this.layout;
    const a = poseOf(L, from),
      b = poseOf(L, to);
    const finish = () => {
      this.spin(0);
      this.show(to);
      done();
    };
    if (from.handling === to.handling) {
      // Moving: row change, arm move, or into / out of / inside the tower.
      this.setCrates(to);
      this.setTower(to);
      this.hold(to.held, to.heldTag || undefined, a.hold, 0.5);
      const toTower = inside(to);
      const lift = toTower !== inside(from) ? 0.5 : 0;
      return animate(
        this.stage,
        duration,
        (t) => {
          this.setPose({
            x: a.x + (b.x - a.x) * t,
            y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * lift,
            z: a.z + (b.z - a.z) * t,
            grip: a.grip + (b.grip - a.grip) * t,
            hold: a.hold + (b.hold - a.hold) * t,
          });
        },
        finish,
      );
    }
    if (from.held && to.held) return this.swap(from, to, a, duration, finish);
    return this.handle(from, to, a, b, duration, finish);
  }

  /** Grab or drop: down, close/open the jaws, up. */
  private handle(
    from: LagerState,
    to: LagerState,
    a: Pose,
    b: Pose,
    duration: number,
    finish: () => void,
  ): () => void {
    const L = this.layout;
    const grab = !!to.held && !from.held;
    const value = grab ? to.held : from.held;
    const atBelt = this.atBelt(to);
    const dropOnBelt = atBelt && !grab;
    const takeFromBelt = atBelt && grab;
    const crateWidth = this.crate(value).userData.width as number;
    // Belt crates are smaller; the held crate shrinks / grows on the way.
    const contact = atBelt ? BELT_SCALE : a.hold;
    const top = dropOnBelt
      ? BELT_TOP + crateHeight(L, value) * BELT_SCALE
      : Math.max(touchedTop(L, from), touchedTop(L, to));
    const low = top + HANG * a.grip * contact;
    // Dropping on a belt happens at its back end.
    const backX = dropOnBelt
      ? -Math.min(from.belt!.queue.length, L.beltCapacity - 1) * BELT_STEP
      : 0;
    let swapped = false;
    this.setCrates(from);
    this.setTower(to);
    this.hold(from.held, from.heldTag || undefined, a.hold, 0.5);
    // Phases (fractions of the duration).
    const P = dropOnBelt
      ? { slide: [0, 0.28], down: [0.28, 0.52], jaw: [0.52, 0.67], up: [0.67, 0.85], back: [0.85, 1] }
      : { slide: [0, 0], down: [0, 0.4], jaw: [0.4, 0.55], up: [0.55, 1], back: [1, 1] };
    const switchAt = P.jaw[1];
    return animate(
      this.stage,
      duration,
      (_t, raw) => {
        if (raw >= switchAt && !swapped) {
          swapped = true;
          this.setCrates(to, takeFromBelt ? BELT_STEP : 0);
          this.setTower(to);
          // A crate that is still in the gripper keeps hanging; a released one stands.
          this.clear(this.crane.holder);
          if (to.held) {
            const crate = this.crate(to.held, to.heldTag || undefined);
            crate.position.y = -crate.userData.height - HANG;
            this.crane.holder.add(crate);
          }
        }
        if (swapped && takeFromBelt) {
          const rest = (1 - seg(raw, P.up[0], P.up[1])) * BELT_STEP;
          this.shiftBelt(rest);
          this.spin(-(1 - rest / BELT_STEP) * Math.PI);
        }
        const slide =
          seg(raw, P.slide[0], P.slide[1]) - seg(raw, P.back[0], P.back[1]);
        const hold = dropOnBelt
          ? 1 - (1 - BELT_SCALE) * seg(raw, P.slide[0], P.slide[1])
          : takeFromBelt
            ? BELT_SCALE + (1 - BELT_SCALE) * seg(raw, P.up[0], P.up[1])
            : a.hold;
        // Jaws: open on the way down, close on the crate (grab) or open it (drop).
        const open = grab
          ? raw < P.jaw[0]
            ? 0.5 + 0.5 * seg(raw, P.down[0], P.down[0] + (P.down[1] - P.down[0]) * 0.7)
            : 1 - seg(raw, P.jaw[0], P.jaw[1])
          : raw < P.jaw[0]
            ? 0
            : seg(raw, P.jaw[0], P.jaw[1]) -
              0.5 * seg(raw, P.up[0] + (P.up[1] - P.up[0]) * 0.5, P.up[1]);
        this.crane.setJaw(crateWidth * hold, open);
        this.crane.holder.scale.setScalar(hold);
        const y =
          raw < P.up[0]
            ? a.y + (low - a.y) * seg(raw, P.down[0], P.down[1])
            : low + (b.y - low) * seg(raw, P.up[0], P.up[1]);
        this.crane.setPose(a.x + backX * slide, y, a.z, a.grip);
      },
      finish,
    );
  }

  /**
   * Swap with one gripper and two parking places on the floor (in front of and
   * behind the row): park the held crate A in front, take B and park it behind,
   * put A into the free place, take B again. No crates ever touch.
   */
  private swap(
    from: LagerState,
    _to: LagerState,
    a: Pose,
    duration: number,
    finish: () => void,
  ): () => void {
    const back = from.row === 1;
    const zRow = back ? -AUX_Z : 0;
    const slotX = from.arm * SPACING;
    const valueB = back ? from.aux![from.arm] : from.slots[from.arm];
    const tagB = back ? undefined : from.tags?.[from.arm] || undefined;
    const crates = {
      A: this.crate(from.held, from.heldTag || undefined),
      B: this.crate(valueB, tagB),
    };
    const zF = zRow + SWAP_GAP,
      zB = zRow - SWAP_GAP;
    // Everything else stands; both crates are moved by hand below.
    const rest = structuredClone(from);
    if (back) rest.aux![from.arm] = 0;
    else {
      rest.slots[from.arm] = 0;
      if (rest.tags) rest.tags[from.arm] = 0;
    }
    rest.held = 0;
    this.setCrates(rest);
    this.setTower(from);
    this.clear(this.crane.holder);
    this.crane.holder.scale.setScalar(1);

    type Crate = "A" | "B";
    interface Act {
      w: number;
      z: [number, number];
      y: [number, number];
      open: [number, number];
      width: number;
    }
    const acts: Act[] = [];
    const events: { after: number; crate: Crate; where: "hold" | "floor" | "slot" | "back" | "front" }[] = [];
    let z = zRow,
      y = a.y,
      open = 0;
    const push = (w: number, width: number, next: { z?: number; y?: number; open?: number }) => {
      const nz = next.z ?? z,
        ny = next.y ?? y,
        no = next.open ?? open;
      acts.push({ w, z: [z, nz], y: [y, ny], open: [open, no], width });
      z = nz;
      y = ny;
      open = no;
    };
    const widthOf = (c: Crate) => crates[c].userData.width as number;
    const heightOf = (c: Crate) => crates[c].userData.height as number;
    const floor = (c: Crate) => heightOf(c) + HANG * a.grip;
    /** Lower the held crate to the floor at zT and let go. */
    const place = (c: Crate, zT: number, where: "front" | "back" | "slot") => {
      push(1.0, widthOf(c), { z: zT });
      push(1.2, widthOf(c), { y: floor(c) });
      events.push({ after: acts.length - 1, crate: c, where });
      push(0.5, widthOf(c), { open: 1 });
      push(0.9, widthOf(c), { y: a.y });
    };
    /** Open the jaws on the way, lower, close on the crate and lift it. */
    const take = (c: Crate, zT: number) => {
      push(1.0, widthOf(c), { z: zT, open: 1 });
      push(1.2, widthOf(c), { y: floor(c) });
      push(0.5, widthOf(c), { open: 0 });
      events.push({ after: acts.length - 1, crate: c, where: "hold" });
      push(0.9, widthOf(c), { y: a.y });
    };
    place("A", zF, "front");
    take("B", zRow);
    place("B", zB, "back");
    take("A", zF);
    place("A", zRow, "slot");
    take("B", zB);
    push(1.0, widthOf("B"), { z: zRow });

    const total = acts.reduce((sum, act) => sum + act.w, 0);
    const ends: number[] = [];
    acts.reduce((sum, act) => {
      ends.push((sum + act.w) / total);
      return sum + act.w;
    }, 0);
    const lerp = (pair: [number, number], t: number) =>
      pair[0] + (pair[1] - pair[0]) * t;
    const attach = (c: Crate, where: string) => {
      const crate = crates[c];
      const parent = where === "hold" ? this.crane.holder : this.crates;
      if (crate.parent !== parent) parent.add(crate);
      if (where === "hold") crate.position.set(0, -heightOf(c) - HANG, 0);
      else
        crate.position.set(
          slotX,
          0,
          where === "front" ? zF : where === "back" ? zB : zRow,
        );
    };
    return animate(
      this.stage,
      duration,
      (_t, raw) => {
        let index = ends.findIndex((end) => raw <= end);
        if (index < 0) index = acts.length - 1;
        const act = acts[index];
        const start = index ? ends[index - 1] : 0;
        const t = seg(raw, start, ends[index]);
        this.crane.setPose(slotX, lerp(act.y, t), lerp(act.z, t), 1);
        this.crane.setJaw(act.width, lerp(act.open, t));
        // Crates: A starts in the gripper, B on its place; events move them on.
        let where: Record<Crate, string> = { A: "hold", B: "slot" };
        for (const event of events)
          if (raw >= ends[event.after] - 1e-9)
            where = { ...where, [event.crate]: event.where };
        attach("A", where.A);
        attach("B", where.B);
      },
      finish,
    );
  }

  dispose() {
    for (const texture of this.textures.values()) texture.dispose();
    for (const item of this.disposables) item.dispose();
    for (const geometry of this.geometries.values()) geometry.dispose();
    for (const list of this.materials.values())
      for (const surface of new Set(list)) surface.dispose();
    this.stage.dispose();
  }
}
