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
  /** Trikotfarbe (auch die des Nummernschilds) */
  jersey: string;
  /**
   * Nummernschild am Platz des Jungtiers: kurzer Pfosten mit runder Scheibe, immer zur Kamera gewandt. In der
   * Vergleichsansicht steht es am Tier; die Welt (nutriaWorld.ts) setzt es an den Feldrand. `setMarker` stellt es auf
   * „abgeholt“ (1: matt, schief) oder „wartet“ (0: leuchtet, wiegt sich ohne reduzierte Bewegung).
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


/** Nummernschild: Höhe der Scheibe über dem Boden und ihr Halbmesser */
const MARKER_HEIGHT = 0.24;
export const FLAG_W = 0.2;
/** Abstand zur Bahn des Tiers (Platz bis Ausweichstelle), in dem die Scheibe es auch beim Ausweichen nie berührt */
const MARKER_GAP = 0.385;
/** Mitte des sitzenden Tiers über dem Boden, für Abstände auf dem Bild */
const BABY_MIDDLE = 0.17;
/** Zusätzlicher Abstand zur Mitte des Nests: es ist breiter als ein Tier */
const NEST_WEIT = 0.15;

type Stelle = { x: number; z: number };

/**
 * Lage des Schilds relativ zur Feldmitte, gesucht auf dem Rasen hinter der Feldkante. `out`: Seite zum Rand (Länge 1),
 * `heim`/`weg`: Platz und Ausweichstelle des Tiers, `kamera`: Lage der Startkamera zur Welt, `fremd`: andere Jungtiere,
 * `nest`: Mitte des Nests (bleibt frei). Auf dem Startbild soll das Schild dem eigenen Tier klar näher sein als allem Fremden, sonst wird die Zahl dem
 * falschen Tier zugeordnet. `last(x, z)` sagt, wie sehr eine Bodenstelle frei bleiben soll (Felder).
 */
export function markerOffset(
  { out, heim, weg, kamera, fremd, nest }: { out: { x: number; y: number }; heim: Stelle; weg: Stelle; kamera: { x: number; y: number; z: number }; fremd: Stelle[]; nest?: Stelle },
  last: (x: number, z: number) => number,
): [number, number] {
  const flach = Math.hypot(kamera.x, kamera.z);
  const weite = Math.hypot(flach, kamera.y);
  const hin = { x: kamera.x / flach, z: kamera.z / flach };
  /** Abstand auf dem Startbild (in Feldern) zwischen der Scheibe bei (x, z) und einem Tier */
  const imBild = (x: number, z: number, tier: Stelle) => {
    const dx = x - tier.x, dz = z - tier.z;
    const hoch = (-(dx * hin.x + dz * hin.z) * kamera.y + (MARKER_HEIGHT - BABY_MIDDLE) * flach) / weite;
    return Math.hypot(dx * hin.z - dz * hin.x, hoch);
  };
  const verdeckt = (abstand: number) => Math.max(0, FLAG_W + 0.15 - abstand);
  let best: [number, number] = [0, 0];
  let wenig = Infinity;
  for (let i = 0; i <= 8; i++)
    for (let k = -10; k <= 10; k++) {
      const raus = 0.7 + i * 0.05, quer = k * 0.05;
      const x = out.x * raus - out.y * quer, z = out.y * raus + out.x * quer;
      const bahn = Math.max(0, Math.min(1, ((x - heim.x) * (weg.x - heim.x) + (z - heim.z) * (weg.z - heim.z)) / ((weg.x - heim.x) ** 2 + (weg.z - heim.z) ** 2)));
      if (Math.hypot(x - heim.x - (weg.x - heim.x) * bahn, z - heim.z - (weg.z - heim.z) * bahn) < MARKER_GAP) continue;
      const eigen = imBild(x, z, heim);
      const andere = Math.min(...fremd.map((tier) => imBild(x, z, tier)), 3);
      // Das Schild verdeckt den Boden hinter sich: auf ihm erscheint die Scheibe als langer Streifen.
      let boden = 0;
      for (let weit = 0; weit < 0.75; weit += 0.1)
        for (const seit of [-0.15, 0, 0.15]) boden += last(x - hin.x * weit + hin.z * seit, z - hin.z * weit - hin.x * seit) / 24;
      const summe = eigen + 8 * Math.max(0, eigen / andere - 0.55) + 12 * verdeckt(eigen) + 4 * verdeckt(imBild(x, z, weg)) + 12 * verdeckt(andere) + (nest ? 12 * verdeckt(imBild(x, z, nest) - NEST_WEIT) : 0) + 3 * boden;
      if (summe < wenig - 1e-6) [wenig, best] = [summe, [x, z]];
    }
  return best;
}

