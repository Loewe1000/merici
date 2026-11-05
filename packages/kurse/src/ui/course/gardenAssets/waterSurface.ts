import * as THREE from "three";
import { skyEnvironment } from "./iceSurface";

/**
 * Gemeinsame Wasseroberfläche: durchscheinendes MeshPhysicalMaterial mit zwei gegenläufig wandernden Normalkarten
 * (Hauptschicht und Klarlackschicht), derselben Himmelsspiegelung wie das Eis, dazu Sandboden und Uferschaum.
 * Alles wird nur einmal angelegt; die Bewegung verschiebt nur die Texturkoordinaten (`animateWater`), es gibt keine
 * zusätzliche Geometrie, keinen Renderdurchgang und keine Neuberechnung von Texturen.
 */

function canvas(size: number) {
  if (typeof document === "undefined") return undefined;
  const element = document.createElement("canvas");
  element.width = element.height = size;
  const context = element.getContext("2d");
  return context ? { element, context } : undefined;
}

const TAU = Math.PI * 2;

/** mulberry32: gleichverteilt ohne Gitterstreifen (ein einfacher LCG legt bei Paaren x/y sichtbare Linien an). */
function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Nahtlose Normalkarte aus ganzzahligen Sinuswellen: [kx, ky, Phase, Steigung]. Die Oberfläche bildet sie über
 * Weltkoordinaten ab (siehe `worldUv`), sodass Nachbarfelder nahtlos weiterlaufen und die Wiederholung erst nach
 * vielen Feldern käme. Viele schräge Richtungen verhindern erkennbare Muster.
 */
function normalMap(size: number, waves: [number, number, number, number][]) {
  const made = canvas(size);
  if (!made) return undefined;
  const { element, context } = made;
  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      let dx = 0,
        dy = 0;
      for (const [kx, ky, phase, slope] of waves) {
        const c = Math.cos(TAU * (kx * u + ky * v) + phase) * slope;
        const l = Math.hypot(kx, ky);
        dx += (c * kx) / l;
        dy += (c * ky) / l;
      }
      const l = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      image.data[i] = (-dx / l) * 127.5 + 127.5;
      image.data[i + 1] = (-dy / l) * 127.5 + 127.5;
      image.data[i + 2] = (1 / l) * 127.5 + 127.5;
      image.data[i + 3] = 255;
    }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(element);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** Texturkoordinaten aus Weltkoordinaten (Feld `cell`), damit Nachbarfelder dieselbe Fläche weiterführen. */
export function worldUv(geometry: THREE.BufferGeometry, cellX: number, cellZ: number, scale: number) {
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) uv.setXY(i, (cellX + position.getX(i)) * scale, (cellZ + position.getZ(i)) * scale);
  uv.needsUpdate = true;
  return geometry;
}

type Water = {
  main?: THREE.Texture;
  fine?: THREE.Texture;
  sand?: THREE.Texture;
  foam?: THREE.Texture;
  foamMaterial?: THREE.MeshBasicMaterial;
  surfaces: Map<string, THREE.MeshPhysicalMaterial>;
  floors: Map<string, THREE.MeshStandardMaterial>;
};
let water: Water | undefined;

