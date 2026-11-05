import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PALETTE, gradient, mesh, type Kit } from "./kit";
import type { AssetDef } from "./types";

/** Hindernis auf einem Felsfeld; `seed` dreht den Fels (aus der Feldlage). */
export type RockRig = { group: THREE.Group };
export type RockParams = { seed: number };

/** Weicher, leicht unregelmäßiger Stein: Ikosaeder, deterministisch verformt, Ecken verschmolzen und glatt schattiert. */
function pebble(radius: number, jitter: number, from: string, to: string, detail = 1) {
  let geometry: THREE.BufferGeometry = new THREE.IcosahedronGeometry(radius, detail);
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  geometry = mergeVertices(geometry, 1e-4);
  const position = geometry.getAttribute("position");
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const n = Math.sin(v.x * 17.3 + v.y * 11.7) * Math.cos(v.z * 13.1 + v.x * 5.3);
    v.multiplyScalar(1 + n * jitter);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return gradient(geometry, from, to);
}
const vertex = (kit: Kit) => kit.mat("#ffffff", { vertexColors: true });

/** A: Findling mit Moospolster und kleinem Begleiter. */
function boulder(kit: Kit, { seed }: RockParams): RockRig {
  const group = new THREE.Group();
  const big = mesh(kit.geo("rockA-big", () => pebble(0.36, 0.1, "#6b7588", "#98a3b6")), vertex(kit), [0, 0.19, 0], [1, 0.8, 0.86]);
  big.rotation.y = seed * 0.7;
  group.add(big);
  const small = mesh(kit.geo("rockA-small", () => pebble(0.15, 0.1, "#707a8c", "#9ca7b8")), vertex(kit), [0.25, 0.07, 0.2], [1, 0.7, 0.9]);
  group.add(small);
  const moss = mesh(kit.geo("rockA-moss", () => new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), kit.mat(PALETTE.moss), [-0.06, 0.37, -0.03], [0.2, 0.07, 0.17]);
  moss.rotation.y = seed;
  group.add(moss);
  return { group };
}

/** B: Steinmännchen aus drei gestapelten Steinen. */
function cairn(kit: Kit, { seed }: RockParams): RockRig {
  const group = new THREE.Group();
  const stones: [number, number, number, number, number][] = [
    [0.3, 0.12, 0, 0.16, 0.0],
    [0.22, 0.34, 0.015, 0.045, 0.5],
    [0.14, 0.51, -0.01, 0.0, 1.0],
  ];
  stones.forEach(([r, y, x, z, tilt], i) => {
    const stone = mesh(kit.geo(`rockB-${i}`, () => pebble(r, 0.07, i === 0 ? "#838c9c" : "#9aa4b4", i === 0 ? "#a4aebf" : "#bcc4d0")), vertex(kit), [x, y, z * 0.2], [1, 0.62, 0.95]);
    stone.rotation.set(0, seed + tilt * 2, tilt * 0.08);
    group.add(stone);
  });
  return { group };
}

/** C: Kristallgruppe in kühlen Blau- und Lilatönen. */
function crystals(kit: Kit, { seed }: RockParams): RockRig {
  const group = new THREE.Group();
  const shades = ["#8fa8d6", "#a9b8e4", "#7d95c7"];
  const prisms: [number, number, number, number, number, number][] = [
    [0.0, 0.0, 0.1, 0.62, 0.0, 0.0],
    [-0.17, 0.08, 0.08, 0.38, 0.25, -0.35],
    [0.18, 0.05, 0.075, 0.34, -0.3, 0.3],
    [0.05, -0.2, 0.065, 0.28, 0.4, 0.1],
    [-0.1, -0.12, 0.05, 0.22, -0.4, -0.2],
  ];
  prisms.forEach(([x, z, r, h, tx, tz], i) => {
    const body = new THREE.Group();
    body.position.set(x, 0.02, z);
    body.rotation.set(tx, seed * 0.5 + i, tz);
    const shaft = kit.geo(`rockC-shaft|${r}|${h}`, () => new THREE.CylinderGeometry(r, r * 1.08, h * 0.65, 6));
    const tip = kit.geo(`rockC-tip|${r}|${h}`, () => new THREE.ConeGeometry(r, h * 0.35, 6));
    const surface = kit.mat(shades[i % 3], { roughness: 0.55, flatShading: true });
    body.add(mesh(shaft, surface, [0, h * 0.325, 0]), mesh(tip, surface, [0, h * 0.825, 0]));
    group.add(body);
  });
  const rubble = kit.geo("rockC-rubble", () => pebble(0.13, 0.12, "#7c8696", "#a0aab8", 0));
  for (const [x, z, s] of [[0.27, -0.13, 1], [-0.28, -0.04, 0.8], [0.12, 0.27, 0.7]] as const)
    group.add(mesh(rubble, vertex(kit), [x, 0.03, z], [s, s * 0.6, s]));
  return { group };
}

export const rockAsset: AssetDef<RockParams, RockRig> = {
  id: "rock",
  label: "Fels (Hindernis)",
  defaultVariant: "a",
  reason: "Der Findling mit Moos ist ein eindeutiges Hindernis, weich gerundet wie alles andere.",
  variants: [
    { id: "a", label: "Findling mit Moos", note: "Weicher Felsbrocken mit Moospolster und kleinem Stein", build: boulder },
    { id: "b", label: "Steinmännchen", note: "Drei aufeinander gelegte Steine", build: cairn },
    { id: "c", label: "Kristallfels", note: "Sechseckige Kristalle in Blau, mit kleinen Steinen", build: crystals },
  ],
  demo: { params: { seed: 2 }, ground: "rock", states: [{ label: "Fels", apply: () => {} }] },
};
