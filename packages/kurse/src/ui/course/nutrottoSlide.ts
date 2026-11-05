/**
 * Rutsch-Choreografie für Nutrotto auf dem Eis: eine durchgehende, glatte Pose über den ganzen Weg.
 *
 * Alle Kanäle sind Zusätze zur Ruhe-Haltung und beginnen und enden bei 0 mit waagrechter Tangente (Smoothstep-Hüllen und
 * Hermite-Kurven mit Catmull-Rom-Tangenten). Damit gibt es weder beim Übergang Stehen → Rutschen noch Rutschen → Stehen
 * einen Sprung in Lage oder Geschwindigkeit. Die Frequenzen bleiben niedrig (Balancieren ~0,5 Hz, Rudern ~1,3 Hz,
 * Nachschwingen ~2 Hz mit schnell abnehmender Weite), damit es ruhig und lesbar bleibt.
 *
 * Ablauf: Anlauf (Gewicht verlagern, die Füße schießen vor, der Oberkörper bleibt zurück, Arme fliegen hoch) → Gleiten in der
 * Schlittschuh-Haltung mit langsamem Balancieren (Arme verzögert, Schwanz als Gegengewicht) → auf längeren Strecken ein
 * Missgeschick (ein Fuß rutscht weg, Rudern, Fast-Hinfallen, erleichtertes Aufrichten) → Abbremsen (Oberkörper kippt nach
 * vorn, schwingt zurück und pendelt aus, kleine Drehung wie ein Hockey-Stopp) → Ruhe.
 */
import type { RouteLeg } from "./NutrottoAnimation";

/** Eis auf einem Weg: wo er anfängt und aufhört (Feldtyp) und wann er das Eis betritt (Weg-Zeit in Sekunden) */
export type IceInfo = {
  startsOnIce: boolean;
  endsOnIce: boolean;
  iceStart: number;
  arrive?: number;
  /** Ende auf festem Boden: Zeitpunkt, zu dem die Körpermitte die Kante vom Eis zur Erde überschreitet (dort greifen die Füße) */
  iceEnd?: number;
  /** Start auf dem Eis: Trippelschritte bis `until` (Anzahl `steps`), erst danach Abstoßen und Gleiten */
  shuffle?: { until: number; steps: number };
};

/** Laufgeschwindigkeit beim Anlauf aufs Eis (Felder je Sekunde), etwa wie beim normalen Gehen */
export const RUN_UP_SPEED = 1.5;
/** Abspieldauer einer Drehung auf dem Eis (s); auf festem Boden bleibt es bei der gewöhnlichen Drehdauer */
export const ICE_TURN_DURATION = 1.6;

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Höchstgeschwindigkeit auf dem Eis (Felder je Sekunde) */
export const ICE_TOP_SPEED = 2.2;
/** größte Beschleunigung beim Anfahren und Schnellerwerden (Felder/s²); Smoothstep-Übergänge erreichen sie in der Mitte */
export const ICE_ACCEL = 4;
/** größte Verzögerung beim Bremsen auf dem Eis (Felder/s²) */
export const ICE_BRAKE = 4.5;
/** Nachlauf nach der Ankunft: auf dem Eis Rudern und wackelig Stehen, auf festem Boden Aufrichten */
export const ICE_TAIL = { ice: 0.5, ground: 0.35 };

/** Bewegungsplan eines Rutschwegs: Dauer bis zur Ankunft und zurückgelegter Anteil (0 bis 1) in gleichen Zeitschritten */
export type IcePlan = {
  duration: number;
  step: number;
  samples: Float32Array;
  /** Start auf dem Eis: so lange trippelt er (Anlauf in kleinen Schritten), danach stößt er sich ab und gleitet */
  shuffle?: { until: number; steps: number };
};
/** Anlauf auf dem Eis: Trippelschritte (Anzahl, Dauer je Schritt) und Geschwindigkeit am Ende des Trippelns (Felder/s) */
export const ICE_SHUFFLE = { steps: 3, stepTime: 0.27, speed: 0.75, single: { steps: 4, stepTime: 0.3, speed: 0.6, top: 1.0 } };

/**
 * Bewegungsplan für einen Weg über `fields` Felder, der mit dem Befehl endet. Die Geschwindigkeit setzt sich aus gleichmäßigen
 * Abschnitten und Smoothstep-Übergängen zusammen (stetig mit stetiger Ableitung); die Übergänge sind so lang, dass die
 * Beschleunigung höchstens `ICE_ACCEL` bzw. `ICE_BRAKE` erreicht. Die Dauer ergibt sich daraus (die Abspieldauer des Befehls
 * wächst mit, die Engine bleibt unverändert).
 * - Start auf festem Boden (`runUp`): aus dem Stand auf Gehtempo, im Gehtempo bis über die Kante aufs Eis, dann lang und
 *   gleichmäßig schneller (nie langsamer als das Gehtempo).
 * - Start auf dem Eis (`shuffle`): vorsichtiger Anlauf in Trippelschritten, mit jedem Schritt gleichmäßig etwas schneller
 *   (ein langer Smoothstep bis `ICE_SHUFFLE.speed`), dann abstoßen und lang und gleichmäßig weiter schneller. Bei nur einem Feld
 *   (dahinter ein Hindernis) trippelt er länger und gleitet kaum (höchstens `ICE_SHUFFLE.single.top`).
 * - auf dem Eis höchstens `ICE_TOP_SPEED`; reicht die Strecke dafür nicht, bleibt er entsprechend langsamer.
 * - Ende auf dem Eis: sanftes Bremsen bis zum Stand auf der Feldmitte.
 * - Ende auf festem Boden (`runOff`): auf dem Eis vorher auf Gehtempo abbremsen; sobald die Körpermitte die Kante überschreitet,
 *   greifen die Füße und er bremst über das halbe Feld genau bis zur Feldmitte.
 */
