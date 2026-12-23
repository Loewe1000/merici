/**
 * Treibgut: alle 3D-Modelle. Jedes Modell ist EIN Netz mit Farben je Ecke (`Bau` fügt die Teile zusammen): Das spart
 * Zeichenaufrufe, damit die Welt auch auf dem iPad flüssig bleibt.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Ding } from "../../treibgut/welt";

export const FARBE = {
  himmel: "#cfeaf0", gras: "#93c464", grasHell: "#a9d274", grasDunkel: "#7bb053", erde: "#b5895c", sand: "#ecd8a6", stein: "#b3b7ba", steinDunkel: "#8d9397",
  holz: "#c98f55", holzHell: "#e6b97e", holzDunkel: "#97623a", rinde: "#8a5a37", glas: "#4fb37c", glasHell: "#8ddcae", kork: "#d9ab74", papier: "#fff4d6",
  rot: "#e2573d", rotDunkel: "#b8412c", gelb: "#f7bc43", messing: "#e5ab35", creme: "#fdf1d8", blau: "#3a7bb8", blauDunkel: "#2b5a88", petrol: "#2f8f93", metall: "#6c7a86",
  metallHell: "#a7b4bd", dunkel: "#3b3a3a", laub: "#5da35a", laubHell: "#82be5f", tanne: "#3f8465", bernstein: "#ffa22b", weiss: "#ffffff", segel: "#fff8ea",
} as const;

type V3 = [number, number, number];
interface Lage { p?: V3; r?: V3; s?: V3 | number; glatt?: boolean }

/** Sammelt farbige Teile und verschmilzt sie zu einem Netz. */
export class Bau {
  private teile: THREE.BufferGeometry[] = [];
  teil(geo: THREE.BufferGeometry, farbe: string, { p = [0, 0, 0], r = [0, 0, 0], s = 1, glatt = false }: Lage = {}): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    const skala = typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), skala));
    if (!glatt) g.computeVertexNormals();
    const c = new THREE.Color(farbe);
    const n = g.attributes.position.count;
    const farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(farben, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
    this.teile.push(g);
    return this;
  }
  quader(b: number, h: number, t: number, farbe: string, lage?: Lage, rund = 0.03): this {
    return this.teil(rund > 0 ? new RoundedBoxGeometry(b, h, t, 2, Math.min(rund, b / 2.1, h / 2.1, t / 2.1)) : new THREE.BoxGeometry(b, h, t), farbe, { glatt: rund > 0, ...lage });
  }
  rohr(oben: number, unten: number, h: number, farbe: string, lage?: Lage, ecken = 14): this {
    return this.teil(new THREE.CylinderGeometry(oben, unten, h, ecken), farbe, { glatt: true, ...lage });
  }
  kugel(r: number, farbe: string, lage?: Lage, fein = 14): this {
    return this.teil(new THREE.SphereGeometry(r, fein, Math.round(fein * 0.7)), farbe, { glatt: true, ...lage });
  }
  klumpen(r: number, farbe: string, lage?: Lage): this {
    return this.teil(new THREE.IcosahedronGeometry(r, 1), farbe, lage);
  }
  kegel(r: number, h: number, farbe: string, lage?: Lage, ecken = 8): this {
    return this.teil(new THREE.ConeGeometry(r, h, ecken), farbe, lage);
  }
  ring(r: number, dick: number, farbe: string, lage?: Lage): this {
    return this.teil(new THREE.TorusGeometry(r, dick, 6, 22), farbe, { glatt: true, ...lage });
  }
  profil(punkte: [number, number][], farbe: string, lage?: Lage, ecken = 14): this {
    return this.teil(new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(x, y)), ecken), farbe, { glatt: true, ...lage });
  }
  geometrie(): THREE.BufferGeometry {
    const g = mergeGeometries(this.teile)!;
    this.teile.forEach((t) => t.dispose());
    this.teile = [];
    return g;
  }
  netz(mat: THREE.Material): THREE.Mesh {
    const m = new THREE.Mesh(this.geometrie(), mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const Q = Math.PI / 2;

// ------------------------------------------------------------------ Treibgut und Lager

export function dingGeometrie(ding: Ding): THREE.BufferGeometry {
  const b = new Bau();
  if (ding === "Holz") {
    b.rohr(0.17, 0.19, 0.92, FARBE.rinde, { r: [Q, 0, 0.1] }, 9);
    for (const z of [-1, 1]) b.rohr(0.145, 0.145, 0.03, FARBE.holzHell, { p: [0, 0, z * 0.46], r: [Q, 0, 0.1] }, 9).rohr(0.07, 0.07, 0.035, FARBE.holz, { p: [0, 0, z * 0.462], r: [Q, 0, 0.1] }, 9);
    b.rohr(0.035, 0.05, 0.2, FARBE.rinde, { p: [0.12, 0.17, 0.12], r: [0, 0, -0.7] }, 6).kugel(0.09, FARBE.laubHell, { p: [0.2, 0.25, 0.12], s: [1, 0.5, 1] }, 8);
  } else if (ding === "Flasche") {
    const lage: Lage = { r: [0.25, 0, 1.15] };
    b.profil([[0, -0.34], [0.15, -0.34], [0.175, -0.28], [0.175, 0.06], [0.07, 0.2], [0.065, 0.36], [0.085, 0.37], [0.085, 0.41], [0, 0.41]], FARBE.glas, lage);
    const v = new THREE.Vector3(0, 0.46, 0).applyEuler(new THREE.Euler(...lage.r!));
    b.rohr(0.055, 0.05, 0.13, FARBE.kork, { p: [v.x, v.y, v.z], r: lage.r }, 9);
    const e = new THREE.Vector3(0, -0.1, 0.02).applyEuler(new THREE.Euler(...lage.r!));
    b.rohr(0.181, 0.181, 0.2, FARBE.papier, { p: [e.x, e.y, e.z], r: lage.r }, 14);
    b.kugel(0.05, FARBE.weiss, { p: [-0.02, 0.17, 0.09], s: [2.2, 0.5, 0.7], r: [0, 0, -0.42] }, 7);
  } else if (ding === "Fass") {
    b.profil([[0, -0.36], [0.23, -0.36], [0.3, -0.12], [0.3, 0.12], [0.23, 0.36], [0, 0.36]], FARBE.holz, { r: [Q, 0, 0] }, 16);
    for (const z of [-0.24, 0.24]) b.ring(0.283, 0.03, FARBE.metall, { p: [0, 0, z] });
    for (const z of [-1, 1]) b.rohr(0.2, 0.2, 0.02, FARBE.holzHell, { p: [0, 0, z * 0.355], r: [Q, 0, 0] });
    b.ring(0.306, 0.035, FARBE.rot, {}).kugel(0.05, FARBE.dunkel, { p: [0, 0.3, 0.08] }, 8);
  } else if (ding === "Ente") {
    b.kugel(0.27, FARBE.gelb, { p: [0, 0.06, 0], s: [1.25, 0.8, 1] }).kegel(0.13, 0.26, FARBE.gelb, { p: [-0.33, 0.17, 0], r: [0, 0, 0.95] }, 10);
    b.kugel(0.17, "#ffd25e", { p: [0.21, 0.35, 0] }).kegel(0.075, 0.17, "#ee8a2c", { p: [0.41, 0.33, 0], r: [0, 0, -Q], s: [1.3, 1, 0.6] }, 10);
    for (const z of [-1, 1]) b.kugel(0.03, FARBE.dunkel, { p: [0.31, 0.4, z * 0.11] }, 8).kugel(0.15, "#eeaa2e", { p: [-0.05, 0.12, z * 0.21], s: [1.3, 0.65, 0.45], r: [0, 0, 0.2] }, 10);
  } else {
    b.quader(0.62, 0.5, 0.56, FARBE.holzHell, {}, 0.04);
    for (const y of [-0.2, 0.2]) b.quader(0.66, 0.08, 0.6, FARBE.holzDunkel, { p: [0, y, 0] }, 0.02);
    for (const x of [-0.28, 0.28]) b.quader(0.08, 0.5, 0.6, FARBE.holzDunkel, { p: [x, 0, 0] }, 0.02);
    b.quader(0.2, 0.2, 0.06, FARBE.messing, { p: [0, 0.02, 0.29] }, 0.03).rohr(0.05, 0.05, 0.03, FARBE.dunkel, { p: [0, 0.02, 0.325], r: [Q, 0, 0] }, 10);
  }
  return b.geometrie();
}

export function vorratGeometrie(gut: "messing" | "plan" | "baugruppe" | "bernstein" | "holz" | "flasche" | "fass"): THREE.BufferGeometry {
  const b = new Bau();
  if (gut === "holz") return b.rohr(0.13, 0.13, 1, FARBE.rinde, { r: [Q, 0, 0] }, 9).rohr(0.11, 0.11, 1.02, FARBE.holzHell, { r: [Q, 0, 0] }, 9).geometrie();
  if (gut === "flasche") return b.profil([[0, 0], [0.11, 0], [0.12, 0.05], [0.12, 0.28], [0.05, 0.38], [0.045, 0.5], [0, 0.5]], FARBE.glas).rohr(0.04, 0.035, 0.09, FARBE.kork, { p: [0, 0.53, 0] }, 8).geometrie();
  if (gut === "fass") return b.profil([[0, 0], [0.19, 0], [0.25, 0.2], [0.25, 0.38], [0.19, 0.58], [0, 0.58]], FARBE.holz, {}, 14).ring(0.235, 0.025, FARBE.metall, { p: [0, 0.13, 0], r: [Q, 0, 0] }).ring(0.235, 0.025, FARBE.metall, { p: [0, 0.45, 0], r: [Q, 0, 0] }).geometrie();
  if (gut === "messing") return b.teil(new THREE.CylinderGeometry(0.12, 0.17, 0.5, 4, 1), FARBE.messing, { r: [Q, Q / 2, 0], s: [1, 0.62, 1] }).geometrie();
  if (gut === "plan") return b.rohr(0.07, 0.07, 0.62, FARBE.papier, { r: [Q, 0, 0] }, 10).ring(0.075, 0.02, FARBE.rot, {}).geometrie();
  if (gut === "bernstein") return b.klumpen(0.17, FARBE.bernstein, { s: [1, 0.8, 0.9] }).geometrie();
  return b.quader(0.5, 0.1, 0.5, FARBE.holzHell, { p: [0, 0.05, 0] }).quader(0.1, 0.42, 0.42, FARBE.holz, { p: [-0.12, 0.3, 0] }).ring(0.15, 0.04, FARBE.holzDunkel, { p: [0.12, 0.28, 0] }).geometrie();
}

/** Zwei Felder nebeneinander, eines hell getönt: So sieht man auf dem Wasser, welches Stück Fluss zu welchem Takt gehört. */
export function streifenMaterial(): THREE.MeshBasicMaterial {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(255,255,255,.26)";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(8,58,72,.16)";
  g.fillRect(64, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,.75)";
  for (const x of [0, 63]) g.fillRect(x, 0, 2, 64);
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
}
/** Weiche Nebelschwade */
export function nebelMaterial(): THREE.SpriteMaterial {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const v = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  v.addColorStop(0, "rgba(245,250,252,.85)");
  v.addColorStop(0.55, "rgba(240,247,250,.45)");
  v.addColorStop(1, "rgba(240,247,250,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, 128, 128);
  return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.95 });
}

// ------------------------------------------------------------------ Landschaft

export function baum(b: Bau, x: number, z: number, y: number, gross: number, art: number): void {
  if (art % 3 === 0) {
    b.rohr(0.09 * gross, 0.13 * gross, 0.5 * gross, FARBE.rinde, { p: [x, y + 0.25 * gross, z] }, 7);
    for (let i = 0; i < 3; i++) b.kegel((0.72 - i * 0.17) * gross, 0.85 * gross, i % 2 ? "#4a9270" : FARBE.tanne, { p: [x, y + (0.8 + i * 0.5) * gross, z], r: [0, i * 0.5, 0] }, 8);
  } else {
    b.rohr(0.08 * gross, 0.14 * gross, 0.9 * gross, FARBE.rinde, { p: [x, y + 0.45 * gross, z] }, 7);
    b.klumpen(0.62 * gross, FARBE.laub, { p: [x, y + 1.25 * gross, z], s: [1, 0.92, 1] }).klumpen(0.42 * gross, FARBE.laubHell, { p: [x + 0.36 * gross, y + 1.5 * gross, z + 0.16 * gross] }).klumpen(0.38 * gross, "#6cb060", { p: [x - 0.38 * gross, y + 1.12 * gross, z + 0.24 * gross] });
  }
}
export function schilf(b: Bau, x: number, z: number, y: number, n = 6): void {
  for (let i = 0; i < n; i++) {
    const w = i * 2.4;
    const h = 0.6 + ((i * 37) % 10) * 0.05;
    b.kegel(0.035, h, i % 2 ? FARBE.laub : FARBE.laubHell, { p: [x + Math.cos(w) * 0.05 * (i + 1), y + h / 2, z + Math.sin(w) * 0.05 * (i + 1)], r: [Math.sin(w) * 0.16, 0, Math.cos(w) * 0.16] }, 5);
    if (i % 3 === 0) b.rohr(0.04, 0.04, 0.17, FARBE.holzDunkel, { p: [x + Math.cos(w) * 0.05 * (i + 1), y + h, z + Math.sin(w) * 0.05 * (i + 1)] }, 6);
  }
}
export function fels(b: Bau, x: number, z: number, y: number, r: number): void {
  b.klumpen(r, FARBE.stein, { p: [x, y, z], s: [1.2, 0.75, 1], r: [0, x * 3, 0.2] }).klumpen(r * 0.6, FARBE.steinDunkel, { p: [x + r * 0.9, y - r * 0.1, z + r * 0.3], s: [1.1, 0.8, 1] });
}

// ------------------------------------------------------------------ Kran, Roboter, Werkstatt

/** Brücke über den Fluss: zwei Schienen auf Stützen. Mitte bei x = 0, quer von −weit bis weit. */
export function bruecke(weit: number, farbe: string, hoehe: number): Bau {
  const b = new Bau();
  for (const x of [-0.26, 0.26]) b.quader(0.1, 0.14, weit * 2 + 0.5, farbe, { p: [x, hoehe, 0] }, 0.02).quader(0.05, 0.05, weit * 2 + 0.4, FARBE.metallHell, { p: [x, hoehe + 0.09, 0] }, 0);
  for (let z = -weit; z <= weit + 0.01; z += weit / 5) b.quader(0.52, 0.06, 0.1, FARBE.creme, { p: [0, hoehe - 0.02, z] }, 0.01);
  for (const z of [-weit, weit]) {
    for (const x of [-0.45, 0.45]) b.rohr(0.07, 0.09, hoehe + 0.1, farbe, { p: [x * 0.9, hoehe / 2, z], r: [0, 0, x * 0.22] }, 8);
    b.quader(1.15, 0.14, 0.42, FARBE.stein, { p: [0, 0.5, z] }, 0.04).quader(0.82, 0.08, 0.08, FARBE.creme, { p: [0, hoehe * 0.62, z] }, 0.02);
  }
  return b;
}
/** Wagen mit Kabine und Ausleger: Der Greifer hängt bei x = −ausleger. */
export function wagen(ausleger: number, farbe: string, dunkel: string): Bau {
  const b = new Bau();
  b.quader(0.95, 0.12, 0.78, dunkel, { p: [0, 0.02, 0] }, 0.04);
  for (const x of [-0.26, 0.26]) for (const z of [-0.28, 0.28]) b.rohr(0.09, 0.09, 0.08, FARBE.dunkel, { p: [x, -0.03, z], r: [0, 0, Q] }, 10);
  b.quader(0.08, 0.34, 0.74, farbe, { p: [0.42, 0.22, 0] }).quader(0.86, 0.3, 0.07, farbe, { p: [0, 0.2, -0.36] }).quader(0.86, 0.16, 0.07, farbe, { p: [0, 0.13, 0.36] });
  b.quader(ausleger + 0.1, 0.1, 0.14, FARBE.gelb, { p: [-ausleger / 2, 0.06, 0] }, 0.03);
  b.quader(0.3, 0.1, 0.26, dunkel, { p: [-ausleger, 0.04, 0] }, 0.04).rohr(0.1, 0.1, 0.12, FARBE.metallHell, { p: [-ausleger, 0.16, 0], r: [Q, 0, 0] }, 12);
  return b;
}
export function zange(mat: THREE.Material): { gruppe: THREE.Group; finger: THREE.Object3D[] } {
  const gruppe = new THREE.Group();
  gruppe.add(new Bau().rohr(0.1, 0.13, 0.16, FARBE.rot, { p: [0, 0.32, 0] }).kugel(0.09, FARBE.metallHell, { p: [0, 0.22, 0] }, 10).netz(mat));
  const finger = [0, 1, 2, 3].map((i) => {
    const arm = new THREE.Group();
    arm.position.y = 0.24;
    arm.rotation.y = i * Q + Q / 2;
    const krumm = new THREE.Group();
    krumm.add(new Bau().quader(0.06, 0.26, 0.1, FARBE.metall, { p: [0.12, -0.05, 0], r: [0, 0, 0.75] }).quader(0.05, 0.26, 0.09, FARBE.metallHell, { p: [0.2, -0.24, 0], r: [0, 0, -0.35] }).netz(mat));
    arm.add(krumm);
    gruppe.add(arm);
    return krumm;
  });
  return { gruppe, finger };
}
export function kescher(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(new Bau().rohr(0.03, 0.03, 0.34, FARBE.holzHell, { p: [0, 0.25, 0] }, 7).ring(0.27, 0.035, FARBE.blau, { p: [0, 0.08, 0], r: [Q, 0, 0] }).netz(mat));
  const netz = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 6, 0, Math.PI * 2, Q, Q), new THREE.MeshBasicMaterial({ color: FARBE.weiss, wireframe: true, transparent: true, opacity: 0.75 }));
  netz.position.y = 0.08;
  g.add(netz);
  return g;
}

