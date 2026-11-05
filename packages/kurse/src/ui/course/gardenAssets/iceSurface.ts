import * as THREE from "three";

/**
 * Gemeinsame Eisoberfläche: MeshPhysicalMaterial (Klarlack, Brechungsindex von Eis, kühler Glanz) mit einem
 * Rissatlas statt aufgelegter Striche. Aus einem Netz verzweigter Brüche (ein Bild, 1024 px, nahtlos, sechs mal sechs
 * Felder groß) entstehen drei geteilte Karten:
 *  - Normalkarte: V-Furche entlang jedes Risses (eine Flanke fängt das Licht), dazu feiner Frost und Kratzer;
 *  - Farbkarte: Frostflecken und eine milchige Bruchebene knapp unter der Oberfläche (weich, leicht versetzt),
 *    dazu die helle, feine Rissader selbst;
 *  - Rauheitskarte: Frost und Risse matter, klares Eis spiegelnd.
 * Die Felder lesen den Atlas über ihre Weltkoordinaten (`iceUv`): Nachbarfelder führen die Risse über die Kante
 * fort, jedes Feld sieht dennoch anders aus. Dazu eine winzige Himmelsumgebung (nur für Eis und Wasser) und Glitzerpunkte.
 */

const TAU = Math.PI * 2;
/** Felder je Atlaskante */
const ATLAS_TILES = 6;
const SIZE = 1024;

/** mulberry32: gleichverteilt ohne Gitterstreifen. */
function rand(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function surface(size: number) {
  if (typeof document === "undefined") return undefined;
  const element = document.createElement("canvas");
  element.width = element.height = size;
  const context = element.getContext("2d");
  return context ? { element, context } : undefined;
}

function texture(element: HTMLCanvasElement, colorSpace?: THREE.ColorSpace, anisotropy = 8) {
  const t = new THREE.CanvasTexture(element);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (colorSpace) t.colorSpace = colorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = anisotropy;
  return t;
}

type Crack = { points: [number, number][]; width: number };

/**
 * Verzweigtes Bruchnetz: einige Hauptrisse (langer Zufallsweg mit sanft wechselnder Richtung, Breite nimmt ab) und an
 * zufälligen Punkten Nebenrisse, selten Nebenrisse der Nebenrisse. Seiten und Winkel wechseln unregelmäßig, damit nie
 * eine Pfeilform entsteht. Alles in Atlaspixeln.
 */
function crackNetwork(seed: number): Crack[] {
  const random = rand(seed);
  const out: Crack[] = [];
  const walk = (x: number, y: number, heading: number, length: number, width: number, wobble: number, depth: number) => {
    const points: [number, number][] = [[x, y]];
    let travelled = 0;
    while (travelled < length) {
      heading += (random() - 0.5) * wobble;
      const step = 9 + random() * 11;
      x += Math.cos(heading) * step;
      y += Math.sin(heading) * step;
      travelled += step;
      points.push([x, y]);
      // gelegentlich ein Knick
      if (random() < 0.06) heading += (random() > 0.5 ? 1 : -1) * (0.5 + random() * 0.6);
      // Nebenriss
      if (depth < 2 && random() < (depth === 0 ? 0.09 : 0.05)) {
        const side = random() > 0.5 ? 1 : -1;
        walk(x, y, heading + side * (0.55 + random() * 0.8), (depth === 0 ? 70 : 40) + random() * (depth === 0 ? 230 : 90), width * 0.55, wobble * 1.3, depth + 1);
      }
    }
    out.push({ points, width });
  };
  const mains = 11;
  for (let i = 0; i < mains; i++) {
    const x = random() * SIZE,
      y = random() * SIZE,
      heading = random() * TAU;
    const length = 260 + random() * 640;
    // in beide Richtungen wachsen lassen, damit der Startpunkt mitten im Riss liegt
    walk(x, y, heading, length * 0.5, 5.4 + random() * 2, 0.5, 0);
    walk(x, y, heading + Math.PI, length * 0.5, 5.4 + random() * 2, 0.5, 0);
  }
  return out;
}

/** Zeichnet das Netz neunfach verschoben, damit es nahtlos über den Atlasrand läuft. */
function strokeNetwork(c: CanvasRenderingContext2D, network: Crack[], widthScale: number, dx: number, dy: number, style: string) {
  c.strokeStyle = style;
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const ox of [-SIZE, 0, SIZE])
    for (const oy of [-SIZE, 0, SIZE])
      for (const { points, width } of network) {
        // Breite nimmt zum Ende hin ab: in Stücken zeichnen
        for (let i = 1; i < points.length; i++) {
          const t = i / points.length;
          c.lineWidth = Math.max(0.6, width * widthScale * (1 - 0.7 * t));
          c.beginPath();
          c.moveTo(points[i - 1][0] + ox + dx, points[i - 1][1] + oy + dy);
          c.lineTo(points[i][0] + ox + dx, points[i][1] + oy + dy);
          c.stroke();
        }
      }
}

