/**
 * Drehen auf festem Boden (links/rechts), abgeleitet aus dem Drehen auf dem Eis, aber sicher und flüssig:
 * Kopf und Oberkörper drehen leicht voraus, die Hüfte (die ganze Figur) und die Beine folgen, der Schwanz schwingt sanft nach.
 * Die Pfoten treten im Wechsel vier kleine Tapser (je Pfoten zwei), jeder Fuß wird kurz angehoben und neu gesetzt. Ein
 * stehender Fuß bleibt dabei in Weltkoordinaten fest: Die Lage jedes Fußes ergibt sich aus seinem Setzwinkel `a` (Drehung um die
 * Hochachse der Figur in Welt-Richtung) abzüglich der aktuellen Hüftdrehung, und die Hüfte dreht stetig weiter. Während der
 * Schwebe bewegt sich der Fuß nur im mittleren Teil (dort ist er schon > 5 mm hoch), am Rand setzt er ohne Rutschen auf.
 *
 * Alle Kanäle beginnen und enden bei 0 mit waagrechter Tangente. Nie sind beide Füße zugleich in der Luft, denn die Schwebe-Fenster
 * schließen aneinander an (Höhe sin²).
 */
import { NUTROTTO_LEG } from "./gardenAssets/nutrotto";

/** Kanäle der Drehung auf festem Boden (Zusätze zur Ruhe-Haltung, eigener Satz neben der Rutsch-Pose) */
export type GroundTurnPose = {
  bodyYaw: number;
  headYaw: number;
  roll: number;
  headRoll: number;
  /** Schwanz hinterher: Drehung der Gelenke, je Gelenk mal `TAIL_WEIGHTS` */
  tailYaw: number;
  armFwd: [number, number];
  legLift: [number, number];
  legX: [number, number];
  legZ: [number, number];
  footYaw: [number, number];
};
/**
 * Anteil der Schwanz-Nachschwingung je Gelenk (Wurzel bis Spitze). Fast nur die Wurzel schwingt nach, der Schwanz bleibt dabei
 * in seiner Form (weiche Kurve, kein Knick zwischen den Segmenten): der größte Knickwinkel benachbarter Segmente wächst
 * gegenüber der Ruhe um höchstens etwa 0,02 rad. Gleichmäßig über alle Gelenke verteilt, knickte er dagegen zu einem V.
 */
export const TAIL_WEIGHTS: readonly number[] = [1, 0.2, 0.08, 0, 0, 0];
export const restGroundTurn = (): GroundTurnPose => ({
  bodyYaw: 0, headYaw: 0, roll: 0, headRoll: 0, tailYaw: 0,
  armFwd: [0, 0], legLift: [0, 0], legX: [0, 0], legZ: [0, 0], footYaw: [0, 0],
});

