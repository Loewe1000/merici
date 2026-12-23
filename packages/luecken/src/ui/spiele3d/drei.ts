// Bausteine für Szenen: Körper, Beschriftungen (Sprites), Gitter, Achsen, Gitterpunkte, Bogenflug, Funken, Fontäne.
// Importiert three.js. Deshalb NUR aus Szenen-Dateien importieren, die Buehne3D per import() lädt
// (nie aus der Spiel-Komponente selbst, sonst lädt jede Seite three.js mit).
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh,
  Line, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, Quaternion,
  ShadowMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Texture, Vector3,
  type ColorRepresentation, type Material, type MeshStandardMaterialParameters,
} from "three";
import type { Buehne } from "./buehne";

export type { Buehne, Farben, Treffer } from "./buehne";
export type { SzeneAufbau, SzeneUpdate } from "./typen";

export type P3 = [number, number, number];
const v = (p: P3 | Vector3) => (p instanceof Vector3 ? p.clone() : new Vector3(...p));

/** Schul-Koordinaten (x1 nach vorn, x2 nach rechts, x3 nach oben) als three-Punkt */
export const mathe = (x1: number, x2: number, x3 = 0) => new Vector3(x2, x3, x1);

export function material(color: ColorRepresentation, options: MeshStandardMaterialParameters = {}) {
  return new MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...options });
}

/** Mesh mit Schatten an einer Stelle. */
export function koerper(geometry: BufferGeometry, surface: Material | Material[] | ColorRepresentation, position: P3 = [0, 0, 0]) {
  const m = surface && typeof surface === "object" && ("isMaterial" in surface || Array.isArray(surface)) ? (surface as Material | Material[]) : material(surface as ColorRepresentation);
  const mesh = new Mesh(geometry, m);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export const quader = (b: number, h: number, t: number, farbe: ColorRepresentation, position?: P3) => koerper(new BoxGeometry(b, h, t), farbe, position);
export const kugel = (r: number, farbe: ColorRepresentation, position?: P3) => koerper(new SphereGeometry(r, 24, 16), farbe, position);
export const zylinder = (r: number, h: number, farbe: ColorRepresentation, position?: P3) => koerper(new CylinderGeometry(r, r, h, 32), farbe, position);

/** Kantenlinien um einen Körper (besser erkennbar am Beamer). */
export function kanten(mesh: Mesh, farbe: ColorRepresentation = "#1d2b2f") {
  const g = mesh.geometry;
  // Kanten eines Quaders aus seiner Hüllbox
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const e = (i: number) => [i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z];
  const paare = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => [i, i | bit]));
  const lg = new BufferGeometry().setFromPoints(paare.flatMap(([a, b]) => [new Vector3(...(e(a) as P3)), new Vector3(...(e(b) as P3))]));
  const l = new LineSegments(lg, new LineBasicMaterial({ color: farbe, transparent: true, opacity: 0.55 }));
  mesh.add(l);
  return mesh;
}

export interface TextOpts {
  /** Schriftgröße in Bildschirmpixeln (bleibt beim Zoomen gleich), Standard 18 */
  px?: number;
  farbe?: string;
  /** Schild hinter dem Text; "" für ohne */
  grund?: string;
  /** immer im Vordergrund (Standard) */
  vorn?: boolean;
  fett?: number;
}

/** Beschriftung, die immer zur Kamera zeigt. */
export function text(inhalt: string, position: P3 | Vector3 = [0, 0, 0], o: TextOpts = {}) {
  const { px = 18, farbe = "#1d2b2f", grund = "", vorn = true, fett = 700 } = o;
  const f = 3;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const schrift = `${fett} ${px * f}px "DM Sans Variable", system-ui, sans-serif`;
  ctx.font = schrift;
  const h = Math.ceil(px * 1.5);
  const b = Math.max(h, Math.ceil(ctx.measureText(inhalt).width / f + px * 0.8));
  canvas.width = b * f;
  canvas.height = h * f;
  ctx.font = schrift;
  if (grund) {
    ctx.fillStyle = grund;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, canvas.width, canvas.height, canvas.height * 0.35);
    else ctx.rect(0, 0, canvas.width, canvas.height);
    ctx.fill();
  }
  ctx.fillStyle = farbe;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(inhalt, canvas.width / 2, canvas.height / 2 + px * f * 0.05);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: !vorn, depthWrite: false }));
  s.renderOrder = vorn ? 10 : 0;
  s.userData.pixel = [b, h];
  s.position.copy(v(position));
  return s;
}

export function linie(punkte: (P3 | Vector3)[], farbe: ColorRepresentation, deckung = 1) {
  return new Line(new BufferGeometry().setFromPoints(punkte.map(v)), new LineBasicMaterial({ color: farbe, transparent: deckung < 1, opacity: deckung }));
}

