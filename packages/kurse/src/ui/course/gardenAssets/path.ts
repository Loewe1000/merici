import * as THREE from "three";
import { PALETTE, blend, mesh, rbox, slab, type Kit } from "./kit";
import type { AssetDef } from "./types";
import { sandMaterial, stoneMaterial, tileUv, woodMaterial } from "./landSurface";

/**
 * Ein begehbares Bodenfeld (Weg oder Felsfeld). Die Gruppe steht auf der Mitte des Feldes; anders als die übrigen
 * Gegenstände sind die Höhen absolut, denn das Feld legt die Bodenhöhe fest (Oberkante etwa 0,153).
 */
export type PathRig = { group: THREE.Group };
export type PathParams = {
  kind: "path" | "rock";
  parity: 0 | 1;
  /** Feld in der Welt: bestimmt Lage der Oberflächenstruktur, Kiesel und Grasbüschel (je Feld anders, stabil) */
  cell?: { x: number; z: number };
  /** Feld trägt Gegenstände (Start, Ziel, Jungtier, Station ...): keine Zierbüschel und Kiesel am Rand */
  occupied?: boolean;
};

/** Stabile Zahl je Feld (ohne `cell`: aus der Parität). */
function hashOf({ cell, parity }: PathParams) {
  const c = cell ?? { x: parity, z: 0 };
  return (Math.imul(c.x + 17, 73856093) ^ Math.imul(c.z + 31, 19349663)) >>> 0;
}
function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Heller, unbeleuchteter Rand: gleichbleibende Kontur trotz greller Sonne. */
function rim(kit: Kit, group: THREE.Group, kind: PathParams["kind"]) {
  const color = kind === "rock" ? PALETTE.rockEdge : PALETTE.pathEdge;
  const item = mesh(kit.geo("tile-rim", () => slab(0.96, 0.96, 0.05, 0.055, 0.005, 2, 1)), kit.basic(color), [0, 0.1, 0]);
  item.castShadow = false;
  item.receiveShadow = false;
  group.add(item);
}
const TOP = 0.151;
/** Feldplatte mit Sandstein- (Wege) oder Steinstruktur (Felsfelder), je Feld in einer von acht Lagen. */
const base = (kit: Kit, color: string, params: PathParams, stone = false) => {
  const h = hashOf(params);
  const variant = h & 7;
  return mesh(
    kit.geo(`tile-base|land|${variant}`, () => tileUv(slab(0.91, 0.91, 0.075, 0.045, 0.012, 3, 1), variant)),
    stone ? stoneMaterial(color) : sandMaterial(color, (h >>> 3) % 3),
    [0, 0.107, 0],
  );
};

/**
 * Winzige Details am Feldrand (höchstens 5 mm hoch, nur außen am Rand, nie in der Mitte): ein paar Grashalme, kleine
 * Kiesel. Nicht jedes Feld, je Feld anders; Felder mit Gegenständen und Felsfelder bleiben ruhig.
 */
function edgeDetail(kit: Kit, group: THREE.Group, params: PathParams) {
  if (params.occupied || params.kind === "rock" || !params.cell) return;
  const random = rng(hashOf(params) ^ 0x5bd1e995);
  const spot = (inset: number) => {
    const side = Math.floor(random() * 4),
      along = (random() - 0.5) * 0.62;
    return side === 0 ? [along, -inset] : side === 1 ? [inset, along] : side === 2 ? [along, inset] : [-inset, along];
  };
  if (random() < 0.22) {
    const [x, z] = spot(0.415 + random() * 0.03);
    const blades = 2 + Math.floor(random() * 3);
    for (let i = 0; i < blades; i++) {
      const height = 0.026 + random() * 0.02;
      const blade = mesh(
        kit.geo(`land-blade|${height.toFixed(3)}`, () => new THREE.ConeGeometry(0.0055, height, 3)),
        kit.mat(random() > 0.5 ? "#8fae78" : "#7a9c68", { roughness: 1 }),
        [x + (random() - 0.5) * 0.04, TOP - 0.002 + height / 2, z + (random() - 0.5) * 0.03],
        [1, 1, 0.6],
        [(random() - 0.5) * 0.5, random() * 3, (random() - 0.5) * 0.5],
      );
      blade.castShadow = false;
      group.add(blade);
    }
  }
  if (random() < 0.3) {
    const stones = 1 + Math.floor(random() * 3);
    for (let i = 0; i < stones; i++) {
      const [x, z] = spot(0.36 + random() * 0.08);
      const r = 0.011 + random() * 0.011;
      const pebble = mesh(
        kit.geo("land-pebble", () => new THREE.DodecahedronGeometry(1, 0)),
        kit.mat(random() > 0.5 ? "#bdb4a2" : "#a69d8c", { roughness: 1 }),
        [x, TOP + r * 0.25, z],
        [r, r * 0.5, r * (0.7 + random() * 0.3)],
        [0, random() * 3, 0],
      );
      pebble.castShadow = false;
      group.add(pebble);
    }
  }
}

