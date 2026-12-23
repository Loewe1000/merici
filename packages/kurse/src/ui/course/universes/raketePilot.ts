/** Bullauge der Rakete mit Nutrotto oder Nutrina dahinter. */
import * as THREE from "three";
import { FARBE } from "../welt";
import { buildNutrotto } from "../gardenAssets/nutrotto";
import { material, mesh, reducedMotion } from "./stage3d";

type PilotMood = "idle" | "happy" | "scared";
export type Pilot = {
  group: THREE.Group;
  /** Kurze Reaktion (nach `delay` Sekunden); bei reduzierter Bewegung steht sie ohne Hüpfen, bis die nächste kommt. */
  react: (mood: PilotMood, delay?: number) => void;
  /** Pro Bild aufrufen (Zeit in Sekunden). */
  tick: (seconds: number) => void;
};

/** Gleiche Pausenfolge wie das Blinzeln der Figur in der Animation (ungleichmäßig, einmal doppelt). */
function blinkAt(time: number) {
  const t = Math.max(0, time) % 20.4;
  let closure = 0;
  for (const start of [2.7, 6.6, 6.89, 11.5, 16.1]) {
    const p = (t - start) / 0.18;
    if (p > 0 && p < 1) closure = Math.max(closure, Math.sin(p * Math.PI));
  }
  return 1 - closure * 0.96;
}

/**
 * Bullauge mit der gewählten Figur dahinter: nur der Kopf (aus buildNutrotto, mit Nutrinas Blüte und Wimpern),
 * klein vor einer dunklen Kabinenwand, darüber eine Glaskuppel, die leicht spiegelt. Der Kopf sitzt in der
 * Kuppel; was hinter der Wand läge, verdeckt die Wand, so ragt nichts durch die Hülle.
 * Im Leerlauf blinzelt die Figur und schaut sich um; bei Erfolg freut sie sich (Augen zu, kurzer Hüpfer),
 * beim Aufprall erschrickt sie kurz.
 */
export function baueBullauge(model: THREE.Group): Pilot {
  const group = new THREE.Group();
  // Die Hülle ist hier 0,255 von der Achse entfernt (z); die Maße unten gelten vor der Vergrößerung.
  group.position.set(0, 0.09, 0);
  group.scale.setScalar(1.5);
  const rig = buildNutrotto();
  const head = rig.head;
  const frame = new THREE.Group();
  frame.position.set(0, 0, 0.19);
  frame.rotation.x = 0.4; // Gesicht etwas zur Kamera (hinten oben) geneigt
  frame.scale.setScalar(0.19);
  head.position.set(0, -0.03, 0);
  head.rotation.y = Math.PI; // Gesicht (-z im Kopf) nach außen (+z in der Rakete)
  frame.add(head);
  const wall = new THREE.Mesh(
    new THREE.CircleGeometry(0.105, 28),
    new THREE.MeshStandardMaterial({ color: "#1f6a70", roughness: 0.9, emissive: "#123f52", emissiveIntensity: 0.7 }),
  );
  wall.position.z = 0.185;
  const rim = mesh(
    new THREE.TorusGeometry(0.108, 0.016, 8, 36),
    material(FARBE.messing, { roughness: 0.35, emissive: "#6b4708", emissiveIntensity: 0.35 }),
    [0, 0, 0.17],
  );
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: "#bcd6ff",
      transparent: true,
      opacity: 0.26,
      roughness: 0.04,
      metalness: 0,
      depthWrite: false,
    }),
  );
  glass.rotation.x = Math.PI / 2; // Pol der Halbkugel nach +z
  glass.position.z = 0.17;
  glass.renderOrder = 2;
  const glare = new THREE.Mesh(
    new THREE.CircleGeometry(1, 16),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8, depthWrite: false, fog: false }),
  );
  glare.scale.set(0.014, 0.034, 1);
  const normal = new THREE.Vector3(-0.55, 0.3, 0.78).normalize();
  glare.position.copy(normal).multiplyScalar(0.101).add(new THREE.Vector3(0, 0, 0.17));
  glare.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  glare.rotateZ(0.6);
  glare.renderOrder = 3;
  group.add(wall, frame, rim, glass, glare);
  group.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
  model.add(group);

  const [leftEye, rightEye] = rig.eyes;
  let mood: PilotMood = "idle";
  let startAt = Infinity;
  let pending: PilotMood = "idle";
  let wait = 0;
  let requested = false;
  let still: PilotMood = "idle"; // bei reduzierter Bewegung: stehende Reaktion
  const LENGTH: Record<PilotMood, number> = { idle: 1, happy: 1.25, scared: 0.9 };

  const pose = (t: number, kind: PilotMood, p: number, calm: boolean) => {
    // p: Fortschritt der Reaktion 0 … 1
    const env = Math.sin(Math.min(1, p) * Math.PI);
    const hold = Math.min(1, Math.min(p * 6, (1 - p) * 6));
    let blink = calm ? 1 : blinkAt(t);
    let eyeScale = 1;
    let pupilScale = 1;
    let hop = 0;
    let shiver = 0;
    let yaw = calm ? 0 : Math.sin(t * 0.55) * 0.35 + Math.sin(t * 1.3) * 0.08;
    let pitch = calm ? 0 : Math.sin(t * 0.8 + 1) * 0.06;
    let roll = calm ? 0 : Math.sin(t * 0.7) * 0.05;
    let earBack = 0;
    if (kind === "happy") {
      blink = 1 - 0.78 * hold; // fröhlich zugekniffene Augen
      hop = calm ? 0 : Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) * 0.02;
      yaw *= 1 - hold;
      pitch = -0.1 * hold;
      roll = calm ? 0 : Math.sin(p * Math.PI * 4) * 0.08 * hold;
    } else if (kind === "scared") {
      eyeScale = 1 + 0.22 * hold;
      pupilScale = 1 - 0.4 * hold;
      blink = 1;
      shiver = calm ? 0 : Math.sin(t * 70) * 0.012 * hold;
      yaw *= 1 - hold;
      pitch = 0.1 * hold;
      earBack = 0.4 * hold;
      hop = calm ? 0 : env * 0.008;
    }
    leftEye.scale.set(eyeScale, blink * eyeScale, 1);
    rightEye.scale.set(eyeScale, blink * eyeScale, 1);
    for (const pupil of rig.pupils) {
      pupil.scale.set(pupilScale, pupilScale, 1);
      pupil.position.set(calm ? 0 : Math.sin(t * 0.55 + 0.4) * 0.016 * (1 - hold), 0, 0);
    }
    rig.ears.forEach((ear, i) => {
      ear.rotation.z = (i ? 1 : -1) * earBack;
    });
    frame.position.set(shiver, hop, 0.19);
    head.rotation.set(pitch, Math.PI + yaw, roll);
  };

  return {
    group,
    react(next, delay = 0) {
      if (reducedMotion()) {
        still = next;
        mood = "idle";
        return;
      }
      pending = next;
      wait = delay;
      requested = true;
    },
    tick(t) {
      if (reducedMotion()) {
        pose(0, still === "idle" ? "idle" : still, 0.5, true);
        return;
      }
      if (requested) {
        requested = false;
        startAt = t + wait;
      }
      if (mood === "idle" && pending !== "idle" && t >= startAt) {
        mood = pending;
        pending = "idle";
        startAt = t;
      }
      if (mood !== "idle") {
        const p = (t - startAt) / LENGTH[mood];
        if (p < 1) return pose(t, mood, p, false);
        mood = "idle";
      }
      pose(t, "idle", 0, false);
    },
  };
}
