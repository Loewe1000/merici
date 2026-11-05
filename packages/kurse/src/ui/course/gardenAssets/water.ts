import * as THREE from "three";
import { PALETTE, mesh, post, type Kit } from "./kit";
import { floorMaterial, foamMaterial, seamMaterial, waterMaterial, worldUv } from "./waterSurface";
import { frameShapes, regionsOf, waterShapes } from "./waterGeometry";
import type { AssetDef } from "./types";
import type { Point, Task } from "../../../course/engine";

/**
 * Ein Wasserfeld. Die Gruppe steht auf der Mitte des Feldes, Höhen absolut (Wasseroberfläche etwa 0,115).
 * `ripples` pulsieren in der Welt, `reeds` wiegt `WorldWind` im Wind.
 */
export type WaterRig = {
  group: THREE.Group;
  /** Farben des Gewässers (für `waterBody`) */
  style: WaterStyle;
  ripples: THREE.Mesh[];
  reeds: THREE.Group[];
};
export type WaterParams = {
  /** Feld trägt ein Zierstück (jedes dritte Feld) */
  accent: boolean;
  /** Feld am Rand, bekommt Randzier (Schilf, Pfähle) */
  edge: boolean;
  seed: number;
  /** Seiten am Land (Schaumsaum); ohne Angabe kein Schaum */
  shore?: Shore;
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

/**
 * Welche Seiten eines Wasserfeldes ans Land grenzen (Schaumsaum). `isWater(dx, dz)` fragt das Nachbarfeld ab;
 * außerhalb des Feldes liegt immer Ufer (die Insel).
 */
export type Shore = { n: boolean; e: boolean; s: boolean; w: boolean };
export function shoreOf(isWater: (dx: number, dz: number) => boolean): Shore {
  return { n: !isWater(0, -1), e: !isWater(1, 0), s: !isWater(0, 1), w: !isWater(-1, 0) };
}

/** Obere Wasserkante und Tiefe: Wasserfläche knapp unter der Randkante, Sandboden am Grund der Insel-Mulde. */
const SURFACE = 0.109;
const FLOOR = -0.03;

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

export type WaterStyle = { color: string; floor: string };
const STYLES = {
  a: { color: "#2a77a8", floor: "#c9b98e" },
  b: { color: "#2a8394", floor: "#b3ad84" },
  c: { color: "#3a74b4", floor: "#bcb8a4" },
} as const;
type Decor = { ripples: THREE.Mesh[]; reeds: THREE.Group[] };

/**
 * Zier am Grund eines Feldes (durch das Wasser sichtbar): Kiesel, Wasserpflanzen, selten ein Fischschatten.
 * Oberfläche, Grund und Ufer gehören dem Gewässer (`waterBody`), nicht dem Feld.
 */
function ground(kit: Kit, group: THREE.Group, p: WaterParams, random: () => number) {
  if (random() < 0.4) {
    const stones = 2 + Math.floor(random() * 4);
    for (let i = 0; i < stones; i++) {
      const r = between(random, 0.018, 0.05);
      const stone = mesh(
        kit.geo("water-pebble", () => new THREE.DodecahedronGeometry(1)),
        kit.mat(random() > 0.5 ? "#a9a08c" : "#8c8676", { roughness: 1 }),
        [between(random, -0.4, 0.4), FLOOR + r * 0.3, between(random, -0.4, 0.4)],
        [r, r * 0.55, r * between(random, 0.7, 1)],
        [0, random() * 3, 0],
      );
      stone.castShadow = false;
      group.add(stone);
    }
  }
  if (random() < 0.3) {
    const strands = 2 + Math.floor(random() * 3);
    const cx = between(random, -0.3, 0.3),
      cz = between(random, -0.3, 0.3);
    for (let i = 0; i < strands; i++) {
      const h = between(random, 0.07, 0.13);
      const blade = mesh(
        kit.geo(`water-weed|${h.toFixed(2)}`, () => new THREE.ConeGeometry(0.016, h, 4)),
        kit.mat(random() > 0.5 ? "#4f8a62" : "#3f7a58", { roughness: 1 }),
        [cx + between(random, -0.04, 0.04), FLOOR + h / 2, cz + between(random, -0.04, 0.04)],
        [1, 1, 0.5],
        [0, random() * 3, between(random, -0.25, 0.25)],
      );
      blade.castShadow = false;
      group.add(blade);
    }
  }
  if (random() < 0.05) {
    const fish = mesh(
      kit.geo("water-fish", () => new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2)),
      kit.basic("#1d3a4a", { transparent: true, opacity: 0.5, toneMapped: true }),
      [between(random, -0.25, 0.25), FLOOR + 0.002, between(random, -0.25, 0.25)],
      [0.07, 1, 0.03],
      [0, random() * 6, 0],
    );
    fish.castShadow = false;
    fish.receiveShadow = false;
    group.add(fish);
  }
  void p;
}

