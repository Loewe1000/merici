import * as THREE from "three";
import { PALETTE, mesh, type Kit } from "./kit";
import { BABY_SIZE, BABY_TURN, babyAsset, turnBackToCamera, type BabyRig } from "./baby";
import type { AssetDef } from "./types";

/**
 * Nest: flaches, rundes Schilfnest. Es steht wie Fahne und Stationen am Feldrand auf einem kleinen Steg (`placeAtEdge`),
 * damit Nutrotto im Feld nie im Nest steht; die Jungtiere hüpfen vom Rücken hinein. Ursprung in der Nestmitte am Boden.
 * `nestSlot(i)` sagt, wo das i-te Jungtier im Nest sitzt (Kuschelplätze am Rand, zur Mitte gewandt).
 */
export type NestRig = {
  group: THREE.Group;
  /** Halbmesser samt Steg-Rand, für `placeAtEdge` */
  baseRadius: number;
  /** Zeigt `count` Jungtiere im Nest (nur für Vergleichsansicht und Tests; in der Welt setzt die Animation echte Jungtiere ein) */
  guests: (count: number) => void;
};
export const NEST_RADIUS = 0.37;
/** Maßstab der Jungtiere im Nest */
export const NEST_BABY_SCALE = BABY_SIZE;
/** Höhe, auf der ein Jungtier im Nest sitzt */
export const NEST_SEAT = 0.03;

/** Platz des i-ten Jungtiers (0-basiert): ein Ring um die Mitte, abwechselnd schräg gegenüber; ab dem siebten in der Mitte. */
export function nestSlot(index: number): { x: number; z: number; yaw: number } {
  const [radius, angle] = index < 6 ? ([0.21, ((45 + [0, 180, 120, 300, 60, 240][index]) * Math.PI) / 180] as const) : ([0.05, Math.PI] as const);
  const x = Math.sin(angle) * radius,
    z = Math.cos(angle) * radius;
  return { x, z, yaw: Math.atan2(x, z) };
}

function straw(kit: Kit, group: THREE.Group, count: number, color: string, radius: number) {
  const stick = kit.geo("nestStraw", () => new THREE.CylinderGeometry(0.011, 0.011, 0.2, 5));
  const surface = kit.mat(color);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.3;
    const piece = mesh(stick, surface, [Math.sin(a) * radius, 0.028, Math.cos(a) * radius]);
    piece.rotation.set(Math.PI / 2, 0, -a + (i % 2 ? 0.5 : -0.4));
    piece.castShadow = false;
    group.add(piece);
  }
}

function floor(kit: Kit, group: THREE.Group, outer: string, inner: string) {
  const disc = kit.geo("nestFloor", () => new THREE.CylinderGeometry(0.3, 0.32, 0.03, 20));
  group.add(mesh(disc, kit.mat(outer), [0, 0.015, 0]));
  const cushion = kit.geo("nestCushion", () => new THREE.CylinderGeometry(0.2, 0.22, 0.012, 18));
  group.add(mesh(cushion, kit.mat(inner), [0, 0.034, 0]));
}

function withGuests(group: THREE.Group, kit: Kit, extra: Omit<NestRig, "group" | "guests" | "baseRadius">): NestRig {
  const guests: BabyRig[] = [];
  const rig: NestRig = {
    group,
    baseRadius: NEST_RADIUS,
    ...extra,
    guests(count) {
      guests.forEach((item) => group.remove(item.group));
      guests.length = 0;
      for (let i = 0; i < count; i++) {
        const baby = babyAsset.variants[0].build(kit, { number: i + 1 });
        const slot = nestSlot(i);
        baby.group.position.set(slot.x, NEST_SEAT, slot.z);
        baby.group.rotation.y = turnBackToCamera(slot.yaw, BABY_TURN);
        baby.group.scale.setScalar(NEST_BABY_SCALE);
        baby.marker.removeFromParent();
        baby.setPose({ cuddle: 1, look: 0.25 });
        group.add(baby.group);
        guests.push(baby);
      }
    },
  };
  return rig;
}

/** A: Geflochtener Schilfring mit Strohboden. */
function woven(kit: Kit): NestRig {
  const group = new THREE.Group();
  group.name = "nest";
  floor(kit, group, "#c9a95a", "#e3cd8a");
  const rim = kit.geo("nestA-rim", () => new THREE.TorusGeometry(0.31, 0.06, 8, 24));
  const upper = mesh(rim, kit.mat("#c9a95a"), [0, 0.06, 0], [1, 1, 0.8]);
  upper.rotation.x = Math.PI / 2;
  group.add(upper);
  const braid = mesh(kit.geo("nestA-braid", () => new THREE.TorusGeometry(0.3, 0.042, 7, 24)), kit.mat("#a98a3f"), [0, 0.1, 0], [1, 1, 0.8]);
  braid.rotation.x = Math.PI / 2 + 0.05;
  group.add(braid);
  straw(kit, group, 14, "#e0c477", 0.12);
  // Bänder: helle Schilfblätter quer über den Rand
  const band = kit.geo("nestA-band", () => new THREE.BoxGeometry(0.05, 0.016, 0.16));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const item = mesh(band, kit.mat(i % 2 ? "#e7d28f" : "#b99c4c"), [Math.sin(a) * 0.31, 0.083, Math.cos(a) * 0.31]);
    item.rotation.y = a;
    item.castShadow = false;
    group.add(item);
  }
  return withGuests(group, kit, {});
}

