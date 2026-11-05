import * as THREE from "three";
import { PALETTE, mesh, post, rbox, type Kit } from "./kit";
import type { AssetDef } from "./types";

/** Brückenplatz über Wasser: Hinweis (noch nicht gebaut) und Brücke (gebaut). Lokal: Querung entlang z. */
export type BridgeRig = {
  group: THREE.Group;
  deck: THREE.Group;
  guide: THREE.Group;
  update: (built: boolean, blend: number) => void;
};
const lerp = THREE.MathUtils.lerp;

function assemble(deck: THREE.Group, guide: THREE.Group, built: boolean): BridgeRig {
  const group = new THREE.Group();
  group.add(guide, deck);
  deck.scale.y = built ? 1 : 0.01;
  deck.visible = built;
  guide.visible = !built;
  return {
    group,
    deck,
    guide,
    update(isBuilt, k) {
      deck.scale.y = lerp(deck.scale.y, isBuilt ? 1 : 0.01, k);
      deck.visible = isBuilt || deck.scale.y > 0.03;
      guide.visible = !isBuilt;
    },
  };
}

/** Durchscheinender blauer Umriss der späteren Brücke. */
function ghost(kit: Kit, slabs: [number, number, number, number, number][]) {
  const guide = new THREE.Group();
  const surface = kit.mat(PALETTE.accent, { transparent: true, opacity: 0.28, depthWrite: false });
  for (const [x, z, w, d, h] of slabs) {
    const part = mesh(kit.geo(`ghost|${w}|${d}|${h}`, () => rbox(w, h, d, 0.02)), surface, [x, 0.02, z]);
    part.castShadow = false;
    guide.add(part);
  }
  return guide;
}

/** A: Holzsteg mit Seilgeländer. */
function plank(kit: Kit): BridgeRig {
  const deck = new THREE.Group();
  for (let i = 0; i < 5; i++)
    deck.add(mesh(kit.geo("bridgeA-plank", () => rbox(0.88, 0.07, 0.15, 0.03)), kit.mat(i % 2 ? PALETTE.wood : PALETTE.woodLight), [0, -0.035, -0.34 + i * 0.17]));
  for (const side of [-1, 1]) {
    deck.add(mesh(kit.geo("bridgeA-beam", () => rbox(0.07, 0.06, 0.98, 0.025)), kit.mat(PALETTE.woodDark), [side * 0.3, -0.085, 0]));
    for (const end of [-1, 1]) {
      deck.add(mesh(post(kit, 0.032, 0.34, 7), kit.mat(PALETTE.woodDark), [side * 0.455, 0.15, end * 0.38]));
      deck.add(mesh(kit.geo("bridgeA-bead", () => new THREE.SphereGeometry(0.045, 10, 8)), kit.mat(PALETTE.gold), [side * 0.455, 0.33, end * 0.38]));
    }
    const rope = mesh(post(kit, 0.013, 0.84, 5), kit.mat(PALETTE.cream), [side * 0.455, 0.27, 0]);
    rope.rotation.x = Math.PI / 2;
    deck.add(rope);
  }
  return assemble(deck, ghost(kit, [[0, 0, 0.88, 0.9, 0.05]]), false);
}

/** B: Flache Steinbrücke mit niedrigen Brüstungen und hellem Mittelstreifen. */
function stone(kit: Kit): BridgeRig {
  const deck = new THREE.Group();
  deck.add(mesh(kit.geo("bridgeB-deck", () => rbox(0.9, 0.11, 0.98, 0.05)), kit.mat(PALETTE.stone), [0, -0.055, 0]));
  deck.add(mesh(kit.geo("bridgeB-lane", () => rbox(0.42, 0.02, 0.9, 0.01)), kit.mat(PALETTE.cream), [0, -0.005, 0]));
  for (const side of [-1, 1]) {
    deck.add(mesh(kit.geo("bridgeB-wall", () => rbox(0.09, 0.17, 0.98, 0.04)), kit.mat(PALETTE.stoneDark), [side * 0.455, 0.05, 0]));
    for (const end of [-1, 1])
      deck.add(mesh(kit.geo("bridgeB-knob", () => new THREE.SphereGeometry(0.075, 10, 8)), kit.mat(PALETTE.stoneDark), [side * 0.455, 0.15, end * 0.45]));
  }
  return assemble(deck, ghost(kit, [[0, 0, 0.9, 0.95, 0.05]]), false);
}

/** C: Bambusfloß, mit Seilen zusammengebunden. */
function raft(kit: Kit): BridgeRig {
  const deck = new THREE.Group();
  const bamboo = [kit.mat("#c9b46b"), kit.mat("#bba55c")];
  for (let i = 0; i < 7; i++) {
    const log = mesh(post(kit, 0.07, 0.92, 8), bamboo[i % 2], [0, -0.07, -0.4 + i * 0.133]);
    log.rotation.z = Math.PI / 2;
    deck.add(log);
  }
  for (const x of [-0.27, 0.27])
    deck.add(mesh(kit.geo("bridgeC-lash", () => rbox(0.055, 0.03, 0.98, 0.012)), kit.mat(PALETTE.woodDark), [x, -0.01, 0]));
  deck.add(mesh(post(kit, 0.018, 0.4, 5), kit.mat(PALETTE.woodLight), [0.46, 0.2, -0.4]));
  deck.add(mesh(kit.geo("bridgeC-bead", () => new THREE.SphereGeometry(0.04, 10, 8)), kit.mat(PALETTE.tulip), [0.46, 0.42, -0.4]));
  return assemble(deck, ghost(kit, [[0, 0, 0.9, 0.95, 0.05]]), false);
}

export const bridgeAsset: AssetDef<Record<string, never>, BridgeRig> = {
  id: "bridge",
  label: "Brücke",
  defaultVariant: "a",
  reason: "Der Holzsteg mit Seilgeländer passt zu den Holzpfosten von Tor und Fahne und ist über Wasser am deutlichsten als Brücke zu erkennen; der blaue Umriss vorher zeigt den Platz.",
  variants: [
    { id: "a", label: "Holzsteg mit Seilgeländer", note: "Fünf Bohlen, Seile zwischen Pfosten mit goldenen Perlen", build: plank },
    { id: "b", label: "Steinbrücke", note: "Flache Steinplatte mit Mittelstreifen und niedrigen Brüstungen", build: stone },
    { id: "c", label: "Bambusfloß", note: "Sieben Bambusstämme, mit Seilen gebunden, kleiner Wimpel", build: raft },
  ],
  demo: {
    params: {},
    ground: "water",
    states: [
      { label: "noch nicht gebaut", apply: (r) => r.update(false, 1) },
      { label: "gebaut", apply: (r) => r.update(true, 1) },
    ],
  },
};
