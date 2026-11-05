import * as THREE from "three";
import { PALETTE, mesh, rbox, type Kit } from "./kit";
import { STEP_HEIGHT } from "../../../course/heights";
import { buildEyePost, layoutEye, placeEye, ropePieces, type EyeHandle } from "./turnipRope";
import type { AssetDef } from "./types";

/**
 * Steintor: eine hohe Steinplatte, die im Weg steht (lokal quer zur Laufrichtung z; die Welt dreht sie). Sie steht am
 * hinteren Feldrand, leicht zum Weg geneigt, und will fallen; ein straffes Seil von ihrer Oberkante über einen Pfosten
 * (neben dem Feldrand, hoch über Nutrottos Kopf) hält sie. Ist die Rübe gefressen, reißt das Seil und die Platte liegt flach als
 * Weg, über Wasser als Brücke. Flach liegend ist ihre Oberseite bündig mit dem Wegfeld (höchstens 5 mm darüber), damit
 * Nutrotto bequem darüber geht. Die beschriftete (verzierte) Seite zeigt im Stehen nach hinten (−z) und im Liegen nach oben.
 * Ursprung in der Feldmitte am Boden; die Kippkante liegt bei z = −0,5.
 */
export type StoneGateRig = {
  group: THREE.Group;
  /** 0 = steht, 1 = liegt flach; dazwischen fällt die Platte (mit Wackeln vorher und Nachfedern am Ende) */
  tip: (amount: number) => void;
  /** Staubwolke beim Aufschlag, 0 bis 1 (über Wasser spritzt es) */
  thud: (amount: number) => void;
  setOverWater: (over: boolean) => void;
  /** Pfosten rechts (+1) oder links (−1) der Platte; lokal zur Gruppe */
  setPostSide: (side: 1 | -1) => void;
  /**
   * Rampe (Höhen im Garten): Die Platte kippt nicht flach, sondern lehnt sich mit ihrer Oberkante an die Wand der höheren
   * Ebene (lokal +z der Gruppe zeigt zur Wand). Die Ranken dienen als Halt.
   */
  setRamp: (on: boolean) => void;
  /** Seilansatz an der Oberkante der (geneigten) Platte, lokal zur Gruppe */
  ropeAnchor: THREE.Vector3;
  /** Gabel des Pfostens, lokal zur Gruppe (folgt `setPostSide`) */
  postTop: () => THREE.Vector3;
  /** aufgerolltes Seilende an der Oberkante, fällt mit der Platte; die Welt blendet es ein, wenn das Seil gerissen ist */
  coil: THREE.Group;
  /** Einzelansicht: Seil von der Platte über den Pfosten ein Stück weit nach außen; die Welt zeichnet das ganze Seil selbst */
  stub: THREE.Group;
};

export const GATE_WIDTH = 0.88;
export const GATE_HEIGHT = 0.96;
export const GATE_THICK = 0.14;
const EDGE = -0.5;
/** Neigung der stehenden Platte zum Weg hin (Bogenmaß) */
export const GATE_LEAN = 0.1;
/** Pfosten: Abstand von der Plattenmitte (an der Feldkante), Höhe der Gabel (über Nutrottos Kopf) und Lage in z */
export const POST_OFFSET = 0.5;
export const POST_HEIGHT = 1.32;
const POST_Z = EDGE - 0.14;

/**
 * Rampe: Die Oberkante der Platte (Länge `GATE_HEIGHT`) liegt auf der Wandkante, eine Stufe (`STEP_HEIGHT`) über dem Boden.
 * Winkel über der Waagrechten, Kippwinkel der Platte (von der Senkrechten), Lage des Fußes (z lokal, 0,5 ist die Wand).
 */
