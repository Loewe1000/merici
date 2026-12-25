// Umgebung, Licht und gemeinsamer Materialsatz für die 3D-Szenen, Baustein B0.
// 1. Selbst gemalte Umgebungskarte (Canvas, PMREMGenerator), einmal je Renderer: Metall bekommt Glanzlichter und Kontur ohne zusätzliche Lichtquelle.
// 2. Empfehlung für das Licht: HemisphereLight statt AmbientLight (Himmel hell, Boden dunkel), dazu die bisherige DirectionalLight, kein Schatten.
// 3. Materialsatz je Bausatz (also je Bühne): jede Farbe nur einmal, alle Texturen zur Laufzeit auf Canvas gemalt (keine Dateien, keine CDNs).
// Wird nur von den Szenen und der Testseite geladen (Chunk mit three.js).
import {
  BackSide, BoxGeometry, CanvasTexture, Color, FrontSide, HemisphereLight, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoColorSpace,
  PMREMGenerator, RepeatWrapping, Scene, SRGBColorSpace, type Texture, type WebGLRenderer, type WebGLRenderTarget,
} from "three";
import type { Bausatz } from "./bausatz";
import type { Buehne } from "./buehne";

// ---------------------------------------------------------------------------------------------------------------------------------------
// Umgebung
// ---------------------------------------------------------------------------------------------------------------------------------------

export interface UmgebungOpt {
  /** Stärke der Umgebungsreflexion in der Realansicht (Standard 0,5) */
  staerke?: number;
  /** Stärke im Schema (heller Grund, damit helle Flächen nicht überstrahlen; Standard 0,25) */
  schemaStaerke?: number;
}
export interface Umgebung {
  /** Realansicht (false) oder Schema (true): setzt `scene.environmentIntensity` */
  setSchema(schema: boolean): void;
  dispose(): void;
}

/**
 * Kleine Lichtszene für die Spiegelungen: grauer Raum mit zwei langen Deckenleuchten, Fenster und dunklem Boden. Die Leuchten sind viel heller als Weiß,
 * dadurch bekommen Metall, Lack und Glas scharfe Glanzlichter mit weichem Verlauf statt einer grauen Tönung.
 */
function umgebungsSzene(): { szene: Scene; frei: () => void } {
  const szene = new Scene(), geo = new BoxGeometry(1, 1, 1), mats: MeshBasicMaterial[] = [];
  const kasten = (r: number, g: number, b: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, innen = false) => {
    const mat = new MeshBasicMaterial({ side: innen ? BackSide : FrontSide });
    mat.color.setRGB(r, g, b); // Werte über 1: leuchtend
    mats.push(mat);
    const m = new Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); szene.add(m);
  };
  kasten(0.3, 0.33, 0.37, 12, 7, 12, 0, 1.4, 0, true);
  kasten(0.06, 0.06, 0.07, 11.9, 0.1, 11.9, 0, -2, 0);
  kasten(0.62, 0.65, 0.7, 11.9, 0.1, 11.9, 0, 4.8, 0);
  for (const z of [-2.2, 2.2]) kasten(11, 10.6, 9.8, 7, 0.1, 0.7, 0, 4.6, z);
  kasten(4.2, 4.9, 6, 0.1, 2.4, 5, -5.9, 1.8, 0.8); // Fenster links
  kasten(1.6, 1.6, 1.7, 0.1, 1.2, 2, 5.9, 1.9, 1.5); // schwacher Gegenschein rechts
  kasten(0.1, 0.1, 0.12, 5, 1.8, 0.6, 1, -0.9, -5.4); // Schrank
  return { szene, frei: () => { geo.dispose(); for (const x of mats) x.dispose(); } };
}

const UMGEBUNGEN = new WeakMap<WebGLRenderer, { rt: WebGLRenderTarget; tex: Texture; buehnen: number }>();

/**
 * Setzt `scene.environment` auf eine gemalte Umgebung (einmal je Renderer berechnet) und gibt sie mit der Bühne wieder frei.
 * Beispiel: `const u = umgebung(buehne); u.setSchema(modus === "schema");`
 * Kosten: einmalig einige ms, etwa 100 KB Grafikspeicher, je Fragment eine Texturabfrage.
 */
