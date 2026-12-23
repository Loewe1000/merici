import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Point, Task } from "../../../course/engine";
import { STEP_HEIGHT, heightAt } from "../../../course/heights";
import { OHNE_FAHNE } from "../../../course/flag";

/**
 * Zeichen im Boden: Auf jedem Feld, auf dem Nutrotto etwas tut (Jungtier, Nest, Riegelrübe, Schilfstelle, Start, Ziel),
 * ist mit einem Stock ein kleines Symbol in die Erde geritzt (unregelmäßige Rille, dunkler Kern, heller aufgeworfener Rand).
 * Je Symbol eine flache Fläche knapp über dem Feld (1,3 mm, keine Kollision); sie bleiben
 * auch stehen, wenn der Gegenstand benutzt ist. Teilweise unter dem Gegenstand verdeckt zu sein ist gewollt.
 */
export type MarkKind = "paw" | "nest" | "turnip" | "reeds" | "start" | "goal";
export type Mark = { kind: MarkKind; x: number; z: number };

const TOP = 0.151;
const SIZE = 256;

function rand(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number];
/** Handgezogene Linie: leicht wackelnd, Punkte werden verdichtet und verschoben. */
function wobble(points: Pt[], random: () => number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i],
      [bx, by] = points[i + 1];
    const steps = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 10));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([ax + (bx - ax) * t + (random() - 0.5) * 3.2, ay + (by - ay) * t + (random() - 0.5) * 3.2]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function stroke(c: CanvasRenderingContext2D, path: Pt[], width: number, style: string, dx = 0, dy = 0) {
  c.strokeStyle = style;
  c.lineWidth = width;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  path.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)));
  c.stroke();
}

/** Eine Ritzlinie: heller Rand (nach unten rechts aufgeworfen), dunkle Rille, dunklerer Kern. */
function scratch(c: CanvasRenderingContext2D, raw: Pt[], random: () => number, width = 15) {
  const path = wobble(raw, random);
  stroke(c, path, width + 3, "rgba(255,247,226,0.62)", 2.6, 2.6);
  stroke(c, path, width, "rgba(92,68,42,0.62)");
  stroke(c, path, width * 0.42, "rgba(52,36,22,0.7)");
}

const circle = (cx: number, cy: number, rx: number, ry = rx, from = 0, to = Math.PI * 2, n = 28): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt;
  });

const DRAW: Record<MarkKind, (c: CanvasRenderingContext2D, r: () => number) => void> = {
  // Pfote: großer Ballen und vier Zehen
  paw: (c, r) => {
    scratch(c, circle(128, 160, 46, 36), r);
    for (const [x, y] of [[66, 112], [104, 78], [152, 78], [190, 112]]) scratch(c, circle(x, y, 17, 20, 0, Math.PI * 2, 14), r, 12);
  },
  // Spirale (Nest)
  nest: (c, r) => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 90; i++) {
      const a = i * 0.22;
      pts.push([128 + Math.cos(a) * (8 + a * 4.4), 128 + Math.sin(a) * (8 + a * 4.4)]);
    }
    scratch(c, pts, r, 13);
  },
  // Rübe mit Blättern
  turnip: (c, r) => {
    scratch(c, circle(128, 158, 50, 46), r);
    scratch(c, [[128, 112], [104, 70], [86, 46]], r, 12);
    scratch(c, [[128, 112], [128, 64], [130, 34]], r, 12);
    scratch(c, [[128, 112], [152, 70], [172, 46]], r, 12);
    scratch(c, [[128, 204], [124, 232]], r, 11);
  },
  // Schilf: drei Halme, zwei mit Kolben
  reeds: (c, r) => {
    scratch(c, [[92, 230], [88, 150], [96, 76]], r, 12);
    scratch(c, [[128, 230], [130, 140], [126, 40]], r, 12);
    scratch(c, [[166, 230], [172, 160], [164, 96]], r, 12);
    scratch(c, circle(126, 52, 11, 24, 0, Math.PI * 2, 12), r, 10);
    scratch(c, circle(96, 92, 10, 20, 0, Math.PI * 2, 12), r, 9);
  },
  // Ziel: kleiner Wimpel (Mast und Fähnchen), passt in den Ring des Zielfelds
  goal: (c, r) => {
    scratch(c, [[96, 226], [98, 130], [100, 40]], r, 14);
    scratch(c, [[100, 44], [188, 74], [100, 110]], r, 13);
  },
  // Start: X
  start: (c, r) => {
    scratch(c, [[70, 70], [186, 186]], r, 17);
    scratch(c, [[186, 70], [70, 186]], r, 17);
  },
};

