import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { buildNutrotto } from "../../src/ui/course/gardenAssets/nutrotto.ts";
import { PAW_OUT } from "../../src/ui/course/gardenAssets/nutrottoArm.ts";
import { bodiesOf, worstOverlap } from "../../src/ui/course/gardenAssets/collision.ts";

/** Handgelenk im Raum des Ellbogens (um `PAW_OUT` nach außen versetzt, dort sitzt die Pfote) */
/** Liegt der Mittelpunkt des Dreiecks (im Raum von `matrix`, sonst Rumpfraum) im Rumpf-Ellipsoid? Dort ist die Röhre unsichtbar. */
const centroid = new THREE.Vector3();
function hiddenInRumpf(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, matrix?: THREE.Matrix4) {
  if (!matrix) return false;
  centroid.copy(a).add(b).add(c).multiplyScalar(1 / 3).applyMatrix4(matrix);
  return (centroid.x / 0.3) ** 2 + ((centroid.y - 0.1) / 0.37) ** 2 + ((centroid.z - 0.055) / 0.255) ** 2 < 0.97;
}
const wristOf = (side: number) => new THREE.Vector3(side * PAW_OUT, -0.108, -0.042);

function skinOf(rig: ReturnType<typeof buildNutrotto>, i: number) {
  const mesh = rig.arms[i].getObjectByName("Arm") as THREE.Mesh;
  assert.ok(mesh, "Armröhre vorhanden");
  return mesh;
}

test("Armröhre folgt den Gelenken: Ende am Handgelenk, Anfang in der Schulter", () => {
  const rig = buildNutrotto();
  for (const pose of [[0, 0.08], [1.2, 0.5], [2.75, 0.03], [-0.5, 1.4]]) {
    rig.arms.forEach((arm, i) => {
      arm.rotation.x = pose[0];
      rig.elbows[i].rotation.x = pose[1];
    });
    rig.armSkins!.forEach((s) => s.update());
    rig.arms.forEach((_arm, i) => {
      const tube = skinOf(rig, i).geometry.userData.tube as { points: THREE.Vector3[]; radii: Float32Array };
      const wrist = wristOf(i ? 1 : -1).applyMatrix4(rig.elbows[i].matrix);
      const end = tube.points[tube.points.length - 1];
      assert.ok(end.distanceTo(wrist) < 1e-5, `Endpunkt am Handgelenk (Pose ${pose})`);
      assert.ok(tube.points[0].length() < 0.2, "Anfang liegt bei der Schulter, im Körper versenkt");
      assert.ok(tube.radii[Math.round(tube.radii.length / 3)] > tube.radii[tube.radii.length - 1], "Oberarm dicker als am Handgelenk");
    });
  }
});

test("Armröhre: keine Allokation je update, Normalen gültig und Länge 1", () => {
  const rig = buildNutrotto();
  const mesh = skinOf(rig, 0);
  const position = mesh.geometry.getAttribute("position");
  const normal = mesh.geometry.getAttribute("normal");
  const arrays = [position.array, normal.array, mesh.geometry.getIndex()!.array];
  rig.elbows[0].rotation.x = 1.3;
  for (let n = 0; n < 5; n++) rig.armSkins![0].update();
  assert.deepEqual([position.array, normal.array, mesh.geometry.getIndex()!.array], arrays, "gleiche Puffer");
  for (let i = 0; i < position.count; i++) {
    const len = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
    assert.ok(Number.isFinite(len) && Math.abs(len - 1) < 1e-4, `Normale ${i} gültig`);
    assert.ok(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)), `Position ${i} endlich`);
  }
  const before = (THREE.Vector3.prototype.clone as unknown) as () => unknown;
  let clones = 0;
  THREE.Vector3.prototype.clone = function (this: THREE.Vector3) { clones++; return before.call(this) as THREE.Vector3; };
  try { rig.armSkins![0].update(); } finally { THREE.Vector3.prototype.clone = before as never; }
  assert.equal(clones, 0, "update erzeugt keine neuen Vektoren");
});

