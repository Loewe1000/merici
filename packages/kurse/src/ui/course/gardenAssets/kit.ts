import * as THREE from "three";
import { schoolColors } from "../../../course/theme";
import { FARBE } from "../welt/farben";

/** Gemeinsame Palette der Gartenwelt (Nutrotto und alle Gegenstände). */
export const PALETTE = {
  // Fell, Schnauze, Halstuch: Nutrottos eigene Farben
  fur: "#98765a",
  furDark: "#795a46",
  muzzle: "#dfc4a0",
  black: "#302f29",
  accent: schoolColors.blue,
  gold: "#f1c45f",
  woodDark: "#6f5442",
  // Gegenstände: die gemeinsame Palette aller Kurs-Welten
  sky: FARBE.himmel,
  earth: FARBE.erde,
  path: FARBE.sand,
  pathEdge: "#b98f57",
  water: FARBE.wasserHell,
  waterLight: "#a9e2e2",
  waterEdge: FARBE.wasserTief,
  rock: FARBE.stein,
  rockEdge: FARBE.steinDunkel,
  leaf: FARBE.laub,
  wood: FARBE.holz,
  woodLight: FARBE.holzHell,
  cream: FARBE.creme,
  paper: FARBE.papier,
  stone: FARBE.steinHell,
  stoneDark: FARBE.steinDunkel,
  moss: FARBE.grasDunkel,
  soil: "#7c5535",
  terracotta: FARBE.ziegel,
  tulip: "#ea6a8d",
  lilac: FARBE.flieder,
  lamp: "#c9ced4",
} as const;

/** Oberkante der Wegfelder: Gegenstände stehen mit ihrem Ursprung (y = 0) hierauf. */
export const GROUND = 0.155;

export type Tone = "blue" | "gold";
export const toneColor = (tone: Tone) =>
  tone === "gold" ? PALETTE.gold : PALETTE.accent;

type MatOptions = THREE.MeshStandardMaterialParameters;

/** Geteilte Geometrien und Materialien einer Szene; `disposeScene` räumt sie am Ende gemeinsam ab. */
export type Kit = {
  /** Mattes Standardmaterial, je Farbe und Optionen nur einmal angelegt. */
  mat(color: THREE.ColorRepresentation, options?: MatOptions): THREE.MeshStandardMaterial;
  /** Wie `mat`, aber eigenes Exemplar (für Materialien, deren Farbe oder Leuchten sich ändert). */
  own(color: THREE.ColorRepresentation, options?: MatOptions): THREE.MeshStandardMaterial;
  /** Unbeleuchtetes Material (Ränder, Konturen). */
  basic(
    color: THREE.ColorRepresentation,
    options?: THREE.MeshBasicMaterialParameters,
  ): THREE.MeshBasicMaterial;
  /** Geometrie je Schlüssel einmal erzeugt. */
  geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T;
  /** Gemaltes Bild (unbeleuchtet, durchscheinend) auf einer Fläche, je Schlüssel einmal erzeugt. */
  picture(
    key: string,
    width: number,
    height: number,
    paint: (context: CanvasRenderingContext2D) => void,
  ): THREE.MeshBasicMaterial | undefined;
  /** Beschriftungsfläche (unbeleuchtet, CanvasTexture), je Text und Farben einmal erzeugt. */
  sign(text: string, background: string, foreground: string): THREE.MeshBasicMaterial | undefined;
};

