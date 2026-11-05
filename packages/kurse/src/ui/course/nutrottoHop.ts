import { HeightPose, addPose, bell, clamp01, hump, restHeightPose, smooth } from "./nutrottoHeights";

/**
 * Herunterhüpfen (docs/HOEHEN_KONZEPT.md): Nutrotto geht zur Kante, zögert und schaut hinunter, geht in die Hocke, stößt sich ab
 * (Arme vor), fliegt in einem Bogen auf die tiefere Ebene, federt in die Knie ein (der Schwanz hält das Gleichgewicht)
 * und richtet sich auf. Alles ist stetig und beginnt und endet in der Ruhe. Die Choreografie liefert Ort (Anteil des Weges zum
 * Nachbarfeld), Höhe über dem Startfeld und die Pose; die Animation setzt sie zusammen.
 *
 * Der Flug ist eine echte Wurfparabel (Scheitel `HOP_APEX` über der Kante), damit der Hüpfer nach Schwung aussieht und nicht
 * nach Schweben. Das Hinterteil hat die Kante erst hinter sich, wenn er schon ein Stück gesunken ist; darum nickt er im
 * Sinkflug nach vorn (Hinterteil hoch) und hebt den Schwanz.
 */

/** Dauer des Hüpfers in Sekunden (bei Tempo 1) */
export const HOP_DURATION = 1.95;
/** Höhe des Scheitels über dem Startfeld (Meter) */
export const HOP_APEX = 0.08;
/** Wie weit (Anteil des Weges) er bis zur Kante geht, wo er zögert, und wo er landet */
const EDGE_AT = 0.27;
const LAND_AT = 0.97;
/** Abschnitte (Anteil der Dauer): Anlauf, Zögern, Hocken, Flug, Landen */
const T = { walk: 0.17, look: 0.35, crouch: 0.43, off: 0.5, land: 0.84, rise: 0.95 } as const;