test("Armröhre: der Unterarm ab dem Ellbogen liegt im Stand außen vor dem Rumpf-Ellipsoid", () => {
  const rig = buildNutrotto();
  rig.arms.forEach((arm, i) => {
    arm.rotation.x = 0;
    arm.rotation.z = (i ? 1 : -1) * 0.18;
    rig.elbows[i].rotation.x = 0.08;
  });
  rig.armSkins!.forEach((s) => s.update());
  rig.arms.forEach((arm, i) => {
    arm.updateMatrix();
    const { points } = skinOf(rig, i).geometry.userData.tube as { points: THREE.Vector3[] };
    // Rumpf-Ellipsoid (Körper): Mitte (0, 0.1, 0.055), Halbachsen (0.3, 0.37, 0.255)
    const inside = (p: THREE.Vector3) => ((p.x / 0.3) ** 2 + ((p.y - 0.1) / 0.37) ** 2 + ((p.z - 0.055) / 0.255) ** 2) < 1;
    const world = points.map((p) => p.clone().applyMatrix4(arm.matrix));
    const forearm = world.slice(Math.round(points.length * (2 / 3)));
    assert.ok(forearm.every((p) => !inside(p)), "Unterarm ab dem Ellbogen liegt ganz außerhalb des Rumpfs");
  });
});

test("Armröhre: Windung und Normalen zeigen bei beiden Armen (side +1 und -1) nach außen, Material voll deckend", () => {
  const rig = buildNutrotto();
  for (const pose of [[0, 0.08], [1.2, 0.9], [2.75, 0.03]]) {
    rig.arms.forEach((arm, i) => {
      arm.rotation.x = pose[0];
      rig.elbows[i].rotation.x = pose[1];
    });
    rig.armSkins!.forEach((s) => s.update());
    rig.arms.forEach((arm, i) => {
      const mesh = skinOf(rig, i);
      const material = mesh.material as THREE.Material;
      assert.equal(material.side, THREE.FrontSide, "nur Vorderseiten");
      assert.equal(material.transparent, false, "nicht durchsichtig");
      assert.equal(material.depthWrite, true, "schreibt Tiefe");
      const position = mesh.geometry.getAttribute("position");
      const normal = mesh.geometry.getAttribute("normal");
      const index = mesh.geometry.getIndex()!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
      let outward = 0, inward = 0;
      for (let t = 0; t < index.count; t += 3) {
        a.fromBufferAttribute(position, index.getX(t));
        b.fromBufferAttribute(position, index.getX(t + 1));
        c.fromBufferAttribute(position, index.getX(t + 2));
        const face = b.clone().sub(a).cross(c.clone().sub(a));
        if (face.lengthSq() < 1e-14) continue;
        arm.updateMatrix();
        if (hiddenInRumpf(a, b, c, arm.matrix)) continue; // im Rumpf unsichtbar
        n.fromBufferAttribute(normal, index.getX(t));
        if (face.dot(n) > 0) outward++;
        else inward++;
      }
      // die enge Innenseite der Biegung dort, wo der Arm aus dem Rumpf tritt (und am Ellbogen), darf sich leicht falten (höchstens 8 %)
      const allowed = Math.floor((inward + outward) * 0.08);
      assert.ok(inward <= allowed, `Arm ${i} (Pose ${pose}): Dreiecke mit der Vorderseite nach innen: ${inward}, außen: ${outward}`);
    });
  }
});

test("Schwanz- und Armröhre: alle Dreiecke samt Anfangs- und Endkappen zeigen nach außen, auch bei schwingendem Schwanz", () => {
  const rig = buildNutrotto();
  const meshes = [skinOf(rig, 0), skinOf(rig, 1), rig.tail[0].joint.getObjectByName("Schwanz") as THREE.Mesh];
  assert.ok(meshes[2], "Schwanzröhre vorhanden");
  for (const swing of [0, 0.35, -0.35]) {
    rig.tail.forEach(({ joint, x, y }, i) => { joint.rotation.x = x + swing * 0.3 * (i % 2 ? 1 : -1); joint.rotation.y = y + swing; });
    rig.tailSkin!.update();
    for (const mesh of meshes) {
      const position = mesh.geometry.getAttribute("position");
      const normal = mesh.geometry.getAttribute("normal");
      const index = mesh.geometry.getIndex()!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
      let inward = 0;
      for (let t = 0; t < index.count; t += 3) {
        a.fromBufferAttribute(position, index.getX(t));
        b.fromBufferAttribute(position, index.getX(t + 1));
        c.fromBufferAttribute(position, index.getX(t + 2));
        const face = b.clone().sub(a).cross(c.clone().sub(a));
        if (face.lengthSq() < 1e-14) continue;
        if (hiddenInRumpf(a, b, c, mesh.parent === rig.tail[0].joint ? undefined : (mesh.parent as THREE.Group).matrix)) continue;
        n.fromBufferAttribute(normal, index.getX(t));
        if (face.dot(n) <= 0) inward++;
      }
      const limit = mesh.name === "Arm" ? Math.floor((index.count / 3) * 0.08) : 0;
      assert.ok(inward <= limit, `${mesh.name}: Dreiecke mit der Vorderseite nach innen: ${inward} (Schwung ${swing})`);
    }
  }
});