export function umgebung(buehne: Pick<Buehne, "scene" | "renderer" | "beiEntsorgen">, opt: UmgebungOpt = {}): Umgebung {
  const { scene, renderer } = buehne;
  let eintrag = UMGEBUNGEN.get(renderer);
  if (!eintrag) {
    const { szene, frei } = umgebungsSzene();
    const pmrem = new PMREMGenerator(renderer);
    const rt = pmrem.fromScene(szene, 0.03, 0.1, 30);
    pmrem.dispose();
    frei();
    eintrag = { rt, tex: rt.texture, buehnen: 0 };
    UMGEBUNGEN.set(renderer, eintrag);
  }
  eintrag.buehnen++;
  const { rt } = eintrag;
  scene.environment = rt.texture;
  const real = opt.staerke ?? 0.5, schema = opt.schemaStaerke ?? 0.25;
  scene.environmentIntensity = real;
  let weg = false;
  const dispose = () => {
    if (weg) return;
    weg = true;
    if (scene.environment === rt.texture) scene.environment = null;
    const e = UMGEBUNGEN.get(renderer);
    if (e && --e.buehnen <= 0) { e.rt.dispose(); UMGEBUNGEN.delete(renderer); }
  };
  buehne.beiEntsorgen(dispose);
  return { setSchema(s) { scene.environmentIntensity = s ? schema : real; }, dispose };
}

/**
 * Empfohlenes Licht: HemisphereLight statt AmbientLight (Himmel kühl hell, Boden dunkel), zusammen mit der bisherigen DirectionalLight der Szene.
 * Die Szenen ersetzen ihr `new AmbientLight(0xffffff, 0.75)` durch `scene.add(hemisphaerenlicht())`. Kein Schatten.
 */
export function hemisphaerenlicht(opt: { himmel?: number; boden?: number; staerke?: number } = {}): HemisphereLight {
  return new HemisphereLight(opt.himmel ?? 0xdce6f5, opt.boden ?? 0x242830, opt.staerke ?? 0.8);
}

/**
 * Feine Unregelmäßigkeit der Oberfläche (Glanz und etwas Helligkeit), aus der Lage im Bauteil berechnet: braucht keine Textur und keine UVs.
 * Nimmt glatten Flächen das Künstliche. `groesse`: Maß der Flecken in m, `rau`: Schwankung der Rauheit, `ton`: Schwankung der Helligkeit
 */
