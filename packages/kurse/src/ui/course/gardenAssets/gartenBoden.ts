/**
 * Boden des Gartens in einem Netz: Wiese mit gerundeten Ufern, Böschungen, Wegplatten, Felsplatten und die Erdwände der
 * höheren Ebenen. Die Wiese liegt etwas unter den Platten, das Wasser noch tiefer: So hebt sich jedes Feld einzeln ab.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Bau, FARBE, type V3 } from "../welt";
import { FEIN, RAND, feldZufall, rauschen, uferVon, type Karte, type Ufer } from "./gartenFeld";
import { slab } from "./kit";

/** Oberkante der Wiese und des Wassers (Meter über der Ebene); die Platten enden bei 0,153 (kit.ts: GROUND) */
export const WIESE = 0.108;
export const WASSER = 0.036;
const PLATTE = 0.153;

const DUNKEL = new THREE.Color(FARBE.grasDunkel),
  MITTE = new THREE.Color(FARBE.gras),
  HELL = new THREE.Color(FARBE.grasHell),
  RAND_GRAS = new THREE.Color("#6a9f45"),
  LEHM = new THREE.Color("#c39a66"),
  NASS = new THREE.Color("#7d6242");

/** Farbe der Wiese an einer Stelle: weiche Flecken aus drei Grüntönen */
export function grasFarbe(x: number, z: number, ziel: THREE.Color) {
  const gross = rauschen(x * 0.42 + 3, z * 0.42 + 11),
    klein = rauschen(x * 1.7 + 50, z * 1.7);
  const w = gross * 0.75 + klein * 0.25;
  return w < 0.5 ? ziel.copy(DUNKEL).lerp(MITTE, w * 2) : ziel.copy(MITTE).lerp(HELL, (w - 0.5) * 2);
}

/** Sammelt Dreiecke mit Farbe je Ecke. */
export class Flaeche {
  private orte: number[] = [];
  private normalen: number[] = [];
  private farben: number[] = [];
  ecke(p: readonly number[], n: readonly number[], c: THREE.Color) {
    this.orte.push(p[0], p[1], p[2]);
    this.normalen.push(n[0], n[1], n[2]);
    this.farben.push(c.r, c.g, c.b);
  }
  /** Viereck a, b, c, d gegen den Uhrzeigersinn von außen gesehen */
  viereck(p: readonly V3[], n: readonly V3[] | V3, c: readonly THREE.Color[]) {
    const norm = (i: number) => (typeof n[0] === "number" ? (n as V3) : (n as readonly V3[])[i]);
    for (const i of [0, 1, 2, 0, 2, 3]) this.ecke(p[i], norm(i), c[i]);
  }
  geometrie() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.orte, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normalen, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.farben, 3));
    return g;
  }
}

const OBEN: V3 = [0, 1, 0];
type Ort = [number, number];

