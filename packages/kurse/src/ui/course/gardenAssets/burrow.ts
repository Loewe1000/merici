import * as THREE from "three";
import { PALETTE, mesh, post, type Kit } from "./kit";
import type { AssetDef } from "./types";

/**
 * Eingang eines Baus (immer paarweise) mit Richtung: ein dunkles Erdloch flach im Boden, leicht zur geschlossenen Seite
 * verschoben (`HOLE_Z`), dahinter eine Erdbank (Rückwand, lokal bei +z). Zur Öffnung hin (lokal −z) führt eine festgetretene
 * Rampe mit Pfotenspuren (oder Wurzeln, Trittsteinen) aus dem Feld hinaus: Wer hier herauskommt, läuft diese Rampe hinauf und
 * schaut dorthin. Die Welt dreht den Gegenstand so, dass −z in die Öffnungsrichtung zeigt (`rotation.y = -Richtung · 90°`).
 * Die Farbe des Rings ums Loch zeigt, welche zwei Löcher zusammengehören. Alles am Boden ist flach (höchstens 7 mm).
 * Ursprung am Boden in der Feldmitte.
 */
export type BurrowRig = {
  group: THREE.Group;
  /** Erdbrocken beim Abtauchen und Auftauchen: 0 = nichts, 0 bis 1 = fliegen und fallen */
  spray: (amount: number) => void;
};
export type BurrowParams = { pair: number };

/** Farben der Paare (A bis E): deutlich verschieden, aus der Palette der Welt. */
export const PAIR_COLORS = [PALETTE.gold, PALETTE.accent, PALETTE.lilac, PALETTE.tulip, PALETTE.moss] as const;
export const pairColor = (pair: number) => PAIR_COLORS[((pair % PAIR_COLORS.length) + PAIR_COLORS.length) % PAIR_COLORS.length];

/** Erdbank hinter dem Loch, an der geschlossenen Seite, am Feldrand */
const MOUND_Z = 0.405;
/** Das Loch sitzt etwas zur geschlossenen Seite (dieselbe Stelle wie das Bodenzeichen in groundMarks.ts) */
export const HOLE_Z = 0.086;

function flat(kit: Kit, group: THREE.Group, geometry: THREE.BufferGeometry, color: string, y: number, z = 0, x = 0) {
  const item = mesh(geometry, kit.mat(color, { roughness: 1 }), [x, y, z]);
  item.rotation.x = -Math.PI / 2;
  item.castShadow = false;
  group.add(item);
  return item;
}

/** Loch, Lippe und Paarring: alles flach (höchstens 7 mm), damit Nutrottos Füße darüber stehen. */
function hole(kit: Kit, group: THREE.Group, pair: number, ringColor?: string) {
  flat(kit, group, kit.geo("burrowRing", () => new THREE.RingGeometry(0.25, 0.285, 28)), "#9a6a42", 0.003, HOLE_Z);
  flat(kit, group, kit.geo("burrowHole", () => new THREE.CircleGeometry(0.255, 22)), "#4a3020", 0.004, HOLE_Z);
  flat(kit, group, kit.geo("burrowDeep", () => new THREE.CircleGeometry(0.17, 20)), "#2a1a12", 0.0055, HOLE_Z);
  flat(kit, group, kit.geo("burrowPair", () => new THREE.RingGeometry(0.283, 0.362, 28)), ringColor ?? pairColor(pair), 0.0035, HOLE_Z);
}

/** Die Rampe: festgetretene Erde, die sich zur Öffnung hin (−z) verbreitert und bis zum Feldrand führt. */
function ramp(kit: Kit, group: THREE.Group, color = "#c49a63") {
  const shape = new THREE.Shape();
  shape.moveTo(-0.17, 0.0);
  shape.lineTo(0.17, 0.0);
  shape.lineTo(0.3, 0.5 + HOLE_Z);
  shape.lineTo(-0.3, 0.5 + HOLE_Z);
  shape.closePath();
  // Form liegt in der XY-Ebene mit y = −z; wird flach gelegt, ab dem Rand des Lochs (z = HOLE_Z − 0.2) nach vorn
  flat(kit, group, kit.geo("burrowRamp", () => new THREE.ShapeGeometry(shape)), color, 0.0022, HOLE_Z);
}

/** Pfotenspuren, die aus dem Loch hinausführen (Ballen und drei Zehen, nach −z gerichtet). */
function prints(kit: Kit, group: THREE.Group, color = "#8a6038") {
  const pad = kit.geo("burrowPad", () => new THREE.CircleGeometry(0.03, 12));
  const toe = kit.geo("burrowToe", () => new THREE.CircleGeometry(0.014, 8));
  [[-0.07, -0.18], [0.07, -0.3], [-0.07, -0.42]].forEach(([x, z]) => {
    const base = flat(kit, group, pad, color, 0.0047, z, x);
    base.scale.set(1, 1.3, 1);
    for (const t of [-1, 0, 1]) flat(kit, group, toe, color, 0.0047, z - 0.055 + Math.abs(t) * 0.01, x + t * 0.028);
  });
}

