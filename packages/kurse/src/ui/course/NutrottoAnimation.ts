import * as THREE from "three";
import type { WorldState } from "../../course/engine";
import { GROUND } from "./gardenAssets/kit";
import { keepSnoutClear } from "./gardenAssets/nutrottoScarf";
import { addGroundTurn, groundTurnHip, restGroundTurn, TAIL_WEIGHTS } from "./nutrottoTurn";
import { FACE_CAMERA_YAW, cheerPose, restCheer } from "./nutrottoCheer";
import { ICE_TAIL, ICE_TURN_DURATION, addIceStance, addIceTurn, planIceRun, iceTurnProgress, iceTurnStanceSteps, restSlidePose, slidePose, type IceInfo, type IcePlan } from "./nutrottoSlide";
import { HOP_DURATION, SLIDE_HOP_FALL, TOO_DEEP_DURATION, hopFrame, slideHopFrame, tooDeepFrame, type HopFrame } from "./nutrottoHop";
import { BUMP_DURATION, bumpFrame } from "./nutrottoBump";
import { climbPose } from "./nutrottoClimb";
import { addPose, restHeightPose, smooth as smoothstep } from "./nutrottoHeights";
import { RAMP_ANGLE, RAMP_FOOT, rampHeight } from "./gardenAssets/stonegate";
export { RUN_UP_SPEED } from "./nutrottoSlide";

export type NutrottoRig = {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Group[];
  pupils: THREE.Group[];
  ears: THREE.Group[];
  arms: THREE.Group[];
  elbows: THREE.Group[];
  legs: THREE.Group[];
  scarf: THREE.Object3D;
  tail: { joint: THREE.Group; x: number; y: number }[];
  /** glatte Hülle um die Gelenkkette; nach jeder Schwanzbewegung `update()` */
  tailSkin?: { update(): void };
  /** glatte Arme (Schulter bis Handgelenk); nach jeder Armbewegung `update()` */
  armSkins?: { update(): void }[];
};

export type MotionKind =
  | "walk"
  | "turn"
  | "collect"
  | "pull"
  | "build"
  | "interact"
  | "pickup"
  | "putdown"
  | "eat"
  | "route"
  /** Höhen: Hüpfer eine Stufe hinunter, Zögern vor einer zu tiefen Kante, Anstoßen an einer Wand */
  | "hop"
  | "hesitate"
  | "bump";
type Point = { x: number; z: number };
type Rect = { lowX: number; highX: number; lowZ: number; highZ: number };
/** Ein Abschnitt eines Wegs mit Rutschen oder Bau: Gleiten/Laufen zum Nachbarfeld, Abtauchen, Auftauchen, Ausrutschen am Ende. */
export type RouteLeg = {
  kind: "glide" | "dive" | "emerge" | "skid";
  from: Point;
  to: Point;
  start: number;
  end: number;
  /** über Eis (kein Schrittrhythmus) */
  slide: boolean;
  /** beginnt auf festem Boden und führt aufs Eis: bis zur Feldkante Anlauf (Laufschritte), erst dann Gleiten */
  runUp?: boolean;
  /** führt vom Eis auf festen Boden: an der Feldkante greifen die Füße, auf der Erde wird nicht geglitten */
  runOff?: boolean;
  /** Bewegungsplan des Laufs, der mit diesem Abschnitt beginnt (Rutschweg am Ende des Befehls, siehe `planIceRun`) */
  plan?: IcePlan;
  /** Öffnungsrichtung des Baus bei `dive`/`emerge`: das Loch liegt auf der geschlossenen Seite, die Rampe führt in diese Richtung */
  open?: number;
  /** Höhen: `glide` mit Hüpfer eine Stufe hinunter (`drop` Meter), der Sinkflug beginnt zur Zeit `fallAt`; `emerge` taucht auf Höhe `level` auf */
  drop?: number;
  fallAt?: number;
  level?: number;
};

/** Ein zusammenhängender Lauf über Nachbarfelder (ohne Abtauchen): Weg als Linienzug und sanftes Geschwindigkeitsprofil. */
type RouteRun = { first: number; last: number; start: number; end: number; points: Point[]; samples: Float32Array; step: number };
const PROFILE_STEP = 0.01;
/** Oberkante der Eisfelder (ice.ts: TOP) */
const ICE_TOP = 0.151;
const SMOOTH = 0.22;
/** Gewichteter Mittelwert um `t` mit Cosinus-Fenster der halben Breite `w`. */
function smoothAt(fn: (t: number) => number, t: number, w: number) {
  let sum = 0,
    weights = 0;
  for (let j = -4; j <= 4; j++) {
    const weight = 0.5 + 0.5 * Math.cos((j / 5) * Math.PI);
    sum += weight * fn(t + (j * w) / 4);
    weights += weight;
  }
  return sum / weights;
}
/**
 * Ortsverlauf je Lauf: Zielgeschwindigkeit je Abschnitt (Laufen langsamer, Rutschen schneller, vor dem Ausrutschen abnehmend),
 * mit Cosinus-Fenster geglättet (aus dem Stand beschleunigt, geht ohne Sprung vom Laufen ins Gleiten über und bremst weich) und
 * so skaliert, dass er genau am letzten Feld ankommt (S-förmig, ohne Knick).
 */
function makeRuns(legs: RouteLeg[]): RouteRun[] {
  const runs: RouteRun[] = [];
  let i = 0;
  while (i < legs.length) {
    if (legs[i].kind !== "glide") {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < legs.length && legs[j + 1].kind === "glide") j++;
    const start = legs[i].start;
    const plan = legs[i].plan;
    if (plan) {
      const points: Point[] = [legs[i].from, ...legs.slice(i, j + 1).map((leg) => leg.to)];
      runs.push({ first: i, last: j, start, end: start + plan.duration, points, samples: plan.samples, step: plan.step });
      i = j + 1;
      continue;
    }
    // Mit Anlauf vom festen Boden reicht der Lauf in die Auslaufzeit hinein (er kommt kurz vor dem Ende an); die Dauer des
    // Befehls bleibt gleich, nur die Zeit ist anders zwischen Laufen, Zögern, Gleiten und Bremsen verteilt.
    const end = legs[j].end;
    const points: Point[] = [legs[i].from, ...legs.slice(i, j + 1).map((leg) => leg.to)];
    const endsOnIce = legs[j].slide;
    const speed = (time: number) => {
      // über die Enden hinaus gilt die Geschwindigkeit des ersten bzw. letzten Abschnitts (das Anfahren und Bremsen steckt
      // in der Hüllkurve unten), damit das Glättungsfenster am Rand nicht schon halb "aus dem Stand" startet
      const t = Math.max(start + 1e-6, Math.min(end - 1e-6, time));
      const found = legs.findIndex((leg, k) => k >= i && k <= j && t <= leg.end);
      const index = found < 0 ? j : found;
      const leg = legs[index];
      const base = 1 / (leg.end - leg.start);
      const tau = Math.min(1, (t - leg.start) / (leg.end - leg.start));
      return index === j && endsOnIce ? base * (1.5 - tau) : base;
    };
    const count = Math.ceil((end - start) / PROFILE_STEP);
    const samples = new Float32Array(count + 1);
    let total = 0;
    for (let k = 1; k <= count; k++) {
      const t = start + (k - 0.5) * PROFILE_STEP;
      const ramp = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
      // Anfahren aus dem Stand (~0,3 s) und weiches Bremsen vor dem letzten Feld (~0,5 s)
      const envelope = ramp((t - start) / 0.3) * ramp((end - t) / (endsOnIce ? 0.5 : 0.3));
      total += smoothAt(speed, t, SMOOTH) * envelope;
      samples[k] = total;
    }
    for (let k = 0; k <= count; k++) samples[k] = total > 0 ? samples[k] / total : k / count;
    runs.push({ first: i, last: j, start, end, points, samples, step: PROFILE_STEP });
    i = j + 1;
  }
  return runs;
}
/** Wie weit (0 bis 1) der Lauf zur Zeit `t` ist. */
function runFraction(run: RouteRun, t: number) {
  const x = Math.max(0, Math.min(run.samples.length - 1, (t - run.start) / run.step));
  const k = Math.min(run.samples.length - 2, Math.floor(x));
  return run.samples[k] + (run.samples[k + 1] - run.samples[k]) * (x - k);
}
type Motion = {
  kind: MotionKind;
  from: WorldState;
  to: WorldState;
  progress: number;
  duration: number;
  carrot?: string;
  legs?: RouteLeg[];
  runs?: RouteRun[];
  /** Eis auf dem Weg: wann er das Eis betritt (Anlauf vom festen Boden bis zur Feldkante), wo er anfängt und aufhört */
  ice?: IceInfo;
  newBack?: number[];
  newNest?: number[];
  eaten?: string;
  builtKey?: string;
  /** Felder des Weges (bei Rutschen und Bau), für die Begrenzung des Schwanzes */
  trailCells?: Point[];
};
/** Was gerade zu sehen ist; die Darstellung der Nutria-Dinge (nutriaWorld.ts) richtet sich danach. */
export type AnimationFrame = {
  /** gezeichneter Stand: während einer Bewegung der alte, danach der neue */
  state: WorldState;
  motion?: {
    kind: MotionKind;
    progress: number;
    duration: number;
    from: WorldState;
    to: WorldState;
    carrot?: string;
    newBack: number[];
    newNest: number[];
    eaten?: string;
    builtKey?: string;
    /** bei Weg mit Rutschen oder Bau: der laufende Abschnitt und sein Fortschritt (0 bis 1) */
    leg?: { kind: RouteLeg["kind"]; progress: number; at: Point; to: Point; slide: boolean };
  };
};
/** Optionale Angaben zur Welt, die Nutrottos Bewegung braucht (alle freiwillig, ohne sie gilt das bisherige Verhalten). */
export type AnimationOptions = {
  /** Ist dieses Feld Eis? (Rutschen mit Ausrutschen am Ende) */
  isIce?: (x: number, z: number) => boolean;
  /** Seite (0 Norden, 1 Osten, 2 Süden, 3 Westen), an der die Rübe mit dieser Nummer vom Feld aus steht */
  turnipSide?: (id: string) => number | undefined;
  /** Richtung (0 Norden … 3 Westen), in die sich der Bau-Eingang auf diesem Feld öffnet; Nutrotto taucht zum Loch ab und klettert die Rampe hinaus */
  burrowOpening?: (x: number, z: number) => number | undefined;
  /** Seite, an der das Nest vom Feld aus steht */
  nestSide?: () => number | undefined;
  /** Seite, an der das Jungtier mit dieser Nummer vom Feld aus sitzt (Nutrotto wendet ihm beim Aufnehmen den Rücken zu) */
  babySide?: (number: number) => number | undefined;
  /** Höhen im Garten: Höhe (Meter) der Ebene des Feldes; ohne Angabe ist alles flach */
  heightOf?: (x: number, z: number) => number;
  /** Rampen (gekippte Steintore): Torfeld, Richtung zur Wand (0 Norden … 3 Westen) und Nummer der Riegelrübe, deren Fressen sie kippt */
  ramps?: { x: number; z: number; direction: number; id: string }[];
  /** Schilfstellen: Bauen dauert länger (Garben ziehen, Matte legen) */
  reedBuild?: boolean;
  /**
   * Schlendern: so viel mal länger dauert ein Schritt aufs Nachbarfeld, mit ebenso viel mehr (kürzeren) Schritten im selben
   * Takt. Erlaubt sind 1, 1,5 oder 2 (dann endet jeder Schritt mit den Füßen nebeneinander). Ohne Angabe 1 (das Spiel).
   */
  walkPace?: number;
  /** Karotte auf dem eigenen Feld: Nutrotto steht hinter ihr (siehe `CARROT_STANCE`); ohne Angabe läuft er in die Mitte des Feldes */
  carrotStance?: boolean;
};
/** Richtungsvektoren (0 Norden … 3 Westen) und Abstand des Baulochs von der Feldmitte zur geschlossenen Seite (wie `HOLE_Z` in burrow.ts) */
const BURROW_DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const BURROW_HOLE = 0.086;
/** So weit steht Nutrotto vor einer Karotte auf seinem eigenen Feld hinter deren Mitte (Meter), damit er nicht in den Blättern steht. */
export const CARROT_STANCE = 0.62;
/** Weicher Anlauf des Versatzes: 0 bis `-k`, quadratisch bis `k`, danach linear (stetig, auch in der Geschwindigkeit) */
const stanceBump = (x: number, k = 0.15) => (x <= -k ? 0 : x >= k ? x : ((x + k) * (x + k)) / (4 * k));
const BOW = { drop: 0.06, forward: 0, pitch: 0.35, head: -0.3, arm: 0.85, elbow: 0.35, holdArm: 1.2, holdElbow: 0, leaf: 0.24, tilt: 0.3, gather: 0.8, back: 0.15, droop: 0.6, close: 0.35, lean: 1.0 };
/** Ab diesem Fortschritt des Ziehens tritt Nutrotto zur Feldmitte vor (zwei Schritte) */
const PULL_STEP = 0.74;
/** Abstand (Felder) der Schwanzsegmente zur Außenkante des Feldes und kleinster Maßstab, auf den er sich zusammenzieht */
export const TAIL_MARGIN = 0.04;
/** So weit (Anteil) darf der Schwanz höchstens zusammengezogen werden */
const TAIL_MIN_SCALE = 0.1;
const TAIL_PULL = [0, 0.15, 0.4, 0.7, 1, 1];
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => {
  const p = clamp(value);
  return p * p * (3 - 2 * p);
};
const phase = (p: number, start: number, end: number) =>
  ease((p - start) / (end - start));