export const RAMP_ANGLE = Math.asin(STEP_HEIGHT / GATE_HEIGHT);
export const RAMP_TIP = Math.PI / 2 - RAMP_ANGLE;
export const RAMP_FOOT = 0.5 - GATE_HEIGHT * Math.cos(RAMP_ANGLE);
/** Höhe der Rampenfläche über dem Boden des Torfeldes an der Stelle z (lokal zum Tor, +z zur Wand) */
export const rampHeight = (z: number) => THREE.MathUtils.clamp(z - RAMP_FOOT, 0, 0.5 - RAMP_FOOT) * Math.tan(RAMP_ANGLE);
/** Seitlicher Abstand der beiden Rankenspuren von der Plattenmitte (Halt für die Pfoten, Füße bleiben in der Mitte) */
export const VINE_LANES = [0.29, 0.37] as const;

/** Kippwinkel in Abhängigkeit vom Ablauf (0 bis 1): erst wackeln, dann fallen, dann nachfedern. `quarter`: Endwinkel. */
export function gateAngle(amount: number, quarter = Math.PI / 2): number {
  const a = THREE.MathUtils.clamp(amount, 0, 1);
  if (a <= 0) return GATE_LEAN;
  // Das Seil ist gerissen: die geneigte Platte ruckt kurz, dann kippt sie ganz
  if (a < 0.16) return GATE_LEAN + Math.sin((a / 0.16) * Math.PI * 3) * 0.03 * (a / 0.16) - 0.008;
  if (a < 0.86) return GATE_LEAN + (quarter - GATE_LEAN) * Math.pow((a - 0.16) / 0.7, 2.3);
  if (a < 0.94) return quarter - Math.sin(((a - 0.86) / 0.08) * Math.PI) * 0.085;
  return quarter;
}

type Style = {
  ropeY: number;
  ropeWidth: number;
  post: (kit: Kit, post: THREE.Group) => void;
  /** halbe Breite der Platte in Höhe y (der Bogenstein wird oben schmal) und größte Höhe der Ranken */
  half?: (y: number) => number;
  vineTop?: number;
};

/**
 * Pfosten mit Öse: gerader Holzpfosten, oben ein dunkler Metallring auf einem Querstift. Das Seil läuft im Bogen durch den Ring
 * und liegt innen auf dessen Unterseite auf; die Welt dreht den Pfosten so, dass der Ring quer zum Seil steht (siehe `layoutEye`).
 * Ursprung am Boden.
 */
function postShape(kit: Kit, post: THREE.Group, trunk: string, _fork: string, radius = 0.036) {
  buildEyePost(kit, post, { radius, trunk }, POST_HEIGHT);
  post.add(mesh(kit.geo("gatePostFoot", () => new THREE.CylinderGeometry(0.075, 0.095, 0.05, 10)), kit.mat(PALETTE.stoneDark), [0, 0.02, 0]));
}