/** Kastenunschärfe (zwei Durchgänge), nahtlos; `data` hat `size * size` Werte. */
function blur(data: Float32Array, size: number, radius: number) {
  const tmp = new Float32Array(data.length);
  const span = radius * 2 + 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < size; y++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += data[y * size + ((k + size) % size)];
      for (let x = 0; x < size; x++) {
        tmp[y * size + x] = sum / span;
        sum += data[y * size + ((x + radius + 1) % size)] - data[y * size + ((x - radius + size) % size)];
      }
    }
    for (let x = 0; x < size; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += tmp[((k + size) % size) * size + x];
      for (let y = 0; y < size; y++) {
        data[y * size + x] = sum / span;
        sum += tmp[((y + radius + 1) % size) * size + x] - tmp[((y - radius + size) % size) * size + x];
      }
    }
  }
  return data;
}

function channel(c: CanvasRenderingContext2D, size: number) {
  const image = c.getImageData(0, 0, size, size).data;
  const out = new Float32Array(size * size);
  for (let i = 0; i < out.length; i++) out[i] = image[i * 4] / 255;
  return out;
}

/** Nahtloses Wertrauschen (0 bis 1) mit `period` Gitterpunkten je Kante, geglättet; mehrere Oktaven ergeben Wolken. */
function noise(size: number, period: number, seed: number) {
  const random = rand(seed);
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i++) lattice[i] = random();
  const out = new Float32Array(size * size);
  const step = period / size;
  for (let y = 0; y < size; y++) {
    const fy = y * step,
      y0 = Math.floor(fy),
      ty = fy - y0,
      sy = ty * ty * (3 - 2 * ty);
    const row0 = (y0 % period) * period,
      row1 = ((y0 + 1) % period) * period;
    for (let x = 0; x < size; x++) {
      const fx = x * step,
        x0 = Math.floor(fx),
        tx = fx - x0,
        sx = tx * tx * (3 - 2 * tx);
      const x1 = (x0 + 1) % period;
      const a = lattice[row0 + (x0 % period)] + (lattice[row0 + x1] - lattice[row0 + (x0 % period)]) * sx;
      const b = lattice[row1 + (x0 % period)] + (lattice[row1 + x1] - lattice[row1 + (x0 % period)]) * sx;
      out[y * size + x] = a + (b - a) * sy;
    }
  }
  return out;
}

