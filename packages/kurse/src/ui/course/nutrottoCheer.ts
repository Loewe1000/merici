/**
 * Jubel an der Fahne (Erfolg): Nutrotto hält kurz inne, macht zwei fröhliche Hüpfer mit hochgerissenen Armen und wackelndem
 * Schwanz, atmet zufrieden aus und steht dann ruhig. Danach freut er sich nur noch selten ein wenig (Arme halb hoch,
 * Schwanzwackeln, keine Hüpfer). Bei reduzierter Bewegung gibt es keinen Jubel (Ruhe-Pose).
 *
 * Alle Kanäle sind Zusätze zur Ruhe-Haltung, stetig in der Zeit und am Anfang und Ende jedes Abschnitts genau 0. Zwischen
 * `CHEER_DURATION` und `CHEER_AGAIN` ist die Pose genau die Ruhe-Pose (der Endlos-Hintergrund setzt dort seine Naht).
 */

export type CheerPose = {
  /** Anheben der ganzen Figur (Hüpfer), Meter */
  lift: number;
  /** Absenken des Rumpfs (Hocken vor dem Absprung, Landen, Ausatmen), Meter */
  drop: number;
  /** Rumpf nach hinten (negativ) beim Jubeln */
  pitch: number;
  /** Arme nach vorn-oben (Drehung um x), Bogenmaß */
  armUp: number;
  /** Arme seitlich nach außen */
  armOut: number;
  elbow: number;
  /** Kopf: negativ = nach oben schauen */
  headPitch: number;
  headRoll: number;
  /** Schwanzwackeln (Drehung um die Hochachse, an der Wurzel am stärksten) */
  tailWag: number;
  tailLift: number;
  /** Beine in der Luft leicht angezogen */
  legTuck: number;
  /** Anteil der Drehung zur Kamera (0 bis 1): im ersten Hüpfer hin, im zweiten zurück (nur in der Luft) */
  face: number;
};

/** Dauer des großen Jubels (Sekunden) */
export const CHEER_DURATION = 2.4;
/** Ab hier freut er sich alle `CHEER_PERIOD` Sekunden kurz (`CHEER_SMALL` Sekunden lang) */
export const CHEER_AGAIN = 6.5;
export const CHEER_PERIOD = 7;
export const CHEER_SMALL = 1.3;

export const restCheer = (): CheerPose => ({
  lift: 0, drop: 0, pitch: 0, armUp: 0, armOut: 0, elbow: 0, headPitch: 0, headRoll: 0, tailWag: 0, tailLift: 0, legTuck: 0, face: 0,
});

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** Weiche Glocke: 0 bis a, steigt bis b, hält bis c, fällt bis d */
const bell = (t: number, a: number, b: number, c: number, d: number) => smooth(t, a, b) * (1 - smooth(t, c, d));
/** Weicher Buckel von a bis b (sin², Wert und Steigung an den Enden 0) */
const hump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI) ** 2);
/** Flugbahn eines Hüpfers von a bis b (Parabel, an den Enden 0) */
const arc = (t: number, a: number, b: number) => {
  const u = (t - a) / (b - a);
  return u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u);
};

/** Die zwei Hüpfer: [Hocken von, Absprung, Landung, Ende des Landens] */
const HOPS = [
  [0.22, 0.42, 0.78, 0.92],
  [0.92, 1.04, 1.4, 1.58],
] as const;
const HOP_HEIGHT = [0.1, 0.12];

/** Pose `t` Sekunden nach dem Ankommen (Erfolg). */
export function cheerPose(t: number, reduced = false): CheerPose {
  const pose = restCheer();
  if (reduced || t <= 0) return pose;
  if (t < CHEER_DURATION) {
    HOPS.forEach(([squat, off, land, settle], i) => {
      pose.lift += arc(t, off, land) * HOP_HEIGHT[i];
      // Hocken vor dem Absprung, Einfedern nach der Landung
      pose.drop += hump(t, squat, off) * 0.045 + hump(t, land, settle) * 0.035;
      pose.legTuck += arc(t, off, land) * 0.025;
    });
    // im ersten Hüpfer zur Kamera drehen, im zweiten zurück (die Füße sind dabei in der Luft)
    pose.face = smooth(t, HOPS[0][1] + 0.04, HOPS[0][2] - 0.04) * (1 - smooth(t, HOPS[1][1] + 0.04, HOPS[1][2] - 0.04));
    const joy = bell(t, 0.3, 0.5, 1.55, 1.95);
    pose.armUp = joy * 2.75;
    pose.armOut = joy * 0.7;
    pose.elbow = -joy * 0.05;
    pose.pitch = -joy * 0.1;
    pose.headPitch = -joy * 0.22;
    const wag = bell(t, 0.3, 0.5, 1.6, 2.0);
    pose.tailWag = Math.sin((t - 0.3) * 17) * 0.4 * wag;
    pose.tailLift = -wag * 0.12;
    pose.headRoll = Math.sin((t - 0.3) * 8.5) * 0.07 * wag;
    // zufriedenes Ausatmen: der Rumpf sinkt ein wenig, der Kopf nickt, dann zurück in die Ruhe
    const sigh = hump(t, 1.75, CHEER_DURATION);
    pose.drop += sigh * 0.014;
    pose.headPitch += sigh * 0.08;
    return pose;
  }
  if (t < CHEER_AGAIN) return pose;
  // kleines Freuen: Arme halb hoch, Schwanzwackeln, Kopf leicht schief
  const k = (t - CHEER_AGAIN) % CHEER_PERIOD;
  if (k >= CHEER_SMALL) return pose;
  const joy = bell(k, 0, 0.3, 0.9, CHEER_SMALL);
  pose.armUp = joy * 1.3;
  pose.armOut = joy * 0.25;
  pose.headPitch = -joy * 0.1;
  pose.tailWag = Math.sin(k * 15) * 0.3 * joy;
  pose.headRoll = Math.sin(k * 7) * 0.05 * joy;
  return pose;
}

/** Drehung der Figur (um y), in der sie zur Hauptkamera des Gartens schaut (Kamera bei Mitte + (9, 11,3, 12)) */
export const FACE_CAMERA_YAW = Math.atan2(9, 12) - Math.PI;