/** Kubische Hermite-Kurve durch [Zeit, Wert] mit Catmull-Rom-Tangenten, an den Enden waagrecht */
function spline(keys: readonly (readonly [number, number])[], t: number): number {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const [t0, v0] = keys[i];
  const [t1, v1] = keys[i + 1];
  const h = t1 - t0;
  const slope = (k: number) => (k <= 0 || k >= n - 1 ? 0 : (keys[k + 1][1] - keys[k - 1][1]) / (keys[k + 1][0] - keys[k - 1][0]));
  const m0 = slope(i) * h,
    m1 = slope(i + 1) * h;
  const u = (t - t0) / h,
    u2 = u * u,
    u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** Quintisches Smootherstep: an beiden Enden waagrecht und ohne Beschleunigung (kein Ruck am Anfang und Ende der Fußbewegung) */
const cosEase = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

/** Hüftdrehung (0 bis 1) über den Fortschritt `p`; fertig, bevor der letzte Tapser endet */
const HIP_START = 0.05,
  HIP_END = 0.84;
export const groundTurnHip = (p: number) => smooth(p, HIP_START, HIP_END);

/** vier Tapser nacheinander (A B A B), je `TAP_LEN` des Fortschritts, ohne Lücke */
export const GROUND_TURN_TAPS = 4;
const TAP_START = 0.06,
  TAP_LEN = 0.2,
  TAP_LIFT = 0.03;
/** Anteil der Schwebe, in dem sich der Fuß bewegt (davor und danach steht er schon bzw. noch fest) */
const MOVE_FROM = 0.1,
  MOVE_TO = 0.9;
/** wie viel der Fußdrehung relativ zur Hüfte mitgeht (ein Rest bleibt als Drehen auf dem Ballen) */
const FOOT_YAW = 0.35;

const lead = (keys: readonly (readonly [number, number])[], p: number, until: number) => spline(keys, p / until);

/**
 * Drehen auf festem Boden zum Fortschritt `p` (0 bis 1); `angle` ist die Gesamtdrehung (Bogenmaß, vorzeichenbehaftet,
 * positiv = nach links, zur Seite von Bein 0). Addiert die Kanäle auf die Ruhe-Pose `pose`.
 */
export function addGroundTurn(pose: GroundTurnPose, p: number, angle: number) {
  if (!angle) return;
  const sign = angle > 0 ? 1 : -1;
  const scale = Math.max(0.4, Math.min(1.3, Math.abs(angle) / (Math.PI / 2)));
  const hip = angle * groundTurnHip(p);
  // Setzwinkel und Hubhöhe der Füße; Bein 0 liegt auf der Seite, zu der positive Drehung dreht, es beginnt bei Linksdrehung
  const first = angle > 0 ? 0 : 1;
  const plant = [0, 0];
  const lift = [0, 0];
  for (let k = 0; k < GROUND_TURN_TAPS; k++) {
    const foot = (first + k) % 2;
    const from = k < 2 ? 0 : angle / 2;
    const to = k < 2 ? angle / 2 : angle;
    const s = (p - TAP_START - k * TAP_LEN) / TAP_LEN;
    if (s >= 1) plant[foot] = to;
    else if (s > 0) {
      plant[foot] = from + (to - from) * cosEase((s - MOVE_FROM) / (MOVE_TO - MOVE_FROM));
      lift[foot] = TAP_LIFT * Math.sin(Math.PI * s) ** 2;
    }
  }
  for (let i = 0; i < 2; i++) {
    const delta = plant[i] - hip;
    const yaw = FOOT_YAW * delta;
    const rx = (i ? 1 : -1) * NUTROTTO_LEG.x,
      rz = NUTROTTO_LEG.z,
      pad = NUTROTTO_LEG.pad;
    // Mitte der Fußsohle (Gelenk + Versatz) wird um `delta` um die Hochachse gedreht; die Fußdrehung `yaw` gleicht der Versatz aus
    const c = Math.cos(delta),
      s = Math.sin(delta);
    const x = rx * c + (rz + pad) * s - pad * Math.sin(yaw);
    const z = -rx * s + (rz + pad) * c - pad * Math.cos(yaw);
    pose.legX[i] += x - rx;
    pose.legZ[i] += z - rz;
    pose.footYaw[i] += yaw;
    pose.legLift[i] += lift[i];
  }
  // Kopf und Oberkörper voraus, dann holt die Hüfte auf
  pose.bodyYaw += sign * 0.12 * scale * lead([[0, 0], [0.25, 1], [0.6, 0.9], [1, 0]], p, 0.95);
  pose.headYaw += sign * 0.2 * scale * lead([[0, 0], [0.18, 1], [0.55, 0.8], [1, 0]], p, 0.92);
  // Gewicht auf dem Standbein, Arme schwingen leicht gegen die Füße
  pose.roll -= 1.5 * (lift[0] - lift[1]);
  pose.headRoll += 0.6 * (lift[0] - lift[1]);
  pose.armFwd[0] += 2.5 * (lift[1] - lift[0]);
  pose.armFwd[1] += 2.5 * (lift[0] - lift[1]);
  // Schwanz schwingt sanft nach und leicht zurück
  pose.tailYaw -= angle * 0.3 * lead([[0, 0], [0.45, 1], [0.72, 0.65], [0.9, -0.12], [1, 0]], p, 1);
}
