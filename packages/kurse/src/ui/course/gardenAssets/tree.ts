import * as THREE from "three";
import { PALETTE, gradient, mesh, post, roundCone, type Kit } from "./kit";
import type { AssetDef } from "./types";

/** Baum am Inselrand; `height` ist die Gesamthöhe (1 bis 1,4). Der Ursprung liegt am Boden. */
export type TreeRig = { group: THREE.Group };
export type TreeParams = { height: number };

const vertex = (kit: Kit) => kit.mat("#ffffff", { vertexColors: true });
const grad = (kit: Kit, key: string, make: () => THREE.BufferGeometry, from: string, to: string) =>
  kit.geo(key, () => gradient(make(), from, to));

/** A: Laubbaum mit runder, dreiteiliger Krone. */
function round(kit: Kit, { height: h }: TreeParams): TreeRig {
  const group = new THREE.Group();
  group.add(mesh(post(kit, 0.06 * h, 0.68 * h, 7), kit.mat(PALETTE.wood), [0, 0.28 * h, 0]));
  const crown = (r: number, key: string) =>
    grad(kit, `treeA|${key}|${r.toFixed(3)}`, () => new THREE.SphereGeometry(r, 14, 10), "#4c7e62", "#7fb08a");
  group.add(mesh(crown(0.3 * h, "main"), vertex(kit), [0, 0.86 * h, 0]));
  group.add(mesh(crown(0.2 * h, "left"), vertex(kit), [-0.2 * h, 0.7 * h, 0.06 * h]));
  group.add(mesh(crown(0.19 * h, "right"), vertex(kit), [0.2 * h, 0.72 * h, -0.05 * h]));
  return { group };
}

/** B: Weiche Kiefer aus drei gerundeten Stufen. */
function pine(kit: Kit, { height: h }: TreeParams): TreeRig {
  const group = new THREE.Group();
  group.add(mesh(post(kit, 0.055 * h, 0.55 * h, 7), kit.mat(PALETTE.wood), [0, 0.2 * h, 0]));
  for (let i = 0; i < 3; i++) {
    const r = h * (0.34 - i * 0.07);
    const tier = grad(kit, `treeB|${i}|${h.toFixed(3)}`, () => roundCone(r, h * 0.46, 12), i === 2 ? "#4f8566" : "#316857", i === 2 ? "#78a98a" : "#4f8f73");
    group.add(mesh(tier, vertex(kit), [0, h * (0.3 + i * 0.22), 0]));
  }
  return { group };
}

/** C: Apfelbaum mit dickem Stamm, flacher Krone und roten Äpfeln. */
function apple(kit: Kit, { height: h }: TreeParams): TreeRig {
  const group = new THREE.Group();
  group.add(mesh(post(kit, 0.085 * h, 0.55 * h, 8), kit.mat(PALETTE.woodDark), [0, 0.2 * h, 0]));
  for (const side of [-1, 1]) {
    const branch = mesh(post(kit, 0.03 * h, 0.3 * h, 6), kit.mat(PALETTE.woodDark), [side * 0.1 * h, 0.55 * h, 0]);
    branch.rotation.z = -side * 0.6;
    group.add(branch);
  }
  const crown = grad(kit, `treeC|crown|${h.toFixed(3)}`, () => new THREE.SphereGeometry(0.36 * h, 16, 11), "#5a8c68", "#8dba8f");
  group.add(mesh(crown, vertex(kit), [0, 0.8 * h, 0], [1, 0.82, 1]));
  const fruit = kit.geo("treeC-apple", () => new THREE.SphereGeometry(0.045, 8, 6));
  const red = kit.mat("#d85c4e");
  [[0.2, 0.9, 0.22], [-0.25, 0.8, 0.16], [0.28, 0.74, -0.1], [-0.12, 0.98, -0.2], [0.02, 0.69, 0.3], [-0.3, 0.76, -0.12]].forEach(([x, y, z]) => {
    const r = 0.36 * h;
    const v = new THREE.Vector3(x, (y - 0.8) / 0.82, z).normalize().multiplyScalar(r * 1.0);
    group.add(mesh(fruit, red, [v.x, 0.8 * h + v.y * 0.82, v.z]));
  });
  return { group };
}

export const treeAsset: AssetDef<TreeParams, TreeRig> = {
  id: "tree",
  label: "Baum",
  defaultVariant: "a",
  reason: "Der Laubbaum mit runder Krone passt zur weichen Formensprache von Nutrotto besser als spitze Tannen.",
  variants: [
    { id: "a", label: "Laubbaum", note: "Runde Krone aus drei weichen Kugeln mit Farbverlauf", build: round },
    { id: "b", label: "Weiche Kiefer", note: "Drei gerundete Tannenstufen, dunkel unten und hell oben", build: pine },
    { id: "c", label: "Apfelbaum", note: "Dicker Stamm, flache Krone mit roten Äpfeln", build: apple },
  ],
  demo: { params: { height: 1.25 }, ground: "none", states: [{ label: "Baum", apply: () => {} }] },
};
