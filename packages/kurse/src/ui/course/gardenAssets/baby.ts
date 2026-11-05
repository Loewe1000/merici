import * as THREE from "three";
import { GROUND, PALETTE, lineBetween, mesh, post, type Kit } from "./kit";
import type { AssetDef } from "./types";

/**
 * Jungtier mit Trikotnummer. Ursprung am Boden unter dem sitzenden Tier, Blick nach −z (wie Nutrotto).
 * Etwa halb so groß wie Nutrotto, mit Kindchenschema: großer Kopf, große dunkle Augen mit Lichtpunkten, kleine Ohren,
 * runder Bauch, kurze Stummelbeine. Die Animation (nutriaWorld.ts) verschiebt `group` (Feldrand, Ausweichen, Hüpfen auf den
 * Rücken, ins Nest) und stellt über `setPose` Sprung- und Kuschelhaltung (und, ohne reduzierte Bewegung, Blinzeln und
 * Kopfneigen) ein; `inner` trägt Haltung und Stauchung.
 * Die Nummer steht wie auf einem Trikot auf dem oberen Rücken: ein Ausschnitt einer um 1,5 % vergrößerten Körperkugel
 * mit durchscheinender Zahlentextur (folgt also der Wölbung, kein Z-Kampf dank Versatz). Dazu eine kleine Brustnummer
 * auf dem Bauch, damit man die Zahl auch von vorn (Nutrottos Sicht) lesen kann.
 */
export type BabyRig = {
  group: THREE.Group;
  inner: THREE.Group;
  head: THREE.Group;
  arms: THREE.Group[];
  tail: THREE.Group;
  number: number;
  /** Trikotfarbe (auch die des Wimpels) */
  jersey: string;
  /**
   * Wimpel am Platz des Jungtiers: kurzer Holzstab mit dreieckigem Wimpel, Nummer auf beiden Seiten. Er hängt in der
   * Vergleichsansicht am Tier; die Welt (nutriaWorld.ts) setzt ihn an den Feldrand. `setMarker` stellt ihn auf
   * „abgeholt“ (1: matt, hängt herab) oder „wartet“ (0: leuchtet, flattert ohne reduzierte Bewegung).
   */
  marker: THREE.Group;
  setMarker: (done: number, time?: number) => void;
  /** Halbmesser der Grundfläche beim Sitzen */
  radius: number;
  /** `time` (Sekunden) schaltet Blinzeln und Kopfneigen ein; ohne `time` bleibt das Tier still. */
  setPose: (pose: { hop?: number; cuddle?: number; look?: number; time?: number }) => void;
};
export type BabyParams = { number: number };

/**
 * Blickrichtung der Hauptkamera von oben (Versatz 9 / 12 in x / z, siehe World.tsx): In diese Richtung zeigt der Rücken,
 * wenn das Jungtier der Kamera den Rücken zuwendet (Drehung um die Hochachse).
 */
export const CAMERA_BACK_YAW = Math.atan2(9, 12);
/**
 * Dreht eine gewünschte Blickrichtung (Drehung um y) so weit wie erlaubt (`limit`, Bogenmaß) in die Richtung, in der der
 * Rücken zur Hauptkamera zeigt, damit die Rückennummer von oben lesbar bleibt.
 */
export function turnBackToCamera(wanted: number, limit: number) {
  const delta = Math.atan2(Math.sin(CAMERA_BACK_YAW - wanted), Math.cos(CAMERA_BACK_YAW - wanted));
  return wanted + Math.max(-limit, Math.min(limit, delta));
}

/** Maßstab aller Jungtiere (Boden, Nutrottos Rücken, Nest): ihre Größe ändert sich nie */
export const BABY_SIZE = 0.78;
/** Wie weit sich ein Jungtier auf dem Boden oder im Nest zur Kamera dreht, damit die Rückennummer lesbar ist */
export const BABY_TURN = 2.4;
/** Auf Nutrottos Rücken darf es sich weiter drehen (es schaut dann über die Schulter) */
export const RIDER_TURN = 1.9;