/** Runde Scheibe in Trikotfarbe mit hellem Rand, die Zahl füllt sie fast; `done`: matt (Jungtier ist abgeholt). */
function signSurface(kit: Kit, number: number, jersey: string, done: boolean) {
  const text = String(number);
  return kit.picture(`babySign|${text}|${jersey}|${done}`, 128, 128, (context) => {
    context.clearRect(0, 0, 128, 128);
    context.fillStyle = done ? "#8c8676" : PALETTE.black;
    context.beginPath();
    context.arc(64, 64, 63, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = done ? "#d9d3c2" : "#ffffff";
    context.beginPath();
    context.arc(64, 64, 59, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = done ? "#a39c8a" : jersey;
    context.beginPath();
    context.arc(64, 64, 52, 0, Math.PI * 2);
    context.fill();
    context.font = `800 ${text.length > 1 ? 74 : 104}px "Arial Rounded MT Bold", "Nunito", "Varela Round", system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.fillStyle = done ? "#f4efe2" : "#ffffff";
    // nach der gemessenen Höhe mittig, unabhängig von der Schriftart
    const mass = context.measureText(text);
    context.fillText(text, 64, 64 + (mass.actualBoundingBoxAscent - mass.actualBoundingBoxDescent) / 2);
  });
}

const signTurn = new THREE.Quaternion();
const signTilt = new THREE.Quaternion();
const signScale = new THREE.Vector3();
const signPosition = new THREE.Vector3();
const signOffset = new THREE.Vector3();
const FORWARD = new THREE.Vector3(0, 0, 1);

/** Pfosten mit runder Nummernscheibe für den Platz eines Jungtiers. */
function buildMarker(kit: Kit, number: number, jersey: string) {
  const group = new THREE.Group();
  group.name = `wimpel-${number}`;
  // Der Pfosten reicht in den Boden: Am Ufer fällt er ab.
  const lang = MARKER_HEIGHT + 0.16;
  group.add(mesh(post(kit, 0.018, lang, 6), kit.mat(PALETTE.woodLight), [0, MARKER_HEIGHT - lang / 2, 0]));
  const live = signSurface(kit, number, jersey, false);
  const muted = signSurface(kit, number, jersey, true);
  const disc = live && new THREE.Mesh(kit.geo("babySign", () => new THREE.PlaneGeometry(FLAG_W * 2, FLAG_W * 2)), live);
  let tilt = 0;
  if (disc) {
    disc.position.y = MARKER_HEIGHT;
    // Die Scheibe zeigt immer flach zur gerade zeichnenden Kamera (Hauptkamera oder Nutrottos Sicht).
    disc.onBeforeRender = (_renderer, _scene, camera) => {
      signPosition.set(0, MARKER_HEIGHT, 0).applyMatrix4(group.matrixWorld);
      camera.getWorldQuaternion(signTurn);
      // ein Stück vor den Pfosten, sonst sticht dessen Kopf durch die Zahl
      signPosition.add(signOffset.set(0, 0, 0.05).applyQuaternion(signTurn));
      signTurn.multiply(signTilt.setFromAxisAngle(FORWARD, tilt));
      disc.matrixWorld.compose(signPosition, signTurn, signScale.copy(disc.scale));
    };
    group.add(disc);
  }
  const reduced = reducedMotion();
  let shown = 0;
  return {
    group,
    set(done: number, time?: number) {
      shown = reduced || time === undefined ? done : shown + (done - shown) * 0.14;
      if (Math.abs(done - shown) < 0.01) shown = done;
      const gone = shown > 0.5;
      if (!disc || !muted) return;
      disc.material = gone ? muted : live;
      const wave = !reduced && time !== undefined && !gone ? Math.sin(time * 2.6 + number * 1.3) : 0;
      tilt = -shown * 0.35 + wave * 0.05;
      disc.scale.setScalar(1 - shown * 0.2);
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
    const back = kit.geo("babyBackPatch", () => new THREE.SphereGeometry(1, 16, 10, Math.PI / 2 - 1, 2, 0.35, 1.3));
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

  // Nummernschild: hier nur in der Vergleichsansicht am Tier (in der Welt setzt es nutriaWorld.ts an den Feldrand).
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
  reason: "Die Nummer steht wie auf einem Trikot auf dem oberen Rücken (von der Hauptkamera von oben lesbar, auch bei drei Jungtieren auf Nutrottos Rücken); eine kleine Brustnummer zeigt sie auch von vorn. Am Platz des Jungtiers steht ein rundes Nummernschild in Trikotfarbe, das immer zur Kamera zeigt und nach dem Aufsammeln matt wird.",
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
