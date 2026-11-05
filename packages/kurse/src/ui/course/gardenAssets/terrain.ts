import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Task } from "../../../course/engine";
import { STEP_HEIGHT, hasHeights, heightAt } from "../../../course/heights";
import { rbox, type Kit } from "./kit";
import { strataMaterial, turfMaterial } from "./landSurface";
import { foamMaterial } from "./waterSurface";

/** Uferschaum am Fuß von Sockelwänden: aus (wie am Inselufer); nur der Schaum unter Wasserfällen bleibt. */
const SOCKEL_SCHAUM = false;

/**
 * Höhen im Garten (docs/HOEHEN_KONZEPT.md): jede höhere Ebene ist ein Sockel aus Erde mit sichtbarer Seitenwand (Schichten
 * wie am Inselrand), einer Grasnarbe an der Oberkante, einem weichen Schatten am Fuß der Wand und, wo Wasser auf
 * verschiedenen Höhen liegt, einem kleinen Wasserfall mit Schaum (nur Kulisse).
 *
 * Alles ist pro Ebene zu je einem Netz zusammengefasst (Erdwände, Rasen), dazu je ein Netz für Fußschatten und
 * Wasserfälle: wenige Zeichenaufrufe unabhängig von der Größe der Welt. Ohne `heights` entsteht nichts.
 */

/** Oberkante des Rasens der Insel (siehe island.ts) und Höhe der Wegfelder (kit.ts: GROUND, path.ts: TOP) */
const TURF = 0.108;
const TILE = 0.153;
/** Wasseroberfläche und Grund eines Wasserfeldes (water.ts) */
const WATER = 0.109;
const FLOOR = -0.03;

/** Höhe (Meter) der Ebene eines Feldes über dem Grundniveau */
export const levelOf = (task: Pick<Task, "heights">, x: number, z: number) => heightAt(task, { x, z }) * STEP_HEIGHT;

type V3 = [number, number, number];
/** Sammelt Vierecke mit eigenen Normalen und Texturkoordinaten zu einer Geometrie. */
class Quads {
  position: number[] = [];
  normal: number[] = [];
  uv: number[] = [];
  index: number[] = [];
  /** Ecken gegen den Uhrzeigersinn von außen betrachtet (a unten links, b unten rechts, c oben rechts, d oben links) */
  add(a: V3, b: V3, c: V3, d: V3, n: V3, uv: [number, number][]) {
    const base = this.position.length / 3;
    for (const [i, p] of [a, b, c, d].entries()) {
      this.position.push(...p);
      this.normal.push(...n);
      this.uv.push(...uv[i]);
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  get empty() {
    return this.index.length === 0;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.index);
    return g;
  }
}

const DIRS = [
  { dx: 0, dz: -1 },
  { dx: 1, dz: 0 },
  { dx: 0, dz: 1 },
  { dx: -1, dz: 0 },
] as const;

/** Streifen mit Wasserstrahlen (hell auf durchscheinendem Blau), senkrecht nach unten laufend. */
let fallTexture: THREE.CanvasTexture | undefined;
let fallMaterial: THREE.MeshBasicMaterial | undefined;
let shadowTexture: THREE.CanvasTexture | undefined;
let shadowMaterial: THREE.MeshBasicMaterial | undefined;

function fallLook() {
  if (fallMaterial || typeof document === "undefined") return fallMaterial;
  const size = 128;
  const element = document.createElement("canvas");
  element.width = element.height = size;
  const c = element.getContext("2d");
  if (!c) return undefined;
  c.fillStyle = "rgba(120,176,214,0.78)";
  c.fillRect(0, 0, size, size);
  let seed = 4242;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // senkrechte Strahlen, nahtlos nach oben und unten (Texturversatz läuft nach unten)
  for (let i = 0; i < 26; i++) {
    const x = random() * size,
      w = 1.5 + random() * 3.5,
      length = 24 + random() * 70,
      y = random() * size;
    c.fillStyle = `rgba(255,255,255,${0.35 + random() * 0.45})`;
    for (const oy of [-size, 0, size]) c.fillRect(x, y + oy, w, length);
  }
  fallTexture = new THREE.CanvasTexture(element);
  fallTexture.colorSpace = THREE.SRGBColorSpace;
  fallTexture.wrapS = fallTexture.wrapT = THREE.RepeatWrapping;
  fallMaterial = new THREE.MeshBasicMaterial({
    map: fallTexture,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: true,
  });
  return fallMaterial;
}

/** Weicher Schatten am Fuß der Wand: dunkel an der Wand, nach außen auslaufend. */
function footShadow() {
  if (shadowMaterial || typeof document === "undefined") return shadowMaterial;
  const element = document.createElement("canvas");
  element.width = 4;
  element.height = 64;
  const c = element.getContext("2d");
  if (!c) return undefined;
  const g = c.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "rgba(40,36,44,0.5)");
  g.addColorStop(0.45, "rgba(40,36,44,0.2)");
  g.addColorStop(1, "rgba(40,36,44,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 64);
  shadowTexture = new THREE.CanvasTexture(element);
  shadowTexture.colorSpace = THREE.SRGBColorSpace;
  shadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });
  return shadowMaterial;
}