/** Stab zwischen zwei Punkten (dicke Linie; WebGL-Linien sind immer 1 px). */
export function stab(von: P3 | Vector3, nach: P3 | Vector3, dicke: number, farbe: ColorRepresentation) {
  const a = v(von), b = v(nach), d = b.clone().sub(a);
  const m = koerper(new CylinderGeometry(dicke / 2, dicke / 2, d.length(), 12), farbe);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
  return m;
}

/** Liniengitter auf der Höhe y, x von x[0] bis x[1], z von z[0] bis z[1]. */
export function gitter(x: [number, number], z: [number, number], o: { schritt?: number; y?: number; farbe?: ColorRepresentation; deckung?: number } = {}) {
  const { schritt = 1, y = 0, farbe = "#8aa0b0", deckung = 0.7 } = o;
  const p: Vector3[] = [];
  for (let a = x[0]; a <= x[1] + 1e-9; a += schritt) p.push(new Vector3(a, y, z[0]), new Vector3(a, y, z[1]));
  for (let c = z[0]; c <= z[1] + 1e-9; c += schritt) p.push(new Vector3(x[0], y, c), new Vector3(x[1], y, c));
  return new LineSegments(new BufferGeometry().setFromPoints(p), new LineBasicMaterial({ color: farbe, transparent: true, opacity: deckung }));
}

/** Boden, der nur den Schatten zeigt (mit farbe: sichtbare Platte). */
export function boden(breite: number, tiefe: number, farbe?: ColorRepresentation, position: P3 = [0, -0.001, 0]) {
  const mesh = new Mesh(new PlaneGeometry(breite, tiefe), farbe === undefined ? new ShadowMaterial({ opacity: 0.18 }) : material(farbe));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(...position);
  mesh.receiveShadow = true;
  return mesh;
}

export interface AchsenOpts {
  /** Länge je Schulachse [x1, x2, x3] */
  bis: P3;
  namen?: [string, string, string];
  zahlen?: boolean;
  farbe?: string;
  /** Schriftgröße in Pixeln */
  px?: number;
}

/** Koordinatenachsen in Schul-Lage (siehe mathe()) mit Pfeilen, Namen und Zahlen. */
export function achsen({ bis, namen = ["x₁", "x₂", "x₃"], zahlen = true, farbe = "#1d2b2f", px = 16 }: AchsenOpts) {
  const g = new Group();
  bis.forEach((n, i) => {
    const an = (w: number) => mathe(i === 0 ? w : 0, i === 1 ? w : 0, i === 2 ? w : 0);
    g.add(stab(an(0), an(n + 0.45), 0.035, farbe));
    const spitze = koerper(new CylinderGeometry(0, 0.11, 0.28, 16), farbe);
    spitze.position.copy(an(n + 0.55));
    spitze.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), an(1));
    g.add(spitze, text(namen[i], an(n + 1), { px: px + 2, farbe }));
    // Zahlen etwas neben der Achse, damit die Linie sie nicht durchstreicht
    const neben = mathe(i === 1 ? -0.3 : 0, i === 1 ? 0 : -0.3, 0);
    if (zahlen) for (let w = 1; w <= n; w++) g.add(text(String(w), an(w).add(neben), { px: px - 2, farbe }));
  });
  // Achsen werfen keinen Schatten (sonst liegt ein blasser zweiter Pfeil auf dem Boden)
  g.traverse((k) => { k.castShadow = false; });
  return g;
}

/**
 * Antippbare Gitterpunkte. Getippt wird der nächste Punkt im Umkreis von 30 px; Treffer.wert = wert(p, i),
 * ohne wert-Funktion der Punkt selbst. Die Punkte liegen in der zurückgegebenen Gruppe in derselben Reihenfolge.
 */
export function gitterpunkte(punkte: (P3 | Vector3)[], o: { wert?: (p: Vector3, i: number) => unknown; radius?: number; farbe?: ColorRepresentation } = {}) {
  const g = new Group();
  const geo = new SphereGeometry(o.radius ?? 0.09, 16, 12);
  punkte.forEach((p, i) => {
    const m = new Mesh(geo, material(o.farbe ?? "#3a86d6"));
    m.position.copy(v(p));
    m.userData.tipp = o.wert ? o.wert(m.position, i) : { x: m.position.x, y: m.position.y, z: m.position.z, i };
    m.userData.tippPunkt = true;
    g.add(m);
  });
  return g;
}

/** Objekt antippbar machen; wert kommt bei onTipp als Treffer.wert an. */
export function antippbar<T extends Object3D>(objekt: T, wert: unknown) {
  objekt.userData.tipp = wert;
  return objekt;
}

