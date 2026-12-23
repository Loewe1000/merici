/**
 * Greifarm-Lager: der Hafenkran im Stil des Treibgut-Krans. Er fährt auf zwei roten Schienen HINTER der Reihe; ein gelber Teleskop-Ausleger
 * reicht nach vorn über die Kisten. So steht nichts zwischen Kamera und Zahlen. In der Kabine sitzt die Figur des Kindes an den Hebeln.
 *
 * Nullpunkt des Greifers: Unterkante des Kopfs. Eine gehaltene Kiste hängt mit ihrer Oberkante HANG darunter.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Bau, FARBE, klemme, misch, Q } from "../welt";
import { WeltFigur } from "./weltFigur";
import { KAI_Y } from "./lagerLayout";

interface CraneOptions {
  xLeft: number;
  xRight: number;
  /** Mitte der Schienen */
  z: number;
  railY: number;
  /** nur nötig, wenn nicht ohnehin laufend gezeichnet wird (reduzierte Bewegung) */
  render: () => void;
}
/** Höhe des Auslegers über den Schienen und Ansatz der Seile am Greiferkopf */
const AUSLEGER_Y = 0.34;
const KOPF = 0.44;
const PYLON = new THREE.Vector3(0, 1.22, -0.16);

export class Crane {
  readonly trolley = new THREE.Group();
  readonly slider = new THREE.Group();
  readonly gripper = new THREE.Group();
  /** Hier hängen gehaltene Kisten. */
  readonly holder = new THREE.Group();
  readonly figur: WeltFigur;
  private pendel = new THREE.Group();
  private seile: THREE.Mesh;
  private rohr: THREE.Mesh;
  private abspann: THREE.Mesh;
  private finger: THREE.Group[] = [];
  private readonly railY: number;
  private readonly z: number;
  /** Pendeln des Seils: Winkel, Winkelgeschwindigkeit, letzter Ort */
  private winkel = 0;
  private tempo = 0;
  private letztesX: number | null = null;
  /** Anteil des Pendelns (unten beim Greifen steht der Greifer still) */
  ruhe = 0;

  constructor(scene: THREE.Scene, mat: THREE.Material, { xLeft, xRight, z, railY, render }: CraneOptions) {
    this.railY = railY;
    this.z = z;
    scene.add(schienen(xLeft, xRight, z, railY).netz(mat));
    this.trolley.position.set(0, railY, z);
    this.trolley.add(wagen().netz(mat));

    this.figur = new WeltFigur({ render });
    fasseZusammen(this.figur, mat);
    this.figur.group.scale.setScalar(0.84);
    this.figur.group.position.set(0.68, 0.26, -0.02);
    this.figur.group.rotation.y = Math.PI - 0.32;
    const arm = { x: 0.95, out: 0.16, elbow: 0.55 };
    this.figur.setBase({ headPitch: 0.16, headYaw: 0.18, arms: [arm, { ...arm }] });
    this.trolley.add(this.figur.group);

    // Teleskop: das innere Rohr wird auf die Länge bis zum Greifer gestreckt.
    this.rohr = new Bau().quader(0.12, 0.12, 1, FARBE.messing, { p: [0, 0, 0.5] }, 0.02).netz(mat);
    this.rohr.position.y = AUSLEGER_Y;
    this.abspann = new Bau().rohr(0.014, 0.014, 1, FARBE.dunkel, {}, 5).netz(mat);
    this.trolley.add(this.rohr, this.abspann);

    this.slider.position.y = AUSLEGER_Y;
    this.slider.add(new Bau().quader(0.24, 0.17, 0.3, FARBE.rot, { p: [0, 0, 0.02] }, 0.04).rohr(0.09, 0.09, 0.29, FARBE.metallHell, { p: [0, -0.05, 0.02], r: [0, 0, Q] }, 14).netz(mat));
    this.seile = new Bau().rohr(0.017, 0.017, 1, FARBE.dunkel, { p: [-0.07, -0.5, 0] }, 5).rohr(0.017, 0.017, 1, FARBE.dunkel, { p: [0.07, -0.5, 0] }, 5).netz(mat);
    this.pendel.add(this.seile, this.gripper);
    this.slider.add(this.pendel);

    // Greifer: Glocke, Traverse und zwei Fingerpaare, die außen an der Kiste anliegen
    this.gripper.add(new Bau()
      .quader(1.06, 0.1, 0.3, FARBE.rot, { p: [0, 0.06, 0] }, 0.03).quader(0.86, 0.045, 0.38, FARBE.metallDunkel, { p: [0, 0.03, 0] }, 0.015)
      .rohr(0.12, 0.2, 0.16, FARBE.rot, { p: [0, 0.18, 0] }, 18).ring(0.165, 0.025, FARBE.creme, { p: [0, 0.17, 0], r: [Q, 0, 0] })
      .rohr(0.1, 0.1, 0.12, FARBE.metallHell, { p: [0, 0.33, 0], r: [Q, 0, 0] }, 16).quader(0.2, 0.05, 0.08, FARBE.metallDunkel, { p: [0, 0.4, 0] }, 0.02).netz(mat));
    for (const s of [-1, 1]) {
      const paar = new THREE.Group();
      const b = new Bau().rohr(0.045, 0.045, 0.5, FARBE.metallHell, { p: [0, 0.03, 0], r: [Q, 0, 0] }, 10);
      for (const q of [-0.19, 0.19]) b.quader(0.05, 0.36, 0.13, FARBE.metall, { p: [s * 0.012, -0.15, q] }, 0.018).quader(0.035, 0.12, 0.13, FARBE.gelb, { p: [s * -0.006, -0.28, q] }, 0.012);
      paar.add(b.netz(mat));
      paar.position.y = 0.02;
      this.finger.push(paar);
      this.gripper.add(paar);
    }
    this.gripper.add(this.holder);
    this.trolley.add(this.slider);
    scene.add(this.trolley);
    this.setJaw(1, 0.5);
  }