export interface RoboterRig { gruppe: THREE.Group; kopf: THREE.Group; arme: THREE.Group[] }
/** Kleiner Helfer aus Blech: Werkbank und Floß. Blickt nach +z. */
export function helfer(mat: THREE.Material, farbe: string): RoboterRig {
  const gruppe = new THREE.Group();
  gruppe.add(new Bau().quader(0.56, 0.5, 0.42, farbe, { p: [0, 0.5, 0] }, 0.1).quader(0.36, 0.2, 0.03, FARBE.creme, { p: [0, 0.52, 0.215] }, 0.04).kugel(0.035, FARBE.rot, { p: [-0.09, 0.52, 0.235] }, 8).kugel(0.035, FARBE.gelb, { p: [0.02, 0.52, 0.235] }, 8)
    .rohr(0.09, 0.11, 0.26, FARBE.metall, { p: [-0.15, 0.13, 0] }, 9).rohr(0.09, 0.11, 0.26, FARBE.metall, { p: [0.15, 0.13, 0] }, 9).quader(0.2, 0.08, 0.3, FARBE.dunkel, { p: [-0.15, 0.04, 0.03] }).quader(0.2, 0.08, 0.3, FARBE.dunkel, { p: [0.15, 0.04, 0.03] }).netz(mat));
  const kopf = new THREE.Group();
  kopf.position.y = 0.96;
  kopf.add(new Bau().quader(0.5, 0.34, 0.38, farbe, {}, 0.1).quader(0.4, 0.2, 0.03, FARBE.dunkel, { p: [0, 0, 0.19] }, 0.05).kugel(0.055, "#c9fff2", { p: [-0.09, 0.01, 0.2] }, 10).kugel(0.055, "#c9fff2", { p: [0.09, 0.01, 0.2] }, 10)
    .rohr(0.015, 0.015, 0.2, FARBE.metallHell, { p: [0, 0.26, 0] }, 6).kugel(0.05, FARBE.gelb, { p: [0, 0.38, 0] }, 10).rohr(0.05, 0.05, 0.56, FARBE.metallHell, { r: [0, 0, Q] }, 8).netz(mat));
  gruppe.add(kopf);
  const arme = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.33, 0.66, 0);
    arm.add(new Bau().kugel(0.08, FARBE.metallHell, {}, 9).rohr(0.05, 0.05, 0.36, FARBE.metall, { p: [0, -0.18, 0] }, 8).kugel(0.085, farbe, { p: [0, -0.38, 0] }, 10).netz(mat));
    gruppe.add(arm);
    return arm;
  });
  return { gruppe, kopf, arme };
}