function parts(kit: Kit, style: Style, build: (slab: THREE.Group, face: THREE.Group, collar: THREE.Group) => void): StoneGateRig {
  const group = new THREE.Group();
  group.name = "stone-gate";
  const pivot = new THREE.Group();
  pivot.position.set(0, 0, EDGE);
  // Platte: z von 0 bis GATE_THICK; die Verzierungen sitzen auf der −z-Seite (face) und als Ranke (collar) um die Platte.
  const slab = new THREE.Group();
  slab.position.set(0, 0, 0);
  const face = new THREE.Group();
  face.position.set(0, 0, -0.002);
  face.rotation.y = Math.PI;
  const collar = new THREE.Group();
  pivot.add(slab, face, collar);
  group.add(pivot);
  build(slab, face, collar);
  slab.add(vines(kit, style));
  const post = new THREE.Group();
  post.name = "gate-post";
  style.post(kit, post);
  group.add(post);
  // Seilansatz: hinter dem Rankenband an der Oberkante der Rückseite, mit dem Ruhewinkel der Platte gedreht
  const ropeAnchor = new THREE.Vector3(0, style.ropeY, -0.03 - 0.025).applyAxisAngle(new THREE.Vector3(1, 0, 0), GATE_LEAN).add(new THREE.Vector3(0, 0, EDGE));
  const coil = new THREE.Group();
  coil.name = "rope-coil";
  coil.visible = false;
  {
    const green = kit.mat("#7aa863", { roughness: 0.9 });
    const loop = kit.geo("gateCoil", () => new THREE.TorusGeometry(1, 0.17, 6, 16));
    [0.032, 0.026].forEach((r, i) => {
      const item = mesh(loop, green, [0.03 - i * 0.02, style.ropeY + 0.075 - i * 0.012, -0.05 - i * 0.012], [r, r, r], [0.2, 0.3 + i * 0.5, i]);
      item.castShadow = false;
      coil.add(item);
    });
    coil.add(mesh(kit.geo("gateCoilEnd", () => new THREE.SphereGeometry(1, 7, 5)), kit.mat("#55854f", { roughness: 0.9 }), [0.05, style.ropeY + 0.06, -0.06], [0.02, 0.02, 0.02]));
    slab.add(coil);
  }
  let postSide: 1 | -1 = 1;
  const postTop = () => new THREE.Vector3(postSide * POST_OFFSET, POST_HEIGHT, POST_Z);
  const stub = new THREE.Group();
  const placePost = () => {
    post.position.set(postSide * POST_OFFSET, 0, POST_Z);
    stub.clear();
    const top = postTop();
    const out = top.clone().add(new THREE.Vector3(postSide * 0.5, -0.45, -0.25));
    // Öse quer zum Seil (die Welt dreht sie für ihr eigenes Seil neu, siehe connectTurnip); das Seil läuft im Bogen um ihre Röhre
    const layout = layoutEye(ropeAnchor, top, out, 0, (post.userData.eye as EyeHandle).radius);
    stub.add(ropePieces(kit, [ropeAnchor, top, out], layout.arc));
    placeEye(post, layout);
  };
  // Staubwolke und Spritzer am Aufschlag
  const puff = new THREE.Group();
  puff.visible = false;
  puff.position.set(0, 0.03, 0);
  const ball = kit.geo("gatePuff", () => new THREE.SphereGeometry(0.07, 8, 6));
  const dust = kit.mat(PALETTE.paper, { transparent: true, opacity: 0.85, roughness: 1 });
  for (let i = 0; i < 9; i++) {
    const item = mesh(ball, dust);
    item.castShadow = false;
    puff.add(item);
  }
  group.add(puff);
  let overWater = false;
  let ramp = false;
  const rig: StoneGateRig = {
    group,
    tip(amount) {
      if (ramp) {
        // Rampe: die Platte steht schon mit dem Fuß dort, wo sie liegen wird, quer vor der Wand, und kippt zur Wand hin
        pivot.rotation.x = gateAngle(amount, RAMP_TIP);
        pivot.position.z = RAMP_FOOT;
      } else {
        pivot.rotation.x = gateAngle(amount);
        pivot.position.z = EDGE;
      }
      collar.visible = amount < 0.4;
    },
    setRamp(on) {
      if (ramp === on) return;
      ramp = on;
      ropeAnchor.z += on ? RAMP_FOOT - EDGE : EDGE - RAMP_FOOT;
      rig.tip(0);
      placePost();
    },
    thud(amount) {
      puff.visible = amount > 0.001 && amount < 0.999;
      const spread = Math.sin(amount * Math.PI * 0.5);
      puff.children.forEach((item, i) => {
        const a = (i / 9) * Math.PI * 2;
        const reach = 0.25 + spread * 0.32;
        item.position.set(Math.sin(a) * reach * 0.9, 0.03 + spread * (overWater ? 0.2 : 0.07) * (1 + (i % 3) * 0.3), Math.cos(a) * reach * 0.55);
        item.scale.setScalar(Math.max(0.01, (1 - amount) * (overWater ? 0.6 : 1) * 0.9));
      });
    },
    setOverWater(over) {
      overWater = over;
    },
    setPostSide(side) {
      postSide = side;
      placePost();
    },
    ropeAnchor,
    coil,
    postTop,
    stub,
  };
  group.add(stub);
  placePost();
  rig.tip(0);
  return rig;
}

/**
 * Efeu auf der Platte: zwei Ranken entlang jeder Längskante (Spuren nahe der Kante, die Mitte bleibt frei für die Füße), mit
 * Blättern, in den Farben der Ranke der Riegelrübe. Flach liegend ist die Spur höchstens 3 cm hoch; als Rampe sind die
 * Spuren der Halt für die Pfoten. Die Mittellinien stehen in `userData.tube` (Kollisionsprüfung).
 */