export function planIceRun(fields: number, runUp: boolean, runOff: boolean, shuffle = false): IcePlan {
  const walk = RUN_UP_SPEED;
  type Part = { v0: number; v1: number; d: number };
  const ramp = (v0: number, v1: number, accel: number): Part => ({ v0, v1, d: Math.abs(v1 - v0) < 1e-9 ? 0 : (1.5 * Math.abs(v1 - v0)) / accel });
  const cruise = (v: number, distance: number): Part => ({ v0: v, v1: v, d: v > 0 ? Math.max(0, distance) / v : 0 });
  const length = (part: Part) => ((part.v0 + part.v1) / 2) * part.d;
  const build = (top: number): Part[] | undefined => {
    const parts: Part[] = [];
    let at = 0;
    const push = (part: Part) => {
      parts.push(part);
      at += length(part);
    };
    if (runUp) {
      push(ramp(0, walk, ICE_ACCEL));
      if (at > 0.5 + 1e-9) return undefined;
      push(cruise(walk, 0.5 - at)); // Gehtempo bis zur Kante
      push(ramp(walk, top, ICE_ACCEL));
    } else if (shuffle) {
      // Trippeln: ein einziger langer Übergang aus dem Stand (je Schritt etwas schneller), dann weiter zur Gleitgeschwindigkeit
      const plan = fields <= 1 ? ICE_SHUFFLE.single : ICE_SHUFFLE;
      push({ v0: 0, v1: Math.min(plan.speed, top), d: plan.steps * plan.stepTime });
      push(ramp(Math.min(plan.speed, top), top, ICE_ACCEL));
    } else push(ramp(0, top, ICE_ACCEL));
    if (runOff) {
      const edge = Math.min(walk, top);
      const down = ramp(top, edge, ICE_BRAKE);
      const free = fields - 0.5 - at - length(down);
      if (free < -1e-9) return undefined;
      push(cruise(top, free));
      push(down);
      // an der Kante greifen die Füße: über das halbe Feld bis zum Stand (Weg v·d/2 = 0,5)
      parts.push({ v0: edge, v1: 0, d: 1 / edge });
    } else {
      const down = ramp(top, 0, ICE_BRAKE);
      const free = fields - at - length(down);
      if (free < -1e-9) return undefined;
      push(cruise(top, free));
      push(down);
    }
    return parts;
  };
  let parts: Part[] | undefined;
  const lowest = runUp ? walk : 0.3;
  const highest = shuffle && fields <= 1 ? ICE_SHUFFLE.single.top : ICE_TOP_SPEED;
  for (let top = highest; top >= lowest - 1e-9 && !parts; top -= 0.01) parts = build(Math.max(top, lowest));
  // (Notfall, sollte nicht vorkommen: gleichmäßig über die Strecke)
  parts ??= [{ v0: 0, v1: 0, d: 0 }, { v0: 1, v1: 1, d: fields }];
  const duration = parts.reduce((sum, part) => sum + part.d, 0);
  const step = 0.005;
  const count = Math.max(2, Math.ceil(duration / step));
  const samples = new Float32Array(count + 1);
  const speed = (t: number) => {
    let from = 0;
    for (const part of parts!) {
      if (t < from + part.d) return part.v0 + (part.v1 - part.v0) * smooth((t - from) / part.d);
      from += part.d;
    }
    return 0;
  };
  let x = 0;
  for (let k = 1; k <= count; k++) {
    x += speed((k - 0.5) * (duration / count)) * (duration / count);
    samples[k] = x;
  }
  for (let k = 0; k <= count; k++) samples[k] /= x;
  const trip = fields <= 1 ? ICE_SHUFFLE.single : ICE_SHUFFLE;
  return {
    duration,
    step: duration / count,
    samples,
    shuffle: shuffle && !runUp ? { until: trip.steps * trip.stepTime, steps: trip.steps } : undefined,
  };
}

export type SlidePose = {
  /** wie sehr die Schlittschuh-Haltung gerade gilt (0 bis 1) */
  weight: number;
  /** Weg-Zeit, zu der er auf dem Zielfeld ankommt (danach Auslaufen) */
  stop: number;
  /** solange er gleitet (für die Kratzspuren) */
  skating: boolean;
  /** Oberkörper: Nicken (negativ = nach vorn), Seitneigung, Höhe (negativ = in die Knie) */
  lean: number;
  roll: number;
  drop: number;
  /** Drehung der ganzen Figur um die Hochachse (Hockey-Stopp) */
  yaw: number;
  /** Arme: nach außen (positiv = vom Körper weg) und nach vorn, Ellbogen gebeugt; Index 0 links, 1 rechts */
  armOut: [number, number];
  armFwd: [number, number];
  elbow: [number, number];
  /** Beine: nach vorn (positiv = Fuß nach vorn), nach außen gekippt, Fußspitze nach außen gedreht, angehoben (Trippeln) */
  legFwd: [number, number];
  legOut: [number, number];
  legYaw: [number, number];
  legLift: [number, number];
  /** Schwanz: anheben (negativ = hoch) und seitlich schwingen */
  tailLift: number;
  tailSwing: number;
  /** Kopf: nicken (positiv = hoch) und seitlich neigen */
  headPitch: number;
  headRoll: number;
  /** Schal schwingt nach vorn (positiv) */
  scarf: number;
};

