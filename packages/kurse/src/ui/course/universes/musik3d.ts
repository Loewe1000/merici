import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createStage, reducedMotion, type Stage } from "./stage3d";
import { buildNutrotto } from "../gardenAssets/nutrotto";
import { CHEER_DURATION, cheerPose } from "../nutrottoCheer";
import type { NutrottoRig } from "../NutrottoAnimation";
import type { Figur } from "../../../course/figur";

/**
 * Die Murmel-Spieluhr (Bühne der Musikwerkstatt) in 3D.
 *
 * Von links nach rechts (x), Tonhöhe = Spalte: Ein Programmrad (Walze) mit Stiften liegt oben. Jeder Stift steht für eine
 * Note: Die Walze dreht sich um eine Umdrehung je Stück, der Stift einer Note kommt an der Leseleiste vorbei und löst
 * eine Murmel aus. Die Murmel rollt über eine kurze Rinne, fällt und trifft zum Zeitpunkt der Note den Klangstab
 * (Farbe je Tonhöhe) oder die Trommel. Danach rollt sie in der Sammelrinne zum Lift, fährt hinauf, rollt oben zurück und
 * verschwindet im Rohr zum Magazin.
 *
 * Zeit: Die Ansicht legt jeden Treffer vorab fest (`einsaetze`, absolute Zeit des Klangs in ms). Der Flug der Murmel
 * beginnt `FLUG_MS` früher; die Ansicht verschiebt den Klang um dieselbe Zeit (LEAD), damit Murmel und Ton zusammenfallen.
 * Mit reduzierter Bewegung fliegen keine Murmeln: Klangstäbe leuchten nur beim Treffer, die Walze springt.
 *
 * Einheiten: x nach rechts, y nach oben, z zum Betrachter. Alle Murmeln laufen in einer Ebene (z = ZC bis ZT).
 */

/** Dauer vom Auslösen der Murmel bis zum Treffer (ms). */
export const FLUG_MS = 700;

export type SpalteArt = "ton" | "gross" | "klein";
export interface Spalte {
  key: string;
  art: SpalteArt;
  pitch: number;
  /** Beschriftung am Sockel */
  name: string;
}
export interface Einsatz {
  /** Absolute Zeit des Treffers (performance.now) in ms */
  at: number;
  key: string;
  vel: number;
}
export interface Stift {
  start: number;
  key: string;
}
/** Haltung der Figur: wartet, kurbelt (Wiedergabe läuft), jubelt (Erfolg), huch (eine Stelle passt nicht). */
export type MusikPose = "ruhe" | "schlag" | "jubel" | "huch";

export interface Maschine {
  planen(spalten: Spalte[], beats: number): void;
  stifte(list: Stift[]): void;
  /** Stellung der Walze in Schlägen (die Walze eilt der Wiedergabe um den Flug voraus). */
  stellung(beats: number, sofort?: boolean): void;
  einsaetze(list: Einsatz[]): void;
  leeren(): void;
  leuchten(key: string | null): void;
  dunkel(dunkel: boolean): void;
  figur(figur: Figur): void;
  pose(pose: MusikPose): void;
  beiLayout(rufen: () => void): () => void;
  dispose(): void;
}

// ---- Maße ---------------------------------------------------------------------------------------------------------
const BASE_H = 1.0;
const BAR_TOP = 2.0;
const ZC = 1.7; // Ebene der Murmeln über den Stäben
const ZT = 2.6; // Sammelrinne, Lift, obere Rinne
const R_M = 0.23; // Murmel
const TROUGH_Y = BASE_H + R_M + 0.06;
const DRUM_Y = 4.2;
const DRUM_R = 0.8;
const RAIL_HI = 4.8;
const P1_Y = 3.65;
const TOP_Y = 5.5;
const PLATFORM_Y = 3.05;
const SPEED = 7; // Rollgeschwindigkeit in der Rinne (Einheiten je Sekunde)
const POOL = 30;
const FIG_W = 3.9; // Platz links für die Figur
const FIG_H = 4.1;

export const TON_FARBEN = ["#e8795a", "#f2a93b", "#f2dc5d", "#6ec3ee", "#46b99a", "#5a86d6", "#c98ab8"];
const FARBE_GROSS = "#8b7aa8";
const FARBE_KLEIN = "#d9a35e";
export const farbeVon = (key: string) =>
  key === "d1" ? FARBE_GROSS : key === "d0" ? FARBE_KLEIN : TON_FARBEN[Number(key.slice(1)) % 7];

