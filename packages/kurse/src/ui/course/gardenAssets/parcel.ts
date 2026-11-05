import * as THREE from "three";
import { PALETTE, mesh, rbox, type Kit } from "./kit";
import type { AssetDef, VariantId } from "./types";

/** Ein Paket in der Formensprache der jeweiligen Variante; Unterkante bei y = 0, mittig um x und z. */
export function parcel(kit: Kit, style: VariantId, w: number, h: number, d: number) {
  const group = new THREE.Group();
  if (style === "a") {
    // Holzkiste mit cremefarbenem Band.
    group.add(mesh(kit.geo(`crate|${w}|${h}|${d}`, () => rbox(w, h, d, 0.035)), kit.mat(PALETTE.woodLight), [0, h / 2, 0]));
    group.add(mesh(kit.geo(`crate-strap|${w}|${h}|${d}`, () => rbox(w * 0.2, h + 0.014, d + 0.014, 0.012)), kit.mat(PALETTE.cream), [0, h / 2, 0]));
    group.add(mesh(kit.geo(`crate-lid|${w}|${d}`, () => rbox(w + 0.016, h * 0.18, d + 0.016, 0.02)), kit.mat(PALETTE.wood), [0, h * 0.91, 0]));
  } else if (style === "b") {
    // Postsack, oben zugebunden.
    const sack = kit.mat("#d9c398");
    const ball = kit.geo("sack-ball", () => new THREE.SphereGeometry(1, 14, 10));
    group.add(mesh(ball, sack, [0, h * 0.4, 0], [w * 0.54, h * 0.42, d * 0.54]));
    group.add(mesh(kit.geo("sack-neck", () => new THREE.CylinderGeometry(0.4, 1, 1, 10)), sack, [0, h * 0.83, 0], [w * 0.2, h * 0.3, d * 0.2]));
    const tie = mesh(kit.geo("sack-tie", () => new THREE.TorusGeometry(0.4, 0.09, 6, 12)), kit.mat(PALETTE.woodDark), [0, h * 0.78, 0], [w * 0.28, w * 0.28, w * 0.28]);
    tie.rotation.x = Math.PI / 2;
    group.add(tie);
    group.add(mesh(kit.geo("sack-tail", () => new THREE.ConeGeometry(0.5, 1, 8)), sack, [0, h * 0.99, 0], [w * 0.12, h * 0.14, d * 0.12]));
  } else {
    // Geschenkpaket mit blauer Schleife.
    group.add(mesh(kit.geo(`gift|${w}|${h}|${d}`, () => rbox(w, h, d, 0.05)), kit.mat("#d79a5c"), [0, h / 2, 0]));
    group.add(mesh(kit.geo(`gift-r1|${w}|${h}|${d}`, () => rbox(w * 0.2, h + 0.014, d + 0.014, 0.012)), kit.mat(PALETTE.accent), [0, h / 2, 0]));
    group.add(mesh(kit.geo(`gift-r2|${w}|${h}|${d}`, () => rbox(w + 0.014, h + 0.01, d * 0.2, 0.012)), kit.mat(PALETTE.accent), [0, h / 2, 0]));
    const loop = kit.geo("gift-loop", () => new THREE.SphereGeometry(1, 10, 7));
    for (const side of [-1, 1])
      group.add(mesh(loop, kit.mat(PALETTE.accent), [side * w * 0.14, h + 0.025, 0], [w * 0.13, h * 0.13, d * 0.08], [0, 0, side * 0.3]));
    group.add(mesh(loop, kit.mat(PALETTE.accent), [0, h + 0.02, 0], [w * 0.06, h * 0.08, d * 0.06]));
  }
  return group;
}

/** Pakete im Gepäck, hinten auf Nutrotto gestapelt; Zahl der sichtbaren Pakete folgt dem Gepäck. */
export type CargoRig = { group: THREE.Group; parcels: THREE.Object3D[] };

function cargo(style: VariantId) {
  return (kit: Kit): CargoRig => {
    const group = new THREE.Group();
    group.name = "carried-parcels";
    const parcels: THREE.Object3D[] = [];
    for (let i = 0; i < 3; i++) {
      const item = parcel(kit, style, 0.24, 0.15, 0.16);
      item.position.set(0, 0.26 + i * 0.14, 0.46);
      group.add(item);
      parcels.push(item);
    }
    return { group, parcels };
  };
}

export const cargoAsset: AssetDef<Record<string, never>, CargoRig> = {
  id: "cargo",
  label: "Pakete im Gepäck",
  defaultVariant: "a",
  reason: "Holzkisten wie an der Abholung: Man sieht, dass das Gepäck dieselben Pakete sind.",
  variants: [
    { id: "a", label: "Holzkisten", note: "Gestapelte Kisten mit cremefarbenem Band", build: cargo("a") },
    { id: "b", label: "Postsäcke", note: "Weiche Säcke, oben zugebunden", build: cargo("b") },
    { id: "c", label: "Geschenkpakete", note: "Kraftpapier mit blauer Schleife", build: cargo("c") },
  ],
  demo: {
    params: {},
    ground: "none",
    states: [{ label: "drei Pakete", apply: () => {} }],
  },
};