export const restSlidePose = (): SlidePose => ({
  weight: 0,
  stop: 0,
  skating: false,
  lean: 0,
  roll: 0,
  drop: 0,
  yaw: 0,
  armOut: [0, 0],
  armFwd: [0, 0],
  elbow: [0, 0],
  legFwd: [0, 0],
  legOut: [0, 0],
  legYaw: [0, 0],
  legLift: [0, 0],
  tailLift: 0,
  tailSwing: 0,
  headPitch: 0,
  headRoll: 0,
  scarf: 0,
});

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Smoothstep von a nach b (0 → 1, an beiden Enden waagrecht). */
const rise = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/**
 * Glatte Kurve durch Stützstellen [Zeit, Wert]: kubische Hermite-Interpolation mit Catmull-Rom-Tangenten, an den Enden
 * waagrecht; außerhalb gilt der End-Wert. Stetig und mit stetiger erster Ableitung.
 */
export function spline(keys: readonly (readonly [number, number])[], t: number): number {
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
  const s = (t - t0) / h,
    s2 = s * s,
    s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * m1;
}
/** Kurve in normierter Zeit u (0 bis 1) über das Fenster [a, a + d]. */
const shape = (keys: readonly (readonly [number, number])[], t: number, a: number, d: number) => spline(keys, (t - a) / d);

/**
 * Pose zur Weg-Zeit `clock` (Sekunden seit Beginn der Bewegung) für einen Weg aus Abschnitten.
 * `side` (±1) wählt, zu welcher Seite er beim Missgeschick kippt und beim Bremsen dreht (fest je Weg, damit es nicht flackert).
 */