/** Objekt im Parabelbogen fliegen lassen. Liefert false, wenn abgebrochen. */
export function bogenflug(b: Buehne, objekt: Object3D, von: P3 | Vector3, nach: P3 | Vector3, o: { hoehe?: number; ms?: number; drehen?: number; warte?: number } = {}) {
  const a = v(von), z = v(nach);
  const hoehe = o.hoehe ?? Math.max(1, a.distanceTo(z) * 0.4);
  const start = objekt.rotation.x;
  objekt.position.copy(a);
  return b.tween(o.ms ?? 700, (t) => {
    objekt.position.lerpVectors(a, z, t);
    objekt.position.y += 4 * hoehe * t * (1 - t);
    if (o.drehen) objekt.rotation.x = start + t * o.drehen * Math.PI * 2;
  }, { kurve: (t) => t, warte: o.warte });
}

/** kurz größer werden („hier!“) */
export function puls(b: Buehne, objekt: Object3D, o: { um?: number; ms?: number } = {}) {
  const s = objekt.scale.clone();
  return b.tween(o.ms ?? 420, (t) => objekt.scale.copy(s).multiplyScalar(1 + (o.um ?? 0.3) * Math.sin(Math.PI * t)), { kurve: (t) => t });
}

let punktBild: Texture | null = null;
function rundesBild() {
  if (punktBild) return punktBild.clone();
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(16, 16, 15, 0, Math.PI * 2);
  g.fill();
  punktBild = new CanvasTexture(c);
  return punktBild.clone();
}

export interface PartikelOpts {
  anzahl?: number;
  farben?: ColorRepresentation[];
  /** Punktgröße in Pixeln */
  px?: number;
  ms?: number;
  /** Anfangstempo in Raumeinheiten je Sekunde */
  tempo?: number;
  schwere?: number;
}

function partikel(b: Buehne, ort: Vector3, o: PartikelOpts, richtung: (i: number) => Vector3, versatz: number) {
  if (b.ruhig) return Promise.resolve(true);
  const { anzahl = 60, farben = [b.farben.stern, b.farben.gut, b.farben.blau], px = 9, ms = 900, tempo = 3, schwere = 5 } = o;
  const gruppe = new Group();
  gruppe.userData.ohneEinpassen = true;
  const teile = farben.map((farbe, f) => {
    const n = Math.ceil(anzahl / farben.length);
    const lage = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage);
    const geo = new BufferGeometry().setAttribute("position", lage);
    const punkte = new Points(geo, new PointsMaterial({ color: farbe, size: px, sizeAttenuation: false, map: rundesBild(), alphaTest: 0.4, transparent: true, depthWrite: false }));
    punkte.frustumCulled = false;
    gruppe.add(punkte);
    const start = Array.from({ length: n }, (_, i) => ({ v: richtung(i * farben.length + f).multiplyScalar(tempo * (0.55 + Math.random() * 0.6)), ab: Math.random() * versatz }));
    return { punkte, lage, start };
  });
  b.inhalt.add(gruppe);
  const sek = ms / 1000;
  return b.tween(ms, (_, roh) => {
    for (const { punkte, lage, start } of teile) {
      start.forEach(({ v: w, ab }, i) => {
        const t = Math.max(0, roh - ab) * sek;
        lage.setXYZ(i, ort.x + w.x * t, ort.y + w.y * t - (schwere * t * t) / 2, ort.z + w.z * t);
      });
      lage.needsUpdate = true;
      (punkte.material as PointsMaterial).opacity = roh < 0.7 ? 1 : (1 - roh) / 0.3;
    }
  }, { kurve: (t) => t }).then((ok) => {
    b.inhalt.remove(gruppe);
    disposeObject(gruppe);
    b.rendern();
    return ok;
  });
}

/** Funken nach allen Seiten (Treffer, richtig). */
export function funken(b: Buehne, ort: P3 | Vector3, o: PartikelOpts = {}) {
  return partikel(b, v(ort), o, () => new Vector3().randomDirection(), 0);
}

/** Fontäne nach oben (Wasser, Jubel). */
export function fontaene(b: Buehne, ort: P3 | Vector3, o: PartikelOpts = {}) {
  return partikel(b, v(ort), { anzahl: 120, ms: 1600, tempo: 4, schwere: 7, ...o },
    () => new Vector3((Math.random() - 0.5) * 0.45, 1, (Math.random() - 0.5) * 0.45), 0.4);
}

/** Geometrien, Materialien und Texturen eines Teilbaums freigeben (nach dem Entfernen aufrufen). */
export function disposeObject(object: Object3D) {
  object.traverse((child) => {
    const item = child as Mesh;
    item.geometry?.dispose();
    if (item instanceof InstancedMesh) item.dispose();
    const materials = Array.isArray(item.material) ? item.material : item.material ? [item.material] : [];
    for (const surface of materials) {
      for (const value of Object.values(surface)) if (value instanceof Texture) value.dispose();
      surface.dispose();
    }
  });
}

/** alle Kinder einer Gruppe entfernen und freigeben (vor dem Neuaufbau bei neuem Spielstand) */
export function leeren(gruppe: Object3D) {
  for (const k of [...gruppe.children]) {
    gruppe.remove(k);
    disposeObject(k);
  }
}
