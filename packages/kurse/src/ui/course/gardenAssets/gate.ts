import * as THREE from "three";
import { PALETTE, blend, mesh, post, rbox, toneColor, type Kit, type Tone } from "./kit";
import type { AssetDef } from "./types";

/** Schleusentor quer über den Weg (lokal entlang x; die Welt dreht es). */
export type GateRig = {
  group: THREE.Group;
  update: (open: boolean, blend: number) => void;
};
export type GateParams = { tone: Tone };
const lerp = THREE.MathUtils.lerp;

/** A: Holztor mit gerundeten Latten, das nach oben gezogen wird. */
function lifting(kit: Kit, { tone }: GateParams): GateRig {
  const group = new THREE.Group();
  const paint = kit.mat(toneColor(tone));
  for (const side of [-1, 1]) {
    group.add(mesh(kit.geo("gateA-post", () => rbox(0.1, 0.95, 0.12, 0.04)), kit.mat(PALETTE.woodLight), [side * 0.5, 0.475, 0]));
    group.add(mesh(kit.geo("gateA-cap", () => new THREE.SphereGeometry(0.075, 12, 8)), kit.mat(PALETTE.wood), [side * 0.5, 0.99, 0]));
  }
  const panel = new THREE.Group();
  for (let i = 0; i < 5; i++)
    panel.add(mesh(kit.geo("gateA-slat", () => rbox(0.1, 0.66, 0.05, 0.04)), paint, [-0.34 + i * 0.17, 0.46, 0]));
  for (const y of [0.24, 0.68])
    panel.add(mesh(kit.geo("gateA-rail", () => rbox(0.84, 0.06, 0.07, 0.025)), kit.mat(PALETTE.woodDark), [0, y, 0]));
  group.add(panel);
  return {
    group,
    update(open, k) {
      panel.position.y = lerp(panel.position.y, open ? 1.05 : 0, k);
    },
  };
}

/** B: Steinmauer, die bei geöffnetem Tor im Boden versinkt; die Pfeiler zeigen es mit einem Licht an. */
function sinking(kit: Kit, { tone }: GateParams): GateRig {
  const group = new THREE.Group();
  const color = toneColor(tone);
  const lights = kit.own(PALETTE.lamp, { emissive: color, emissiveIntensity: 0 });
  for (const side of [-1, 1]) {
    group.add(mesh(kit.geo("gateB-pillar", () => rbox(0.16, 0.72, 0.18, 0.06)), kit.mat(PALETTE.stone), [side * 0.5, 0.36, 0]));
    group.add(mesh(kit.geo("gateB-lamp", () => new THREE.SphereGeometry(0.075, 12, 8)), lights, [side * 0.5, 0.79, 0]));
  }
  const wall = new THREE.Group();
  wall.add(mesh(kit.geo("gateB-wall", () => rbox(0.84, 0.62, 0.13, 0.05)), kit.mat(PALETTE.stoneDark), [0, 0.31, 0]));
  wall.add(mesh(kit.geo("gateB-band", () => rbox(0.86, 0.12, 0.15, 0.04)), kit.mat(color), [0, 0.48, 0]));
  for (const x of [-0.24, 0, 0.24])
    wall.add(mesh(kit.geo("gateB-stud", () => new THREE.SphereGeometry(0.035, 8, 6)), kit.mat(PALETTE.cream), [x, 0.2, 0.07], [1, 1, 0.5]));
  group.add(wall);
  const dark = new THREE.Color(PALETTE.lamp),
    bright = new THREE.Color(color);
  return {
    group,
    update(open, k) {
      wall.position.y = lerp(wall.position.y, open ? -0.74 : 0, k);
      lights.emissiveIntensity = lerp(lights.emissiveIntensity, open ? 1.3 : 0, k);
      lights.color.lerp(open ? bright : dark, k);
    },
  };
}

/** C: Schranke mit gestreiftem Arm, der aufgeklappt wird. */
function barrier(kit: Kit, { tone }: GateParams): GateRig {
  const group = new THREE.Group();
  const color = toneColor(tone);
  group.add(mesh(kit.geo("gateC-post", () => rbox(0.1, 0.62, 0.15, 0.04)), kit.mat(PALETTE.woodLight), [-0.5, 0.31, 0]));
  group.add(mesh(kit.geo("gateC-rest", () => rbox(0.1, 0.4, 0.1, 0.04)), kit.mat(PALETTE.woodLight), [0.5, 0.2, 0]));
  group.add(mesh(kit.geo("gateC-rest-cap", () => rbox(0.14, 0.05, 0.12, 0.02)), kit.mat(PALETTE.woodDark), [0.5, 0.42, 0]));
  const arm = new THREE.Group();
  arm.position.set(-0.5, 0.52, 0.0);
  const beam = mesh(post(kit, 0.045, 1.0, 8), kit.mat(color), [0.47, 0, 0]);
  beam.rotation.z = Math.PI / 2;
  arm.add(beam);
  for (const x of [0.2, 0.48, 0.76]) {
    const band = mesh(kit.geo("gateC-band", () => new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10)), kit.mat(blend(color, "#fff6e0", 0.88)), [x, 0, 0]);
    band.rotation.z = Math.PI / 2;
    arm.add(band);
  }
  group.add(arm);
  group.add(mesh(kit.geo("gateC-pivot", () => new THREE.SphereGeometry(0.075, 12, 8)), kit.mat(PALETTE.gold), [-0.5, 0.52, 0]));
  return {
    group,
    update(open, k) {
      arm.rotation.z = lerp(arm.rotation.z, open ? 1.45 : 0, k);
    },
  };
}

export const gateAsset: AssetDef<GateParams, GateRig> = {
  id: "gate",
  label: "Schleusentor",
  defaultVariant: "a",
  reason: "Die farbigen Latten zwischen Holzpfosten sind in der Draufsicht unverwechselbar ein Tor; geschlossen versperrt es den Weg, offen schwebt es aus dem Blickfeld, und die Farbe gehört zum Schalter.",
  variants: [
    { id: "a", label: "Lattentor, das hochgezogen wird", note: "Bunte Holzlatten zwischen Pfosten mit Knauf; offen schwebt das Tor nach oben", build: lifting },
    { id: "b", label: "Steinmauer, die versinkt", note: "Steinmauer mit Farbband zwischen Pfeilern; offen versinkt sie, die Pfeiler leuchten", build: sinking },
    { id: "c", label: "Schranke", note: "Gestreifter Schrankenarm an Holzpfosten; offen steht er senkrecht", build: barrier },
  ],
  demo: {
    params: { tone: "blue" },
    ground: "path",
    states: [
      { label: "geschlossen", apply: (r) => r.update(false, 1) },
      { label: "offen", apply: (r) => r.update(true, 1) },
    ],
  },
};
