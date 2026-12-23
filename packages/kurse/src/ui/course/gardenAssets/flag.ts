import * as THREE from "three";
import { PALETTE, createCloth, mesh, post, type Kit } from "./kit";
import type { AssetDef } from "./types";

/** Zielfahne: Ring um das Zielfeld und ein Mast an der hinteren Ecke, damit Nutrotto im Ziel nicht verdeckt wird. */
export type FlagRig = {
  group: THREE.Group;
  /** Mast mit Tuch: wird in die Feldecke gestellt (`mountInCorner`), der Ring bleibt in der Feldmitte */
  mount: THREE.Group;
  /** Halbmesser des Fußes am Mast (so weit steht der Mast vom Feldrand ab) */
  baseRadius: number;
  /** Tücher, die `WorldWind` flattern lässt */
  cloths: THREE.BufferGeometry[];
  update: (success: boolean, time: number, reduced: boolean) => void;
};

const MAST: [number, number] = [0, 0];

function goalRing(kit: Kit, group: THREE.Group, tube: number, color: string) {
  const surface = kit.own(color, { emissive: "#936323", emissiveIntensity: 0.12 });
  const ring = mesh(kit.geo(`ring|${tube}`, () => new THREE.TorusGeometry(0.33, tube, 6, 32)), surface, [0, 0.004, 0], [1, 1, 0.45]);
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = false;
  group.add(ring);
  return { surface, ring };
}

function finish(
  group: THREE.Group,
  mount: THREE.Group,
  baseRadius: number,
  ring: { surface: THREE.MeshStandardMaterial; ring: THREE.Mesh },
  cloths: THREE.BufferGeometry[],
  sway?: (time: number, reduced: boolean) => void,
): FlagRig {
  return {
    group,
    mount,
    baseRadius,
    cloths,
    update(success, time, reduced) {
      // Erfolg: Der Ring leuchtet und atmet flach in der Ebene; seine Höhe bleibt, damit er nicht mitwippt.
      const glow = success && !reduced ? Math.sin(time * 4) : 0;
      ring.surface.emissiveIntensity = success ? 0.6 + glow * 0.15 : 0.12;
      const pulse = 1 + glow * 0.04;
      ring.ring.scale.set(pulse, pulse, 0.45);
      sway?.(time, reduced);
    },
  };
}

/** A: Wimpel am Holzmast mit goldenem Knauf auf einem runden Steinfuß. */
function pennant(kit: Kit): FlagRig {
  const group = new THREE.Group();
  const mount = new THREE.Group();
  group.add(mount);
  const ring = goalRing(kit, group, 0.033, PALETTE.gold);
  const [x, z] = MAST;
  const footA = mesh(kit.geo("flagA-foot", () => new THREE.CylinderGeometry(0.085, 0.11, 0.07, 14)), kit.mat(PALETTE.stone), [x, 0.035, z]);
  footA.userData.edgeOnly = true;
  mount.add(footA);
  mount.add(mesh(post(kit, 0.026, 1.6), kit.mat(PALETTE.woodLight), [x, 0.83, z]));
  mount.add(mesh(kit.geo("flagA-knob", () => new THREE.SphereGeometry(0.055, 12, 8)), kit.mat(PALETTE.gold, { emissive: "#936323", emissiveIntensity: 0.1 }), [x, 1.65, z]));
  const cloth = createCloth(0.78, 0.44, "pennant");
  const flag = mesh(cloth, kit.mat("#f0553a", { side: THREE.DoubleSide, emissive: "#c03a22", emissiveIntensity: 0.45 }), [x, 1.52, z]);
  flag.name = "flag-cloth";
  flag.rotation.y = -0.35;
  mount.add(flag);
  return finish(group, mount, 0.11, ring, [cloth]);
}

