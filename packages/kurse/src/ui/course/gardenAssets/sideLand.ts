import type { Point, Task } from "../../../course/engine";
import { STEP_HEIGHT, heightAt } from "../../../course/heights";
import { rampDirection } from "../../../course/heights";
import { VEC, freeSide, type Side } from "./placement";
import { flagTarget } from "../../../course/flag";

/**
 * Alles, was neben dem Weg am Feldrand steht und über die Feldkante hinausragt (Rübe, Nest, Jungtiere, Stationen, Schalter,
 * Fahne), bekommt sein Nachbarfeld als nahtloses Grasfeld der Insel bzw. der Ebene: Für Land- und Wasser-Maske, Höhen-Sockel
 * und Schaum zählt es als Land in der Höhe des Feldes, an dem das Ding steht. Die Engine sieht es weiter als Wasser (nicht
 * begehbar). Stege, Konsolen und Pfähle gibt es nicht mehr. Neue Dinge tragen sich nur hier ein.
 *
 * Die Seitenwahl ist dieselbe wie früher (`freeSide`: Wasser oder Rand, nie ein Weg, eine Schilfstelle oder ein schon belegtes
 * Nachbarfeld, bei Höhen nie neben einer höheren Ebene) und hier an einer Stelle gebündelt, damit Welt, Gegenstände und Prüfung
 * dasselbe sehen.
 */
export type SideKind = "station" | "switch" | "flag" | "gatepost" | "nest" | "turnip" | "baby";
export type SideMode = "feld" | "streifen";
/**
 * Wie viel Land ein Ding am Rand bekommt: „feld“ = das ganze Nachbarfeld ist Grasland, „streifen“ = nur ein Streifen an der Kante
 * (für schmale Teile: Fahnenmast, Seilpfosten des Steintors; so im Oktober 2026 entschieden). Große Dinge bekommen immer das
 * ganze Feld.
 */
export const SIDE_MODE: Record<SideKind, SideMode> = { station: "feld", switch: "feld", flag: "streifen", gatepost: "streifen", nest: "feld", turnip: "feld", baby: "feld" };
/** Streifen: Tiefe jenseits der Feldkante und halbe Breite entlang der Kante (Felder); Seilpfosten: Kantenlänge der Fläche */
export const STRIP_DEPTH = 0.34;
export const STRIP_HALF = 0.3;
export const POST_PAD = 0.46;
const modeOf = (kind: SideKind): SideMode => SIDE_MODE[kind];

/** Rechteckiger Grasstreifen am Rand für schmale Teile (Mast, Seilpfosten): Mitte und Maße in Feldern, Ebene in Metern */
export type Pad = { x: number; z: number; w: number; d: number; level: number };

export type SideSpot = {
  kind: SideKind;
  /** Nummer bzw. Kennung des Dings (Station, Schalter, Rübe) oder `""` */
  id: string;
  tile: Point;
  /** Seite (0 Norden … 3 Westen) des Nachbarfeldes; `undefined`: steht in der Feldmitte bzw. an der Ecke (kein Nachbarfeld nötig) */
  side?: Side;
  /** das Nachbarfeld, wenn es in der Karte liegt (Wasser); sonst `undefined` (Rand der Welt) */
  cell?: { x: number; z: number; height: number };
  /** weitere Felder, die als Gras zählen (Seilpfosten im Modus „feld“) */
  cells?: { x: number; z: number; height: number }[];
  /** Grasstreifen (Modus „streifen“): Mitte und Maße in Feldern, Ebene in Metern */
  pad?: Pad;
};

