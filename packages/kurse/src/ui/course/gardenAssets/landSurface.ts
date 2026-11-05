import * as THREE from "three";

/**
 * Gemeinsame Bodenstrukturen für Wegfelder, Rasen und Inselrand: kleine, einmal gemalte Canvas-Texturen
 * (256 bis 512 px, Mipmaps, Anisotropie), die Farbe nur dezent verschieben. Nichts davon ist höher als ein
 * Millimeter; die Felder bleiben ruhig und als Raster lesbar. Alle Texturen sind nahtlos, die Wegfelder bekommen
 * ihr Muster je Feld in einer von acht Drehungen/Spiegelungen (`tileUv`), der Rasen läuft in Weltkoordinaten.
 */

const TAU = Math.PI * 2;

function paint(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, repeat = true) {
  if (typeof document === "undefined") return undefined;
  const element = document.createElement("canvas");
  element.width = element.height = size;
  const context = element.getContext("2d");
  if (!context) return undefined;
  draw(context, size);
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** mulberry32: gleichverteilt ohne Gitterstreifen (ein einfacher LCG legt bei Paaren x/y sichtbare Linien an). */
function rand(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zeichnet `draw` neunmal verschoben, damit Flecken über den Rand weiterlaufen (nahtlos). */
function wrapped(s: number, draw: (ox: number, oy: number) => void) {
  for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) draw(ox, oy);
}

function blotches(c: CanvasRenderingContext2D, s: number, random: () => number, count: number, light: string, dark: string, radius: [number, number], alpha: number) {
  for (let i = 0; i < count; i++) {
    const x = random() * s,
      y = random() * s,
      r = radius[0] + random() * (radius[1] - radius[0]);
    const tint = random() > 0.5 ? light : dark;
    wrapped(s, (ox, oy) => {
      const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, `rgba(${tint},${alpha})`);
      g.addColorStop(1, `rgba(${tint},0)`);
      c.fillStyle = g;
      c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    });
  }
}

type Land = {
  sand: THREE.Texture[];
  stone?: THREE.Texture;
  wood?: THREE.Texture;
  grass?: THREE.Texture;
  strata?: THREE.Texture;
};
let land: Land | undefined;