export function createKit(): Kit {
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const basics = new Map<string, THREE.MeshBasicMaterial>();
  const geos = new Map<string, THREE.BufferGeometry>();
  const signs = new Map<string, THREE.MeshBasicMaterial | undefined>();
  const standard = (color: THREE.ColorRepresentation, options: MatOptions = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      metalness: 0,
      ...options,
    });
  return {
    mat(color, options) {
      const key = `${new THREE.Color(color).getHexString()}|${JSON.stringify(options ?? {})}`;
      let value = mats.get(key);
      if (!value) mats.set(key, (value = standard(color, options)));
      return value;
    },
    own(color, options) {
      const value = standard(color, options);
      value.userData.eigen = true;
      return value;
    },
    basic(color, options = {}) {
      const key = `${new THREE.Color(color).getHexString()}|${JSON.stringify(options)}`;
      let value = basics.get(key);
      if (!value)
        basics.set(
          key,
          (value = new THREE.MeshBasicMaterial({
            color,
            toneMapped: false,
            ...options,
          })),
        );
      return value;
    },
    geo<T extends THREE.BufferGeometry>(key: string, make: () => T) {
      let value = geos.get(key);
      if (!value) geos.set(key, (value = make()));
      return value as T;
    },
    picture(key, width, height, paint) {
      if (signs.has(`picture|${key}`)) return signs.get(`picture|${key}`);
      let surface: THREE.MeshBasicMaterial | undefined;
      if (typeof document === "undefined") return undefined;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (context) {
        paint(context);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        surface = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
      }
      signs.set(`picture|${key}`, surface);
      return surface;
    },
    sign(text, background, foreground) {
      const key = `${text}|${background}|${foreground}`;
      if (signs.has(key)) return signs.get(key);
      let surface: THREE.MeshBasicMaterial | undefined;
      if (typeof document === "undefined") return undefined;
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 128;
      const context = canvas.getContext("2d");
      if (context) {
        context.fillStyle = background;
        context.fillRect(0, 0, 256, 128);
        context.fillStyle = foreground;
        context.font = "bold 84px sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(text, 128, 70);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        surface = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
      }
      signs.set(key, surface);
      return surface;
    },
  };
}

/** Einzelnes mattes Material (Nutrotto selbst legt seine Materialien so an). */
export function material(
  color: THREE.ColorRepresentation,
  options: THREE.MeshStandardMaterialParameters = {},
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
    metalness: 0,
    ...options,
  });
}

/** Mesh mit Schatten; Position, Skalierung und Drehung in einem Aufruf. */
export function mesh(
  geometry: THREE.BufferGeometry,
  surface: THREE.Material,
  position: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1],
  rotation?: [number, number, number],
) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(...position);
  object.scale.set(...scale);
  if (rotation) object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

/** A gently rounded horizontal slab; every tile remains a separate readable square. */
export function slab(
  width: number,
  depth: number,
  height: number,
  radius = 0.1,
  bevel = 0.035,
  curveSegments = 4,
  bevelSegments = 2,
) {
  const x = -width / 2,
    z = -depth / 2;
  const r = Math.min(radius, width / 2, depth / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, z);
  shape.lineTo(x + width - r, z);
  shape.quadraticCurveTo(x + width, z, x + width, z + r);
  shape.lineTo(x + width, z + depth - r);
  shape.quadraticCurveTo(x + width, z + depth, x + width - r, z + depth);
  shape.lineTo(x + r, z + depth);
  shape.quadraticCurveTo(x, z + depth, x, z + depth - r);
  shape.lineTo(x, z + r);
  shape.quadraticCurveTo(x, z, x + r, z);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel * 0.715,
    bevelSegments,
    steps: 1,
    curveSegments,
  });
  geometry.translate(0, 0, -height / 2);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** Weich gerundeter Quader, mittig um den Ursprung (Maße einschließlich Rundung). */
export function rbox(
  width: number,
  height: number,
  depth: number,
  radius = 0.04,
) {
  const bevel = Math.min(radius * 0.5, width / 3, height / 3, depth / 3);
  return slab(
    width - 2 * bevel,
    depth - 2 * bevel,
    Math.max(0.001, height - 2 * bevel * 0.715),
    Math.max(0.001, radius - bevel),
    bevel,
    3,
    1,
  );
}