export function sideLandTiles(task: Task): SideSpot[] {
  const bridges = task.bridges ?? [];
  const spots: SideSpot[] = [];
  const add = (kind: SideKind, id: string, tile: Point, side: Side | undefined) => {
    const spot: SideSpot = { kind, id, tile, side };
    const level = heightAt(task, tile);
    if (side !== undefined) {
      const x = tile.x + VEC[side][0],
        z = tile.z + VEC[side][1];
      if (task.world[z]?.[x] === "~") {
        if (modeOf(kind) === "streifen") {
          const [dx, dz] = VEC[side];
          // Streifen an der Kante: von der Feldkante `STRIP_DEPTH` hinaus, `STRIP_HALF` beidseits der Mitte
          const alongX = dx === 0;
          spot.pad = {
            x: tile.x + dx * (0.5 + STRIP_DEPTH / 2 - 0.03),
            z: tile.z + dz * (0.5 + STRIP_DEPTH / 2 - 0.03),
            w: alongX ? 2 * STRIP_HALF : STRIP_DEPTH + 0.06,
            d: alongX ? STRIP_DEPTH + 0.06 : 2 * STRIP_HALF,
            level: level * STEP_HEIGHT,
          };
        } else spot.cell = { x, z, height: level };
      }
    }
    spots.push(spot);
  };
  const pick = (tile: Point, taken: Set<string>) =>
    freeSide(task.world, tile, taken, bridges, undefined, task.heights) ??
    freeSide(task.world, tile, new Set(), bridges, undefined, task.heights) ??
    (0 as Side);
  const claim = (tile: Point, side: Side, taken: Set<string>) => taken.add(`${tile.x + VEC[side][0]},${tile.z + VEC[side][1]}`);

  // Welt: Stationen, Schalter, Fahne (in dieser Reihenfolge, gemeinsam belegte Nachbarfelder)
  const worldTaken = new Set<string>();
  if (!task.objectsBlock) {
    task.stations?.forEach((station) => {
      const side = pick(station.position, worldTaken);
      claim(station.position, side, worldTaken);
      add("station", station.id, station.position, side);
    });
    task.switches?.forEach((item) => {
      const side = pick(item.position, worldTaken);
      claim(item.position, side, worldTaken);
      add("switch", item.id, item.position, side);
    });
  }
  // Ohne sichtbare Fahne (flagTarget) braucht es auch keinen Grasstreifen.
  const target = flagTarget(task);
  if (target) {
    const atStart = target.x === task.start.x && target.z === task.start.z;
    const flagSide = atStart ? undefined : freeSide(task.world, target, worldTaken, bridges, undefined, task.heights);
    if (flagSide !== undefined) claim(target, flagSide, worldTaken);
    add("flag", "", target, flagSide);
  }

  // Nutria-Dinge: Nest, Riegelrüben (teilen sich belegte Seiten), Jungtiere (je für sich)
  const taken = new Set<string>();
  if (task.nest) {
    const side = pick(task.nest, taken);
    claim(task.nest, side, taken);
    add("nest", "", task.nest, side);
  }
  task.turnips?.forEach((item) => {
    const side = pick(item.position, taken);
    claim(item.position, side, taken);
    add("turnip", item.id, item.position, side);
    // Seilpfosten des Steintors: steht an der Seite des Tors, die zur Rübe zeigt, an der Kante hinter der Platte
    const gate = item.gate;
    const ramp = rampDirection(task, gate);
    const land = (x: number, z: number) => task.world[z]?.[x] === "." || task.world[z]?.[x] === "i";
    const zAxis = (land(gate.x, gate.z - 1) || land(gate.x, gate.z + 1)) && !(land(gate.x - 1, gate.z) || land(gate.x + 1, gate.z));
    const yaw = ramp !== undefined ? Math.atan2(VEC[ramp][0], VEC[ramp][1]) : zAxis ? Math.PI : -Math.PI / 2;
    const forward = { x: Math.sin(yaw), z: Math.cos(yaw) };
    const lateral = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    const turnip = { x: item.position.x + VEC[side][0] * 0.8, z: item.position.z + VEC[side][1] * 0.8 };
    const sign = (turnip.x - gate.x) * lateral.x + (turnip.z - gate.z) * lateral.z >= 0 ? 1 : -1;
    const foot = { x: gate.x + sign * lateral.x * 0.5 - forward.x * 0.64, z: gate.z + sign * lateral.z * 0.5 - forward.z * 0.64 };
    const level = heightAt(task, gate);
    const spot: SideSpot = { kind: "gatepost", id: item.id, tile: gate };
    if (modeOf("gatepost") === "streifen") spot.pad = { x: foot.x, z: foot.z, w: POST_PAD, d: POST_PAD, level: level * STEP_HEIGHT };
    else {
      const cells = new Map<string, { x: number; z: number; height: number }>();
      for (const fx of [-POST_PAD / 2, POST_PAD / 2])
        for (const fz of [-POST_PAD / 2, POST_PAD / 2]) {
          const cx = Math.round(foot.x + fx), cz = Math.round(foot.z + fz);
          if (task.world[cz]?.[cx] === "~") cells.set(`${cx},${cz}`, { x: cx, z: cz, height: level });
        }
      spot.cells = [...cells.values()];
    }
    spots.push(spot);
  });
  task.babies?.forEach((item) => {
    const side = freeSide(task.world, item.position, new Set(), bridges, undefined, task.heights);
    add("baby", String(item.number), item.position, side);
  });
  return spots;
}

/** Die Felder, die als Gras zur Landmasse zählen (ohne Doppelte), mit der Höhe in Metern. */
export function sideLandCells(task: Task) {
  const cells = new Map<string, { x: number; z: number; height: number }>();
  for (const spot of sideLandTiles(task)) for (const cell of [...(spot.cell ? [spot.cell] : []), ...(spot.cells ?? [])]) cells.set(`${cell.x},${cell.z}`, cell);
  return [...cells.values()];
}

/** Die Grasstreifen (Modus „streifen“) (siehe gartenFeld.ts und gartenBoden.ts). */
export const sideLandPads = (task: Task) => sideLandTiles(task).flatMap((spot) => (spot.pad ? [spot.pad] : []));

/** Dinge am Rand der Welt: dort gibt es kein Nachbarfeld, nur den schmalen Rasenrand der Insel (die Levelprüfung warnt davor). */
export const sideSpotsOffMap = (task: Task) => sideLandTiles(task).filter((spot) => spot.side !== undefined && !spot.cell && task.world[spot.tile.z + VEC[spot.side][1]]?.[spot.tile.x + VEC[spot.side][0]] === undefined);
export const sideHeight = (height: number) => height * STEP_HEIGHT;