/** Offene Werkstatt: Podest, Rückwand mit Werkzeug, Tisch, Schornstein. Ursprung Mitte vorn unten, öffnet nach +z. */
export function werkstatt(): Bau {
  const b = new Bau();
  b.quader(5, 0.14, 2.7, FARBE.holz, { p: [0, 0.07, -1.35] }, 0.03);
  for (let x = -2.3; x <= 2.3; x += 0.46) b.quader(0.03, 0.015, 2.66, FARBE.holzDunkel, { p: [x, 0.145, -1.35] }, 0);
  for (let i = 0; i < 11; i++) b.quader(0.44, 1.7, 0.1, i % 2 ? FARBE.creme : "#f6e2bb", { p: [-2.2 + i * 0.44, 0.98, -2.62] }, 0.02);
  for (const x of [-2.4, 0, 2.4]) b.quader(0.13, 2, 0.16, FARBE.holzDunkel, { p: [x, 1.1, -2.55] }, 0.03);
  for (let i = 0; i < 10; i++) b.quader(0.52, 0.06, 1.05, i % 2 ? FARBE.rot : FARBE.creme, { p: [-2.34 + i * 0.52, 2.06, -2.2], r: [0.28, 0, 0] }, 0.02);
  // Werkzeug an der Wand
  b.quader(1.7, 0.07, 0.05, FARBE.holzDunkel, { p: [-1.2, 1.5, -2.53] }).quader(0.06, 0.42, 0.05, FARBE.holz, { p: [-1.8, 1.25, -2.5] }).quader(0.24, 0.12, 0.09, FARBE.metall, { p: [-1.8, 1.44, -2.48] })
    .ring(0.16, 0.03, FARBE.metall, { p: [-1.25, 1.25, -2.5] }).quader(0.07, 0.5, 0.03, FARBE.metallHell, { p: [-0.75, 1.2, -2.5], r: [0, 0, 0.25] });
  // Tisch
  b.quader(2.5, 0.12, 0.85, FARBE.holzHell, { p: [0.1, 0.78, -0.85] }, 0.03).quader(2.3, 0.1, 0.65, FARBE.holzDunkel, { p: [0.1, 0.36, -0.85] }, 0.03);
  for (const x of [-1, 1.2]) for (const z of [-1.18, -0.52]) b.quader(0.12, 0.64, 0.12, FARBE.holzDunkel, { p: [x, 0.42, z] }, 0.02);
  // Ofen mit Rohr
  b.quader(0.7, 0.75, 0.62, "#c4604a", { p: [2, 0.5, -2.05] }, 0.06).quader(0.36, 0.3, 0.05, FARBE.dunkel, { p: [2, 0.42, -1.73] }).quader(0.26, 0.14, 0.06, FARBE.bernstein, { p: [2, 0.36, -1.72] }).rohr(0.12, 0.12, 2, FARBE.metall, { p: [2, 1.8, -2.2] }).rohr(0.18, 0.15, 0.12, FARBE.dunkel, { p: [2, 2.85, -2.2] });
  return b;
}
export function bauplatz(farbe = FARBE.gelb): Bau {
  const b = new Bau();
  for (const x of [-1.2, 1.2]) for (const z of [-1.7, 0]) b.rohr(0.05, 0.06, 0.5, FARBE.holzDunkel, { p: [x, 0.25, z] }, 6).kugel(0.08, farbe, { p: [x, 0.53, z] }, 8);
  for (const z of [-1.7, 0]) b.quader(2.4, 0.04, 0.03, farbe, { p: [0, 0.38, z] }, 0);
  for (const x of [-1.2, 1.2]) b.quader(0.03, 0.04, 1.7, farbe, { p: [x, 0.38, -0.85] }, 0);
  return b;
}
export function flossModell(): Bau {
  const b = new Bau();
  for (let i = -2; i <= 2; i++) b.rohr(0.11, 0.11, 1.15 - Math.abs(i) * 0.06, i % 2 ? FARBE.holz : FARBE.holzHell, { p: [i * 0.205, 0.02, 0], r: [Q, 0, 0] }, 9);
  for (const z of [-0.36, 0.36]) b.quader(1.02, 0.05, 0.08, FARBE.holzDunkel, { p: [0, 0.14, z] }, 0.01);
  b.rohr(0.03, 0.035, 1.1, FARBE.holzDunkel, { p: [-0.32, 0.65, -0.3] }, 7).quader(0.04, 0.26, 0.42, FARBE.rot, { p: [-0.32, 1.05, -0.09] }, 0.01);
  return b;
}