const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type Look = { fur: string; belly: string; ear: string; jersey: string; scarf?: string; bow?: string };

/** Zahl als gemalte Fläche: Trikotfeld mit weißer Zahl und dunklem Rand (je Zahl und Farbe einmal erzeugt). */
function numberSurface(kit: Kit, number: number, jersey: string) {
  const text = String(number);
  const surface = kit.picture(`babyNumber|${text}|${jersey}`, 128, 104, (context) => {
    context.clearRect(0, 0, 128, 104);
    context.fillStyle = jersey;
    context.beginPath();
    context.roundRect(4, 4, 120, 96, 30);
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = "rgba(255,255,255,0.55)";
    context.stroke();
    const size = text.length > 1 ? 66 : 84;
    context.font = `800 ${size}px "Arial Rounded MT Bold", "Nunito", "Varela Round", system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = 12;
    context.strokeStyle = PALETTE.black;
    context.strokeText(text, 64, 56);
    context.fillStyle = "#ffffff";
    context.fillText(text, 64, 56);
  });
  if (surface) {
    surface.polygonOffset = true;
    surface.polygonOffsetFactor = -2;
    surface.polygonOffsetUnits = -2;
  }
  return surface;
}


/**
 * Wimpelstab: an der Feldecke neben dem Jungtier (MARKER_OUT zum Rand hin, MARKER_SIDE seitlich), weit genug vom Tier
 * weg, dass der Wimpel (Länge FLAG_W) es aus keiner Blickrichtung berührt, auch wenn es beim Ausweichen nach außen rückt.
 */
export const MARKER_OUT = 0.62;
export const MARKER_SIDE = 0.42;
const MARKER_HEIGHT = 0.46;
export const FLAG_W = 0.22;
const FLAG_H = 0.17;

/** Dreieckiger Wimpel (Spitze zeigt nach +x, Stab links) als Fläche; `back` ist die Rückseite mit umgekehrter Windung. */
function flagGeometry(kit: Kit, back: boolean) {
  return kit.geo(`babyFlag|${back}`, () => {
    const geometry = new THREE.BufferGeometry();
    const position = new Float32Array([0, 0, 0, 0, -FLAG_H, 0, FLAG_W, -FLAG_H / 2, 0]);
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0.5]), 2));
    geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(back ? [0, 0, -1, 0, 0, -1, 0, 0, -1] : [0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    geometry.setIndex(back ? [0, 2, 1] : [0, 1, 2]);
    return geometry;
  });
}


/** Lage des Wimpelstabs relativ zur Feldmitte: Seite zum Rand (`out`) plus seitlich, auf der Bildschirm-rechten Seite. */
export function markerOffset(out: { x: number; y: number }): [number, number] {
  let tx = -out.y,
    tz = out.x;
  if (tx * Math.cos(CAMERA_BACK_YAW) - tz * Math.sin(CAMERA_BACK_YAW) < 0) {
    tx = -tx;
    tz = -tz;
  }
  return [out.x * MARKER_OUT + tx * MARKER_SIDE, out.y * MARKER_OUT + tz * MARKER_SIDE];
}
/**
 * Belegte Flächen am Platz eines Jungtiers, relativ zur Feldmitte (`out` ist die Richtung zum Feldrand, Länge 1): das
 * Tier samt Ausweichweg, der Steg und der Wimpel. Schmuck (Schilf, Steinchen) auf Nachbarfeldern soll diese Kreise meiden.
 */
export function babySpotDiscs(out: { x: number; y: number }): { dx: number; dz: number; r: number }[] {
  const [mx, mz] = markerOffset(out);
  return [
    { dx: out.x * 0.55, dz: out.y * 0.55, r: 0.34 },
    { dx: out.x * 0.69, dz: out.y * 0.69, r: 0.3 },
    { dx: mx, dz: mz, r: FLAG_W + 0.05 },
  ];
}

/** Wimpelfläche mit Nummer; die Rückseite ist gespiegelt gemalt, damit die Zahl auch von hinten richtig herum steht. */
function flagSurface(kit: Kit, number: number, jersey: string, done: boolean, back: boolean) {
  const text = String(number);
  return kit.picture(`babyFlag|${text}|${jersey}|${done}|${back}`, 128, 96, (context) => {
    context.clearRect(0, 0, 128, 96);
    if (back) {
      context.translate(128, 0);
      context.scale(-1, 1);
    }
    context.fillStyle = done ? "#bdb7a6" : jersey;
    context.fillRect(0, 0, 128, 96);
    const size = text.length > 1 ? 36 : 46;
    context.font = `800 ${size}px "Arial Rounded MT Bold", "Nunito", "Varela Round", system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = 9;
    context.strokeStyle = done ? "#8c8676" : PALETTE.black;
    context.strokeText(text, 44, 50);
    context.fillStyle = done ? "#efeadb" : "#ffffff";
    context.fillText(text, 44, 50);
  });
}

