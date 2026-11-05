/**
 * Gemeinsame Bausteine der Höhen-Choreografien (Hüpfen, Klettern, Anstoßen; siehe nutrottoHop.ts, nutrottoClimb.ts und
 * nutrottoBump.ts). Jede Choreografie liefert eine `HeightPose`: Zusätze zur Ruhe-Haltung, stetig in der Zeit und am Anfang und
 * Ende genau 0 (wie bei nutrottoCheer.ts und nutrottoSlide.ts). Die Ortsbewegung und die Höhe über dem Boden kommen aus
 * der jeweiligen Choreografie, nicht aus der Pose.
 */

export type Pair = [number, number];

export type HeightPose = {
  /** Rumpf nach unten (Hocken, Einfedern), Meter */
  drop: number;
  /** Rumpf nach vorn (negativ) oder hinten (positiv), Bogenmaß */
  pitch: number;
  /** ganze Figur vor- oder zurückgelehnt (Drehung um die Querachse), negativ = nach vorn */
  lean: number;
  headPitch: number;
  /** Kopf nach links/rechts (Kopfschütteln), Bogenmaß */
  headYaw: number;
  headRoll: number;
  /** Arme nach vorn-oben (Drehung um x), je Arm */
  armFwd: Pair;
  /** Arme seitlich nach außen, je Arm */
  armOut: Pair;
  elbow: Pair;
  /** Beine nach vorn (Drehung um x), je Bein */
  legFwd: Pair;
  /** Bein angehoben, Meter */
  legLift: Pair;
  /** Beine seitlich nach außen */
  legOut: Pair;
  /** Schwanz: positiv hebt ihn (Gegengewicht), Wurzel stärker */
  tailLift: number;
  tailSwing: number;
  /** Anteil, zu dem die Gehbewegung der Beine/Arme ersetzt ist (0 = normales Gehen, 1 = nur die Pose) */
  own: number;
};

export const restHeightPose = (): HeightPose => ({
  drop: 0,
  pitch: 0,
  lean: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  armFwd: [0, 0],
  armOut: [0, 0],
  elbow: [0, 0],
  legFwd: [0, 0],
  legLift: [0, 0],
  legOut: [0, 0],
  tailLift: 0,
  tailSwing: 0,
  own: 0,
});

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Weicher Übergang 0 → 1 zwischen a und b (Wert und Steigung an den Enden 0) */
export const smooth = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** Weiche Glocke: steigt von a bis b, hält bis c, fällt bis d */
export const bell = (t: number, a: number, b: number, c: number, d: number) => smooth(t, a, b) * (1 - smooth(t, c, d));
/** Weicher Buckel von a bis b (sin², Wert und Steigung an den Enden 0) */
export const hump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI) ** 2);

/** Zusätze von `b` (mal `weight`) auf `a` */
export function addPose(a: HeightPose, b: Partial<HeightPose>, weight = 1) {
  const scalar = ["drop", "pitch", "lean", "headPitch", "headYaw", "headRoll", "tailLift", "tailSwing"] as const;
  for (const key of scalar) a[key] += (b[key] ?? 0) * weight;
  const pairs = ["armFwd", "armOut", "elbow", "legFwd", "legLift", "legOut"] as const;
  for (const key of pairs) {
    const value = b[key];
    if (!value) continue;
    a[key][0] += value[0] * weight;
    a[key][1] += value[1] * weight;
  }
  if (b.own !== undefined) a.own = Math.max(a.own, b.own * weight);
  return a;
}