/** B: Zweignest aus gekreuzten Ästen, dunkler, mit Federn. */
function twigs(kit: Kit): NestRig {
  const group = new THREE.Group();
  group.name = "nest";
  floor(kit, group, "#8a6b4a", "#b99a6e");
  const twig = kit.geo("nestB-twig", () => new THREE.CylinderGeometry(0.016, 0.02, 0.5, 5));
  const shades = [PALETTE.woodDark, PALETTE.wood, "#7a5d46"];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = 0.29 + (i % 3) * 0.012;
    const piece = mesh(twig, kit.mat(shades[i % 3]), [Math.sin(a) * r, 0.05 + (i % 4) * 0.018, Math.cos(a) * r]);
    piece.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2 + (i % 2 ? 0.55 : -0.55));
    group.add(piece);
  }
  const feather = kit.geo("nestB-feather", () => new THREE.SphereGeometry(1, 8, 6));
  for (const [x, z, t] of [[0.26, 0.2, 0.4], [-0.3, 0.05, 2.2], [0.05, -0.32, 4.4]] as const) {
    const item = mesh(feather, kit.mat("#f6efe0"), [x, 0.11, z], [0.02, 0.012, 0.08]);
    item.rotation.set(-0.3, t, 0.2);
    group.add(item);
  }
  return withGuests(group, kit, {});
}

/** C: Mooskissen mit Gänseblümchen, weich und grün. */
function moss(kit: Kit): NestRig {
  const group = new THREE.Group();
  group.name = "nest";
  floor(kit, group, "#9bb785", "#d8e3c4");
  const ring = mesh(kit.geo("nestC-ring", () => new THREE.TorusGeometry(0.3, 0.075, 8, 24)), kit.mat(PALETTE.moss), [0, 0.07, 0], [1, 1, 0.85]);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  const lump = kit.geo("nestC-lump", () => new THREE.SphereGeometry(1, 8, 6));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    group.add(mesh(lump, kit.mat(i % 2 ? "#8fb078" : "#6f8f5c"), [Math.sin(a) * 0.3, 0.125, Math.cos(a) * 0.3], [0.07, 0.04, 0.07]));
  }
  const petal = kit.geo("nestC-petal", () => new THREE.SphereGeometry(1, 6, 4));
  for (const [a, h] of [[0.6, 0], [2.4, 1], [4.1, 2]] as const) {
    const x = Math.sin(a) * 0.3,
      z = Math.cos(a) * 0.3;
    for (let i = 0; i < 5; i++) {
      const b = (i / 5) * Math.PI * 2;
      const part = mesh(petal, kit.mat(h === 1 ? PALETTE.tulip : PALETTE.paper), [x + Math.sin(b) * 0.032, 0.17, z + Math.cos(b) * 0.032], [0.016, 0.008, 0.026]);
      part.rotation.y = b;
      group.add(part);
    }
    group.add(mesh(petal, kit.mat(PALETTE.gold), [x, 0.172, z], [0.016, 0.012, 0.016]));
  }
  return withGuests(group, kit, {});
}

export const nestAsset: AssetDef<Record<string, never>, NestRig> = {
  id: "nest",
  label: "Nest",
  defaultVariant: "a",
  reason: "Der geflochtene Schilfring passt zum Schilf der Brücken und zu Nutrias Lebensraum; er ist flach, hell und aus der Standardkamera sofort als Nest zu erkennen.",
  variants: [
    { id: "a", label: "Geflochtener Schilfring", note: "Flacher runder Ring aus geflochtenem Schilf mit Strohboden", build: woven },
    { id: "b", label: "Zweignest", note: "Gekreuzte Äste um einen Lehmboden, mit Federn", build: twigs },
    { id: "c", label: "Mooskissen", note: "Weicher Ring aus Moos mit Gänseblümchen", build: moss },
  ],
  demo: {
    params: {},
    ground: "path",
    zoom: 1.25,
    states: [
      { label: "leer", apply: (r) => r.guests(0) },
      { label: "zwei Jungtiere", apply: (r) => r.guests(2) },
      { label: "sechs Jungtiere", apply: (r) => r.guests(6) },
    ],
  },
};