function textures(): Land {
  if (land) return land;
  // Wegfeld (Sandstein): feines Korn, Sprenkel, wenige dunkle Einschlüsse, Fleckentöne; am Rand weiche Fugenverschattung
  // und kleine helle Abnutzung. Drei verschiedene Bilder, damit zwei Nachbarn nicht gleich aussehen.
  const sand = [101, 202, 303]
    .map((seed) =>
      paint(
        256,
        (c, s) => {
          const random = rand(seed);
          c.fillStyle = "#fdfbf7";
          c.fillRect(0, 0, s, s);
          blotches(c, s, random, 14, "255,255,255", "190,165,125", [30, 70], 0.14);
          for (let i = 0; i < 2600; i++) {
            const v = 226 + Math.floor(random() * 30);
            c.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
            c.fillRect(random() * s, random() * s, 1, 1);
          }
          for (let i = 0; i < 90; i++) {
            c.fillStyle = `rgba(110,90,60,${0.18 + random() * 0.22})`;
            c.fillRect(random() * s, random() * s, 1 + random() * 1.5, 1 + random() * 1.2);
          }
          // Fugenverschattung (Ambient Occlusion): Kante dunkler, nach innen weich auslaufend
          const edge = 26;
          for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [
            [0, 0, edge, 0, 0, 0, edge, s],
            [s, 0, s - edge, 0, s - edge, 0, edge, s],
            [0, 0, 0, edge, 0, 0, s, edge],
            [0, s, 0, s - edge, 0, s - edge, s, edge],
          ] as number[][]) {
            const g = c.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(0, "rgba(120,98,64,0.2)");
            g.addColorStop(1, "rgba(96,78,50,0)");
            c.fillStyle = g;
            c.fillRect(rx, ry, rw, rh);
          }
          // abgenutzte Kante: vereinzelt kleine helle Ausbrüche knapp innerhalb der Fuge
          c.strokeStyle = "rgba(255,252,240,0.55)";
          c.lineCap = "round";
          for (let i = 0; i < 9; i++) {
            const along = random() * s,
              depth = 7 + random() * 6,
              side = Math.floor(random() * 4),
              len = 6 + random() * 18;
            c.lineWidth = 1 + random();
            c.beginPath();
            if (side < 2) {
              const x = side === 0 ? depth : s - depth;
              c.moveTo(x, along);
              c.lineTo(x, along + len);
            } else {
              const y = side === 2 ? depth : s - depth;
              c.moveTo(along, y);
              c.lineTo(along + len, y);
            }
            c.stroke();
          }
        },
        false,
      ),
    )
    .filter((t): t is THREE.CanvasTexture => !!t);
  const stone = paint(256, (c, s) => {
    const random = rand(404);
    c.fillStyle = "#f0efee";
    c.fillRect(0, 0, s, s);
    blotches(c, s, random, 18, "255,255,255", "120,125,140", [18, 46], 0.16);
    for (let i = 0; i < 2200; i++) {
      const v = 205 + Math.floor(random() * 50);
      c.fillStyle = `rgb(${v},${v},${v + 3})`;
      c.fillRect(random() * s, random() * s, 1, 1);
    }
    for (let i = 0; i < 80; i++) {
      c.fillStyle = `rgba(70,75,90,${0.14 + random() * 0.2})`;
      c.fillRect(random() * s, random() * s, 1 + random() * 1.4, 1 + random());
    }
  });
  const wood = paint(256, (c, s) => {
    const random = rand(505);
    c.fillStyle = "#f2ece4";
    c.fillRect(0, 0, s, s);
    // Maserung: lange, leicht wellige Linien in Längsrichtung (x), nahtlos durch ganzzahlige Wellen
    for (let i = 0; i < 46; i++) {
      const y = random() * s,
        w = 1 + random() * 1.6,
        a = 1 + random() * 3,
        k = 1 + Math.floor(random() * 3),
        p = random() * TAU;
      c.strokeStyle = `rgba(${random() > 0.5 ? "110,78,48" : "255,250,238"},${0.1 + random() * 0.2})`;
      c.lineWidth = w;
      c.beginPath();
      for (let x = 0; x <= s; x += 8) c.lineTo(x, y + Math.sin((x / s) * TAU * k + p) * a);
      c.stroke();
    }
    blotches(c, s, random, 6, "255,255,255", "130,96,62", [20, 40], 0.12);
  });
  const grass = paint(512, (c, s) => {
    const random = rand(606);
    c.fillStyle = "#f4f3ef";
    c.fillRect(0, 0, s, s);
    // große, kaum merkliche Farbwechsel (wärmer, kühler), Mähspuren
    blotches(c, s, random, 22, "255,255,235", "170,185,150", [50, 130], 0.16);
    // feine Halme: kurze Striche in zufälliger Richtung
    c.lineCap = "round";
    for (let i = 0; i < 6500; i++) {
      const x = random() * s,
        y = random() * s,
        a = random() * TAU,
        l = 2 + random() * 4;
      const v = random() > 0.5 ? 255 : 150;
      c.strokeStyle = v > 200 ? `rgba(255,255,245,${0.2 + random() * 0.25})` : `rgba(120,140,100,${0.12 + random() * 0.2})`;
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
  });
  const strata = paint(512, (c, s) => {
    const random = rand(707);
    // waagerechte Schichten aus hellem Lehm, dunkler Erde und Gestein; Grenzen wellig, nahtlos in x
    const bands = [0.0, 0.16, 0.3, 0.52, 0.68, 0.86, 1.0];
    const tones = ["#fbf4ea", "#e9dfd0", "#f6efe4", "#d9ccb8", "#efe6d8", "#e1d5c3"];
    for (let b = 0; b < bands.length - 1; b++) {
      const k = 1 + Math.floor(random() * 3),
        a = 4 + random() * 8,
        p = random() * TAU;
      c.fillStyle = tones[b];
      c.beginPath();
      c.moveTo(0, bands[b] * s + Math.sin(p) * a);
      for (let x = 0; x <= s; x += 8) c.lineTo(x, bands[b] * s + Math.sin((x / s) * TAU * k + p) * a);
      for (let x = s; x >= 0; x -= 8) c.lineTo(x, bands[b + 1] * s + Math.sin((x / s) * TAU * (1 + (b % 3)) + p + 1) * a);
      c.closePath();
      c.fill();
    }
    // Schichtgrenzen als feine dunkle Linie, dazwischen Körnung und eingebettete Steinchen
    for (let b = 1; b < bands.length - 1; b++) {
      c.strokeStyle = "rgba(90,70,50,0.28)";
      c.lineWidth = 1.4;
      const k = 1 + Math.floor(random() * 3),
        p = random() * TAU;
      c.beginPath();
      for (let x = 0; x <= s; x += 8) c.lineTo(x, bands[b] * s + Math.sin((x / s) * TAU * k + p) * 6);
      c.stroke();
    }
    for (let i = 0; i < 4000; i++) {
      const v = 190 + Math.floor(random() * 65);
      c.fillStyle = `rgba(${v},${v - 8},${v - 20},0.55)`;
      c.fillRect(random() * s, random() * s, 1, 1 + random());
    }
    for (let i = 0; i < 46; i++) {
      const x = random() * s,
        y = random() * s,
        r = 2 + random() * 5;
      wrapped(s, (ox, oy) => {
        c.fillStyle = "rgba(70,60,50,0.22)";
        c.beginPath();
        c.ellipse(x + ox + 1, y + oy + 1, r, r * 0.7, 0, 0, TAU);
        c.fill();
        c.fillStyle = `rgba(${200 + random() * 40},${190 + random() * 40},${170 + random() * 40},0.8)`;
        c.beginPath();
        c.ellipse(x + ox, y + oy, r, r * 0.7, 0, 0, TAU);
        c.fill();
      });
    }
  });
  land = { sand, stone, wood, grass, strata };
  return land;
}