/** Bauteile auf der Werkbank; Unbekanntes bekommt die Form „Baugruppe“. */
export function teilGeometrie(teil: string): THREE.BufferGeometry {
  const b = new Bau();
  switch (teil) {
    case "Brett": return b.quader(1, 0.08, 0.3, FARBE.holzHell, { p: [0, 0.05, 0] }).geometrie();
    case "Balken": return b.quader(1.1, 0.2, 0.2, FARBE.holz, { p: [0, 0.1, 0] }).geometrie();
    case "Nagel": return b.rohr(0.03, 0.01, 0.5, FARBE.metallHell, { p: [0, 0.27, 0] }, 8).rohr(0.09, 0.09, 0.03, FARBE.metall, { p: [0, 0.53, 0] }, 10).geometrie();
    case "Rad": return b.ring(0.32, 0.055, FARBE.holzDunkel, { p: [0, 0.4, 0] }).kugel(0.09, FARBE.messing, { p: [0, 0.4, 0] }).quader(0.6, 0.05, 0.05, FARBE.holz, { p: [0, 0.4, 0] }).quader(0.05, 0.6, 0.05, FARBE.holz, { p: [0, 0.4, 0] }).geometrie();
    case "Wand": for (let i = 0; i < 4; i++) b.quader(0.24, 0.7, 0.08, i % 2 ? FARBE.holz : FARBE.holzHell, { p: [-0.37 + i * 0.245, 0.36, 0] }); return b.geometrie();
    case "Rahmen": for (const s of [-1, 1]) b.quader(0.1, 0.7, 0.1, FARBE.holz, { p: [s * 0.35, 0.36, 0] }).quader(0.8, 0.1, 0.1, FARBE.holzHell, { p: [0, 0.36 + s * 0.31, 0] }); return b.geometrie();
    case "Mast": return b.rohr(0.06, 0.1, 1.3, FARBE.holz, { p: [0, 0.65, 0] }).quader(0.7, 0.06, 0.06, FARBE.holzDunkel, { p: [0, 1.0, 0] }).geometrie();
    case "Luke": return b.quader(0.7, 0.1, 0.6, FARBE.holzDunkel, { p: [0, 0.05, 0] }).quader(0.52, 0.06, 0.44, FARBE.holzHell, { p: [0, 0.12, 0] }).ring(0.08, 0.02, FARBE.messing, { p: [0, 0.16, 0], r: [Q, 0, 0] }).geometrie();
    case "Winde": return b.rohr(0.2, 0.2, 0.5, FARBE.holz, { p: [0, 0.32, 0], r: [0, 0, Q] }).ring(0.21, 0.05, FARBE.creme, { p: [0, 0.32, 0], r: [0, Q, 0] }).quader(0.08, 0.6, 0.3, FARBE.holzDunkel, { p: [-0.3, 0.3, 0] }).quader(0.08, 0.6, 0.3, FARBE.holzDunkel, { p: [0.3, 0.3, 0] }).geometrie();
    default: return vorratGeometrie("baugruppe");
  }
}