function vines(kit: Kit, style: Style) {
  const group = new THREE.Group();
  group.name = "gate-vines";
  const half = style.half ?? (() => GATE_WIDTH / 2);
  const top = style.vineTop ?? GATE_HEIGHT - 0.03;
  const [light, dark] = [kit.mat("#7aa863", { roughness: 0.9 }), kit.mat("#55854f", { roughness: 0.9 })];
  const leafLook = [kit.mat("#74a65f", { roughness: 0.9 }), kit.mat("#4b8650", { roughness: 0.9 })];
  const leaf = kit.geo("gateVineLeaf", () => new THREE.SphereGeometry(1, 8, 5));
  const R = 0.011;
  let n = 0;
  for (const side of [-1, 1]) {
    VINE_LANES.forEach((lane, k) => {
      const phase = (side + 1) * 1.3 + k * 2.1;
      const points: THREE.Vector3[] = [];
      for (let y = 0.02; y <= top; y += 0.06) {
        const x = Math.min(lane, half(y) - 0.07) + Math.sin(y * 6.5 + phase) * 0.018;
        points.push(new THREE.Vector3(side * x, y, -R * 0.55));
      }
      const curve = new THREE.CatmullRomCurve3(points);
      const geometry = new THREE.TubeGeometry(curve, points.length * 3, R, 5, false);
      geometry.userData.tube = { points: curve.getPoints(points.length * 3), radii: new Array(points.length * 3 + 1).fill(R) };
      const strand = mesh(geometry, k ? dark : light);
      strand.castShadow = false;
      group.add(strand);
      // Blätter wechselseitig an der Außenseite der Spur, flach auf der Platte
      for (let y = 0.1 + k * 0.07; y < top - 0.02; y += 0.17) {
        const x = Math.min(lane, half(y) - 0.07) + Math.sin(y * 6.5 + phase) * 0.018;
        const turn = (n++ % 2 ? 1 : -1) * 0.5;
        const size = 0.03 + (n % 3) * 0.006;
        const item = mesh(leaf, leafLook[n % 2], [side * (x + 0.035), y, -0.006], [size * 1.7, size, 0.0055], [0, 0, side * (Math.PI / 2 - turn)]);
        item.castShadow = false;
        group.add(item);
      }
    });
  }
  return group;
}

const flatDecal = (kit: Kit, group: THREE.Group, geometry: THREE.BufferGeometry, color: string, x: number, y: number, lift = 0.001) => {
  const item = mesh(geometry, kit.mat(color, { roughness: 1 }), [x, y, lift]);
  item.castShadow = false;
  item.receiveShadow = false;
  group.add(item);
  return item;
};

/** Rankenband, das die Platte unten umschlingt (verschwindet, wenn die Platte fällt). */
function wrap(kit: Kit, collar: THREE.Group, y: number, width: number) {
  const band = kit.geo("gateWrap", () => rbox(1, 1, 1, 0.1));
  collar.add(mesh(band, kit.mat("#4b8650", { roughness: 0.9 }), [0, y, GATE_THICK / 2], [width + 0.025, 0.05, GATE_THICK + 0.028]));
  const blade = kit.geo("gateWrapLeaf", () => new THREE.SphereGeometry(1, 7, 5));
  for (const [x, dy, t] of [[-0.3, 0.08, 0.5], [0.12, 0.085, -0.4], [0.33, 0.07, 0.8], [-0.1, -0.075, -0.6]] as const)
    collar.add(mesh(blade, kit.mat("#74a65f", { roughness: 0.9 }), [x, y + dy, -0.04], [0.065, 0.032, 0.012], [0, 0, t]));
}

