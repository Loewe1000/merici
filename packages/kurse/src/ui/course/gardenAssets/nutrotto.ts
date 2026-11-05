import * as THREE from "three";
import type { NutrottoRig } from "../NutrottoAnimation";
import { material, mesh } from "./kit";
import { buildFace, pageFace, type FaceId } from "./nutrottoFace";
import { buildScarf } from "./nutrottoScarf";
import { PAW_OUT, buildSmoothArm } from "./nutrottoArm";
import { buildSmoothTail } from "./nutrottoTail";
import { LOOK_COLORS, decorateNutrina, pageLook, type Look } from "./nutrottoLook";

/** Lage eines Beins in der Figur (Gelenk) und Versatz der Fußsohle nach vorn; die Drehung auf festem Boden setzt die Füße damit. */
export const NUTROTTO_LEG = { x: 0.16, y: 0.32, z: 0.035, pad: -0.055 };

/** Nutrotto selbst (auch für die Vergleichsansicht der Gegenstände in /gallery.html und die Kollisionsprüfung). */
export function buildNutrotto(which: FaceId = pageFace(), look: Look = pageLook()): NutrottoRig {
  const colors = LOOK_COLORS[look];
  const nutrotto = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.38;
  nutrotto.add(body);
  const eyes: THREE.Group[] = [],
    pupils: THREE.Group[] = [],
    ears: THREE.Group[] = [];
  const sphere = new THREE.SphereGeometry(1, 22, 16);
  const fur = material(colors.fur);
  const darkFur = material(colors.furDark);
  const muzzle = material(colors.muzzle);
  // Nutrotto has the round ears, whiskers, incisors and slender round tail of a nutria.
  body.add(mesh(sphere, fur, [0, 0.1, 0.055], [0.3, 0.37, 0.255]));
  body.add(mesh(sphere, muzzle, [0, 0.07, -0.167], [0.225, 0.255, 0.075]));
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.025);
  head.add(mesh(sphere, fur, [0, 0, 0], [0.31, 0.3, 0.28]));
  const face = buildFace(head, which, colors);
  if (look === "nutrina") decorateNutrina(face);
  eyes.push(...face.eyes);
  pupils.push(...face.pupils);
  ears.push(...face.ears);
  head.userData.snout = face.snout;
  head.userData.face = which;
  head.userData.look = look;
  body.add(head);

  const scarfEnd = buildScarf(body, colors.scarf);

  const arms: THREE.Group[] = [],
    elbows: THREE.Group[] = [],
    legs: THREE.Group[] = [],
    armSkins: { update(): void }[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.258, 0.285, -0.018);
    arm.rotation.z = side * 0.23;
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.17, 0);
    elbow.add(mesh(sphere, darkFur, [side * PAW_OUT, -0.145, -0.06], [0.069, 0.044, 0.082]));
    for (let i = 0; i < 3; i++) {
      elbow.add(
        mesh(
          sphere,
          muzzle,
          [side * PAW_OUT + (i - 1) * 0.026, -0.15, -0.11],
          [0.017, 0.021, 0.047],
        ),
      );
    }
    arm.add(elbow);
    body.add(arm);
    // Oberarm und Unterarm als ein glatter Fellschlauch (siehe nutrottoArm.ts); die Pfote bleibt am Ellbogen
    armSkins.push(buildSmoothArm(arm, elbow, side, fur));
    arms.push(arm);
    elbows.push(elbow);
    const leg = new THREE.Group();
    leg.position.set(side * NUTROTTO_LEG.x, NUTROTTO_LEG.y, NUTROTTO_LEG.z);
    leg.add(mesh(sphere, fur, [0, -0.11, 0], [0.105, 0.15, 0.105]));
    leg.add(mesh(sphere, darkFur, [0, -0.235, NUTROTTO_LEG.pad], [0.13, 0.045, 0.18]));
    for (let i = 0; i < 3; i++) {
      leg.add(
        mesh(
          sphere,
          muzzle,
          [(i - 1) * 0.064, -0.23, -0.174],
          [0.041, 0.027, 0.082],
        ),
      );
    }
    nutrotto.add(leg);
    legs.push(leg);
  }
  // Schwanz: Gelenkkette als Skelett, darüber ein glattes Rohr (siehe nutrottoTail.ts)
  const tail: NutrottoRig["tail"] = [];
  let parent: THREE.Group = nutrotto;
  for (let i = 0; i < 6; i++) {
    const joint = new THREE.Group();
    joint.position.set(0, i === 0 ? 0.25 : 0, i === 0 ? 0.24 : 0.15);
    const x = [0.3, 0.1, -0.45, -0.65, -0.45, -0.2][i];
    const y = [0.45, 0.5, 0.35, 0.15, -0.15, -0.15][i];
    joint.rotation.set(x, y, 0);
    parent.add(joint);
    tail.push({ joint, x, y });
    parent = joint;
  }
  const tailSkin = buildSmoothTail(
    tail.map(({ joint }) => joint),
    material(colors.furDark, { vertexColors: true }),
  );
  tail[0].joint.add(tailSkin.mesh);
  nutrotto.scale.setScalar(0.9);
  return {
    group: nutrotto,
    body,
    head,
    eyes,
    pupils,
    ears,
    arms,
    elbows,
    legs,
    tail,
    tailSkin,
    armSkins,
    scarf: scarfEnd,
  };
}
