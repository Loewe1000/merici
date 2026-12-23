/**
 * Baukasten für 3D-Modelle (Bauweise aus Treibgut): `Bau` sammelt farbige Teile und verschmilzt sie zu EINEM Netz mit
 * Farben je Ecke. Ein Modell kostet so einen Zeichenaufruf (mit Schatten zwei) statt Dutzende. Nur was sich einzeln
 * bewegt, bekommt ein eigenes Netz. Alle Netze einer Szene teilen sich ein `weltMaterial()`.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type V3 = [number, number, number];
/** Lage eines Teils: Ort, Drehung (Bogenmaß), Größe; `glatt`: weiche statt kantige Schattierung */
export interface Lage { p?: V3; r?: V3; s?: V3 | number; glatt?: boolean }
/** Vierteldrehung */
export const Q = Math.PI / 2;

export class Bau {
  private teile: THREE.BufferGeometry[] = [];
  get leer(): boolean { return this.teile.length === 0; }
  /** Beliebige Geometrie (wird verbraucht) in einer Farbe */
  teil(geo: THREE.BufferGeometry, farbe: string, { p = [0, 0, 0], r = [0, 0, 0], s = 1, glatt = false }: Lage = {}): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    const skala = typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), skala));
    if (!glatt || !g.attributes.normal) g.computeVertexNormals();
    const c = new THREE.Color(farbe);
    const n = g.attributes.position.count;
    const farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(farben, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
    this.teile.push(g);
    return this;
  }
  /** Quader mit gebrochenen Kanten; `rund` = 0 spart Ecken (Teile in der Ferne, sehr dünne Leisten) */
  quader(b: number, h: number, t: number, farbe: string, lage?: Lage, rund = 0.03): this {
    return this.teil(rund > 0 ? new RoundedBoxGeometry(b, h, t, 2, Math.min(rund, b / 2.1, h / 2.1, t / 2.1)) : new THREE.BoxGeometry(b, h, t), farbe, { glatt: rund > 0, ...lage });
  }
  /** Zylinder längs der y-Achse */
  rohr(oben: number, unten: number, h: number, farbe: string, lage?: Lage, ecken = 14): this {
    return this.teil(new THREE.CylinderGeometry(oben, unten, h, ecken), farbe, { glatt: true, ...lage });
  }
  kugel(r: number, farbe: string, lage?: Lage, fein = 14): this {
    return this.teil(new THREE.SphereGeometry(r, fein, Math.round(fein * 0.7)), farbe, { glatt: true, ...lage });
  }
  /** Kantiger Klumpen: Laub, Steine, Wolken */
  klumpen(r: number, farbe: string, lage?: Lage): this {
    return this.teil(new THREE.IcosahedronGeometry(r, 1), farbe, lage);
  }
  kegel(r: number, h: number, farbe: string, lage?: Lage, ecken = 8): this {
    return this.teil(new THREE.ConeGeometry(r, h, ecken), farbe, lage);
  }
  ring(r: number, dick: number, farbe: string, lage?: Lage): this {
    return this.teil(new THREE.TorusGeometry(r, dick, 6, 22), farbe, { glatt: true, ...lage });
  }
  /** Drehkörper aus einem Umriss [Radius, Höhe]: Flaschen, Töpfe, Fässer, Lampen */
  profil(punkte: [number, number][], farbe: string, lage?: Lage, ecken = 14): this {
    return this.teil(new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(x, y)), ecken), farbe, { glatt: true, ...lage });
  }
  /** Flacher Umriss in der xy-Ebene, `dick` in z-Richtung: Zahnräder, Wimpel, Giebel */
  platte(punkte: [number, number][], dick: number, farbe: string, lage?: Lage): this {
    const form = new THREE.Shape(punkte.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(form, { depth: dick, bevelEnabled: false });
    g.translate(0, 0, -dick / 2);
    return this.teil(g, farbe, lage);
  }
  /** Kabel, Seil oder Schlauch durch die Punkte */
  schlauch(punkte: V3[], dick: number, farbe: string, lage?: Lage, schritte = punkte.length * 8): this {
    return this.teil(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p))), schritte, dick, 7), farbe, { glatt: true, ...lage });
  }
  geometrie(): THREE.BufferGeometry {
    if (!this.teile.length) return new THREE.BufferGeometry();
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

/** Das eine Material für alle Netze aus `Bau` (je Szene einmal anlegen und teilen). */
export const weltMaterial = (optionen: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, ...optionen });

/** Leuchtende Teile (Lampen, Anzeigen): unabhängig vom Licht, Farbe und Stärke änderbar */
export const leuchtMaterial = (farbe: string, staerke = 1): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: staerke, roughness: 0.4 });

/** Fester Zufall 0 bis 1 aus einer Zahl: Dieselbe Welt sieht immer gleich aus. */
export const zufall = (k: number): number => { const v = Math.sin(k * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** Weicher runder Schein (Lampen, Magie, Auswahl) als liegende oder stehende Fläche; additiv gemischt */
export function schein(farbe: string, radius: number, deckkraft = 0.6): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(0.45, "rgba(255,255,255,.42)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map, color: farbe, transparent: true, opacity: deckkraft, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  m.renderOrder = 3;
  return m;
}
