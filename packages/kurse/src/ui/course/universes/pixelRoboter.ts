/**
 * Der Malroboter: ein Blechmodell mit Kettenlaufwerk, Farbtank und Walze. Maße in Feldern, er schaut nach +z (die Walze voran) und bleibt
 * so schmal, dass ringsum die Farbe seines Felds zu sehen ist. Der Tank und die Walze zeigen die zuletzt gewählte Farbe.
 */
import * as THREE from "three";
import { Bau, FARBE, Q, zufall } from "../welt";

const BLECH = "#74d3ca";
const BLECH_DUNKEL = "#2d8f92";
const GUMMI = "#33363d";
const STOLLEN = 15;
const [LANG, RUND] = [0.34, 0.08];
const UMFANG = 2 * LANG + 2 * Math.PI * RUND;
/** Leerer Tank: helles Glas */
const GLAS = "#e4f1ee";

export class Roboter {
  readonly gruppe = new THREE.Group();
  private koerper = new THREE.Group();
  private walze = new THREE.Group();
  private farbe = new THREE.MeshStandardMaterial({ color: GLAS, roughness: 0.28 });
  private walzenNetz: THREE.Mesh;
  private stollen: THREE.InstancedMesh;
  private weg = 0;
  /** Ansatzpunkt der Walze vor der Mitte (in Feldern) */
  static readonly WALZE = 0.3;