export function slidePose(
  legs: readonly RouteLeg[],
  duration: number,
  clock: number,
  side: 1 | -1,
  out = restSlidePose(),
  info: IceInfo = { startsOnIce: true, endsOnIce: true, iceStart: legs.find((leg) => leg.kind === "glide" && leg.slide)?.start ?? 0 },
): SlidePose {
  const pose = out;
  Object.assign(pose, restSlidePose());
  const glides = legs.filter((leg) => leg.kind === "glide" && leg.slide);
  if (!glides.length) return pose;
  const t = clock;
  // Betritt das Eis: vom festen Boden an der Feldkante nach dem Anlauf, sonst sofort
  // (auf dem Eis nach dem Trippeln, siehe unten)
  const E = info.startsOnIce && !info.shuffle ? glides[0].start : Math.max(glides[0].start, info.iceStart);
  // Ende des Gleitens: steht auf dem Zielfeld (beim vorsichtigen Einzelschritt erst in der Auslaufzeit)
  const S = Math.max(glides[glides.length - 1].end, info.arrive ?? 0);
  const after = legs.find((leg) => leg.start >= S - 1e-9);
  // Auslaufen: im Ausrutsch-Abschnitt bis zum Ende der Bewegung, sonst (z. B. Abtauchen in einen Bau) kurz
  const T = after?.kind === "skid" ? after.end : Math.min(duration, S + 0.3);
  const fields = glides.length;
  // Ende des Gleitens: auf Eis die Ankunft, beim Übergang auf festen Boden die Kante (dort greifen die Füße)
  const grip = !info.endsOnIce && info.iceEnd !== undefined ? info.iceEnd : undefined;
  const G = grip ?? S;
  const span = G - E;
  pose.stop = Math.min(S, T - 0.4);

  // Grundhaltung: in die Schlittschuh-Haltung hinein (Anlauf), am Ende weich zurück in die Ruhe.
  const enter = rise(t, E, E + 0.42);
  // (auf festem Boden ist die Gleit-Haltung an der Kante ganz vorbei)
  const leave = grip !== undefined ? 1 - rise(t, grip - 0.33, grip - 0.03) : 1 - rise(t, Math.min(S - 0.05, T - 0.45), T);
  const w = enter * leave;
  pose.weight = w;
  pose.skating = t > E + 0.05 && t < (grip ?? S + 0.12);

  pose.lean = w * -0.1;
  pose.drop = w * -0.03;
  // Füße leicht versetzt (einer etwas vor), breit und mit den Spitzen etwas nach außen wie auf Schlittschuhen
  const lead = side > 0 ? 0 : 1;
  pose.legFwd = [w * (lead === 0 ? 0.02 : -0.13), w * (lead === 1 ? 0.02 : -0.13)];
  pose.legOut = [w * 0.08, w * 0.08];
  pose.legYaw = [w * 0.12, w * 0.12];
  pose.armOut = [w * 0.95, w * 0.95];
  pose.armFwd = [w * 0.14, w * 0.14];
  pose.elbow = [w * 0.28, w * 0.28];
  pose.tailLift = w * -0.12;
  pose.scarf = 0;

  // Anlauf: kurz Gewicht verlagern (leicht einknicken, nach vorn), dann schießen die Füße vor und der Oberkörper bleibt
  // zurück, die Arme fliegen hoch; danach findet er die Haltung.
  // (bei einem einzelnen vorsichtigen Schritt bleibt dafür weniger Zeit: kürzer und schwächer, endet vor dem Ende der Bewegung)
  // (endet er auf festem Boden, ist das „Huch“ vorbei, bevor die Füße an der Kante greifen)
  const entry = Math.min(0.7, T - E - 0.05, grip !== undefined ? grip - E + 0.1 : Infinity);
  const entryAmount = Math.min(1, entry / 0.7) ** 2;
  const a = (keys: readonly (readonly [number, number])[]) => entryAmount * shape(keys, t, E, entry);
  pose.lean += a([[0, 0], [0.13, -0.05], [0.36, 0.17], [0.62, 0.02], [1, 0]]);
  pose.drop += a([[0, 0], [0.14, -0.022], [0.4, 0.004], [1, 0]]);
  pose.headPitch += a([[0, 0], [0.38, 0.13], [0.75, 0.02], [1, 0]]);
  const fling = a([[0, 0], [0.18, 0.05], [0.42, 0.42], [0.7, 0.06], [1, 0]]);
  pose.armOut[0] += fling;
  pose.armOut[1] += fling * 0.85;
  const reach = a([[0, 0], [0.4, 0.3], [0.75, 0.02], [1, 0]]);
  pose.armFwd[0] += reach * 0.9;
  pose.armFwd[1] += reach;
  pose.legFwd[0] += a([[0, 0], [0.2, 0.05], [0.4, 0.12], [0.75, 0.01], [1, 0]]);
  pose.legFwd[1] += a([[0, 0], [0.25, 0.03], [0.45, 0.1], [0.8, 0.01], [1, 0]]);
  pose.tailLift += a([[0, 0], [0.42, -0.14], [0.8, -0.01], [1, 0]]);
  if (info.startsOnIce) {
    // schon auf dem Eis: er schiebt sich mit einem Fuß an (nach hinten abstoßen, kurz angehoben) und trippelt einmal nach
    const push = side > 0 ? 1 : 0;
    pose.legFwd[push] += a([[0, 0], [0.26, -0.28], [0.46, -0.1], [0.68, 0.02], [1, 0]]);
    pose.legLift[push] += a([[0, 0], [0.28, 0.01], [0.48, 0.026], [0.68, 0], [1, 0]]);
    pose.legFwd[1 - push] += a([[0, 0], [0.14, 0.05], [1, 0]]);
  }
  // beim Betreten des Eises rutscht ein Fuß nach außen weg und wird zurückgezogen
  const outward = 1 - lead;
  pose.legOut[outward] += a([[0, 0], [0.3, 0.05], [0.5, 0.24], [0.72, 0.06], [1, 0]]);
  pose.legYaw[outward] += a([[0, 0], [0.5, 0.22], [0.8, 0.03], [1, 0]]);

  if (info.shuffle) addIceShuffle(pose, t, info.shuffle.until, info.shuffle.steps, side);

  // Gleiten: langsames Balancieren. Der Körper schwankt (~0,5 Hz), die Arme gleichen verzögert aus, der Schwanz pendelt
  // als Gegengewicht noch etwas später, der Kopf hält sich gerade.
  const balance = rise(t, E + 0.3, E + 0.8) * (1 - rise(t, G - 0.55, G - 0.15));
  const sway = (at: number) => Math.sin((at - E) * Math.PI * 1.0 + 0.4) * 0.065 + Math.sin((at - E) * Math.PI * 0.43 + 1.3) * 0.025;
  pose.roll += balance * sway(t);
  const late = balance * sway(t - 0.2);
  pose.armOut[0] -= late * 2.4;
  pose.armOut[1] += late * 2.4;
  pose.tailSwing += balance * sway(t - 0.32) * -2.6;
  pose.headRoll += balance * sway(t) * -0.6;
  pose.drop += balance * Math.sin((t - E) * Math.PI * 1.6) * 0.006;
  // Die Füße balancieren mit: das Gewicht wandert von einem Fuß auf den anderen, der entlastete Fuß kippt nach außen und
  // die Fußspitzen drehen ein wenig hin und her.
  const feet = balance * sway(t - 0.1);
  pose.legOut[0] += feet * 1.3;
  pose.legOut[1] -= feet * 1.3;
  pose.legYaw[0] += balance * Math.sin((t - E) * Math.PI * 0.8 + 0.5) * 0.1;
  pose.legYaw[1] += balance * Math.sin((t - E) * Math.PI * 0.8 + 2.1) * 0.1;
  pose.legFwd[0] += balance * Math.sin((t - E) * Math.PI * 0.6 + 1.0) * 0.05;
  pose.legFwd[1] -= balance * Math.sin((t - E) * Math.PI * 0.6 + 1.0) * 0.05;

  // Missgeschick in der Mitte: ein Fuß rutscht weg, er kippt nach hinten zur Seite, rudert mit den Armen, fängt sich und
  // richtet sich erleichtert auf. Lange Strecken zeigen es voll, mittlere angedeutet; kurze haben dafür keine Zeit (dort
  // wackelt er beim Bremsen mit einem Arm).
  const room = span - 0.95;
  let mishapStart = Infinity;
  if (room > 0.5) {
    const big = fields >= 4 ? 1 : 0.55;
    const d = Math.min(1.35, room);
    const m0 = E + 0.45 + (room - d) * 0.5;
    mishapStart = m0;
    const m = (keys: readonly (readonly [number, number])[]) => shape(keys, t, m0, d);
    const slip = side > 0 ? 1 : 0;
    pose.legFwd[slip] += big * m([[0, 0], [0.13, 0.6], [0.32, 0.48], [0.58, 0.08], [1, 0]]);
    pose.legFwd[1 - slip] += big * m([[0, 0], [0.15, -0.14], [0.45, -0.05], [1, 0]]);
    pose.lean += big * m([[0, 0], [0.17, 0.34], [0.38, 0.24], [0.62, -0.1], [0.8, 0.03], [1, 0]]);
    pose.roll += big * side * m([[0, 0], [0.2, 0.19], [0.42, 0.1], [0.64, -0.05], [1, 0]]);
    pose.drop += big * m([[0, 0], [0.18, -0.045], [0.55, -0.012], [0.8, 0.025], [1, 0]]);
    pose.headPitch += big * m([[0, 0], [0.18, 0.16], [0.5, 0.06], [0.8, 0.12], [1, 0]]);
    pose.tailLift += big * m([[0, 0], [0.2, -0.2], [0.6, -0.05], [1, 0]]);
    pose.tailSwing += big * side * m([[0, 0], [0.25, -0.35], [0.6, 0.1], [1, 0]]);
    // Rudern: die Arme kreisen gegeneinander (~1,3 Hz), Weite schwillt an und ab; danach sinken sie erleichtert etwas.
    const paddle = big * m([[0, 0], [0.12, 0.35], [0.3, 1], [0.55, 0.8], [0.75, 0.15], [1, 0]]);
    const cycles = Math.max(1, Math.round(d * 1.3 * 2) / 2);
    const u = clamp01((t - m0) / d);
    for (const i of [0, 1]) {
      const angle = u * cycles * Math.PI * 2 + (i ? Math.PI : 0);
      pose.armFwd[i] += paddle * Math.sin(angle) * 0.85;
      pose.armOut[i] += paddle * (0.3 - Math.cos(angle) * 0.28);
    }
    const phew = big * m([[0, 0], [0.7, 0], [0.86, -0.3], [1, 0]]);
    pose.armOut[0] += phew;
    pose.armOut[1] += phew;
  }

  // Auslaufen, je nach Endfeld verschieden. Stützstellen in Sekunden relativ zu S; das Fenster beginnt höchstens 0,5 s vorher
  // (nie vor dem Eis) und endet bei T, Stützstellen außerhalb fallen weg.
  // Ankerpunkt der Stützstellen: die Ankunft, aber mindestens 0,4 s vor dem Ende (bei langem Bremsen nach Anlauf liegt die
  // Ankunft spät, die Bremsbewegung gehört dann etwas davor)
  // (beim Übergang auf festen Boden kurz nach dem Greifen der Füße an der Kante)
  const A = grip !== undefined ? grip + 0.08 : Math.min(S, T - 0.4);
  const b0 = Math.max(E + 0.05, A - 0.5);
  const b = (keys: readonly (readonly [number, number])[]) =>
    spline(
      [[b0, 0], ...keys.filter(([at]) => A + at > b0 + 0.04 && A + at < T - 0.12).map(([at, v]) => [A + at, v] as const).sort((p, q) => p[0] - q[0]), [T, 0]],
      t,
    );
  const brake = lead;
  if (info.endsOnIce) {
    // Fall 1: Halt auf dem Eis vor einem Hindernis. Er stemmt sich nach hinten, bremst mit einem quergestellten Fuß, kippt knapp
    // vor dem Hindernis noch einmal nach vorn (fast angekommen), rudert mit beiden Armen und fängt sich; danach steht er
    // wackelig auf dem Eis (siehe `addIceStance`).
    pose.lean += b([[-0.28, 0.08], [0.0, -0.1], [0.18, 0.06], [0.34, -0.03]]);
    pose.drop += b([[-0.2, -0.03], [0.05, -0.02], [0.3, 0.006]]);
    pose.headPitch += b([[-0.25, 0.05], [0.02, 0.14], [0.22, -0.03]]);
    pose.roll += side * b([[-0.1, -0.03], [0.1, 0.06], [0.3, -0.02]]);
    pose.yaw += side * b([[-0.25, 0.04], [0.05, 0.12], [0.3, -0.02]]);
    pose.scarf += b([[-0.02, 0.16], [0.2, -0.02]]);
    pose.tailSwing += side * b([[0.0, 0.08], [0.2, -0.24], [0.4, 0.04]]);
    pose.tailLift += b([[-0.05, -0.14], [0.25, 0.03]]);
    pose.legYaw[brake] += b([[-0.32, 0.12], [-0.05, 0.55], [0.2, 0.35]]);
    pose.legFwd[brake] += b([[-0.3, 0.12], [-0.05, 0.2], [0.22, 0.05]]);
    pose.legOut[brake] += b([[-0.15, 0.08], [0.05, 0.14], [0.3, 0.03]]);
    pose.legFwd[1 - brake] += b([[-0.2, -0.06], [0.1, -0.02]]);
    // Rudern mit beiden Armen gegeneinander (~1,4 Hz)
    const r0 = Math.max(b0, A - 0.3),
      r1 = T - 0.06;
    const u = clamp01((t - r0) / (r1 - r0));
    // (bleibt wenig Zeit, wie beim vorsichtigen Einzelschritt, rudert er entsprechend weniger, nie hektisch)
    const amount = Math.min(1, (r1 - r0) / 0.7) ** 2 * shape([[0, 0], [0.25, 1], [0.6, 0.7], [1, 0]], t, r0, r1 - r0);
    const cycles = Math.max(1, Math.round((r1 - r0) * 1.4 * 2) / 2);
    for (const i of [0, 1]) {
      const angle = u * cycles * Math.PI * 2 + (i ? Math.PI : 0);
      pose.armFwd[i] += amount * Math.sin(angle) * 0.6;
      pose.armOut[i] += amount * (0.25 - Math.cos(angle) * 0.2);
    }
  } else {
    // Fall 2: vom Eis auf festen Boden. Die Füße greifen plötzlich, der Oberkörper kippt nach vorn (fast gestolpert), schwingt
    // zurück, pendelt aus; die Arme fliegen mit nach vorn, die Knie fangen den Stoß ab; dann richtet er sich erleichtert auf.
    pose.lean += b([[-0.04, -0.32], [0.17, 0.11], [0.34, -0.035]]);
    pose.drop += b([[0.0, -0.035], [0.2, -0.006], [0.34, 0.014]]);
    pose.headPitch += b([[-0.02, 0.17], [0.2, -0.06], [0.36, 0.03]]);
    pose.armFwd[0] += b([[-0.05, 0.5], [0.17, -0.2], [0.35, 0.05]]);
    pose.armFwd[1] += b([[-0.02, 0.45], [0.2, -0.18], [0.38, 0.04]]);
    pose.legFwd[0] += b([[-0.12, 0.13], [0.15, 0.02]]);
    pose.legFwd[1] += b([[-0.08, 0.1], [0.18, 0.01]]);
    pose.scarf += b([[-0.02, 0.3], [0.2, -0.03], [0.36, 0.07]]);
    pose.yaw += side * b([[-0.3, 0.02], [0.06, 0.2], [0.3, -0.035]]);
    pose.roll += side * b([[-0.1, -0.03], [0.12, 0.07], [0.32, -0.02]]);
    pose.tailSwing += side * b([[0.0, 0.08], [0.2, -0.3], [0.4, 0.06]]);
    pose.tailLift += b([[-0.05, -0.12], [0.25, 0.06]]);
    // die Füße greifen: beide stemmen sich nach vorn, einer etwas quer
    pose.legYaw[brake] += b([[-0.3, 0.1], [0.0, 0.3], [0.22, 0.15]]);
    pose.legOut[brake] += b([[-0.1, 0.06], [0.05, 0.1], [0.3, 0.02]]);
    if (room <= 0.5 && grip === undefined) {
      // beim Fast-Stolpern kreist ein Arm einmal ruhig nach (nicht, wenn er auf festem Boden mit Schritten bremst)
      const arm = side > 0 ? 1 : 0;
      const u = clamp01((t - (A - 0.32)) / 0.7);
      const amount = shape([[0, 0], [0.3, 1], [0.7, 0.6], [1, 0]], t, A - 0.32, 0.7);
      pose.armFwd[arm] += amount * Math.sin(u * Math.PI * 2) * 0.7;
      pose.armOut[arm] += amount * (1 - Math.cos(u * Math.PI * 2)) * 0.3;
    }
  }
  // danach setzt er den anderen Fuß nach (erleichtert bzw. vorsichtig)
  if (T - A > 0.45) {
    const settle = shape([[0, 0], [0.45, 1], [1, 0]], t, A + 0.17, Math.min(0.3, T - A - 0.2));
    pose.legLift[1 - brake] += settle * 0.03;
    pose.legFwd[1 - brake] += settle * 0.1;
    pose.legYaw[1 - brake] -= settle * 0.08;
  }
  // Trippeln: wo Zeit ist, ein bis drei kleine Ausgleichsschritte nacheinander (immer nur ein Fuß in der Luft)
  const limit = Math.min(mishapStart - 0.05, G - 0.42);
  for (let k = 0, at = E + 0.5; k < 3 && at + 0.26 <= limit; k++, at += 0.28) {
    const foot = (lead + k + 1) % 2;
    const step = shape([[0, 0], [0.45, 1], [1, 0]], t, at, 0.26);
    pose.legLift[foot] += step * 0.032;
    pose.legFwd[foot] += step * 0.12;
    pose.legOut[foot] += step * 0.05;
  }
  return pose;
}