const angle = (direction: number) => (-direction * Math.PI) / 2;

const idleLooks = [
  [1, 0.25, 0.45],
  [-0.85, 0.65, -0.65],
  [0.55, -0.55, 0.8],
  [-1, -0.2, -0.35],
  [0.3, 0.8, 0.6],
] as const;

function idleLook(time: number) {
  const t = Math.max(0, time);
  const look = idleLooks[Math.floor(t / 4.8) % idleLooks.length];
  const p = t % 4.8;
  // A quick glance, a quiet hold, then a slower return to looking ahead.
  const amount = phase(p, 0.45, 0.8) * (1 - phase(p, 2.5, 3.5));
  return { x: look[0] * amount, y: look[1] * amount, tilt: look[2] * amount };
}

function idleBlink(time: number) {
  const t = Math.max(0, time) % 20.4;
  // Uneven pauses and an occasional double blink avoid a metronomic idle.
  let closure = 0;
  for (const start of [2.7, 6.6, 6.89, 11.5, 16.1]) {
    const p = (t - start) / 0.18;
    if (p > 0 && p < 1) closure = Math.max(closure, Math.sin(p * Math.PI));
  }
  return 1 - closure * 0.96;
}

/** Actions finish before the interpreter advances; reset cancels every pending pose. */
export class NutrottoAnimation {
  private observed: WorldState;
  private displayed: WorldState;
  private active?: Motion;
  private queue: Motion[] = [];
  private busy = false;
  private time = 0;
  private idleWeight = 1;
  /** Beginn des Jubels (Zeit der Szene), solange der Erfolg angezeigt wird; siehe nutrottoCheer.ts */
  private cheerSince?: number;
  private grip = new THREE.Vector3();
  private leftPaw = new THREE.Vector3();
  private rightPaw = new THREE.Vector3();
  private carrotCentre = new THREE.Vector3();
  private lastFrame: AnimationFrame;
  private mouthBundle: THREE.Mesh;
  /** Kratzspuren der Kufen auf dem Eis (verblassen nach etwa einer Sekunde) */
  private scratches: { mesh: THREE.Mesh; born: number }[] = [];
  private scratchNext = 0;
  private scratchLast = -1;
  private footMatrix = new THREE.Matrix4();
  private slide = restSlidePose();
  private groundPose = restGroundTurn();
  /** Ruhelage der Beine (x/z im Rumpf); die Drehung auf festem Boden versetzt sie nur zeitweise */
  private legRest: { x: number; z: number }[];
  private options: AnimationOptions;
  private tailPoint = new THREE.Vector3();
  /** Höhe (Meter) des Bodens unter Nutrotto im zuletzt gezeigten Bild (für die Ich-Kamera und die Spuren) */
  private groundY = 0;
  /**
   * Leichtes Umherschauen für die Ich-Kamera, synchron zum Leerlauf des Kopfes (Blickwechsel, Atmen);
   * nur wenige Grad, 0 bei Bewegung und bei reduzierter Bewegung.
   */
  readonly look = { yaw: 0, pitch: 0, roll: 0, lift: 0 };