// ------------------------------------------------------------------ Schiffe

interface SchiffMass { lang: number; breit: number; hoch: number; masten: number; farbe: string; kajuete: number }
const MASSE: Record<string, SchiffMass> = {
  jolle: { lang: 2.9, breit: 0.62, hoch: 0.75, masten: 1, farbe: FARBE.rot, kajuete: 0 },
  kutter: { lang: 3.9, breit: 0.82, hoch: 1, masten: 1, farbe: FARBE.petrol, kajuete: 1 },
  dreimaster: { lang: 5.4, breit: 0.95, hoch: 1.25, masten: 3, farbe: FARBE.blauDunkel, kajuete: 2 },
};
/**
 * Schiff in Bauphase `f` (0 bis 1): Kiel und Spanten, dann Planken von unten nach oben, Deck, Aufbauten, Masten; `segel` erst beim Stapellauf.
 * Liegt längs der x-Achse, Bug bei +x, Kiel bei y = 0.
 */
export function schiff(id: string, f: number, segel = false): Bau {
  const m = MASSE[id];
  const b = new Bau();
  const L = m.lang;
  /** halbe Breite bei Länge u (0 Heck bis 1 Bug) und Höhe v (0 Kiel bis 1 Reling) */
  const breite = (u: number, v: number) => m.breit * Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * Math.min(1, Math.max(0, 1 - u * 0.999)) * 0.6 + 0.04)), 0.9) * (u > 0.6 ? Math.sqrt(Math.max(0, 1 - ((u - 0.6) / 0.4) ** 2)) : 1) * (0.22 + 0.78 * Math.sqrt(v));
  const hoehe = (u: number, v: number) => v * m.hoch * (0.86 + 0.3 * (u - 0.4) ** 2 * 4 * 0.6);
  b.quader(L * 0.96, 0.14, 0.14, FARBE.holzDunkel, { p: [0, 0.05, 0] });
  const spanten = Math.min(9, Math.ceil(f * 26));
  for (let i = 0; i < spanten; i++) {
    const u = 0.05 + (i / 9) * 0.92;
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const [v1, v2] = [k / 4, (k + 1) / 4];
      const a = new THREE.Vector3((u - 0.5) * L, hoehe(u, v1), s * breite(u, v1) * 0.95);
      const c = new THREE.Vector3((u - 0.5) * L, hoehe(u, v2), s * breite(u, v2) * 0.95);
      const d = c.clone().sub(a);
      b.quader(0.07, d.length() + 0.03, 0.07, FARBE.holzHell, { p: a.add(c).multiplyScalar(0.5).toArray() as V3, r: [Math.atan2(d.z, d.y), 0, 0] }, 0);
    }
  }
  const REIHEN = 6;
  const planken = Math.max(0, Math.min(REIHEN, Math.floor(((f - 0.3) / 0.38) * REIHEN)));
  for (let r = 0; r < planken; r++) {
    const ecken: number[] = [];
    const N = 22;
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
      const q = (u: number, v: number): V3 => [(u - 0.5) * L, hoehe(u, v), s * (breite(u, v) + 0.03)];
      const [u1, u2] = [i / N, (i + 1) / N];
      const [v1, v2] = [r / REIHEN, (r + 0.97) / REIHEN];
      const [p1, p2, p3, p4] = [q(u1, v1), q(u2, v1), q(u2, v2), q(u1, v2)];
      ecken.push(...(s > 0 ? [...p1, ...p2, ...p3, ...p1, ...p3, ...p4] : [...p1, ...p3, ...p2, ...p1, ...p4, ...p3]));
    }
    // Heckspiegel
    const h = (v: number, s: number): V3 => [-0.5 * L, hoehe(0, v), s * (breite(0, v) + 0.03)];
    const [v1, v2] = [r / REIHEN, (r + 0.97) / REIHEN];
    ecken.push(...h(v1, -1), ...h(v1, 1), ...h(v2, 1), ...h(v1, -1), ...h(v2, 1), ...h(v2, -1));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(ecken, 3));
    g.computeVertexNormals();
    b.teil(g, r === REIHEN - 1 ? FARBE.creme : r >= REIHEN - 3 ? m.farbe : r % 2 ? FARBE.holz : FARBE.holzDunkel);
  }
  if (f > 0.7) for (let i = 0; i < 14; i++) {
    const u = 0.04 + (i / 14) * 0.9;
    b.quader(L * 0.065, 0.05, breite(u, 0.8) * 2, i % 2 ? FARBE.holzHell : FARBE.holz, { p: [(u - 0.47) * L, hoehe(u, 0.78), 0] }, 0);
  }
  const deck = hoehe(0.4, 0.78);
  if (f > 0.78 && m.kajuete) {
    b.quader(L * 0.24, 0.5, m.breit * 1.15, FARBE.creme, { p: [-L * 0.27, deck + 0.26, 0] }, 0.05).quader(L * 0.28, 0.09, m.breit * 1.35, m.farbe, { p: [-L * 0.27, deck + 0.55, 0] }, 0.04);
    for (const x of [-0.05, 0.05]) b.rohr(0.09, 0.09, 0.04, FARBE.blau, { p: [-L * 0.27 + x * L, deck + 0.3, m.breit * 0.59], r: [Q, 0, 0] }, 12);
    if (m.kajuete > 1) b.quader(L * 0.16, 0.4, m.breit * 0.95, FARBE.holzHell, { p: [-L * 0.31, deck + 0.78, 0] }, 0.05).quader(L * 0.19, 0.08, m.breit * 1.1, m.farbe, { p: [-L * 0.31, deck + 1.0, 0] }, 0.03);
  }
  const mastenDa = f > 0.86 ? (m.masten === 1 ? 1 : Math.min(m.masten, Math.ceil((f - 0.86) / 0.045))) : 0;
  for (let i = 0; i < mastenDa; i++) {
    const x = m.masten === 1 ? L * 0.1 : L * (-0.12 + i * 0.22);
    const h = m.lang * (m.masten === 1 ? 0.72 : 0.5 - Math.abs(i - 1) * 0.05);
    b.rohr(0.04, 0.065, h, FARBE.holzDunkel, { p: [x, deck + h / 2, 0] }, 8).kugel(0.07, FARBE.messing, { p: [x, deck + h, 0] }, 8);
    const rahen = m.masten === 1 ? 1 : 2;
    for (let k = 0; k < rahen; k++) {
      const y = deck + h * (rahen === 1 ? 0.86 : 0.92 - k * 0.4);
      const w = m.breit * (rahen === 1 ? 1.9 : 1.7 + k * 0.5);
      b.rohr(0.03, 0.03, w, FARBE.holzDunkel, { p: [x + 0.05, y, 0], r: [Q, 0, 0] }, 6);
      if (segel) {
        const sh = h * (rahen === 1 ? 0.62 : 0.34);
        // Bauchiges Tuch: Ausschnitt eines Zylinders mit waagerechter Achse, gewölbt nach vorn (+x)
        const r = sh * 0.9;
        const tuch = (k: number, b2: number, w2: number) => new THREE.CylinderGeometry(r + k, r + k, b2, 10, 1, true, Q - w2 / 2, w2);
        const lage: Lage = { p: [x + 0.2 - r * 0.86, y - sh * 0.5, 0], r: [Q, 0, 0], glatt: true };
        b.teil(tuch(0, w * 0.94, 1.12), FARBE.segel, lage).teil(tuch(0.012, w * 0.945, 0.3), m.farbe, lage);
      }
    }
    if (segel) b.quader(0.36, 0.18, 0.02, FARBE.gelb, { p: [x - 0.2, deck + h - 0.1, 0] }, 0);
  }
  return b;
}
export const schiffLaenge = (id: string): number => MASSE[id].lang;

