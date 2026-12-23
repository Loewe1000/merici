/**
 * Nutrotto als Koch: dieselbe Figur wie überall (`WeltFigur`), hier mit Kochmütze, Messer und Kochlöffel. Haltungen gehen weich ineinander
 * über; `bild` rechnet die Haltung für ein Bild aus und zeichnet nicht selbst.
 */
import * as THREE from "three";
import { Bau, FARBE, klemme, misch, Q } from "../welt";
import { restPose, WeltFigur, type ArmPose } from "./weltFigur";
import type { Handgriff } from "./kuecheSpeisen";

export type Tun = Handgriff | "ruhe" | "gehen" | "stellen" | "warten";

/**
 * Starre Teile der Figur je Gelenk zu einem Netz zusammenfassen: gleiches Aussehen, aber nur ein Drittel der Zeichenaufrufe. Arme und Schwanz
 * formen sich jedes Bild neu und bleiben eigene Netze.
 */
function buendle(gelenke: THREE.Object3D[], mat: THREE.Material): void {
  const grenze = new Set(gelenke);
  for (const gelenk of gelenke) {
    gelenk.updateWorldMatrix(true, true);
    const zurueck = gelenk.matrixWorld.clone().invert();
    const netze: THREE.Mesh[] = [];
    const suche = (o: THREE.Object3D) => {
      for (const kind of o.children) {
        if (grenze.has(kind)) continue;
        const netz = kind as THREE.Mesh;
        if (netz.isMesh && netz.name !== "Arm" && netz.name !== "Schwanz") netze.push(netz);
        suche(kind);
      }
    };
    suche(gelenk);
    if (!netze.length) continue;
    const b = new Bau();
    for (const netz of netze) {
      const farbe = `#${(netz.material as THREE.MeshStandardMaterial).color.getHexString()}`;
      b.teil(netz.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(zurueck, netz.matrixWorld)), farbe, { glatt: true });
    }
    for (const netz of netze) { netz.removeFromParent(); netz.geometry.dispose(); (netz.material as THREE.Material).dispose(); }
    gelenk.add(b.netz(mat));
  }
}

const muetze = () => {
  const b = new Bau().rohr(0.225, 0.215, 0.13, "#fffdf6", { p: [0, 0.05, 0] }, 22).kugel(0.17, "#ffffff", { p: [0, 0.2, 0] }, 14);
  for (let i = 0; i < 6; i++) b.kugel(0.125, i % 2 ? "#ffffff" : "#f6f1e4", { p: [Math.cos(i * 1.047) * 0.15, 0.19, Math.sin(i * 1.047) * 0.15] }, 12);
  return b;
};
const messer = () => new Bau().quader(0.045, 0.05, 0.15, FARBE.holzDunkel, { p: [0, 0, 0] }, 0.016).quader(0.018, 0.1, 0.27, "#dfe6ea", { p: [0, -0.02, -0.2] }, 0.008);
const loeffel = () => new Bau().rohr(0.018, 0.018, 0.42, FARBE.holzHell, { p: [0, -0.1, -0.04], r: [0.35, 0, 0] }, 8).kugel(0.055, FARBE.holzHell, { p: [0, -0.31, -0.115], s: [1, 1.2, 0.5] }, 10);

const RUHE = restPose();
/** Blick zur Kamera; `blick` zählt von dort nach rechts */
const VORN = Math.PI;

export class Koch {
  readonly figur: WeltFigur;
  readonly gruppe = new THREE.Group();
  tun: Tun = "ruhe";
  /** Drehung gegen den Blick zur Kamera (positiv: nach rechts) */
  blick = 0;
  private werkzeug: Partial<Record<Tun, THREE.Object3D>> = {};
  private jetzt = { x0: 0.05, x1: 0.05, o0: 0.18, o1: 0.18, e0: 0.08, e1: 0.08, lean: 0, kopf: 0, kopfY: 0, roll: 0, y: 0, dreh: 0 };