export function koernung<T extends MeshStandardMaterial>(mat: T, opt: { groesse?: number; rau?: number; ton?: number } = {}): T {
  const gr = (1 / (opt.groesse ?? 0.012)).toFixed(3), rau = (opt.rau ?? 0.14).toFixed(3), ton = (opt.ton ?? 0.05).toFixed(3);
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vKorn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKorn = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vKorn;
float kornH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float kornN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(kornH(i), kornH(i + vec3(1,0,0)), f.x), mix(kornH(i + vec3(0,1,0)), kornH(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(kornH(i + vec3(0,0,1)), kornH(i + vec3(1,0,1)), f.x), mix(kornH(i + vec3(0,1,1)), kornH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
float korn = kornN(vKorn * ${gr}) * 0.65 + kornN(vKorn * ${gr} * 3.7) * 0.35 - 0.5;
roughnessFactor = clamp(roughnessFactor + korn * ${rau} * 2.0, 0.04, 1.0);
diffuseColor.rgb *= 1.0 + korn * ${ton} * 2.0;`);
  };
  mat.customProgramCacheKey = () => `korn:${gr}:${rau}:${ton}`;
  return mat;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Materialsatz
// ---------------------------------------------------------------------------------------------------------------------------------------

export type IsolierFarbe = "rot" | "blau" | "schwarz" | "gelb" | "gruen";
const ISOLIER: Record<IsolierFarbe, number> = { rot: 0xc4271f, blau: 0x1f4fb4, schwarz: 0x17181b, gelb: 0xd2a919, gruen: 0x2c8a48 };
/** Farbwert einer Isolierfarbe (rot Plus, blau oder schwarz Minus, grün Erde) */
export const isolierfarbe = (f: IsolierFarbe): number => ISOLIER[f];

/** Kleiner, fester Zufallsgenerator: gleiche Texturen bei jedem Aufbau */
export function zufall(start: number) {
  let s = start >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export interface TexturOpt { farbe: boolean; mipmaps?: boolean; wiederholen?: boolean }

export interface MaterialSatz {
  /** Kupferlackdraht: Farbtextur und Bump (Drahtrillen, acht Drähte je Kachel). UVs in Metern, siehe `drehkoerper(…, { kachel })` */
  kupfer: MeshStandardMaterial;
  /** blankes Kupfer: Stäbe, Schienen, dicke Drähte (ohne Wicklungsmuster) */
  kupferBlank: MeshStandardMaterial;
  kunststoffSchwarz: MeshStandardMaterial;
  kunststoffGrau: MeshStandardMaterial;
  /** Aluminium gebürstet (Bump mit feinen Streifen) */
  alu: MeshStandardMaterial;
  messing: MeshStandardMaterial;
  /** Glas: durchsichtig mit Reflexion der Umgebung; Randaufhellung (Fresnel) folgt im Baustein Glas */
  glas: MeshStandardMaterial;
  /** verchromter, polierter Stahl: Stativstangen, Schrauben, Kugeln */
  chrom: MeshStandardMaterial;
  /** grauer Hammerschlaglack auf Guss: Stativfüße, Schraubstöcke */
  guss: MeshStandardMaterial;
  gummi: MeshStandardMaterial;
  holz: MeshStandardMaterial;
  /** lackiertes Blech in einer Farbe (je Farbe ein Material) */
  blech(farbe: number): MeshStandardMaterial;
  /** Isolierkunststoff in einer Farbe (je Farbe ein Material, z. B. `isolierfarbe("rot")`) */
  isolierung(farbe: number): MeshStandardMaterial;
  /** Textur aus einer Zeichenfläche (Canvas): Farbraum, Filter und Wiederholung gesetzt */
  canvasTextur(c: HTMLCanvasElement, opt: TexturOpt): CanvasTexture;
  /** Material für den Kontaktschatten (schwarz mit Alphaverlauf) */
  schattenMaterial(tex: Texture, staerke: number): MeshBasicMaterial;
}

const SAETZE = new WeakMap<Bausatz, MaterialSatz>();

/** Der Materialsatz dieses Bausatzes: Jede Eigenschaft entsteht erst beim ersten Zugriff und nur einmal (höchstens 14 verschiedene Materialien je Szene) */
export function materialSatz(bs: Bausatz): MaterialSatz {
  let s = SAETZE.get(bs);
  if (s) return s;
  const canvasTextur = (c: HTMLCanvasElement, opt: TexturOpt): CanvasTexture => {
    const t = new CanvasTexture(c);
    t.colorSpace = opt.farbe ? SRGBColorSpace : NoColorSpace;
    const mip = opt.mipmaps !== false;
    t.generateMipmaps = mip;
    t.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter;
    t.magFilter = LinearFilter;
    if (opt.wiederholen) { t.wrapS = t.wrapT = RepeatWrapping; }
    t.anisotropy = 4;
    return t;
  };

  /** Kupferlack: Kachel 64 × 128, acht Drähte (je 16 Zeilen), jede Zeile ein runder Draht mit Glanzstreifen, einzelne dunkler */
  const kupferTexturen = () => {
    const farbe = bs.textur("kupfer:farbe", () => {
      const c = document.createElement("canvas"); c.width = 64; c.height = 128;
      const g = c.getContext("2d")!, z = zufall(7);
      for (let d = 0; d < 8; d++) {
        const dunkel = z() < 0.22 ? 0.78 : 0.92 + z() * 0.1;
        const y0 = d * 16;
        const v = g.createLinearGradient(0, y0, 0, y0 + 16);
        const k = (f: number) => `rgb(${Math.round(214 * f * dunkel)},${Math.round(116 * f * dunkel)},${Math.round(58 * f * dunkel)})`;
        v.addColorStop(0, k(0.36)); v.addColorStop(0.28, k(0.9)); v.addColorStop(0.42, k(1.12)); v.addColorStop(0.62, k(0.82)); v.addColorStop(1, k(0.3));
        g.fillStyle = v; g.fillRect(0, y0, 64, 16);
        // feine Lackunruhe entlang des Drahts
        g.fillStyle = "rgba(255,230,200,0.06)";
        for (let i = 0; i < 4; i++) g.fillRect(Math.floor(z() * 56), y0 + 4 + Math.floor(z() * 5), 3 + Math.floor(z() * 8), 2);
      }
      return canvasTextur(c, { farbe: true, wiederholen: true });
    });
    const bump = bs.textur("kupfer:bump", () => {
      const c = document.createElement("canvas"); c.width = 64; c.height = 128;
      const g = c.getContext("2d")!;
      for (let d = 0; d < 8; d++) {
        const y0 = d * 16;
        const v = g.createLinearGradient(0, y0, 0, y0 + 16);
        v.addColorStop(0, "#000"); v.addColorStop(0.5, "#fff"); v.addColorStop(1, "#000");
        g.fillStyle = v; g.fillRect(0, y0, 64, 16);
      }
      return canvasTextur(c, { farbe: false, wiederholen: true });
    });
    return { farbe, bump };
  };

  const alu = (): MeshStandardMaterial => bs.material("alu", () => {
    const bump = bs.textur("alu:bump", () => {
      const c = document.createElement("canvas"); c.width = 128; c.height = 128;
      const g = c.getContext("2d")!, z = zufall(11);
      g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 420; i++) { const y = z() * 128, l = 20 + z() * 90, x = z() * 128, a = 0.12 + z() * 0.2; g.fillStyle = z() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(x, y, l, 1); g.fillRect(x - 128, y, l, 1); }
      return canvasTextur(c, { farbe: false, wiederholen: true });
    });
    return koernung(new MeshStandardMaterial({ color: 0xc3c8cf, metalness: 1, roughness: 0.34, bumpMap: bs.leicht ? null : bump, bumpScale: 0.6 }), { rau: 0.08, ton: 0.03 });
  });

  s = {
    get kupfer() {
      return bs.material("kupfer", () => {
        const t = kupferTexturen();
        // Wicklungsmaterialien teilen eine Deckkraft: wer die Spulen ausblendet, setzt hier opacity und transparent
        return new MeshStandardMaterial({ color: 0xffffff, map: t.farbe, metalness: 0.8, roughness: 0.36, bumpMap: bs.leicht ? null : t.bump, bumpScale: 1.4 });
      });
    },
    get kupferBlank() { return bs.material("kupfer:blank", () => koernung(new MeshStandardMaterial({ color: 0xcb7a4e, metalness: 1, roughness: 0.3 }), { rau: 0.12 })); },
    get kunststoffSchwarz() { return bs.material("kunststoff:schwarz", () => koernung(new MeshStandardMaterial({ color: 0x1b1c20, metalness: 0, roughness: 0.5 }))); },
    get kunststoffGrau() { return bs.material("kunststoff:grau", () => koernung(new MeshStandardMaterial({ color: 0x8a8f98, metalness: 0, roughness: 0.55 }))); },
    get alu() { return alu(); },
    get messing() { return bs.material("messing", () => koernung(new MeshStandardMaterial({ color: 0xd3a94f, metalness: 1, roughness: 0.27 }), { rau: 0.1 })); },
    get glas() {
      return bs.material("glas", () => new MeshStandardMaterial({ color: 0xdfeeff, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.4 }));
    },
    get chrom() { return bs.material("chrom", () => koernung(new MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.14 }), { rau: 0.05, ton: 0.02 })); },
    get guss() { return bs.material("guss", () => koernung(new MeshStandardMaterial({ color: 0x4c545f, metalness: 0.35, roughness: 0.46 }), { groesse: 0.003, rau: 0.2, ton: 0.12 })); },
    get gummi() { return bs.material("gummi", () => koernung(new MeshStandardMaterial({ color: 0x1b1b1d, metalness: 0, roughness: 0.88 }))); },
    get holz() {
      return bs.material("holz", () => {
        const map = bs.textur("holz:farbe", () => {
          const c = document.createElement("canvas"); c.width = 128; c.height = 128;
          const g = c.getContext("2d")!, z = zufall(23);
          g.fillStyle = "#a9794a"; g.fillRect(0, 0, 128, 128);
          for (let i = 0; i < 46; i++) { const y = z() * 128; g.fillStyle = `rgba(${60 + z() * 40},${34 + z() * 20},18,${0.12 + z() * 0.22})`; g.fillRect(0, y, 128, 1 + z() * 2.2); }
          return canvasTextur(c, { farbe: true, wiederholen: true });
        });
        return new MeshStandardMaterial({ color: 0xffffff, map, metalness: 0, roughness: 0.75 });
      });
    },
    blech(farbe: number) { return bs.material(`blech:${farbe}`, () => koernung(new MeshStandardMaterial({ color: new Color(farbe), metalness: 0.15, roughness: 0.42 }), { groesse: 0.006, rau: 0.12, ton: 0.04 })); },
    isolierung(farbe: number) { return bs.material(`isolierung:${farbe}`, () => koernung(new MeshStandardMaterial({ color: new Color(farbe), metalness: 0, roughness: 0.42 }), { ton: 0.03 })); },
    canvasTextur,
    schattenMaterial(tex: Texture, staerke: number) {
      return new MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: staerke, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    },
  };
  SAETZE.set(bs, s);
  return s;
}