  constructor(
    private rig: NutrottoRig,
    private carrots: Map<string, THREE.Group>,
    private burst: THREE.Group,
    private offsetX: number,
    private offsetZ: number,
    initial: WorldState,
    private reducedMotion: boolean,
    private onBusyChange: (busy: boolean) => void,
    options: AnimationOptions = {},
  ) {
    this.options = options;
    // Rampe: die ganze Figur lehnt sich um die Querachse, nachdem sie sich um die Hochachse gedreht hat
    rig.group.rotation.order = "YXZ";
    this.legRest = rig.legs.map((leg) => ({ x: leg.position.x, z: leg.position.z }));
    // Schilfbündel im Maul (nur beim Bauen einer Schilfbrücke sichtbar)
    let bundle = rig.head.getObjectByName("mouth-bundle") as THREE.Mesh | undefined;
    if (!bundle) {
      bundle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 7), new THREE.MeshStandardMaterial({ color: "#a8b86a", roughness: 0.9 }));
      bundle.name = "mouth-bundle";
      bundle.rotation.z = Math.PI / 2;
      bundle.position.set(0, -0.2, -0.33);
      bundle.visible = false;
      bundle.castShadow = true;
      rig.head.add(bundle);
    }
    this.mouthBundle = bundle;
    this.observed = initial;
    this.displayed = initial;
    this.lastFrame = { state: initial };
    this.update(0, 0, 1);
  }

  /** Schlender-Faktor (1, 1,5 oder 2), siehe `AnimationOptions.walkPace` */
  private get walkPace() {
    const pace = this.options.walkPace ?? 1;
    return pace === 1.5 || pace === 2 ? pace : 1;
  }

  get isBusy() {
    return this.busy;
  }

  private setBusy(value: boolean) {
    if (value !== this.busy) {
      this.busy = value;
      this.onBusyChange(value);
    }
  }

  /** Anteil der Gleit-Haltung (0 bis 1) im zuletzt gezeigten Bild; 0, solange er auf festem Boden Anlauf nimmt */
  get slideWeight() {
    return this.slide.weight;
  }

  get frame(): AnimationFrame {
    return this.lastFrame;
  }

  /** Höhe (Meter) des Bodens unter Nutrotto im zuletzt gezeigten Bild */
  get ground() {
    return this.groundY;
  }

  /** Höhe der Ebene des Feldes, auf dem der Punkt liegt (Meter; ohne Höhen 0) */
  private level(x: number, z: number) {
    return this.options.heightOf?.(Math.round(x), Math.round(z)) ?? 0;
  }

  /** Liegt der Punkt (Feldkoordinaten) im Bereich einer gekippten Rampe? Ort `s` entlang der Platte (0 in der Mitte des Torfeldes, +z zur Wand). */
  private rampPlace(x: number, z: number, state: WorldState) {
    for (const ramp of this.options.ramps ?? []) {
      if (!(state.eaten ?? []).includes(ramp.id)) continue;
      const [dx, dz] = BURROW_DIRS[ramp.direction];
      const rx = x - ramp.x,
        rz = z - ramp.z;
      const s = rx * dx + rz * dz;
      const lateral = -rx * dz + rz * dx;
      if (Math.abs(lateral) <= 0.5 + 1e-9 && s >= -0.6 && s <= 1.0) return { ramp, s, dx, dz };
    }
    return undefined;
  }

  /** Bodenhöhe (Meter) an einem Punkt in Feldkoordinaten: Ebene des Feldes, auf der Rampe die schräge Platte. */
  private surfaceAt(x: number, z: number, state: WorldState) {
    if (this.options.ramps?.length) {
      const place = this.rampPlace(x, z, state);
      if (place && place.s >= -0.5 && place.s <= 0.5) return this.level(place.ramp.x, place.ramp.z) + rampHeight(place.s);
    }
    return this.level(x, z);
  }

  /**
   * Füße auf dem Boden: Beim Laufen kippen die Füße mit dem Bein, Zehen und Ferse tauchten dabei bis zu 3 cm in das Feld ein.
   * Jeder Fuß wird so weit angehoben, dass sein tiefster Punkt nicht unter der Feldoberfläche liegt (Eis: 0,151, sonst `GROUND`).
   * Der tiefste Punkt einer Ellipsoid-Kugel ist genau berechenbar (Mittelpunkt minus Länge der y-Zeile der Matrix).
   */
  private groundFeet(state: WorldState, lift = false, pass = 0) {
    const rig = this.rig;
    rig.group.updateWorldMatrix(true, true);
    const e = this.footMatrix;
    // Auf der Rampe tragen beide Beine den Körper: erst die ganze Figur anheben, nur der Rest hebt das einzelne Bein.
    const deficits: { leg: THREE.Group; deficit: number }[] = [];
    for (const leg of rig.legs) {
      let lowest = Infinity;
      let atX = 0,
        atZ = 0;
      leg.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || object.geometry.type !== "SphereGeometry") return;
        e.copy(object.matrixWorld).elements;
        const m = e.elements;
        const low = m[13] - Math.hypot(m[1], m[5], m[9]);
        if (low < lowest) {
          lowest = low;
          atX = m[12];
          atZ = m[14];
        }
      });
      if (!isFinite(lowest)) continue;
      const tileX = Math.round(atX + this.offsetX),
        tileZ = Math.round(atZ + this.offsetZ);
      const surface = (this.options.isIce?.(tileX, tileZ) ? ICE_TOP : GROUND) + this.surfaceAt(atX + this.offsetX, atZ + this.offsetZ, state);
      const deficit = surface - 0.001 - lowest;
      deficits.push({ leg, deficit });
    }
    const common = lift && deficits.length ? Math.max(0, Math.min(...deficits.map((item) => item.deficit))) : 0;
    if (common > 0) {
      rig.group.position.y += common;
      rig.group.updateWorldMatrix(true, true);
    }
    for (const { leg, deficit } of deficits) {
      const rest = deficit - common;
      if (rest > 0) {
        // in Weltrichtung angehoben (Nutrottos Gruppe ist gleichmäßig skaliert)
        // (die vorgelehnte Figur dreht die Beinachse: nur der Anteil cos(Neigung) hebt senkrecht)
        leg.position.y += rest / (rig.group.scale.y * Math.max(0.3, Math.cos(rig.group.rotation.x)));
        leg.updateMatrixWorld(true);
      }
    }
    // auf der schrägen Rampe verschiebt das Anheben entlang der geneigten Achse den Fuß etwas: ein zweiter Durchgang gleicht es aus
    if (lift && pass === 0) this.groundFeet(state, false, 1);
  }

  /** Feine helle Spuren hinter den Füßen beim Rutschen; `skating` wahr, solange er auf dem Eis gleitet. */
  private updateScratches(time: number, skating: boolean) {
    const parent = this.rig.group.parent;
    if (!parent || this.reducedMotion) return;
    if (!this.scratches.length) {
      const geometry = new THREE.PlaneGeometry(0.26, 0.012);
      for (let i = 0; i < 28; i++) {
        const mesh = new THREE.Mesh(
          geometry,
          new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
        );
        mesh.rotation.order = "YXZ";
        mesh.visible = false;
        mesh.renderOrder = 2;
        parent.add(mesh);
        this.scratches.push({ mesh, born: -10 });
      }
    }
    if (skating && time - this.scratchLast > 0.06) {
      this.scratchLast = time;
      const yaw = this.rig.group.rotation.y;
      for (const side of [-1, 1]) {
        const item = this.scratches[this.scratchNext++ % this.scratches.length];
        item.born = time;
        item.mesh.position.set(
          this.rig.group.position.x + Math.cos(yaw) * side * 0.09 + Math.sin(yaw) * 0.12,
          GROUND + 0.006 + this.groundY,
          this.rig.group.position.z - Math.sin(yaw) * side * 0.09 + Math.cos(yaw) * 0.12,
        );
        item.mesh.rotation.set(-Math.PI / 2, yaw + Math.PI / 2, 0);
      }
    }
    for (const item of this.scratches) {
      const opacity = Math.max(0, 0.42 * (1 - (time - item.born) / 1.1));
      item.mesh.visible = opacity > 0.01;
      (item.mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
    }
  }

  /**
   * Schwanz im eigenen Feld: Alle Schwanzsegmente bleiben innerhalb des Feldes, auf dem Nutrotto steht (zwischen zwei Feldern
   * innerhalb beider), mit `TAIL_MARGIN` Feld Abstand zur Außenkante. Weich: Reicht die Schwanzform darüber hinaus, rollt sie sich
   * stetig zur Wurzel hin zusammen (die Biegung bleibt, nur die Länge nimmt ab; Maßstab per Halbierung gesucht).
   */
  private clampTail(region: Rect | undefined) {
    const tail = this.rig.tail;
    if (!tail.length) return;
    if (!region) {
      tail.forEach(({ joint }, i) => { if (i > 0) joint.position.z = 0.15; });
      return;
    }
    const lowX = region.lowX + TAIL_MARGIN,
      highX = region.highX - TAIL_MARGIN,
      lowZ = region.lowZ + TAIL_MARGIN,
      highZ = region.highZ - TAIL_MARGIN;
    const root = tail[0].joint;
    const point = this.tailPoint;
    // Zusammenziehen: die Segmente werden kürzer, nahe der Wurzel kaum, zur Spitze hin stärker (die Biegewinkel bleiben)
    const pull = (t: number) =>
      tail.forEach(({ joint }, i) => {
        if (i === 0) return;
        const w = TAIL_PULL[Math.min(i, TAIL_PULL.length - 1)];
        joint.position.z = 0.15 * (1 - (1 - t) * w);
      });
    const inside = () => {
      root.updateMatrixWorld(true);
      for (let i = 0; i < tail.length; i++) {
        tail[i].joint.getWorldPosition(point);
        if (point.x < lowX || point.x > highX || point.z < lowZ || point.z > highZ) return false;
      }
      // Spitze: eine Segmentlänge über das letzte Gelenk hinaus
      point.set(0, 0, tail[tail.length - 1].joint.position.z).applyMatrix4(tail[tail.length - 1].joint.matrixWorld);
      return !(point.x < lowX || point.x > highX || point.z < lowZ || point.z > highZ);
    };
    this.rig.group.updateWorldMatrix(true, false);
    pull(1);
    if (inside()) return;
    // Die Kurve bleibt, wie sie ist (weiche Biegung, gleiche Winkel); sie wird nur zur Wurzel hin zusammengezogen.
    pull(1);
    let low = TAIL_MIN_SCALE,
      high = 1;
    for (let k = 0; k < 9; k++) {
      const mid = (low + high) / 2;
      pull(mid);
      if (inside()) low = mid;
      else high = mid;
    }
    pull(low);
    root.updateMatrixWorld(true);
  }

  /**
   * Bereich (Weltkoordinaten der Insel), in dem der Schwanz bleiben soll: im Stand das eigene Feld, bei einem Schritt das Feld
   * davor, beide zusammen und das Zielfeld, stetig ineinander überblendet (damit die Einrollung nie springt); bei einem Weg über
   * mehrere Felder der Bereich der Strecke um die Figur, am Ende ins Zielfeld überblendet.
   */
  private tailRegion(motion: Motion | undefined, state: WorldState, p: number, walkX: number, walkZ: number, bodyX: number, bodyZ: number): Rect | undefined {
    const body: Rect = { lowX: bodyX - this.offsetX - 0.5, highX: bodyX - this.offsetX + 0.5, lowZ: bodyZ - this.offsetZ - 0.5, highZ: bodyZ - this.offsetZ + 0.5 };
    const region = this.tailRegionOf(motion, state, p, walkX, walkZ);
    // steht Nutrotto neben der Feldmitte (vor einer Karotte hinter ihr), gilt auch das Feld rund um seinen Platz
    return region && { lowX: Math.min(region.lowX, body.lowX), highX: Math.max(region.highX, body.highX), lowZ: Math.min(region.lowZ, body.lowZ), highZ: Math.max(region.highZ, body.highZ) };
  }

  private tailRegionOf(motion: Motion | undefined, state: WorldState, p: number, walkX: number, walkZ: number): Rect | undefined {
    const cell = (x: number, z: number): Rect => ({ lowX: x - this.offsetX - 0.5, highX: x - this.offsetX + 0.5, lowZ: z - this.offsetZ - 0.5, highZ: z - this.offsetZ + 0.5 });
    const join = (a: Rect, b: Rect): Rect => ({ lowX: Math.min(a.lowX, b.lowX), highX: Math.max(a.highX, b.highX), lowZ: Math.min(a.lowZ, b.lowZ), highZ: Math.max(a.highZ, b.highZ) });
    const mixRect = (a: Rect, b: Rect, t: number): Rect => ({ lowX: a.lowX + (b.lowX - a.lowX) * t, highX: a.highX + (b.highX - a.highX) * t, lowZ: a.lowZ + (b.lowZ - a.lowZ) * t, highZ: a.highZ + (b.highZ - a.highZ) * t });
    if (!motion) return cell(state.x, state.z);
    const from = cell(motion.from.x, motion.from.z);
    const to = cell(motion.to.x, motion.to.z);
    if (motion.kind === "route" && motion.trailCells) {
      // Strecke: Umgebung der Figur (1,3 Felder) innerhalb der Felder des Weges, am Anfang aus dem Startfeld, am Ende ins Zielfeld
      const trail = motion.trailCells.map((c) => cell(c.x, c.z)).reduce(join);
      const px = walkX - this.offsetX,
        pz = walkZ - this.offsetZ;
      const near: Rect = { lowX: Math.max(trail.lowX, px - 1.3), highX: Math.min(trail.highX, px + 1.3), lowZ: Math.max(trail.lowZ, pz - 1.3), highZ: Math.min(trail.highZ, pz + 1.3) };
      const clock = p * motion.duration;
      return mixRect(mixRect(from, near, smoothstep(clock, 0, 0.6)), to, smoothstep(clock, motion.duration - 0.7, motion.duration));
    }
    const both = join(from, to);
    return mixRect(mixRect(from, both, smoothstep(p, 0, 0.45)), to, smoothstep(p, 0.55, 1));
  }

  /** Dauer eines Schritts aufs Nachbarfeld: auf der Rampe langsamer (hinauf Klettern, hinunter vorsichtig). */
  private walkDuration(from: WorldState, to: WorldState) {
    const pace = 0.64 * this.walkPace;
    for (const ramp of this.options.ramps ?? []) {
      if (!(to.eaten ?? []).includes(ramp.id)) continue;
      const touches = (from.x === ramp.x && from.z === ramp.z) || (to.x === ramp.x && to.z === ramp.z);
      if (!touches) continue;
      const [dx, dz] = BURROW_DIRS[ramp.direction];
      const up = (to.x - from.x) * dx + (to.z - from.z) * dz > 0;
      return (up ? 1.55 : 1.25) * this.walkPace;
    }
    return pace;
  }

  /** Weg mit Rutschen oder Bau in Abschnitte teilen; `undefined`, wenn es ein gewöhnlicher Schritt ist. */
  private planRoute(from: WorldState, to: WorldState) {
    const trail = to.trail;
    if (!trail || trail.length < 2) return undefined;
    const first = trail[0];
    const last = trail[trail.length - 1];
    if (first.x !== from.x || first.z !== from.z || last.x !== to.x || last.z !== to.z)
      return undefined;
    const ice = this.options.isIce ?? (() => false);
    const legs: RouteLeg[] = [];
    let t = 0;
    let sliding = false;
    for (let i = 0; i < trail.length - 1; i++) {
      const a = trail[i];
      const b = trail[i + 1];
      if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) === 1) {
        const slide = ice(a.x, a.z) || ice(b.x, b.z);
        const length = slide ? 0.4 : 0.6;
        const leg: RouteLeg = { kind: "glide", from: a, to: b, start: t, end: t + length, slide, runUp: slide && !ice(a.x, a.z) && i === 0, runOff: slide && ice(a.x, a.z) && !ice(b.x, b.z) };
        // Höhen: eine Stufe hinunter ist ein Hüpfer (auch mitten im Rutschen)
        const drop = this.level(a.x, a.z) - this.level(b.x, b.z);
        if (drop > 0.01) leg.drop = drop;
        legs.push(leg);
        t += length;
        sliding ||= slide;
      } else {
        // Ein Bau: am Eingang abtauchen, am Partnerloch auftauchen.
        legs.push({ kind: "dive", from: a, to: a, start: t, end: t + 0.6, slide: false, open: this.options.burrowOpening?.(a.x, a.z) });
        t += 0.6;
        legs.push({ kind: "emerge", from: b, to: b, start: t, end: t + 0.75, slide: false, open: this.options.burrowOpening?.(b.x, b.z), level: this.level(b.x, b.z) });
        t += 0.75;
      }
    }
    if (legs.length === 1 && legs[0].kind === "glide" && !legs[0].slide) return undefined;
    // Rutschweg ohne Bau: Zeiten aus dem Bewegungsplan (sanft beschleunigen, begrenzte Höchstgeschwindigkeit); die Abspieldauer
    // ergibt sich daraus, die Engine bleibt unverändert
    if (sliding && legs.every((leg) => leg.kind === "glide")) {
      const plan = planIceRun(legs.length, !!legs[0].runUp, !!legs[legs.length - 1].runOff, ice(first.x, first.z));
      const count = plan.samples.length - 1;
      legs.forEach((leg, k) => {
        let index = 0;
        while (index < count && plan.samples[index] * legs.length < k + 1 - 1e-6) index++;
        leg.start = k ? legs[k - 1].end : 0;
        leg.end = k === legs.length - 1 ? plan.duration : index * plan.step;
      });
      legs[0].plan = plan;
      t = plan.duration;
      const tail = legs[legs.length - 1].runOff ? ICE_TAIL.ground : ICE_TAIL.ice;
      legs.push({ kind: "skid", from: last, to: last, start: t, end: t + tail, slide: true });
      t += tail;
    } else if (sliding) {
      legs.push({ kind: "skid", from: last, to: last, start: t, end: t + 0.55, slide: true });
      t += 0.55;
    }
    const runs = makeRuns(legs);
    // Hüpfer im Rutschen: Der Sinkflug beginnt, wenn das Hinterteil die Kante verlässt (Körpermitte ein Stück hinter der Kante)
    let hopEnd = 0;
    legs.forEach((leg, index) => {
      if (!leg.drop) return;
      const run = runs.find((item) => index >= item.first && index <= item.last);
      let at = leg.start + (leg.end - leg.start) * 0.75;
      if (run) {
        const fields = run.points.length - 1;
        const goal = index - run.first + 0.78;
        at = run.end;
        for (let clock = run.start; clock <= run.end; clock += 0.005)
          if (runFraction(run, clock) * fields >= goal) {
            at = clock;
            break;
          }
      }
      leg.fallAt = at;
      hopEnd = Math.max(hopEnd, at + SLIDE_HOP_FALL + 0.5);
    });
    t = Math.max(t, hopEnd);
    let info: IceInfo | undefined;
    if (sliding) {
      const startsOnIce = ice(first.x, first.z);
      const firstGlide = legs.find((leg) => leg.kind === "glide" && leg.slide);
      let iceStart = firstGlide?.start ?? 0;
      // Vom festen Boden: Anlauf bis zur Feldkante (halbes Feld), erst dort beginnt das Gleiten
      const run = runs.find((item) => legs[item.first] === firstGlide);
      if (!startsOnIce && run && firstGlide === legs[run.first]) {
        const fields = run.points.length - 1;
        for (let at = run.start; at <= run.end; at += 0.005)
          if (runFraction(run, at) * fields >= 0.5) {
            iceStart = at;
            break;
          }
      }
      const lastRun = runs[runs.length - 1];
      const endsOnIce = ice(last.x, last.z);
      // Ende auf festem Boden: wann die Körpermitte die Kante vom Eis zur Erde überschreitet (ein halbes Feld vor dem Ziel)
      let iceEnd: number | undefined;
      if (!endsOnIce && lastRun) {
        const fields = lastRun.points.length - 1;
        for (let at = lastRun.start; at <= lastRun.end; at += 0.005)
          if (runFraction(lastRun, at) * fields >= fields - 0.5) {
            iceEnd = at;
            break;
          }
      }
      // Start auf dem Eis: erst Trippelschritte, das Gleiten beginnt mit dem Abstoßen danach
      const shuffle = legs[0].plan?.shuffle;
      if (shuffle) iceStart = shuffle.until;
      info = { startsOnIce, endsOnIce, iceStart, arrive: lastRun ? lastRun.end : undefined, iceEnd, shuffle };
    }
    return { legs, duration: t, runs, ice: info };
  }

  observe(next: WorldState) {
    const previous = this.observed;
    this.observed = next;
    if (next.status === "ready" || this.reducedMotion) {
      this.active = undefined;
      this.queue = [];
      this.displayed = next;
      this.setBusy(false);
      this.update(0, this.time, 1);
      return;
    }
    const carrot = next.collected.find(
      (key) => !previous.collected.includes(key),
    );
    const newBack = (next.back ?? []).filter(
      (number) => !(previous.back ?? []).includes(number),
    );
    const newNest = (next.inNest ?? []).filter(
      (number) => !(previous.inNest ?? []).includes(number),
    );
    const eaten = (next.eaten ?? []).find(
      (id) => !(previous.eaten ?? []).includes(id),
    );
    const builtKey = (next.built ?? []).find(
      (key) => !(previous.built ?? []).includes(key),
    );
    const moved = next.x !== previous.x || next.z !== previous.z;
    // Höhen: Hüpfer eine Stufe hinunter (ohne Rutschen) und Schritte, die an der Kante oder Wand enden
    const hopStep =
      moved && (next.trailKinds ? next.trailKinds.length === 1 && next.trailKinds[0] === "hop" : this.level(previous.x, previous.z) - this.level(next.x, next.z) > 0.01);
    const blockedBy = !moved && next.status === "error" && previous.status !== "error" ? next.error?.code : undefined;
    // Drehen auf dem Eis dauert länger (vorsichtig in vielen kleinen Schritten); die Engine bleibt unverändert
    const turnOnIce = !moved && next.direction !== previous.direction && !!this.options.isIce?.(previous.x, previous.z);
    const route = moved ? this.planRoute(previous, next) : undefined;
    // Eine Karotte auf dem eigenen Feld wird herausgezogen, eine davor fliegt in die Pfoten.
    const kind: MotionKind | undefined = carrot
      ? carrot === `${previous.x},${previous.z}`
        ? "pull"
        : "collect"
      : newBack.length
        ? "pickup"
        : newNest.length
          ? "putdown"
          : eaten
            ? "eat"
            : (next.built?.length ?? 0) !== (previous.built?.length ?? 0)
              ? "build"
              : (next.activated ?? []).join(",") !==
                    (previous.activated ?? []).join(",") ||
                  (next.serviced ?? []).join(",") !==
                    (previous.serviced ?? []).join(",")
                ? "interact"
                : route
                  ? "route"
                  : hopStep
                    ? "hop"
                    : moved
                      ? "walk"
                      : blockedBy === "height_wall" || blockedBy === "ramp_side"
                        ? "bump"
                        : blockedBy === "too_deep"
                          ? "hesitate"
                          : next.direction !== previous.direction
                            ? "turn"
                            : undefined;
    if (kind) {
      const duration =
        kind === "route"
          ? route!.duration
          : kind === "collect"
            ? 1.05
            : kind === "pull"
              ? 1.75
              : kind === "pickup"
                ? 1.9
                : kind === "putdown"
                  ? 1.0 + 0.55 * newNest.length
                  : kind === "eat"
                    ? 2.9
                    : kind === "hop"
                      ? HOP_DURATION
                      : kind === "bump"
                        ? BUMP_DURATION
                        : kind === "hesitate"
                          ? TOO_DEEP_DURATION
                          : kind === "walk"
                            ? this.walkDuration(previous, next)
                      : kind === "build"
                        ? this.options.reedBuild
                          ? 2.8
                          : 0.8
                        : kind === "interact"
                          ? 0.65
                          : turnOnIce
                            ? ICE_TURN_DURATION
                            : 0.46;
      this.queue.push({
        kind,
        from: previous,
        to: next,
        progress: 0,
        duration,
        carrot,
        legs: route?.legs,
        runs: route?.runs,
        ice: route?.ice,
        newBack,
        newNest,
        eaten,
        builtKey,
        trailCells: route ? (next.trail ?? []) : undefined,
      });
      this.active ??= this.queue.shift();
      this.setBusy(true);
    } else if (!this.active) {
      this.displayed = next;
    }
  }

  /** Steht auf dem Feld des Zustands eine Karotte, die noch nicht gesammelt (und nicht zertreten) ist? */
  private carrotAlive(state: WorldState) {
    const key = `${state.x},${state.z}`;
    return !!this.options.carrotStance && this.carrots.has(key) && !state.collected.includes(key) && !(state.crushed ?? []).includes(key);
  }

  /**
   * Halt auf dem eigenen Feld als Versatz von der Feldmitte (Welt): vor einer stehenden Karotte hinter ihr (in Blickrichtung
   * `yaw`), sonst keiner (nach dem Ziehen geht er in den letzten Schritten zur Feldmitte).
   */
  private stanceAt(state: WorldState, yaw: number): [number, number] | undefined {
    if (this.carrotAlive(state)) return [Math.sin(yaw) * CARROT_STANCE, Math.cos(yaw) * CARROT_STANCE];
    return undefined;
  }

  update(delta: number, time: number, speed: number) {
    this.time = time;
    const motion = this.active;
    if (motion)
      motion.progress = clamp(
        motion.progress + (delta * speed) / motion.duration,
      );
    const p = motion?.progress ?? 0;
    const envelope = Math.sin(p * Math.PI);
    const walking = motion?.kind === "walk";
    const turning = motion?.kind === "turn";
    const collecting = motion?.kind === "collect";
    const pulling = motion?.kind === "pull";
    const picking = motion?.kind === "pickup";
    const putting = motion?.kind === "putdown";
    const eating = motion?.kind === "eat";
    const routing = motion?.kind === "route";
    const building = motion?.kind === "build";
    // Höhen: Hüpfer hinunter, Zögern vor zu tiefer Kante, Anstoßen an der Wand (eigene Choreografien, siehe nutrottoHop.ts / nutrottoBump.ts)
    let heightFrame: HopFrame | undefined;
    if (motion?.kind === "hop") heightFrame = hopFrame(p, Math.max(0.1, this.level(motion.from.x, motion.from.z) - this.level(motion.to.x, motion.to.z)));
    else if (motion?.kind === "hesitate") heightFrame = tooDeepFrame(p);
    else if (motion?.kind === "bump") {
      const frame = bumpFrame(p);
      heightFrame = { travel: frame.travel, rise: 0, steps: frame.steps, air: false, pose: frame.pose };
    }
    const working =
      collecting || pulling || eating || building || motion?.kind === "interact";
    const state = motion?.from ?? this.displayed;
    const rig = this.rig;
    const idle = this.reducedMotion ? 0 : 1;
    this.idleWeight = this.reducedMotion
      ? 0
      : THREE.MathUtils.lerp(
          this.idleWeight,
          motion ? 0 : 1,
          1 - Math.exp(-Math.max(0, delta) / 0.12),
        );
    const gaze = idleLook(time);
    const headLook = idleLook(time - 0.22);
    const looking = this.idleWeight;
    const breathing = Math.sin(time * 2.2) * idle;

    // Weg mit Rutschen/Bau: Abschnitt und Ort zu diesem Zeitpunkt.
    let leg: RouteLeg | undefined;
    let legP = 0;
    let routeX = state.x,
      routeZ = state.z;
    let sinkAmount = 0;
    let routeSteps = false;
    let walkWeight = 1;
    if (routing && motion!.legs) {
      const clock = p * motion!.duration;
      leg = motion!.legs.find((item) => clock <= item.end) ?? motion!.legs[motion!.legs.length - 1];
      legP = clamp((clock - leg.start) / (leg.end - leg.start));
      const index = motion!.legs.indexOf(leg);
      // Anlauf: vom festen Boden aufs Eis läuft er bis zur Feldkante (Pfoten im Wechsel), erst dann gleitet er.
      const runUp = motion!.ice && !motion!.ice.startsOnIce ? motion!.ice.iceStart : -1;
      const walky = (t: number) => {
        const at = Math.max(0, Math.min(motion!.duration, t));
        if (at < runUp) return 1;
        // vom Eis auf festen Boden: ab der Kante greifen die Füße, er bremst mit Schritten
        if (motion!.ice?.iceEnd !== undefined && at >= motion!.ice.iceEnd) return 1;
        const item = motion!.legs!.find((other) => at <= other.end) ?? motion!.legs![motion!.legs!.length - 1];
        return item.kind === "glide" && !item.slide ? 1 : 0;
      };
      // am Anfang und Ende des Wegs aus der Ruhe heraus bzw. in sie hinein (kein Sprung in die Schrittpose)
      walkWeight = smoothAt(walky, clock, runUp > 0 || motion!.ice?.iceEnd !== undefined ? 0.1 : SMOOTH) * phase(clock, 0, runUp > 0 ? 0.22 : 0.25) * phase(motion!.duration - clock, 0, 0.25);
      routeSteps = walkWeight > 0;
      // Ort aus dem Lauf, der gerade läuft (ein vorsichtiger Schritt aufs Eis reicht in die Auslaufzeit hinein)
      const covering = motion!.runs?.find((item) => clock >= item.start && clock <= item.end);
      if (covering && leg.kind === "skid") {
        const distance = runFraction(covering, clock) * (covering.points.length - 1);
        const k = Math.min(covering.points.length - 2, Math.floor(distance));
        routeX = THREE.MathUtils.lerp(covering.points[k].x, covering.points[k + 1].x, distance - k);
        routeZ = THREE.MathUtils.lerp(covering.points[k].z, covering.points[k + 1].z, distance - k);
      } else if (leg.kind === "glide") {
        const run = motion!.runs?.find((item) => index >= item.first && index <= item.last);
        if (run) {
          const distance = runFraction(run, clock) * (run.points.length - 1);
          const k = Math.min(run.points.length - 2, Math.floor(distance));
          routeX = THREE.MathUtils.lerp(run.points[k].x, run.points[k + 1].x, distance - k);
          routeZ = THREE.MathUtils.lerp(run.points[k].z, run.points[k + 1].z, distance - k);
        } else {
          routeX = leg.from.x;
          routeZ = leg.from.z;
        }
        // Laufen und Gleiten gehen ineinander über: die Schritte blenden über etwa 0,2 s aus bzw. ein.
      } else {
        routeX = leg.from.x;
        routeZ = leg.from.z;
        if (leg.kind === "dive") sinkAmount = ease(legP);
        if (leg.kind === "emerge") sinkAmount = 1 - ease(legP);
        // Das Loch liegt etwas zur geschlossenen Seite: er taucht dorthin ab und klettert beim Auftauchen die Rampe zur Mitte hinauf
        if ((leg.kind === "dive" || leg.kind === "emerge") && leg.open !== undefined) {
          const away = leg.kind === "dive" ? ease(legP) : 1 - ease(legP);
          routeX -= BURROW_DIRS[leg.open][0] * BURROW_HOLE * away;
          routeZ -= BURROW_DIRS[leg.open][1] * BURROW_HOLE * away;
        }
      }
    }
    // Rutschen auf dem Eis: eine durchgehende Choreografie (Anlauf, Gleiten mit Balancieren, Missgeschick, Abbremsen mit
    // Nachschwingen), die stetig aus der Ruhe kommt und in sie zurückkehrt (siehe nutrottoSlide.ts). Bei reduzierter Bewegung
    // gleitet er nur.
    const slide = this.slide;
    Object.assign(slide, restSlidePose());
    const onIce = (x: number, z: number) => !!this.options.isIce?.(Math.round(x), Math.round(z));
    if (!this.reducedMotion) {
      const from = motion?.from ?? state;
      const side = (from.x + from.z + from.direction) % 2 ? 1 : -1;
      const clock = p * (motion?.duration ?? 0);
      let stance = onIce(state.x, state.z) ? 1 : 0;
      if (routing && motion!.legs && motion!.ice) {
        slidePose(motion!.legs, motion!.duration, clock, side, slide, motion!.ice);
        // Stehen auf dem Eis (wackelig, mit Trippeln) blendet zu Beginn aus und am Ende ein, wenn er auf dem Eis hält
        stance = (motion!.ice.startsOnIce ? 1 - phase(clock, 0, 0.35) : 0) + (motion!.ice.endsOnIce ? phase(clock, slide.stop, motion!.duration) : 0);
      } else if (routing) stance = 0;
      if (stance > 0) addIceStance(slide, time, stance, turning && onIce(state.x, state.z) ? iceTurnStanceSteps(p) : 1);
      // Drehen auf dem Eis: vorsichtig tippeln, etwas wackelig, kurz mit den Armen balancieren
      if (turning && onIce(state.x, state.z)) addIceTurn(slide, p, side);
    }
    // Anlauf aufs Eis: Pfoten im Wechsel, etwas schneller werdend (ein einzelner Schritt aufs Eis ist vorsichtiger)
    const runUpGait = routing && motion!.ice && !motion!.ice.startsOnIce;
    const routeClock = routing ? p * motion!.duration : 0;
    // Die Schritte sind so verteilt, dass genau an der Feldkante die Beine nebeneinander stehen (letztes Abstoßen), dort blendet
    // das Gleiten ein; die Schrittfolge wird dabei etwas schneller.
    const routeGait = (clock: number) => {
      if (!runUpGait) return clock * 6.25;
      const edge = Math.max(0.05, motion!.ice!.iceStart);
      const rate = motion!.legs!.filter((item) => item.kind === "glide").length > 1 ? 16 : 11;
      const halves = Math.max(2, Math.round((edge * rate) / Math.PI));
      const u = clock / edge;
      // nach der Kante läuft der Schrittzyklus mit einem letzten halben Schritt aus (ohne Knick; endet mit den Füßen
      // nebeneinander, ohne Federn)
      return u <= 1 ? Math.PI * halves * (0.8 * u + 0.2 * u * u) : Math.PI * halves + Math.PI * (1 - Math.exp(-1.2 * halves * (u - 1)));
    };
    // Beim Vortreten nach dem Ziehen: zwei Schritte, sanft ein und aus
    const pullU = pulling ? clamp((p - PULL_STEP) / (1 - PULL_STEP)) : 0;
    const pullStep = Math.sin(pullU * Math.PI) ** 0.6;
    let gait = heightFrame ? heightFrame.travel * Math.PI * 4 : routing ? routeGait(routeClock) : pulling ? pullU * Math.PI * 2 : p * Math.PI * 4 * (walking ? this.walkPace : 1);
    // Vom Eis auf festen Boden: ab der Kante zwei schnelle Bremsschritte bis zum Stand auf der Feldmitte
    const iceEnd = routing ? motion!.ice?.iceEnd : undefined;
    const runOffSteps = iceEnd !== undefined && routeClock > iceEnd;
    if (runOffSteps) {
      const u = Math.min(1, (routeClock - iceEnd) / Math.max(0.1, motion!.duration - iceEnd));
      gait = routeGait(iceEnd) + Math.PI * 2 * (1 - (1 - u) ** 2);
    }
    const stepping = walking || routeSteps || (pulling && pullStep > 0.001) || (!!heightFrame && heightFrame.steps > 0.001);
    // beim Anlauf wird nur einmal überblendet (Schrittpose ↔ Gleiten), sonst fiele die Schrittweite doppelt ab
    const stepEnvelope = heightFrame ? heightFrame.steps : routing ? (runUpGait ? Math.sqrt(walkWeight) : walkWeight) : pulling ? pullStep : envelope * (walking ? 1 / Math.sqrt(this.walkPace) : 1);
    // Anteil der Schrittpose: beim Gehen ganz, auf einem Weg so viel, wie gerade gelaufen wird (überblendet statt umgeschaltet)
    const stepMix = heightFrame ? heightFrame.steps : walking ? 1 : routeSteps ? (runUpGait ? Math.sqrt(walkWeight) : walkWeight) : pulling ? pullStep : 0;
    const mixStep = (step: number, still: number) => (stepMix >= 1 ? step : stepMix <= 0 ? still : step * stepMix + still * (1 - stepMix));
    const reach = pulling
      ? phase(p, 0.04, 0.3) * (1 - phase(p, 0.72, 0.95))
      : eating
        ? phase(p, 0.12, 0.26) * (1 - phase(p, 0.68, 0.82))
        : working && !(building && this.options.reedBuild)
          ? phase(p, 0, 0.32) * (1 - phase(p, 0.69, 1))
          : 0;
    // Schilfbau: Nutrotto beugt sich nach VORN zum Ufer (drei Runden: Halme abbeißen, Bündel im Maul tragen, aufs Wasser
    // legen), danach klopft er die Matte flach. `bend` beugt den ganzen Körper, `dip` senkt zusätzlich den Kopf.
    const reeding = building && !!this.options.reedBuild;
    let bend = 0,
      dip = 0,
      carry = 0,
      chew = 0,
      pat = 0;
    if (reeding) {
      const a = (p - 0.08) / 0.84;
      // Tief nach vorn gelehnt BLEIBEN: sanft hinein (~0,25 s), die ganze Arbeit über halten, erst am Ende sanft aufrichten.
      bend = phase(p, 0, 0.09) * (1 - phase(p, 0.91, 1));
      const cs = (a - 0.03) / 0.22;
      if (cs > 0 && cs < 3) {
        const u = cs - Math.floor(cs);
        dip = phase(u, 0.02, 0.16) * (1 - phase(u, 0.3, 0.42)) + phase(u, 0.62, 0.74) * (1 - phase(u, 0.9, 1));
        carry = u > 0.36 && u < 0.7 ? 1 : 0;
        chew = u > 0.1 && u < 0.34 ? Math.sin(u * 150) * 0.5 + 0.5 : 0;
      }
      pat = phase(a, 0.7, 0.76) * (1 - phase(a, 0.9, 0.95));
      dip = Math.max(dip, pat * 0.75);
    }
    this.mouthBundle.visible = reeding && carry > 0;
    const pull = collecting
      ? phase(p, 0.35, 0.76)
      : pulling
        ? phase(p, 0.5, 0.72)
        : 0;
    // Tugs vor dem Herausploppen: Nutrotto ruckelt an den Blättern, die Karotte hebt sich ein Stück.
    const liftBack = pulling ? phase(p, 0.5, 0.62) * (1 - phase(p, 0.9, 1)) : 0;
    const tug = pulling ? phase(p, 0.26, 0.5) * (1 - phase(p, 0.5, 0.56)) : 0;
    // Karotte ziehen: Er beugt sich vor (`bow`), greift die Blätter, ruckelt und richtet sich mit der Karotte wieder auf.
    const bow = pulling ? phase(p, 0.02, 0.27) * (1 - phase(p, 0.5, 0.8)) : 0;
    // nach dem Ploppen trägt er die Karotte vor sich (Arme nach vorn und oben, weit weg vom Bauch)
    const hold = pulling ? phase(p, 0.5, 0.74) * (1 - phase(p, 0.97, 1)) : 0;
    // die Pfoten fassen das Blätterbündel: es wird schmaler
    const gather = pulling ? phase(p, 0.3, 0.5) : 0;
    // die Pfoten rücken zusammen und fassen das Bündel
    const grab = pulling ? phase(p, 0.1, 0.3) * (1 - phase(p, 0.97, 1)) : 0;
    const bodyReach = pulling ? 0 : reach;
    const celebrating = !motion && this.observed.status === "success";
    // Jubel: zwei Hüpfer mit hochgerissenen Armen, dann Ruhe (nutrottoCheer.ts); ersetzt das frühere Dauerwippen
    if (!celebrating) this.cheerSince = undefined;
    else if (this.cheerSince === undefined || time < this.cheerSince) this.cheerSince = time;
    const cheer = celebrating ? cheerPose(time - this.cheerSince!, this.reducedMotion) : restCheer();

    const travel = motion ? ease(p) : 0;
    let walkX = motion ? THREE.MathUtils.lerp(state.x, motion.to.x, travel) : state.x;
    let walkZ = motion ? THREE.MathUtils.lerp(state.z, motion.to.z, travel) : state.z;
    if (routing) {
      walkX = routeX;
      walkZ = routeZ;
    }
    if (heightFrame) {
      const [fx, fz] = BURROW_DIRS[state.direction];
      walkX = state.x + fx * heightFrame.travel;
      walkZ = state.z + fz * heightFrame.travel;
    }
    const rotation = angle(state.direction);
    let turn = motion
      ? Math.atan2(
          Math.sin(angle(motion.to.direction) - rotation),
          Math.cos(angle(motion.to.direction) - rotation),
        )
      : 0;
    // Drehen auf festem Boden: Kopf und Oberkörper voraus, Hüfte und Beine folgen, die Füße tapsen im Wechsel (nutrottoTurn.ts)
    const groundTurn = turning && !this.reducedMotion && !onIce(state.x, state.z);
    const gt = this.groundPose;
    Object.assign(gt, restGroundTurn());
    if (groundTurn) addGroundTurn(gt, p, turn);
    // Die Rübe liegt am Feldrand: Nutrotto dreht sich beim Fressen zu ihr und danach wieder zurück.
    let yawExtra = 0;
    if (eating) {
      const side = this.options.turnipSide?.(motion!.eaten!);
      if (side !== undefined) {
        const target = Math.atan2(
          Math.sin(angle(side) - rotation),
          Math.cos(angle(side) - rotation),
        );
        yawExtra = target * phase(p, 0, 0.12) * (1 - phase(p, 0.76, 0.9));
      }
    }
    // Beim Aufnehmen wendet Nutrotto dem Jungtier den Rücken zu (es hüpft in mehreren kleinen Sprüngen hinauf) und dreht
    // sich danach wieder zurück.
    if (picking) {
      const side = this.options.babySide?.(motion!.newBack?.[0] ?? -1);
      if (side !== undefined) {
        const target = Math.atan2(
          Math.sin(angle(side) + Math.PI - rotation),
          Math.cos(angle(side) + Math.PI - rotation),
        );
        yawExtra = target * 0.4 * phase(p, 0, 0.22) * (1 - phase(p, 0.8, 0.97));
      }
    }
    // Beim Ablegen schaut Nutrotto zum Nest.
    let nestLook = 0;
    if (putting) {
      const side = this.options.nestSide?.();
      if (side !== undefined) {
        nestLook = Math.atan2(
          Math.sin(angle(side) - rotation),
          Math.cos(angle(side) - rotation),
        );
        nestLook = THREE.MathUtils.clamp(nestLook, -1.15, 1.15) * phase(p, 0.0, 0.2) * (1 - phase(p, 0.85, 1));
      }
    }
    // Vor einer Karotte auf dem eigenen Feld bleibt er hinter ihr stehen (ihre Blätter reichen nicht in seinen Körper).
    // Nach einem Bau (Auftauchen) schaut er sofort in die Öffnungsrichtung (unter der Erde, unsichtbar), davor behält er seine Richtung
    // Auf dem Eis dreht er vorsichtig: kurz zögern, dann in drei kleinen Schritten mit Pausen, am Ende durchatmen
    const turnTravel = routing && motion!.legs?.some((item) => item.kind === "emerge")
      ? (leg?.kind === "emerge" ? 1 : 0)
      : groundTurn
        ? groundTurnHip(p)
        : turning && !this.reducedMotion && onIce(state.x, state.z)
          ? iceTurnProgress(p)
          : travel;
    // Jubel: im ersten Hüpfer zur Hauptkamera gedreht, im zweiten zurück (nutrottoCheer.ts)
    const toCamera = Math.atan2(Math.sin(FACE_CAMERA_YAW - rotation), Math.cos(FACE_CAMERA_YAW - rotation));
    const yawNow = rotation + turn * turnTravel + yawExtra + THREE.MathUtils.clamp(toCamera, -1.6, 1.6) * cheer.face;
    // Halt vor der Karotte: beim Ankommen läuft er nur bis zum Haltepunkt hinter ihr (stetig, ohne Zurückrücken), beim
    // Verlassen des Feldes geht der Versatz auf dem ersten Feld des Wegs auf null zurück.
    let stanceX = 0,
      stanceZ = 0;
    if (this.options.carrotStance) {
      if (walking && motion) {
        // ein Schritt aufs Nachbarfeld: Anfangs- und Endversatz gehen mit dem Weg ineinander über (kein Marschieren auf der Stelle)
        const leaving = this.stanceAt(state, rotation);
        if (leaving) {
          stanceX += leaving[0] * (1 - travel);
          stanceZ += leaving[1] * (1 - travel);
        }
        if (this.carrotAlive(motion.to)) {
          stanceX += Math.sin(yawNow) * CARROT_STANCE * travel;
          stanceZ += Math.cos(yawNow) * CARROT_STANCE * travel;
        }
      } else if (routing && motion) {
        const leaving = this.stanceAt(state, rotation);
        if (leaving) {
          const fade = 1 - clamp(Math.hypot(walkX - state.x, walkZ - state.z));
          stanceX += leaving[0] * fade;
          stanceZ += leaving[1] * fade;
        }
        if (this.carrotAlive(motion.to) && (motion.to.x !== state.x || motion.to.z !== state.z)) {
          const d = Math.hypot(walkX - motion.to.x, walkZ - motion.to.z);
          const e = stanceBump(CARROT_STANCE - d);
          stanceX += Math.sin(yawNow) * e;
          stanceZ += Math.cos(yawNow) * e;
        }
      } else {
        const at = this.stanceAt(state, yawNow);
        // Nach dem Ziehen tritt er mit ein paar Schritten zur Feldmitte vor: danach steht er gerade auf der Feldachse.
        const settle = pulling ? 1 - phase(p, PULL_STEP, 1) : 1;
        if (at) [stanceX, stanceZ] = [at[0] * settle, at[1] * settle];
      }
    }
    // Höhen: Boden unter Nutrotto (Ebene, Rampe, Hüpfer, Rutschen über die Kante) und die Zusätze zur Haltung
    const hp = restHeightPose();
    let baseY = this.level(walkX, walkZ);
    let slopeTilt = 0;
    if (this.options.heightOf) {
      if (heightFrame) {
        baseY = this.level(state.x, state.z) + heightFrame.rise;
        addPose(hp, heightFrame.pose);
      } else if (routing && motion!.legs) {
        // Rutschen und Bau: die Ebene folgt den Abschnitten (Hüpfer über die Kante, Auftauchen oben oder unten)
        const clockNow = p * motion!.duration;
        baseY = this.level(motion!.from.x, motion!.from.z);
        for (const part of motion!.legs) {
          if (part.kind === "emerge") {
            if (clockNow < part.start) break;
            baseY = part.level ?? baseY;
          }
          if (part.drop && part.fallAt !== undefined) {
            baseY -= part.drop * smoothstep(clockNow, part.fallAt, part.fallAt + SLIDE_HOP_FALL);
            const hop = slideHopFrame(clockNow - part.fallAt, part.drop);
            addPose(hp, hop.pose);
          }
        }
      } else if (this.options.ramps?.length) {
        const place = this.rampPlace(walkX, walkZ, state);
        if (place) {
          baseY = this.surfaceAt(walkX, walkZ, state);
          const facing = -Math.sin(yawNow) * place.dx - Math.cos(yawNow) * place.dz;
          addPose(hp, climbPose(place.s, RAMP_FOOT, place.s * Math.PI * 2 * 1.7, facing));
          // die Sohlen folgen der schrägen Platte
          slopeTilt = facing * RAMP_ANGLE * smoothstep(place.s, RAMP_FOOT - 0.03, RAMP_FOOT + 0.12) * (1 - smoothstep(place.s, 0.42, 0.56));
        }
      }
    }
    this.groundY = baseY;
    // Abtauchen in den Bau: Nutrotto sinkt ein und wird klein; Auftauchen umgekehrt, mit kleinem Hüpfer.
    const sink = sinkAmount;
    const groupScale = 0.9 * (1 - sink * 0.88);
    const popHeight = leg?.kind === "emerge" ? Math.sin(legP * Math.PI) * 0.09 * (1 - sink) : 0;
    rig.group.scale.setScalar(groupScale);
    rig.group.visible = sink < 0.97;
    rig.group.position.set(
      walkX - this.offsetX + stanceX,
      0.115 +
        baseY -
        sink * 0.25 +
        popHeight +
        (stepping ? Math.abs(Math.sin(gait)) * 0.038 * stepEnvelope * (runUpGait ? stepEnvelope : 1) * (iceEnd === undefined ? 1 : 1 - phase(routeClock, iceEnd - 0.2, iceEnd)) * (1 - hp.own) : 0) +
        cheer.lift,
      walkZ - this.offsetZ + stanceZ,
    );
    // Beim Abbremsen dreht er sich ein Stück quer (Hockey-Stopp) und wieder zurück.
    rig.group.rotation.y = yawNow + slide.yaw;
    rig.group.rotation.x = hp.lean;

    // Aufnehmen: Er duckt sich mit dem Rücken zum Jungtier, bis es oben ist, und richtet sich dann auf.
    const crouch = picking
      ? phase(p, 0, 0.22) * (1 - phase(p, 0.8, 0.95))
      : putting
        ? phase(p, 0, 0.14) * (1 - phase(p, 0.9, 1)) * 0.8
        : 0;
    const settle = picking ? Math.max(0, Math.sin(phase(p, 0.8, 1) * Math.PI)) : 0;
    const lean = putting ? phase(p, 0, 0.2) * (1 - phase(p, 0.85, 1)) : 0;
    const bite = eating ? Math.max(0, Math.sin(phase(p, 0.26, 0.58) * Math.PI * 5)) * (p > 0.26 && p < 0.58 ? 1 : 0) : 0;

    // Breathe through the torso rather than hovering the whole character.
    rig.body.position.set(
      0,
      0.38 + breathing * 0.006 - bodyReach * 0.075 - bow * BOW.drop - crouch * 0.07 - lean * 0.02 + settle * 0.015 - bend * 0.06 - dip * 0.012 + slide.drop - cheer.drop - hp.drop,
      -bodyReach * 0.22 - bow * BOW.forward - bend * 0.12 - dip * 0.02,
    );
    rig.body.scale.set(1 + breathing * 0.008, 1 + breathing * 0.016, 1);
    const oldTurn = turning && !groundTurn;
    rig.body.rotation.set(
      mixStep(
        stepEnvelope * 0.12,
        bodyReach * 0.56 - bow * BOW.pitch + crouch * 0.3 + (pulling ? liftBack * BOW.back - tug * Math.sin(p * 70) * 0.05 : 0) - bend * 0.52 - dip * 0.05,
      ) + slide.lean + cheer.pitch + hp.pitch,
      gt.bodyYaw,
      mixStep(Math.sin(gait) * stepEnvelope * 0.045, oldTurn ? turn * envelope * 0.04 : 0) + slide.roll + gt.roll,
    );
    rig.head.rotation.set(
      bodyReach * 0.3 -
        bow * BOW.head +
        slide.headPitch -
        bend * 0.14 -
        dip * 0.42 -
        chew * 0.12 +
        crouch * 0.18 +
        bite * 0.22 +
        cheer.headPitch +
        hp.headPitch +
        (Math.sin(time * 1.7) * 0.022 + headLook.y * 0.11) * looking,
      (oldTurn ? turn * envelope * 0.24 : 0) +
        gt.headYaw -
        headLook.x * 0.26 * looking +
        nestLook * 0.75 +
        hp.headYaw,
      cheer.headRoll +
        hp.headRoll +
        slide.headRoll + gt.headRoll +
        (headLook.tilt * 0.06 + Math.sin(time * 1.1) * 0.012) * looking,
    );
    // Zähne und Schnauze bleiben aus dem Halstuch: die Kopfneigung nach unten endet vor der Berührung
    keepSnoutClear(rig.head);
    this.look.yaw = -headLook.x * 0.13 * looking;
    this.look.pitch =
      (headLook.y * 0.11 + Math.sin(time * 1.7) * 0.022) * 0.5 * looking;
    this.look.roll = (headLook.tilt * 0.06 + Math.sin(time * 1.1) * 0.012) * 0.5 * looking;
    this.look.lift = breathing * 0.008 * looking;
    const blink = this.reducedMotion ? 1 : idleBlink(time);
    rig.eyes.forEach((eye) => {
      eye.scale.y = blink;
    });
    rig.pupils.forEach((pupil) => {
      pupil.position.set(gaze.x * 0.022 * looking, gaze.y * 0.016 * looking, 0);
    });
    rig.ears.forEach((ear, i) => {
      const twitch = Math.pow(Math.max(0, Math.sin(time * 0.9 + i * 0.8)), 20);
      ear.rotation.z =
        (i ? 1 : -1) * (Math.sin(time * 1.8) * 0.025 + twitch * 0.1) * idle;
    });
    rig.legs.forEach((leg2, i) => {
      const stride = Math.sin(gait + i * Math.PI);
      leg2.position.x = this.legRest[i].x + gt.legX[i];
      leg2.position.z = this.legRest[i].z + gt.legZ[i];
      leg2.position.y =
        0.32 + (stepping ? Math.max(0, stride) * 0.065 * stepEnvelope * (1 - hp.own) : 0) + slide.legLift[i] + gt.legLift[i] + cheer.legTuck + hp.legLift[i];
      leg2.rotation.x =
        mixStep(stride * (runUpGait || iceEnd !== undefined ? 0.34 : 0.46) * stepEnvelope, -reach * 0.12) * (1 - hp.own) + slide.legFwd[i] + hp.legFwd[i] + (slopeTilt - hp.lean) * 0.8;
      // Fußspitze nach außen: links positiv, rechts negativ um die Hochachse
      leg2.rotation.y = (oldTurn ? turn * envelope * (i ? 0.18 : -0.18) : 0) + (i ? -1 : 1) * slide.legYaw[i] + gt.footYaw[i];
      leg2.rotation.z = (i ? 1 : -1) * (slide.legOut[i] + hp.legOut[i]);
    });
    rig.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      const weave = pat;
      arm.rotation.x =
        // beim Vortreten nach dem Ziehen halten die Arme die Karotte (kein Armschwingen)
        (pulling ? (_step: number, still: number) => still : mixStep)(
          // beim Anlauf aufs Eis schwingen die Arme weniger (sie gehen schon zum Balancieren nach außen)
          -Math.sin(gait + i * Math.PI) * (runUpGait || iceEnd !== undefined ? 0.2 : 0.36) * stepEnvelope,
          (pulling ? bow * BOW.arm + hold * BOW.holdArm + tug * 0.25 : reach * (0.38 + (pull + tug * 0.4) * 0.72)) + breathing * 0.025 + crouch * 0.3 + bend * 0.25 + dip * 0.45 + (sink > 0 ? -sink * 0.9 : 0) + weave * Math.sin(p * 34 + i * Math.PI) * 0.13,
        ) * (1 - hp.own) + slide.armFwd[i] + gt.armFwd[i] + cheer.armUp + hp.armFwd[i];
      arm.rotation.z =
        side *
        (0.18 -
          reach * 0.33 -
          grab * BOW.close +
          (oldTurn ? envelope * 0.1 : 0) +
          slide.armOut[i] +
          cheer.armOut +
          hp.armOut[i]);
      rig.elbows[i].rotation.x = 0.08 + (pulling ? bow * BOW.elbow + hold * BOW.holdElbow + tug * 0.2 : reach * (0.05 + (pull + tug * 0.4) * 0.7)) + crouch * 0.4 + dip * 0.3 + slide.elbow[i] + cheer.elbow + hp.elbow[i];
    });
    rig.tail.forEach(({ joint, x, y }, i) => {
      joint.rotation.x =
        x + (stepping ? Math.sin(gait - i * 0.6) * 0.05 * stepEnvelope : 0) + slide.tailLift * (i + 1) * 0.3 + cheer.tailLift - hp.tailLift * (i ? 0.17 : 0.28);
      joint.rotation.y =
        y +
        Math.sin(time * 1.7 - i * 0.7) * 0.11 * idle -
        (oldTurn ? turn * envelope * 0.12 : 0) +
        slide.tailSwing * (i + 1) * 0.22 + gt.tailYaw * (TAIL_WEIGHTS[i] ?? 1) + cheer.tailWag * (i ? 0.35 : 1) + hp.tailSwing * (i ? 0.5 : 1);
    });
    // Mit Jungtieren auf dem Rücken (sie sitzen über der Schwanzwurzel) bleibt der Schwanz, wie er ist
    this.clampTail((state.back?.length ?? 0) > 0 || (motion?.to.back?.length ?? 0) > 0 ? undefined : this.tailRegion(motion, state, p, walkX, walkZ, walkX + stanceX, walkZ + stanceZ));
    rig.tailSkin?.update();
    rig.armSkins?.forEach((skin) => skin.update());
    // nie in den Bauch hinein: die Spitze hängt eng an der Brust und schwingt nur nach vorn
    rig.scarf.rotation.x = Math.max(
      -0.035,
      mixStep(Math.sin(gait - 0.6) * 0.16 * stepEnvelope, breathing * 0.025) - reach * 0.1 + slide.scarf,
    );

    const gripping = collecting || pulling;
    if (gripping) {
      rig.group.updateWorldMatrix(true, true);
      rig.elbows[0].localToWorld(this.leftPaw.set(0, -0.145, -0.06));
      rig.elbows[1].localToWorld(this.rightPaw.set(0, -0.145, -0.06));
      this.grip.copy(this.leftPaw).add(this.rightPaw).multiplyScalar(0.5);
      rig.group.parent?.worldToLocal(this.grip);
    }
    this.carrots.forEach((carrot, key) => {
      const [x, z] = key.split(",").map(Number);
      const ground = this.level(x, z);
      // Die Karotte steht still im Boden (ein Wippen ließ ihren Schatten flackern).
      carrot.position.set(x - this.offsetX, ground, z - this.offsetZ);
      carrot.rotation.order = "XYZ";
      carrot.rotation.set(0, (x + z) * 0.5, 0);
      carrot.scale.setScalar(1);
      (carrot.userData.crown as THREE.Object3D | undefined)?.scale.set(1, 1, 1);
      if (carrot.userData.crown) (carrot.userData.crown as THREE.Object3D).rotation.x = 0;
      carrot.visible = !this.displayed.collected.includes(key);
      const wasCrushed = this.displayed.crushed?.includes(key) ?? false;
      const crushing =
        (walking || routing) && !wasCrushed && !!motion?.to.crushed?.includes(key);
      // Plattgetreten: die Möhre wird unter dem ankommenden Fuß flach (mit kleinem Staubwölkchen) und bleibt so,
      // denn im Spiel ist sie damit verloren.
      const amount = wasCrushed ? 1 : crushing ? phase(travel, 0.3, 0.6) : 0;
      let flat = 1;
      if (amount > 0) {
        flat = 1 - amount * 0.98;
        carrot.scale.set(1 + amount * 0.7, flat, 1 + amount * 0.7);
        // Der Fußpunkt bleibt auf dem Boden, die Möhre sinkt nicht ein.
        carrot.position.y += GROUND * (1 - flat);
      }
      const puff = carrot.getObjectByName("carrot-puff");
      if (puff) {
        const burst = crushing && amount > 0.02 && amount < 0.98 ? Math.sin(amount * Math.PI) : 0;
        puff.visible = burst > 0;
        puff.scale.set(
          (0.4 + burst * 1.1) / carrot.scale.x,
          (0.4 + burst * 1.1) / carrot.scale.y,
          (0.4 + burst * 1.1) / carrot.scale.z,
        );
      }
      const mine = (collecting || pulling) && key === motion!.carrot;
      const shadow = carrot.getObjectByName("carrot-shadow");
      if (shadow)
        shadow.visible = !(mine && p > (pulling ? 0.5 : 0.35));
      const crumbs = carrot.userData.crumbs as ((amount: number) => void) | undefined;
      crumbs?.(mine && pulling ? phase(p, 0.52, 0.9) : 0);
      if (mine) {
        const gripY = (carrot.userData.grip as number | undefined) ?? 0.29;
        carrot.visible = p < 0.97;
        // Beim Ziehen kippt die Karotte in Nutrottos Blickebene (erst Drehung um die Hochachse, dann Neigung nach vorn/hinten).
        const crown = carrot.userData.crown as THREE.Object3D | undefined;
        if (crown) {
          crown.scale.set(1 - gather * BOW.gather, 1, 1 - gather * BOW.gather);
          // Die Blätter neigen sich den Pfoten entgegen (Greifen), nach dem Ploppen hängen sie nach vorn über seine Pfoten.
          crown.rotation.x = phase(p, 0.1, 0.3) * BOW.lean - phase(p, 0.5, 0.7) * (BOW.lean + BOW.droop);
        }
        carrot.rotation.order = pulling ? "YXZ" : "XYZ";
        carrot.rotation.y = THREE.MathUtils.lerp((x + z) * 0.5, yawNow, pull);
        carrot.rotation.x = pulling ? pull * BOW.tilt : -pull * 0.65;
        carrot.rotation.z = pulling
          ? Math.sin(p * 90) * 0.09 * tug
          : Math.sin(p * 65) * 0.12 * (1 - pull) * reach;
        carrot.scale.setScalar(1 - phase(p, pulling ? 0.84 : 0.78, pulling ? 0.97 : 0.96));
        // Beim Ziehen packt er die Blätter ein Stück über dem Ansatz (hier sind seine Pfoten), nicht den Ansatz selbst.
        this.carrotCentre
          .set(0, (gripY + (pulling ? BOW.leaf : 0)) * carrot.scale.x, 0)
          .applyEuler(carrot.rotation);
        const lift = pulling ? tug * 0.045 : 0;
        carrot.position.set(
          THREE.MathUtils.lerp(
            x - this.offsetX,
            this.grip.x - this.carrotCentre.x,
            pull,
          ),
          THREE.MathUtils.lerp(ground, this.grip.y - this.carrotCentre.y, pull) +
            Math.sin(pull * Math.PI) * 0.12 +
            lift,
          THREE.MathUtils.lerp(
            z - this.offsetZ,
            this.grip.z - this.carrotCentre.z,
            pull,
          ),
        );
      }
    });
    this.burst.visible = !!gripping && p > (pulling ? 0.82 : 0.74) && p < 1;
    if (this.burst.visible) {
      const spread = phase(p, pulling ? 0.82 : 0.74, 1);
      this.burst.position.copy(this.grip);
      this.burst.children.forEach((star, i) => {
        const a = (i * Math.PI * 2) / this.burst.children.length;
        star.position.set(
          Math.cos(a) * spread * 0.32,
          Math.sin(a) * spread * 0.25,
          (i % 2 ? 1 : -1) * spread * 0.1,
        );
        star.scale.setScalar(Math.sin(spread * Math.PI));
        star.rotation.z = a + spread * 2;
      });
    }
    // Funkeln beim Fressen der Rübe: am Maul
    if (eating) {
      this.burst.visible = p > 0.4 && p < 0.62;
      if (this.burst.visible) {
        const spread = phase(p, 0.4, 0.62);
        rig.head.updateWorldMatrix(true, false);
        this.grip.set(0, -0.18, -0.34);
        rig.head.localToWorld(this.grip);
        rig.group.parent?.worldToLocal(this.grip);
        this.burst.position.copy(this.grip);
        this.burst.children.forEach((star, i) => {
          const a = (i * Math.PI * 2) / this.burst.children.length;
          star.position.set(Math.cos(a) * spread * 0.25, Math.sin(a) * spread * 0.2, 0);
          star.scale.setScalar(Math.sin(spread * Math.PI));
          star.rotation.z = a + spread * 2;
        });
      }
    }
    if (sink < 0.02) this.groundFeet(state, hp.own > 0 || slopeTilt !== 0);
    this.updateScratches(time, slide.skating && slide.weight > 0.4);
    if (reeding && typeof window !== "undefined") {
      // Messpunkt für den Browser-Test: wie weit der Kopf vor dem Körper ist (entlang der Blickrichtung, > 0 = nach vorn).
      rig.group.updateWorldMatrix(true, true);
      const head = rig.head.getWorldPosition(this.leftPaw);
      const hip = rig.body.getWorldPosition(this.rightPaw);
      const yaw = rig.group.rotation.y;
      const lean = (head.x - hip.x) * -Math.sin(yaw) + (head.z - hip.z) * -Math.cos(yaw);
      (window as unknown as { __nutrottoBuildPose?: unknown }).__nutrottoBuildPose = { lean, progress: p, carry: carry > 0, time: performance.now() };
    }
    this.lastFrame = {
      state,
      motion: motion
        ? {
            kind: motion.kind,
            progress: p,
            duration: motion.duration,
            from: motion.from,
            to: motion.to,
            carrot: motion.carrot,
            newBack: motion.newBack ?? [],
            newNest: motion.newNest ?? [],
            eaten: motion.eaten,
            builtKey: motion.builtKey,
            leg: leg
              ? { kind: leg.kind, progress: legP, at: leg.from, to: leg.to, slide: leg.slide }
              : undefined,
          }
        : undefined,
    };
    if (motion && p === 1) {
      this.displayed = motion.to;
      this.active = this.queue.shift();
      if (!this.active) this.setBusy(false);
    }
  }
}