  constructor(mat: THREE.Material, zeichne: () => void) {
    this.figur = new WeltFigur({ render: zeichne });
    const { rig } = this.figur;
    buendle([this.figur.tilt, rig.body, rig.head, ...rig.eyes, ...rig.elbows, ...rig.legs], mat);
    const hut = muetze().netz(mat);
    hut.position.set(0, 0.22, 0.03);
    hut.rotation.x = 0.1;
    hut.scale.setScalar(1.12);
    rig.head.add(hut);
    const m = messer().netz(mat);
    const l = loeffel().netz(mat);
    m.position.set(0.02, -0.16, -0.12);
    m.rotation.x = -0.75;
    l.position.set(0.02, -0.12, -0.12);
    l.rotation.x = -0.5;
    rig.elbows[1].add(m, l);
    this.werkzeug = { schneiden: m, ruehren: l };
    this.figur.group.scale.setScalar(1.3);
    this.gruppe.add(this.figur.group);
  }

  /** `t` und `dt` in Sekunden; `sofort` überspringt die weichen Übergänge (reduzierte Bewegung) */
  bild(t: number, dt: number, sofort = false): void {
    const { tun } = this;
    const s = sofort ? 0 : Math.sin(t * 17);
    const z = { x0: 0.05, x1: 0.05, o0: 0.18, o1: 0.18, e0: 0.08, e1: 0.08, lean: 0, kopf: 0, kopfY: 0, roll: 0, y: 0, dreh: this.blick };
    if (tun === "gehen") Object.assign(z, { x0: 0.75 * s, x1: -0.75 * s, e0: 0.5, e1: 0.5, y: sofort ? 0 : Math.abs(s) * 0.045, roll: s * 0.06, lean: -0.06 });
    else if (tun === "schneiden") Object.assign(z, { x0: 1.05, o0: -0.25, e0: 0.5, x1: 1.15 + 0.32 * s, o1: -0.18, e1: 0.55 + 0.15 * s, lean: -0.12, kopf: -0.24, y: 0.01 * s });
    else if (tun === "ruehren") Object.assign(z, { x0: 1.1, o0: -0.15, e0: 0.55, x1: 1.2 + 0.2 * Math.cos(t * 13), o1: -0.12 + 0.28 * Math.sin(t * 13), e1: 0.45, lean: -0.1, kopf: -0.2, roll: sofort ? 0 : 0.03 * Math.sin(t * 13) });
    else if (tun === "waschen") Object.assign(z, { x0: 1.15 + 0.2 * s, x1: 1.15 - 0.2 * s, o0: -0.25, o1: -0.25, e0: 0.5, e1: 0.5, lean: -0.14, kopf: -0.22 });
    else if (tun === "legen") Object.assign(z, { x0: 1.1 + 0.15 * s, x1: 1.1 - 0.15 * s, o0: -0.12, o1: -0.12, e0: 0.5, e1: 0.5, lean: -0.12, kopf: -0.2 });
    else if (tun === "stellen") Object.assign(z, { x0: 1.5, x1: 1.5, o0: 0.02, o1: 0.02, e0: 0.2, e1: 0.2, lean: -0.16, kopf: -0.12 });
    else if (tun === "warten") Object.assign(z, { x0: 0.75, x1: 0.75, o0: -0.5, o1: -0.5, e0: 1.15, e1: 1.15, kopf: -0.08, kopfY: sofort ? 0 : Math.sin(t * 1.3) * 0.22, y: sofort ? 0 : Math.max(0, Math.sin(t * 5)) * 0.012 });
    else if (!sofort) Object.assign(z, { kopfY: Math.sin(t * 0.7) * 0.16, y: Math.sin(t * 2) * 0.004 });
    const j = this.jetzt;
    const k = sofort ? 1 : 1 - Math.exp(-dt * (tun === "gehen" ? 16 : 20));
    for (const n of Object.keys(z) as (keyof typeof z)[]) j[n] = misch(j[n], z[n], k);
    const arme: [ArmPose, ArmPose] = [{ x: j.x0, out: j.o0, elbow: j.e0 }, { x: j.x1, out: j.o1, elbow: j.e1 }];
    const zwinkern = sofort ? 0 : klemme(1 - Math.abs((t % 3.7) - 0.12) * 12);
    this.figur.setBase({ ...RUHE, lean: j.lean, roll: j.roll, headPitch: j.kopf, headYaw: j.kopfY, squint: zwinkern, tailWag: sofort ? 0 : Math.sin(t * 2.4) * 0.14, arms: arme });
    this.figur.group.position.y = j.y;
    this.gruppe.rotation.y = VORN + j.dreh;
    for (const [n, o] of Object.entries(this.werkzeug)) o.visible = n === tun;
  }
  dispose(): void { this.figur.dispose(); }
}
/** Drehung, die quer durch den Raum schaut */
export const SEITE = Q * 0.8;
