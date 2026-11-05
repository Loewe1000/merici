import * as THREE from "three";
import { PALETTE, blend, mesh, slab, type Kit } from "./kit";
import type { AssetDef } from "./types";
import { strataMaterial, turfMaterial } from "./landSurface";
import { landPatches, regionsOf, waterShapes } from "./waterGeometry";

/** Die schwebende Insel: Erdsockel, Rasenplatte und Randsteine; der Boden unter dem Hintergrund bleibt in der Welt. */
export type IslandRig = {
  group: THREE.Group;
  /** Farben von Erdsockel und Rasen (für die Sockel höherer Ebenen, siehe terrain.ts) */
  colors: { earth: string; grass: string };
};
export type IslandParams = {
  width: number;
  depth: number;
  /** Zeilen und Spalten des Feldes sowie die Mittenverschiebung (Felder) */
  rows: number;
  offsetX: number;
  offsetZ: number;
  /** Wasserfelder (Mittelpunkte in Feldern, vom Inselmittelpunkt aus): Mulden in der Rasenplatte, in denen der Sandboden liegt. */
  pools?: { x: number; z: number }[];
  /** Feld in der Mitte der Insel, auf das sich `pools` beziehen (Standard: offsetX, offsetZ) */
  poolOrigin?: { x: number; z: number };
};

/**
 * Rasenplatte wie `slab(width, depth, 0.18, 0.5)`, aber mit Mulden für die Gewässer: je Gebiet benachbarter Wasserfelder
 * eine Mulde mit gerundeten Ecken (siehe waterGeometry.ts), die mitten im Wasser liegenden Landstücke bleiben als eigene
 * Rasenstücke erhalten (Wegfelder stehen darauf). `origin`: das Feld in der Inselmitte.
 */
function turf(width: number, depth: number, pools: { x: number; z: number }[], origin: { x: number; z: number }) {
  const radius = Math.min(0.5, width / 2, depth / 2);
  const x0 = -width / 2,
    y0 = -depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x0 + radius, y0);
  shape.lineTo(x0 + width - radius, y0);
  shape.quadraticCurveTo(x0 + width, y0, x0 + width, y0 + radius);
  shape.lineTo(x0 + width, y0 + depth - radius);
  shape.quadraticCurveTo(x0 + width, y0 + depth, x0 + width - radius, y0 + depth);
  shape.lineTo(x0 + radius, y0 + depth);
  shape.quadraticCurveTo(x0, y0 + depth, x0, y0 + depth - radius);
  shape.lineTo(x0, y0 + radius);
  shape.quadraticCurveTo(x0, y0, x0 + radius, y0);
  const patches: THREE.Shape[] = [];
  for (const region of regionsOf(pools)) {
    // Die Mulde reicht bis zur Feldkante (Außenseite um 5 mm); Rahmen und Wasser liegen darin.
    for (const outer of waterShapes(region, -0.005)) {
      shape.holes.push(new THREE.Path(outer.getPoints(4).map((p) => new THREE.Vector2(p.x - origin.x, p.y + origin.z))));
    }
    patches.push(...landPatches(region, 0.005).map((patch) => new THREE.Shape(patch.getPoints(4).map((p) => new THREE.Vector2(p.x - origin.x, p.y + origin.z)))));
  }
  const options = { depth: 0.18, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.025, bevelSegments: 1, steps: 1, curveSegments: 4 };
  const geometry = new THREE.ExtrudeGeometry([shape, ...patches], options);
  geometry.translate(0, 0, -0.09);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function body(_kit: Kit, { width, depth, pools, poolOrigin, offsetX, offsetZ }: IslandParams, earth: string, grass: string) {
  const group = new THREE.Group();
  group.add(mesh(slab(width - 0.14, depth - 0.14, 0.56, 0.58), strataMaterial(earth), [0, -0.35, 0]));
  group.add(mesh(pools?.length ? turf(width, depth, pools, poolOrigin ?? { x: offsetX, z: offsetZ }) : slab(width, depth, 0.18, 0.5), turfMaterial(grass), [0, -0.005, 0]));
  return group;
}

/** Kieselchen entlang der beiden Längsseiten. */
function pebbles(kit: Kit, group: THREE.Group, p: IslandParams, color: string, big = 0) {
  const geometry = (r: number) => kit.geo(`pebble|${r}`, () => new THREE.DodecahedronGeometry(r));
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (p.offsetX + 0.2),
      z = -p.offsetZ + (i / 10) * p.rows;
    group.add(mesh(geometry(0.09 + (i % 3) * 0.025 + big), kit.mat(color), [x, 0.125, z], [1, 0.6, 0.7]));
  }
}

/** A: Hellgraue Insel mit hellen Kieseln (unverändert). */
function plain(kit: Kit, p: IslandParams): IslandRig {
  const group = body(kit, p, PALETTE.earth, PALETTE.grass);
  pebbles(kit, group, p, "#c5c8cf");
  return { group, colors: { earth: PALETTE.earth, grass: PALETTE.grass } };
}

/** B: Wiesen-Insel mit warmem Erdsockel, Grashalmen und Blümchen am Rand. */
function meadow(kit: Kit, p: IslandParams): IslandRig {
  const group = body(kit, p, "#a08467", "#bdc9a3");
  const tuft = kit.geo("islandB-tuft", () => new THREE.ConeGeometry(0.035, 0.12, 4));
  const bloom = kit.geo("islandB-bloom", () => new THREE.SphereGeometry(0.03, 8, 6));
  const colors = [PALETTE.gold, PALETTE.paper, PALETTE.tulip, PALETTE.lilac];
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (p.offsetX + 0.22 + ((i * 7) % 3) * 0.04),
      z = -p.offsetZ + (i / 12) * p.rows + 0.1;
    group.add(mesh(tuft, kit.mat("#8fa87a"), [x, 0.15, z], [1, 1, 0.5], [0, i, 0.1]));
    group.add(mesh(bloom, kit.mat(colors[i % 4]), [x + 0.06, 0.12, z + 0.04], [1, 0.8, 1]));
  }
  return { group, colors: { earth: "#a08467", grass: "#bdc9a3" } };
}

/** C: Steininsel mit dunklem Sockel, Moosdecke und größeren Randsteinen. */
function rocky(kit: Kit, p: IslandParams): IslandRig {
  const grass = blend(PALETTE.moss, PALETTE.grass, 0.55);
  const group = body(kit, p, "#7b7f88", grass);
  pebbles(kit, group, p, "#9aa0ab", 0.045);
  return { group, colors: { earth: "#7b7f88", grass } };
}

export const islandAsset: AssetDef<IslandParams, IslandRig> = {
  id: "island",
  label: "Insel und Rand",
  defaultVariant: "a",
  reason: "Unverändert: neutrales Grau, damit Wege, Wasser und Gegenstände die Farbe tragen.",
  variants: [
    { id: "a", label: "Graue Insel", note: "Helles Grau mit kleinen Kieseln, unverändert", build: plain },
    { id: "b", label: "Wiesen-Insel", note: "Warmer Erdsockel, zartgrüne Wiese mit Gras und Blümchen", build: meadow },
    { id: "c", label: "Moosstein-Insel", note: "Dunkler Steinsockel, Moosdecke, größere Randsteine", build: rocky },
  ],
  demo: {
    params: { width: 3.4, depth: 3.4, rows: 2, offsetX: 1, offsetZ: 0.5 },
    ground: "none",
    states: [{ label: "Rand", apply: () => {} }],
  },
};