/**
 * Stehen auf dem Eis (Gewicht `weight`, 0 bis 1): nie ganz fest. Er schwankt langsam, das Gewicht wandert zwischen den Füßen,
 * die Arme bleiben etwas abgespreizt, und etwa alle drei Sekunden setzt er einen Fuß mit einem kleinen Trippelschritt neu.
 * Nur langsame Bewegungen (unter 0,5 Hz, Trippelschritt 0,32 s), alles stetig.
 */
export function addIceStance(pose: SlidePose, time: number, weight: number, stepScale = 1) {
  const w = clamp01(weight);
  const roll = Math.sin(time * 1.35) * 0.022 + Math.sin(time * 0.55 + 1.0) * 0.012;
  pose.roll += w * roll;
  pose.headRoll -= w * roll * 0.6;
  pose.armOut[0] += w * (0.2 - roll * 2.2);
  pose.armOut[1] += w * (0.2 + roll * 2.2);
  pose.armFwd[0] += w * 0.06;
  pose.armFwd[1] += w * 0.06;
  pose.legOut[0] += w * (0.05 + roll * 0.9);
  pose.legOut[1] += w * (0.05 - roll * 0.9);
  pose.legYaw[0] += w * (0.1 + Math.sin(time * 0.7) * 0.04);
  pose.legYaw[1] += w * (0.1 + Math.sin(time * 0.7 + 2) * 0.04);
  pose.tailSwing += w * Math.sin(time * 1.35 - 0.6) * -0.12;
  const period = 3.1;
  const cycle = Math.floor(time / period);
  const u = time - cycle * period;
  const step = shape([[0, 0], [0.45, 1], [1, 0]], u, 0.4, 0.32);
  const foot = cycle % 2;
  pose.legLift[foot] += w * stepScale * step * 0.022;
  pose.legFwd[foot] += w * stepScale * step * 0.07;
  pose.legOut[foot] += w * stepScale * step * 0.04;
}