/** Wolkenrauschen aus Oktaven (Gewicht halbiert sich, Auflösung verdoppelt sich). */
function clouds(size: number, period: number, octaves: number, seed: number) {
  const out = new Float32Array(size * size);
  let weight = 1,
    total = 0;
  for (let o = 0; o < octaves; o++) {
    const layer = noise(size, period * 2 ** o, seed + o * 17);
    for (let i = 0; i < out.length; i++) out[i] += layer[i] * weight;
    total += weight;
    weight *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/**
 * Frostfarne: Hauptstiel als Zufallsweg, daran gegenständig kürzer werdende Seitenäste (etwa 55 Grad), selten Zweige
 * der Zweige. Fein gezeichnet (weiß auf schwarz), nahtlos (neunfach).
 */
function ferns(c: CanvasRenderingContext2D, seed: number) {
  const random = rand(seed);
  c.strokeStyle = "#fff";
  c.lineCap = "round";
  const draw = (ox: number, oy: number, path: [number, number][], width: number) => {
    c.lineWidth = width;
    c.beginPath();
    path.forEach(([x, y], i) => (i ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy)));
    c.stroke();
  };
  const segments: { path: [number, number][]; width: number }[] = [];
  const grow = (x: number, y: number, heading: number, length: number, width: number, depth: number) => {
    const path: [number, number][] = [[x, y]];
    let travelled = 0,
      next = 7 + random() * 5,
      side = random() > 0.5 ? 1 : -1;
    while (travelled < length) {
      heading += (random() - 0.5) * 0.22;
      const step = 3 + random() * 2.5;
      x += Math.cos(heading) * step;
      y += Math.sin(heading) * step;
      travelled += step;
      path.push([x, y]);
      if (travelled > next && depth < 2) {
        const remaining = 1 - travelled / length;
        grow(x, y, heading + side * (0.75 + random() * 0.35), (14 + random() * 26) * (0.35 + remaining) * (depth ? 0.55 : 1), width * 0.62, depth + 1);
        if (random() < 0.7) grow(x, y, heading - side * (0.75 + random() * 0.35), (12 + random() * 22) * (0.35 + remaining) * (depth ? 0.55 : 1), width * 0.62, depth + 1);
        next = travelled + 7 + random() * 6;
      }
    }
    segments.push({ path, width });
  };
  for (let i = 0; i < 120; i++) grow(random() * SIZE, random() * SIZE, random() * TAU, 50 + random() * 150, 2.1, 0);
  for (const ox of [-SIZE, 0, SIZE]) for (const oy of [-SIZE, 0, SIZE]) for (const { path, width } of segments) draw(ox, oy, path, width);
}

type Shared = { env?: THREE.Texture; color?: THREE.Texture; rough?: THREE.Texture; normal?: THREE.Texture; glint?: THREE.Texture; deep?: THREE.Texture };
let shared: Shared | undefined;

function textures(): Shared {
  if (shared) return shared;
  const env = sky();
  const mask = surface(SIZE),
    wide = surface(SIZE),
    core = surface(SIZE);
  if (!mask || !wide || !core) return (shared = { env });
  const network = crackNetwork(4242);
  // Bruchebene (breit, versetzt: wirkt wie unter der Oberfläche) und feine Bruchlinie: nur noch zarte weiße Brüche
  for (const { context: c } of [mask, wide, core]) {
    c.fillStyle = "#000";
    c.fillRect(0, 0, SIZE, SIZE);
  }
  strokeNetwork(mask.context, network, 0.7, 0, 0, "#fff");
  strokeNetwork(wide.context, network, 3.2, 5, 7, "#fff");
  const fernSurface = surface(SIZE)!;
  fernSurface.context.fillStyle = "#000";
  fernSurface.context.fillRect(0, 0, SIZE, SIZE);
  ferns(fernSurface.context, 8081);
  void core;
  const line = blur(channel(mask.context, SIZE), SIZE, 1);
  const plane = blur(channel(wide.context, SIZE), SIZE, 5);
  const fern = blur(channel(fernSurface.context, SIZE), SIZE, 1);
  const mottle = clouds(SIZE, 3, 4, 31);
  const undulation = clouds(SIZE, 2, 3, 57);
  const wrinkle = [noise(SIZE, 14, 71), noise(SIZE, 29, 72), noise(SIZE, 61, 73)];
  const grain = noise(SIZE, 256, 74);

  // Höhenfeld in Pixeleinheiten (Steigung = Höhenunterschied je Pixel): große Wellen, mittlere Falten (gratig), Frostfarne, Korn
  const height = new Float32Array(SIZE * SIZE);
  const ridge = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < height.length; i++) {
    let rd = 0;
    wrinkle.forEach((layer, k) => (rd += (1 - Math.abs(layer[i] * 2 - 1)) ** 2 * [0.5, 0.33, 0.17][k]));
    ridge[i] = rd;
    height[i] = (undulation[i] - 0.5) * 34 + (rd - 0.4) * 9 + fern[i] * 1.5 + (grain[i] - 0.5) * 0.5 - line[i] * 0.9;
  }
  const normalSurface = surface(SIZE)!;
  const normalImage = normalSurface.context.createImageData(SIZE, SIZE);
  const at = (x: number, y: number) => height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5,
        dy = (at(x, y + 1) - at(x, y - 1)) * 0.5;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * SIZE + x) * 4;
      normalImage.data[i] = (-dx / l) * 127.5 + 127.5;
      normalImage.data[i + 1] = (-dy / l) * 127.5 + 127.5;
      normalImage.data[i + 2] = (1 / l) * 127.5 + 127.5;
      normalImage.data[i + 3] = 255;
    }
  normalSurface.context.putImageData(normalImage, 0, 0);

  // Farbkarte: blassblau, gesprenkelt hell und dunkel; Frostfarne und Gratlichter weiß, Brüche als zarte weiße Bänder
  const colorSurface = surface(SIZE)!;
  const colorImage = colorSurface.context.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const t = Math.max(0, Math.min(1, (mottle[i] - 0.28) * 2.1));
    // dunkleres Klareis (#a6d3e8) bis helles Milchblau (#e6f4fa)
    let r = 150 + (222 - 150) * t,
      g = 205 + (242 - 205) * t,
      b = 235 + (252 - 235) * t;
    const lift = Math.max(0, ridge[i] - 0.45) * 0.55;
    const white = Math.min(0.85, fern[i] * 0.62 + lift + Math.min(0.3, plane[i] * 1.1) + Math.min(0.4, line[i] * 1.2));
    r += (255 - r) * white;
    g += (255 - g) * white;
    b += (255 - b) * white;
    colorImage.data[i * 4] = r;
    colorImage.data[i * 4 + 1] = g;
    colorImage.data[i * 4 + 2] = b;
    colorImage.data[i * 4 + 3] = 255;
  }
  colorSurface.context.putImageData(colorImage, 0, 0);

  // Rauheit: klar und glatt auf den Graten (Funkeln), Frost und helle Flächen etwas matter
  const roughSurface = surface(SIZE / 2)!;
  const roughImage = roughSurface.context.createImageData(SIZE / 2, SIZE / 2);
  for (let y = 0; y < SIZE / 2; y++)
    for (let x = 0; x < SIZE / 2; x++) {
      const i = y * 2 * SIZE + x * 2;
      const frostiness = Math.max(0, mottle[i] - 0.5) * 0.9;
      const v = 0.14 + fern[i] * 0.5 + frostiness + plane[i] * 0.2 - Math.max(0, ridge[i] - 0.5) * 0.12;
      const o = (y * (SIZE / 2) + x) * 4;
      roughImage.data[o] = roughImage.data[o + 1] = roughImage.data[o + 2] = Math.max(0.03, Math.min(1, v)) * 255;
      roughImage.data[o + 3] = 255;
    }
  roughSurface.context.putImageData(roughImage, 0, 0);

  // Glitzerpunkte (kleines Bild, mehrfach wiederholt)
  const glintSurface = surface(256)!;
  glintSurface.context.fillStyle = "#000";
  glintSurface.context.fillRect(0, 0, 256, 256);
  const g = rand(37);
  for (let i = 0; i < 34; i++) {
    const x = g() * 256,
      y = g() * 256,
      rad = 1 + g() * 2.4;
    const grad = glintSurface.context.createRadialGradient(x, y, 0, x, y, rad * 2.4);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    glintSurface.context.fillStyle = grad;
    glintSurface.context.fillRect(x - rad * 3, y - rad * 3, rad * 6, rad * 6);
  }
  // Tiefschicht (gefrorenes Wasser unter der Eisdecke): dunkleres Blau, Schlieren und eingeschlossene Luftbläschen
  const deepSurface = surface(512)!;
  {
    const c = deepSurface.context;
    const d = rand(515);
    c.fillStyle = "#5a93b8";
    c.fillRect(0, 0, 512, 512);
    for (const ox of [-512, 0, 512])
      for (const oy of [-512, 0, 512]) {
        // helle und dunkle Schlieren (Schichten des gefrorenen Wassers)
        const r = rand(516);
        for (let i = 0; i < 26; i++) {
          const x = r() * 512 + ox,
            y = r() * 512 + oy,
            rx = 40 + r() * 90,
            ry = 8 + r() * 26;
          const grad = c.createRadialGradient(x, y, 0, x, y, rx);
          const light = r() > 0.45;
          grad.addColorStop(0, light ? "rgba(190,225,240,0.32)" : "rgba(30,70,110,0.3)");
          grad.addColorStop(1, "rgba(0,0,0,0)");
          c.save();
          c.translate(x, y);
          c.scale(1, ry / rx);
          c.translate(-x, -y);
          c.fillStyle = grad;
          c.fillRect(x - rx, y - rx, rx * 2, rx * 2);
          c.restore();
        }
      }
    // Luftbläschen: kleine helle Kugeln mit dunklem Rand, oft in kurzen Ketten
    const bubble = (x: number, y: number, rad: number) => {
      for (const ox of [-512, 0, 512])
        for (const oy of [-512, 0, 512]) {
          c.fillStyle = "rgba(20,60,95,0.28)";
          c.beginPath();
          c.arc(x + ox + 0.8, y + oy + 0.8, rad + 0.8, 0, TAU);
          c.fill();
          c.fillStyle = "rgba(225,244,252,0.62)";
          c.beginPath();
          c.arc(x + ox, y + oy, rad, 0, TAU);
          c.fill();
          c.fillStyle = "rgba(255,255,255,0.9)";
          c.beginPath();
          c.arc(x + ox - rad * 0.3, y + oy - rad * 0.3, rad * 0.35, 0, TAU);
          c.fill();
        }
    };
    // dünne Brüche tief im Eis (das Bruchnetz des Atlas, halb so groß gezeichnet)
    c.save();
    c.scale(0.5, 0.5);
    strokeNetwork(c, network, 0.9, 0, 0, "rgba(236,249,255,0.75)");
    c.restore();
    for (let i = 0; i < 70; i++) bubble(d() * 512, d() * 512, 1.6 + d() * d() * 6);
    for (let i = 0; i < 14; i++) {
      let x = d() * 512,
        y = d() * 512;
      for (let k = 0; k < 4 + Math.floor(d() * 4); k++) {
        bubble(x, y, 1.4 + d() * 2.4);
        x += (d() - 0.5) * 9;
        y -= 7 + d() * 7;
      }
    }
  }
  const glint = texture(glintSurface.element, THREE.SRGBColorSpace, 4);
  glint.repeat.set(ATLAS_TILES * 1.1, ATLAS_TILES * 1.1);
  shared = {
    env,
    color: texture(colorSurface.element, THREE.SRGBColorSpace),
    rough: texture(roughSurface.element, undefined, 4),
    normal: texture(normalSurface.element),
    glint,
    deep: texture(deepSurface.element, THREE.SRGBColorSpace),
  };
  return shared;
}