/** Wiese einer Ebene mit Ausschnitten für das Wasser, dazu die Böschung entlang der Uferlinie */
function wieseBauen(f: Flaeche, karte: Karte, stufe: number, h: number, ufer: Ufer, mitte: Ort) {
  const y = h + WIESE;
  const farbe = (x: number, z: number) => {
    const c = grasFarbe(x - mitte[0], z - mitte[1], new THREE.Color());
    // Am Ufer und rund um die Platten ist das Gras dichter und dunkler.
    if (ufer.gibtWasser) c.lerp(RAND_GRAS, 0.6 * (1 - THREE.MathUtils.smoothstep(ufer.wert(x, z), 0, 0.22)));
    const fx = Math.round(x),
      fz = Math.round(z);
    const t = karte.zeichen(fx, fz);
    if (t && t !== "~") c.lerp(RAND_GRAS, 0.65);
    return c;
  };
  const punkt = ([x, z]: Ort) => {
    f.ecke([x - mitte[0], y, z - mitte[1]], OBEN, farbe(x, z));
  };
  const boeschung = (a: Ort, b: Ort) => {
    // Vier Reihen: Graskante, Überhang, Lehm, nasser Fuß unter der Wasserlinie
    const reihen: [number, number, THREE.Color, number][] = [
      [0, y, RAND_GRAS, 0.8],
      [0.022, y - 0.022, RAND_GRAS, 0.45],
      [0.03, y - 0.03, LEHM, 0.25],
      [0.075, h + WASSER - 0.05, NASS, 0.45],
    ];
    const lage = (p: Ort, [aus, hoehe]: (typeof reihen)[number]): V3 => {
      const [dx, dz] = ufer.zumWasser(p[0], p[1]);
      return [p[0] - mitte[0] + dx * aus, hoehe, p[1] - mitte[1] + dz * aus];
    };
    const normale = (p: Ort, r: (typeof reihen)[number]): V3 => {
      const [dx, dz] = ufer.zumWasser(p[0], p[1]);
      const w = Math.sqrt(1 - r[3] * r[3]);
      return [dx * w, r[3], dz * w];
    };
    for (let i = 0; i + 1 < reihen.length; i++) {
      const [o, u] = [reihen[i], reihen[i + 1]];
      f.viereck([lage(a, u), lage(b, u), lage(b, o), lage(a, o)], [normale(a, u), normale(b, u), normale(b, o), normale(a, o)], [u[2], u[2], i === 1 ? LEHM : o[2], i === 1 ? LEHM : o[2]]);
    }
  };
  const stueck = (x: number, z: number, s: number) => {
    const e: Ort[] = [[x, z], [x, z + s], [x + s, z + s], [x + s, z]];
    if (!ufer.gibtWasser) return void [0, 1, 2, 0, 2, 3].forEach((i) => punkt(e[i]));
    const w = e.map(([a, b]) => ufer.wert(a, b));
    if (w.every((v) => v > 0)) return void [0, 1, 2, 0, 2, 3].forEach((i) => punkt(e[i]));
    if (w.every((v) => v <= 0)) return;
    // Uferlinie im Teilstück: Vieleck der Landseite und die Schnittstrecke
    const vieleck: Ort[] = [],
      schnitt: { p: Ort; hinaus: boolean }[] = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      if (w[i] > 0) vieleck.push(e[i]);
      if (w[i] > 0 !== w[j] > 0) {
        const t = w[i] / (w[i] - w[j]);
        const p: Ort = [e[i][0] + (e[j][0] - e[i][0]) * t, e[i][1] + (e[j][1] - e[i][1]) * t];
        vieleck.push(p);
        schnitt.push({ p, hinaus: w[i] > 0 });
      }
    }
    for (let i = 1; i + 1 < vieleck.length; i++) for (const p of [vieleck[0], vieleck[i], vieleck[i + 1]]) punkt(p);
    for (let i = 0; i < schnitt.length; i++) {
      const a = schnitt[i];
      if (!a.hinaus) continue;
      boeschung(schnitt[(i + 1) % schnitt.length].p, a.p);
    }
  };
  const rand = stufe === 0 ? RAND : 0;
  for (let z = -rand; z < karte.zeilen + rand; z++)
    for (let x = -rand; x < karte.spalten + rand; x++) {
      if (karte.innen(x, z) ? karte.stufe(x, z) !== stufe : stufe !== 0) continue;
      // Reine Wiese braucht weniger Dreiecke als ein Uferstück.
      let ruhig = true;
      for (let j = 0; j <= FEIN && ruhig; j += 2) for (let i = 0; i <= FEIN; i += 2) if (ufer.wert(x - 0.5 + i / FEIN, z - 0.5 + j / FEIN) < 0.24) ruhig = false;
      const n = ruhig ? 2 : FEIN;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) stueck(x - 0.5 + i / n, z - 0.5 + j / n, 1 / n);
    }
}

const RICHTUNGEN = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

/**
 * Erdwand unter einer Kante der höheren Ebene, mit wellig überhängendem Gras. Jede Stufe ist eine eigene Schicht mit
 * abgesetzter Fuge: Die Höhe lässt sich an der Wand abzählen.
 */