/** A: Findling-Platte mit Ring und drei Kerben, Moosschopf oben. */
const A_ROPE_Y = 0.84, B_ROPE_Y = 0.76, B_ROPE_WIDTH = 0.7, C_ROPE_Y = 0.82;
function monolith(kit: Kit): StoneGateRig {
  return parts(kit, { ropeY: A_ROPE_Y, ropeWidth: GATE_WIDTH, post: (k, p) => postShape(k, p, PALETTE.woodLight, PALETTE.wood) }, (slab, face, collar) => {
    slab.add(mesh(kit.geo("gateA-slab", () => rbox(GATE_WIDTH, GATE_HEIGHT, GATE_THICK, 0.06)), kit.mat(PALETTE.stone), [0, GATE_HEIGHT / 2, GATE_THICK / 2]));
    slab.add(mesh(kit.geo("gateA-moss", () => new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), kit.mat(PALETTE.moss), [-0.12, GATE_HEIGHT - 0.012, GATE_THICK / 2], [0.22, 0.05, GATE_THICK / 2 - 0.004]));
    flatDecal(kit, face, kit.geo("gateA-ring", () => new THREE.RingGeometry(0.19, 0.25, 26)), PALETTE.stoneDark, 0, 0.62, 0.001);
    flatDecal(kit, face, kit.geo("gateA-eye", () => new THREE.CircleGeometry(0.1, 20)), PALETTE.stoneDark, 0, 0.62, 0.001);
    for (const x of [-0.24, 0, 0.24]) flatDecal(kit, face, kit.geo("gateA-groove", () => new THREE.PlaneGeometry(0.06, 0.3)), PALETTE.stoneDark, x, 0.28, 0.001);
    wrap(kit, collar, A_ROPE_Y, GATE_WIDTH);
  });
}

/** B: Bogenstein mit Spiralzeichen, dunkler, wie ein Grenzstein. */
function arch(kit: Kit): StoneGateRig {
  const archHalf = (y: number) => {
    const w = GATE_WIDTH / 2,
      shoulder = GATE_HEIGHT - w;
    return y <= shoulder ? w : Math.sqrt(Math.max(0, w * w - (y - shoulder) ** 2));
  };
  return parts(kit, { half: archHalf, vineTop: 0.8, ropeY: B_ROPE_Y, ropeWidth: B_ROPE_WIDTH, post: (k, p) => { postShape(k, p, PALETTE.woodDark, PALETTE.woodDark, 0.04); p.add(mesh(k.geo("gatePostCap", () => new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2)), k.mat(PALETTE.stoneDark), [0, 0.04, 0], [0.1, 0.06, 0.1])); } }, (slab, face, collar) => {
    const shape = new THREE.Shape();
    const w = GATE_WIDTH / 2,
      shoulder = GATE_HEIGHT - w;
    shape.moveTo(-w, 0);
    shape.lineTo(w, 0);
    shape.lineTo(w, shoulder);
    shape.absarc(0, shoulder, w, 0, Math.PI, false);
    shape.lineTo(-w, 0);
    const geometry = kit.geo("gateB-slab", () => {
      const g = new THREE.ExtrudeGeometry(shape, { depth: GATE_THICK - 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 14 });
      g.translate(0, 0, 0.01);
      return g;
    });
    slab.add(mesh(geometry, kit.mat("#8f8b82"), [0, 0, 0]));
    flatDecal(kit, face, kit.geo("gateB-ring", () => new THREE.RingGeometry(0.15, 0.2, 24)), PALETTE.cream, 0, 0.58, 0.001);
    flatDecal(kit, face, kit.geo("gateB-ring2", () => new THREE.RingGeometry(0.06, 0.1, 20)), PALETTE.cream, 0, 0.58, 0.0016);
    flatDecal(kit, face, kit.geo("gateB-bar", () => new THREE.PlaneGeometry(0.46, 0.05)), PALETTE.cream, 0, 0.27, 0.001);
    flatDecal(kit, face, kit.geo("gateB-bar2", () => new THREE.PlaneGeometry(0.3, 0.05)), PALETTE.cream, 0, 0.18, 0.001);
    wrap(kit, collar, B_ROPE_Y, B_ROPE_WIDTH);
  });
}

