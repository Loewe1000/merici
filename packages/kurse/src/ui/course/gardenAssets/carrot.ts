import * as THREE from "three";
import { FARBE } from "../welt/farben";
import { GROUND, PALETTE, gradient, mesh, type Kit } from "./kit";
import type { AssetDef } from "./types";

/**
 * Karotte zum Einsammeln. Sie steckt fast ganz im Boden: Oben schauen nur die Blätter und die Schulter der orangefarbenen
 * Wurzel heraus; Nutrotto zieht an den Blättern, bis die ganze Karotte herausploppt (Animation in NutrottoAnimation, aus dem
 * eigenen Feld, siehe docs/NUTRIA_MECHANIKEN.md; wird sie weiter von vorn gesammelt, fliegt sie genauso in seine Pfoten).
 *
 * Schnittstelle zur Animation (`userData` der Gruppe):
 *  - `grip`   Höhe des Blattansatzes in Gruppenkoordinaten; an dieser Stelle greifen die Pfoten
 *  - `crumbs` Funktion (0 bis 1): Erdbrocken fliegen aus dem Loch
 *  - `crown`  Gruppe `carrot-crown` mit allen Blättern; die Animation faltet sie beim Greifen in x/z zusammen (die Pfoten
 *             fassen das Blätterbündel, es ragt dann nicht mehr weit nach außen)
 * Das Kind `carrot-shadow` (Kontaktschatten) wird ausgeblendet, sobald die Karotte gezogen wird; das Erdloch (`hole`) bleibt
 * als eigener Gegenstand am Boden zurück. Ursprung der Gruppe: y = 0 (Welt), Boden bei `GROUND`.
 */
export type CarrotRig = { group: THREE.Group; hole: THREE.Group };

/** Länge der Wurzel; die Schulter schaut `SHOULDER` über den Boden. */
const ROOT = 0.34;
const SHOULDER = 0.075;

function lathe(kit: Kit, key: string, profile: [number, number][], from: string, to: string) {
  return kit.geo(key, () => {
    const g = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 12);
    g.computeVertexNormals();
    return gradient(g, from, to);
  });
}
const vertex = (kit: Kit) => kit.mat("#ffffff", { vertexColors: true });

function shadowDisc(kit: Kit, radius: number) {
  const shadow = mesh(
    kit.geo(`carrotShadow|${radius}`, () => new THREE.CircleGeometry(radius, 22)),
    // Aus Blickrichtungen, in denen der echte Schatten hinter der Möhre liegt, bleibt nur dieser Kontaktschatten sichtbar.
    kit.mat(PALETTE.earth, { transparent: true, opacity: 0.4, depthWrite: false }),
    [0, GROUND, 0],
  );
  shadow.name = "carrot-shadow";
  shadow.rotation.x = -Math.PI / 2;
  shadow.castShadow = false;
  return shadow;
}

/** Staubwölkchen beim Plattgetreten-Werden; die Animation blendet es kurz ein (Gruppe „carrot-puff“). */
function puffOf(kit: Kit) {
  const puff = new THREE.Group();
  puff.name = "carrot-puff";
  puff.position.y = GROUND + 0.04;
  puff.visible = false;
  const ball = kit.geo("carrotPuff", () => new THREE.SphereGeometry(0.05, 8, 6));
  const surface = kit.mat(PALETTE.paper);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const part = mesh(ball, surface, [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13]);
    part.castShadow = false;
    puff.add(part);
  }
  return puff;
}

/**
 * Das Erdloch, aus dem die Karotte gezogen wird: ein flacher dunkler Fleck mit Erdkrümeln, ganz flach (Nutrottos Sohlen liegen
 * auf dem Feld). Der Fleck ist von Anfang an da und bleibt, wenn die Karotte weg ist; dazu die Erdbrocken beim Herausziehen.
 */