const flagEuler = new THREE.Euler();
const flagCamera = new THREE.Vector3();
const flagPosition = new THREE.Vector3();
function facing(group: THREE.Group, cloth: THREE.Group, piece: THREE.Mesh, camera: THREE.Camera) {
  flagEuler.setFromRotationMatrix(group.matrixWorld, "YXZ");
  camera.getWorldPosition(flagCamera);
  flagPosition.setFromMatrixPosition(group.matrixWorld);
  cloth.rotation.y = Math.atan2(flagCamera.x - flagPosition.x, flagCamera.z - flagPosition.z) - flagEuler.y + (cloth.userData.sway as number);
  cloth.updateMatrix();
  piece.matrixWorld.multiplyMatrices(group.matrixWorld, cloth.matrix);
}

/** Stab mit Nummernwimpel für den Platz eines Jungtiers (Wimpel steht in Kamerarichtung, Spitze nach Bildschirm-rechts). */
function buildMarker(kit: Kit, number: number, jersey: string) {
  const group = new THREE.Group();
  group.name = `wimpel-${number}`;
  group.add(mesh(post(kit, 0.008, MARKER_HEIGHT, 5), kit.mat(PALETTE.woodLight), [0, MARKER_HEIGHT / 2, 0]));
  group.add(mesh(kit.geo("babyMarkerKnob", () => new THREE.SphereGeometry(0.014, 8, 6)), kit.mat(PALETTE.gold), [0, MARKER_HEIGHT + 0.004, 0]));
  const cloth = new THREE.Group();
  cloth.position.set(0.006, MARKER_HEIGHT - 0.012, 0);
  cloth.userData.sway = 0;
  group.add(cloth);
  const faces: { live: THREE.Mesh; muted: THREE.Mesh }[] = [];
  for (const back of [false, true]) {
    const live = flagSurface(kit, number, jersey, false, back);
    const muted = flagSurface(kit, number, jersey, true, back);
    if (!live || !muted) continue;
    for (const surface of [live, muted]) {
      surface.side = THREE.FrontSide;
      surface.alphaTest = 0.01;
    }
    const a = new THREE.Mesh(flagGeometry(kit, back), live);
    const b = new THREE.Mesh(flagGeometry(kit, back), muted);
    b.visible = false;
    a.castShadow = b.castShadow = false;
    // Der Wimpel dreht sich um die Hochachse zur gerade zeichnenden Kamera (Hauptkamera oder Nutrottos Sicht), damit die
    // Zahl aus jeder Ansicht lesbar bleibt; die Spitze zeigt dabei zur rechten Bildseite.
    for (const piece of [a, b]) piece.onBeforeRender = (_renderer, _scene, camera) => facing(group, cloth, piece, camera);
    cloth.add(a, b);
    faces.push({ live: a, muted: b });
  }
  const reduced = reducedMotion();
  let shown = 0;
  return {
    group,
    set(done: number, time?: number) {
      shown = reduced || time === undefined ? done : shown + (done - shown) * 0.14;
      if (Math.abs(done - shown) < 0.01) shown = done;
      const gone = shown > 0.5;
      for (const face of faces) {
        face.live.visible = !gone;
        face.muted.visible = gone;
      }
      const wave = !reduced && time !== undefined && !gone ? Math.sin(time * 2.6 + number * 1.3) : 0;
      cloth.userData.sway = wave * 0.22;
      cloth.rotation.z = -shown * 1.15 + wave * 0.05;
      cloth.scale.setScalar(1 - shown * 0.2);
    },
  };
}