function mound(kit: Kit, group: THREE.Group, scale = 1) {
  const dome = kit.geo("burrowDome", () => new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2));
  const soil = kit.mat(PALETTE.soil, { roughness: 1 });
  const lighter = kit.mat("#a87a4c", { roughness: 1 });
  group.add(mesh(dome, soil, [0, 0, MOUND_Z], [0.21 * scale, 0.045 * scale, 0.05 * scale]));
  group.add(mesh(dome, lighter, [0.15, 0, MOUND_Z - 0.03], [0.1, 0.03, 0.04]));
  group.add(mesh(dome, lighter, [-0.14, 0, MOUND_Z - 0.03], [0.09, 0.028, 0.04]));
  const stone = kit.geo("burrowPebble", () => new THREE.SphereGeometry(1, 8, 6));
  group.add(mesh(stone, kit.mat(PALETTE.stone), [0.07, 0.012, MOUND_Z - 0.07], [0.05, 0.02, 0.04]));
  group.add(mesh(stone, kit.mat(PALETTE.stoneDark), [-0.2, 0.01, MOUND_Z - 0.05], [0.04, 0.018, 0.035]));
}

function crumbs(kit: Kit, group: THREE.Group) {
  const spray = new THREE.Group();
  // Erdbrocken fliegen; Berührung mit Nutrotto ist gewollt (siehe tests/nutria-visuals.test.ts)
  spray.userData.flying = true;
  spray.visible = false;
  const crumb = kit.geo("burrowCrumb", () => new THREE.SphereGeometry(0.03, 7, 5));
  const surface = kit.mat(PALETTE.soil, { roughness: 1 });
  for (let i = 0; i < 8; i++) {
    const item = mesh(crumb, surface);
    item.castShadow = false;
    spray.add(item);
  }
  group.add(spray);
  return (amount: number) => {
    spray.visible = amount > 0.001 && amount < 0.999;
    spray.children.forEach((item, i) => {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const reach = 0.12 + amount * (0.22 + (i % 3) * 0.05);
      item.position.set(Math.sin(a) * reach, 0.02 + Math.sin(Math.PI * amount) * (0.16 + (i % 3) * 0.05), HOLE_Z + Math.cos(a) * reach);
      item.scale.setScalar(1 - amount * 0.4);
    });
  };
}

/** A: Erdloch, Hügel mit Kieseln und einem bunten Stein oben drauf. */
function plain(kit: Kit, { pair }: BurrowParams): BurrowRig {
  const group = new THREE.Group();
  group.name = "burrow";
  ramp(kit, group);
  hole(kit, group, pair);
  prints(kit, group);
  mound(kit, group);
  const egg = mesh(kit.geo("burrowA-egg", () => new THREE.SphereGeometry(1, 10, 8)), kit.mat(pairColor(pair)), [0, 0.05, MOUND_Z], [0.045, 0.05, 0.045]);
  group.add(egg);
  return { group, spray: crumbs(kit, group) };
}

/** B: Loch mit Wurzeln im Boden, Hügel mit Grasbüscheln und einer Blüte in der Farbe des Paares. */
function rooty(kit: Kit, { pair }: BurrowParams): BurrowRig {
  const group = new THREE.Group();
  group.name = "burrow";
  ramp(kit, group, "#9f8260");
  hole(kit, group, pair);
  mound(kit, group, 1.1);
  prints(kit, group, "#5f4730");
  // Wurzeln: flache gebogene Streifen, die vom Loch ausgehen (seitlich und hinten, nie in der Laufbahn mehr als 6 mm hoch).
  const root = kit.geo("burrowB-root", () => new THREE.BoxGeometry(0.07, 0.005, 0.2));
  for (const [x, z, t] of [[0.37, -0.12, 0.25], [-0.37, -0.12, -0.25], [0.41, -0.34, 0.12], [-0.41, -0.34, -0.12], [0.3, 0.3, 2.4], [-0.3, 0.3, -2.4]] as const) {
    const item = mesh(root, kit.mat("#8a6038", { roughness: 1 }), [x, 0.0035, z]);
    item.rotation.y = t;
    item.castShadow = false;
    group.add(item);
  }
  const blade = kit.geo("burrowB-blade", () => new THREE.ConeGeometry(0.022, 0.07, 4));
  for (const [x, z, t] of [[-0.13, MOUND_Z - 0.02, 0.5], [0.0, MOUND_Z - 0.01, 0], [0.12, MOUND_Z - 0.01, -0.5], [0.04, MOUND_Z - 0.06, 0.2]] as const) {
    const item = mesh(blade, kit.mat(PALETTE.leaf), [x, 0.035, z]);
    item.rotation.z = t;
    group.add(item);
  }
  const petal = kit.geo("burrowB-petal", () => new THREE.SphereGeometry(1, 7, 5));
  const bloom = new THREE.Group();
  bloom.position.set(-0.08, 0.05, MOUND_Z - 0.01);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    bloom.add(mesh(petal, kit.mat(pairColor(pair)), [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04], [0.032, 0.012, 0.032]));
  }
  bloom.add(mesh(petal, kit.mat(PALETTE.gold), [0, 0.006, 0], [0.025, 0.018, 0.025]));
  group.add(bloom);
  return { group, spray: crumbs(kit, group) };
}