/** Wasserfälle bewegen sich mit der ohnehin laufenden Bildschleife (nur Texturversatz). */
export function animateFalls(elapsed: number) {
  if (fallTexture) fallTexture.offset.y = elapsed * 0.9;
}

export type Terrain = {
  group: THREE.Group;
  /** Meter über dem Grundniveau, auf dem das Feld (x, z) liegt */
  levelAt: (x: number, z: number) => number;
  /** Höchste Ebene der Welt (Meter) */
  top: number;
};

/**
 * Sockel, Fußschatten und Wasserfälle. `offset`: Feld in der Inselmitte; `colors`: Erde und Rasen der Insel (siehe island.ts).
 */
/** Rechteckige Grasfläche (Streifen) am Rand für kleine Randteile (Mast, Seilpfosten): Mitte und Maße in Feldern, Ebene in Metern. */
export type Pad = { x: number; z: number; w: number; d: number; level: number };

export function buildTerrain(
  kit: Kit,
  task: Pick<Task, "world" | "heights">,
  offset: { x: number; z: number },
  colors: { earth: string; grass: string },
  pads: Pad[] = [],
): Terrain {
  const group = new THREE.Group();
  group.name = "terrain";
  const rows = task.world.length;
  const columns = Math.max(...task.world.map((row) => row.length));
  const level = (x: number, z: number) => levelOf(task, x, z);
  const inside = (x: number, z: number) => x >= 0 && z >= 0 && x < columns && z < rows;
  const isWater = (x: number, z: number) => task.world[z]?.[x] === "~";
  const top = Math.max(0, ...task.world.flatMap((row, z) => [...row].map((_, x) => level(x, z))));
  const terrain: Terrain = { group, levelAt: level, top };
  if (!hasHeights(task) && !pads.length) return terrain;

  const earth = new Map<number, Quads>();
  const turf = new Map<number, Quads>();
  const lips = new Map<number, THREE.BufferGeometry[]>();
  const shadow = new Quads();
  const falls = new Quads();
  const foam = new Quads();
  const quads = (map: Map<number, Quads>, key: number) => map.get(key) ?? map.set(key, new Quads()).get(key)!;

  for (let z = 0; z < rows; z++)
    for (let x = 0; x < task.world[z].length; x++) {
      const h = level(x, z);
      const cell = heightAt(task, { x, z });
      if (cell <= 0) continue;
      const cx = x - offset.x,
        cz = z - offset.z;
      const water = isWater(x, z);
      // Rasenplatte (Wasserfelder sind Mulden: ihr Grund liegt unter dem Wasser)
      if (!water) {
        quads(turf, cell).add(
          [cx - 0.5, h + TURF, cz + 0.5],
          [cx + 0.5, h + TURF, cz + 0.5],
          [cx + 0.5, h + TURF, cz - 0.5],
          [cx - 0.5, h + TURF, cz - 0.5],
          [0, 1, 0],
          [[cx - 0.5, cz + 0.5], [cx + 0.5, cz + 0.5], [cx + 0.5, cz - 0.5], [cx - 0.5, cz - 0.5]],
        );
      }
      for (const { dx, dz } of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        const neighbour = inside(nx, nz) ? level(nx, nz) : 0;
        const neighbourWater = inside(nx, nz) && isWater(nx, nz);
        const lower = neighbour < h - 1e-6 || !inside(nx, nz);
        // Normale der Wand und Richtung entlang der Kante (von links nach rechts, von außen gesehen)
        const n: V3 = [dx, 0, dz];
        const t: V3 = [dz, 0, -dx];
        const mid: V3 = [cx + dx * 0.5, 0, cz + dz * 0.5];
        const edge = (s: number, y: number): V3 => [mid[0] + t[0] * s, y, mid[2] + t[2] * s];
        const along = (s: number) => mid[0] * Math.abs(t[0]) + mid[2] * Math.abs(t[2]) + s * (t[0] + t[2]);
        if (lower) {
          // Erdwand von der Oberkante des Nachbarn (bei Wasser bis zum Grund, durch das Wasser sichtbar) bis unter die Grasnarbe
          const bottom = neighbourWater ? neighbour + FLOOR : (inside(nx, nz) ? neighbour : 0) + 0.06;
          const topEdge = h + TURF - 0.01;
          quads(earth, cell).add(
            edge(-0.5, bottom),
            edge(0.5, bottom),
            edge(0.5, topEdge),
            edge(-0.5, topEdge),
            n,
            [[along(-0.5), bottom], [along(0.5), bottom], [along(0.5), topEdge], [along(-0.5), topEdge]],
          );
          // Grasnarbe: weich gerundeter Streifen an der Oberkante, ragt eine Spur über die Wand
          const length = 1.03;
          const lip = kit.geo(`terrain-lip|${dx !== 0}`, () => (dx !== 0 ? rbox(0.07, 0.075, length, 0.03) : rbox(length, 0.075, 0.07, 0.03)));
          const placed = lip.clone();
          placed.translate(cx + dx * (0.5 - 0.023), h + TURF - 0.0335, cz + dz * (0.5 - 0.023));
          (lips.get(cell) ?? lips.set(cell, []).get(cell)!).push(placed);
          // weicher Fußschatten auf dem tieferen Feld
          if (!neighbourWater) {
            const y = (inside(nx, nz) ? neighbour : 0) + (inside(nx, nz) ? TILE : TURF + 0.004);
            const reach = inside(nx, nz) ? 0.4 : 0.24;
            const a: V3 = [mid[0] + t[0] * -0.5, y, mid[2] + t[2] * -0.5];
            const b: V3 = [mid[0] + t[0] * 0.5, y, mid[2] + t[2] * 0.5];
            shadow.add(
              [a[0] + dx * reach, y, a[2] + dz * reach],
              [b[0] + dx * reach, y, b[2] + dz * reach],
              b,
              a,
              [0, 1, 0],
              [[0, 0], [1, 0], [1, 1], [0, 1]],
            );
          }
          // Wasserfall und Schaum: Wasser fällt in Wasser auf tieferer Ebene
          if (water && neighbourWater) {
            const upper = h + WATER,
              lowerSurface = neighbour + WATER;
            const inset = 0.08;
            const lean = 0.05;
            falls.add(
              edge(-0.5 + inset, lowerSurface + 0.004),
              edge(0.5 - inset, lowerSurface + 0.004),
              edge(0.5 - inset, upper),
              edge(-0.5 + inset, upper),
              n,
              [[0, 0], [1, 0], [1, (upper - lowerSurface) * 2.2], [0, (upper - lowerSurface) * 2.2]],
            );
            // der Strahl schiebt sich unten ein Stück nach außen (fällt in einem leichten Bogen)
            const last = falls.position.length - 12;
            for (const k of [0, 1]) {
              falls.position[last + k * 3] += dx * lean;
              falls.position[last + k * 3 + 2] += dz * lean;
            }
            // Schaumteppich am Fuß
            const y = lowerSurface + 0.0025;
            const wide = 0.42,
              deep = 0.34;
            foam.add(
              [mid[0] + t[0] * -wide + dx * deep, y, mid[2] + t[2] * -wide + dz * deep],
              [mid[0] + t[0] * wide + dx * deep, y, mid[2] + t[2] * wide + dz * deep],
              [mid[0] + t[0] * wide, y, mid[2] + t[2] * wide],
              [mid[0] + t[0] * -wide, y, mid[2] + t[2] * -wide],
              [0, 1, 0],
              [[0, 0], [1, 0], [1, 1], [0, 1]],
            );
          }
        } else if (!water && neighbourWater && Math.abs(neighbour - h) < 1e-6) {
          // Ufer einer Mulde auf derselben Ebene: Rasenwand hinunter bis zum Grund (durch das Wasser sichtbar)
          const bottom = h + FLOOR;
          const topEdge = h + TURF;
          quads(turf, cell).add(
            edge(-0.5, bottom),
            edge(0.5, bottom),
            edge(0.5, topEdge),
            edge(-0.5, topEdge),
            n,
            [[along(-0.5), bottom], [along(0.5), bottom], [along(0.5), topEdge], [along(-0.5), topEdge]],
          );
        }
      }
    }

  // Streifen: Grasflächen über dem Wasser, nahtlos mit Seitenwand bis zum Grund, Grasnarbe und Schaum außen
  const padEarth = new Quads();
  const padTurf = new Quads();
  const padLips: THREE.BufferGeometry[] = [];
  for (const pad of pads) {
    const under = { x: Math.round(pad.x), z: Math.round(pad.z) };
    const wet = isWater(under.x, under.z);
    const lowerLevel = inside(under.x, under.z) ? level(under.x, under.z) : 0;
    const x0 = pad.x - offset.x - pad.w / 2, x1 = pad.x - offset.x + pad.w / 2;
    const z0 = pad.z - offset.z - pad.d / 2, z1 = pad.z - offset.z + pad.d / 2;
    const y = pad.level + TURF + 0.006;
    padTurf.add([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
    const bottom = wet ? lowerLevel + FLOOR : pad.level + 0.05;
    const water = lowerLevel + WATER + 0.003;
    const sides: { n: V3; a: [number, number]; b: [number, number] }[] = [
      { n: [0, 0, -1], a: [x1, z0], b: [x0, z0] },
      { n: [1, 0, 0], a: [x1, z1], b: [x1, z0] },
      { n: [0, 0, 1], a: [x0, z1], b: [x1, z1] },
      { n: [-1, 0, 0], a: [x0, z0], b: [x0, z1] },
    ];
    for (const { n, a, b } of sides) {
      // die Seite, an der die Fläche an das Feld stößt, bekommt keine Wand (die Mitte des Feldes liegt auf ihrer anderen Seite)
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const outside = { x: Math.round(mx + n[0] * 0.2 + offset.x), z: Math.round(mz + n[2] * 0.2 + offset.z) };
      if (inside(outside.x, outside.z) && !isWater(outside.x, outside.z) && task.world[outside.z]?.[outside.x] !== undefined) continue;
      padEarth.add([a[0], bottom, a[1]], [b[0], bottom, b[1]], [b[0], y - 0.01, b[1]], [a[0], y - 0.01, a[1]], n, [[a[0] + a[1], bottom], [b[0] + b[1], bottom], [b[0] + b[1], y], [a[0] + a[1], y]]);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.03;
      const horizontal = n[2] !== 0;
      const lip = kit.geo(`pad-lip|${horizontal}|${length.toFixed(3)}`, () => (horizontal ? rbox(length, 0.075, 0.07, 0.03) : rbox(0.07, 0.075, length, 0.03)));
      const placed = lip.clone();
      placed.translate(mx + n[0] * -0.023, y - 0.0335 + 0.004, mz + n[2] * -0.023);
      padLips.push(placed);
      if (wet && SOCKEL_SCHAUM) {
        // Schaum am Fuß der Wand, auf der Wasserfläche
        const reach = 0.17;
        const t: V3 = [n[2], 0, -n[0]];
        const half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.05;
        foam.add(
          [mx + n[0] * reach + t[0] * -half, water, mz + n[2] * reach + t[2] * -half],
          [mx + n[0] * reach + t[0] * half, water, mz + n[2] * reach + t[2] * half],
          [mx + t[0] * half, water, mz + t[2] * half],
          [mx + t[0] * -half, water, mz + t[2] * -half],
          [0, 1, 0],
          [[0, 0], [1, 0], [1, 1], [0, 1]],
        );
      }
    }
  }
  if (!padEarth.empty) {
    const wall = new THREE.Mesh(padEarth.geometry(), strataMaterial(colors.earth));
    wall.name = "streifen-erde";
    wall.castShadow = wall.receiveShadow = true;
    group.add(wall);
  }
  if (!padTurf.empty) {
    const flat = [padTurf.geometry().toNonIndexed(), ...padLips.map((g) => g.index ? g.toNonIndexed() : g)];
    for (const g of flat) {
      for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      const position = g.getAttribute("position"), uv = g.getAttribute("uv");
      for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i), position.getZ(i));
    }
    const merged = mergeGeometries(flat, false);
    if (merged) {
      const mesh = new THREE.Mesh(merged, turfMaterial(colors.grass));
      mesh.name = "streifen-gras";
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  const earthMaterial = strataMaterial(colors.earth);
  const turfLook = turfMaterial(colors.grass);
  const levels = [...new Set([...earth.keys(), ...turf.keys(), ...lips.keys()])].sort();
  for (const cell of levels) {
    const walls = earth.get(cell);
    if (walls && !walls.empty) {
      const wall = new THREE.Mesh(walls.geometry(), earthMaterial);
      wall.name = `sockel-${cell}-erde`;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
    }
    const geometries: THREE.BufferGeometry[] = [];
    const plates = turf.get(cell);
    if (plates && !plates.empty) geometries.push(plates.geometry());
    for (const lip of lips.get(cell) ?? []) geometries.push(lip);
    if (geometries.length) {
      // gleiche Attribute für alle Teile: Rasenplatten sind indiziert, die Streifen nicht
      const flat = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
      for (const g of flat) {
        for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
        // Rasen in Weltkoordinaten, wie die Rasenplatte der Insel
        const position = g.getAttribute("position");
        const uv = g.getAttribute("uv");
        for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i), position.getZ(i));
      }
      const merged = mergeGeometries(flat, false);
      if (merged) {
        const mesh = new THREE.Mesh(merged, turfLook);
        mesh.name = `sockel-${cell}-gras`;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
  }
  if (!shadow.empty) {
    const material = footShadow();
    if (material) {
      const mesh = new THREE.Mesh(shadow.geometry(), material);
      mesh.name = "sockel-fussschatten";
      mesh.renderOrder = 1;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
    }
  }
  if (!falls.empty) {
    const material = fallLook();
    if (material) {
      const mesh = new THREE.Mesh(falls.geometry(), material);
      mesh.name = "wasserfall";
      mesh.renderOrder = 3;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
    }
  }
  if (!foam.empty) {
    const mesh = new THREE.Mesh(foam.geometry(), foamMaterial());
    mesh.name = "wasserfall-schaum";
    mesh.renderOrder = 3;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  }
  return terrain;
}