/** Drehen auf dem Eis: Zögern bis hier (Anteil der Drehzeit), danach vier kleine Drehschritte, ab `TURN_END` Durchatmen */
const TURN_START = 0.18,
  TURN_END = 0.92,
  TURN_STEPS = 4;
let turnTable: Float32Array | undefined;
/**
 * Wie weit (0 bis 1) die Drehung auf dem Eis beim Fortschritt `p` ist: erst nichts (er prüft, ob es hält), dann vier kleine
 * Schritte, zwischen denen die Drehung fast steht (Geschwindigkeit S(u/0,12)·S((1 − u)/0,12)·(1 − 0,6·cos²(4πu)),
 * S = Smoothstep), zuletzt nichts mehr. Stetig mit stetiger Ableitung; bei `ICE_TURN_DURATION` = 1,6 s und einer
 * Vierteldrehung höchstens etwa 2,1 rad/s.
 */
export function iceTurnProgress(p: number) {
  if (!turnTable) {
    const n = 400;
    turnTable = new Float32Array(n + 1);
    let sum = 0;
    for (let k = 1; k <= n; k++) {
      const u = (k - 0.5) / n;
      sum += rise(u, 0, 0.12) * rise(1 - u, 0, 0.12) * (1 - 0.6 * Math.cos(TURN_STEPS * Math.PI * u) ** 2);
      turnTable[k] = sum;
    }
    for (let k = 0; k <= n; k++) turnTable[k] /= sum;
  }
  const u = clamp01((p - TURN_START) / (TURN_END - TURN_START)) * (turnTable.length - 1);
  const k = Math.min(turnTable.length - 2, Math.floor(u));
  return turnTable[k] + (turnTable[k + 1] - turnTable[k]) * (u - k);
}

