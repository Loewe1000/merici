import * as THREE from "three";
import { mesh, slab, type Kit } from "./kit";
import type { AssetDef } from "./types";
import { iceMaterial, iceUv } from "./iceSurface";

/**
 * Eisfeld (zugefrorener Teich): ein ganzes Bodenfeld wie `path`, mit absoluten Höhen (Oberkante etwa 0,151).
 * Spiegelglatt, mit feinen Rissen. Nutrotto rutscht darüber (Animation in NutrottoAnimation, Spur in `WorldState.trail`).
 * Alles Aufgesetzte ist höchstens 3 mm hoch: Nutrottos Sohlen liegen auf dem Feld.
 */
export type IceRig = { group: THREE.Group };
export type IceParams = {
  seed: number;
  /** Feld in der Welt: bestimmt die Stelle im gemeinsamen Rissatlas (Risse laufen über Feldkanten weiter) */
  cell?: { x: number; z: number };
};

const TOP = 0.151;
const ICE = { clear: "#d6eefb", frost: "#e8f6fd", deep: "#8fc4e6" };

/** Heller Rand wie beim Wegfeld, aber eisblau. */
function rim(kit: Kit, group: THREE.Group, color: string) {
  const item = mesh(kit.geo("tile-rim", () => slab(0.96, 0.96, 0.05, 0.055, 0.005, 2, 1)), kit.mat(color), [0, 0.1, 0]);
  item.castShadow = false;
  group.add(item);
}

/** Feld in der Welt (für fortlaufende Risse über Feldkanten); ohne Angabe aus dem Startwert. */
const cellOf = ({ cell, seed }: IceParams) => cell ?? { x: seed % 5, z: Math.floor(seed / 5) };
const unique = (p: IceParams) => {
  const c = cellOf(p);
  return `${c.x}|${c.z}`;
};

/** Glänzendes Eis: Klarlack, Frostfarne, zarte Brüche und Relief aus dem Atlas (siehe iceSurface.ts). */
const glossy = (color: string, roughness = 0.1, frost = 1) => iceMaterial({ color, roughness, frost });
const base = (kit: Kit, p: IceParams, color: string, roughness?: number, frost = 1) => {
  const platte = mesh(kit.geo(`ice-base|${unique(p)}`, () => iceUv(slab(0.91, 0.91, 0.075, 0.045, 0.012, 3, 1), cellOf(p))), glossy(color, roughness, frost), [0, 0.107, 0]);
  // Die Welt legt alle Eisplatten zu einem Netz zusammen.
  platte.name = "eis";
  return platte;
};

/** A: Klareis mit Frostfarnen, Relief und zarten Brüchen (aus dem Atlas, über Feldkanten fortlaufend). */
function clear(kit: Kit, params: IceParams): IceRig {
  const group = new THREE.Group();
  rim(kit, group, "#e8f6fd");
  group.add(base(kit, params, ICE.clear, 0.1, 0.8));
  return { group };
}

/** B: Eisschollen, drei Platten mit dunklen Fugen und Frostkanten; die Risse laufen über die Platten. */
function floes(kit: Kit, params: IceParams): IceRig {
  const group = new THREE.Group();
  const { seed } = params;
  rim(kit, group, "#8fbbd8");
  group.add(base(kit, params, ICE.deep, 0.14, 0.7));
  // Platten mit gerundeten Ecken, leicht unterschiedlich getönt; die Fugen zeigen das tiefe Blau darunter.
  const plates: [number, number, number, number, string][] = [
    [-0.2, -0.18, 0.4, 0.44, ICE.clear],
    [0.22, -0.2, 0.34, 0.38, ICE.frost],
    [0.02, 0.24, 0.8, 0.34, "#a9d6ee"],
  ];
  plates.forEach(([x, z, w, d, color], i) => {
    const plate = mesh(
      kit.geo(`iceB-plate|${unique(params)}|${i}`, () => iceUv(slab(w, d, 0.012, 0.07, 0.006, 3, 1), cellOf(params), [x, z])),
      glossy(color, 0.12, 1),
      [x, TOP - 0.001, z],
    );
    plate.rotation.y = ((seed + i) % 3 - 1) * 0.04;
    plate.castShadow = false;
    group.add(plate);
  });
  return { group };
}

/** C: Tiefes Eis, dunkler, mit Frostrand, Luftbläschen und Rissen. */
function deep(kit: Kit, params: IceParams): IceRig {
  const group = new THREE.Group();
  const { seed } = params;
  rim(kit, group, "#b4d8ec");
  group.add(base(kit, params, ICE.deep, 0.08, 0.5));
  // Frostsaum: hellere Kante rundherum.
  const frost = mesh(
    kit.geo("iceC-frost", () => slab(0.88, 0.88, 0.006, 0.05, 0.003, 3, 1)),
    kit.mat("#d4eaf7", { roughness: 0.5 }),
    [0, TOP - 0.003, 0],
  );
  frost.castShadow = false;
  group.add(frost);
  const core = mesh(
    kit.geo(`iceC-core|${unique(params)}`, () => iceUv(slab(0.72, 0.72, 0.006, 0.06, 0.003, 3, 1), cellOf(params))),
    glossy("#7fb6dc", 0.06, 0.4),
    [0, TOP - 0.0005, 0],
  );
  core.castShadow = false;
  group.add(core);
  // Luftbläschen: flache helle Scheiben.
  const bubble = kit.geo("iceC-bubble", () => new THREE.CircleGeometry(1, 12));
  const dots: [number, number, number][] = [
    [-0.2, -0.14, 0.05],
    [0.16, -0.2, 0.035],
    [0.24, 0.12, 0.05],
    [-0.1, 0.24, 0.03],
    [0.0, 0.0, 0.025],
  ];
  dots.forEach(([x, z, r], i) => {
    const dot = mesh(bubble, kit.basic("#e9f6fd", { transparent: true, opacity: 0.8, toneMapped: true }), [x + ((seed + i) % 3) * 0.01, TOP + 0.002, z], [r, r, 1]);
    dot.rotation.x = -Math.PI / 2;
    dot.castShadow = false;
    dot.receiveShadow = false;
    group.add(dot);
  });
  return { group };
}

export const iceAsset: AssetDef<IceParams, IceRig> = {
  id: "ice",
  label: "Eis (zugefrorener Teich)",
  defaultVariant: "a",
  reason: "Klares, glänzendes Blau mit echten Rissen (Furche, milchige Bruchebene) und Frostflecken: Aus der Standardkamera und aus Nutrottos Sicht ist es sofort vom Sandweg zu unterscheiden, und es bleibt ein ruhiges, glattes Feld.",
  variants: [
    { id: "a", label: "Klareis mit Rissen", note: "Spiegelglatte hellblaue Platte mit verzweigten Rissen, die über Feldkanten weiterlaufen", build: clear },
    { id: "b", label: "Eisschollen", note: "Drei zusammengefrorene Platten mit dunklen Fugen und Rissen", build: floes },
    { id: "c", label: "Tiefes Eis", note: "Dunkleres Blau mit Frostsaum, Luftbläschen und Riss", build: deep },
  ],
  demo: {
    params: { seed: 1 },
    ground: "ice",
    states: [{ label: "Eisfeld", apply: () => {} }],
  },
};