/** Breite der Figur in Schulterhöhe (Körperraum, Betrag von x) über alle Teile eines Arms, Ruhehaltung */
function armHalfWidth(rig: ReturnType<typeof buildNutrotto>, old: boolean) {
  rig.arms.forEach((arm, i) => {
    arm.rotation.set(0, 0, (i ? 1 : -1) * 0.18);
    rig.elbows[i].rotation.x = 0.08;
  });
  rig.armSkins!.forEach((s) => s.update());
  rig.body.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const sphere = new THREE.SphereGeometry(1, 22, 16);
  const olds: THREE.Mesh[] = [];
  rig.arms.forEach((arm, i) => {
    if (old) {
      // die ursprünglichen Ellipsoide (Oberarm, Unterarm) als Maßstab
      const upper = new THREE.Mesh(sphere);
      upper.position.set(0, -0.08, 0);
      upper.scale.set(0.07, 0.12, 0.07);
      arm.add(upper);
      const lower = new THREE.Mesh(sphere);
      lower.position.set(0, -0.065, -0.025);
      lower.scale.set(0.067, 0.1, 0.068);
      rig.elbows[i].add(lower);
      olds.push(upper, lower);
    }
  });
  rig.body.updateMatrixWorld(true);
  let max = 0;
  const v = new THREE.Vector3();
  const inBody = (mesh: THREE.Mesh) => {
    box.makeEmpty();
    const position = mesh.geometry.getAttribute("position");
    for (let k = 0; k < position.count; k++) {
      v.fromBufferAttribute(position, k).applyMatrix4(mesh.matrixWorld);
      rig.body.worldToLocal(v);
      // Schulterhöhe: Rumpf-Mitte bis Hals (y 0.2 … 0.4 im Körperraum)
      if (v.y > 0.2 && v.y < 0.4) max = Math.max(max, Math.abs(v.x));
    }
  };
  if (old) olds.forEach(inBody);
  else rig.arms.forEach((_, i) => inBody(skinOf(rig, i)));
  return max;
}

test("Die Schultern sind nicht breiter als früher: Breite in Schulterhöhe höchstens alte Breite plus 5 %", () => {
  const before = armHalfWidth(buildNutrotto(), true);
  const now = armHalfWidth(buildNutrotto(), false);
  assert.ok(now <= before * 1.05, `Halbbreite jetzt ${now.toFixed(3)} gegenüber früher ${before.toFixed(3)}`);
});

test("Das Halstuch (Band, Knoten, Spitze) durchdringt die Arme nicht: im Stand, Gehen, Ducken und Rutschen gar nicht, bei Jubeln und Greifen höchstens minimal", () => {
  const rig = buildNutrotto();
  const root = new THREE.Group();
  root.add(rig.group);
  // [Armhebung x je Arm, seitliches Abspreizen, Ellbogen, erlaubte Durchdringung in m]
  const poses: Record<string, [[number, number], number, number, number]> = {
    stand: [[0, 0], 0, 0.08, 0.001],
    gehen: [[-0.36, 0.36], 0, 0.08, 0.001],
    ducken: [[0.4, 0.4], 0.1, 0.5, 0.001],
    rutschen: [[0.3, 0.3], 1.1, 0.36, 0.001],
    jubeln: [[2.75, 2.75], 0.7, 0.03, 0.016],
    "jubeln (Schlussjubel)": [[1.3, 1.3], 0.25, 0.03, 0.003],
    greifen: [[1.2, 1.2], -0.17, 0.43, 0.01],
    aufnehmen: [[1.0, 1.0], -0.1, 0.9, 0.01],
  };
  for (const [name, [x, out, elbow, allowed]] of Object.entries(poses)) {
    rig.arms.forEach((arm, i) => {
      arm.rotation.x = x[i];
      arm.rotation.z = (i ? 1 : -1) * (0.18 + out);
      rig.elbows[i].rotation.x = elbow;
    });
    rig.armSkins!.forEach((s) => s.update());
    root.updateMatrixWorld(true);
    const scarf = bodiesOf(rig.body, (m) => m.name !== "Halstuch");
    const arms = bodiesOf(rig.body, (m) => m.name !== "Arm");
    assert.ok(scarf.length > 0 && arms.length > 0, "Tuch und Arme gefunden");
    const hit = worstOverlap(scarf, arms, 0);
    assert.ok(!hit || hit.depth <= allowed, `${name}: Halstuch in Arm ${hit ? (hit.depth * 1000).toFixed(1) : 0} mm (erlaubt ${allowed * 1000} mm)`);
  }
});