function shared(): Water {
  if (water) return water;
  // Zwei Schichten mit verschiedenen Richtungen und Wellenlängen: ihr Zusammenspiel wirkt lebendig, nicht verschoben.
  const main = normalMap(256, [[7, 3, 0.3, 0.3], [-4, 11, 1.7, 0.28], [13, 5, 4.1, 0.2], [9, -8, 2.2, 0.22], [2, 6, 0.9, 0.3]]);
  const fine = normalMap(256, [[11, 7, 0.9, 0.25], [-9, 14, 2.5, 0.22], [17, 4, 5.1, 0.18], [5, -13, 3.3, 0.2]]);
  if (fine) {
    // andere Drehung und Wellenlänge als die Hauptschicht, damit sich beide nie zu einem Raster ordnen
    fine.center.set(0.5, 0.5);
    fine.rotation = 0.61;
    fine.repeat.set(1.37, 1.37);
  }
  const sand = (() => {
    const made = canvas(256);
    if (!made) return undefined;
    const { element, context: c } = made;
    c.fillStyle = "#d9c9a0";
    c.fillRect(0, 0, 256, 256);
    const random = mulberry(77);
    for (let i = 0; i < 900; i++) {
      const v = 175 + Math.floor(random() * 60);
      c.fillStyle = `rgb(${v},${v - 14},${v - 52})`;
      c.fillRect(random() * 256, random() * 256, 1 + random() * 3, 1 + random() * 3);
    }
    // großflächige Töne (Sandbänke), nahtlos über den Rand gezeichnet
    for (let i = 0; i < 14; i++) {
      const x = random() * 256,
        y = random() * 256,
        r = 30 + random() * 50,
        dark = random() > 0.5;
      for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, dark ? "rgba(120,100,70,0.35)" : "rgba(255,246,220,0.35)");
        g.addColorStop(1, dark ? "rgba(120,100,70,0)" : "rgba(255,246,220,0)");
        c.fillStyle = g;
        c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    const texture = new THREE.CanvasTexture(element);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  })();
  const foam = (() => {
    const made = canvas(128);
    if (!made) return undefined;
    const { element, context: c } = made;
    // Streifen: oben (am Ufer) dicht, nach unten (zum Wasser) ausfransend
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,255,255,0.85)");
    g.addColorStop(0.3, "rgba(255,255,255,0.95)");
    g.addColorStop(0.7, "rgba(240,250,255,0.5)");
    g.addColorStop(1, "rgba(240,250,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    c.globalCompositeOperation = "destination-out";
    const random = mulberry(9);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(0,0,0,${0.25 + random() * 0.5})`;
      c.beginPath();
      c.arc(random() * 128, 50 + random() * 78, 1.5 + random() * 5, 0, TAU);
      c.fill();
    }
    const texture = new THREE.CanvasTexture(element);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  })();
  water = { main, fine, sand, foam, surfaces: new Map(), floors: new Map() };
  return water;
}

/** Wasseroberfläche je Farbe nur einmal: durchscheinend, mit Himmelsspiegelung und zwei wandernden Wellenschichten. */
export function waterMaterial(color: string, opacity = 0.7) {
  const w = shared();
  const key = `${color}|${opacity}`;
  let value = w.surfaces.get(key);
  if (value) return value;
  value = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.06,
    metalness: 0,
    ior: 1.33,
    transparent: true,
    opacity,
    depthWrite: false,
    normalMap: w.main ?? null,
    normalScale: new THREE.Vector2(0.4, 0.4),
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    clearcoatNormalMap: w.fine ?? null,
    clearcoatNormalScale: new THREE.Vector2(0.3, 0.3),
    specularIntensity: 1,
    specularColor: new THREE.Color("#e6f6ff"),
    envMap: skyEnvironment() ?? null,
    envMapIntensity: 1.6,
  });
  w.surfaces.set(key, value);
  return value;
}

/** Sandboden, je Tönung einmal; im Wasser darunter wirkt er dunkler und blauer. */
export function floorMaterial(color: string) {
  const w = shared();
  let value = w.floors.get(color);
  if (!value) {
    value = new THREE.MeshStandardMaterial({ color, map: w.sand ?? null, vertexColors: true, roughness: 1, metalness: 0 });
    w.floors.set(color, value);
  }
  return value;
}

/** Schaumstreifen am Ufer (ein Material für alle). */
export function foamMaterial() {
  const w = shared();
  w.foamMaterial ??= new THREE.MeshBasicMaterial({
    map: w.foam ?? null,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    toneMapped: true,
  });
  return w.foamMaterial;
}

/**
 * Bewegt das Wasser (nur Texturverschiebung, ein paar Multiplikationen). Wird aus der Bildschleife der Welt gerufen,
 * also nur, solange die Welt ohnehin zeichnet; bei reduzierter Bewegung wird nicht aufgerufen (Wasser steht still).
 */
export function animateWater(elapsed: number) {
  if (!water) return;
  const { main, fine, foamMaterial } = water;
  if (main) main.offset.set(elapsed * 0.011, elapsed * 0.0063);
  if (fine) fine.offset.set(-elapsed * 0.0171, elapsed * 0.0097);
  if (foamMaterial) foamMaterial.opacity = 0.72 + Math.sin(elapsed * 1.1) * 0.16;
}

/**
 * Durchsichtiges über dem Wasser (Wellenringe, Schaum, Baugeist-Brücke) wird nach der Wasserfläche gezeichnet
 * (`renderOrder` 2 statt 0; die Wasserfläche selbst hat 1), damit es nicht vom Wasser überdeckt wird.
 */
export function sortTransparent(root: THREE.Object3D) {
  root.traverse((object) => {
    const item = object as THREE.Mesh;
    if (!item.isMesh || item.renderOrder !== 0) return;
    const surfaces = Array.isArray(item.material) ? item.material : [item.material];
    if (surfaces.some((surface) => surface.transparent)) item.renderOrder = 2;
  });
}

let seams: THREE.LineBasicMaterial | undefined;
/** Hauchdünne Rasterlinien auf der Wasseroberfläche (Hinweis auf die Felder in zusammenhängendem Wasser). */
export function seamMaterial() {
  seams ??= new THREE.LineBasicMaterial({ color: "#eaf7ff", transparent: true, opacity: 0.3, depthWrite: false });
  return seams;
}
