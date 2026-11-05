import * as THREE from "three";
import { material, mesh } from "./stage3d";
import { WeltFigur, type Geste } from "./weltFigur";
import type { FigurPlatz } from "./pixelReaktion";

/**
 * Nutrotto/Nutrina als Maler/in am Rand der Leinwand: steht neben einem kleinen Maltisch mit Farbpalette und Pinseltopf,
 * dem Betrachter und der Leinwand zugewandt, einen Pinsel in der Pfote. Reaktionen: Nicken, Kopf schief, Applaus
 * (dazu steckt der Pinsel im Topf). Die Figur steht außerhalb der Leinwand und ihres Rahmens.
 */
export interface Maler {
  group: THREE.Group;
  figur: WeltFigur;
  /** Farbe an der Pinselspitze */
  setBrush(colour: string): void;
  /** Lage und Größe nach Platz: rechts neben, unter der Leinwand */
  place(mode: Exclude<FigurPlatz, "aus">, cols: number, rows: number, margin: number): void;
}

export const MALER_SCALE = { rechts: 2.1, unten: 1.9 };
/** Boden unter der Figur (Fläche der Szene liegt bei y = -0,4) */
const FLOOR = -0.4;

export function buildMaler(palette: string[], options: { render?: () => void; reduced?: () => boolean } = {}): Maler {
  const group = new THREE.Group();
  const wood = material("#d9b98a", { roughness: 0.8 });
  const darkWood = material("#8a6a4a", { roughness: 0.8 });

  // Maltisch: runde Platte auf einem Fuß, Farbpalette und Pinseltopf darauf
  const table = new THREE.Group();
  table.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.62, 10), darkWood, [0, 0.31 + FLOOR, 0]));
  table.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 22), wood, [0, 0.65 + FLOOR, 0]));
  const paletteBoard = new THREE.Group();
  const board = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.035, 22), material("#f1e3c6"), [0, 0, 0]);
  board.scale.set(1, 1, 0.72);
  paletteBoard.add(board);
  const dabs = palette.filter(Boolean);
  dabs.slice(0, 5).forEach((colour, i, all) => {
    const a = Math.PI * (0.15 + (0.7 * i) / Math.max(1, all.length - 1 || 1)) - Math.PI / 2;
    const dab = mesh(new THREE.SphereGeometry(0.065, 10, 8), material(colour, { roughness: 0.5 }), [Math.sin(a) * 0.2, 0.03, -Math.cos(a) * 0.12 - 0.02]);
    dab.scale.y = 0.5;
    paletteBoard.add(dab);
  });
  paletteBoard.position.set(-0.12, 0.7 + FLOOR + 0.02, 0.06);
  paletteBoard.rotation.y = 0.35;
  table.add(paletteBoard);
  const jar = mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 12), material("#96b3df"), [0.3, 0.69 + FLOOR + 0.08, -0.12]);
  table.add(jar);
  for (const [dx, tilt] of [
    [-0.025, 0.18],
    [0.03, -0.14],
  ]) {
    const stick = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 6), darkWood, [0.3 + dx, 0.69 + FLOOR + 0.2, -0.12]);
    stick.rotation.z = tilt;
    table.add(stick);
    const tip = mesh(new THREE.SphereGeometry(0.022, 8, 6), material("#2b3140"), [0.3 + dx + Math.sin(-tilt) * 0.17, 0.69 + FLOOR + 0.2 + Math.cos(tilt) * 0.17, -0.12]);
    table.add(tip);
  }
  group.add(table);
  // Heller Teppich unter Figur und Tisch: hebt sie auch auf dunklem oder schmalem Bild vom Untergrund ab
  const rugMaterial = material("#f6f8fc", { roughness: 0.9 });
  const rug = mesh(new THREE.CylinderGeometry(1, 1, 0.02, 32), rugMaterial, [0, FLOOR + 0.01, 0]);
  rug.castShadow = false;
  group.add(rug);

  // Pinsel in der rechten Pfote: Griff und Borsten, die Spitze nimmt die zuletzt gemalte Farbe an
  const brushColour = material("#ffffff", { roughness: 0.6 });
  const brush = new THREE.Group();
  brush.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), darkWood, [0, 0.07, 0]));
  const bristles = mesh(new THREE.ConeGeometry(0.026, 0.07, 8), brushColour, [0, 0.225, 0]);
  brush.add(bristles);

  const figur = new WeltFigur({
    render: options.render,
    reduced: options.reduced,
    onGeste: (kind: Geste | null) => {
      brush.visible = kind !== "applaus" && kind !== "jubel";
    },
  });
  figur.setBase({
    lean: 0.32,
    yaw: 0,
    headPitch: -0.05,
    arms: [
      { x: 0.12, out: 0.25, elbow: 0.2 },
      { x: 0.95, out: 0.02, elbow: 0.95 },
    ],
  });
  figur.rig.elbows[1].add(brush);
  brush.position.set(0.02, -0.15, -0.07);
  brush.rotation.set(-2.1, 0, 0);
  group.add(figur.group);

  return {
    group,
    figur,
    setBrush(colour) {
      brushColour.color.set(colour);
    },
    place(mode, cols, rows, margin) {
      const halfW = cols / 2 + margin,
        halfD = rows / 2 + margin;
      const scale = MALER_SCALE[mode];
      figur.group.scale.setScalar(scale);
      rug.scale.set(scale * 0.62, 1, scale * 0.62);
      figur.group.position.y = FLOOR;
      if (mode === "rechts") {
        // rechts neben der Leinwand, unten; der Tisch steht darüber (zur Leinwandmitte hin)
        figur.group.position.set(halfW + 1.4, FLOOR, halfD - 1.0);
        figur.group.rotation.y = Math.PI - 0.45;
        table.position.set(halfW + 2.9, 0, halfD - 3.0);
        rug.position.set(halfW + 1.4, FLOOR + 0.01, halfD - 1.0);
      } else {
        // unter der Leinwand, rechts; der Tisch steht links daneben
        figur.group.position.set(halfW - 1.5, FLOOR, halfD + 2.4);
        figur.group.rotation.y = Math.PI + 0.35;
        table.position.set(halfW - 3.9, 0, halfD + 2.4);
        rug.position.set(halfW - 1.5, FLOOR + 0.01, halfD + 2.4);
      }
    },
  };
}
