import * as THREE from "three";
import { GROUND, PALETTE, mesh, post, rbox, type Kit } from "./kit";
import { WASSER } from "./gartenBoden";
import type { AssetDef } from "./types";

/**
 * Schilfstelle und Schilfbrücke an einem Brückenplatz (Wasserfeld). Lokal führt die Querung entlang z, die Welt dreht sie.
 * Zuerst ist es eine Schilfstelle: Schilfgürtel an beiden Seiten und an jedem Ufer zwei Schilfgarben, die zum Bauen gezogen
 * werden. Beim Bauen beugt sich Nutrotto zum Ufer, beißt Halme ab, trägt Bündel im Maul und legt sie nacheinander aufs Wasser, dann flicht er sie zur Matte; die
 * Seitenschilf-Gruppen bleiben stehen. Die Brücke ist flach (Oberseite bündig mit dem Wegfeld, Ursprung = Wegoberkante).
 */
export type ReedBridgeRig = {
  group: THREE.Group;
  deck: THREE.Group;
  /** die Schilfgarben am Ufer, solange nicht gebaut (das Seitenschilf bleibt immer stehen) */
  guide: THREE.Group;
  /** Schilf an den Seiten für den Wind (`WorldWind`) */
  reeds: THREE.Group[];
  /** Stand des Bauens, 0 = Schilfstelle, 1 = fertige Brücke; `near` = −1 oder 1: auf dieser Seite (z) steht Nutrotto */
  setProgress: (amount: number, near?: -1 | 1) => void;
  progress: number;
  update: (built: boolean, blend: number) => void;
  /**
   * Die Brücke sinkt, nachdem Nutrotto sie verlassen hat (`seconds` seit dem Beginn; `undefined` = normaler Zustand).
   * Bis `SINK_SECONDS` neigt sich die Matte und taucht unter, dazu blubbert es dezent; danach treiben ein paar Halme
   * auf dem Wasser und verschwinden bis `SINK_TOTAL`, und die Garben der Schilfstelle wachsen nach.
   */
  setSink: (seconds: number | undefined) => void;
};
/** Sekunden, bis die Matte unter Wasser ist; danach treiben nur noch Halme, bis SINK_TOTAL. */
export const SINK_SECONDS = 1.2;
export const SINK_TOTAL = 2.6;
const smooth = (p: number, a: number, b: number) => {
  const t = THREE.MathUtils.clamp((p - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Bauablauf (Anteil am Bau): drei Runden à CYCLE_LENGTH ab CYCLE_START, danach flechten, heben, Randteile */
const CYCLES = 3;
const CYCLE_START = 0.03;
const CYCLE_LENGTH = 0.22;
const LOW = WASSER - GROUND; // Wasseroberfläche relativ zur Wegoberkante

/** Eine Schilfgruppe (mehrere Halme, davon zwei mit braunem Kolben). Ursprung am Fuß. */
function clump(kit: Kit, count: number, height: number, spread: number, lean: number, seed: number, sway = true) {
  const group = new THREE.Group();
  if (sway) group.name = "reed";
  const stemMat = [kit.mat("#6fae4a"), kit.mat("#86c05a"), kit.mat("#5c9a45")];
  for (let i = 0; i < count; i++) {
    const h = height * (0.78 + ((i * 7 + seed) % 5) * 0.07);
    const a = (i / count) * Math.PI * 2 + seed;
    const stem = new THREE.Group();
    stem.position.set(Math.sin(a) * spread, 0, Math.cos(a) * spread);
    stem.rotation.set(Math.cos(a) * lean, 0, -Math.sin(a) * lean);
    stem.add(mesh(kit.geo(`reedStem|${h.toFixed(2)}`, () => new THREE.CylinderGeometry(0.009, 0.017, h, 5)), stemMat[i % 3], [0, h / 2, 0]));
    if (i % 3 === 0)
      stem.add(mesh(kit.geo("reedCob", () => new THREE.CylinderGeometry(0.026, 0.026, 0.12, 6)), kit.mat(PALETTE.wood), [0, h + 0.04, 0]));
    group.add(stem);
  }
  return group;
}

/** Schilfgarbe (am Ufer): oben zusammengebunden, unten gespreizt. Ursprung am Fuß. */
function sheaf(kit: Kit, seed: number) {
  const group = new THREE.Group();
  group.name = "sheaf";
  const stem = kit.geo("sheafStem", () => new THREE.CylinderGeometry(0.01, 0.02, 0.5, 5));
  const shade = [kit.mat("#a3c85c"), kit.mat("#83b34f"), kit.mat("#bcd46c")];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed;
    const blade = new THREE.Group();
    blade.position.set(Math.sin(a) * 0.045, 0, Math.cos(a) * 0.045);
    blade.rotation.set(Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16);
    blade.add(mesh(stem, shade[i % 3], [0, 0.25, 0]));
    group.add(blade);
  }
  const tie = mesh(kit.geo("sheafTie", () => new THREE.TorusGeometry(0.052, 0.014, 5, 12)), kit.mat(PALETTE.cream), [0, 0.2, 0]);
  tie.rotation.x = Math.PI / 2;
  tie.name = "sheaf-tie";
  group.add(tie);
  return group;
}

type Piece = { item: THREE.Object3D; position: THREE.Vector3; scale: THREE.Vector3; rotation: number; kind: "cross" | "base" | "weave" | "side"; key: number };

/**
 * Ruhiges Bauen (`amount` 0 bis 1): Nutrotto schneidet am Ufer ein paar Halme ab (sie werden kürzer und verschwinden), legt
 * die Bündel eins nach dem anderen vor sich aufs Wasser (sie schwimmen und reihen sich auf) und flicht sie dann zu einer
 * flachen Matte; zuletzt heben sich Matte und Randteile auf Wegniveau. Nichts fliegt oder spritzt.
 */
function makeRig(kit: Kit, buildDeck: (deck: THREE.Group) => void): ReedBridgeRig {
  const group = new THREE.Group();
  group.name = "reed-bridge";
  const deck = new THREE.Group();
  deck.name = "reed-deck";
  buildDeck(deck);
  group.add(deck);
  const pieces: Piece[] = deck.children.map((item) => {
    const x = item.position.x,
      z = item.position.z;
    const kind: Piece["kind"] = item.name === "reed-base" ? "base" : Math.abs(x) > 0.26 ? "side" : Math.abs(z) < 0.01 ? "weave" : "cross";
    return { item, position: item.position.clone(), scale: item.scale.clone(), rotation: item.rotation.y, kind, key: kind === "weave" ? (x + 0.45) / 0.9 : kind === "side" ? (z + 0.5) / 1 : z };
  });
  // Schilfstelle: Seitenschilf (wiegt im Wind, bleibt auch neben der Brücke) und je Ufer zwei Garben zum Schneiden
  const guide = new THREE.Group();
  guide.name = "reed-site";
  const reeds: THREE.Group[] = [];
  for (const side of [-1, 1])
    [-0.3, 0, 0.3].forEach((z, i) => {
      const item = clump(kit, 6, 0.52, 0.045, 0.1, i + (side > 0 ? 3 : 0));
      item.position.set(side * 0.5, LOW, z);
      item.rotation.z = -side * 0.06;
      group.add(item);
      reeds.push(item);
    });
  const sheaves: { item: THREE.Group; end: -1 | 1 }[] = [];
  for (const end of [-1, 1] as const)
    for (const side of [-1, 1]) {
      const item = sheaf(kit, side + end);
      item.position.set(side * 0.16, LOW, end * 0.38);
      guide.add(item);
      sheaves.push({ item, end });
    }
  group.add(guide);
  // Sinken: ein paar Halme, die nach dem Untertauchen kurz auf dem Wasser treiben, und kleine Luftblasen
  const drift = new THREE.Group();
  drift.name = "reed-drift";
  drift.visible = false;
  group.add(drift);
  const halms = Array.from({ length: 7 }, (_, i) => {
    const item = mesh(kit.geo("reedDrift", () => new THREE.CylinderGeometry(0.011, 0.014, 0.3, 5)), kit.mat(straw[i % 2]), [0, 0, 0]);
    item.rotation.set(0, 0, Math.PI / 2);
    const holder = new THREE.Group();
    holder.add(item);
    const angle = i * 2.4;
    const start = new THREE.Vector3(Math.sin(angle) * 0.3, LOW + 0.006, Math.cos(angle * 1.3) * 0.38);
    holder.position.copy(start);
    holder.rotation.y = angle * 1.7;
    drift.add(holder);
    return { holder, start, appear: 0.35 + i * 0.09, spin: (i % 2 ? 1 : -1) * (0.2 + 0.05 * i), away: new THREE.Vector3(Math.sin(angle) * 0.07, 0, Math.cos(angle) * 0.07) };
  });
  const bubbleMat = kit.mat("#eaf4f8", { transparent: true, opacity: 0.8, roughness: 0.2 });
  const bubbles = Array.from({ length: 5 }, (_, i) => {
    const item = mesh(kit.geo("reedBubble", () => new THREE.SphereGeometry(0.02, 8, 6)), bubbleMat, [0, 0, 0]);
    item.visible = false;
    drift.add(item);
    return { item, x: ((i * 37) % 11) / 11 - 0.45, z: ((i * 53) % 13) / 13 - 0.5, at: 0.12 + i * 0.22, size: 0.7 + (i % 3) * 0.25 };
  });
  const rig: ReedBridgeRig = {
    group,
    deck,
    guide,
    reeds,
    progress: 0,
    setProgress(amount, near = -1) {
      rig.progress = amount;
      // Ufer: an der nahen Seite werden die Garben Halm für Halm abgeschnitten (Halme werden kürzer, dann fort); die ferne
      // Seite verschwindet, wenn die Matte sie erreicht.
      // Drei Runden (siehe NutrottoAnimation): je Runde erst Halme abbeißen (Anfang), dann Bündel tragen, dann auf dem Wasser ablegen.
      let cut = 0;
      for (let c = 0; c < CYCLES; c++) cut += smooth(amount, CYCLE_START + c * CYCLE_LENGTH + 0.02, CYCLE_START + c * CYCLE_LENGTH + 0.09) / CYCLES;
      for (const { item, end } of sheaves) {
        const mine = end === near;
        item.visible = mine ? cut < 0.999 : amount < 0.9;
        item.scale.setScalar(mine ? 1 : 1 - smooth(amount, 0.7, 0.9));
        if (mine) {
          const blades = item.children.filter((c) => c.name !== "sheaf-tie");
          item.children.forEach((child, i) => {
            const k = THREE.MathUtils.clamp(cut * 8.5 - i * 1.1, 0, 1);
            child.scale.y = Math.max(0.001, 1 - k);
            child.visible = k < 0.999 && !(blades.length === 0);
          });
        }
      }
      // Matte: Teile werden nacheinander aufgelegt (schwimmen), dann geflochten und auf Wegniveau gehoben
      const lift = smooth(amount, 0.8, 0.95);
      pieces.forEach((piece, index) => {
        const order = piece.kind === "cross" ? (piece.key * near + 0.5) : piece.key;
        let start: number, length: number;
        const place = (cycle: number) => CYCLE_START + cycle * CYCLE_LENGTH + CYCLE_LENGTH * 0.7;
        if (piece.kind === "cross") {
          start = place(THREE.MathUtils.clamp(Math.floor(THREE.MathUtils.clamp(order, 0, 0.999) * CYCLES), 0, CYCLES - 1)) + 0.012 * ((index % 3) / 3);
          length = 0.05;
        } else if (piece.kind === "base") {
          start = place(0);
          length = 0.06;
        } else if (piece.kind === "weave") {
          start = 0.7 + 0.12 * THREE.MathUtils.clamp(order, 0, 1);
          length = 0.07;
        } else {
          start = 0.9 + 0.06 * THREE.MathUtils.clamp(order, 0, 1);
          length = 0.05;
        }
        const t = smooth(amount, start, start + length);
        piece.item.visible = t > 0.001;
        if (!piece.item.visible) return;
        const float = piece.kind === "side" ? 0 : 1 - lift;
        const bob = piece.kind === "side" ? 0 : Math.sin(amount * 38 + index * 1.7) * 0.004 * float;
        // aufgelegt: von der Seite her hineingeschoben (flechten) bzw. sinkt ein kleines Stück aufs Wasser
        piece.item.position.set(piece.position.x + (piece.kind === "weave" ? (1 - t) * 0.06 * (index % 2 ? 1 : -1) : 0), piece.position.y - 0.034 * float + bob + (1 - t) * 0.03, piece.position.z);
        piece.item.scale.set(piece.scale.x * (0.35 + 0.65 * t), piece.scale.y * (0.35 + 0.65 * t), piece.scale.z * (0.35 + 0.65 * t));
        piece.item.rotation.y = piece.rotation + (piece.kind === "weave" ? (1 - t) * 0.08 * (index % 2 ? 1 : -1) : 0);
      });
      guide.visible = amount < 0.999;
    },
    update(built, k) {
      rig.setProgress(rig.progress + ((built ? 1 : 0) - rig.progress) * Math.min(1, k));
    },
    setSink(seconds) {
      if (seconds === undefined) {
        deck.position.set(0, 0, 0);
        deck.rotation.set(0, 0, 0);
        deck.scale.setScalar(1);
        deck.visible = true;
        guide.scale.set(1, 1, 1);
        drift.visible = false;
        return;
      }
      const u = THREE.MathUtils.clamp(seconds / SINK_SECONDS, 0, 1);
      const down = u * u * (3 - 2 * u);
      const wobble = Math.sin(seconds * 7.5) * 0.012 * (1 - u);
      // Matte: erst neigt sie sich zum Ufer hin (an dem Nutrotto abgegangen ist, lokal z), dann taucht sie weich ab
      const underwater = u >= 1;
      rig.setProgress(underwater ? 0 : 1);
      deck.visible = !underwater;
      deck.rotation.set(0.17 * down + wobble, 0, 0.06 * down * Math.sin(seconds * 3.1 + 1));
      deck.position.set(0, -0.26 * down * down - 0.012 * Math.sin(Math.min(u, 0.3) * Math.PI / 0.3), 0.02 * down);
      // Garben: wachsen nach, wenn die Matte weg ist
      const grow = THREE.MathUtils.clamp((seconds - SINK_SECONDS) / (SINK_TOTAL - SINK_SECONDS), 0, 1);
      guide.visible = underwater;
      guide.scale.set(1, 0.001 + smooth(grow, 0.2, 1), 1);
      // Halme und Blasen
      drift.visible = true;
      for (const halm of halms) {
        const age = seconds - halm.appear;
        const alive = age > 0 && seconds < SINK_TOTAL;
        halm.holder.visible = alive;
        if (!alive) continue;
        const pop = smooth(age, 0, 0.3);
        const fade = 1 - smooth(seconds, SINK_TOTAL - 0.9, SINK_TOTAL);
        halm.holder.position.set(halm.start.x + halm.away.x * age, halm.start.y - 0.02 * (1 - fade) - 0.012 * (1 - pop), halm.start.z + halm.away.z * age);
        halm.holder.scale.setScalar(Math.max(0.001, pop * fade));
        halm.holder.rotation.x = Math.sin(seconds * 2 + halm.spin) * 0.05;
      }
      for (const bubble of bubbles) {
        const age = (seconds - bubble.at) / 0.7;
        bubble.item.visible = age > 0 && age < 1;
        if (!bubble.item.visible) continue;
        bubble.item.position.set(bubble.x * 0.7 + Math.sin(age * 6) * 0.01, -0.1 + age * (LOW + 0.1 + 0.012), bubble.z * 0.7);
        bubble.item.scale.setScalar(bubble.size * (age < 0.85 ? 0.6 + 0.4 * age : Math.max(0.001, 1 - (age - 0.85) / 0.15 * 1)));
      }
    },
  };
  rig.setProgress(0);
  return rig;
}

const straw = ["#f0cd72", "#dcae4c"];

/** A: Steg aus quer gebündeltem Schilf, mit zwei Seilen und dicken Randbündeln. */
function bundles(kit: Kit): ReedBridgeRig {
  return makeRig(kit, (deck) => {
    for (let i = 0; i < 9; i++) {
      const bundle = mesh(kit.geo("reedA-bundle", () => new THREE.CylinderGeometry(0.057, 0.057, 0.84, 9)), kit.mat(straw[i % 2]), [0, -0.055, -0.4 + i * 0.1]);
      bundle.rotation.z = Math.PI / 2;
      deck.add(bundle);
    }
    for (const side of [-1, 1]) {
      const rail = mesh(kit.geo("reedA-rail", () => new THREE.CylinderGeometry(0.065, 0.065, 0.98, 9)), kit.mat("#c99a3f"), [side * 0.42, -0.066, 0]);
      rail.rotation.x = Math.PI / 2;
      deck.add(rail);
      deck.add(mesh(kit.geo("reedA-rope", () => rbox(0.04, 0.012, 0.9, 0.005)), kit.mat(PALETTE.cream), [side * 0.28, -0.003, 0]));
    }
  });
}

/** B: Geflochtene Matte aus hellen und dunklen Schilfstreifen. */
function woven(kit: Kit): ReedBridgeRig {
  return makeRig(kit, (deck) => {
    const baseSlab = mesh(kit.geo("reedB-base", () => rbox(0.86, 0.05, 0.98, 0.02)), kit.mat("#c9ad5c"), [0, -0.03, 0]);
    baseSlab.name = "reed-base";
    deck.add(baseSlab);
    for (let i = 0; i < 7; i++)
      deck.add(mesh(kit.geo("reedB-strip-z", () => rbox(0.085, 0.012, 0.95, 0.005)), kit.mat(straw[i % 2]), [-0.36 + i * 0.12, -0.0085, 0]));
    for (let i = 0; i < 8; i++)
      deck.add(mesh(kit.geo("reedB-strip-x", () => rbox(0.8, 0.008, 0.07, 0.003)), kit.mat(straw[(i + 1) % 2]), [0, -0.0015 + (i % 2 ? 0.0015 : 0), -0.4 + i * 0.115]));
    for (const side of [-1, 1])
      deck.add(mesh(kit.geo("reedB-edge", () => rbox(0.05, 0.03, 0.98, 0.012)), kit.mat(PALETTE.cream), [side * 0.43, -0.005, 0]));
  });
}

/** C: Schilfsteg mit Pfosten und Seil als Geländer. */
function railed(kit: Kit): ReedBridgeRig {
  return makeRig(kit, (deck) => {
    for (let i = 0; i < 8; i++) {
      const bundle = mesh(kit.geo("reedC-bundle", () => new THREE.CylinderGeometry(0.062, 0.062, 0.78, 9)), kit.mat(straw[i % 2]), [0, -0.058, -0.385 + i * 0.11]);
      bundle.rotation.z = Math.PI / 2;
      deck.add(bundle);
    }
    for (const side of [-1, 1]) {
      deck.add(mesh(kit.geo("reedC-beam", () => rbox(0.06, 0.04, 0.96, 0.015)), kit.mat(PALETTE.woodDark), [side * 0.405, -0.05, 0]));
      for (const end of [-1, 1]) {
        deck.add(mesh(post(kit, 0.03, 0.34, 7), kit.mat(PALETTE.woodLight), [side * 0.45, 0.13, end * 0.4]));
        deck.add(mesh(kit.geo("reedC-knob", () => new THREE.SphereGeometry(0.04, 9, 7)), kit.mat(PALETTE.tulip), [side * 0.45, 0.32, end * 0.4]));
      }
      const rope = mesh(post(kit, 0.012, 0.82, 5), kit.mat(PALETTE.cream), [side * 0.45, 0.24, 0]);
      rope.rotation.x = Math.PI / 2;
      deck.add(rope);
    }
  });
}

export const reedBridgeAsset: AssetDef<Record<string, never>, ReedBridgeRig> = {
  id: "reedbridge",
  label: "Schilfstelle und Schilfbrücke",
  defaultVariant: "a",
  reason: "Der Steg aus quer gebündeltem Schilf ist flach und hell, passt zu den Schilfgarben der Schilfstelle und lässt sich als aufgerollte Matte über das Wasserfeld legen; keine Geländer stören Nutrottos Arme.",
  variants: [
    { id: "a", label: "Schilfbündel-Steg", note: "Quer gebündeltes Schilf mit zwei Seilen und dicken Randbündeln", build: bundles },
    { id: "b", label: "Geflochtene Matte", note: "Matte aus hellen und dunklen Schilfstreifen mit Kantenseil", build: woven },
    { id: "c", label: "Schilfsteg mit Geländer", note: "Schilfbündel mit Holzpfosten, Seil und rosa Knäufen", build: railed },
  ],
  demo: {
    params: {},
    ground: "water",
    states: [
      { label: "Schilfstelle", apply: (r) => r.setProgress(0) },
      { label: "Bündel werden ausgelegt", apply: (r) => r.setProgress(0.62, -1) },
      { label: "Schilfbrücke", apply: (r) => r.setProgress(1) },
    ],
  },
};