function holeOf(kit: Kit, radius: number) {
  const hole = new THREE.Group();
  hole.name = "carrot-hole";
  const patch = mesh(kit.geo(`carrotHole|${radius}`, () => new THREE.CircleGeometry(radius, 18)), kit.mat("#7c5535", { roughness: 1 }), [0, GROUND + 0.003, 0]);
  patch.rotation.x = -Math.PI / 2;
  patch.castShadow = false;
  hole.add(patch);
  const lump = kit.geo("carrotLump", () => new THREE.SphereGeometry(1, 7, 5));
  const soil = kit.mat(PALETTE.soil, { roughness: 1 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const item = mesh(lump, soil, [Math.sin(a) * radius * 0.98, GROUND + 0.002, Math.cos(a) * radius * 0.98], [0.04, 0.008, 0.04]);
    item.castShadow = false;
    hole.add(item);
  }
  const spray = new THREE.Group();
  spray.userData.flying = true;
  spray.visible = false;
  const crumb = kit.geo("carrotCrumb", () => new THREE.SphereGeometry(0.026, 7, 5));
  for (let i = 0; i < 7; i++) {
    const item = mesh(crumb, soil);
    item.castShadow = false;
    spray.add(item);
  }
  hole.add(spray);
  const crumbs = (amount: number) => {
    spray.visible = amount > 0.001 && amount < 0.999;
    spray.children.forEach((item, i) => {
      const a = (i / 7) * Math.PI * 2 + 0.7;
      const reach = 0.1 + amount * (0.18 + (i % 3) * 0.05);
      item.position.set(Math.sin(a) * reach, GROUND + 0.03 + Math.sin(Math.PI * amount) * (0.14 + (i % 3) * 0.05), Math.cos(a) * reach);
    });
  };
  return { hole, crumbs };
}

/** Ein Blatt: dünner Stiel mit Fiederblättchen, aus dem Ansatz (0, GROUND + SHOULDER, 0) nach außen geneigt. */
function leaf(kit: Kit, length: number, lean: number, turn: number, shade: string, pairs = 3) {
  const root = new THREE.Group();
  root.rotation.y = turn;
  const tilt = new THREE.Group();
  tilt.rotation.x = -lean;
  root.add(tilt);
  const stalk = kit.geo(`carrotStalk|${length.toFixed(2)}`, () => new THREE.CylinderGeometry(0.006, 0.011, length, 5));
  const surface = kit.mat(shade);
  tilt.add(mesh(stalk, kit.mat(FARBE.laubHell), [0, length / 2, 0]));
  const blade = kit.geo("carrotLeaflet", () => new THREE.SphereGeometry(1, 7, 5));
  for (let i = 0; i < pairs; i++) {
    const y = length * (0.38 + (i / pairs) * 0.5);
    const size = 0.065 - i * 0.006;
    for (const side of [-1, 1])
      tilt.add(mesh(blade, surface, [side * size * 0.8, y, 0], [size, 0.01, size * 0.55], [0, side * 0.5, side * 0.55]));
  }
  tilt.add(mesh(blade, surface, [0, length + 0.015, 0], [0.028, 0.045, 0.01]));
  return root;
}
const shades = ["#4fa94e", "#3f9447", "#6cc25a", "#358442"];

function crown(group: THREE.Group, kit: Kit, count: number, length: number, spread: number) {
  const base = new THREE.Group();
  base.name = "carrot-crown";
  base.position.y = GROUND + SHOULDER * 0.6;
  for (let i = 0; i < count; i++)
    base.add(leaf(kit, length * (0.82 + (i % 3) * 0.1), spread + (i % 3) * 0.12, (i / count) * Math.PI * 2 + 0.3, shades[i % 4]));
  group.add(base);
}

function finish(group: THREE.Group, hole: { hole: THREE.Group; crumbs: (amount: number) => void }): CarrotRig {
  group.userData.grip = GROUND + SHOULDER + 0.04;
  group.userData.crumbs = hole.crumbs;
  group.userData.crown = group.getObjectByName("carrot-crown");
  return { group, hole: hole.hole };
}

/** A: Glatte Möhre mit Farbverlauf: die orange Schulter im Boden, sieben Blätter wie ein Fächer. */
function smooth(kit: Kit): CarrotRig {
  const group = new THREE.Group();
  group.add(mesh(
    lathe(kit, "carrotA-root", [[0, 0], [0.014, 0.012], [0.04, 0.1], [0.07, 0.2], [0.108, 0.27], [0.112, 0.305], [0.08, 0.332], [0, 0.34]], "#d9651f", "#ff9a3c"),
    vertex(kit),
    [0, GROUND + SHOULDER - ROOT, 0],
  ));
  crown(group, kit, 7, 0.36, 0.42);
  group.add(shadowDisc(kit, 0.21), puffOf(kit));
  return finish(group, holeOf(kit, 0.125));
}

/** B: Schlanke Möhre mit Rillen an der Schulter und straff aufrechten Blättern. */
function ridged(kit: Kit): CarrotRig {
  const group = new THREE.Group();
  group.add(mesh(
    lathe(kit, "carrotB-root", [[0, 0], [0.01, 0.01], [0.03, 0.1], [0.055, 0.2], [0.075, 0.29], [0.075, 0.325], [0.042, 0.343], [0, 0.35]], "#d9651f", "#fb9238"),
    vertex(kit),
    [0, GROUND + SHOULDER - ROOT - 0.01, 0],
  ));
  const groove = kit.mat("#c4602b");
  for (const r of [0.082, 0.066]) {
    const ring = mesh(kit.geo(`carrotB-ring|${r}`, () => new THREE.TorusGeometry(r, 0.006, 4, 14)), groove, [0, GROUND + (r > 0.07 ? 0.004 : 0.016), 0]);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = false;
    group.add(ring);
  }
  crown(group, kit, 5, 0.4, 0.2);
  group.add(shadowDisc(kit, 0.19), puffOf(kit));
  return finish(group, holeOf(kit, 0.115));
}

/** C: Dicke Möhre mit dichtem Blattbusch: neun Blätter in zwei Grüntönen. */
function bushy(kit: Kit): CarrotRig {
  const group = new THREE.Group();
  group.add(mesh(
    lathe(kit, "carrotC-root", [[0, 0], [0.016, 0.014], [0.045, 0.1], [0.078, 0.2], [0.1, 0.29], [0.1, 0.33], [0.062, 0.348], [0, 0.352]], "#dd6f22", "#ffa23f"),
    vertex(kit),
    [0, GROUND + SHOULDER - ROOT - 0.012, 0],
  ));
  crown(group, kit, 9, 0.33, 0.5);
  group.add(shadowDisc(kit, 0.24), puffOf(kit));
  return finish(group, holeOf(kit, 0.14));
}

export const carrotAsset: AssetDef<Record<string, never>, CarrotRig> = {
  id: "carrot",
  label: "Karotte",
  defaultVariant: "a",
  reason: "Die glatte Wurzel mit dem orangefarbenen Rand im Boden und dem Blätterfächer ist eindeutig eine Karotte, die man an den Blättern herausziehen muss; sieben Blätter bleiben aus der Standardkamera und aus Nutrottos Sicht gut zu sehen.",
  variants: [
    { id: "a", label: "Glatte Möhre, Blätterfächer", note: "Fast ganz im Boden: orange Schulter, sieben Blätter wie ein Fächer", build: smooth },
    { id: "b", label: "Schlanke Möhre mit Rillen", note: "Dünnere Wurzel mit Rillen an der Schulter, fünf straff aufrechte Blätter", build: ridged },
    { id: "c", label: "Dicke Möhre, Blattbusch", note: "Dicke Wurzel, neun Blätter in zwei Grüntönen", build: bushy },
  ],
  demo: {
    params: {},
    ground: "path",
    states: [
      { label: "Erdloch bleibt", apply: (r) => { r.group.visible = false; } },
      {
        label: "wird gezogen",
        apply: (r) => {
          r.group.position.y = 0.3;
          r.group.rotation.x = -0.4;
          r.group.getObjectByName("carrot-shadow")?.removeFromParent();
          (r.group.userData.crumbs as (a: number) => void)(0.45);
        },
      },
      { label: "steckt im Boden", apply: () => {} },
    ],
  },
};
