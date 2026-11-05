import * as THREE from "three";
import { PALETTE, gradient, mesh, type Kit } from "./kit";
import { ropePieces } from "./turnipRope";
import type { AssetDef } from "./types";

/**
 * Riegelrübe: große rotviolette Rübe mit Blätterschopf, halb im Erdbeet. Sie steht wie Nest und Fahne am Feldrand auf einem
 * Steg (`placeAtEdge`), Nutrotto dreht sich zu ihr und frisst sie. `eat(a)` lässt sie schrumpfen (0 = ganz, 1 = weg, nur das Beet
 * bleibt, samt Wurzelstumpf im rissigen Boden); `tie` ist die Schlinge, an der das straffe Seil zum Steintor ansetzt (siehe `turnipRope.ts`).
 * Ursprung am Boden in der Mitte des Beets.
 */
export type TurnipRig = {
  group: THREE.Group;
  /** Halbmesser samt Beet, für `placeAtEdge` */
  baseRadius: number;
  /** Ansatz der Ranke (lokal) */
  anchor: THREE.Vector3;
  /** Biss-Stand: 0 ganz, 1 aufgefressen */
  eat: (amount: number) => void;
  /** Auf Höhe des Mauls beim Fressen (lokal), für die Krümel */
  top: number;
  /** Mitte und Halbmesser der Seilschlinge um den Hals der Rübe bei Biss-Stand `bite` (lokal); sinkt mit der Rübe bis zum Wurzelstumpf */
  tie: (bite: number, out: THREE.Vector3) => number;
  /** kurzes Seilende nach außen (+x), nur für die Einzelansicht; in der Welt zeichnet `nutriaWorld` das ganze Seil */
  tether: THREE.Group;
};