function wandBauen(f: Flaeche, b: Bau, mx: number, mz: number, dx: number, dz: number, unten: number, oben: number, basis: number, stufenhoehe: number, samen: number, gras: boolean) {
  const t = [dz, -dx];
  const ort = (s: number, y: number, aus = 0): V3 => [mx + t[0] * s + dx * aus, y, mz + t[1] * s + dz * aus];
  const n: V3 = [dx, 0, dz];
  const [ERDE, HELLE_ERDE, FUGE] = [new THREE.Color(FARBE.erde), new THREE.Color("#c99d6b"), new THREE.Color(FARBE.erdeDunkel)];
  const schichten: number[] = [];
  for (let y = oben; y > unten + 1e-4; ) {
    const naechste = Math.max(unten, basis + stufenhoehe * (Math.ceil((y - basis) / stufenhoehe - 1e-4) - 1));
    schichten.push(y, naechste);
    y = naechste;
  }
  for (let i = 0; i < schichten.length; i += 2) {
    const [o, u] = [schichten[i], schichten[i + 1]];
    const fuge = Math.min(0.035, (o - u) * 0.3);
    f.viereck([ort(-0.5, u + fuge), ort(0.5, u + fuge), ort(0.5, o), ort(-0.5, o)], n, [ERDE, ERDE, HELLE_ERDE, HELLE_ERDE]);
    f.viereck([ort(-0.5, u), ort(0.5, u), ort(0.5, u + fuge), ort(-0.5, u + fuge)], n, [FUGE, FUGE, FUGE, FUGE]);
    // eingebettete Steine
    for (let k = 0; k < 3; k++) {
      const z = (m: number) => feldZufall(samen + i * 0.31, k * 0.7 + 3, m);
      if (o - u < 0.2 || z(1) < 0.35) continue;
      const r = 0.035 + z(2) * 0.04;
      b.klumpen(r, k % 2 ? FARBE.stein : FARBE.steinDunkel, { p: ort(-0.36 + k * 0.32 + z(3) * 0.12, u + (o - u) * (0.25 + z(4) * 0.4)), s: [dx ? 0.5 : 1.3, 0.8, dz ? 0.5 : 1.3] });
    }
  }
  if (!gras) return;
  // Grasnarbe: Zungen, die über die Kante hängen
  const zahl = 8;
  const tief = (i: number) => 0.05 + 0.075 * feldZufall(samen * 1.7 + ((i + zahl) % zahl) * 0.37, 8.3) * (i % 2 ? 1 : 0.55);
  const HANG = new THREE.Color("#7fb553");
  for (let i = 0; i < zahl; i++) {
    const [a, c] = [-0.5 + i / zahl, -0.5 + (i + 1) / zahl];
    const [ta, tc] = [tief(i), tief(i + 1)];
    f.viereck([ort(a, oben - ta, 0.022), ort(c, oben - tc, 0.022), ort(c, oben + 0.004, 0.032), ort(a, oben + 0.004, 0.032)], n, [RAND_GRAS, RAND_GRAS, HANG, HANG]);
    f.viereck([ort(a, oben + 0.004, 0.032), ort(c, oben + 0.004, 0.032), ort(c, oben + 0.004, -0.05), ort(a, oben + 0.004, -0.05)], OBEN, [HANG, HANG, MITTE, MITTE]);
  }
}