/**
 * Drehen auf dem Eis (Fortschritt `p` der Drehung, Dauer `ICE_TURN_DURATION`): sehr geduckt mit tiefem Schwerpunkt, Blick
 * ängstlich nach unten, Arme leicht ausgebreitet und leise rudernd. Erst zögert er und tastet mit einem Fuß, ob es hält; dann
 * dreht er in vier kleinen Schritten, bei denen jeweils ein Fuß etwa 1 cm angehoben und versetzt (seitlich, Spitze mitgedreht)
 * wieder aufgesetzt wird; am Ende richtet
 * er sich erleichtert etwas auf. Kleine Ausschläge, niedrige Frequenzen.
 */
/** Während einer Drehung auf dem Eis ruhen die gelegentlichen Trippelschritte des Stehens (weich aus- und wieder eingeblendet). */
export function iceTurnStanceSteps(p: number) {
  return 1 - shape([[0, 0], [0.1, 1], [0.9, 1], [1, 0]], p, 0, 1);
}

export function addIceTurn(pose: SlidePose, p: number, side: 1 | -1) {
  const crouch = shape([[0, 0], [0.14, 1], [0.86, 1], [1, 0]], p, 0, 1);
  pose.drop -= crouch * 0.055;
  pose.lean -= crouch * 0.09;
  pose.headPitch += shape([[0, 0], [0.12, -0.15], [0.5, -0.12], [0.86, -0.1], [1, 0]], p, 0, 1);
  pose.armOut[0] += crouch * 0.36;
  pose.armOut[1] += crouch * 0.36;
  pose.armFwd[0] += crouch * 0.12;
  pose.armFwd[1] += crouch * 0.12;
  pose.elbow[0] += crouch * 0.2;
  pose.elbow[1] += crouch * 0.2;
  // leises Rudern (etwa 1 Hz), die Arme gegeneinander
  const paddle = crouch * Math.sin(p * Math.PI * 2 * 1.6);
  pose.armFwd[0] += paddle * 0.06;
  pose.armFwd[1] -= paddle * 0.06;
  pose.armOut[0] += paddle * 0.04;
  pose.armOut[1] -= paddle * 0.04;
  // Zögern: ein Fuß tastet vorsichtig nach vorn und zurück
  const probe = side > 0 ? 0 : 1;
  pose.legFwd[probe] += shape([[0, 0], [0.45, 1], [1, 0]], p, 0.03, 0.14) * 0.06;
  // vier winzige geschobene Schritte im Takt der Drehschritte, Füße abwechselnd
  const span = (TURN_END - TURN_START) / TURN_STEPS;
  for (let k = 0; k < TURN_STEPS; k++) {
    const step = shape([[0, 0], [0.5, 1], [1, 0]], p, TURN_START + span * k, span);
    const foot = (k + (side > 0 ? 1 : 0)) % 2;
    pose.legLift[foot] += step * 0.011;
    pose.legFwd[foot] += step * 0.06;
    pose.legYaw[foot] += step * 0.2;
    pose.legOut[foot] += step * 0.07;
    pose.armOut[foot] += step * 0.05;
    pose.roll += (foot ? 1 : -1) * step * 0.012;
  }
  // erleichtert durchatmen: etwas aufrichten, die Schultern sinken, der Blick hebt sich
  const relief = shape([[0, 0], [0.55, 1], [1, 0]], p, 0.8, 0.2);
  pose.drop += relief * 0.015;
  pose.armOut[0] -= relief * 0.08;
  pose.armOut[1] -= relief * 0.08;
  pose.headPitch += relief * 0.06;
}