/** B: Hängendes Banner mit Nutrotto-Zeichen an einem Querholz. */
function banner(kit: Kit): FlagRig {
  const group = new THREE.Group();
  const mount = new THREE.Group();
  group.add(mount);
  const ring = goalRing(kit, group, 0.03, PALETTE.gold);
  const [x, z] = MAST;
  const footB = mesh(kit.geo("flagB-foot", () => new THREE.CylinderGeometry(0.095, 0.115, 0.07, 6)), kit.mat(PALETTE.stoneDark), [x, 0.035, z]);
  footB.userData.edgeOnly = true;
  mount.add(footB);
  mount.add(mesh(post(kit, 0.028, 1.5), kit.mat(PALETTE.wood), [x, 0.78, z]));
  const bar = mesh(post(kit, 0.02, 0.7), kit.mat(PALETTE.woodLight), [x + 0.26, 1.46, z]);
  bar.rotation.z = Math.PI / 2;
  mount.add(bar);
  for (const dx of [-0.09, 0.61])
    mount.add(mesh(kit.geo("flagB-bead", () => new THREE.SphereGeometry(0.04, 10, 8)), kit.mat(PALETTE.gold), [x + dx, 1.46, z]));
  // Das Banner hängt an der Stange; es schwingt um die Aufhängung.
  const hanger = new THREE.Group();
  hanger.position.set(x + 0.28, 1.45, z);
  hanger.scale.setScalar(1.55);
  const shape = (w: number, h: number, tip: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, -h);
    s.quadraticCurveTo(w / 2, -h - tip * 0.35, 0, -h - tip);
    s.quadraticCurveTo(-w / 2, -h - tip * 0.35, -w / 2, -h);
    s.closePath();
    return s;
  };
  const cream = new THREE.ExtrudeGeometry(shape(0.3, 0.34, 0.1), { depth: 0.012, bevelEnabled: false, curveSegments: 5 });
  const edge = new THREE.ExtrudeGeometry(shape(0.34, 0.37, 0.12), { depth: 0.012, bevelEnabled: false, curveSegments: 5 });
  const cardGeo = kit.geo("flagB-card", () => cream);
  const edgeGeo = kit.geo("flagB-edge", () => edge);
  hanger.add(mesh(edgeGeo, kit.mat(PALETTE.accent), [0, 0.01, -0.012]));
  hanger.add(mesh(cardGeo, kit.mat(PALETTE.cream), [0, 0, 0.002]));
  // Nutrotto-Zeichen (Kopf, Ohren, Schnauze, blaues Halstuch), vorn und hinten aufgemalt.
  const emblem = kit.picture("nutrotto-emblem", 128, 128, (c) => {
    const blob = (x: number, y: number, rx: number, ry: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    };
    blob(34, 38, 15, 17, PALETTE.furDark);
    blob(94, 38, 15, 17, PALETTE.furDark);
    blob(34, 40, 8, 10, PALETTE.muzzle);
    blob(94, 40, 8, 10, PALETTE.muzzle);
    blob(64, 62, 40, 36, PALETTE.fur);
    blob(48, 82, 18, 13, PALETTE.muzzle);
    blob(80, 82, 18, 13, PALETTE.muzzle);
    blob(64, 72, 7, 5, PALETTE.black);
    blob(46, 58, 5, 6, "#fffaf0");
    blob(82, 58, 5, 6, "#fffaf0");
    blob(47, 59, 3, 4, PALETTE.black);
    blob(81, 59, 3, 4, PALETTE.black);
    c.fillStyle = PALETTE.accent;
    c.beginPath();
    c.moveTo(18, 104);
    c.quadraticCurveTo(64, 126, 110, 104);
    c.lineTo(106, 120);
    c.quadraticCurveTo(64, 138, 22, 120);
    c.closePath();
    c.fill();
  });
  if (emblem) {
    const plane = kit.geo("flagB-emblem", () => new THREE.PlaneGeometry(0.2, 0.2));
    for (const side of [1, -1]) {
      const picture = mesh(plane, emblem, [0, -0.15, side * 0.0155], [1, 1, 1], [0, side === 1 ? 0 : Math.PI, 0]);
      picture.castShadow = false;
      picture.receiveShadow = false;
      hanger.add(picture);
    }
  }
  mount.add(hanger);
  return finish(group, mount, 0.115, ring, [], (time, reduced) => {
    hanger.rotation.z = reduced ? 0 : Math.sin(time * 1.4) * 0.05;
    hanger.rotation.x = reduced ? 0 : Math.sin(time * 1.1 + 1) * 0.03;
  });
}

