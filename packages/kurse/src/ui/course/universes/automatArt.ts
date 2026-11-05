import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Building blocks for the Automatenwerkstatt: sharp text labels, rounded boxes,
 * lamps with a soft glow and contact shadows. Everything that can be reused
 * (geometries, label textures, materials) is cached per workshop and freed by `dispose()`.
 *
 * Text: the camera of the workshop is orthographic and fixed (see WORKSHOP_VIEW), so a
 * flat surface appears squeezed by a known factor (cos of the elevation for upright
 * faces, sin for faces lying down). Label canvases are drawn in *screen proportions*
 * (height times that factor) and stretched back onto their plane; the letters then
 * look undistorted. The canvas is sized in pixels per world unit (twice as dense on
 * high-DPI screens) with mipmaps and anisotropic filtering, the text is fitted to the
 * plaque width instead of being clipped, and the font is awaited before drawing.
 */

/** Direction from target to camera of the workshop view. */
export const WORKSHOP_VIEW = new THREE.Vector3(0, 1, 1.15);
const ELEVATION = Math.atan2(WORKSHOP_VIEW.y, Math.hypot(WORKSHOP_VIEW.x, WORKSHOP_VIEW.z));
/** How much an upright face (wall) / a flat face (floor) is squeezed on screen. */
export const WALL_SQUEEZE = Math.cos(ELEVATION);
export const FLOOR_SQUEEZE = Math.sin(ELEVATION);

const FONT = '"DM Sans Variable", "DM Sans", system-ui, sans-serif';

// ---- font loading ----------------------------------------------------------------

let fontsReady = typeof document === "undefined" || !document.fonts;
const waiting = new Set<() => void>();
if (!fontsReady) {
  const done = () => {
    fontsReady = true;
    waiting.forEach((redraw) => redraw());
    waiting.clear();
  };
  Promise.all([
    document.fonts.load('700 48px "DM Sans Variable"', "Münze ÄÖÜäöüß0123456789()#*"),
    document.fonts.load('800 48px "DM Sans Variable"', "Münze ÄÖÜäöüß0123456789()#*"),
  ]).then(done, done);
}

// ---- text ------------------------------------------------------------------------

export type Orient = "wall" | "floor" | "flat";

export interface LabelOptions {
  colour?: string;
  /** Plaque colour; "transparent" (default) draws only the text. */
  background?: string;
  border?: string;
  /** Corner radius as a fraction of the plaque height. */
  radius?: number;
  weight?: number;
  /** Largest font height as a fraction of the plaque height. */
  font?: number;
  /** Free space left and right as a fraction of the plaque height. */
  margin?: number;
  orient?: Orient;
  /** Letter spacing in em. */
  tracking?: number;
}

const squeeze = (orient: Orient) => (orient === "wall" ? WALL_SQUEEZE : orient === "floor" ? FLOOR_SQUEEZE : 1);

function pixelsPerUnit() {
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return dpr >= 1.5 ? 224 : 160;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}

