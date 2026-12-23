import * as THREE from "three";
import { Bau, FARBE, Q, weltMaterial } from "../welt";
import { WeltFigur, type Geste } from "./weltFigur";
import type { FigurPlatz } from "./pixelReaktion";

/**
 * Nutrotto/Nutrina als Maler/in am Rand der Leinwand: Baskenmütze, Farbpalette in der einen, Pinsel in der anderen Pfote, auf einem runden
 * Teppich, dem Betrachter und der Leinwand zugewandt. Reaktionen: Nicken, Kopf schief, Applaus (dabei sind die Pfoten frei). Die Figur
 * steht außerhalb der Leinwand und ihres Rahmens und blickt dem Roboter nach.
 */
export interface Maler {
  group: THREE.Group;
  figur: WeltFigur;
  /** Farbe an der Pinselspitze */
  setBrush(colour: string): void;
  /**
   * Lage nach Platz (rechts neben, unter der Leinwand) in Feldern: `groesse` ist der Maßstab der Figur, `weiter` rückt sie zusätzlich von
   * der Leinwand weg, `quer` verschiebt sie an der Leinwand entlang, `boden` ist die Höhe des Bodens.
   */
  place(mode: Exclude<FigurPlatz, "aus">, cols: number, rows: number, margin: number, lage?: { groesse?: number; weiter?: number; quer?: number; boden?: number }): void;
  /** Kopf und Augen folgen dem Roboter (Ort in der Szene); zeichnet nicht selbst */
  schaue(ziel: { x: number; z: number }): void;
}

/** Halbe Breite, Tiefe nach hinten (mit Kopf in der Ansicht) der Figur bei Maßstab 1 */
export const MALER_MASS = { halb: 0.66, hinten: 1.02 };

export function buildMaler(palette: string[], options: { render?: () => void; reduced?: () => boolean } = {}): Maler {
  const group = new THREE.Group();
  const material = weltMaterial();

  // Teppich: hebt die Figur vom Dielenboden ab
  const rug = new Bau()
    .rohr(0.52, 0.52, 0.012, FARBE.petrol, { p: [0, 0.006, 0] }, 40).rohr(0.46, 0.46, 0.014, FARBE.creme, { p: [0, 0.008, 0] }, 40).rohr(0.4, 0.4, 0.016, "#58b0a8", { p: [0, 0.01, 0] }, 40)
    .netz(material);
  rug.castShadow = false;
  group.add(rug);

  const brushColour = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 });
  const brush = new THREE.Group();
  brush.add(new Bau().rohr(0.014, 0.02, 0.3, FARBE.holz, { p: [0, 0.07, 0] }, 8).rohr(0.024, 0.02, 0.05, FARBE.messing, { p: [0, 0.235, 0] }, 10).netz(material));
  const bristles = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), brushColour);
  bristles.scale.set(1, 1.7, 1);
  bristles.position.y = 0.295;
  brush.add(bristles);

  // Palette der Aufgabe: nur die Farben, die hier vorkommen
  const brett = new Bau().rohr(0.16, 0.16, 0.018, "#efd3a2", { s: [1.2, 1, 0.9] }, 24);
  palette.filter(Boolean).slice(0, 5).forEach((colour, i) => {
    const w = -0.4 + i * 0.95;
    brett.kugel(0.034, colour, { p: [Math.cos(w) * 0.12, 0.012, -Math.sin(w) * 0.085], s: [1, 0.5, 1] }, 10);
  });
  const board = brett.netz(material);

  const figur = new WeltFigur({
    render: options.render,
    reduced: options.reduced,
    onGeste: (kind: Geste | null) => {
      brush.visible = board.visible = kind !== "applaus" && kind !== "jubel";
    },
  });
  // Baskenmütze, etwas schräg
  const beret = new Bau()
    .kugel(0.235, FARBE.rot, { s: [1.05, 0.42, 1.0] }, 22).rohr(0.17, 0.18, 0.05, FARBE.rotDunkel, { p: [0, -0.055, 0] }, 20).rohr(0.012, 0.016, 0.06, FARBE.rotDunkel, { p: [0, 0.115, 0] }, 7)
    .netz(material);
  beret.position.set(0.03, 0.265, 0.03);
  beret.rotation.set(0.12, 0, -0.16);
  figur.rig.head.add(beret);

  figur.setBase({
    lean: 0.32,
    headPitch: -0.05,
    arms: [
      { x: 0.7, out: 0.2, elbow: 1.0 },
      { x: 0.95, out: 0.02, elbow: 0.95 },
    ],
  });
  figur.rig.elbows[1].add(brush);
  brush.position.set(0.02, -0.15, -0.07);
  brush.rotation.set(-2.1, 0, 0);
  figur.rig.elbows[0].add(board);
  board.position.set(-0.03, -0.17, -0.16);
  board.rotation.set(-Q + 0.25, 0, 0.1);
  // Schatten werfen nur die großen Teile: das spart die Hälfte der Zeichenaufrufe
  figur.rig.group.traverse((o) => {
    const netz = o as THREE.Mesh;
    if (!netz.isMesh) return;
    netz.geometry.computeBoundingSphere();
    netz.castShadow = netz === beret || (netz.geometry.boundingSphere?.radius ?? 0) * Math.max(...netz.scale.toArray()) > 0.17;
  });
  group.add(figur.group);

  return {
    group,
    figur,
    setBrush(colour) {
      brushColour.color.set(colour);
    },
    place(mode, cols, rows, margin, { groesse = 2.1, weiter = 0, quer = 0, boden = -0.4 } = {}) {
      const halfW = cols / 2 + margin,
        halfD = rows / 2 + margin;
      figur.group.scale.setScalar(groesse);
      rug.scale.setScalar(groesse);
      if (mode === "rechts") {
        // rechts neben der Leinwand, unten
        figur.group.position.set(halfW + MALER_MASS.halb * groesse + Math.max(0, weiter), boden, halfD - 0.5 * groesse + quer);
        figur.group.rotation.y = Math.PI - 0.4;
      } else {
        // unter der Leinwand, rechts
        figur.group.position.set(halfW - MALER_MASS.halb * groesse + quer, boden, halfD + MALER_MASS.hinten * groesse + Math.max(0, weiter));
        figur.group.rotation.y = Math.PI + 0.3;
      }
      rug.position.copy(figur.group.position);
    },
    schaue(ziel) {
      const p = figur.group.position;
      // Die Figur blickt nach −z ihres eigenen Raums
      const soll = Math.atan2(p.x - ziel.x, p.z - ziel.z);
      const diff = ((soll - figur.group.rotation.y + Math.PI * 5) % (Math.PI * 2)) - Math.PI;
      figur.setBase({ headYaw: Math.max(-0.65, Math.min(0.65, diff * 0.5)) });
    },
  };
}