const KINDS = Object.keys(DRAW) as MarkKind[];
/** Alle Zeichen nebeneinander in einem Bild: Die Welt braucht dafür nur ein Netz. */
function material() {
  if (typeof document === "undefined") return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE * KINDS.length;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) return undefined;
  KINDS.forEach((kind, i) => {
    context.setTransform(1, 0, 0, 1, i * SIZE, 0);
    DRAW[kind](context, rand(kind.length * 977 + kind.charCodeAt(0)));
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    roughness: 1,
    metalness: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

/** Welche Zeichen die Welt braucht (Feldkoordinaten); nur auf Wegfeldern („.“). */
export function marksOf(task: Task): Mark[] {
  const hole = (p: Point) => task.burrows?.some((burrow) => burrow.position.x === p.x && burrow.position.z === p.z);
  const land = (p: Point) => task.world[p.z]?.[p.x] === "." && !hole(p);
  const out: Mark[] = [];
  const add = (kind: MarkKind, p: Point) => {
    if (land(p) && !out.some((m) => m.x === p.x && m.z === p.z)) out.push({ kind, x: p.x, z: p.z });
  };
  add("start", task.start);
  if (task.goal && !OHNE_FAHNE.has(task.id)) add("goal", task.goal);
  task.babies?.forEach((baby) => add("paw", baby.position));
  if (task.nest) add("nest", task.nest);
  // Das Steintor bekommt kein Zeichen: Es ist selbst gut sichtbar und per Seil mit seiner Rübe verbunden.
  task.turnips?.forEach((turnip) => add("turnip", turnip.position));
  // Der Bau zeigt seine Öffnung selbst (Hügel, Rampe, Pfoten): kein Zeichen auf dem Feld, es würde das Loch überdecken.
  // Schilfstellen: an den Ufern (Wegfelder neben dem Brückenplatz)
  task.bridges?.forEach((site) => {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add("reeds", { x: site.x + dx, z: site.z + dz });
  });
  return out;
}

/** Flache Zeichen auf den Feldern; `offset` ist das Feld in der Inselmitte. */
export function buildGroundMarks(task: Task, offset: Point) {
  const group = new THREE.Group();
  group.name = "ground-marks";
  // klein genug, dass es neben den Gegenständen am Feldrand bleibt (Jungtiere sitzen 0,4 von der Mitte entfernt)
  const list = marksOf(task);
  const surface = list.length ? material() : undefined;
  if (!surface) return group;
  const planes = list.map((mark) => {
    const plane = new THREE.PlaneGeometry(0.46, 0.46).rotateX(-Math.PI / 2);
    const uv = plane.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, (KINDS.indexOf(mark.kind) + uv.getX(i)) / KINDS.length);
    // je Feld leicht verdreht (von Hand gemalt)
    const jitter = ((Math.imul(mark.x + 7, 73856093) ^ Math.imul(mark.z + 3, 19349663)) % 100) / 100;
    return plane.rotateY((jitter - 0.5) * 0.5).translate(mark.x - offset.x, TOP + 0.0013 + heightAt(task, mark) * STEP_HEIGHT, mark.z - offset.z);
  });
  const item = new THREE.Mesh(mergeGeometries(planes)!, surface);
  planes.forEach((plane) => plane.dispose());
  item.receiveShadow = true;
  item.renderOrder = 2;
  group.add(item);
  return group;
}