/** Rille um den Rübenkörper: Höhe der Mitte, Tiefe und halbe Breite (Meter) */
type Groove = { y: number; depth: number; half: number };
const dip = (y: number, g: Groove) => {
  const t = Math.abs(y - g.y) / g.half;
  return t >= 1 ? 0 : Math.cos((t * Math.PI) / 2) ** 2;
};
/** Halbmesser des Profils (ohne Rille) in Höhe y */
function radiusAt(profile: [number, number][], y: number) {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1], [r1, y1] = profile[i];
    if (y <= y1 || i === profile.length - 1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-9, y1 - y0);
  }
  return 0;
}
/** Glättet das grobe Profil mit einem Catmull-Rom-Spline zu einer runden Zwiebelform (Höhe bleibt aufsteigend) */
function smooth(profile: [number, number][], per = 5): [number, number][] {
  const out: [number, number][] = [];
  const at = (i: number) => profile[Math.max(0, Math.min(profile.length - 1, i))];
  for (let i = 0; i + 1 < profile.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([Math.max(0, f(p0[0], p1[0], p2[0], p3[0])), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(profile[profile.length - 1]);
  // Höhe streng aufsteigend halten
  return out.filter(([, y], i) => i === 0 || y > out[i - 1][1] + 1e-4);
}

/** Profil mit eingeschnittener Rille (fein unterteilt, damit sie rund wird) */
function grooved(profile: [number, number][], g: Groove): [number, number][] {
  const out: [number, number][] = [];
  const top = profile[profile.length - 1][1];
  const ys = new Set<number>(profile.map(([, y]) => y));
  for (let y = g.y - g.half; y <= g.y + g.half + 1e-9; y += g.half / 6) ys.add(Math.round(y * 1e5) / 1e5);
  for (const y of [...ys].sort((a, b) => a - b)) {
    if (y > top + 1e-9) continue;
    const r = radiusAt(profile, y);
    out.push([Math.max(0.004, r - g.depth * dip(y, g)), y]);
  }
  return out;
}

function lathe(kit: Kit, key: string, profile: [number, number][], from: string, to: string, groove: Groove) {
  return kit.geo(key, () => {
    const g = new THREE.LatheGeometry(grooved(profile, groove).map(([x, y]) => new THREE.Vector2(x, y)), 20);
    g.computeVertexNormals();
    gradient(g, from, to);
    // durchgehender Verlauf (unten hell, oben kräftig; die Mitte früh gefärbt) und in der Rille etwas dunkler
    const position = g.getAttribute("position"), color = g.getAttribute("color");
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const low = new THREE.Color(from), high = new THREE.Color(to), mix = new THREE.Color();
    for (let i = 0; i < position.count; i++) {
      const t = Math.pow((position.getY(i) - min.y) / Math.max(1e-6, max.y - min.y), 0.7);
      mix.copy(low).lerp(high, t);
      const k = 1 - 0.18 * dip(position.getY(i), groove);
      color.setXYZ(i, mix.r * k, mix.g * k, mix.b * k);
    }
    return g;
  });
}
const vertex = (kit: Kit) => kit.mat("#ffffff", { vertexColors: true, roughness: 0.75 });

/** Wurzelstumpf, der nach dem Fressen im Boden bleibt (dick, tief verankert), und Risse in der Erde ringsum. */
function root(kit: Kit, group: THREE.Group, radius: number) {
  group.add(mesh(kit.geo("turnipStump", () => new THREE.CylinderGeometry(0.062, 0.085, 0.07, 10)), kit.mat("#e6d3bd", { roughness: 0.9 }), [0, 0.07, 0]));
  group.add(mesh(kit.geo("turnipStumpTop", () => new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), kit.mat("#b9899f", { roughness: 0.9 }), [0, 0.105, 0], [0.062, 0.02, 0.062]));
  const crack = kit.geo("turnipCrack", () => new THREE.BoxGeometry(0.016, 0.006, 1));
  const dark = kit.mat("#3f3125", { roughness: 1 });
  const lump = kit.geo("turnipLump", () => new THREE.SphereGeometry(1, 7, 5));
  [[0.4, 0.17, 0.1], [1.7, 0.2, 0.09], [2.9, 0.16, 0.12], [4.3, 0.19, 0.08], [5.4, 0.15, 0.1]].forEach(([a, from, length], i) => {
    const r = Math.min(radius - 0.02, from + length / 2 + 0.03);
    const item = mesh(crack, dark, [Math.sin(a) * r, 0.052, Math.cos(a) * r], [1, 1, length]);
    item.rotation.y = a + (i % 2 ? 0.25 : -0.2);
    item.castShadow = false;
    group.add(item);
  });
  for (let i = 0; i < 5; i++) {
    const a = 0.9 + i * 1.25;
    group.add(mesh(lump, kit.mat(i % 2 ? "#85694f" : PALETTE.soil, { roughness: 1 }), [Math.sin(a) * 0.15, 0.052, Math.cos(a) * 0.15], [0.032, 0.022, 0.032]));
  }
}

function bed(kit: Kit, group: THREE.Group, radius: number) {
  const soil = mesh(kit.geo(`turnipBed|${radius}`, () => new THREE.CylinderGeometry(radius, radius + 0.025, 0.05, 18)), kit.mat(PALETTE.soil, { roughness: 1 }), [0, 0.025, 0]);
  group.add(soil);
  const lump = kit.geo("turnipLump", () => new THREE.SphereGeometry(1, 7, 5));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    group.add(mesh(lump, kit.mat(i % 2 ? "#85694f" : PALETTE.soil, { roughness: 1 }), [Math.sin(a) * (radius - 0.03), 0.05, Math.cos(a) * (radius - 0.03)], [0.04, 0.025, 0.04]));
  }
}

/** Ein Blatt: Stiel und breite Spreite, aus dem Blattansatz (0, 0, 0) nach außen geneigt. */
function leaf(kit: Kit, length: number, width: number, lean: number, turn: number, shade: string) {
  const root = new THREE.Group();
  root.rotation.set(0, turn, 0);
  const tilt = new THREE.Group();
  tilt.rotation.x = -lean;
  root.add(tilt);
  const sphere = kit.geo("turnipLeaf", () => new THREE.SphereGeometry(1, 8, 6));
  tilt.add(mesh(sphere, kit.mat("#8fb06c"), [0, length * 0.26, 0], [width * 0.18, length * 0.3, width * 0.18]));
  const blade = mesh(sphere, kit.mat(shade), [0, length * 0.72, -0.01], [width * 0.5, length * 0.34, width * 0.12]);
  blade.rotation.x = 0.22;
  tilt.add(blade);
  const vein = mesh(sphere, kit.mat("#b7cf92"), [0, length * 0.72, -0.01 - width * 0.12], [width * 0.05, length * 0.3, width * 0.02]);
  vein.rotation.x = 0.22;
  tilt.add(vein);
  return root;
}

type Shape = {
  key: string;
  profile: [number, number][];
  from: string;
  to: string;
  /** Höhe, in der die Blätter ansetzen */
  crown: number;
  /** Rille, in der die Schlinge sitzt: etwas unterhalb des Schopfs, dort wo sich der Körper nach oben verjüngt */
  groove: Omit<Groove, "depth">;
  /** Anteil der Knolle unter der Erde (Meter) */
  sink: number;
  leaves: { length: number; width: number; lean: number; turn: number; shade: string }[];
  radius: number;
};

function turnip(kit: Kit, shape: Shape): TurnipRig {
  const group = new THREE.Group();
  group.name = "turnip";
  const profile = smooth(shape.profile);
  // Die Rille ist eine weiche Einschnürung (12 % des Körperhalbmessers), in der die Schlinge sitzt
  const groove: Groove = { ...shape.groove, depth: 0.12 * radiusAt(profile, shape.groove.y) };
  bed(kit, group, shape.radius);
  root(kit, group, shape.radius);
  const bulb = new THREE.Group();
  bulb.position.y = 0.045 - shape.sink;
  bulb.add(mesh(lathe(kit, `turnip|${shape.key}`, profile, shape.from, shape.to, groove), vertex(kit)));
  group.add(bulb);
  const crown = new THREE.Group();
  crown.position.y = shape.crown;
  for (const item of shape.leaves) crown.add(leaf(kit, item.length, item.width, item.lean, item.turn, item.shade));
  bulb.add(crown);
  // Die Schlinge liegt auf dem Grund der Rille (Seildicke 0,1 · Ringradius); sie sinkt und schrumpft mit dem Körper
  const bottom = radiusAt(profile, groove.y) - groove.depth;
  const ring = bottom / 0.9;
  const tie = (bite: number, out: THREE.Vector3) => {
    const left = Math.max(0, 1 - bite);
    const gone = left <= 0.02;
    out.set(0, gone ? 0.07 : 0.045 - shape.sink * left + shape.groove.y * left, 0);
    return gone ? 0.078 : Math.max(0.078, ring * (1 - bite * 0.25));
  };
  // Einzelansicht: die Schlinge am Hals und ein Stück straffes Seil schräg nach außen und oben
  const tether = new THREE.Group();
  tether.name = "tether";
  {
    const start = new THREE.Vector3();
    const radius = tie(0, start);
    start.x += radius;
    tether.add(ropePieces(kit, [start, new THREE.Vector3(start.x + 0.42, start.y + 1.2, 0)]));
    const loop = mesh(kit.geo("tetherLoop", () => new THREE.TorusGeometry(1, 0.1, 6, 24)), kit.mat("#7aa863", { roughness: 0.9 }), [0, start.y, 0], [radius, radius, radius], [Math.PI / 2, 0, 0]);
    loop.castShadow = false;
    tether.add(loop);
  }
  group.add(tether);
  const rig: TurnipRig = {
    group,
    baseRadius: shape.radius + 0.02,
    anchor: new THREE.Vector3(0, 0.05, 0),
    top: 0.045 - shape.sink + shape.crown,
    tie,
    tether,
    eat(amount) {
      const left = Math.max(0, 1 - amount);
      bulb.visible = left > 0.02;
      // Die Rübe wird flacher und schmaler, bis sie weg ist; das Laub sinkt mit und schrumpft ganz (nie größer als zu Beginn).
      const sideways = 1 - amount * 0.25;
      const height = Math.max(0.02, left);
      bulb.scale.set(sideways, height, sideways);
      const shrink = Math.min(1, left * 1.15);
      crown.scale.set(shrink / sideways, shrink / height, shrink / sideways);
      bulb.position.y = 0.045 - shape.sink * left;
    },
  };
  return rig;
}

const green = ["#4a8a55", "#3f7a4c", "#58975f"];
const crownA = (count: number, length: number, width: number) =>
  Array.from({ length: count }, (_, i) => ({
    length: length * (0.85 + (i % 3) * 0.1),
    width,
    lean: 0.45 + (i % 3) * 0.18,
    turn: (i / count) * Math.PI * 2,
    shade: green[i % 3],
  }));

/** A: Runde Rübe, unten cremeweiß, oben rotviolett, sechs große Blätter. */
function round(kit: Kit): TurnipRig {
  return turnip(kit, {
    key: "A",
    profile: [[0, 0], [0.05, 0.01], [0.12, 0.04], [0.18, 0.08], [0.21, 0.12], [0.205, 0.17], [0.18, 0.22], [0.145, 0.265], [0.105, 0.3], [0.065, 0.325], [0.035, 0.342], [0, 0.35]],
    from: "#efdcc8",
    to: "#8a1c5a",
    crown: 0.33,
    groove: { y: 0.2, half: 0.034 },
    sink: 0.05,
    radius: 0.27,
    leaves: crownA(6, 0.32, 0.2),
  });
}

/** B: Hohe, längliche Rübe in kräftigem Rot, vier breite Blätter. */
function tall(kit: Kit): TurnipRig {
  return turnip(kit, {
    key: "B",
    profile: [[0, 0], [0.03, 0.01], [0.09, 0.05], [0.15, 0.13], [0.18, 0.24], [0.175, 0.32], [0.14, 0.385], [0.09, 0.425], [0.04, 0.445], [0, 0.452]],
    from: "#f6dfd2",
    to: "#a3162f",
    crown: 0.43,
    groove: { y: 0.3, half: 0.034 },
    sink: 0.08,
    radius: 0.25,
    leaves: crownA(4, 0.34, 0.26),
  });
}

/** C: Flache, breite Knollenrübe, violett mit hellem Gürtel, acht kleinere Blätter. */
function flatBulb(kit: Kit): TurnipRig {
  return turnip(kit, {
    key: "C",
    profile: [[0, 0], [0.07, 0.01], [0.17, 0.04], [0.24, 0.09], [0.265, 0.14], [0.25, 0.18], [0.2, 0.215], [0.12, 0.24], [0.05, 0.252], [0, 0.256]],
    from: "#efe0e8",
    to: "#5c2a86",
    crown: 0.23,
    groove: { y: 0.17, half: 0.034 },
    sink: 0.04,
    radius: 0.31,
    leaves: crownA(8, 0.27, 0.15),
  });
}

export const turnipAsset: AssetDef<Record<string, never>, TurnipRig> = {
  id: "turnip",
  label: "Riegelrübe",
  defaultVariant: "a",
  reason: "Die runde Rübe mit dem hellen Fuß und den großen Blättern ist auf den ersten Blick eine Rübe (nicht die Karotte), und ihr kräftiges Rotviolett hebt sie vom Sandweg ab.",
  variants: [
    { id: "a", label: "Runde Rübe, rotviolett", note: "Cremeweißer Fuß, rotvioletter Kopf, sechs große Blätter im Erdbeet", build: round },
    { id: "b", label: "Hohe Riegelrübe", note: "Längliche, kräftig rote Rübe mit vier breiten Blättern", build: tall },
    { id: "c", label: "Flache Knollenrübe", note: "Breite violette Knolle mit hellem Gürtel und acht kleinen Blättern", build: flatBulb },
  ],
  demo: {
    params: {},
    ground: "path",
    zoom: 1.25,
    states: [
      { label: "gefressen", apply: (r) => r.eat(1) },
      { label: "angefressen", apply: (r) => r.eat(0.55) },
      { label: "wächst", apply: (r) => r.eat(0) },
    ],
  },
};