  /** open: 0 = liegt an einer Kiste dieser Breite an … 1 = weit offen */
  setJaw(width: number, open: number) {
    [-1, 1].forEach((s, i) => {
      this.finger[i].position.x = s * (width / 2 + 0.035 + 0.02 * open);
      this.finger[i].rotation.z = s * open * 0.34;
    });
  }

  /** Ort des Greifers in der Welt; `grip` ist seine Größe (im Turm kleiner). */
  setPose(x: number, y: number, z: number, grip: number) {
    this.trolley.position.x = x;
    const vor = z - this.z;
    this.slider.position.z = vor;
    const oben = this.railY + AUSLEGER_Y;
    this.gripper.position.y = y - oben;
    this.gripper.scale.setScalar(grip);
    this.seile.scale.y = Math.max(0.05, oben - y - KOPF * grip + 0.04);
    this.rohr.scale.z = Math.max(0.2, vor);
    const spitze = new THREE.Vector3(0, AUSLEGER_Y + 0.08, vor);
    const richtung = spitze.clone().sub(PYLON);
    this.abspann.scale.y = richtung.length();
    this.abspann.position.copy(PYLON).addScaledVector(richtung, 0.5);
    this.abspann.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), richtung.normalize());
  }

  /** Eine Kiste hebt ab: Das Seil bekommt einen kleinen Schubs. */
  stups(kraft: number) {
    this.tempo += kraft;
  }
  /** Neuer Stand ohne Fahrt: Das Seil hängt still. */
  still() {
    this.winkel = this.tempo = 0;
    this.letztesX = null;
    this.pendel.rotation.z = 0;
  }
  /** Ein Bild lang: Das Seil hinkt der Fahrt nach und schwingt aus, die Figur schaut mit. Liefert, ob sich noch etwas bewegt. */
  lebe(zeit: number, dt: number): boolean {
    const x = this.trolley.position.x;
    const v = this.letztesX === null ? 0 : (x - this.letztesX) / Math.max(dt, 0.004);
    this.letztesX = x;
    const ziel = klemme(-v * 0.034, -0.15, 0.15);
    const schritte = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < schritte; i++) {
      const h = dt / schritte;
      this.tempo += (95 * (ziel - this.winkel) - 5.2 * this.tempo) * h;
      this.winkel += this.tempo * h;
    }
    this.pendel.rotation.z = this.winkel * (1 - this.ruhe);
    const f = this.figur;
    const hebel = klemme(v * 0.12, -0.35, 0.35);
    f.base.arms[0].x = misch(f.base.arms[0].x, 0.95 + hebel, klemme(dt * 12));
    f.base.arms[1].x = misch(f.base.arms[1].x, 0.95 - hebel - this.ruhe * 0.3, klemme(dt * 12));
    f.base.headPitch = misch(f.base.headPitch, 0.14 - this.ruhe * 0.2 + Math.sin(zeit * 1.1) * 0.015, klemme(dt * 8));
    f.base.headRoll = Math.sin(zeit * 0.7) * 0.03;
    f.base.tailWag = Math.sin(zeit * 1.7) * 0.12;
    f.apply();
    return Math.abs(this.winkel) > 0.0015 || Math.abs(v) > 0.001;
  }
  dispose() {
    this.figur.dispose();
  }
}