/** Farbverlauf von unten nach oben über Eckfarben (Material mit `vertexColors`). */
export function gradient(
  geometry: THREE.BufferGeometry,
  bottom: THREE.ColorRepresentation,
  top: THREE.ColorRepresentation,
) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const low = new THREE.Color(bottom),
    high = new THREE.Color(top),
    mix = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const t = (position.getY(i) - box.min.y) / Math.max(1e-6, box.max.y - box.min.y);
    mix.copy(low).lerp(high, t);
    colors.set([mix.r, mix.g, mix.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/** Zwischenfarbe als Hexwert. */
export const blend = (a: string, b: string, t: number) =>
  `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

export function lineBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  surface: THREE.Material,
) {
  const distance = a.distanceTo(b);
  const object = mesh(
    new THREE.CylinderGeometry(radius, radius, distance, 5),
    surface,
  );
  object.position.copy(a).add(b).multiplyScalar(0.5);
  object.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    b.clone().sub(a).normalize(),
  );
  return object;
}

/** Aufrechte Rundung (Pfosten, Stämme): oben und unten halbkugelig, `length` ist die Gesamthöhe. */
export function post(kit: Kit, radius: number, length: number, segments = 8) {
  return kit.geo(
    `post|${radius}|${length}|${segments}`,
    () =>
      new THREE.CapsuleGeometry(radius, Math.max(0, length - 2 * radius), 3, segments),
  );
}

/** Schmaler Kegel mit abgerundeter Spitze und Rand (Baumstufen, Hütchen), Drehkörper. */
export function roundCone(radius: number, height: number, segments = 10, tip = 0.35) {
  const points: THREE.Vector2[] = [];
  points.push(new THREE.Vector2(0, 0));
  points.push(new THREE.Vector2(radius * 0.86, 0));
  points.push(new THREE.Vector2(radius, height * 0.06));
  points.push(new THREE.Vector2(radius * 0.84, height * 0.2));
  points.push(new THREE.Vector2(radius * 0.46 * (1 - tip * 0.3), height * 0.62));
  points.push(new THREE.Vector2(radius * 0.17 * tip * 2, height * 0.9));
  points.push(new THREE.Vector2(0, height));
  const geometry = new THREE.LatheGeometry(points, segments);
  geometry.computeVertexNormals();
  return geometry;
}

export type ClothShape = "pennant" | "swallow" | "banner";
/**
 * Unterteiltes Tuch, dessen ganze linke Kante am Mast sitzt; die Weite steht in `userData.width`,
 * `WorldWind` lässt es dort flattern. Der Aufhängepunkt liegt bei y = 0, das Tuch hängt nach unten.
 */
export function createCloth(width: number, height: number, shape: ClothShape) {
  const geometry = new THREE.PlaneGeometry(width, height, 12, 6);
  const position = geometry.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const u = THREE.MathUtils.clamp((position.getX(i) + width / 2) / width, 0, 1);
    const v = THREE.MathUtils.clamp((position.getY(i) + height / 2) / height, 0, 1);
    if (shape === "pennant") {
      position.setXYZ(i, u * width, (v - 0.5) * height * (1 - u) - height / 2, 0);
    } else if (shape === "swallow") {
      const notch = 1 - 0.34 * (1 - Math.abs(2 * v - 1));
      position.setXYZ(i, u * width * notch, (v - 1) * height, 0);
    } else {
      position.setXYZ(i, u * width, (v - 1) * height, 0);
    }
  }
  geometry.userData.width = width;
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.computeVertexNormals();
  return geometry;
}

/** Zählt die Dreiecke einer Gruppe (für den Vergleich der Varianten). */
export function countTriangles(root: THREE.Object3D) {
  let total = 0;
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.visible) return;
    const geometry = object.geometry as THREE.BufferGeometry;
    total += (geometry.index?.count ?? geometry.getAttribute("position").count) / 3;
  });
  return Math.round(total);
}
