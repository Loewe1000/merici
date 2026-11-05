import * as THREE from "three";
import { PALETTE, blend, mesh, post, rbox, roundCone, type Kit } from "./kit";
import type { AssetDef } from "./types";

/** Laterne: aus (grau) oder angezündet (golden leuchtend). */
export type LampRig = {
  group: THREE.Group;
  update: (lit: boolean, blend: number) => void;
};
const lerp = THREE.MathUtils.lerp;

function glow(kit: Kit, color: string, strength: number, offColor: string = PALETTE.lamp) {
  const body = kit.own(offColor, { emissive: "#f6c253", emissiveIntensity: 0 });
  const halo = kit.own(PALETTE.gold, { transparent: true, opacity: 0, depthWrite: false });
  const on = new THREE.Color(color),
    off = new THREE.Color(offColor);
  return {
    body,
    halo,
    set(lit: boolean, k: number) {
      body.emissiveIntensity = lerp(body.emissiveIntensity, lit ? strength : 0, k);
      body.color.lerp(lit ? on : off, k);
      halo.opacity = lerp(halo.opacity, lit ? 0.2 : 0, k);
    },
  };
}
const haloMesh = (kit: Kit, surface: THREE.Material, radius: number, at: [number, number, number]) => {
  const halo = mesh(kit.geo(`halo|${radius}`, () => new THREE.SphereGeometry(radius, 14, 10)), surface, at);
  halo.castShadow = false;
  halo.receiveShadow = false;
  return halo;
};

/** A: Holzpfahl mit Glaslaterne und blauem Hütchen. */
function post_(kit: Kit): LampRig {
  const group = new THREE.Group();
  const light = glow(kit, PALETTE.gold, 1.5);
  group.add(mesh(kit.geo("lampA-base", () => new THREE.CylinderGeometry(0.2, 0.23, 0.06, 18)), kit.mat(PALETTE.stone), [0, 0.03, 0]));
  group.add(mesh(post(kit, 0.04, 0.56), kit.mat(PALETTE.woodLight), [0, 0.3, 0]));
  group.add(mesh(kit.geo("lampA-bulb", () => new THREE.SphereGeometry(0.14, 16, 12)), light.body, [0, 0.72, 0]));
  const band = mesh(kit.geo("lampA-band", () => new THREE.TorusGeometry(0.142, 0.016, 6, 22)), kit.mat(PALETTE.woodDark), [0, 0.72, 0]);
  band.rotation.x = Math.PI / 2;
  group.add(band);
  group.add(mesh(kit.geo("lampA-hat", () => roundCone(0.2, 0.12, 14, 0.8)), kit.mat(PALETTE.accent), [0, 0.84, 0]));
  group.add(haloMesh(kit, light.halo, 0.26, [0, 0.72, 0]));
  return { group, update: light.set };
}

/** B: Steinlaterne mit leuchtendem Fensterband. */
function stoneLantern(kit: Kit): LampRig {
  const group = new THREE.Group();
  const light = glow(kit, PALETTE.gold, 1.4, "#9aa3b2");
  const stone = kit.mat(PALETTE.stone);
  group.add(mesh(kit.geo("lampB-foot", () => new THREE.CylinderGeometry(0.2, 0.24, 0.1, 6)), kit.mat(PALETTE.stoneDark), [0, 0.05, 0]));
  group.add(mesh(kit.geo("lampB-pillar", () => new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8)), stone, [0, 0.25, 0]));
  group.add(mesh(kit.geo("lampB-house", () => rbox(0.3, 0.2, 0.3, 0.06)), stone, [0, 0.5, 0]));
  group.add(mesh(kit.geo("lampB-window", () => rbox(0.316, 0.11, 0.316, 0.04)), light.body, [0, 0.5, 0]));
  group.add(mesh(kit.geo("lampB-roof", () => roundCone(0.27, 0.15, 6, 0.9)), kit.mat(PALETTE.stoneDark), [0, 0.6, 0]));
  group.add(mesh(kit.geo("lampB-top", () => new THREE.SphereGeometry(0.04, 10, 8)), kit.mat(PALETTE.gold), [0, 0.76, 0]));
  group.add(haloMesh(kit, light.halo, 0.28, [0, 0.5, 0]));
  return { group, update: light.set };
}

/** C: Papierlaterne an einem Haken. */
function paperLantern(kit: Kit): LampRig {
  const group = new THREE.Group();
  const light = glow(kit, "#f2a24a", 1.3, PALETTE.paper);
  group.add(mesh(kit.geo("lampC-base", () => new THREE.CylinderGeometry(0.16, 0.19, 0.06, 16)), kit.mat(PALETTE.stone), [0, 0.03, 0]));
  group.add(mesh(post(kit, 0.028, 0.84), kit.mat(PALETTE.wood), [-0.12, 0.45, 0]));
  const arm = mesh(post(kit, 0.02, 0.3), kit.mat(PALETTE.wood), [0.0, 0.85, 0]);
  arm.rotation.z = Math.PI / 2;
  group.add(arm);
  group.add(mesh(post(kit, 0.008, 0.1, 4), kit.mat(PALETTE.woodDark), [0.1, 0.8, 0]));
  group.add(mesh(kit.geo("lampC-lantern", () => new THREE.SphereGeometry(1, 16, 12)), light.body, [0.1, 0.65, 0], [0.13, 0.115, 0.13]));
  for (const y of [0.76, 0.54])
    group.add(mesh(kit.geo("lampC-cap", () => new THREE.CylinderGeometry(0.06, 0.06, 0.028, 12)), kit.mat(PALETTE.woodDark), [0.1, y, 0]));
  for (const y of [0.6, 0.7])
    {
      const rib = mesh(kit.geo("lampC-rib", () => new THREE.TorusGeometry(0.128, 0.007, 4, 18)), kit.mat(blend(PALETTE.paper, PALETTE.woodDark, 0.5)), [0.1, y, 0], [1, 1, 1]);
      rib.rotation.x = Math.PI / 2;
      rib.scale.set(0.98, 0.98, 1);
      rib.castShadow = false;
      group.add(rib);
    }
  group.add(mesh(kit.geo("lampC-tassel", () => new THREE.ConeGeometry(0.03, 0.08, 8)), kit.mat(PALETTE.tulip), [0.1, 0.5, 0], [1, 1, 1], [Math.PI, 0, 0]));
  group.add(haloMesh(kit, light.halo, 0.24, [0.1, 0.65, 0]));
  return { group, update: light.set };
}

export const lampAsset: AssetDef<Record<string, never>, LampRig> = {
  id: "lamp",
  label: "Laterne",
  defaultVariant: "a",
  reason: "Gläserne Kugel unter blauem Hütchen: ruhige Silhouette im Blau von Nutrottos Halstuch; angezündet leuchtet sie golden mit Schein.",
  variants: [
    { id: "a", label: "Glaslaterne am Holzpfahl", note: "Gläserne Kugel unter blauem Hütchen auf Holzpfahl und Steinfuß", build: post_ },
    { id: "b", label: "Steinlaterne", note: "Gestapelte Steine mit leuchtendem Fensterband und Dach", build: stoneLantern },
    { id: "c", label: "Papierlaterne am Haken", note: "Cremefarbene Papierkugel an geschwungenem Holzhaken", build: paperLantern },
  ],
  demo: {
    params: {},
    ground: "path",
    states: [
      { label: "aus", apply: (r) => r.update(false, 1) },
      { label: "leuchtet", apply: (r) => r.update(true, 1) },
    ],
  },
};
