import * as THREE from "three";
import { PALETTE, mesh, post, type Kit } from "./kit";
import { FARBE } from "../welt/farben";
import { WASSER } from "./gartenBoden";
import type { AssetDef } from "./types";
import type { Point, Task } from "../../../course/engine";

/**
 * Zier eines Wasserfeldes (die Wasserfläche selbst baut gartenWasser.ts). Die Gruppe steht auf der Mitte des Feldes, Höhen absolut.
 * `ripples` pulsieren in der Welt, `reeds` wiegt `WorldWind` im Wind.
 */
export type WaterRig = {
  group: THREE.Group;
  ripples: THREE.Mesh[];
  reeds: THREE.Group[];
};
export type WaterParams = {
  seed: number;
  /** Darf hier (lokal im Feld) etwas am Ufer stehen, das so hoch ist? Ohne Angabe wächst nichts. */
  ufer?: (x: number, z: number, hoehe: number) => boolean;
  /** Feldkoordinaten in der Welt (für fortlaufende Wellenmuster und je Feld andere Zier) */
  cell?: { x: number; z: number };
  /** Sperrkreise (Weltkoordinaten in Feldern, wie `cell`): hier stehen keine Zierstücke über dem Wasser, siehe `keepOutOf` */
  keepOut?: { x: number; z: number; r: number }[];
};

/**
 * Felder mit Gegenständen: Jungtiere (samt Steg), Nest, Bau, Rüben, Steintore, Stationen, Schalter, Fahne, Brücken und
 * Schilfstellen. Zierschilf, Seerosen und Wellenringe der Wasserfelder bleiben mindestens eine Feldlänge davon entfernt
 * (Steg und Gegenstand ragen bis zu einem halben Feld in das Nachbarwasser).
 */
type Placed = Pick<Task, "babies" | "nest" | "burrows" | "turnips" | "stations" | "switches" | "bridges" | "goal" | "start">;
/** Felder, auf oder an denen etwas steht oder geschieht (Start, Ziel, Jungtiere, Nest, Bau, Rüben, Tore, Stationen ...). */
export function objectTiles(task: Placed): Point[] {
  const tiles: Point[] = [task.goal, task.start];
  for (const list of [task.babies, task.burrows, task.stations, task.switches] as ({ position: Point }[] | undefined)[]) list?.forEach((item) => tiles.push(item.position));
  task.turnips?.forEach((item) => tiles.push(item.position, item.gate));
  task.switches?.forEach((item) => tiles.push(...item.gates));
  if (task.nest) tiles.push(task.nest);
  return tiles;
}

export function keepOutOf(task: Placed, offset: Point) {
  const tiles = objectTiles(task);
  const discs = tiles.map((tile) => ({ x: tile.x - offset.x, z: tile.z - offset.z, r: 1.05 }));
  // Brücken und Schilfstellen liegen auf dem Wasserfeld selbst: darauf kein Zierstück
  task.bridges?.forEach((tile) => discs.push({ x: tile.x - offset.x, z: tile.z - offset.z, r: 0.8 }));
  return discs;
}

/** Ist am Ort (lokal im Feld) ein Zierstück erlaubt? */
function allowed(p: WaterParams, x: number, z: number, margin = 0) {
  if (!p.keepOut?.length) return true;
  const cell = cellOf(p);
  return p.keepOut.every((disc) => Math.hypot(cell.x + x - disc.x, cell.z + z - disc.z) >= disc.r + margin);
}