/**
 * Ein zusammenhängendes Gewässer je Gebiet benachbarter Wasserfelder: eine Oberfläche, ein Grund, ein Rahmen
 * und der Schaumsaum nur dort, wo Wasser ans Land oder an den Inselrand stößt, mit gerundeten Außenecken. Das Raster
 * bleibt am Grund lesbar: jedes Feld ist an seinen Kanten sanft verdunkelt (wie eine weiche Fuge unter dem Wasser) und
 * hat einen minimal anderen Ton; zum Ufer hin wird der Sand heller, in der Mitte dunkler (Tiefe).
 * `cells`: Felder (ganzzahlig, Raster); `origin`: Feld, das in der Mitte der Insel liegt (Mittelpunktsverschiebung).
 */
export function waterBody(kit: Kit, style: WaterStyle, cells: { x: number; z: number }[], origin: { x: number; z: number }) {
  const group = new THREE.Group();
  group.position.set(-origin.x, 0, -origin.z);
  const have = new Set(cells.map((cell) => `${cell.x},${cell.z}`));
  const land = (x: number, z: number) => !have.has(`${x},${z}`);
  for (const region of regionsOf(cells)) {
    // Oberfläche
    const top = mesh(
      new THREE.ShapeGeometry(waterShapes(region, 0.045), 4).rotateX(-Math.PI / 2),
      waterMaterial(style.color),
      [0, SURFACE, 0],
    );
    worldUv(top.geometry, 0, 0, 0.11);
    top.castShadow = false;
    top.receiveShadow = false;
    top.renderOrder = 1;
    group.add(top);
    // Rahmen entlang des Ufers
    const rim = mesh(
      new THREE.ExtrudeGeometry(frameShapes(region, 0.02, 0.05), { depth: 0.05, bevelEnabled: false, curveSegments: 3 }).rotateX(-Math.PI / 2),
      kit.basic(PALETTE.waterEdge),
      [0, 0.065, 0],
    );
    rim.castShadow = false;
    rim.receiveShadow = false;
    group.add(rim);
    // Grund: quadratische Felder mit Eckfarben (weiche Fugen, Tiefe), unter dem Rasen der Insel weitergeführt
    group.add(floorMesh(style, region.cells, land));
    // Rasterhinweis: hauchdünne helle Linien nur zwischen zwei Wasserfeldern (am Ufer gibt es ohnehin den Rahmen)
    const seams: number[] = [];
    for (const { x, z } of region.cells) {
      if (!land(x + 1, z)) seams.push(x + 0.5, SURFACE + 0.0008, z - 0.5, x + 0.5, SURFACE + 0.0008, z + 0.5);
      if (!land(x, z + 1)) seams.push(x - 0.5, SURFACE + 0.0008, z + 0.5, x + 0.5, SURFACE + 0.0008, z + 0.5);
    }
    if (seams.length) {
      const lines = new THREE.BufferGeometry();
      lines.setAttribute("position", new THREE.Float32BufferAttribute(seams, 3));
      const grid = new THREE.LineSegments(lines, seamMaterial());
      grid.renderOrder = 2;
      group.add(grid);
    }
    // Kein Uferschaum mehr (wirkte je nach Kamera unruhig, Oktober 2026); foamMesh bleibt für spätere Nutzung.
  }
  return group;
}

const hashCell = (x: number, z: number) => (Math.imul(x + 101, 73856093) ^ Math.imul(z + 57, 19349663)) >>> 0;