export type HopFrame = {
  /** Anteil des Weges zum Zielfeld (0 am Start, 1 in der Mitte des Zielfeldes) */
  travel: number;
  /** Höhe über dem Startfeld, Meter (nach der Landung `-drop`) */
  rise: number;
  /** Gewicht der Laufschritte (0 bis 1) */
  steps: number;
  /** in der Luft (Füße haben keinen Bodenkontakt) */
  air: boolean;
  pose: HeightPose;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Wurfparabel mit Scheitel `apex` über dem Start und Ende bei `-drop`; a von 0 bis 1 */
export function flightHeight(a: number, drop: number, apex = HOP_APEX) {
  const t = clamp01(a);
  // y = c1 t - c2 t² mit y(1) = -drop und Scheitel `apex`:  c2 = c1 + drop,  c1² = 4 apex c2
  const c1 = 2 * apex + 2 * Math.sqrt(apex * apex + apex * drop);
  const c2 = c1 + drop;
  return c1 * t - c2 * t * t;
}

export function hopFrame(p: number, drop: number): HopFrame {
  p = clamp01(p);
  const pose = restHeightPose();
  // Ort: bis zur Kante gehen, über die Kante lehnen, abspringen, landen, zur Mitte zurücktreten
  const a = clamp01((p - T.off) / (T.land - T.off));
  const flight = mix(a, smooth(a, 0, 1), 0.3);
  const travel =
    EDGE_AT * smooth(p, 0, T.walk) +
    0.03 * smooth(p, T.walk, T.crouch) +
    (LAND_AT - EDGE_AT - 0.03) * flight +
    (1 - LAND_AT) * smooth(p, T.land + 0.04, 1);
  // Landung weich: die Parabel läuft in den letzten 18 % des Flugs in den Boden aus (Knie fangen den Aufprall ab)
  const soft = smooth(a, 0.6, 1);
  const rise = p < T.off ? 0 : p < T.land ? flightHeight(a, drop) * (1 - soft) - drop * soft : -drop;
  const airborne = p > T.off && p < T.land;

  // Zögern an der Kante: vorbeugen, hinunterschauen, kleines Wippen
  const looking = bell(p, T.walk + 0.02, T.walk + 0.08, T.look - 0.04, T.crouch - 0.01);
  const rock = Math.sin((p - T.walk) * 70) * 0.025 * hump(p, T.walk + 0.1, T.look);
  addPose(pose, {
    headPitch: -0.55 + rock * 2,
    pitch: -0.1 + rock,
    armFwd: [0.3, 0.38],
    armOut: [0.22, 0.22],
    tailLift: 0.12,
    legFwd: [-0.05, 0.05],
  }, looking);
  // Hocken: tief in die Knie, Arme zurück, Kopf nach vorn gerichtet auf die Landestelle
  const crouching = bell(p, T.look - 0.02, T.crouch + 0.02, T.off - 0.01, T.off + 0.1);
  addPose(pose, {
    drop: 0.085,
    pitch: -0.18,
    headPitch: 0.3,
    armFwd: [-0.7, -0.7],
    armOut: [0.15, 0.15],
    elbow: [0.35, 0.35],
    legFwd: [0.28, 0.28],
    tailLift: -0.2,
    own: 0,
  }, crouching);
  // Abstoßen und Fliegen: Arme vor und oben, Beine angezogen, Schwanz hoch
  const launching = bell(p, T.off - 0.12, T.off + 0.08, T.land - 0.1, T.land + 0.02);
  addPose(pose, {
    armFwd: [1.6, 1.45],
    armOut: [0.35, 0.35],
    elbow: [-0.08, -0.08],
    legFwd: [0.55, 0.4],
    legLift: [0.045, 0.03],
    headPitch: -0.12,
    pitch: 0.12,
  }, launching);
  // der Schwanz bleibt oben, bis das Hinterteil sicher über der Kante ist, und schlägt erst bei der Landung nach unten
  pose.tailLift += 3.8 * bell(p, T.off - 0.1, T.off + 0.1, T.land + 0.0, T.land + 0.08);
  // im Sinkflug nickt er nach vorn (Hinterteil hoch, damit es die Kante sicher überfliegt)
  addPose(pose, { pitch: -0.5 }, bell(p, T.off + 0.07, T.off + 0.15, T.land - 0.03, T.land + 0.02));
  // Landung: einfedern, Arme zum Ausgleich seitlich, Schwanz schlägt nach unten
  const landing = bell(p, T.land - 0.03, T.land + 0.02, T.land + 0.07, 1);
  addPose(pose, {
    drop: 0.095,
    pitch: -0.1,
    headPitch: -0.2,
    armFwd: [0.9, 0.9],
    armOut: [0.85, 0.85],
    elbow: [0.35, 0.35],
    legFwd: [0.42, 0.34],
    legOut: [0.08, 0.08],
    tailLift: -0.35,
    tailSwing: 0.15,
  }, landing);
  // Aufrichten: mit einem kleinen Schnaufen
  addPose(pose, { drop: -0.012, headPitch: 0.1 }, hump(p, T.rise - 0.02, 1));
  // Arme beim Fliegen, Hocken und Landen sind ganz die der Pose
  pose.own = Math.max(bell(p, T.walk - 0.02, T.walk + 0.1, 0.8, 1), 0);
  const steps = bell(p, 0, 0.03, T.walk - 0.05, T.walk + 0.02) + bell(p, T.land + 0.06, T.land + 0.1, T.rise - 0.02, 1) * 0.5;
  return { travel, rise, steps: clamp01(steps), air: airborne, pose };
}

/** Wie lange (Sekunden) der Sinkflug über die Kante dauert, wenn Nutrotto beim Rutschen hinunterhüpft. */
export const SLIDE_HOP_FALL = 0.4;

/**
 * Hüpfer am Ende des Rutschens: `t` ist die Zeit (Sekunden) seit dem Moment, in dem sein Hinterteil die Kante verlässt. Er nimmt
 * schon vorher die Arme vor und hebt den Schwanz (der Schwung trägt ihn, die Rutsch-Pose geht fließend in die Hüpf-Pose über),
 * federt nach der Landung ein und richtet sich auf. Gibt die Höhe (Meter, relativ, 0 bis `-drop`) und die Pose.
 */
export function slideHopFrame(t: number, drop: number): { rise: number; pose: HeightPose; air: boolean } {
  const pose = restHeightPose();
  const fall = SLIDE_HOP_FALL;
  const a = clamp01(t / fall);
  // sanft beginnen, sanft landen (die Knie fangen den Aufprall ab)
  const rise = -drop * smooth(a, 0, 1);
  const flying = bell(t, -0.28, -0.05, fall * 0.75, fall + 0.1);
  addPose(pose, {
    armFwd: [1.5, 1.35],
    armOut: [0.55, 0.55],
    elbow: [0, 0],
    legFwd: [0.35, 0.3],
    legLift: [0.02, 0.02],
    tailLift: 0.5,
    pitch: -0.3,
    headPitch: -0.1,
  }, flying);
  addPose(pose, {
    drop: 0.09,
    pitch: -0.1,
    armFwd: [0.4, 0.4],
    armOut: [0.8, 0.8],
    elbow: [0.3, 0.3],
    legFwd: [0.4, 0.35],
    tailLift: -0.3,
    tailSwing: 0.12,
  }, bell(t, fall - 0.05, fall + 0.04, fall + 0.1, fall + 0.5));
  addPose(pose, { headPitch: 0.1, drop: -0.01 }, hump(t, fall + 0.3, fall + 0.8));
  pose.own = 0;
  return { rise, pose, air: t > 0 && t < fall };
}

// --------------------------------------------------------------------------------------------- Zu tief

/** Dauer des Zögerns vor einer zu tiefen Kante (Sekunden): hingehen, hinunterschauen, den Kopf schütteln, zurücktreten */
export const TOO_DEEP_DURATION = 2.5;

/** Zu tief (zwei oder mehr Stufen): Nutrotto geht zur Kante, schaut hinunter, schüttelt den Kopf und tritt zurück. */
export function tooDeepFrame(p: number): HopFrame {
  p = clamp01(p);
  const pose = restHeightPose();
  const travel = 0.25 * smooth(p, 0, 0.22) - 0.25 * smooth(p, 0.74, 0.97);
  const looking = bell(p, 0.24, 0.34, 0.66, 0.76);
  addPose(pose, {
    headPitch: -0.62,
    pitch: -0.13,
    armFwd: [0.32, 0.3],
    armOut: [0.3, 0.3],
    tailLift: 0.15,
  }, looking);
  // Kopfschütteln mit zurückschreckenden Armen
  const shake = hump(p, 0.46, 0.72);
  pose.headYaw += Math.sin((p - 0.46) * 62) * 0.34 * shake;
  pose.headRoll += Math.sin((p - 0.46) * 31) * 0.06 * shake;
  pose.tailSwing += Math.sin((p - 0.46) * 40) * 0.16 * shake;
  addPose(pose, { armOut: [0.18, 0.18], elbow: [0.18, 0.18] }, shake);
  pose.own = bell(p, 0.17, 0.24, 0.76, 0.8);
  const steps = bell(p, 0, 0.03, 0.15, 0.24) + bell(p, 0.74, 0.78, 0.92, 0.98);
  return { travel, rise: 0, steps: clamp01(steps), air: false, pose };
}
