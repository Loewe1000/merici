import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  AHEAD_ROWS,
  blendPose,
  chasePose,
  chaseRig,
  FOV,
  overviewPose,
  overviewRig,
} from "../../src/ui/course/universes/raketeCamera.ts";

/** Kamera wie die Ansicht sie setzt, auf die Rakete in Reihe `row` ausgerichtet. */
function cameraFor(aspect: number, lanes: number, row: number) {
  const rig = chaseRig(aspect, lanes);
  const pose = chasePose(rig, (lanes - 1) / 2, row);
  const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.1, 600);
  camera.position.copy(pose.position);
  camera.lookAt(pose.target);
  camera.updateMatrixWorld();
  return camera;
}
const ndc = (camera: THREE.Camera, x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).project(camera);

for (const [aspect, label] of [
  [2.2, "breit"],
  [1.4, "Querformat"],
  [0.8, "Hochformat"],
] as const)
  for (const lanes of [3, 5, 7]) {
    test(`Verfolgerkamera (${label}, ${lanes} Spuren): alle Spuren in der Raketenreihe und ${AHEAD_ROWS} Reihen voraus im Bild`, () => {
      for (const row of [0, 4, 11]) {
        const camera = cameraFor(aspect, lanes, row);
        const centre = (lanes - 1) / 2;
        // Spuren links und rechts in der Reihe der Rakete
        for (const x of [-0.5, lanes - 0.5]) {
          const v = ndc(camera, x, 0, -row);
          assert.ok(Math.abs(v.x) <= 1, `Spur bei x=${x} im Bild (${v.x})`);
        }
        // Rakete im unteren Bilddrittel, fern genug vom Rand
        const rocket = ndc(camera, centre, 0.55, -row);
        assert.ok(rocket.y < -0.2 && rocket.y > -0.8, `Rakete unten (${rocket.y})`);
        // Etwas weiter voraus noch sichtbar
        const ahead = ndc(camera, centre, 0, -(row + AHEAD_ROWS));
        assert.ok(ahead.y <= 1 && ahead.y > rocket.y, `Reihen voraus (${ahead.y})`);
        // Der Blick geht nach vorn (−z) und nach unten
        const direction = camera.getWorldDirection(new THREE.Vector3());
        assert.ok(direction.z < -0.5 && direction.y < -0.3);
      }
    });
  }

test("Verfolgerkamera: Reihen werden vom Boden nach oben (vorn) enger, aber lesbar gestaffelt", () => {
  const camera = cameraFor(1.4, 5, 0);
  const ys = [0, 1, 2, 3, 4, 5, 6].map((r) => ndc(camera, 2, 0, -r).y);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] > ys[i - 1], "Reihen steigen im Bild");
  const gaps = ys.slice(1).map((y, i) => y - ys[i]);
  for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i] < gaps[i - 1] + 1e-9, "Abstände schrumpfen nach vorn");
  assert.ok(gaps.at(-1)! > 0.03, "auch die vorderste Reihe bleibt unterscheidbar");
});

test("Übersicht: das ganze Feld samt Station liegt im Bild, mit jedem Seitenverhältnis", () => {
  for (const aspect of [2, 1.4, 0.8])
    for (const [lanes, top] of [[3, 6], [5, 17], [7, 14]] as const) {
      const rig = overviewRig(aspect, lanes, top);
      const pose = overviewPose(rig, (lanes - 1) / 2);
      const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.1, 600);
      camera.position.copy(pose.position);
      camera.lookAt(pose.target);
      camera.updateMatrixWorld();
      const centre = (lanes - 1) / 2;
      for (const [x, y, z] of [
        [-0.5, 0, 1.4],
        [lanes - 0.5, 0, 1.4],
        [-1.3, 0, -top],
        [lanes - 0.5, 0, -top],
        [centre, 1.4, -top - 1.1],
      ]) {
        const v = ndc(camera, x, y, z);
        assert.ok(Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1, `Punkt (${x},${y},${z}) im Bild: ${v.x}, ${v.y}`);
      }
    }
});

test("Übergang zwischen Verfolger und Übersicht ist stetig und endet an den Posen", () => {
  const chase = chasePose(chaseRig(1.4, 5), 2, 3);
  const whole = overviewPose(overviewRig(1.4, 5, 12), 2);
  assert.ok(blendPose(chase, whole, 0).position.distanceTo(chase.position) < 1e-9);
  assert.ok(blendPose(chase, whole, 1).target.distanceTo(whole.target) < 1e-9);
  const half = blendPose(chase, whole, 0.5);
  assert.ok(half.position.distanceTo(chase.position) < chase.position.distanceTo(whole.position));
});