function floorMesh(style: WaterStyle, cells: { x: number; z: number }[], land: (x: number, z: number) => boolean) {
  const N = 4;
  const positions: number[] = [],
    colors: number[] = [],
    uvs: number[] = [],
    index: number[] = [];
  // Abstand eines Punktes zum nächsten Land (in Feldern, bis 2,5): bestimmt die Tiefe
  const depth = (x: number, z: number) => {
    let best = 2.5;
    const cx = Math.round(x),
      cz = Math.round(z);
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        if (!land(cx + i, cz + j)) continue;
        const dx = Math.max(Math.abs(x - (cx + i)) - 0.5, 0),
          dz = Math.max(Math.abs(z - (cz + j)) - 0.5, 0);
        best = Math.min(best, Math.hypot(dx, dz));
      }
    return best;
  };
  const tone = new THREE.Color(1, 1, 1);
  for (const { x, z } of cells) {
    const jitter = 0.95 + ((hashCell(x, z) % 1000) / 1000) * 0.1;
    const base = positions.length / 3;
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= N; j++) {
        const px = x - 0.5 + i / N,
          pz = z - 0.5 + j / N;
        const edge = Math.min(i, N - i, j, N - j) === 0 ? 1 : 0;
        const d = Math.min(1, depth(px, pz) / 1.6);
        const shade = (1 - 0.34 * smooth(d)) * jitter * (1 - 0.2 * edge);
        tone.setRGB(shade, shade * 1.0, shade * 1.04);
        positions.push(px, FLOOR, pz);
        uvs.push(px * 0.17, pz * 0.17);
        colors.push(tone.r, tone.g, tone.b);
      }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const a = base + i * (N + 1) + j,
          b = a + 1,
          c = a + N + 1,
          d = c + 1;
        index.push(a, b, c, b, d, c);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const floor = new THREE.Mesh(geometry, floorMaterial(style.floor));
  floor.receiveShadow = true;
  return floor;
}
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Schaumsaum an der ganzen Uferlinie: jede Wasserkante, die an Land stößt (Inselrand, Wege, Felsen, Nest, Bau, Eis ...),
 * bekommt einen Streifen. Die Enden sind je nach Nachbarschaft so geschnitten, dass die Streifen lückenlos aneinander
 * stoßen und sich nie überlappen: gerade weiter (bündig), Außenecke (Nord-/Süd-Streifen weichen dem West-/Ost-Streifen),
 * Innenecke (der Nord-/Süd-Streifen läuft um die Ecke bis zum Streifen des Diagonalfeldes).
 */
const FOAM_NEAR = 0.305,
  FOAM_FAR = 0.465;
