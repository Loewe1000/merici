import * as THREE from "three";
import { PALETTE, mesh, post, rbox, type Kit } from "./kit";
import type { AssetDef } from "./types";

/** Blumenbeet: ohne Blüten sieht man Erde und Keimlinge, erledigt blühen die Blumen auf. */
export type BedRig = {
  group: THREE.Group;
  update: (bloomed: boolean, blend: number) => void;
};
const lerp = THREE.MathUtils.lerp;

/** Jede Blütengruppe wächst von ihrem Fußpunkt aus nach oben (Skalierung in y). */
function rig(group: THREE.Group, ...blooms: THREE.Group[]): BedRig {
  for (const item of blooms) {
    item.scale.y = 0.03;
    group.add(item);
  }
  return {
    group,
    update(done, k) {
      for (const item of blooms) {
        item.scale.y = lerp(item.scale.y, done ? 1 : 0.03, k);
        item.visible = item.scale.y > 0.04;
      }
    },
  };
}
const leafGeo = (kit: Kit) => kit.geo("bed-leaf", () => new THREE.SphereGeometry(1, 8, 6));
const ball = (kit: Kit) => kit.geo("bed-ball", () => new THREE.SphereGeometry(1, 12, 9));

function sprouts(kit: Kit, group: THREE.Group, spots: [number, number][], y: number) {
  for (const [x, z] of spots) {
    group.add(mesh(leafGeo(kit), kit.mat(PALETTE.leaf), [x, y + 0.025, z], [0.022, 0.05, 0.012], [0, x * 9, 0.4]));
    group.add(mesh(leafGeo(kit), kit.mat(PALETTE.leaf), [x, y + 0.025, z], [0.022, 0.05, 0.012], [0, x * 9 + 1.6, -0.4]));
  }
}

/** A: Holz-Hochbeet mit Tulpen. */
function raised(kit: Kit): BedRig {
  const group = new THREE.Group();
  const plank = kit.mat(PALETTE.woodLight);
  group.add(mesh(kit.geo("bedA-soil", () => rbox(0.62, 0.1, 0.42, 0.03)), kit.mat(PALETTE.soil), [0, 0.065, 0]));
  for (const side of [-1, 1]) {
    group.add(mesh(kit.geo("bedA-long", () => rbox(0.72, 0.15, 0.06, 0.025)), plank, [0, 0.075, side * 0.24]));
    group.add(mesh(kit.geo("bedA-short", () => rbox(0.06, 0.15, 0.42, 0.025)), plank, [side * 0.33, 0.075, 0]));
  }
  const spots: [number, number][] = [[-0.2, 0.02], [0, -0.06], [0.2, 0.04]];
  sprouts(kit, group, spots, 0.11);
  const blooms = new THREE.Group();
  blooms.position.y = 0.11;
  const colors = [PALETTE.tulip, PALETTE.gold, PALETTE.lilac];
  spots.forEach(([x, z], i) => {
    const stem = mesh(post(kit, 0.011, 0.26, 5), kit.mat(PALETTE.leaf), [x, 0.13, z]);
    blooms.add(stem);
    blooms.add(mesh(ball(kit), kit.mat(colors[i]), [x, 0.29, z], [0.05, 0.07, 0.05]));
    blooms.add(mesh(leafGeo(kit), kit.mat(PALETTE.leaf), [x + 0.035, 0.07, z], [0.03, 0.08, 0.012], [0, 0, -0.5]));
  });
  return rig(group, blooms);
}