/** Platten je Feld: Wege in zwei Sandtönen im Wechsel, Felsfelder grau; darunter ein dunklerer Sockel als Fuge. */
function plattenBauen(b: Bau, karte: Karte, mitte: Ort, hoehe: number, frei: (x: number, z: number) => boolean) {
  for (let z = 0; z < karte.zeilen; z++)
    for (let x = 0; x < karte.spalten; x++) {
      const t = karte.zeichen(x, z);
      if (t !== "." && t !== "#") continue;
      const y = karte.stufe(x, z) * hoehe,
        px = x - mitte[0],
        pz = z - mitte[1];
      const fels = t === "#",
        hell = (x + z) % 2 === 0;
      b.teil(slab(0.93, 0.93, 0.05, 0.1, 0.012, 3, 1), fels ? "#7f878c" : "#b98f57", { p: [px, y + WIESE - 0.008, pz], glatt: true });
      b.teil(slab(0.84, 0.84, 0.03, 0.09, 0.02, 3, 2), fels ? FARBE.stein : hell ? "#f3dfae" : "#e6c88a", { p: [px, y + PLATTE - 0.0293, pz], glatt: true });
      if (fels) continue;
      // Einschlüsse und kleine Halme am Rand, nie auf Feldern mit Gegenständen
      const zu = (n: number) => feldZufall(x, z, n);
      for (let k = 0; k < 3; k++) {
        if (zu(k) < 0.35) continue;
        const w = zu(k + 10) * 6.28,
          r = 0.22 + zu(k + 20) * 0.14;
        b.teil(new THREE.CircleGeometry(0.018 + zu(k + 30) * 0.02, 7).rotateX(-Math.PI / 2), hell ? "#dcc084" : "#cfac6a", { p: [px + Math.cos(w) * r, y + PLATTE + 0.0008, pz + Math.sin(w) * r], s: [1.3, 1, 0.9], glatt: true });
      }
      if (!frei(x, z) || zu(40) < 0.55) continue;
      const seite = Math.floor(zu(41) * 4),
        lang = (zu(42) - 0.5) * 0.6;
      const [hx, hz] = [[lang, -0.46], [0.46, lang], [lang, 0.46], [-0.46, lang]][seite];
      for (let k = 0; k < 4; k++) {
        const h = 0.05 + zu(k + 50) * 0.05;
        b.kegel(0.012, h, k % 2 ? FARBE.laubHell : FARBE.laub, { p: [px + hx + (zu(k + 60) - 0.5) * 0.07, y + WIESE + h / 2, pz + hz + (zu(k + 70) - 0.5) * 0.07], r: [(zu(k + 80) - 0.5) * 0.5, k, (zu(k + 90) - 0.5) * 0.5] }, 4);
      }
    }
}

/** Kleine Grasinseln neben höheren oder tieferen Ebenen (Mast, Seilpfosten): eigener Klotz bis zum Grund */
function streifenBauen(f: Flaeche, b: Bau, karte: Karte, mitte: Ort, hoehe: number) {
  for (const p of karte.streifen) {
    const [fx, fz] = [Math.round(p.x), Math.round(p.z)];
    const unter = karte.innen(fx, fz) ? karte.stufe(fx, fz) * hoehe : 0;
    if (p.level - unter < 1e-6) continue;
    const [x, z] = [p.x - mitte[0], p.z - mitte[1]];
    const [w, d] = [p.w, p.d];
    const oben = p.level + WIESE;
    const ERDE = new THREE.Color(FARBE.erde),
      TIEF = new THREE.Color(FARBE.erdeDunkel);
    for (const [dx, dz] of RICHTUNGEN) {
      const t = [dz, -dx],
        halb = dx ? d / 2 : w / 2,
        aus = dx ? w / 2 : d / 2;
      const ort = (s: number, y: number): V3 => [x + dx * aus + t[0] * s * halb, y, z + dz * aus + t[1] * s * halb];
      f.viereck([ort(-1, unter - 0.05), ort(1, unter - 0.05), ort(1, oben), ort(-1, oben)], [dx, 0, dz], [TIEF, TIEF, ERDE, ERDE]);
    }
    b.teil(slab(w - 0.01, d - 0.01, 0.04, 0.05, 0.022, 3, 2), FARBE.gras, { p: [x, oben - 0.03, z], glatt: true });
  }
}