/** Zwei Schienen auf Böcken mit Steinfüßen, wie die Kranbrücke über den Fluss, nur längs des Kais */
function schienen(links: number, rechts: number, z: number, hoch: number): Bau {
  const b = new Bau();
  const [mitte, lang] = [(links + rechts) / 2, rechts - links];
  for (const s of [-1, 1]) b.quader(lang + 0.7, 0.17, 0.11, FARBE.rot, { p: [mitte, hoch, z + s * 0.26] }, 0.025).quader(lang + 0.6, 0.045, 0.05, FARBE.metallHell, { p: [mitte, hoch + 0.1, z + s * 0.26] }, 0);
  const n = Math.max(4, Math.round(lang / 0.62));
  for (let i = 0; i <= n; i++) b.quader(0.11, 0.05, 0.56, FARBE.creme, { p: [links + (lang * i) / n, hoch - 0.02, z] }, 0.01);
  for (const x of [links, rechts]) {
    const h = hoch - KAI_Y;
    for (const s of [-1, 1]) {
      const [unten, oben] = [z + s * 0.62, z + s * 0.27];
      const l = Math.hypot(h, unten - oben);
      b.quader(0.16, l, 0.16, FARBE.rot, { p: [x, KAI_Y + h / 2, (unten + oben) / 2], r: [Math.atan2(oben - unten, h), 0, 0] }, 0.03)
        .quader(0.46, 0.2, 0.42, FARBE.steinHell, { p: [x, KAI_Y + 0.1, unten] }, 0.05);
    }
    for (const u of [0.28, 0.52, 0.76]) b.quader(0.08, 0.08, 2 * misch(0.62, 0.27, u), FARBE.creme, { p: [x, KAI_Y + h * u, z] }, 0.02);
    b.quader(0.24, 0.24, 0.74, FARBE.rotDunkel, { p: [x, hoch - 0.02, z] }, 0.04);
    // Puffer am Ende der Schienen
    const s = Math.sign(x - mitte);
    for (const q of [-1, 1]) b.quader(0.08, 0.24, 0.13, FARBE.gelb, { p: [x + s * 0.32, hoch + 0.18, z + q * 0.26] }, 0.02);
  }
  return b;
}