/** A: Sandstein, ein ruhiger Fliesenton (abwechselnd zwei Töne). */
function sand(kit: Kit, params: PathParams): PathRig {
  const { kind, parity } = params;
  const group = new THREE.Group();
  rim(kit, group, kind);
  group.add(base(kit, kind === "rock" ? PALETTE.rockTile : [PALETTE.path, PALETTE.pathAlt][parity], params, kind === "rock"));
  edgeDetail(kit, group, params);
  return { group };
}

/** B: Kopfsteinpflaster aus vier weichen Steinen je Feld. */
function cobble(kit: Kit, params: PathParams): PathRig {
  const { kind, parity } = params;
  const group = new THREE.Group();
  rim(kit, group, kind);
  const ground = kind === "rock" ? "#9ea6b3" : blend(PALETTE.path, PALETTE.woodDark, 0.18);
  group.add(base(kit, ground, params, kind === "rock"));
  const tones = kind === "rock" ? [PALETTE.rockTile, "#c7ced7"] : [PALETTE.path, "#e3d1ac", PALETTE.pathAlt];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
    const stone = kit.geo(`tileB-stone|${i}`, () => tileUv(slab(0.38, 0.38, 0.03, 0.13, 0.01, 4, 1), i * 2 + 1, 0.62));
    group.add(mesh(stone, stoneMaterial(tones[(i + parity) % tones.length]), [sx * 0.215, TOP + 0.005, sz * 0.215]));
  });
  edgeDetail(kit, group, params);
  return { group };
}

/** C: Holzbohlen (Wege) beziehungsweise Schieferplatten (Felsfelder). */
function boards(kit: Kit, params: PathParams): PathRig {
  const { kind, parity } = params;
  const group = new THREE.Group();
  rim(kit, group, kind);
  group.add(base(kit, kind === "rock" ? "#a3abb8" : "#bda786", params, kind === "rock"));
  const colors = kind === "rock" ? [PALETTE.rockTile, "#cfd5de", "#b4bcc8"] : [PALETTE.woodLight, "#c6a278", "#ac8860"];
  for (let i = 0; i < 3; i++) {
    const plank = kit.geo(`tileC-plank|${i}`, () => tileUv(rbox(0.8, 0.03, 0.235, 0.05), i === 1 ? 4 : 0, 0.8, 0.8 - i * 0.07));
    group.add(mesh(plank, (kind === "rock" ? stoneMaterial : woodMaterial)(colors[(i + parity) % 3]), [0, TOP + 0.004, (i - 1) * 0.265]));
  }
  edgeDetail(kit, group, params);
  return { group };
}

export const pathAsset: AssetDef<PathParams, PathRig> = {
  id: "path",
  label: "Wegfeld",
  defaultVariant: "a",
  reason: "Ruhige Fliesen mit feinem Korn, weicher Fugenverschattung und vereinzelten Kieseln und Halmen am Rand: das Raster bleibt lesbar, Gegenstände bleiben der Blickfang.",
  variants: [
    { id: "a", label: "Sandstein", note: "Glatte Sandfliese in zwei Tönen, unverändert", build: sand },
    { id: "b", label: "Kopfsteinpflaster", note: "Vier gerundete Pflastersteine je Feld", build: cobble },
    { id: "c", label: "Holzbohlen", note: "Drei Holzbohlen quer, Felsfelder als Schieferplatten", build: boards },
  ],
  demo: { params: { kind: "path", parity: 0 }, ground: "none", states: [{ label: "Weg", apply: () => {} }] },
};