const materials = new Map<string, THREE.MeshStandardMaterial>();

function material(key: string, color: THREE.ColorRepresentation, map: THREE.Texture | undefined, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) {
  const id = `${key}|${new THREE.Color(color).getHexString()}`;
  let value = materials.get(id);
  if (!value) {
    value = new THREE.MeshStandardMaterial({ color, map: map ?? null, roughness, metalness: 0, ...extra });
    materials.set(id, value);
  }
  return value;
}

/** Wegfeld-Sandstein, je Feld eines von drei Bildern. */
export const sandMaterial = (color: THREE.ColorRepresentation, variant = 0) => {
  const t = textures().sand;
  return material(`sand${variant % 3}`, color, t[variant % t.length], 0.92);
};
export const stoneMaterial = (color: THREE.ColorRepresentation) => material("stone", color, textures().stone, 0.88);
export const woodMaterial = (color: THREE.ColorRepresentation) => material("wood", color, textures().wood, 0.82);
export const turfMaterial = (color: THREE.ColorRepresentation) => {
  const t = textures().grass;
  if (t) {
    t.repeat.set(1 / 5, 1 / 5);
  }
  return material("grass", color, t, 0.98);
};
export const strataMaterial = (color: THREE.ColorRepresentation) => {
  const t = textures().strata;
  if (t) t.repeat.set(1 / 6, 1 / 0.56);
  return material("strata", color, t, 0.96);
};

/**
 * Setzt die Texturkoordinaten einer Platte von oben (Feld 0,91 breit) in einer von acht Lagen: vier Drehungen,
 * jeweils gespiegelt oder nicht. So sieht jedes Feld anders aus, ohne dass Texturen geklont werden.
 */
export function tileUv(geometry: THREE.BufferGeometry, variant: number, size = 0.97, sizeZ = size) {
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const turn = variant & 3,
    mirror = (variant & 4) !== 0;
  for (let i = 0; i < position.count; i++) {
    let u = position.getX(i) / size,
      v = position.getZ(i) / sizeZ;
    if (mirror) u = -u;
    for (let k = 0; k < turn; k++) [u, v] = [-v, u];
    uv.setXY(i, u + 0.5, v + 0.5);
  }
  uv.needsUpdate = true;
  return geometry;
}
