import { Box3, Matrix4, OrthographicCamera, Vector3 } from "three";
import type { Task } from "./engine";
import { STEP_HEIGHT, hasHeights, heightAt } from "./heights";

/** Keep empty scenery around the lesson, while framing all meaningful cells. */
export function lessonBounds(task: Task): Box3 {
  const columns = Math.max(...task.world.map((row) => row.length));
  const rows = task.world.length;
  const offsetX = (columns - 1) / 2,
    offsetZ = (rows - 1) / 2;
  const bounds = new Box3();
  const include = ({ x, z }: { x: number; z: number }) => {
    bounds.expandByPoint(
      new Vector3(x - offsetX - 0.5, -0.6, z - offsetZ - 0.5),
    );
    // höhere Ebenen (docs/HOEHEN_KONZEPT.md) schieben die Oberkante mit nach oben
    bounds.expandByPoint(
      new Vector3(x - offsetX + 0.5, 1.7 + heightAt(task, { x, z }) * STEP_HEIGHT, z - offsetZ + 0.5),
    );
  };
  task.world.forEach((row, z) => {
    [...row].forEach((tile, x) => {
      if (tile !== "~") include({ x, z });
    });
  });
  include(task.start);
  include(task.goal);
  task.carrots.forEach(include);
  task.bridges?.forEach(include);
  task.stations?.forEach((station) => include(station.position));
  task.switches?.forEach((item) => {
    include(item.position);
    item.gates.forEach(include);
  });
  // One nearby water tile still makes edges and bridge approaches readable.
  bounds.expandByVector(new Vector3(0.8, 0, 0.8));
  return bounds;
}

export function fitLessonView(bounds: Box3, view: Matrix4, aspect: number) {
  let halfWidth = 0,
    halfHeight = 0;
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        const point = new Vector3(x, y, z).applyMatrix4(view);
        halfWidth = Math.max(halfWidth, Math.abs(point.x));
        halfHeight = Math.max(halfHeight, Math.abs(point.y));
      }
  const vertical = Math.max(halfHeight, halfWidth / aspect, 1) * 1.08;
  return {
    left: -vertical * aspect,
    right: vertical * aspect,
    top: vertical,
    bottom: -vertical,
  };
}

/** Grundzoom der Garten-Kamera (Kamera.zoom beim Öffnen). */
export const BASE_ZOOM = 1.06;

/**
 * Kantenlänge eines Feldes in CSS-Pixeln, wenn die ganze Lektion in die Fläche (`width` × `height`)
 * eingepasst ist, also in der Übersicht. Dient dazu zu entscheiden, ob die Übersicht lesbar bleibt.
 */
export function overviewTilePx(bounds: Box3, width: number, height: number) {
  const centre = bounds.getCenter(new Vector3());
  centre.y = 0.3;
  const probe = new OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
  probe.position.set(centre.x + 9, 11.3, centre.z + 12);
  probe.lookAt(centre);
  probe.updateMatrixWorld(true);
  const fit = fitLessonView(
    bounds,
    probe.matrixWorldInverse,
    Math.max(1, width) / Math.max(1, height),
  );
  return Math.max(1, height) / ((fit.top - fit.bottom) / BASE_ZOOM);
}

/** Abstand der Hauptkamera vom Mittelpunkt der Lektion in der Draufsicht (x, z) und ihre Höhe (siehe World.tsx). */
export const START_CAMERA = { x: 9, y: 11.3, z: 12 };

/**
 * Startblick bei Höhen: die Hauptkamera blickt aus einer der vier Ecken auf die Welt. Gewählt wird die Ecke, aus der am
 * wenigsten Felder (und alles, was darauf steht) hinter einer höheren Ebene verschwinden; bei Gleichstand bleibt es beim
 * gewohnten Blick (0). Ohne Höhen immer 0. Rückgabe: Anzahl Vierteldrehungen um die Hochachse.
 */
export function startQuarter(task: Task): 0 | 1 | 2 | 3 {
  if (!hasHeights(task)) return 0;
  const level = (x: number, z: number) => heightAt(task, { x, z }) * STEP_HEIGHT;
  const rise = START_CAMERA.y / Math.hypot(START_CAMERA.x, START_CAMERA.z);
  const targets: { x: number; z: number }[] = [];
  task.world.forEach((row, z) =>
    [...row].forEach((tile, x) => {
      if (tile !== "~" && tile !== "#") targets.push({ x, z });
    }),
  );
  const hidden = (quarter: number) => {
    // Richtung zur Kamera (Draufsicht), um `quarter` Vierteldrehungen gedreht
    let dx = START_CAMERA.x,
      dz = START_CAMERA.z;
    for (let k = 0; k < quarter; k++) [dx, dz] = [-dz, dx];
    const length = Math.hypot(dx, dz);
    dx /= length;
    dz /= length;
    let count = 0;
    for (const target of targets) {
      const eye = level(target.x, target.z) + 0.6;
      for (let s = 0.6; s <= 4; s += 0.4) {
        const x = Math.round(target.x + dx * s),
          z = Math.round(target.z + dz * s);
        if (x === target.x && z === target.z) continue;
        if (level(x, z) + 0.1 > eye + rise * s) {
          count++;
          break;
        }
      }
    }
    return count;
  };
  let best = 0,
    bestCount = hidden(0);
  for (let quarter = 1; quarter < 4; quarter++) {
    const count = hidden(quarter);
    if (count < bestCount) [best, bestCount] = [quarter, count];
  }
  return best as 0 | 1 | 2 | 3;
}
