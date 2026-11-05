import * as THREE from "three";
import { PALETTE, mesh, post, rbox, type Kit } from "./kit";
import { parcel } from "./parcel";
import type { AssetDef, VariantId } from "./types";

/** Paketstationen. Abholung: Paket liegt bereit, bis es abgeholt ist. Lieferung: Paket erscheint, wenn es geliefert ist. */
export type StationRig = {
  group: THREE.Group;
  update: (done: boolean, blend: number) => void;
};
export type StationParams = { quantity: number };

/** Schild mit „+2“ / „−1“, vorn und hinten beschriftet, zur Kamera hin gedreht. */
export function signBoard(
  kit: Kit,
  text: string,
  background: string,
  options: { width: number; height: number; frame: THREE.BufferGeometry; frameColor: string },
) {
  const group = new THREE.Group();
  group.add(mesh(options.frame, kit.mat(options.frameColor), [0, 0, 0]));
  const face = kit.sign(text, background, "#ffffff");
  if (face) {
    const plane = kit.geo(`signplane|${options.width}|${options.height}`, () => new THREE.PlaneGeometry(options.width, options.height));
    for (const side of [1, -1]) {
      const item = mesh(plane, face, [0, 0, side * 0.0155]);
      item.castShadow = false;
      item.receiveShadow = false;
      item.rotation.y = side === 1 ? 0 : Math.PI;
      group.add(item);
    }
  }
  return group;
}

const sign = (quantity: number) => `+${quantity}`;

function pickupBuilder(style: VariantId) {
  return (kit: Kit, { quantity }: StationParams): StationRig => {
    const group = new THREE.Group();
    const stock = new THREE.Group();
    const text = sign(quantity);
    const board = (frame: THREE.BufferGeometry, color: string, w: number, h: number, bg = "#72533b") =>
      signBoard(kit, text, bg, { width: w, height: h, frame, frameColor: color });
    if (style === "a") {
      group.add(mesh(kit.geo("pickA-pallet", () => rbox(0.48, 0.05, 0.36, 0.02)), kit.mat(PALETTE.woodDark), [0, 0.025, 0.04]));
      for (const x of [-0.17, 0, 0.17])
        group.add(mesh(kit.geo("pickA-slat", () => rbox(0.1, 0.03, 0.38, 0.012)), kit.mat(PALETTE.wood), [x, 0.06, 0.04]));
      const crate = parcel(kit, "a", 0.3, 0.26, 0.26);
      crate.position.set(0, 0.075, 0.04);
      stock.add(crate);
      group.add(mesh(post(kit, 0.017, 0.46, 6), kit.mat(PALETTE.woodDark), [-0.24, 0.23, -0.21]));
      const s = board(kit.geo("pickA-board", () => rbox(0.32, 0.18, 0.03, 0.04)), PALETTE.woodLight, 0.27, 0.135);
      s.position.set(-0.24, 0.5, -0.21);
      s.rotation.y = 0.5;
      group.add(s);
    } else if (style === "b") {
      group.add(mesh(kit.geo("pickB-pad", () => new THREE.CylinderGeometry(0.3, 0.32, 0.05, 18)), kit.mat(PALETTE.stone), [0, 0.025, 0.02]));
      for (const [x, z, r] of [[-0.08, 0.02, 0.2], [0.1, 0.08, -0.4]] as const) {
        const sack = parcel(kit, "b", 0.26, 0.22, 0.24);
        sack.position.set(x, 0.05, z);
        sack.rotation.y = r;
        stock.add(sack);
      }
      group.add(mesh(kit.geo("pickB-stele", () => rbox(0.36, 0.4, 0.08, 0.05)), kit.mat(PALETTE.stoneDark), [0, 0.2, -0.24], [1, 1, 1], [0, 0.3, 0]));
      const s = board(kit.geo("pickB-plate", () => rbox(0.3, 0.16, 0.02, 0.04)), PALETTE.stone, 0.24, 0.12);
      s.position.set(0, 0.27, -0.24);
      s.rotation.y = 0.3;
      s.translateZ(0.054);
      group.add(s);
    } else {
      group.add(mesh(kit.geo("pickC-pad", () => new THREE.CylinderGeometry(0.28, 0.31, 0.06, 20)), kit.mat(PALETTE.terracotta), [0, 0.03, 0]));
      const cloth = mesh(kit.geo("pickC-cloth", () => new THREE.CylinderGeometry(0.22, 0.23, 0.02, 20)), kit.mat(PALETTE.cream), [0, 0.065, 0]);
      group.add(cloth);
      const gift = parcel(kit, "c", 0.3, 0.26, 0.26);
      gift.position.set(0, 0.07, 0);
      stock.add(gift);
      group.add(mesh(post(kit, 0.014, 0.56, 6), kit.mat(PALETTE.paper), [-0.24, 0.28, -0.2]));
      const s = board(kit.geo("pickC-board", () => rbox(0.3, 0.17, 0.025, 0.08)), PALETTE.accent, 0.25, 0.125);
      s.position.set(-0.24, 0.58, -0.2);
      s.rotation.y = 0.5;
      group.add(s);
    }
    group.add(stock);
    return {
      group,
      update(done) {
        stock.visible = !done;
      },
    };
  };
}

export const pickupAsset: AssetDef<StationParams, StationRig> = {
  id: "pickup",
  label: "Paketabholung",
  defaultVariant: "a",
  reason: "Kiste auf Palette mit Holzschild: Der Gegenstand und seine Zahl sind in einem Blick lesbar; abgeholt bleibt die leere Palette.",
  variants: [
    { id: "a", label: "Kiste auf Palette", note: "Holzkiste auf Palette, Holzschild am Pfosten", build: pickupBuilder("a") },
    { id: "b", label: "Postsäcke vor Steinstele", note: "Zwei Säcke auf Steinplatte, Schild in der Stele", build: pickupBuilder("b") },
    { id: "c", label: "Geschenk auf Terrakotta-Platte", note: "Paket mit Schleife auf rundem Kissen, blaues Schild", build: pickupBuilder("c") },
  ],
  demo: {
    params: { quantity: 2 },
    ground: "path",
    states: [
      { label: "Paket liegt bereit", apply: (r) => r.update(false, 1) },
      { label: "abgeholt", apply: (r) => r.update(true, 1) },
    ],
  },
};

