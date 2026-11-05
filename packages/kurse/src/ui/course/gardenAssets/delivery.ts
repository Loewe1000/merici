import * as THREE from "three";
import { PALETTE, mesh, post, rbox, roundCone, type Kit } from "./kit";
import { parcel } from "./parcel";
import { signBoard, type StationParams, type StationRig } from "./pickup";
import type { AssetDef, VariantId } from "./types";

const MINUS = "−";

function deliveryBuilder(style: VariantId) {
  return (kit: Kit, { quantity }: StationParams): StationRig => {
    const group = new THREE.Group();
    const arrived = new THREE.Group();
    const text = `${MINUS}${quantity}`;
    const board = (frame: THREE.BufferGeometry, color: string, w: number, h: number) =>
      signBoard(kit, text, PALETTE.accent, { width: w, height: h, frame, frameColor: color });
    if (style === "a") {
      // Briefkasten auf Pfosten; ist die Lieferung da, liegt das Paket davor und die Fahne steht.
      group.add(mesh(post(kit, 0.025, 0.5, 7), kit.mat(PALETTE.wood), [0, 0.25, -0.12]));
      const box = new THREE.Group();
      box.position.set(0, 0.5, -0.12);
      box.add(mesh(kit.geo("delA-box", () => rbox(0.36, 0.22, 0.24, 0.09)), kit.mat(PALETTE.accent), [0, 0.11, 0]));
      box.add(mesh(kit.geo("delA-slot", () => rbox(0.22, 0.03, 0.01, 0.01)), kit.mat("#1d3d78"), [0, 0.13, 0.121]));
      const s = board(kit.geo("delA-plate", () => rbox(0.26, 0.1, 0.012, 0.03)), PALETTE.cream, 0.21, 0.08);
      s.position.set(0, 0.04, 0.125);
      box.add(s);
      box.rotation.y = 0.35;
      group.add(box);
      const item = parcel(kit, "a", 0.28, 0.22, 0.24);
      item.position.set(0.04, 0.0, 0.18);
      arrived.add(item);
      const flagPole = mesh(kit.geo("delA-flagpole", () => rbox(0.02, 0.18, 0.02, 0.008)), kit.mat(PALETTE.gold), [0.2, 0.62, -0.12]);
      const flagTip = mesh(kit.geo("delA-flag", () => rbox(0.1, 0.06, 0.016, 0.02)), kit.mat(PALETTE.gold), [0.25, 0.68, -0.12]);
      arrived.add(flagPole, flagTip);
      group.add(mesh(kit.geo("delA-mat", () => rbox(0.5, 0.025, 0.4, 0.04)), kit.mat(PALETTE.woodDark), [0, 0.0125, 0.1]));
    } else if (style === "b") {
      // Kleine Lieferhütte mit blauem Dach; das Paket steht danach vor der Tür.
      group.add(mesh(kit.geo("delB-body", () => rbox(0.4, 0.28, 0.32, 0.06)), kit.mat(PALETTE.cream), [0, 0.15, -0.08]));
      group.add(mesh(kit.geo("delB-roof", () => roundCone(0.36, 0.2, 4, 1)), kit.mat(PALETTE.accent), [0, 0.28, -0.08], [1, 1, 1], [0, Math.PI / 4, 0]));
      group.add(mesh(kit.geo("delB-door", () => rbox(0.13, 0.17, 0.02, 0.04)), kit.mat(PALETTE.woodDark), [0.09, 0.1, 0.085]));
      const s = board(kit.geo("delB-plate", () => rbox(0.26, 0.1, 0.012, 0.03)), PALETTE.woodLight, 0.21, 0.08);
      s.position.set(-0.09, 0.2, 0.087);
      group.add(s);
      group.add(mesh(kit.geo("delB-step", () => rbox(0.42, 0.03, 0.2, 0.03)), kit.mat(PALETTE.stone), [0, 0.015, 0.2]));
      const item = parcel(kit, "b", 0.26, 0.22, 0.24);
      item.position.set(0.06, 0.03, 0.2);
      arrived.add(item);
    } else {
      // Blaue Landeplatte mit Schild; das Geschenk landet in der Mitte.
      group.add(mesh(kit.geo("delC-pad", () => new THREE.CylinderGeometry(0.3, 0.33, 0.06, 22)), kit.mat(PALETTE.accent), [0, 0.03, 0]));
      const ring = mesh(kit.geo("delC-ring", () => new THREE.TorusGeometry(0.2, 0.017, 6, 28)), kit.mat(PALETTE.cream), [0, 0.063, 0]);
      ring.rotation.x = Math.PI / 2;
      ring.castShadow = false;
      group.add(ring);
      const gift = parcel(kit, "c", 0.3, 0.26, 0.26);
      gift.position.set(0, 0.06, 0);
      arrived.add(gift);
      group.add(mesh(post(kit, 0.014, 0.56, 6), kit.mat(PALETTE.paper), [-0.24, 0.28, -0.2]));
      const s = board(kit.geo("delC-board", () => rbox(0.3, 0.17, 0.025, 0.08)), PALETTE.cream, 0.25, 0.125);
      s.position.set(-0.24, 0.58, -0.2);
      s.rotation.y = 0.5;
      group.add(s);
    }
    group.add(arrived);
    return {
      group,
      update(done) {
        arrived.visible = done;
      },
    };
  };
}

export const deliveryAsset: AssetDef<StationParams, StationRig> = {
  id: "delivery",
  label: "Paketlieferung",
  defaultVariant: "a",
  reason: "Der blaue Briefkasten ist als Ziel einer Lieferung selbsterklärend; angekommen liegt das Paket davor und das Fähnchen steht.",
  variants: [
    { id: "a", label: "Briefkasten", note: "Blauer Briefkasten auf Pfosten; Lieferung: Paket davor und Fähnchen oben", build: deliveryBuilder("a") },
    { id: "b", label: "Lieferhütte", note: "Kleine Hütte mit blauem Dach; Lieferung: Sack vor der Tür", build: deliveryBuilder("b") },
    { id: "c", label: "Landeplatte", note: "Blaue runde Platte mit Ring; Lieferung: Geschenk in der Mitte", build: deliveryBuilder("c") },
  ],
  demo: {
    params: { quantity: 2 },
    ground: "path",
    states: [
      { label: "wartet", apply: (r) => r.update(false, 1) },
      { label: "geliefert", apply: (r) => r.update(true, 1) },
    ],
  },
};
