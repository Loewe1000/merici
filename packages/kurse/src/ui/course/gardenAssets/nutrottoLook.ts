import * as THREE from "three";
import { getFigur, type Figur } from "../../../course/figur";
import { PALETTE, material, mesh } from "./kit";
import type { FaceParts } from "./nutrottoFace";

/**
 * Das Aussehen der beiden Spielfiguren. Gerüst, Maße und Bewegungen sind gleich (alle Animationen gelten für beide);
 * Nutrina unterscheidet sich nur durch wenige Einzelheiten: eine etwas hellere, wärmere Fellfarbe, ein korallenrotes
 * Halstuch, eine Blüte am Ohr und ein paar Wimpern. Keine rosa Bäckchen.
 */
export type Look = Figur;

export type LookColors = {
  fur: string;
  furDark: string;
  muzzle: string;
  /** Halstuch (Band, Knoten, Spitze) */
  scarf: string;
};

export const LOOK_COLORS: Record<Look, LookColors> = {
  nutrotto: { fur: PALETTE.fur, furDark: PALETTE.furDark, muzzle: PALETTE.muzzle, scarf: PALETTE.accent },
  nutrina: { fur: "#a8805f", furDark: "#85644c", muzzle: "#e7d0ae", scarf: "#d4524a" },
};

/** Blütenfarbe (wie das Halstuch) und Mitte der Ohrblüte */
const FLOWER = { petal: "#d4524a", centre: PALETTE.gold };

/** Das Aussehen der Seite: die gewählte Figur (Adresse ?figur=nutrina, Auswahl des Kontos). */
export const pageLook = (): Look => getFigur();

/** Blüte am Ohr (sitzt im Raum des Ohrs, zuckt mit) und Wimpern an den Augen (im Raum des Auges, blinzeln mit). */
export function decorateNutrina(parts: Pick<FaceParts, "eyes" | "ears">) {
  const sphere = new THREE.SphereGeometry(1, 14, 10);
  const petal = material(FLOWER.petal);
  const centre = material(FLOWER.centre);
  const black = material(PALETTE.black);
  // Blüte am linken Ohr (x < 0): fünf Blätter um eine goldene Mitte, vorn auf dem oberen Ohrrand
  const ear = parts.ears.find((e) => e.position.x < 0) ?? parts.ears[0];
  const flower = new THREE.Group();
  flower.name = "Ohrblüte";
  flower.position.set(0.012, 0.062, -0.058);
  flower.rotation.set(0.1, -0.12, 0.2);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    flower.add(mesh(sphere, petal, [Math.cos(a) * 0.034, Math.sin(a) * 0.034, 0], [0.027, 0.027, 0.013]));
  }
  flower.add(mesh(sphere, centre, [0, 0, -0.008], [0.02, 0.02, 0.012]));
  ear.add(flower);
  // Wimpern: drei kurze, nach außen geschwungene Striche am oberen äußeren Augenrand
  for (const eye of parts.eyes) {
    const side = Math.sign(eye.position.x);
    for (const angle of [0.15, 0.55, 0.95]) {
      const at = (reach: number) =>
        new THREE.Vector3(
          side * ((0.074 + reach) * Math.cos(angle + reach * 1.2)),
          (0.082 + reach) * Math.sin(angle + reach * 1.2) + reach * 0.3,
          -0.03,
        );
      const start = at(0), mid = at(0.017), end = at(0.032);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const lash = mesh(new THREE.TubeGeometry(curve, 6, 0.0042, 4, false), black);
      lash.castShadow = false;
      lash.name = "Wimper";
      eye.add(lash);
    }
  }
}