export function foamMesh(cells: { x: number; z: number }[], land: (x: number, z: number) => boolean) {
  const positions: number[] = [],
    uvs: number[] = [],
    index: number[] = [];
  const y = SURFACE + 0.0012;
  for (const { x, z } of cells) {
    const random = rng(hashCell(x, z) ^ 0x2f6e2b1);
    for (const [nx, nz] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      const flip = random() > 0.5;
      if (!land(x + nx, z + nz)) continue;
      const tx = -nz,
        tz = nx; // Richtung entlang der Kante
      const horizontal = nz !== 0;
      // Enden: Außenecke des Wassers (Land um die Ecke): beide Streifen auf Gehrung (keine Überlappung);
      // gerade weiter: bündig; Land ragt mit einer Ecke ins Wasser: beide Streifen enden bündig, ein weicher Viertelring
      // (vom Nord/Süd-Streifen gezeichnet) läuft um die Landecke.
      // Wasserecke (Land um die Ecke): beide Streifen enden auf Gehrung (45°-Schnitt: Ende = Abstand quer zum Streifen).
      const end = (e: number, across: number) => (land(x + tx * e, z + tz * e) ? across : 0.5);
      if (horizontal)
        for (const e of [-1, 1]) {
          const [ex, ez] = [x + tx * e, z + tz * e];
          if (land(ex, ez) || land(ex + nx, ez + nz)) continue;
          // Landecke Q: Viertelring um Q mit den Radien 0,035 bis 0,195
          const qx = x + tx * e * 0.5 + nx * 0.5,
            qz = z + tz * e * 0.5 + nz * 0.5;
          const steps = 8;
          const base = positions.length / 3;
          for (let k = 0; k <= steps; k++) {
            const th = (k / steps) * (Math.PI / 2);
            const dx = Math.cos(th) * e * tx - Math.sin(th) * nx,
              dz = Math.cos(th) * e * tz - Math.sin(th) * nz;
            for (const [r, v] of [[0.035, 1], [0.195, 0]] as const) {
              positions.push(qx + dx * r, y, qz + dz * r);
              uvs.push(k / steps, v);
            }
          }
          for (let k = 0; k < steps; k++) {
            const i = base + k * 2;
            index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
          }
        }
      const base = positions.length / 3;
      for (const [along, across, u, v] of [
        [-end(-1, FOAM_NEAR), FOAM_NEAR, flip ? 1 : 0, 0],
        [end(1, FOAM_NEAR), FOAM_NEAR, flip ? 0 : 1, 0],
        [end(1, FOAM_FAR), FOAM_FAR, flip ? 0 : 1, 1],
        [-end(-1, FOAM_FAR), FOAM_FAR, flip ? 1 : 0, 1],
      ]) {
        positions.push(x + tx * along + nx * across, y, z + tz * along + nz * across);
        uvs.push(u, v);
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  if (!index.length) return undefined;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  const foam = new THREE.Mesh(geometry, foamMaterial());
  foam.renderOrder = 2;
  foam.castShadow = false;
  foam.receiveShadow = false;
  return foam;
}

/** Ein Platz am Ufer (bevorzugt an einer Landseite, nie in offenem Wasser): Mittelpunkt in Feldkoordinaten. */
function shoreSpot(random: () => number, shore?: Shore) {
  const sides = (["n", "e", "s", "w"] as const).filter((side) => shore?.[side]);
  if (!sides.length) return undefined;
  const side = sides[Math.floor(random() * sides.length)];
  const along = between(random, -0.32, 0.32),
    inset = between(random, 0.33, 0.41);
  return side === "n" ? { x: along, z: -inset } : side === "s" ? { x: along, z: inset } : side === "e" ? { x: inset, z: along } : { x: -inset, z: along };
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
      ? kit.basic("#e8f1f8", { transparent: true, opacity: 0.8, toneMapped: true })
      : kit.basic(PALETTE.waterLight, { transparent: true, opacity: 0.55, toneMapped: true }),
    [at.x, 0.119, at.z],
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

/** Schilfhalme am Ufer: Büschel aus 1 bis 3 Halmen, je Halm Höhe, Neigung und Dicke anders, Kolben nicht immer. */
function reedTufts(kit: Kit, group: THREE.Group, decor: Decor, random: () => number, p: WaterParams, broad: boolean) {
  const shore = p.shore;
  // viele Felder ohne Schilf, einzelne Büschel bleiben klein (ein Schilfplatz ist dagegen ein breiter Gürtel)
  const r = random();
  const tufts = r < 0.5 ? 0 : r < 0.78 ? 1 : r < 0.94 ? 2 : 3;
  for (let t = 0; t < tufts; t++) {
    const spot = shoreSpot(random, shore);
    if (!spot || !allowed(p, spot.x, spot.z, 0.1)) continue;
    const stalks = random() < 0.55 ? 1 : 2 + Math.floor(random() * 2);
    for (let i = 0; i < stalks; i++) {
      const h = between(random, 0.18, 0.36);
      const reed = new THREE.Group();
      reed.name = "reed";
      reed.position.set(spot.x + between(random, -0.05, 0.05), 0.108, spot.z + between(random, -0.05, 0.05));
      reed.rotation.z = between(random, -0.22, 0.22);
      reed.rotation.x = between(random, -0.12, 0.12);
      const width = between(random, 0.7, 1.4);
      if (broad) {
        reed.add(mesh(kit.geo(`waterB-blade|${h.toFixed(2)}`, () => new THREE.ConeGeometry(0.03, h, 4)), kit.mat(random() > 0.4 ? "#6f9c6c" : "#5f8d62"), [0, h / 2, 0], [width, 1, 0.3]));
      } else {
        reed.add(mesh(kit.geo(`waterA-stem|${h.toFixed(2)}`, () => new THREE.CylinderGeometry(0.009, 0.016, h, 4)), kit.mat(random() > 0.5 ? "#718f59" : "#819f60"), [0, h / 2, 0], [width, 1, width]));
        if (random() < 0.5) reed.add(mesh(kit.geo("waterA-head", () => new THREE.CylinderGeometry(0.022, 0.022, 0.1, 5)), kit.mat(PALETTE.wood), [0, h + 0.04, 0]));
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
    kit.mat(random() > 0.5 ? "#6f9c6c" : "#7aa772"),
    [x, 0.108, z],
  );
  item.rotation.y = random() * 6.28;
  item.castShadow = false;
  group.add(item);
  if (!bloom) return;
  const flower = new THREE.Group();
  flower.position.set(x, 0.124, z);
  const petal = kit.geo("waterB-petal", () => new THREE.SphereGeometry(1, 8, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    flower.add(mesh(petal, kit.mat(PALETTE.tulip), [Math.cos(a) * 0.035, 0.02, Math.sin(a) * 0.035], [0.025, 0.05, 0.015], [Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5]));
  }
  flower.add(mesh(petal, kit.mat(PALETTE.gold), [0, 0.02, 0], [0.02, 0.02, 0.02]));
  group.add(flower);
}

/** A: Wellenringe (nicht überall) und einzelnes Schilf am Ufer. */
function ripples(kit: Kit, params: WaterParams): WaterRig {
  const random = rng(seedOf(params));
  const group = new THREE.Group();
  const decor: Decor = { ripples: [], reeds: [] };
  ground(kit, group, params, random);
  if (random() < 0.4) ring(kit, group, decor, random, false, params);
  if (random() < 0.12) leaf(kit, group, random, between(random, 0.06, 0.09), false, params);
  reedTufts(kit, group, decor, random, params, false);
  return { group, style: STYLES.a, ripples: decor.ripples, reeds: decor.reeds };
}

/** B: Seerosenblätter (verstreut, selten mit Blüte), am Ufer breite Schilfblätter. */
function lilies(kit: Kit, params: WaterParams): WaterRig {
  const random = rng(seedOf(params));
  const group = new THREE.Group();
  const decor: Decor = { ripples: [], reeds: [] };
  ground(kit, group, params, random);
  const pads = random() < 0.45 ? 0 : random() < 0.6 ? 1 : 2 + Math.floor(random() * 2);
  for (let i = 0; i < pads; i++) leaf(kit, group, random, between(random, 0.08, 0.17), random() < 0.3, params);
  if (random() < 0.15) ring(kit, group, decor, random, false, params);
  reedTufts(kit, group, decor, random, params, true);
  return { group, style: STYLES.b, ripples: decor.ripples, reeds: decor.reeds };
}

/** C: Wellenkämme (nicht überall), selten ein Anlegepfahl am Ufer. */
function waves(kit: Kit, params: WaterParams): WaterRig {
  const random = rng(seedOf(params));
  const group = new THREE.Group();
  const decor: Decor = { ripples: [], reeds: [] };
  ground(kit, group, params, random);
  const crests = random() < 0.45 ? 0 : random() < 0.6 ? 1 : 2;
  for (let i = 0; i < crests; i++) ring(kit, group, decor, random, true, params);
  if (random() < 0.12) leaf(kit, group, random, between(random, 0.06, 0.09), false, params);
  if (random() < 0.22) {
    const spot = shoreSpot(random, params.shore);
    if (spot && allowed(params, spot.x, spot.z, 0.15)) {
      const pile = new THREE.Group();
      pile.position.set(spot.x, 0.108, spot.z);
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
  return { group, style: STYLES.c, ripples: decor.ripples, reeds: decor.reeds };
}

export const waterAsset: AssetDef<WaterParams, WaterRig> = {
  id: "water",
  label: "Wasserfeld",
  defaultVariant: "a",
  reason: "Durchsichtiges Becken mit Sandboden, bewegter spiegelnder Oberfläche und Uferschaum; je Feld anders verziert. Das tiefe Blau mit Boden unterscheidet es klar vom hellen Eis und vom Sandweg.",
  variants: [
    { id: "a", label: "Wellenringe und Schilf", note: "Ruhiges Blau, pulsierende Wellenringe, Schilf mit Rohrkolben", build: ripples },
    { id: "b", label: "Seerosen", note: "Etwas tieferes Blau, Seerosenblätter mit Blüte, breites Schilf", build: lilies },
    { id: "c", label: "Wellenkämme", note: "Helleres Blau mit weißen Wellenkämmen, Anlegepfähle am Rand", build: waves },
  ],
  demo: {
    params: { accent: true, edge: true, seed: 1 },
    ground: "none",
    states: [{ label: "Wasser", apply: () => {} }],
  },
};
