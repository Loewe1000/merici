import * as THREE from "three";
import { PALETTE, blend, mesh, post, rbox, toneColor, type Kit, type Tone } from "./kit";
import type { AssetDef } from "./types";

/** Schalter: schaltet das Schleusentor gleicher Farbe. `update(an, blend)`: blend 1 = sofort, sonst weich nachführen. */
export type LeverRig = {
  group: THREE.Group;
  update: (on: boolean, blend: number) => void;
};
export type LeverParams = { tone: Tone };

const lerp = THREE.MathUtils.lerp;

/** A: Hebel auf Steinsockel, mit Kontrolllampe an der Vorderseite. */
function plinth(kit: Kit, { tone }: LeverParams): LeverRig {
  const group = new THREE.Group();
  const color = toneColor(tone);
  group.add(mesh(kit.geo("leverA-base", () => rbox(0.42, 0.2, 0.42, 0.06)), kit.mat(PALETTE.stone), [0, 0.1, 0]));
  group.add(mesh(kit.geo("leverA-plate", () => rbox(0.28, 0.04, 0.14, 0.02)), kit.mat(PALETTE.stoneDark), [0, 0.2, 0]));
  const lamp = kit.own(PALETTE.lamp, { emissive: color, emissiveIntensity: 0 });
  group.add(mesh(kit.geo("leverA-lamp", () => new THREE.SphereGeometry(0.045, 12, 8)), lamp, [0, 0.1, 0.205], [1, 1, 0.55]));
  const pivot = new THREE.Group();
  pivot.position.y = 0.21;
  pivot.add(mesh(post(kit, 0.03, 0.36), kit.mat(PALETTE.wood), [0, 0.17, 0]));
  pivot.add(mesh(kit.geo("leverA-knob", () => new THREE.SphereGeometry(0.085, 14, 10)), kit.mat(color), [0, 0.36, 0]));
  pivot.rotation.z = -0.6;
  group.add(pivot);
  const off = new THREE.Color(PALETTE.lamp),
    on = new THREE.Color(color);
  return {
    group,
    update(active, k) {
      pivot.rotation.z = lerp(pivot.rotation.z, active ? 0.6 : -0.6, k);
      lamp.emissiveIntensity = lerp(lamp.emissiveIntensity, active ? 1.2 : 0, k);
      lamp.color.lerp(active ? on : off, k);
    },
  };
}

/** B: Großer runder Taster, der beim Drücken einsinkt und leuchtet. */
function button(kit: Kit, { tone }: LeverParams): LeverRig {
  const group = new THREE.Group();
  const color = toneColor(tone);
  group.add(mesh(kit.geo("leverB-ped", () => new THREE.CylinderGeometry(0.2, 0.22, 0.12, 22)), kit.mat(PALETTE.cream), [0, 0.06, 0]));
  const ring = mesh(kit.geo("leverB-ring", () => new THREE.TorusGeometry(0.165, 0.022, 8, 28)), kit.mat(color), [0, 0.125, 0]);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  const cap = new THREE.Group();
  cap.position.y = 0.125;
  const surface = kit.own(blend(color, "#ffffff", 0.45), { emissive: color, emissiveIntensity: 0 });
  cap.add(mesh(kit.geo("leverB-stem", () => new THREE.CylinderGeometry(0.125, 0.125, 0.05, 22)), surface, [0, 0.03, 0]));
  cap.add(mesh(kit.geo("leverB-dome", () => new THREE.SphereGeometry(1, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2)), surface, [0, 0.055, 0], [0.125, 0.085, 0.125]));
  group.add(cap);
  const up = new THREE.Color(blend(color, "#ffffff", 0.45)),
    down = new THREE.Color(color);
  return {
    group,
    update(active, k) {
      cap.position.y = lerp(cap.position.y, active ? 0.085 : 0.145, k);
      surface.emissiveIntensity = lerp(surface.emissiveIntensity, active ? 0.8 : 0, k);
      surface.color.lerp(active ? down : up, k);
    },
  };
}

/** C: Holzkasten mit Kippschalter und leuchtender Lampe obenauf. */
function toggle(kit: Kit, { tone }: LeverParams): LeverRig {
  const group = new THREE.Group();
  const color = toneColor(tone);
  group.add(mesh(kit.geo("leverC-box", () => rbox(0.32, 0.32, 0.22, 0.07)), kit.mat(PALETTE.woodLight), [0, 0.16, 0]));
  group.add(mesh(kit.geo("leverC-plate", () => rbox(0.2, 0.2, 0.025, 0.05)), kit.mat(PALETTE.cream), [0, 0.18, 0.107]));
  const lamp = kit.own(PALETTE.lamp, { emissive: color, emissiveIntensity: 0 });
  group.add(mesh(kit.geo("leverC-lamp", () => new THREE.SphereGeometry(0.075, 14, 10)), lamp, [0, 0.36, 0]));
  group.add(mesh(kit.geo("leverC-ring", () => new THREE.CylinderGeometry(0.06, 0.07, 0.04, 14)), kit.mat(PALETTE.woodDark), [0, 0.325, 0]));
  const stick = new THREE.Group();
  stick.position.set(0, 0.18, 0.125);
  stick.add(mesh(post(kit, 0.016, 0.14, 6), kit.mat(PALETTE.woodDark), [0, 0.06, 0]));
  stick.add(mesh(kit.geo("leverC-tip", () => new THREE.SphereGeometry(0.036, 10, 8)), kit.mat(color), [0, 0.13, 0]));
  stick.rotation.x = 0.85;
  group.add(stick);
  const off = new THREE.Color(PALETTE.lamp),
    on = new THREE.Color(color);
  return {
    group,
    update(active, k) {
      // Kippt nach oben (an) oder nach unten (aus).
      stick.rotation.x = lerp(stick.rotation.x, active ? -0.85 : 0.85, k);
      lamp.emissiveIntensity = lerp(lamp.emissiveIntensity, active ? 1.4 : 0, k);
      lamp.color.lerp(active ? on : off, k);
    },
  };
}

export const leverAsset: AssetDef<LeverParams, LeverRig> = {
  id: "switch",
  label: "Schalter",
  defaultVariant: "a",
  reason: "Der Hebel auf Steinsockel liest sich auch klein sofort als Schalter; die Kugel kippt sichtbar von links nach rechts, die Lampe vorn bestätigt es, und seine Farbe verbindet ihn mit dem gleichfarbigen Tor.",
  variants: [
    { id: "a", label: "Hebel auf Steinsockel", note: "Holzhebel mit Kugelgriff auf gerundetem Steinsockel, Kontrolllampe vorn", build: plinth },
    { id: "b", label: "Runder Taster", note: "Große Kuppel auf cremefarbenem Sockel; gedrückt sinkt sie ein und leuchtet", build: button },
    { id: "c", label: "Kippschalter mit Lampe", note: "Holzkasten mit Kipphebel und Lampe obenauf", build: toggle },
  ],
  demo: {
    params: { tone: "blue" },
    ground: "path",
    states: [
      { label: "aus", apply: (r) => r.update(false, 1) },
      { label: "an", apply: (r) => r.update(true, 1) },
    ],
  },
};