/** Kleiner, reproduzierbarer Zufall je Feld: jedes Feld sieht anders aus, bleibt aber bei jedem Laden gleich. */
function rng(seed: number) {
  let state = (Math.imul(seed | 0, 2654435761) + 0x9e3779b9) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const between = (random: () => number, a: number, b: number) => a + random() * (b - a);

/** Stabiler Schlüssel je Feld; ohne `cell` aus dem Startwert. */
function cellOf({ cell, seed }: WaterParams) {
  return cell ?? { x: seed % 7, z: Math.floor(seed / 7) };
}
const seedOf = (p: WaterParams) => {
  const c = cellOf(p);
  return (c.x * 73856093) ^ (c.z * 19349663) ^ (p.seed * 83492791);
};

type Decor = { ripples: THREE.Mesh[]; reeds: THREE.Group[] };

/** Ein Platz im flachen Wasser am Ufer, den die Welt erlaubt (`ufer`); lokal im Feld. */
function shoreSpot(random: () => number, p: WaterParams, height: number) {
  for (let i = 0; i < 14; i++) {
    const [x, z] = [between(random, -0.48, 0.48), between(random, -0.48, 0.48)];
    if (p.ufer?.(x, z, height) && allowed(p, x, z, 0.14)) return { x, z };
  }
  return undefined;
}

/** Wellenring oder Wellenkamm: nicht jedes Feld, an anderer Stelle, in anderer Größe, mit anderem Takt. */
function ring(kit: Kit, group: THREE.Group, decor: Decor, random: () => number, crest: boolean, p: WaterParams) {
  const size = between(random, 0.6, 1.1);
  const at = { x: between(random, -0.28, 0.28), z: between(random, -0.28, 0.28) };
  if (!allowed(p, at.x, at.z, 0.2)) return;
  const item = mesh(
    crest
      ? kit.geo("waterC-crest", () => new THREE.TorusGeometry(0.13, 0.012, 4, 14, Math.PI))
      : kit.geo("waterA-ring", () => new THREE.TorusGeometry(0.16, 0.008, 4, 24)),
    crest
      ? kit.mat("#d9f3f2")
      : kit.mat(PALETTE.waterLight),
    [at.x, WASSER + 0.002, at.z],
    crest ? [size, 0.6 * size, 1] : [size, 0.65 * size, 1],
  );
  item.rotation.x = Math.PI / 2;
  if (crest) item.rotation.z = random() * Math.PI * 2;
  item.userData.phase = random() * 6.28;
  item.userData.speed = between(random, 0.7, 1.5);
  item.castShadow = false;
  group.add(item);
  decor.ripples.push(item);
}

/** Schilfhalme am Ufer: Büschel aus 3 bis 5 Halmen, je Halm Höhe, Neigung und Dicke anders, mindestens ein Kolben. */
function reedTufts(kit: Kit, group: THREE.Group, decor: Decor, random: () => number, p: WaterParams, broad: boolean) {
  // viele Felder ohne Schilf, einzelne Büschel bleiben klein (ein Schilfplatz ist dagegen ein breiter Gürtel)
  const r = random();
  const tufts = r < 0.5 ? 0 : r < 0.78 ? 1 : r < 0.94 ? 2 : 3;
  for (let t = 0; t < tufts; t++) {
    const spot = shoreSpot(random, p, 0.5);
    if (!spot) continue;
    const stalks = 3 + Math.floor(random() * 3);
    for (let i = 0; i < stalks; i++) {
      const h = between(random, 0.28, 0.5);
      const reed = new THREE.Group();
      reed.name = "reed";
      reed.position.set(spot.x + between(random, -0.09, 0.09), WASSER - 0.03, spot.z + between(random, -0.09, 0.09));
      reed.rotation.z = between(random, -0.22, 0.22);
      reed.rotation.x = between(random, -0.12, 0.12);
      const width = between(random, 0.9, 1.4);
      // Zwischen den Halmen stehen breite Blätter, so wirkt auch ein kleines Büschel dicht.
      if (broad || i % 2) {
        reed.add(mesh(kit.geo(`waterB-blade|${h.toFixed(2)}`, () => new THREE.ConeGeometry(0.036, h, 4)), kit.mat(random() > 0.4 ? FARBE.laubMitte : FARBE.laub), [0, h / 2, 0], [width, 1, 0.3]));
      } else {
        reed.add(mesh(kit.geo(`waterA-stem|${h.toFixed(2)}`, () => new THREE.CylinderGeometry(0.012, 0.02, h, 4)), kit.mat(random() > 0.5 ? FARBE.laub : "#7fb84f"), [0, h / 2, 0], [width, 1, width]));
        if (i === 0 || random() < 0.4) reed.add(mesh(kit.geo("waterA-head", () => new THREE.CylinderGeometry(0.028, 0.028, 0.11, 6)), kit.mat(FARBE.holzDunkel), [0, h + 0.04, 0]));
      }
      group.add(reed);
      decor.reeds.push(reed);
    }
  }
}

/** Seerosenblatt (aus der Mitte geschlitzte Scheibe), selten mit Blüte. */
function leaf(kit: Kit, group: THREE.Group, random: () => number, r: number, bloom: boolean, p: WaterParams) {
  const x = between(random, -0.28, 0.28),
    z = between(random, -0.28, 0.28);
  if (!allowed(p, x, z, 0.2)) return;
  const key = `waterB-pad|${r.toFixed(2)}`;
  const item = mesh(
    kit.geo(key, () => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.absarc(0, 0, r, 0.35, Math.PI * 2 - 0.35, false);
      shape.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 14 });
      g.rotateX(-Math.PI / 2);
      return g;
    }),
    kit.mat(random() > 0.5 ? FARBE.laubMitte : FARBE.laubHell),
    [x, WASSER, z],
  );
  item.rotation.y = random() * 6.28;
  item.castShadow = false;
  group.add(item);
  if (!bloom) return;
  const flower = new THREE.Group();
  flower.position.set(x, WASSER + 0.016, z);
  const petal = kit.geo("waterB-petal", () => new THREE.SphereGeometry(1, 8, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    flower.add(mesh(petal, kit.mat(PALETTE.tulip), [Math.cos(a) * 0.035, 0.02, Math.sin(a) * 0.035], [0.025, 0.05, 0.015], [Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5]));
  }
  flower.add(mesh(petal, kit.mat(PALETTE.gold), [0, 0.02, 0], [0.02, 0.02, 0.02]));
  group.add(flower);
}