// ------------------------------------------------------------------ Wasser

/** Fließendes Wasser: Strömungslinien wandern mit `weg` (Weltmaß), Schaum an den Ufern bei |z − mitte| = halb. */
export function wasserMaterial(halb: number, ruhig = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { weg: { value: 0 }, zeit: { value: 0 }, halb: { value: halb }, ruhig: { value: ruhig ? 1 : 0 }, tief: { value: new THREE.Color("#2b93a8") }, hell: { value: new THREE.Color("#5fc4c8") }, schaum: { value: new THREE.Color("#f4fdff") } },
    vertexShader: "varying vec3 ort; void main(){ ort = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(ort,1.); }",
    fragmentShader: `
      varying vec3 ort; uniform float weg, zeit, halb, ruhig; uniform vec3 tief, hell, schaum;
      float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vec2(ort.x - weg, ort.z);
        float quer = abs(ort.z) / halb;
        float gross = n(p*vec2(.35,.9));
        float fein = n(p*vec2(.75,2.6) + vec2(zeit*.12, gross*1.5));
        vec3 c = mix(tief, hell, clamp(gross*.55 + (1.-ruhig)*smoothstep(.45,1.,quer)*.5, 0., 1.));
        float linie = smoothstep(.035,.0,abs(fein-.5)) * smoothstep(.35,.7,n(p*vec2(.5,1.)+9.));
        c = mix(c, schaum, linie*.42);
        float glanz = smoothstep(.93,1.,n(p*vec2(3.,7.)+zeit*.6));
        c = mix(c, schaum, glanz*.5);
        if (ruhig < .5) {
          float rand = halb - abs(ort.z);
          float w = n(vec2(p.x*1.4, 3.*sign(ort.z)))*.22 + n(vec2(p.x*4., 7.))*.08;
          c = mix(c, schaum, (1.-smoothstep(w, w+.05, rand))*.9);
          c = mix(c, schaum, (1.-smoothstep(.0,.05,abs(rand-w-.2-n(p*vec2(.9,1.))*.16)))*.35);
        }
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}

// ------------------------------------------------------------------ Schilder

export interface SchildStil { hinter?: string; farbe?: string; rand?: string; breite?: number }
/** Beschriftung, die immer zur Kamera zeigt. Höhe 1, Breite passend zum Text. */
export function schild(text: string, { hinter = "#fff7e2", farbe = "#4a3421", rand = "#c98f55", breite }: SchildStil = {}): THREE.Sprite {
  const s = 96;
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const schrift = `700 ${s * 0.6}px "DM Sans Variable", system-ui, sans-serif`;
  g.font = schrift;
  const w = Math.max(s, Math.ceil(g.measureText(text).width) + s * 0.55, breite ? breite * s : 0);
  c.width = w;
  c.height = s;
  g.font = schrift;
  g.beginPath();
  g.roundRect(4, 4, w - 8, s - 8, s * 0.28);
  g.fillStyle = hinter;
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = rand;
  g.stroke();
  g.fillStyle = farbe;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, s / 2 + 4);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, toneMapped: false }));
  sprite.scale.set(w / s, 1, 1);
  sprite.renderOrder = 5;
  return sprite;
}
export function weg(sprite: THREE.Sprite): void {
  sprite.removeFromParent();
  sprite.material.map?.dispose();
  sprite.material.dispose();
}