/**
 * Anlauf auf dem Eis (Weg-Zeit `t`, Trippeln bis `until` in `steps` Schritten): etwas breitbeinig wie ein Pinguin, Fußspitzen
 * nach außen, Oberkörper leicht vorgebeugt, Arme leicht ausgebreitet. Bei jedem Schritt wird nur der schreitende Fuß kurz
 * angehoben und nach vorn gesetzt; der stehende Fuß wandert dabei relativ zum Körper nach hinten (er steht, der Körper zieht
 * über ihn hinweg). Der Körper wiegt sich auf den Standfuß. Beim zweiten Schritt rutscht der Standfuß ein wenig nach außen
 * weg, die Arme fangen es ab. Danach stößt er sich ab (Einstieg in die Gleit-Haltung, siehe `slidePose`).
 */
function addIceShuffle(pose: SlidePose, t: number, until: number, steps: number, side: 1 | -1) {
  const w = rise(t, 0, 0.3) * (1 - rise(t, until - 0.05, until + 0.35));
  if (w <= 0) return;
  pose.lean -= w * 0.08;
  pose.drop -= w * 0.02;
  pose.armOut[0] += w * 0.4;
  pose.armOut[1] += w * 0.4;
  pose.armFwd[0] += w * 0.12;
  pose.armFwd[1] += w * 0.12;
  pose.elbow[0] += w * 0.2;
  pose.elbow[1] += w * 0.2;
  pose.legOut[0] += w * 0.07;
  pose.legOut[1] += w * 0.07;
  pose.legYaw[0] += w * 0.15;
  pose.legYaw[1] += w * 0.15;
  // (der erste Schritt beginnt nach einem kurzen Moment, in dem er sich bereit macht)
  const lead = Math.min(0.12, until * 0.15);
  const span = (until - lead) / steps;
  const first = side > 0 ? 1 : 0;
  const reach = 0.1;
  // Fußstellung vor/zurück: nach Schritt k steht der Fuß, der gerade gesetzt hat, vorn, der andere hinten
  for (const foot of [0, 1]) {
    const keys: [number, number][] = [[0, 0]];
    keys.push([lead, 0]);
    for (let k = 1; k <= steps; k++) keys.push([lead + k * span, ((k - 1) % 2 === 0) === (foot === first) ? reach : -reach]);
    keys.push([until + 0.35, 0]);
    pose.legFwd[foot] += spline(keys, t);
  }
  for (let k = 0; k < steps; k++) {
    const step = shape([[0, 0], [0.45, 1], [1, 0]], t, lead + k * span, span);
    if (step <= 0) continue;
    const foot = (first + k) % 2;
    const stance = 1 - foot;
    pose.legLift[foot] += step * 0.016;
    // wiegen auf den Standfuß (Rollen positiv kippt zum linken Fuß, Index 0)
    const toward = stance === 0 ? 1 : -1;
    pose.roll += toward * step * 0.045;
    pose.headRoll -= toward * step * 0.025;
    pose.tailSwing -= toward * step * 0.06;
    if (k === 1) {
      // tollpatschig: der Standfuß rutscht ein wenig nach außen weg, die Arme fangen es ab
      pose.legOut[stance] += step * 0.1;
      pose.roll += toward * step * 0.03;
      pose.armOut[foot] += step * 0.25;
      pose.armFwd[stance] += step * 0.15;
    }
  }
}