/** A: Wellenringe (nicht überall) und Schilfbüschel am Ufer. */
function ripples(kit: Kit, params: WaterParams): WaterRig {
  const random = rng(seedOf(params));
  const group = new THREE.Group();
  const decor: Decor = { ripples: [], reeds: [] };
  if (random() < 0.4) ring(kit, group, decor, random, false, params);
  if (random() < 0.12) leaf(kit, group, random, between(random, 0.06, 0.09), false, params);
  reedTufts(kit, group, decor, random, params, false);
  return { group, ripples: decor.ripples, reeds: decor.reeds };
}

/** B: Seerosenblätter (verstreut, selten mit Blüte), am Ufer breite Schilfblätter. */
function lilies(kit: Kit, params: WaterParams): WaterRig {
  const random = rng(seedOf(params));
  const group = new THREE.Group();
  const decor: Decor = { ripples: [], reeds: [] };
  const pads = random() < 0.45 ? 0 : random() < 0.6 ? 1 : 2 + Math.floor(random() * 2);
  for (let i = 0; i < pads; i++) leaf(kit, group, random, between(random, 0.08, 0.17), random() < 0.3, params);
  if (random() < 0.15) ring(kit, group, decor, random, false, params);
  reedTufts(kit, group, decor, random, params, true);
  return { group, ripples: decor.ripples, reeds: decor.reeds };
}

/** C: Wellenkämme (nicht überall), selten ein Anlegepfahl am Ufer. */
function waves(kit: Kit, params: WaterParams): WaterRig {
  const random = rng(seedOf(params));
  const group = new THREE.Group();
  const decor: Decor = { ripples: [], reeds: [] };
  const crests = random() < 0.45 ? 0 : random() < 0.6 ? 1 : 2;
  for (let i = 0; i < crests; i++) ring(kit, group, decor, random, true, params);
  if (random() < 0.12) leaf(kit, group, random, between(random, 0.06, 0.09), false, params);
  if (random() < 0.22) {
    const spot = shoreSpot(random, params, 0.4);
    if (spot) {
      const pile = new THREE.Group();
      pile.position.set(spot.x, WASSER, spot.z);
      pile.add(mesh(post(kit, 0.04, 0.4, 7), kit.mat(PALETTE.woodDark), [0, 0.18, 0]));
      if (random() < 0.6) {
        const rope = mesh(kit.geo("waterC-rope", () => new THREE.TorusGeometry(0.042, 0.011, 5, 10)), kit.mat(PALETTE.cream), [0, between(random, 0.22, 0.32), 0]);
        rope.rotation.x = Math.PI / 2;
        pile.add(rope);
      }
      group.add(pile);
    }
  }
  reedTufts(kit, group, decor, random, params, false);
  return { group, ripples: decor.ripples, reeds: decor.reeds };
}

export const waterAsset: AssetDef<WaterParams, WaterRig> = {
  id: "water",
  label: "Wasserfeld",
  defaultVariant: "a",
  reason: "Türkises Wasser mit Schaumsaum; je Feld anders verziert. Der satte Ton unterscheidet es klar vom hellen Eis und vom Sandweg.",
  variants: [
    { id: "a", label: "Wellenringe und Schilf", note: "Ruhiges Blau, pulsierende Wellenringe, Schilf mit Rohrkolben", build: ripples },
    { id: "b", label: "Seerosen", note: "Etwas tieferes Blau, Seerosenblätter mit Blüte, breites Schilf", build: lilies },
    { id: "c", label: "Wellenkämme", note: "Helleres Blau mit weißen Wellenkämmen, Anlegepfähle am Rand", build: waves },
  ],
  demo: {
    params: { seed: 1 },
    ground: "none",
    states: [{ label: "Wasser", apply: () => {} }],
  },
};