/** C: Platte mit hellen Querbändern und vier goldenen Nieten, wie ein Riegel. */
function banded(kit: Kit): StoneGateRig {
  return parts(kit, { ropeY: C_ROPE_Y, ropeWidth: GATE_WIDTH, post: (k, p) => { postShape(k, p, PALETTE.wood, PALETTE.woodDark); p.add(mesh(k.geo("gatePostBand", () => new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10)), k.mat(PALETTE.gold, { roughness: 0.6 }), [0, 0.75, 0])); } }, (slab, face, collar) => {
    slab.add(mesh(kit.geo("gateC-slab", () => rbox(GATE_WIDTH, GATE_HEIGHT - 0.1, GATE_THICK, 0.04)), kit.mat("#9b968c"), [0, (GATE_HEIGHT - 0.1) / 2, GATE_THICK / 2]));
    slab.add(mesh(kit.geo("gateC-cap", () => rbox(GATE_WIDTH + 0.04, 0.1, GATE_THICK, 0.04)), kit.mat(PALETTE.stoneDark), [0, GATE_HEIGHT - 0.05, GATE_THICK / 2]));
    for (const y of [0.3, 0.55, 0.78]) flatDecal(kit, face, kit.geo("gateC-band", () => new THREE.PlaneGeometry(GATE_WIDTH - 0.1, 0.1)), PALETTE.cream, 0, y, 0.001);
    for (const [x, y] of [[-0.33, 0.55], [0.33, 0.55], [-0.33, 0.3], [0.33, 0.3]] as const)
      flatDecal(kit, face, kit.geo("gateC-stud", () => new THREE.CircleGeometry(0.035, 12)), PALETTE.gold, x, y, 0.0016);
    wrap(kit, collar, C_ROPE_Y, GATE_WIDTH);
  });
}

/** Nur für die Galerie: die höhere Ebene (eine Stufe), an die sich die Rampe lehnt, auf der +z-Seite des Tors. */
function demoWall() {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1.3, STEP_HEIGHT + 0.5, 1), new THREE.MeshStandardMaterial({ color: PALETTE.earth, roughness: 1 }));
  wall.position.set(0, (STEP_HEIGHT - 0.5) / 2, 1);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 1), new THREE.MeshStandardMaterial({ color: PALETTE.path, roughness: 1 }));
  top.position.set(0, STEP_HEIGHT + 0.01, 1);
  const group = new THREE.Group();
  group.add(wall, top);
  wall.castShadow = wall.receiveShadow = top.castShadow = top.receiveShadow = true;
  return group;
}

export const stoneGateAsset: AssetDef<Record<string, never>, StoneGateRig> = {
  id: "stonegate",
  label: "Steintor",
  defaultVariant: "a",
  reason: "Die breite Steinplatte mit Ring und Kerben ist eindeutig ein schweres, festes Tor; das geneigte Tor und das straffe Seil über den Pfosten zeigen, dass die Rübe es hält, und flach liegend ist sie ein ruhiger, heller Steinweg.",
  variants: [
    { id: "a", label: "Findling-Platte", note: "Hohe Platte mit Ring und drei Kerben, Moos oben, Seil über einen Astgabel-Pfosten", build: monolith },
    { id: "b", label: "Bogenstein", note: "Dunkler Stein mit Rundbogen und hellen Zeichen, dunkler Pfosten mit Steinfuß", build: arch },
    { id: "c", label: "Riegelplatte", note: "Platte mit hellen Querbändern und goldenen Nieten, Pfosten mit Goldband", build: banded },
  ],
  demo: {
    params: {},
    ground: "path",
    turn: Math.PI,
    states: [
      { label: "liegt als Weg", apply: (r) => (r.tip(1), r.thud(0), (r.stub.visible = false)) },
      { label: "als Rampe", apply: (r) => (r.setRamp(true), r.tip(1), r.thud(0), (r.stub.visible = false), r.group.add(demoWall())) },
      { label: "kippt", apply: (r) => (r.tip(0.62), r.thud(0), (r.stub.visible = false)) },
      { label: "steht", apply: (r) => (r.tip(0), r.thud(0), (r.stub.visible = true)) },
    ],
  },
};