/** Körper des sitzenden Jungtiers: runder Bauch, großer Kopf mit großen Augen, Stummelfüße, kurzer Schwanz, Trikotnummer. */
function figure(kit: Kit, number: number, look: Look) {
  const group = new THREE.Group();
  group.name = `baby-${number}`;
  const size = new THREE.Group();
  group.add(size);
  const inner = new THREE.Group();
  size.add(inner);
  const ball = kit.geo("babyBall", () => new THREE.SphereGeometry(1, 14, 10));
  const fur = kit.mat(look.fur);
  const dark = kit.mat(PALETTE.furDark);
  const belly = kit.mat(look.belly);
  const black = kit.mat("#1f1d1a");
  const white = kit.mat("#ffffff");
  const BODY = { y: 0.105, z: 0.01, rx: 0.118, ry: 0.112, rz: 0.108 };
  inner.add(mesh(ball, fur, [0, BODY.y, BODY.z], [BODY.rx, BODY.ry, BODY.rz]));
  inner.add(mesh(ball, belly, [0, 0.092, -0.072], [0.082, 0.082, 0.045]));
  // Füße: kurze, runde Stummel vorn auf dem Boden
  for (const side of [-1, 1]) inner.add(mesh(ball, dark, [side * 0.07, 0.025, -0.075], [0.047, 0.027, 0.06]));
  // Schwanz: kurzer Bogen nach hinten
  const tail = new THREE.Group();
  tail.position.set(0, 0.05, 0.1);
  tail.add(lineBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.0, 0.1), 0.018, dark));
  tail.add(mesh(ball, dark, [0, 0, 0.1], [0.02, 0.02, 0.02]));
  tail.rotation.x = -0.25;
  inner.add(tail);

  // Kopf: groß und breit, Gesicht heller; Augen groß, tief und weit auseinander (Kindchenschema).
  const HEAD_Y = 0.27;
  const head = new THREE.Group();
  head.position.set(0, HEAD_Y, -0.03);
  head.add(mesh(ball, fur, [0, 0, 0], [0.15, 0.13, 0.125]));
  head.add(mesh(ball, belly, [0, -0.028, -0.062], [0.1, 0.075, 0.07]));
  const eyes: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    // winzige runde Ohren, außen oben
    const ear = new THREE.Group();
    ear.position.set(side * 0.1, 0.095, 0.01);
    ear.add(mesh(ball, kit.mat(look.ear), [0, 0, 0], [0.032, 0.034, 0.02]));
    ear.add(mesh(ball, belly, [0, 0, -0.012], [0.019, 0.02, 0.012]));
    head.add(ear);
    // große dunkle Augen mit großem und kleinem Lichtpunkt
    const eye = new THREE.Group();
    eye.position.set(side * 0.062, -0.004, -0.11);
    eye.add(mesh(ball, black, [0, 0, 0], [0.036, 0.042, 0.022]));
    eye.add(mesh(ball, white, [-side * 0.01, 0.017, -0.017], [0.0125, 0.0135, 0.007]));
    eye.add(mesh(ball, white, [side * 0.009, -0.014, -0.018], [0.0058, 0.006, 0.004]));
    head.add(eye);
    eyes.push(eye);
  }
  // kleine runde Schnauze mit winziger Nase und zwei kleinen Schneidezähnen
  head.add(mesh(ball, belly, [0, -0.04, -0.103], [0.048, 0.036, 0.03]));
  head.add(mesh(ball, black, [0, -0.028, -0.131], [0.017, 0.012, 0.01]));
  const tooth = kit.mat("#ffcf7a");
  const toothGeometry = kit.geo("babyTooth", () => new THREE.BoxGeometry(0.014, 0.017, 0.008));
  for (const side of [-1, 1]) head.add(mesh(toothGeometry, tooth, [side * 0.008, -0.062, -0.128]));
  inner.add(head);

  // Vorderpfoten (Arme), kurz an der Seite des Bauches
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.108, 0.155, -0.04);
    arm.rotation.z = side * 0.25;
    arm.add(mesh(ball, fur, [0, -0.036, 0], [0.032, 0.048, 0.032]));
    arm.add(mesh(ball, dark, [0, -0.08, -0.014], [0.034, 0.024, 0.036]));
    inner.add(arm);
    arms.push(arm);
  }
  if (look.scarf) {
    const scarf = mesh(kit.geo("babyScarf", () => new THREE.TorusGeometry(0.095, 0.02, 6, 16)), kit.mat(look.scarf), [0, 0.168, -0.02]);
    scarf.rotation.x = Math.PI / 2;
    inner.add(scarf);
  }
  if (look.bow) {
    const bow = kit.geo("babyBow", () => new THREE.SphereGeometry(1, 8, 6));
    for (const side of [-1, 1]) {
      const wing = mesh(bow, kit.mat(look.bow), [side * 0.07, 0.4, -0.04], [0.034, 0.026, 0.02]);
      wing.rotation.z = side * 0.4;
      inner.add(wing);
    }
    inner.add(mesh(bow, kit.mat(look.bow), [0, 0.4, -0.04], [0.016, 0.016, 0.016]));
  }

  // Trikotnummer: Kugelausschnitte, 1,5 % größer als der Körper (Rücken: +z, Brust: −z).
  const shell = numberSurface(kit, number, look.jersey);
  if (shell) {
    const back = kit.geo("babyBackPatch", () => new THREE.SphereGeometry(1, 16, 10, Math.PI / 2 - 0.85, 1.7, 0.4, 1.15));
    const backPatch = new THREE.Mesh(back, shell);
    backPatch.name = "baby-number-back";
    backPatch.position.set(0, BODY.y, BODY.z);
    backPatch.scale.set(BODY.rx * 1.015, BODY.ry * 1.015, BODY.rz * 1.015);
    inner.add(backPatch);
    const front = kit.geo("babyChestPatch", () => new THREE.SphereGeometry(1, 12, 8, (3 * Math.PI) / 2 - 0.75, 1.5, 1.05, 0.95));
    const chest = new THREE.Mesh(front, shell);
    chest.name = "baby-number-chest";
    chest.position.set(0, 0.092, -0.072);
    chest.scale.set(0.082 * 1.04, 0.082 * 1.04, 0.045 * 1.12);
    inner.add(chest);
  }

  // Wimpel: hier nur in der Vergleichsansicht am Tier (in der Welt setzt ihn nutriaWorld.ts an den Feldrand).
  const flag = buildMarker(kit, number, look.jersey);
  const turn0 = turnBackToCamera(Math.PI / 2, BABY_TURN);
  flag.group.rotation.y = CAMERA_BACK_YAW - turn0;
  flag.group.position.set(0.09 * Math.cos(turn0) + 0.42 * Math.sin(turn0), 0, 0.09 * Math.sin(turn0) - 0.42 * Math.cos(turn0));
  group.add(flag.group);
  flag.set(0);

  const reduced = reducedMotion();
  const rig: BabyRig = {
    group,
    inner,
    head,
    arms,
    tail,
    number,
    jersey: look.jersey,
    marker: flag.group,
    setMarker: flag.set,
    radius: 0.14,
    setPose({ hop = 0, cuddle = 0, look: turn = 0, time }) {
      inner.scale.set(1 - hop * 0.06 + cuddle * 0.05, 1 + hop * 0.12 - cuddle * 0.14, 1 - hop * 0.06 + cuddle * 0.05);
      const live = time !== undefined && !reduced;
      const tilt = live ? Math.sin(time * 0.7 + number * 1.9) * 0.08 : 0;
      head.rotation.set(-hop * 0.25 + cuddle * 0.18, turn, cuddle * 0.22 + tilt);
      head.position.y = HEAD_Y - cuddle * 0.03;
      // Blinzeln: etwa alle drei Sekunden kurz zu (je Tier versetzt)
      let open = 1;
      if (live) {
        const cycle = (time * 0.33 + number * 0.37) % 1;
        if (cycle > 0.94) open = Math.abs((cycle - 0.97) / 0.03) * 0.9 + 0.1;
      }
      for (const eye of eyes) eye.scale.y = open;
      arms.forEach((arm, index) => {
        const side = index ? 1 : -1;
        arm.rotation.z = side * (0.25 + hop * 1.3 - cuddle * 0.12);
        arm.rotation.x = -hop * 0.5;
      });
      tail.rotation.x = -0.25 - hop * 0.5;
    },
  };
  return { rig, inner, head, arms };
}