  constructor(material: THREE.Material) {
    const { gruppe, koerper, walze } = this;
    // Laufwerk
    const kette: [number, number][] = [];
    for (let i = 0; i <= 10; i++) kette.push([LANG / 2 + Math.sin((i / 10) * Math.PI) * RUND, RUND - Math.cos((i / 10) * Math.PI) * RUND]);
    for (let i = 0; i <= 10; i++) kette.push([-LANG / 2 - Math.sin((i / 10) * Math.PI) * RUND, RUND + Math.cos((i / 10) * Math.PI) * RUND]);
    const unten = new Bau();
    for (const s of [-1, 1]) {
      unten.platte(kette, 0.1, GUMMI, { p: [s * 0.225, 0.012, -0.02], r: [0, Q, 0] });
      for (const z of [-0.17, 0, 0.17]) unten.rohr(0.05, 0.05, 0.015, z ? FARBE.metallHell : FARBE.messing, { p: [s * 0.281, 0.092, z - 0.02], r: [0, 0, Q] }, 12);
    }
    unten.quader(0.36, 0.1, 0.4, BLECH_DUNKEL, { p: [0, 0.12, -0.02] });
    gruppe.add(unten.netz(material));
    this.stollen = new THREE.InstancedMesh(new THREE.BoxGeometry(0.108, 0.018, 0.03), new THREE.MeshStandardMaterial({ color: "#5b606b", roughness: 0.9 }), STOLLEN * 2);
    this.stollen.frustumCulled = false;
    gruppe.add(this.stollen);
    this.rolle(0);

    // Aufbau: Wanne, Deck mit Pfeil, Kopf mit großen Augen, Tank mit Messingkappen, Schlauch zur Walze
    const oben = new Bau();
    oben.quader(0.4, 0.15, 0.44, BLECH, { p: [0, 0.23, -0.03] }, 0.055)
      .quader(0.412, 0.032, 0.452, FARBE.creme, { p: [0, 0.205, -0.03] }, 0.015)
      .quader(0.3, 0.17, 0.2, FARBE.creme, { p: [0, 0.375, 0.075] }, 0.07)
      .quader(0.1, 0.02, 0.2, FARBE.orange, { p: [0, 0.458, 0.075] }, 0.008)
      .rohr(0.009, 0.013, 0.13, FARBE.metallDunkel, { p: [0.105, 0.52, 0.02] }, 6).kugel(0.034, FARBE.orange, { p: [0.105, 0.6, 0.02] }, 12);
    for (const s of [-1, 1]) {
      oben.kugel(0.082, BLECH_DUNKEL, { p: [s * 0.085, 0.425, 0.14] }, 16).kugel(0.074, "#ffffff", { p: [s * 0.085, 0.437, 0.158] }, 16).kugel(0.043, "#1d2330", { p: [s * 0.082, 0.462, 0.194] }, 12).kugel(0.014, "#ffffff", { p: [s * 0.082 + 0.018, 0.495, 0.214] }, 8);
      oben.rohr(0.03, 0.03, 0.03, FARBE.messing, { p: [s * 0.162, 0.375, 0.075], r: [0, 0, Q] }, 10);
      for (const z of [-0.2, 0.12]) oben.kugel(0.014, FARBE.messing, { p: [s * 0.17, 0.306, z - 0.03] }, 8);
      oben.rohr(0.108, 0.108, 0.028, FARBE.messing, { p: [s * 0.155, 0.375, -0.15], r: [0, 0, Q] }, 18).rohr(0.03, 0.03, 0.045, FARBE.metallDunkel, { p: [s * 0.172, 0.375, -0.15], r: [0, 0, Q] }, 10);
    }
    oben.rohr(0.036, 0.036, 0.035, FARBE.metallDunkel, { p: [0, 0.478, -0.15] }, 12);
    oben.schlauch([[-0.12, 0.33, -0.1], [-0.235, 0.36, 0.02], [-0.225, 0.3, 0.17], [-0.15, 0.2, 0.26]], 0.017, FARBE.dunkel);
    koerper.add(oben.netz(material));
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.29, 22).rotateZ(Q), this.farbe);
    tank.position.set(0, 0.375, -0.15);
    tank.castShadow = true;
    koerper.add(tank);

    // Walze an zwei Bügeln: hebt sich beim Fahren, drückt sich beim Malen aufs Feld
    walze.position.set(0, 0.17, 0.14);
    const buegel = new Bau();
    for (const s of [-1, 1]) buegel.quader(0.028, 0.03, 0.22, FARBE.metallHell, { p: [s * 0.235, -0.04, 0.09], r: [0.35, 0, 0] }, 0.01).rohr(0.024, 0.024, 0.03, FARBE.messing, { p: [s * 0.235, -0.085, 0.19], r: [0, 0, Q] }, 10);
    walze.add(buegel.netz(material));
    const rolle = new THREE.CylinderGeometry(0.072, 0.072, 0.42, 20, 4).rotateZ(Q);
    const ort = rolle.attributes.position as THREE.BufferAttribute;
    // Leicht flauschige Oberfläche, damit man die Drehung sieht
    for (let i = 0; i < ort.count; i++) { const k = 1 + (zufall(Math.round(ort.getY(i) * 900) + Math.round(ort.getZ(i) * 500)) - 0.5) * 0.12; ort.setXYZ(i, ort.getX(i), ort.getY(i) * k, ort.getZ(i) * k); }
    rolle.computeVertexNormals();
    this.walzenNetz = new THREE.Mesh(rolle, this.farbe);
    this.walzenNetz.position.set(0, -0.085, 0.19);
    this.walzenNetz.castShadow = true;
    walze.add(this.walzenNetz);
    gruppe.add(koerper, walze);
    gruppe.scale.setScalar(1.1);
  }
  /** Farbe in Tank und Walze; leer = noch keine Farbe gewählt */
  fuelle(farbe: string): void { this.farbe.color.set(farbe || GLAS); }
  /** Ketten und Walze drehen sich um den gefahrenen Weg weiter (in Feldern) */
  rolle(weg: number): void {
    this.weg += weg;
    this.walzenNetz?.rotateX(weg / 0.072);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), o = new THREE.Vector3(), eins = new THREE.Vector3(1, 1, 1), achse = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < STOLLEN; i++) {
      let s = (((i / STOLLEN) * UMFANG - this.weg) % UMFANG + UMFANG) % UMFANG;
      let y: number, z: number, w: number;
      const bogen = Math.PI * RUND;
      if (s < LANG) [y, z, w] = [0, s - LANG / 2, 0];
      else if ((s -= LANG) < bogen) { const a = s / RUND; [y, z, w] = [RUND - Math.cos(a) * RUND, LANG / 2 + Math.sin(a) * RUND, -a]; }
      else if ((s -= bogen) < LANG) [y, z, w] = [2 * RUND, LANG / 2 - s, 0];
      else { const a = (s - LANG) / RUND; [y, z, w] = [RUND + Math.cos(a) * RUND, -LANG / 2 - Math.sin(a) * RUND, -a]; }
      q.setFromAxisAngle(achse, w);
      [-1, 1].forEach((seite, k) => this.stollen.setMatrixAt(i * 2 + k, m.compose(o.set(seite * 0.225, y + 0.014, z - 0.02), q, eins)));
    }
    this.stollen.instanceMatrix.needsUpdate = true;
  }
  /** Haltung: `nick` kippt den Aufbau (Anfahren, Bremsen), `druck` 0 bis 1 senkt die Walze aufs Feld, `stauch` federt den Aufbau */
  haltung({ nick = 0, druck = 0, stauch = 0 } = {}): void {
    this.koerper.rotation.x = nick;
    this.koerper.scale.set(1 + stauch * 0.5, 1 - stauch, 1 + stauch * 0.5);
    this.walze.rotation.x = -0.28 + 0.3 * druck;
  }
}
