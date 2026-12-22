import * as THREE from "three";

/**
 * Kamera des Raketenflugs. Die Bahn ist hoch und schmal, der Rahmen meist breit: Eine Verfolgerkamera
 * schaut schräg von hinten-oben über die Rakete hinweg die Bahn entlang. Nah ist die Bahn breit (alle
 * Spuren gut lesbar), weiter vorn läuft sie perspektivisch auf die Station zu. Die Rechnung hier ist
 * reine Geometrie (ohne WebGL), damit sie getestet werden kann.
 *
 * Koordinaten wie in der Szene: Spur l -> x = l, Reihe r -> z = -r, Höhe -> y.
 */
export const FOV = 42;
/** Blickwinkel der Verfolgerkamera unter dem Horizont. */
export const CHASE_ELEVATION = 0.6;
/** Blickwinkel der Übersicht (steiler, damit das ganze Feld in den Rahmen passt). */
export const OVERVIEW_ELEVATION = 1.3;
/** Wie viele Reihen vor der Rakete mindestens zu sehen sind. */
export const AHEAD_ROWS = 8.5;
/** Höhe der Rakete über dem Boden (wie FLY_Y in der Ansicht). */
const ROCKET_Y = 0.55;
/** Höhe der Rakete im Bild (−1 unten … 1 oben). */
const ROCKET_SCREEN_Y = -0.42;

/** Kleinste Kantenlänge eines Nummernschilds auf dem Bildschirm (die Ziffer füllt gut die Hälfte). */
const LABEL_PIXELS = 24;

/** Vergrößerung eines Nummernschilds der Kantenlänge `size`, wenn eine Feldbreite `unit` Pixel misst. */
export function labelScale(unit: number, size: number, limit: number): number {
  if (!(unit > 0)) return 1;
  return Math.min(limit, Math.max(1, LABEL_PIXELS / (size * unit)));
}

/** Jede wievielte Reihe in der Übersicht beschriftet wird, damit sich die Nummern nicht berühren. */
export function labelStep(unit: number): number {
  if (!(unit > 0)) return 1;
  return Math.max(1, Math.ceil(17 / unit));
}

/** Kamera als Versatz zum Blickpunkt: Position = Ziel + offset, `ahead` Reihen vor der Rakete. */
export interface Rig {
  offset: THREE.Vector3;
  ahead: number;
  distance: number;
}

const project = (camera: THREE.PerspectiveCamera, x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).project(camera);

/** Kamera in einem Koordinatensystem, in dem die Rakete bei x = 0, z = 0 steht. */
function probeFor(aspect: number, elevation: number, distance: number, ahead: number) {
  const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.1, 600);
  const target = new THREE.Vector3(0, 0, -ahead);
  camera.position
    .copy(target)
    .add(
      new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation)).multiplyScalar(
        distance,
      ),
    );
  camera.lookAt(target);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

/**
 * Verfolgerkamera für `lanes` Spuren in einem Rahmen mit Seitenverhältnis `aspect`: so nah wie möglich,
 * aber alle Spuren in der Reihe der Rakete und mindestens AHEAD_ROWS Reihen voraus im Bild; die Rakete
 * steht im unteren Bilddrittel.
 */
export function chaseRig(aspect: number, lanes: number): Rig {
  const half = lanes / 2 + 0.9;
  const safeAspect = Math.max(0.2, aspect);
  let best: Rig | null = null;
  for (let distance = 3; distance <= 90; distance += 0.1) {
    // Blickpunkt so wählen, dass die Rakete auf der gewünschten Bildhöhe steht (Bisektion).
    let low = 0;
    let high = distance * Math.cos(CHASE_ELEVATION) * 0.97;
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2;
      const y = project(
        probeFor(safeAspect, CHASE_ELEVATION, distance, middle),
        0,
        ROCKET_Y,
        0,
      ).y;
      // Je weiter das Ziel vorn liegt, desto tiefer steht die Rakete im Bild.
      if (y > ROCKET_SCREEN_Y) low = middle;
      else high = middle;
    }
    const ahead = (low + high) / 2;
    const camera = probeFor(safeAspect, CHASE_ELEVATION, distance, ahead);
    const edge = Math.abs(project(camera, half, 0, 0).x);
    // Auch Dinge von Körperhöhe (Asteroiden, Station) sollen dort noch ins Bild passen.
    const far = project(camera, 0, 1.6, -AHEAD_ROWS).y;
    best = {
      offset: camera.position.clone().sub(new THREE.Vector3(0, 0, -ahead)),
      ahead,
      distance,
    };
    if (edge <= 0.94 && far <= 0.9) break;
  }
  return best!;
}

/**
 * Übersicht: das ganze Feld samt Station im Bild, steilere Sicht. `top` ist die oberste Reihe.
 * Der Blickpunkt liegt in der Mitte des Feldes (x relativ zur Spurenmitte).
 */
export function overviewRig(aspect: number, lanes: number, top: number): Rig {
  const safeAspect = Math.max(0.2, aspect);
  // Eng ums Spielfeld: Reihennummern links, Spurnummern unten, oben nur der Fuß der Andockwand (Wohnmodul
  // und Solarflügel dürfen abgeschnitten sein).
  // x relativ zur Spurenmitte, symmetrisch (Reihennummern liegen links bei −(lanes/2 + 1.2)).
  const left = -(lanes / 2 + 1.2);
  const right = lanes / 2 + 1.2;
  const points = [
    [left, 0, 1.5],
    [right, 0, 1.5],
    [left, 0.8, -top - 1.05],
    [right, 0.8, -top - 1.05],
  ];
  // Das Feld liegt um die Mitte der Strecke; der Blickpunkt ist dort.
  const middle = -(top / 2) + 0.2;
  let best: Rig | null = null;
  for (let distance = 4; distance <= 220; distance += 0.25) {
    const camera = new THREE.PerspectiveCamera(FOV, safeAspect, 0.1, 600);
    const target = new THREE.Vector3(0, 0, middle);
    camera.position
      .copy(target)
      .add(
        new THREE.Vector3(
          0,
          Math.sin(OVERVIEW_ELEVATION),
          Math.cos(OVERVIEW_ELEVATION),
        ).multiplyScalar(distance),
      );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    best = {
      offset: camera.position.clone().sub(target),
      ahead: -middle,
      distance,
    };
    if (
      points.every((p) => {
        const v = project(camera, p[0], p[1], p[2]);
        return Math.abs(v.x) <= 0.95 && Math.abs(v.y) <= 0.97;
      })
    )
      break;
  }
  return best!;
}

export interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/** Kamerapose für die Rakete in `row` (Reihe als Kommazahl); `centre` ist die x-Mitte der Spuren. */
export function chasePose(rig: Rig, centre: number, row: number): Pose {
  const target = new THREE.Vector3(centre, 0, -(row + rig.ahead));
  return { target, position: target.clone().add(rig.offset) };
}

export function overviewPose(rig: Rig, centre: number): Pose {
  const target = new THREE.Vector3(centre, 0, -rig.ahead);
  return { target, position: target.clone().add(rig.offset) };
}

/** Zwischen Verfolgerkamera (0) und Übersicht (1) blenden. */
export function blendPose(a: Pose, b: Pose, amount: number): Pose {
  return {
    position: a.position.clone().lerp(b.position, amount),
    target: a.target.clone().lerp(b.target, amount),
  };
}