test("Die Anfangskappe des Arms liegt in allen Posen vollständig im Rumpf-Ellipsoid (keine sichtbare Kuppe an der Schulter)", () => {
  const rig = buildNutrotto();
  const START_ROWS = 3 * 12; // drei Kappenringe zu je 12 Ecken (Anfang des Positionspuffers)
  const poses = [[0, 0, 0.08], [-0.36, 0, 0.08], [1.2, -0.17, 0.43], [1.0, -0.1, 0.9], [2.75, 0.7, 0.03], [1.3, 0.25, 0.03], [0.3, 1.1, 0.36], [0.4, 0.1, 0.5]];
  const v = new THREE.Vector3();
  for (const [x, out, elbow] of poses) {
    rig.arms.forEach((arm, i) => {
      arm.rotation.x = x;
      arm.rotation.z = (i ? 1 : -1) * (0.18 + out);
      rig.elbows[i].rotation.x = elbow;
    });
    rig.armSkins!.forEach((s) => s.update());
    rig.arms.forEach((arm, i) => {
      arm.updateMatrix();
      const position = skinOf(rig, i).geometry.getAttribute("position");
      let worst = -Infinity;
      for (let k = 0; k < START_ROWS; k++) {
        v.fromBufferAttribute(position, k).applyMatrix4(arm.matrix); // Raum des Rumpfs
        const e = ((v.x - 0) / 0.3) ** 2 + ((v.y - 0.1) / 0.37) ** 2 + ((v.z - 0.055) / 0.255) ** 2;
        worst = Math.max(worst, e);
      }
      assert.ok(worst < 1, `Arm ${i}, Pose ${[x, out, elbow]}: Anfangskappe ragt aus dem Rumpf (Ellipsoidwert ${worst.toFixed(2)})`);
    });
  }
});

test("Armröhre knickt an der Schulter nicht ab: bei gehobenem oder ausgestrecktem Arm bleibt das Anfangssegment höchstens 25° vom Oberarm abgewinkelt, bei hängendem Arm nur im Rumpf", () => {
  const rig = buildNutrotto();
  const angle = (u: THREE.Vector3, v: THREE.Vector3) => (Math.acos(Math.min(1, Math.max(-1, u.dot(v)))) * 180) / Math.PI;
  // [Armhebung, Abspreizen, Ellbogen, erlaubter Winkel]
  const poses: Record<string, [number, number, number, number]> = {
    jubeln: [2.75, 0.7, 0.03, 25],
    schlussjubel: [1.3, 0.25, 0.03, 25],
    hoch: [2.0, 0.3, 0.1, 25],
    vorgestreckt: [1.57, 0, 0.1, 25],
    rutschen: [0.3, 1.1, 0.36, 25],
    stand: [0, 0, 0.08, 65],
    gehen: [0.36, 0, 0.08, 65],
    greifen: [1.2, -0.17, 0.43, 65],
  };
  for (const [name, [x, out, elbow, allowed]] of Object.entries(poses)) {
    rig.arms.forEach((arm, i) => {
      arm.rotation.x = x;
      arm.rotation.z = (i ? 1 : -1) * (0.18 + out);
      rig.elbows[i].rotation.x = elbow;
    });
    rig.armSkins!.forEach((s) => s.update());
    rig.arms.forEach((_, i) => {
      const { points } = skinOf(rig, i).geometry.userData.tube as { points: THREE.Vector3[] };
      const seg = (a: number, b: number) => points[b].clone().sub(points[a]).normalize();
      const bend = angle(seg(0, 4), seg(8, 12));
      assert.ok(bend <= allowed, `Arm ${i}, ${name}: Knick zwischen Anfangssegment und Oberarm ${bend.toFixed(0)}° (erlaubt ${allowed}°)`);
    });
  }
});