/** C: Schwalbenschwanz-Fahne auf einem kleinen Hügel mit Blumen. */
function hill(kit: Kit): FlagRig {
  const group = new THREE.Group();
  const mount = new THREE.Group();
  group.add(mount);
  const ring = goalRing(kit, group, 0.03, PALETTE.gold);
  const [x, z] = MAST;
  const sphere = kit.geo("flagC-sphere", () => new THREE.SphereGeometry(1, 14, 9));
  const mound = mesh(sphere, kit.mat(PALETTE.moss), [x, -0.02, z], [0.24, 0.17, 0.24]);
  mound.userData.edgeOnly = true;
  mount.add(mound);
  mount.add(mesh(post(kit, 0.022, 1.55), kit.mat(PALETTE.paper), [x, 0.8, z]));
  mount.add(mesh(sphere, kit.mat(PALETTE.paper), [x, 1.6, z], [0.04, 0.04, 0.04]));
  const cloth = createCloth(0.82, 0.5, "swallow");
  const flag = mesh(cloth, kit.mat("#f0553a", { side: THREE.DoubleSide, emissive: "#c03a22", emissiveIntensity: 0.45 }), [x, 1.52, z]);
  flag.name = "flag-cloth";
  flag.rotation.y = -0.35;
  mount.add(flag);
  const blooms = [PALETTE.gold, PALETTE.tulip, PALETTE.paper, PALETTE.lilac, PALETTE.gold];
  blooms.forEach((color, i) => {
    const angle = 0.7 + i * 1.05;
    const fx = x + Math.cos(angle) * 0.24,
      fz = z + Math.sin(angle) * 0.24;
    const stem = mesh(post(kit, 0.007, 0.13, 4), kit.mat(PALETTE.leaf), [fx, 0.065, fz]);
    const bloom = mesh(sphere, kit.mat(color), [fx, 0.15, fz], [0.035, 0.03, 0.035]);
    stem.userData.edgeOnly = bloom.userData.edgeOnly = true;
    mount.add(stem, bloom);
  });
  return finish(group, mount, 0.26, ring, [cloth]);
}

export const flagAsset: AssetDef<Record<string, never>, FlagRig> = {
  id: "flag",
  label: "Zielfahne",
  defaultVariant: "a",
  reason:
    "Der Wimpel am Holzmast ist die ruhigste Silhouette: dünner Mast, kleines Tuch, nichts, was Nutrotto im Ziel verdeckt, und das Blau der Schultertuch-Farbe.",
  variants: [
    { id: "a", label: "Wimpel am Holzmast", note: "Roter Wimpel, Holzmast mit goldenem Knauf, runder Steinfuß", build: pennant },
    { id: "b", label: "Banner mit Nutrotto-Zeichen", note: "Hängendes cremefarbenes Banner mit Nutrotto-Kopf an einem Querholz", build: banner },
    { id: "c", label: "Fahne auf dem Hügel", note: "Blaue Schwalbenschwanz-Fahne auf einem Mooshügel mit Blumen", build: hill },
  ],
  demo: {
    params: {},
    ground: "path",
    states: [
      { label: "Ziel", apply: (r) => r.update(false, 1.3, false) },
      { label: "erreicht", apply: (r) => r.update(true, 1.3, false) },
    ],
  },
};