function drawLabel(canvas: HTMLCanvasElement, text: string, options: LabelOptions) {
  const ctx = canvas.getContext("2d")!;
  const { width: W, height: H } = canvas;
  ctx.clearRect(0, 0, W, H);
  const background = options.background ?? "transparent";
  if (background !== "transparent") {
    const inset = options.border ? Math.max(1, H * 0.035) / 2 : 0;
    roundRect(ctx, inset, inset, W - 2 * inset, H - 2 * inset, (options.radius ?? 0.22) * H);
    ctx.fillStyle = background;
    ctx.fill();
    if (options.border) {
      ctx.lineWidth = inset * 2;
      ctx.strokeStyle = options.border;
      ctx.stroke();
    }
  }
  const weight = options.weight ?? 700;
  const tracking = options.tracking ?? 0;
  let size = H * (options.font ?? 0.62);
  const setFont = () => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${(tracking * size).toFixed(2)}px`;
  };
  setFont();
  const room = W - 2 * H * (options.margin ?? 0.18);
  const width = ctx.measureText(text).width;
  if (width > room && width > 0) {
    size *= room / width;
    setFont();
  }
  ctx.fillStyle = options.colour ?? "#24334d";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // The baseline is chosen so that capital letters and digits are centred vertically.
  ctx.fillText(text, W / 2 + (tracking * size) / 2, H / 2 + size * 0.36);
}

export interface DisplayText {
  mesh: THREE.Mesh;
  set(text: string, colour?: string): void;
}

export interface Art {
  /** Rounded box (cached by size). */
  rbox(width: number, height: number, depth: number, radius?: number): THREE.BufferGeometry;
  /** A plane with sharp text on it; the plaque is `width` x `height` world units. */
  label(text: string, width: number, height: number, options?: LabelOptions): THREE.Mesh;
  /** A plane whose text can change (e.g. the display of the code lock). */
  display(width: number, height: number, options: LabelOptions & { text: string }): DisplayText;
  /** A simple vector symbol (check, cross, exclamation mark, dot) on a transparent plane. */
  icon(name: "ok" | "wrong" | "stuck" | "plain", size: number, colour: string): THREE.Mesh;
  /** A lamp: lens plus a halo that shows when it is lit. */
  lamp(radius: number): THREE.Mesh;
  setLamp(lamp: THREE.Mesh, color: string, on: boolean): void;
  /** Soft contact shadow lying on the floor. */
  blob(width: number, depth: number, opacity?: number): THREE.Mesh;
  /** Seamless floor tiles. */
  floorTexture(): THREE.Texture;
  /** Marks a geometry/material as shared: `discard` leaves it alone, `dispose` frees it. */
  share<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(item: T): T;
  /** Frees geometries, textures and materials of the cache. */
  discard(object: THREE.Object3D | null): void;
  onRedraw: (() => void) | null;
  dispose(): void;
}

const OFF = new THREE.Color("#2b3347");

export function createArt(renderer: THREE.WebGLRenderer | null): Art {
  const anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const geometries = new Map<string, THREE.BufferGeometry>();
  const labels = new Map<string, { texture: THREE.CanvasTexture; material: THREE.MeshBasicMaterial }>();
  const shared = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
  const extras: THREE.Texture[] = [];
  let haloTexture: THREE.CanvasTexture | null = null;
  let blobTexture: THREE.CanvasTexture | null = null;
  let floorTile: THREE.CanvasTexture | null = null;
  let disposed = false;

  const redrawers = new Set<() => void>();
  const redraw = () => {
    if (disposed) return;
    redrawers.forEach((fn) => fn());
    art.onRedraw?.();
  };
  const onFonts = () => redraw();
  if (!fontsReady) waiting.add(onFonts);

  const configure = (texture: THREE.CanvasTexture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.premultiplyAlpha = true;
    return texture;
  };

  const canvasFor = (width: number, height: number, orient: Orient) => {
    const ppu = pixelsPerUnit();
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(16, Math.min(1024, Math.round(width * ppu)));
    canvas.height = Math.max(16, Math.min(1024, Math.round(height * ppu * squeeze(orient))));
    return canvas;
  };

  const plane = (width: number, height: number, material: THREE.Material) => {
    const key = `plane:${width}:${height}`;
    let geometry = geometries.get(key);
    if (!geometry) {
      geometry = new THREE.PlaneGeometry(width, height);
      geometry.userData.shared = true;
      geometries.set(key, geometry);
      shared.add(geometry);
    }
    const object = new THREE.Mesh(geometry, material);
    return object;
  };

  const art: Art = {
    onRedraw: null,
    rbox(width, height, depth, radius = 0.06) {
      const r = Math.min(radius, width / 2 - 0.001, height / 2 - 0.001, depth / 2 - 0.001);
      const key = `rbox:${width}:${height}:${depth}:${r}`;
      let geometry = geometries.get(key);
      if (!geometry) {
        geometry = new RoundedBoxGeometry(width, height, depth, 3, r);
        geometries.set(key, geometry);
        shared.add(geometry);
      }
      return geometry;
    },
    label(text, width, height, options = {}) {
      const orient = options.orient ?? "wall";
      const key = JSON.stringify([text, width, height, options, orient]);
      let entry = labels.get(key);
      if (!entry) {
        const canvas = canvasFor(width, height, orient);
        drawLabel(canvas, text, options);
        const texture = configure(new THREE.CanvasTexture(canvas));
        const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, premultipliedAlpha: true });
        entry = { texture, material };
        labels.set(key, entry);
        shared.add(texture);
        shared.add(material);
        if (!fontsReady) {
          const again = () => {
            drawLabel(canvas, text, options);
            texture.needsUpdate = true;
          };
          redrawers.add(again);
        }
      }
      const object = plane(width, height, entry.material);
      object.renderOrder = 2;
      return object;
    },
    display(width, height, options) {
      const orient = options.orient ?? "wall";
      const canvas = canvasFor(width, height, orient);
      let text = options.text;
      let colour = options.colour;
      const paint = () => drawLabel(canvas, text, { ...options, colour });
      paint();
      const texture = configure(new THREE.CanvasTexture(canvas));
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, premultipliedAlpha: true });
      extras.push(texture);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
      mesh.renderOrder = 2;
      if (!fontsReady) redrawers.add(() => (paint(), (texture.needsUpdate = true)));
      return {
        mesh,
        set(next, nextColour) {
          if (next === text && (nextColour ?? colour) === colour) return;
          text = next;
          colour = nextColour ?? colour;
          paint();
          texture.needsUpdate = true;
        },
      };
    },
    icon(name, size, colour) {
      const key = `icon:${name}:${size}:${colour}`;
      let entry = labels.get(key);
      if (!entry) {
        const canvas = canvasFor(size, size, "wall");
        const ctx = canvas.getContext("2d")!;
        const u = canvas.height;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.strokeStyle = ctx.fillStyle = colour;
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.lineWidth = u * 0.17;
        ctx.beginPath();
        if (name === "ok") {
          ctx.moveTo(-0.3 * u, 0.02 * u);
          ctx.lineTo(-0.1 * u, 0.24 * u);
          ctx.lineTo(0.32 * u, -0.22 * u);
          ctx.stroke();
        } else if (name === "wrong") {
          ctx.moveTo(-0.24 * u, -0.24 * u);
          ctx.lineTo(0.24 * u, 0.24 * u);
          ctx.moveTo(0.24 * u, -0.24 * u);
          ctx.lineTo(-0.24 * u, 0.24 * u);
          ctx.stroke();
        } else if (name === "stuck") {
          ctx.moveTo(0, -0.3 * u);
          ctx.lineTo(0, 0.06 * u);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0.28 * u, 0.09 * u, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.arc(0, 0, 0.17 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        const texture = configure(new THREE.CanvasTexture(canvas));
        const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, premultipliedAlpha: true });
        entry = { texture, material };
        labels.set(key, entry);
        shared.add(texture);
        shared.add(material);
      }
      const object = plane(size, size, entry.material);
      object.renderOrder = 2;
      return object;
    },
    lamp(radius) {
      if (!haloTexture) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext("2d")!;
        const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, "rgba(255,255,255,0.85)");
        gradient.addColorStop(0.35, "rgba(255,255,255,0.4)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        haloTexture = new THREE.CanvasTexture(canvas);
        haloTexture.colorSpace = THREE.SRGBColorSpace;
        shared.add(haloTexture);
      }
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 20, 12),
        new THREE.MeshStandardMaterial({ color: "#2b3347", roughness: 0.25, metalness: 0.05, emissive: new THREE.Color("#000"), emissiveIntensity: 0 }),
      );
      lens.castShadow = true;
      lens.scale.z = 0.7;
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: haloTexture, color: "#ffffff", transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }),
      );
      halo.scale.setScalar(radius * 5);
      halo.renderOrder = 5;
      halo.visible = false;
      lens.add(halo);
      lens.userData.halo = halo;
      return lens;
    },
    setLamp(lamp, color, on) {
      const surface = lamp.material as THREE.MeshStandardMaterial;
      const halo = lamp.userData.halo as THREE.Sprite | undefined;
      const base = new THREE.Color(color);
      surface.color.copy(on ? base : base.clone().lerp(OFF, 0.74));
      surface.emissive.copy(base);
      surface.emissiveIntensity = on ? 1.15 : 0;
      if (halo) {
        halo.visible = on;
        (halo.material as THREE.SpriteMaterial).color.copy(base);
      }
    },
    blob(width, depth, opacity = 0.35) {
      if (!blobTexture) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext("2d")!;
        const gradient = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
        gradient.addColorStop(0, "rgba(40,52,80,1)");
        gradient.addColorStop(0.55, "rgba(40,52,80,0.55)");
        gradient.addColorStop(1, "rgba(40,52,80,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        blobTexture = new THREE.CanvasTexture(canvas);
        blobTexture.colorSpace = THREE.SRGBColorSpace;
        shared.add(blobTexture);
      }
      const object = new THREE.Mesh(
        new THREE.PlaneGeometry(width, depth),
        new THREE.MeshBasicMaterial({ map: blobTexture, transparent: true, opacity, depthWrite: false }),
      );
      object.rotation.x = -Math.PI / 2;
      object.renderOrder = 1;
      return object;
    },
    floorTexture() {
      if (floorTile) return floorTile;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ebe4d8";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#e4dccd";
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillRect(128, 128, 128, 128);
      ctx.strokeStyle = "rgba(160,140,110,0.35)";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, 253, 253);
      floorTile = new THREE.CanvasTexture(canvas);
      floorTile.colorSpace = THREE.SRGBColorSpace;
      floorTile.wrapS = floorTile.wrapT = THREE.RepeatWrapping;
      floorTile.anisotropy = anisotropy;
      floorTile.repeat.set(30, 3);
      shared.add(floorTile);
      return floorTile;
    },
    share(item) {
      shared.add(item);
      return item;
    },
    discard(object) {
      if (!object) return;
      object.removeFromParent();
      object.traverse((child) => {
        const item = child as THREE.Mesh;
        if (item.geometry && !shared.has(item.geometry)) item.geometry.dispose();
        const surfaces = Array.isArray(item.material) ? item.material : item.material ? [item.material] : [];
        for (const surface of surfaces) {
          if (shared.has(surface)) continue;
          for (const value of Object.values(surface)) if (value instanceof THREE.Texture && !shared.has(value)) value.dispose();
          surface.dispose();
        }
      });
    },
    dispose() {
      disposed = true;
      waiting.delete(onFonts);
      redrawers.clear();
      shared.forEach((item) => item.dispose());
      shared.clear();
      extras.forEach((texture) => texture.dispose());
      geometries.clear();
      labels.clear();
    },
  };
  return art;
}