/** A: sandbraunes Jungtier mit blauem Trikot. */
function plain(kit: Kit, { number }: BabyParams): BabyRig {
  return figure(kit, number, { fur: "#b39373", belly: "#efdcc0", ear: PALETTE.furDark, jersey: PALETTE.accent }).rig;
}

/** B: dunkleres Jungtier mit blauem Schal, hebt eine Pfote; rotes Trikot. */
function scarfed(kit: Kit, { number }: BabyParams): BabyRig {
  const { rig, arms } = figure(kit, number, { fur: "#9b7a5f", belly: "#e8d2b2", ear: PALETTE.furDark, scarf: PALETTE.accent, jersey: "#c2453f" });
  arms[1].rotation.z = 0.5;
  return rig;
}

/** C: helles Jungtier mit rosa Schleife; grünes Trikot. */
function bowed(kit: Kit, { number }: BabyParams): BabyRig {
  return figure(kit, number, { fur: "#c4a284", belly: "#f4e4c8", ear: "#8a6a52", bow: PALETTE.tulip, jersey: "#3f8f66" }).rig;
}

export const babyAsset: AssetDef<BabyParams, BabyRig> = {
  id: "baby",
  label: "Jungtier (mit Nummer)",
  defaultVariant: "a",
  reason: "Die Nummer steht wie auf einem Trikot auf dem oberen Rücken (von der Hauptkamera von oben lesbar, auch bei drei Jungtieren auf Nutrottos Rücken); eine kleine Brustnummer zeigt sie auch von vorn. Am Platz des Jungtiers steht ein kleiner Nummernwimpel (Dreieck in Trikotfarbe, Zahl auf beiden Seiten), der nach dem Aufsammeln matt herabhängt; die hohe Zielfahne ist deutlich größer.",
  variants: [
    { id: "a", label: "Blaues Trikot", note: "Kleines Nutria-Jungtier mit großen Augen, blaues Trikot mit Nummer auf dem Rücken", build: plain },
    { id: "b", label: "Rotes Trikot, Schal", note: "Dunkleres Jungtier mit blauem Schal, rotes Trikot mit Nummer auf dem Rücken", build: scarfed },
    { id: "c", label: "Grünes Trikot, Schleife", note: "Helles Jungtier mit rosa Schleife, grünes Trikot mit Nummer auf dem Rücken", build: bowed },
  ],
  demo: {
    params: { number: 3 },
    ground: "path",
    zoom: 1.6,
    // am Feldrand, zur Feldmitte gewandt (wie in der Welt)
    at: [0.37, 0],
    turn: turnBackToCamera(Math.PI / 2, BABY_TURN),
    states: [
      { label: "kuschelt", apply: (r) => r.setPose({ cuddle: 1, look: 0.4 }) },
      { label: "hüpft", apply: (r) => { r.group.position.set(0.2, GROUND + 0.32, 0); r.setPose({ hop: 1 }); } },
      { label: "weicht aus", apply: (r) => { r.group.position.set(0.49, GROUND, 0); r.setPose({ look: -0.6 }); } },
      { label: "sitzt", apply: (r) => r.setPose({}) },
    ],
  },
};