/** B: Runder Steinring mit Gänseblümchen. */
function ring(kit: Kit): BedRig {
  const group = new THREE.Group();
  group.add(mesh(kit.geo("bedB-ring", () => {
    const profile = [[0.2, 0], [0.33, 0], [0.34, 0.04], [0.325, 0.12], [0.29, 0.14], [0.24, 0.12], [0.22, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(profile, 20);
    g.computeVertexNormals();
    return g;
  }), kit.mat(PALETTE.stone), [0, 0, 0]));
  group.add(mesh(kit.geo("bedB-soil", () => new THREE.CylinderGeometry(0.235, 0.235, 0.09, 20)), kit.mat(PALETTE.soil), [0, 0.045, 0]));
  const spots: [number, number][] = [[-0.12, -0.08], [0.1, -0.11], [0.15, 0.08], [-0.07, 0.12], [0, 0]];
  sprouts(kit, group, spots, 0.09);
  const blooms = new THREE.Group();
  blooms.position.y = 0.09;
  spots.forEach(([x, z], i) => {
    blooms.add(mesh(post(kit, 0.009, 0.2, 5), kit.mat(PALETTE.leaf), [x, 0.1, z]));
    const head = new THREE.Group();
    head.position.set(x, 0.205, z);
    head.rotation.x = -0.25;
    head.add(mesh(kit.geo("bedB-petals", () => new THREE.CylinderGeometry(0.06, 0.055, 0.016, 10)), kit.mat(i === 4 ? PALETTE.tulip : PALETTE.paper), [0, 0, 0]));
    head.add(mesh(ball(kit), kit.mat(PALETTE.gold), [0, 0.01, 0], [0.026, 0.02, 0.026]));
    blooms.add(head);
  });
  return rig(group, blooms);
}

/** C: Drei Terrakotta-Töpfe mit Pompon-Blumen. */
function pots(kit: Kit): BedRig {
  const group = new THREE.Group();
  const spots: [number, number, number][] = [[-0.17, 0.06, 0.11], [0.15, 0.1, 0.12], [0.0, -0.17, 0.13]];
  const blooms: THREE.Group[] = [];
  const colors = [PALETTE.gold, PALETTE.tulip, PALETTE.lilac];
  spots.forEach(([x, z, h], i) => {
    const pot = new THREE.Group();
    pot.position.set(x, 0, z);
    pot.add(mesh(kit.geo(`bedC-pot|${h}`, () => new THREE.CylinderGeometry(0.095, 0.07, h, 14)), kit.mat(PALETTE.terracotta), [0, h / 2, 0]));
    pot.add(mesh(kit.geo(`bedC-rim|${h}`, () => new THREE.CylinderGeometry(0.108, 0.1, 0.035, 14)), kit.mat("#b9683f"), [0, h + 0.012, 0]));
    pot.add(mesh(kit.geo("bedC-soil", () => new THREE.CylinderGeometry(0.088, 0.088, 0.02, 14)), kit.mat(PALETTE.soil), [0, h + 0.022, 0]));
    group.add(pot);
    sprouts(kit, pot, [[0, 0]], h + 0.02);
    const top = new THREE.Group();
    top.position.set(x, h + 0.03, z);
    top.add(mesh(post(kit, 0.01, 0.2, 5), kit.mat(PALETTE.leaf), [0, 0.1, 0]));
    top.add(mesh(ball(kit), kit.mat(colors[i]), [0, 0.22, 0], [0.075, 0.07, 0.075]));
    top.add(mesh(ball(kit), kit.mat(PALETTE.paper), [0, 0.235, 0.0], [0.03, 0.03, 0.03]));
    top.add(mesh(leafGeo(kit), kit.mat(PALETTE.leaf), [0.04, 0.07, 0], [0.03, 0.07, 0.012], [0, 0, -0.55]));
    blooms.push(top);
  });
  return rig(group, ...blooms);
}

export const bedAsset: AssetDef<Record<string, never>, BedRig> = {
  id: "bed",
  label: "Blumenbeet",
  defaultVariant: "a",
  reason: "Das Holz-Hochbeet erkennt man als Beet; kahl sieht man Erde und Keimlinge, erledigt blühen drei Tulpen auf.",
  variants: [
    { id: "a", label: "Holz-Hochbeet mit Tulpen", note: "Vier Bretter um Erde, Tulpen in Rosa, Gold und Flieder", build: raised },
    { id: "b", label: "Steinring mit Gänseblümchen", note: "Runder Steinrand, weiße Gänseblümchen und eine rosa Blume", build: ring },
    { id: "c", label: "Drei Töpfe mit Pompon-Blumen", note: "Terrakotta-Töpfe, runde bunte Blüten", build: pots },
  ],
  demo: {
    params: {},
    ground: "path",
    states: [
      { label: "noch kahl", apply: (r) => r.update(false, 1) },
      { label: "blüht", apply: (r) => r.update(true, 1) },
    ],
  },
};
