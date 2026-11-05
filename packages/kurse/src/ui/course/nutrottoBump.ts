import { HeightPose, addPose, bell, clamp01, hump, restHeightPose, smooth } from "./nutrottoHeights";

/**
 * Vor einer Wand (zu hohe Kante): Nutrotto geht darauf zu, die Nase stößt an, er schwankt zurück (Arme hoch, Kopf in den
 * Nacken, Schwanz peitscht), tritt zwei kleine Schritte zurück und fängt sich. Gleiche Zeitform wie die anderen Choreografien:
 * stetig, beginnt und endet in der Ruhe.
 */
export const BUMP_DURATION = 1.45;
/** Wie weit (Anteil eines Feldes) er geht, bis die Nase an die Wand stößt (die Wand liegt eine halbe Feldlänge entfernt) */
export const BUMP_AT = 0.115;
const HIT = 0.32;

export type BumpFrame = { travel: number; steps: number; pose: HeightPose };

export function bumpFrame(p: number): BumpFrame {
  p = clamp01(p);
  const pose = restHeightPose();
  // hin (etwas schneller werdend), zurückprallen über die Ruhelage hinaus, wieder zur Mitte
  const travel = BUMP_AT * smooth(p, 0, HIT) - (BUMP_AT + 0.045) * smooth(p, HIT, HIT + 0.2) + 0.045 * smooth(p, HIT + 0.2, 0.9);
  // Vorbeugen vor dem Anstoßen (Neugier), dann der Rückschlag
  addPose(pose, { pitch: -0.1, headPitch: 0.12, armFwd: [0.18, 0.2] }, bell(p, 0.08, 0.2, HIT - 0.02, HIT + 0.02));
  const shock = bell(p, HIT - 0.01, HIT + 0.04, HIT + 0.12, HIT + 0.34);
  addPose(pose, {
    pitch: 0.24,
    headPitch: 0.34,
    armFwd: [1.25, 1.05],
    armOut: [0.5, 0.55],
    elbow: [0.1, 0.1],
    tailLift: 0.42,
    legFwd: [-0.1, 0.12],
  }, shock);
  // Kopf schüttelt sich ab, Schwanz wackelt hinterher
  const wobble = hump(p, HIT + 0.08, 0.82);
  pose.headYaw += Math.sin((p - HIT) * 58) * 0.2 * wobble;
  pose.headRoll += Math.sin((p - HIT) * 29) * 0.07 * wobble;
  pose.tailSwing += Math.sin((p - HIT) * 44) * 0.2 * wobble;
  pose.own = bell(p, HIT - 0.04, HIT, HIT + 0.2, HIT + 0.3);
  const steps = bell(p, 0, 0.03, HIT - 0.12, HIT) + bell(p, HIT + 0.14, HIT + 0.2, 0.82, 0.92);
  return { travel, steps: clamp01(steps), pose };
}