/**
 * Setzt die Texturkoordinaten eines Eisfeldes aus Weltkoordinaten: Das Feld `cell` liegt im Rissatlas an seiner
 * Weltstelle, `at` ist der Versatz des Netzes im Feld (Platten der Schollen). Nachbarfelder passen nahtlos aneinander.
 */
export function iceUv(geometry: THREE.BufferGeometry, cell: { x: number; z: number }, at: [number, number] = [0, 0]) {
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) uv.setXY(i, (cell.x + position.getX(i) + at[0]) / ATLAS_TILES, (cell.z + position.getZ(i) + at[1]) / ATLAS_TILES);
  uv.needsUpdate = true;
  return geometry;
}

/** Himmelsverlauf mit hellen Fensterflächen und kühlem Boden, als Equirect (wird von three zu PMREM gefiltert). */
function sky() {
  if (typeof document === "undefined") return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const c = canvas.getContext("2d");
  if (!c) return undefined;
  const g = c.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#2a4f72");
  g.addColorStop(0.4, "#355f86");
  g.addColorStop(0.5, "#bfe0f2");
  g.addColorStop(0.56, "#2a4f72");
  g.addColorStop(1, "#1f3a50");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 128);
  // Weiche, großflächige Helligkeitswechsel auf Höhe der Spiegelrichtung der Standardkamera (Höhe ca. 20-60 Grad):
  // helle Himmelsfenster neben dunklem Blau, sodass die Oberfläche Verläufe und Glanzlichter zeigt.
  for (const [x, y, w, h, a] of [[0, 28, 70, 20, 1], [90, 22, 50, 30, 1], [160, 30, 60, 16, 0.9], [225, 20, 31, 34, 1], [20, 56, 230, 6, 0.8]]) {
    const f = c.createLinearGradient(x, y, x + w, y + h);
    f.addColorStop(0, `rgba(255,255,255,${a})`);
    f.addColorStop(1, `rgba(220,240,255,${a * 0.55})`);
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  }
  c.fillStyle = "rgba(20,60,100,0.55)";
  for (const [x, y, w, h] of [[72, 24, 16, 26], [142, 18, 16, 28], [222, 26, 3, 24]]) c.fillRect(x, y, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const cache = new Map<string, THREE.MeshStandardMaterial>();

export type IceFinish = {
  color: string;
  /** 0 = klar und spiegelnd, höher = mehr Frost */
  frost?: number;
  roughness?: number;
};

/** Zeit für das Funkeln (ein Wert für alle Eismaterialien); wird von `animateIce` gesetzt. */
const iceTime = { value: 0 };

/**
 * Gemeinsames Eismaterial je Farbe: undurchsichtig (keine Transparenz, keine Transmission), hell und entsättigt, starr.
 * Die Tiefe ist gefälscht: eine Unterschicht (Bruchnetz und Luftbläschen) wird gegenüber der Oberfläche mit dem
 * Blickwinkel verschoben (Parallaxe), darüber liegen Frostfarne und Relief. Kleine, harte Funken blitzen nur
 * selten auf, jeder mit eigener Blickrichtung und eigenem Takt.
 */
export function iceMaterial({ color, frost = 1, roughness = 0.16 }: IceFinish): THREE.MeshStandardMaterial {
  const key = `${color}|${frost}|${roughness}`;
  let value = cache.get(key);
  if (value) return value;
  const t = textures();
  value = new THREE.MeshStandardMaterial({
    color,
    roughness: Math.min(1, roughness * (0.6 + frost * 1.8)),
    metalness: 0,
    map: t.color ?? null,
    roughnessMap: frost > 0 ? (t.rough ?? null) : null,
    normalMap: t.normal ?? null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    envMap: t.env ?? null,
    envMapIntensity: 0.7,
  });
  const under = t.deep;
  value.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = iceTime;
    shader.uniforms.uUnder = { value: under ?? null };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIceWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIceWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vIceWorld;
uniform float uTime;
uniform sampler2D uUnder;
float iceHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec3 iceView = normalize(cameraPosition - vIceWorld);
#ifdef USE_MAP
{
  // Parallaxe: die Unterschicht liegt "tiefer", ihr Bild wandert mit dem Blickwinkel gegenüber der Oberfläche
  vec2 shift = -iceView.xz / max(iceView.y, 0.35) * 0.1;
  vec3 deep = texture2D(uUnder, (vMapUv + shift / ${ATLAS_TILES}.0) * 1.0).rgb;
  float pale = smoothstep(0.78, 0.97, dot(diffuseColor.rgb, vec3(0.333)));
  // bei flachem Blick verschwindet die Unterschicht (sonst wird sie zu dunklem Gesprenkel), Fresnel hellt auf
  float steep = smoothstep(0.2, 0.6, iceView.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * clamp(deep * 1.7, 0.0, 1.0), 0.38 * (1.0 - 0.6 * pale) * steep);
  diffuseColor.rgb += pow(1.0 - clamp(iceView.y, 0.0, 1.0), 3.0) * 0.2;
}
#endif`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  // wenige, harte Funken: je Zelle ein Punkt mit eigener Blickrichtung und eigenem Takt
  vec2 g = vIceWorld.xz * 11.0;
  vec2 cell = floor(g);
  float h = iceHash(cell);
  vec2 centre = vec2(0.25 + 0.5 * iceHash(cell + 7.3), 0.25 + 0.5 * iceHash(cell + 3.1));
  float dotMask = 1.0 - smoothstep(0.05, 0.13, length(fract(g) - centre));
  float on = step(0.94, h);
  float facing = pow(0.5 + 0.5 * dot(vec2(cos(h * 90.0), sin(h * 90.0)), normalize(iceView.xz + 0.0001)), 6.0);
  float blink = pow(0.5 + 0.5 * sin(uTime * 1.6 + h * 80.0), 6.0);
  totalEmissiveRadiance += vec3(0.95, 0.99, 1.0) * dotMask * on * facing * (0.25 + blink) * 2.4;
}`,
      );
  };
  value.customProgramCacheKey = () => "ice-v4";
  cache.set(key, value);
  return value;
}

/** Dieselbe kleine Himmelsumgebung für das Wasser (eine Textur, einmal angelegt). */
export const skyEnvironment = () => textures().env;

/** Zeit für das Funkeln; bei reduzierter Bewegung wird nicht aufgerufen (die Funken stehen still). */
export function animateIce(elapsed: number) {
  iceTime.value = elapsed;
}