type Kind = "lin" | "in" | "fall" | "arc";
interface Seg {
  t0: number;
  t1: number;
  a: THREE.Vector3;
  b: THREE.Vector3;
  kind: Kind;
  h: number;
  s0: number;
  s1: number;
}
interface Murmel {
  segs: Seg[];
  start: number;
  end: number;
  color: THREE.Color;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function erzeugeMaschine(element: HTMLElement, dunkel: boolean): Maschine | null {
  const stage: Stage | null = createStage(element, {
    background: dunkel ? "#241c30" : "#fbeee2",
    view: V(0, 0.5, 1),
    shadows: false,
    rotate: "none",
  });
  if (!stage) return null;
  const { scene, renderer } = stage;
  stage.controls.enableZoom = false;
  stage.controls.enablePan = false;
  stage.controls.enableRotate = false;
  stage.controls.enabled = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();
  // Das Standardlicht der Bühne ist hell und kühl; hier wärmer und weicher.
  for (const child of scene.children) {
    if (child instanceof THREE.HemisphereLight) {
      child.intensity = 0.75;
      child.color.set("#fff4e6");
      child.groundColor.set("#c9a98a");
    }
    if (child instanceof THREE.DirectionalLight) {
      child.intensity = 1.1;
      child.color.set("#fff0dc");
    }
  }

  const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  const wood = std("#dcb98c", { roughness: 0.7 });
  const woodDark = std("#b98d62", { roughness: 0.7 });
  const woodLight = std("#f1d6a8", { roughness: 0.75 });
  const panel = std("#f7dcc2", { roughness: 0.9 });
  const brass = std("#e8c777", { metalness: 0.8, roughness: 0.28 });
  const brassDark = std("#b99349", { metalness: 0.8, roughness: 0.35 });
  const felt = std("#a9684f", { roughness: 0.95 });
  const skin = std("#f7eddc", { roughness: 0.5 });

  const root = new THREE.Group();
  scene.add(root);
  let built = new THREE.Group();
  root.add(built);

  const rbox = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const put = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // ---- veränderlicher Zustand -------------------------------------------------------------------------------------
  let spalten: Spalte[] = [];
  let beats = 8;
  const pos = new Map<string, { x: number; w: number; top: number }>();
  const bars = new Map<string, { mesh: THREE.Object3D; mat: THREE.MeshStandardMaterial; base: THREE.Vector3; hit: number; lit: boolean; halo?: THREE.Sprite }>();
  let drum: THREE.Group | null = null;
  let pinsA: THREE.InstancedMesh | null = null;
  let pinsB: THREE.InstancedMesh | null = null;
  let pinData: { x: number; phi: number; color: THREE.Color; born: number }[] = [];
  let winkel = 0; // angezeigte Stellung der Walze in Schlägen
  let ziel = 0;
  let marbles: Murmel[] = [];
  let marbleMesh: THREE.InstancedMesh | null = null;
  let cups: THREE.InstancedMesh | null = null;
  let lift = { x: 0 };
  let pipe = { x: 0 };
  let axleX = 0;
  let crankLocal = V(0, 0, 0.5);
  let figRig: NutrottoRig | null = null;
  let figLook: Figur = "nutrotto";
  let figPose: MusikPose = "ruhe";
  let poseSince = 0;
  let frage: THREE.Sprite | null = null;
  let partikel: THREE.InstancedMesh | null = null;
  const parts: { p: THREE.Vector3; v: THREE.Vector3; born: number; life: number; color: THREE.Color }[] = [];
  let trail: THREE.InstancedMesh | null = null;
  let liftPhase = 0;
  let lastTick = 0;
  let loopId = 0;
  let compiled = false;
  const listeners = new Set<() => void>();
  const tmp = new THREE.Object3D();
  const quat = new THREE.Quaternion();
  const colorTmp = new THREE.Color();
  const gold = new THREE.Color("#ffcf5a");

  function layout() {
    pos.clear();
    const tones = spalten.filter((s) => s.art === "ton");
    const drums = spalten.filter((s) => s.art !== "ton");
    const sw = tones.length ? Math.min(1.5, Math.max(0.62, 9.6 / tones.length)) : 0;
    let x = 0;
    for (const s of tones) {
      pos.set(s.key, { x: x + sw / 2, w: sw, top: BAR_TOP });
      x += sw;
    }
    if (tones.length && drums.length) x += 0.5;
    for (const s of drums) {
      pos.set(s.key, { x: x + 1.5, w: 3, top: BAR_TOP });
      x += 3;
    }
    const total = Math.max(x, 4);
    const shift = -total / 2;
    for (const p of pos.values()) p.x += shift;
    return { total };
  }

  const labelTexture = (text: string, color: string, kompakt = false) => {
    const c = document.createElement("canvas");
    c.width = kompakt ? 128 : 192;
    c.height = kompakt || text.length > 3 ? 96 : 200;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff7e8";
    g.beginPath();
    g.roundRect?.(6, 6, 180, c.height - 12, 22);
    if (!g.roundRect) g.rect(6, 6, 180, c.height - 12);
    g.fill();
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (kompakt) {
      // Schmale Bühne: nur der Name, so groß wie möglich; die Farbe zeigt ein Streifen unten
      g.fillStyle = color;
      g.fillRect(16, 82, 96, 7);
      g.fillStyle = "#3a2a1c";
      g.textBaseline = "alphabetic";
      g.font = `800 ${text.length > 3 ? 36 : 66}px ui-monospace, Menlo, Consolas, monospace`;
      g.fillText(text, 64, text.length > 3 ? 56 : 72);
    } else {
      // Schilder (Töne und Trommeln): nur der Name, so groß wie das Schild erlaubt; die Farbe zeigt ein Streifen unten.
      g.fillStyle = color;
      g.beginPath();
      g.roundRect?.(30, c.height - 20, 132, 14, 7);
      if (!g.roundRect) g.rect(30, c.height - 20, 132, 14);
      g.fill();
      g.fillStyle = "#3a2a1c";
      g.font = `800 ${text.length > 3 ? 66 : 200}px DM Sans Variable, system-ui, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (text.length > 3) g.fillText(text, 96, 38);
      else {
        // Töne: sehr große, leicht schmale Schrift, damit zwei Zeichen in das Schild passen
        g.save();
        g.translate(96, 88);
        g.scale(0.84, 1);
        g.fillText(text, 0, 0);
        g.restore();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  function bauen() {
    root.remove(built);
    disposeGroup(built);
    built = new THREE.Group();
    root.add(built);
    bars.clear();
    marbles = [];
    const { total } = layout();
    const tones = spalten.filter((s) => s.art === "ton");
    const half = total / 2;
    const drumLen = total + 0.7;
    const xMin = -drumLen / 2;
    const axleEnd = xMin - 0.5;
    const panelL = axleEnd - FIG_W - 0.2;
    lift.x = half + 1.5;
    pipe.x = -half + 1.7;
    const panelR = lift.x + 0.95;
    const pw = panelR - panelL;
    const pcx = (panelL + panelR) / 2;
    axleX = axleEnd;

    // Rückwand mit Rahmen, Sockel
    put(built, rbox(pw + 0.3, TOP_Y + 1.35, 0.3, 0.12), woodDark, pcx, (TOP_Y + 1.35) / 2, -1.2);
    put(built, rbox(pw, TOP_Y + 1.1, 0.2, 0.1), panel, pcx, (TOP_Y + 1.1) / 2 + 0.1, -1.0);
    put(built, rbox(pw + 0.3, BASE_H, 4.6, 0.12), wood, pcx, BASE_H / 2, 1.1);
    put(built, rbox(pw + 0.5, 0.12, 4.8, 0.05), woodLight, pcx, BASE_H + 0.0, 1.1);
    // Schmale Bühne (Handy): Namensschilder größer, damit die Namen mindestens etwa 13 px groß sind
    const kompakt = element.clientWidth < 520;
    const toneP = tones.map((t) => t.pitch);
    const pitchMin = toneP.length ? Math.min(...toneP) : 0;
    const pitchMax = toneP.length ? Math.max(...toneP) : 1;
    // Stabbett: wie ein Glockenspiel auf schräger Ablage zur Kamera hin gekippt, damit die Länge der Stäbe im Bild zu sehen ist
    const TILT = 0.76;
    const bett = new THREE.Group();
    bett.position.set(0, BAR_TOP - 0.12, ZC);
    bett.rotation.x = TILT;
    built.add(bett);
    const lenOf = (pitch: number) => 2.5 - 1.5 * ((pitch - pitchMin) / Math.max(1, pitchMax - pitchMin));
    if (tones.length) {
      const first = tones[0], last = tones[tones.length - 1];
      const bx0 = pos.get(first.key)!.x, bx1 = pos.get(last.key)!.x;
      // Auflageschnüre (Filz) an den Knotenpunkten: sie laufen zusammen wie beim echten Instrument (Trapez)
      for (const sg of [-1, 1]) {
        const A = V(bx0 - 0.5, -0.19, sg * 0.224 * lenOf(first.pitch));
        const B = V(bx1 + 0.5, -0.19, sg * 0.224 * lenOf(last.pitch));
        const d = B.clone().sub(A);
        const rail = put(bett, new THREE.CylinderGeometry(0.07, 0.07, d.length(), 10), felt, (A.x + B.x) / 2, A.y, (A.z + B.z) / 2);
        rail.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
      }
      // Seitenbretter und Beine
      for (const sx of [-1, 1]) {
        const x = sx * (total / 2 + 0.3);
        put(bett, rbox(0.2, 0.2, 3.1, 0.05), woodDark, x, -0.32, 0);
        for (const z of [-1.4, 1.4]) {
          const yb = BAR_TOP - 0.12 + (-0.32) * Math.cos(TILT) - z * Math.sin(TILT);
          const zb = ZC + (-0.32) * Math.sin(TILT) + z * Math.cos(TILT);
          put(built, rbox(0.2, yb - BASE_H, 0.2, 0.04), woodDark, x, (yb + BASE_H) / 2, zb);
        }
      }
    }
    // Klangstäbe und Trommeln
    for (const s of spalten) {
      const p = pos.get(s.key)!;
      const color = farbeVon(s.key);
      const g = new THREE.Group();
      if (s.art === "ton") {
        g.position.set(p.x, 0, 0);
        bett.add(g);
      } else {
        g.position.set(p.x, 0, ZC);
        built.add(g);
        const h = s.art === "gross" ? 1.05 : 0.5;
        if (s.art === "gross") put(built, rbox(1.5, BAR_TOP - h - BASE_H, 1.2, 0.06), woodDark, p.x, (BAR_TOP - h + BASE_H) / 2, ZC);
        else {
          // Kleine Trommel auf einem schlanken Ständer: Stange und Fuß
          put(built, new THREE.CylinderGeometry(0.06, 0.06, BAR_TOP - h - BASE_H, 12), woodDark, p.x, (BAR_TOP - h + BASE_H) / 2, ZC);
          put(built, new THREE.CylinderGeometry(0.32, 0.36, 0.06, 20), woodDark, p.x, BASE_H + 0.03, ZC);
        }
      }
      const mat = std(color, { roughness: 0.28, metalness: 0.35, emissive: "#000000" });
      let mesh: THREE.Object3D;
      if (s.art === "ton") {
        // Xylofon: tiefe Töne sind lange, hohe Töne kurze Stäbe
        const len = lenOf(s.pitch);
        mesh = put(g, rbox(p.w * 0.62, 0.3, len, 0.1), mat, 0, 0, 0);
        for (const sg of [-1, 1]) put(g, new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), brass, 0, 0.15, sg * 0.224 * len);
        put(g, rbox(p.w * 0.62 - 0.12, 0.03, len - 0.16, 0.02), std("#ffffff", { transparent: true, opacity: 0.2, roughness: 0.2 }), 0, 0.155, 0);
      } else {
        // Große und kleine Trommel: gleiche Bauart (Zarge, Fell, Spannreifen oben und unten), nur Größe und Farbe verschieden.
        const gross = s.art === "gross";
        const r = gross ? 0.86 : 0.42;
        const dh = gross ? 1.05 : 0.5;
        const body = std(gross ? "#5b3f8f" : "#9a80cc", { metalness: 0.3, roughness: 0.4, emissive: "#000000" });
        mesh = put(g, new THREE.CylinderGeometry(r, r, dh, 32), body, 0, BAR_TOP - dh / 2, 0);
        const top = put(g, new THREE.CylinderGeometry(r - 0.04, r - 0.04, 0.05, 32), skin, 0, BAR_TOP - 0.02, 0);
        top.userData.skin = true;
        put(g, new THREE.TorusGeometry(r - 0.02, 0.035, 8, 32), brass, 0, BAR_TOP, 0).rotation.x = Math.PI / 2;
        put(g, new THREE.TorusGeometry(r - 0.02, 0.03, 8, 32), brass, 0, BAR_TOP - dh + 0.02, 0).rotation.x = Math.PI / 2;
        for (let k = 0; k < (gross ? 8 : 5); k++) {
          const ang = (k / (gross ? 8 : 5)) * Math.PI * 2;
          put(g, new THREE.CylinderGeometry(0.018, 0.018, dh - 0.04, 6), brass, Math.sin(ang) * (r + 0.005), BAR_TOP - dh / 2, Math.cos(ang) * (r + 0.005));
        }
        mesh.userData.glow = body;
        mesh.userData.skinMesh = top;
      }
      const matUsed = (mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
      let halo: THREE.Sprite | undefined;
      if (s.art === "ton") {
        // Leuchtfleck über dem Stab: leuchtet beim Treffer kräftig auf und klingt ab
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const g2 = c.getContext("2d")!;
        const grad = g2.createRadialGradient(64, 64, 4, 64, 64, 62);
        grad.addColorStop(0, "rgba(255,236,150,1)");
        grad.addColorStop(0.45, "rgba(255,200,70,0.55)");
        grad.addColorStop(1, "rgba(255,200,70,0)");
        g2.fillStyle = grad;
        g2.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, opacity: 0 }));
        halo.scale.set(p.w * 2.2 + 0.6, p.w * 2.2 + 0.6, 1);
        halo.position.set(p.x, BAR_TOP + 0.35, ZC + 0.15);
        halo.renderOrder = 9;
        built.add(halo);
      }
      bars.set(s.key, { mesh: g, mat: matUsed, base: g.position.clone(), hit: -1e9, lit: false, halo });
      // Namensschild am Sockel
      const label = new THREE.Mesh(
        kompakt
          ? new THREE.PlaneGeometry(Math.min(p.w * (s.art === "ton" ? 1.28 : 0.98), 1.95), Math.min(p.w * (s.art === "ton" ? 1.28 : 0.98), 1.95) * 0.75)
          : new THREE.PlaneGeometry(Math.min(p.w * 0.98, s.art === "ton" ? 1.5 : 2.3), Math.min(p.w * 0.98, s.art === "ton" ? 1.5 : 2.3) / (s.art === "ton" ? 0.96 : 2)),
        new THREE.MeshBasicMaterial({ map: labelTexture(s.name, color, kompakt), transparent: true }),
      );
      label.position.set(p.x, kompakt ? 0.72 : BASE_H * 0.28, kompakt ? 3.56 : 3.75);
      label.scale.set(1, 1, 1);
      if (s.art === "ton") built.add(label);
      else {
        // Trommelschild: direkt über der Trommel (nicht an der Bühnenkante), vor dem Murmelweg.
        const gr = s.art === "gross";
        label.geometry.dispose();
        label.geometry = new THREE.PlaneGeometry(gr ? 3 : 2.7, gr ? 1.5 : 1.35);
        label.position.set(p.x, BAR_TOP + (gr ? 1.45 : 1.2), ZC + 0.9);
        built.add(label);
      }
    }

    // Sammelrinne
    const gutLen = lift.x - pipe.x + 0.8;
    put(built, rbox(gutLen, 0.1, 0.6, 0.04), brassDark, (pipe.x + lift.x) / 2, BASE_H + 0.1, ZT);
    for (const dz of [-0.3, 0.3]) put(built, rbox(gutLen, 0.14, 0.05, 0.02), brass, (pipe.x + lift.x) / 2, BASE_H + 0.2, ZT + dz);

    // Lift
    const lx = lift.x;
    put(built, rbox(0.8, TOP_Y - BASE_H + 0.5, 0.12, 0.05), woodDark, lx, (TOP_Y + BASE_H) / 2 + 0.1, ZT - 0.42);
    for (const dz of [-0.33, 0.33]) put(built, new THREE.CylinderGeometry(0.04, 0.04, TOP_Y - BASE_H + 0.45, 8), brass, lx, (TOP_Y + BASE_H) / 2 + 0.1, ZT + dz);
    cups = new THREE.InstancedMesh(rbox(0.46, 0.14, 0.46, 0.05), brass, 9);
    built.add(cups);
    // obere Rinne und Rohr
    const topLen = lift.x - pipe.x + 0.6;
    const top = put(built, rbox(topLen, 0.1, 0.6, 0.04), brassDark, (pipe.x + lift.x) / 2, TOP_Y + 0.12, ZT);
    top.rotation.z = 0.02;
    for (const dz of [-0.3, 0.3]) put(built, rbox(topLen, 0.14, 0.05, 0.02), brass, (pipe.x + lift.x) / 2, TOP_Y + 0.22, ZT + dz).rotation.z = 0.02;
    const tube = put(built, new THREE.CylinderGeometry(0.3, 0.3, 1.6, 20), brass, pipe.x - 0.1, TOP_Y + 0.42, ZT - 0.6);
    tube.rotation.x = Math.PI / 2;

    // Walze (Programmrad)
    drum = new THREE.Group();
    drum.position.set(0, DRUM_Y, 0);
    built.add(drum);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(DRUM_R, DRUM_R, drumLen - 0.3, 48), woodLight);
    body.rotation.z = Math.PI / 2;
    drum.add(body);
    // helle Ringe und Rillen, die sich mitdrehen, damit die Drehung sichtbar bleibt
    for (let i = 0; i <= 12; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(DRUM_R + 0.004, 0.012, 6, 64), woodDark);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = xMin + 0.15 + (i / 12) * (drumLen - 0.3);
      drum.add(ring);
    }
    for (const sx of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(DRUM_R + 0.06, DRUM_R + 0.06, 0.16, 48), brass);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = sx * (drumLen / 2 - 0.08);
      drum.add(cap);
    }
    const axleLen = drumLen / 2 - axleEnd;
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, axleLen, 12), brassDark);
    axle.rotation.z = Math.PI / 2;
    axle.position.x = (axleEnd + drumLen / 2) / 2;
    drum.add(axle);
    // Walzenlager an der Rückwand
    for (const sx of [-1, 1]) put(built, rbox(0.28, DRUM_Y - 0.5, 0.3, 0.05), woodDark, sx * (drumLen / 2 + 0.05), (DRUM_Y + 0.5) / 2 + 0.2, -0.6);
    put(built, rbox(0.34, 0.34, 0.5, 0.06), brassDark, xMin - 0.1, DRUM_Y, -0.55);
    // Leseleiste: hier lösen die Stifte aus
    put(built, new THREE.CylinderGeometry(0.03, 0.03, drumLen, 8), brass, 0, DRUM_Y + 0.02, DRUM_R + 0.45).rotation.z = Math.PI / 2;
    // Schienen, Rinnen und Trichter
    const railHi = put(built, new THREE.CylinderGeometry(0.05, 0.05, total + 0.4, 8), brass, 0, RAIL_HI, ZC);
    railHi.rotation.z = Math.PI / 2;
    const railLo = put(built, new THREE.CylinderGeometry(0.05, 0.05, total + 0.4, 8), brass, 0, P1_Y - 0.12, ZC);
    railLo.rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) {
      for (const y of [RAIL_HI, P1_Y - 0.12]) put(built, new THREE.CylinderGeometry(0.035, 0.035, ZC + 1.2, 6), brassDark, sx * (half + 0.2), y, (ZC - 1.2) / 2).rotation.x = Math.PI / 2;
    }
    for (const s of spalten) {
      const p = pos.get(s.key)!;
      const a = V(p.x - 0.5, RAIL_HI - 0.3, ZC);
      const b = V(p.x, P1_Y, ZC);
      const len = a.distanceTo(b);
      const chute = put(built, rbox(len + 0.2, 0.06, 0.34, 0.025), brass, (a.x + b.x) / 2, (a.y + b.y) / 2 - 0.05, ZC);
      chute.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      const funnel = put(built, new THREE.ConeGeometry(0.24, 0.34, 18, 1, true), brassDark, a.x, a.y + 0.28, ZC);
      funnel.rotation.x = Math.PI;
      (funnel.material as THREE.Material).side = THREE.DoubleSide;
    }
    // Podest für die Figur
    const px = axleEnd - FIG_W / 2 + 0.3;
    put(built, rbox(FIG_W + 0.2, 0.2, 2.2, 0.06), wood, px, PLATFORM_Y - 0.1, 0.5);
    for (const dx of [-FIG_W / 2 + 0.3, FIG_W / 2 - 0.1]) put(built, rbox(0.2, PLATFORM_Y - BASE_H, 0.2, 0.04), woodDark, px + dx, (PLATFORM_Y + BASE_H) / 2 - 0.2, 1.3);

    // Kurbel an der Walzenachse (dreht mit der Walze) und die echte Figur daneben
    crankLocal = V(axleEnd, 0, 0.55);
    put(drum, rbox(0.14, 0.14, 0.62, 0.04), brassDark, axleEnd, 0, 0.27);
    const grip = put(drum, new THREE.CylinderGeometry(0.1, 0.1, 0.4, 12), std("#8a5a3a", { roughness: 0.6 }), axleEnd, 0, 0.55);
    grip.rotation.z = Math.PI / 2;
    buildFigure();

    // Partikel (Töne, die beim Treffer aufspringen) und Leuchtspur der Murmeln
    partikel = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 48);
    partikel.frustumCulled = false;
    partikel.count = 0;
    built.add(partikel);
    trail = new THREE.InstancedMesh(new THREE.SphereGeometry(R_M, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35 }), POOL * 3);
    trail.frustumCulled = false;
    trail.count = 0;
    built.add(trail);
    parts.length = 0;

    // Murmeln
    marbleMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(R_M, 20, 14),
      new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.08, metalness: 0.15, clearcoat: 1, envMapIntensity: 1.2 }),
      POOL,
    );
    marbleMesh.frustumCulled = false;
    for (let i = 0; i < POOL; i++) {
      tmp.position.set(0, -50, 0);
      tmp.scale.setScalar(0);
      tmp.updateMatrix();
      marbleMesh.setMatrixAt(i, tmp.matrix);
      marbleMesh.setColorAt(i, colorTmp.set("#ffffff"));
    }
    built.add(marbleMesh);
    marbles = [];

    // Stifte
    rebuildPins([]);
    fit(panelL, panelR);
    updateCups();
    if (!compiled) {
      // Die Programme der Bühne übersetzt der Browser im Hintergrund; bis dahin bleibt die Maschine unsichtbar.
      compiled = true;
      root.visible = true;
      const done = () => {
        root.visible = true;
        renderNow();
      };
      const pending = renderer.compileAsync(scene, stage!.camera);
      root.visible = false;
      pending.then(done, done);
    } else renderNow();
  }

  function fit(panelL: number, panelR: number) {
    const box = new THREE.Box3(V(panelL - 0.1, element.clientWidth < 520 ? -0.6 : -0.5, -1.2), V(panelR + 0.1, TOP_Y + 1.25, element.clientWidth < 520 ? 4.4 : 4.1));
    stage!.fit(box, V(0, 0.5, 1), 0.05);
    listeners.forEach((l) => l());
  }

  // ---- Stifte -----------------------------------------------------------------------------------------------------
  function rebuildPins(list: Stift[], animate = false) {
    if (drum) {
      for (const m of [pinsA, pinsB]) {
        if (m) {
          drum.remove(m);
          m.geometry.dispose();
        }
      }
    }
    if (!drum) return;
    const old = pinData;
    const now = performance.now();
    pinData = list
      .filter((s) => pos.has(s.key))
      .map((s) => {
        const already = old.find((o) => o.x === pos.get(s.key)!.x && Math.abs(o.phi - s.start) < 1e-6);
        return {
          x: pos.get(s.key)!.x,
          phi: s.start,
          color: new THREE.Color(farbeVon(s.key)),
          born: already ? already.born : animate && !reducedMotion() ? now : -1e9,
        };
      });
    const n = Math.max(1, pinData.length);
    pinsA = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.3, 10), brass, n);
    pinsB = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), std("#ffffff", { roughness: 0.3, metalness: 0.1 }), n);
    for (const m of [pinsA, pinsB]) {
      m.frustumCulled = false;
      drum.add(m);
    }
    updatePins(now);
  }
  function updatePins(now: number) {
    if (!pinsA || !pinsB) return;
    const alpha = (Math.PI * 2) / Math.max(1, beats);
    const n = pinData.length;
    pinsA.count = pinsB.count = n;
    pinData.forEach((p, i) => {
      const age = (now - p.born) / 320;
      const s = age >= 1 ? 1 : Math.max(0, age);
      const grow = s >= 1 ? 1 : 1 - (1 - s) ** 3;
      const phi = p.phi * alpha;
      const dir = V(0, Math.sin(phi), Math.cos(phi));
      quat.setFromUnitVectors(V(0, 1, 0), dir);
      tmp.quaternion.copy(quat);
      tmp.scale.setScalar(Math.max(0.0001, grow));
      tmp.position.set(p.x, dir.y * (DRUM_R + 0.13 * grow), dir.z * (DRUM_R + 0.13 * grow));
      tmp.updateMatrix();
      pinsA!.setMatrixAt(i, tmp.matrix);
      tmp.position.set(p.x, dir.y * (DRUM_R + 0.3 * grow), dir.z * (DRUM_R + 0.3 * grow));
      tmp.updateMatrix();
      pinsB!.setMatrixAt(i, tmp.matrix);
      pinsB!.setColorAt(i, p.color);
    });
    pinsA.instanceMatrix.needsUpdate = true;
    pinsB.instanceMatrix.needsUpdate = true;
    if (pinsB.instanceColor) pinsB.instanceColor.needsUpdate = true;
  }
  const pinsGrowing = (now: number) => pinData.some((p) => now - p.born < 340);

  // ---- Murmeln ----------------------------------------------------------------------------------------------------
  function ease(kind: Kind, u: number) {
    if (kind === "in") return u * u;
    if (kind === "fall") return u * (0.3 + 0.7 * u);
    return u;
  }
  function track(e: Einsatz): Murmel | null {
    const p = pos.get(e.key);
    if (!p) return null;
    const T = e.at;
    const t0 = T - FLUG_MS;
    const P0 = V(p.x - 0.5, RAIL_HI - 0.3, ZC);
    const P1 = V(p.x, P1_Y + 0.1, ZC);
    const tone = e.key.startsWith("t");
    const P2 = V(p.x, BAR_TOP + (tone ? 0.17 : R_M), ZC + (tone ? 0.2 : 0));
    const P3 = V(p.x + 0.1, TROUGH_Y, ZT);
    const sc = 0.9 + 0.05 * e.vel;
    const segs: Seg[] = [];
    const add = (a: number, b: number, from: THREE.Vector3, to: THREE.Vector3, kind: Kind, s0 = sc, s1 = sc, h = 0) =>
      segs.push({ t0: a, t1: b, a: from, b: to, kind, h, s0, s1 });
    add(t0, t0 + FLUG_MS * 0.1, P0, P0, "lin", 0, sc);
    add(t0 + FLUG_MS * 0.1, t0 + FLUG_MS * 0.45, P0, P1, "in");
    add(t0 + FLUG_MS * 0.45, T, P1, P2, "fall");
    const t3 = T + 520;
    add(T, t3, P2, P3, "arc", sc, sc, 0.38);
    const tr = (lift.x - P3.x) / SPEED * 1000;
    const L1 = V(lift.x, TROUGH_Y, ZT);
    add(t3, t3 + tr, P3, L1, "lin");
    const t4 = t3 + tr + 1250;
    const L2 = V(lift.x, TOP_Y + 0.3, ZT);
    add(t3 + tr, t4, L1, L2, "lin");
    const tt = (lift.x - pipe.x) / SPEED * 1000;
    const L3 = V(pipe.x, TOP_Y + 0.22, ZT);
    add(t4, t4 + tt, L2, L3, "lin");
    const L4 = V(pipe.x, TOP_Y + 0.42, ZT - 0.75);
    add(t4 + tt, t4 + tt + 260, L3, L4, "lin", sc, 0);
    return { segs, start: t0, end: t4 + tt + 260, color: new THREE.Color(farbeVon(e.key)) };
  }
  function schedule(list: Einsatz[]) {
    if (reducedMotion() || !marbleMesh) return;
    const now = performance.now();
    for (const e of list) {
      const m = track(e);
      if (!m) continue;
      // frei: nicht mehr aktiv; sonst die älteste Murmel übernehmen
      let slot = marbles.findIndex((x) => x.end < now);
      if (slot < 0 && marbles.length < POOL) slot = marbles.length;
      if (slot < 0) {
        let best = 0;
        marbles.forEach((x, i) => {
          if (x.end < marbles[best].end) best = i;
        });
        slot = best;
      }
      marbles[slot] = m;
    }
    kick();
  }
  function sample(m: Murmel, now: number, out: THREE.Vector3) {
    if (now < m.start || now >= m.end) return -1;
    for (const s of m.segs) {
      if (now >= s.t0 && now < s.t1) {
        const u = (now - s.t0) / Math.max(1, s.t1 - s.t0);
        const k = ease(s.kind, u);
        out.lerpVectors(s.a, s.b, k);
        if (s.kind === "arc") out.y += s.h * 4 * u * (1 - u);
        return s.s0 + (s.s1 - s.s0) * u;
      }
    }
    return -1;
  }
  function updateMarbles(now: number) {
    if (!marbleMesh) return false;
    let any = false;
    const p = V(0, 0, 0);
    for (let i = 0; i < POOL; i++) {
      const m = marbles[i];
      const s = m ? sample(m, now, p) : -1;
      if (s < 0) {
        tmp.position.set(0, -50, 0);
        tmp.scale.setScalar(0.0001);
      } else {
        any = true;
        tmp.position.copy(p);
        tmp.scale.setScalar(Math.max(0.0001, s));
        marbleMesh.setColorAt(i, m.color);
      }
      tmp.quaternion.identity();
      tmp.updateMatrix();
      marbleMesh.setMatrixAt(i, tmp.matrix);
    }
    marbleMesh.instanceMatrix.needsUpdate = true;
    if (marbleMesh.instanceColor) marbleMesh.instanceColor.needsUpdate = true;
    if (trail) {
      let k = 0;
      for (let i = 0; i < POOL; i++) {
        const m = marbles[i];
        if (!m) continue;
        [45, 90, 135].forEach((back, j) => {
          const s = sample(m, now - back, p);
          if (s <= 0 || p.y < -10) return;
          tmp.position.copy(p);
          tmp.quaternion.identity();
          tmp.scale.setScalar(s * (0.72 - j * 0.2));
          tmp.updateMatrix();
          trail!.setMatrixAt(k, tmp.matrix);
          trail!.setColorAt(k, m.color);
          k++;
        });
      }
      trail.count = k;
      trail.instanceMatrix.needsUpdate = true;
      if (trail.instanceColor) trail.instanceColor.needsUpdate = true;
    }
    return any;
  }
  function updateCups() {
    if (!cups) return;
    const span = TOP_Y - BASE_H + 0.3;
    const n = cups.count;
    for (let i = 0; i < n; i++) {
      const f = (i / n + liftPhase) % 1;
      tmp.position.set(lift.x, BASE_H + 0.15 + f * span, ZT);
      tmp.quaternion.identity();
      tmp.scale.setScalar(1);
      tmp.updateMatrix();
      cups.setMatrixAt(i, tmp.matrix);
    }
    cups.instanceMatrix.needsUpdate = true;
  }

  // ---- Figur, Partikel ---------------------------------------------------------------------------------------------
  const FIG_SCALE = 3.4;
  function buildFigure() {
    const rig = buildNutrotto(undefined, figLook);
    rig.group.scale.setScalar(FIG_SCALE);
    rig.group.position.set(axleX - 0.85, PLATFORM_Y, 0.5);
    rig.group.rotation.y = Math.PI;
    built.add(rig.group);
    figRig = rig;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff7dc";
    g.strokeStyle = "#e0b84a";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#7a5200";
    g.font = "800 84px DM Sans Variable, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("?", 64, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    frage = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    frage.scale.set(1.4, 1.4, 1);
    frage.position.set(axleX - 2.2, PLATFORM_Y + 3.0, 0.9);
    frage.renderOrder = 10;
    built.add(frage);
    poseFigure(performance.now());
  }
  const DOWN = V(0, -1, 0);
  function poseFigure(now: number) {
    const rig = figRig;
    if (!rig || !drum) return;
    const reduced = reducedMotion();
    const t = (now - poseSince) / 1000;
    const jubel = figPose === "jubel";
    let cp = jubel ? cheerPose(t, reduced) : null;
    // Solange der Erfolg zu sehen ist, bleiben die Arme oben (kleines Wippen); mit reduzierter Bewegung ruhig oben
    if (cp && (reduced || t >= CHEER_DURATION)) {
      const w = reduced ? 0 : Math.sin(t * 5);
      cp = { ...cp, armUp: 2.75 * (0.88 + 0.08 * w), armOut: 0.7, lift: reduced ? 0 : 0.012 * (1 + w), drop: 0 };
    }
    rig.group.position.y = PLATFORM_Y + (cp ? cp.lift * FIG_SCALE : 0);
    const breathe = reduced ? 0 : Math.sin(now / 1000 * 2.2) * 0.012;
    rig.body.position.set(0, 0.38 - (cp?.drop ?? 0), 0);
    rig.body.scale.set(1, 1 + breathe, 1);
    rig.body.rotation.set(cp?.pitch ?? 0, 0, 0);
    const nod = figPose === "schlag" && !reduced ? Math.sin(now / 1000 * 7) * 0.05 : 0;
    rig.head.rotation.set((cp?.headPitch ?? 0) + nod + (figPose === "huch" ? 0.06 : 0), 0, (cp?.headRoll ?? 0) + (figPose === "huch" ? -0.3 : 0));
    rig.group.updateMatrixWorld(true);
    drum.updateMatrixWorld(true);
    rig.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      if (cp) {
        // Arme klar nach oben und leicht nach außen (von vorn gut zu sehen), Stärke wie beim Jubel der Garten-Figur
        const joy = Math.min(1, cp.armUp / 2.75);
        const dir = V(side * 0.55 * joy, -1 + 2 * joy, 0.05 * joy).normalize();
        arm.quaternion.setFromUnitVectors(DOWN, dir);
        rig.elbows[i].rotation.x = 0.08 + cp.elbow;
      } else if (i === 0) {
        // die Pfote zur Maschine hält die Kurbel
        const handle = drum!.localToWorld(crankLocal.clone());
        const local = rig.body.worldToLocal(handle);
        const dir = local.sub(arm.position);
        arm.quaternion.setFromUnitVectors(DOWN, dir.normalize());
        rig.elbows[i].rotation.x = 0;
      } else {
        arm.rotation.set(0, 0, side * 0.23);
        rig.elbows[i].rotation.x = 0.08;
      }
    });
    rig.tail.forEach(({ joint, x, y }, i) => {
      joint.rotation.x = x + (cp?.tailLift ?? 0);
      joint.rotation.y = y + (cp ? cp.tailWag * (i ? 0.35 : 1) : reduced ? 0 : Math.sin(now / 1000 * 1.7 - i * 0.7) * 0.08);
    });
    rig.group.updateMatrixWorld(true);
    rig.tailSkin?.update();
    rig.armSkins?.forEach((skin) => skin.update());
    if (frage) frage.visible = figPose === "huch";
    if (jubel && !reduced && t < CHEER_DURATION && Math.floor(t * 8) !== Math.floor(((now - 16 - poseSince) / 1000) * 8))
      emit(V(axleX - 1.0 + (Math.random() - 0.5) * 1.6, PLATFORM_Y + 2.7, 0.9), colorTmp.set(TON_FARBEN[Math.floor(Math.random() * 7)]).clone(), 2, 2.2);
  }
  function emit(at: THREE.Vector3, color: THREE.Color, n: number, speed: number) {
    if (reducedMotion()) return;
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      if (parts.length >= 48) parts.shift();
      parts.push({
        p: at.clone(),
        v: V((Math.random() - 0.5) * speed, speed * (0.7 + Math.random() * 0.6), (Math.random() - 0.3) * speed * 0.4),
        born: now,
        life: 650 + Math.random() * 350,
        color,
      });
    }
    kick();
  }
  function updateParts(now: number, dt: number) {
    if (!partikel) return false;
    for (let i = parts.length - 1; i >= 0; i--) if (now - parts[i].born > parts[i].life) parts.splice(i, 1);
    partikel.count = parts.length;
    parts.forEach((q, i) => {
      q.p.addScaledVector(q.v, dt);
      q.v.y -= 5 * dt;
      const k = 1 - (now - q.born) / q.life;
      tmp.position.copy(q.p);
      tmp.quaternion.setFromAxisAngle(V(0, 0, 1), (now - q.born) / 180);
      tmp.scale.setScalar(Math.max(0.05, k) * 1.3);
      tmp.updateMatrix();
      partikel!.setMatrixAt(i, tmp.matrix);
      partikel!.setColorAt(i, q.color);
    });
    partikel.instanceMatrix.needsUpdate = true;
    if (partikel.instanceColor) partikel.instanceColor.needsUpdate = true;
    return parts.length > 0;
  }

  // ---- Bühnenschleife ---------------------------------------------------------------------------------------------
  function updateBars(now: number) {
    let swinging = false;
    for (const b of bars.values()) {
      const age = (now - b.hit) / 1000;
      const decay = Math.exp(-age * 7);
      const swing = !reducedMotion() && age < 0.7 ? Math.sin(age * 46) * decay : 0;
      if (age < 0.7) swinging = true;
      b.mesh.position.y = b.base.y - 0.09 * Math.max(0, swing) - (b.lit && !reducedMotion() ? 0.04 : 0);
      b.mesh.rotation.x = swing * 0.06;
      b.mat.emissive.copy(gold).multiplyScalar(b.lit ? 1.1 : 0);
      b.mat.emissiveIntensity = 1;
      if (b.halo) (b.halo.material as THREE.SpriteMaterial).opacity = b.lit ? 0.95 : Math.max(0, 0.9 - age * 1.6);
    }
    return swinging;
  }
  function renderNow() {
    const now = performance.now();
    drum && (drum.rotation.x = (winkel * Math.PI * 2) / Math.max(1, beats));
    updatePins(now);
    updateBars(now);
    updateMarbles(now);
    poseFigure(now);
    stage!.render();
  }
  function tick() {
    loopId = 0;
    const now = performance.now();
    const dt = Math.min(0.1, lastTick ? (now - lastTick) / 1000 : 0.016);
    lastTick = now;
    let more = false;
    if (Math.abs(ziel - winkel) > 0.002) {
      winkel += (ziel - winkel) * Math.min(1, dt * 14);
      if (Math.abs(ziel - winkel) <= 0.002) winkel = ziel;
      more = true;
    }
    if (drum) drum.rotation.x = (winkel * Math.PI * 2) / Math.max(1, beats);
    const marblesActive = updateMarbles(now);
    if (marblesActive) {
      liftPhase = (liftPhase + dt * 0.35) % 1;
      updateCups();
    }
    const growing = pinsGrowing(now);
    updatePins(now);
    const swinging = updateBars(now);
    const flying = updateParts(now, dt);
    poseFigure(now);
    const figMoving = !reducedMotion() && (figPose === "schlag" || figPose === "huch" || figPose === "jubel");
    stage!.render();
    if (more || marblesActive || growing || swinging || flying || figMoving) {
      loopId = requestAnimationFrame(tick);
    } else lastTick = 0;
  }
  function kick() {
    if (!loopId) loopId = requestAnimationFrame(tick);
  }

  // ---- Schnittstelle ----------------------------------------------------------------------------------------------
  let planKey = "";
  const observer = new ResizeObserver(() => listeners.forEach((l) => l()));
  observer.observe(element);

  return {
    planen(neu, schlaege) {
      const key = neu.map((s) => s.key).join(",") + "|" + schlaege;
      if (key === planKey) return;
      planKey = key;
      spalten = neu;
      beats = schlaege;
      bauen();
    },
    stifte(list) {
      rebuildPins(list, true);
      kick();
      renderNow();
    },
    stellung(schlaege, sofort) {
      ziel = schlaege;
      if (sofort || reducedMotion()) {
        winkel = schlaege;
        renderNow();
      } else kick();
    },
    einsaetze(list) {
      schedule(list);
    },
    leeren() {
      marbles = [];
      for (const b of bars.values()) b.lit = false;
      renderNow();
    },
    leuchten(key) {
      let changed = false;
      for (const [k, b] of bars) {
        const on = k === key;
        if (b.lit !== on) {
          b.lit = on;
          changed = true;
          if (on) {
            b.hit = performance.now();
            const pp = pos.get(k);
            if (pp) emit(V(pp.x, BAR_TOP + 0.25, ZC), new THREE.Color(farbeVon(k)), 5, 2.4);
          }
        }
      }
      if (changed) {
        kick();
        renderNow();
      }
    },
    dunkel(is) {
      (scene.background as THREE.Color).set(is ? "#241c30" : "#fbeee2");
      scene.environmentIntensity = is ? 0.35 : 0.55;
      renderNow();
    },
    figur(f) {
      if (f === figLook) return;
      figLook = f;
      if (figRig) {
        figRig.group.removeFromParent();
        frage?.removeFromParent();
        buildFigure();
        renderNow();
      }
    },
    pose(p) {
      if (p === figPose) return;
      figPose = p;
      poseSince = performance.now();
      poseFigure(poseSince);
      kick();
      renderNow();
    },
    beiLayout(rufen) {
      listeners.add(rufen);
      return () => void listeners.delete(rufen);
    },
    dispose() {
      cancelAnimationFrame(loopId);
      observer.disconnect();
      listeners.clear();
      env.dispose();
      stage.dispose();
    },
  };
}

export const FIGUR_MASSE = { breite: FIG_W, hoehe: FIG_H };

function disposeGroup(group: THREE.Object3D) {
  group.traverse((child) => {
    const m = child as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      const map = (mat as THREE.MeshBasicMaterial).map;
      if (map) map.dispose();
    }
  });
}