/** Laufwagen mit Kabine rechts, Mast und festem Teil des Auslegers. Ursprung: Oberkante der Schienen, Mitte Ausleger */
function wagen(): Bau {
  const b = new Bau();
  b.quader(1.52, 0.12, 0.74, FARBE.rotDunkel, { p: [0.4, 0.2, 0] }, 0.04);
  for (const x of [-0.2, 1.0]) for (const s of [-1, 1]) b.rohr(0.095, 0.095, 0.09, FARBE.metallDunkel, { p: [x, 0.17, s * 0.26], r: [Q, 0, 0] }, 16).rohr(0.035, 0.035, 0.12, FARBE.messing, { p: [x, 0.17, s * 0.26], r: [Q, 0, 0] }, 10);
  // Kabine: rote Wanne mit cremefarbenem Rand
  const [kx, kb, kt] = [0.68, 0.88, 0.72];
  b.quader(kb, 0.05, kt, FARBE.holz, { p: [kx, 0.28, 0] }, 0.01);
  for (const s of [-1, 1]) b.quader(0.07, 0.36, kt, FARBE.rot, { p: [kx + (s * kb) / 2, 0.42, 0] }, 0.025).quader(0.1, 0.05, kt + 0.05, FARBE.creme, { p: [kx + (s * kb) / 2, 0.61, 0] }, 0.02);
  b.quader(kb, 0.4, 0.07, FARBE.rot, { p: [kx, 0.44, -kt / 2] }, 0.025).quader(kb, 0.26, 0.07, FARBE.rot, { p: [kx, 0.37, kt / 2] }, 0.025).quader(kb + 0.05, 0.05, 0.1, FARBE.creme, { p: [kx, 0.51, kt / 2] }, 0.02);
  b.rohr(0.1, 0.1, 0.03, FARBE.messing, { p: [kx, 0.37, kt / 2 + 0.045], r: [Q, 0, 0] }, 20);
  for (const s of [-1, 1]) b.rohr(0.016, 0.016, 0.26, FARBE.metallHell, { p: [kx + s * 0.27, 0.6, kt / 2 - 0.09], r: [0.25, 0, 0] }, 6).kugel(0.042, s < 0 ? FARBE.gelb : FARBE.rotDunkel, { p: [kx + s * 0.27, 0.73, kt / 2 - 0.06] }, 10);
  // Mast und Ausleger
  b.quader(0.2, 0.2, 1.05, FARBE.gelb, { p: [0, AUSLEGER_Y, 0.05] }, 0.03).quader(0.26, 0.26, 0.1, FARBE.rot, { p: [0, AUSLEGER_Y, 0.54] }, 0.03);
  b.quader(0.3, 0.3, 0.3, FARBE.metallDunkel, { p: [0, AUSLEGER_Y, -0.52] }, 0.05);
  b.rohr(0.05, 0.075, 0.92, FARBE.rot, { p: [0, 0.76, PYLON.z] }, 12).rohr(0.085, 0.085, 0.07, FARBE.creme, { p: [0, 1.2, PYLON.z] }, 14).kugel(0.075, FARBE.messing, { p: [0, 1.29, PYLON.z] }, 12);
  b.schlauch([[0, 1.2, PYLON.z], [0, 0.85, -0.38], [0, AUSLEGER_Y + 0.12, -0.55]], 0.014, FARBE.dunkel);
  return b;
}

/**
 * Die Figur besteht aus über 50 Netzen. Hier ist sie klein und zeichnet in jedem Bild mit: Alles, was sich gemeinsam bewegt (Rumpf, Kopf,
 * Augen, Unterarme), wird zu je einem Netz mit Farben je Ecke. Die Einzelteile bleiben unsichtbar an ihrem Platz, das Gerüst ist unverändert.
 */
function fasseZusammen(figur: WeltFigur, mat: THREE.Material) {
  const { rig, group } = figur;
  const gelenke = new Set<THREE.Object3D>([rig.head, ...rig.eyes, ...rig.arms, ...rig.elbows, ...rig.tail.map((t) => t.joint)]);
  group.updateMatrixWorld(true);
  for (const gelenk of [figur.tilt, ...gelenke]) {
    const teile: THREE.BufferGeometry[] = [];
    const zurueck = gelenk.matrixWorld.clone().invert();
    const sammle = (o: THREE.Object3D) => {
      if (o !== gelenk && gelenke.has(o)) return;
      const m = o as THREE.Mesh;
      // Arme und Schwanz sind biegsame Hüllen und ändern ihre Form: Sie bleiben eigene Netze.
      if (m.isMesh && m.visible && m.name !== "Arm" && m.name !== "Schwanz") {
        const roh = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        const g = new THREE.BufferGeometry().setAttribute("position", roh.attributes.position).setAttribute("normal", roh.attributes.normal);
        const farbe = (m.material as THREE.MeshStandardMaterial).color;
        const vorher = roh.attributes.color;
        const farben = new Float32Array(roh.attributes.position.count * 3);
        for (let i = 0; i < farben.length / 3; i++) farben.set([farbe.r * (vorher?.getX(i) ?? 1), farbe.g * (vorher?.getY(i) ?? 1), farbe.b * (vorher?.getZ(i) ?? 1)], i * 3);
        g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
        teile.push(g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(zurueck, m.matrixWorld)));
        m.visible = false;
      }
      // Kopie der Liste: Das neue Netz kommt erst danach dazu.
      [...o.children].forEach(sammle);
    };
    sammle(gelenk);
    if (!teile.length) continue;
    const netz = new THREE.Mesh(mergeGeometries(teile)!, mat);
    netz.castShadow = gelenk === figur.tilt || gelenk === rig.head;
    gelenk.add(netz);
  }
  group.traverse((o) => { if (o.name === "Arm" || o.name === "Schwanz") o.castShadow = false; });
}

