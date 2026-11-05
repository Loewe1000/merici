import { HeightPose, addPose, hump, restHeightPose, smooth } from "./nutrottoHeights";

/**
 * Über die Rampe (gekipptes Steintor mit Ranken): Hinauf beugt sich Nutrotto vor, greift abwechselnd mit den Vorderpfoten in
 * die Ranken am Rand der Platte und steigt mit kurzen Schritten hinauf; oben zieht er sich über die Kante und richtet sich auf.
 * Hinunter geht er vorsichtig, leicht zurückgelehnt, mit kleinen Schritten und ausgebreiteten Armen.
 *
 * Die Haltung hängt nicht von der Bewegung ab, sondern von Ort und Blickrichtung: Je weiter er auf der Rampe ist (Koordinate
 * `s` entlang der Platte, 0 in der Feldmitte des Tors, 0,5 an der Kante der Wand), desto stärker ist sie, und nach oben schauend
 * klettert er, nach unten schauend steigt er hinab. So bleibt sie auch stehend auf der Rampe (er hält sich an den Ranken)
 * und beim Drehen stetig.
 */

/** Wie weit vor dem Fuß der Rampe die Haltung einsetzt (Feldlängen) und wie weit hinter der Kante sie ausläuft */
export const RAMP_LEAD = 0.28;
export const RAMP_RUNOUT = 0.5;

/** Anteil der Rampenhaltung (0 bis 1) an der Stelle `s`; `foot`: Fuß der Platte (siehe stonegate.ts, RAMP_FOOT). */
export function rampWeight(s: number, foot: number) {
  return smooth(s, foot - RAMP_LEAD, foot + 0.02) * (1 - smooth(s, 0.5 - 0.05, 0.5 + RAMP_RUNOUT));
}

export type ClimbPose = HeightPose & { weight: number; up: number; down: number };

/**
 * Haltung auf der Rampe. `s`: Ort entlang der Platte, `foot`: Fuß der Platte, `cycle`: Schrittzyklus (Bogenmaß, aus dem Weg
 * entlang der Rampe), `facing`: Skalarprodukt aus Blickrichtung und Aufwärtsrichtung (−1 bis 1).
 */
export function climbPose(s: number, foot: number, cycle: number, facing: number): ClimbPose {
  const pose = restHeightPose() as ClimbPose;
  const weight = rampWeight(s, foot);
  const up = weight * smooth(facing, 0.15, 0.75);
  const down = weight * smooth(-facing, 0.15, 0.75);
  pose.weight = weight;
  pose.up = up;
  pose.down = down;
  const alt = Math.sin(cycle);
  // Hinauf: vorgebeugt, die Pfoten greifen abwechselnd nach vorn in die Ranken, die Beine schieben nach
  addPose(pose, {
    lean: -0.3,
    pitch: -0.16,
    headPitch: 0.4,
    drop: 0.02,
    armFwd: [1.5 + 0.45 * alt, 1.5 - 0.45 * alt],
    armOut: [0.3, 0.3],
    elbow: [0.25 + 0.2 * Math.max(0, -alt), 0.25 + 0.2 * Math.max(0, alt)],
    legFwd: [0.55 - 0.3 * alt, 0.55 + 0.3 * alt],
    legLift: [0.045 * Math.max(0, -alt), 0.045 * Math.max(0, alt)],
    tailLift: 0.3,
    own: 1,
  }, up);
  // Oben: er zieht sich über die Kante (tiefer, Arme ziehen an) und richtet sich dabei auf
  const pull = hump(s, 0.28, 0.98) * up;
  addPose(pose, { drop: 0.04, pitch: -0.1, armFwd: [-0.45, -0.45], elbow: [0.45, 0.45], headPitch: -0.1 }, pull);
  // Hinunter: zurückgelehnt, Blick auf die Füße, Arme zum Ausgleich, kleine Schritte
  addPose(pose, {
    lean: 0.26,
    pitch: 0.1,
    headPitch: -0.28,
    drop: 0.03,
    armFwd: [0.28 + 0.18 * alt, 0.28 - 0.18 * alt],
    armOut: [0.62, 0.62],
    elbow: [0.2, 0.2],
    tailLift: -0.08,
    tailSwing: 0.1 * alt,
  }, down);
  return pose;
}
