import * as THREE from "three";
import type { Kit } from "./kit";

/**
 * Stationen, Schalter und der Fahnenmast stehen nicht auf der Mitte ihres Feldes, sondern am Rand daneben, auf
 * einem kleinen Steg über dem Wasser (oder auf der Insel). So bleibt das Wegfeld für Nutrotto frei, er steht
 * oder geht nie in einem Gegenstand, und die Spielregeln bleiben, wie sie sind.
 * Ausnahme: Level mit `objectsBlock` sperren das Feld; dort steht der Gegenstand in der Mitte (siehe `placeOnTile`).
 */
export const EDGE = {
  /** halbe Feldbreite */
  half: 0.5,
  /** Abstand zwischen Feldkante und Gegenstand (Nutrottos Körper reicht samt Schwanz bis etwa 0,45) */
  gap: 0.09,
};

/** Richtungen wie in der Engine: 0 Norden (−z), 1 Osten, 2 Süden, 3 Westen. */
export const VEC = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

export type Side = 0 | 1 | 2 | 3;
/** Der Rasen der Insel liegt so viel unter der Oberkante der Wegfelder (GROUND): Dinge auf dem Nachbarfeld stehen entsprechend tiefer. */
export const MEADOW_DROP = 0.047;
export type Tile = { x: number; z: number };

/**
 * Welche Seite des Feldes ist frei (Wasser oder Rand der Welt, keine Brücke, kein anderer Gegenstand)?
 * Bevorzugt die hintere Seite (Norden, Westen), weil sie von der Standardkamera aus nichts verdeckt.
 */
export function freeSide(
  world: readonly string[],
  tile: Tile,
  taken: ReadonlySet<string>,
  keep: readonly Tile[] = [],
  order: readonly Side[] = [0, 3, 1, 2],
  heights?: readonly (readonly number[])[],
): Side | undefined {
  for (const side of order) {
    const x = tile.x + VEC[side][0],
      z = tile.z + VEC[side][1];
    const cell = world[z]?.[x];
    if (cell !== undefined && cell !== "~") continue;
    // Höhen: neben einer höheren Ebene (Sockelwand) ist kein Platz
    if ((heights?.[z]?.[x] ?? 0) > (heights?.[tile.z]?.[tile.x] ?? 0)) continue;
    if (keep.some((point) => point.x === x && point.z === z)) continue;
    if (taken.has(`${x},${z}`)) continue;
    return side;
  }
  return undefined;
}

/** Mitte und Halbmesser der Grundfläche (Draufsicht) einer Gruppe, in ihren eigenen Koordinaten. */
export function footprint(group: THREE.Object3D) {
  group.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const points: [number, number][] = [];
  const v = new THREE.Vector3();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const position = (object.geometry as THREE.BufferGeometry).getAttribute("position");
    const matrix = new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld);
    const step = Math.max(1, Math.floor(position.count / 400));
    for (let i = 0; i < position.count; i += step) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix);
      points.push([v.x, v.z]);
    }
  });
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of points) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  let radius = 0;
  for (const [x, z] of points) radius = Math.max(radius, Math.hypot(x - cx, z - cz));
  return { cx, cz, radius };
}

type Rig = { group: THREE.Object3D; mount?: THREE.Object3D; baseRadius?: number };

export type Placed = {
  side: Side;
  /** Mitte des Gegenstands, relativ zur Feldmitte */
  centre: { x: number; z: number };
  radius: number;
};

/**
 * Stellt den Gegenstand an die freie Seite des Feldes `tile` (Weltmitte: `offset`), mit Steg darunter.
 * `holder` bekommt Gegenstand und Steg; `rig.mount` (Fahne) wird so gedreht, dass das Tuch nach außen weht.
 */
export function placeAtEdge(
  _kit: Kit,
  parent: THREE.Object3D,
  rig: Rig,
  tile: Tile,
  offset: Tile,
  side: Side,
  y: number,
): Placed {
  const target = rig.mount ?? rig.group;
  const holder = new THREE.Group();
  // Das Nachbarfeld ist ein Grasfeld der Insel bzw. Ebene (siehe sideLand.ts); sein Rasen liegt etwas unter den Wegfeldern.
  holder.position.set(tile.x - offset.x, y - MEADOW_DROP, tile.z - offset.z);
  const [dx, dz] = VEC[side];
  target.position.set(0, 0, 0);
  target.rotation.y = rig.mount ? [Math.PI / 2, 0, -Math.PI / 2, Math.PI][side] : 0;
  const measured = rig.baseRadius !== undefined ? { cx: 0, cz: 0, radius: rig.baseRadius } : footprint(target);
  const reach = EDGE.half + EDGE.gap + measured.radius;
  target.position.set(dx * reach - measured.cx, 0, dz * reach - measured.cz);
  holder.add(rig.group);
  parent.add(holder);
  return { side, centre: { x: dx * reach, z: dz * reach }, radius: measured.radius };
}

/** Der Gegenstand steht in der Feldmitte (nur in Leveln mit `objectsBlock`, die das Feld sperren). */
export function placeOnTile(
  parent: THREE.Object3D,
  rig: Rig,
  tile: Tile,
  offset: Tile,
  y: number,
) {
  rig.group.position.set(tile.x - offset.x, y, tile.z - offset.z);
  parent.add(rig.group);
}

/**
 * Nur für den Fahnenmast, wenn rundum Wegfelder liegen (freier Platz, etwa in „Erste Schritte“): der Mast steht allein
 * (ohne Fuß) an der Ecke des Feldes, dem Weg ausgewichen; das Tuch weht diagonal nach außen.
 */
export function placeAtCorner(
  parent: THREE.Object3D,
  rig: { group: THREE.Object3D; mount: THREE.Object3D },
  tile: Tile,
  offset: Tile,
  corner: 0 | 1 | 2 | 3,
  y: number,
) {
  const [dx, dz] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ][corner];
  rig.group.position.set(tile.x - offset.x, y, tile.z - offset.z);
  rig.mount.position.set(dx * 0.5, 0, dz * 0.5);
  rig.mount.rotation.y = Math.atan2(-dz, dx);
  rig.mount.traverse((object) => {
    if (object.userData.edgeOnly) object.visible = false;
  });
  parent.add(rig.group);
}