/** Weicher Schatten auf dem tieferen Feld am Fuß einer Wand (läuft nach außen aus) */
class Fuss {
  orte: number[] = [];
  farben: number[] = [];
  streifen(mx: number, mz: number, dx: number, dz: number, y: number, weit: number) {
    const t = [dz, -dx];
    const ort = (s: number, aus: number) => [mx + t[0] * s + dx * aus, y, mz + t[1] * s + dz * aus];
    const ecken = [ort(-0.5, weit), ort(0.5, weit), ort(0.5, 0), ort(-0.5, 0)];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.orte.push(...ecken[i]);
      this.farben.push(0.16, 0.2, 0.18, i > 1 ? 0.42 : 0);
    }
  }
  netz() {
    if (!this.orte.length) return undefined;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.orte, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.farben, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.renderOrder = 1;
    return m;
  }
}

export type Boden = {
  group: THREE.Group;
  ufer: Map<number, Ufer>;
  /** Kanten, an denen Wasser auf tieferes Wasser fällt */
  faelle: { x: number; z: number; dx: number; dz: number; oben: number; unten: number }[];
};

/** `mitte`: Feld in der Weltmitte, `hoehe`: Meter je Stufe, `frei`: Feld ohne Gegenstand */
export function bodenBauen(karte: Karte, mitteFeld: { x: number; z: number }, hoehe: number, material: THREE.Material, frei: (x: number, z: number) => boolean): Boden {
  const mitte: Ort = [mitteFeld.x, mitteFeld.z];
  const group = new THREE.Group();
  group.name = "boden";
  const wiese = new Flaeche(),
    hoch = new Flaeche(),
    platten = new Bau(),
    schmuck = new Bau(),
    fuss = new Fuss();
  const ufer = new Map<number, Ufer>();
  const faelle: Boden["faelle"] = [];
  for (const stufe of karte.stufen) {
    const u = uferVon(karte, stufe, hoehe);
    ufer.set(stufe, u);
    wieseBauen(wiese, karte, stufe, stufe * hoehe, u, mitte);
  }
  for (let z = 0; z < karte.zeilen; z++)
    for (let x = 0; x < karte.spalten; x++) {
      const stufe = karte.stufe(x, z);
      if (!stufe || !karte.innen(x, z)) continue;
      const h = stufe * hoehe;
      for (const [dx, dz] of RICHTUNGEN) {
        const [nx, nz] = [x + dx, z + dz];
        const drin = karte.innen(nx, nz);
        const nachbar = drin ? karte.stufe(nx, nz) : 0;
        if (nachbar >= stufe) continue;
        const [mx, mz] = [x - mitte[0] + dx * 0.5, z - mitte[1] + dz * 0.5];
        const inWasser = karte.wasser(nx, nz);
        const faellt = karte.wasser(x, z) && inWasser;
        const unten = nachbar * hoehe + (inWasser ? WASSER - 0.05 : WIESE - 0.01);
        const oben = faellt ? h + WASSER - 0.004 : h + WIESE;
        wandBauen(hoch, schmuck, mx, mz, dx, dz, unten, oben, WIESE, hoehe, x * 7.3 + z * 3.1 + dx + dz * 2, !faellt);
        if (faellt) faelle.push({ x: mx, z: mz, dx, dz, oben: h + WASSER, unten: nachbar * hoehe + WASSER });
        if (!inWasser) fuss.streifen(mx, mz, dx, dz, nachbar * hoehe + (karte.zeichen(nx, nz) && karte.zeichen(nx, nz) !== "~" ? PLATTE + 0.001 : WIESE + 0.001), 0.3);
      }
    }
  plattenBauen(platten, karte, mitte, hoehe, frei);
  streifenBauen(hoch, schmuck, karte, mitte, hoehe);
  const netz = (teile: THREE.BufferGeometry[], wirft: boolean) => {
    const voll = teile.filter((teil) => teil.attributes.position?.count);
    if (!voll.length) return;
    const m = new THREE.Mesh(mergeGeometries(voll)!, material);
    voll.forEach((teil) => teil.dispose());
    m.castShadow = wirft;
    m.receiveShadow = true;
    group.add(m);
  };
  netz([wiese.geometrie(), platten.geometrie()], false);
  netz([hoch.geometrie(), schmuck.geometrie()], true);
  const schatten = fuss.netz();
  if (schatten) group.add(schatten);
  return { group, ufer, faelle };
}