/** C: Loch mit Steinkranz (flache Trittsteine) und einem Wimpel auf dem Hügel, weithin sichtbar. */
function flagged(kit: Kit, { pair }: BurrowParams): BurrowRig {
  const group = new THREE.Group();
  group.name = "burrow";
  ramp(kit, group, "#b09a76");
  hole(kit, group, pair, PALETTE.stone);
  mound(kit, group);
  const stone = kit.geo("burrowC-stone", () => new THREE.CylinderGeometry(0.058, 0.064, 0.008, 9));
  // Steinkranz nur an der geschlossenen Seite; zur Öffnung hin führen drei Trittsteine hinaus
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    if (Math.cos(a) < 0.15) continue;
    const item = mesh(stone, kit.mat(i % 2 ? PALETTE.stone : PALETTE.stoneDark), [Math.sin(a) * 0.31, 0.004, HOLE_Z + Math.cos(a) * 0.31]);
    item.castShadow = false;
    group.add(item);
  }
  const step = kit.geo("burrowC-step", () => new THREE.CylinderGeometry(0.05, 0.056, 0.008, 9));
  [[-0.03, -0.2], [0.04, -0.33], [-0.02, -0.43]].forEach(([x, z], i) => {
    const item = mesh(step, kit.mat(i % 2 ? PALETTE.stone : PALETTE.stoneDark), [x, 0.004, z]);
    item.castShadow = false;
    group.add(item);
  });
  const color = pairColor(pair);
  group.add(mesh(post(kit, 0.014, 0.1, 6), kit.mat(PALETTE.woodLight), [0, 0.05, MOUND_Z]));
  const pennant = new THREE.Shape();
  pennant.moveTo(0, 0);
  pennant.lineTo(0.2, -0.065);
  pennant.lineTo(0, -0.13);
  pennant.closePath();
  const cloth = new THREE.Mesh(
    kit.geo("burrowC-pennant", () => new THREE.ShapeGeometry(pennant)),
    kit.mat(color, { side: THREE.DoubleSide }),
  );
  cloth.position.set(0, 0.095, MOUND_Z);
  cloth.scale.setScalar(0.7);
  cloth.rotation.y = Math.PI / 2;
  cloth.castShadow = true;
  group.add(cloth);
  group.add(mesh(kit.geo("burrowC-top", () => new THREE.SphereGeometry(0.026, 8, 6)), kit.mat(PALETTE.gold), [0, 0.105, MOUND_Z]));
  return { group, spray: crumbs(kit, group) };
}

export const burrowAsset: AssetDef<BurrowParams, BurrowRig> = {
  id: "burrow",
  label: "Bau (Eingang)",
  defaultVariant: "a",
  reason: "Dunkles Loch mit hellem Ring in der Farbe des Paares und ein Erdhügel mit buntem Stein: aus der Standardkamera und aus Nutrottos Sicht ist sofort klar, welche zwei Löcher zusammengehören, und der Hügel ist niedrig genug, um nichts zu verdecken.",
  variants: [
    { id: "a", label: "Erdloch mit Hügel", note: "Dunkles Loch, Farbring ums Loch, Erdhügel mit Kieseln und buntem Stein", build: plain },
    { id: "b", label: "Wurzelloch", note: "Loch mit flachen Wurzeln, Hügel mit Gras und einer Blüte in der Paarfarbe", build: rooty },
    { id: "c", label: "Steinkranz mit Wimpel", note: "Loch mit Kranz aus Trittsteinen, Wimpel in der Paarfarbe auf dem Hügel", build: flagged },
  ],
  demo: {
    params: { pair: 0 },
    ground: "path",
    turn: -Math.PI / 2,
    states: [
      { label: "Nutrotto taucht ab", apply: (r) => r.spray(0.45) },
      { label: "Eingang", apply: (r) => r.spray(0) },
    ],
  },
};
