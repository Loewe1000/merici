/**
 * Modelle der Murmel-Spieluhr: Gartenbühne mit Vorhang, Markise und Lampions, das Gestell mit Walze, Rinnen und Murmelturm, Trommeln,
 * Zahnräder und kleine Noten. Alles Feste landet in zwei Netzen (Holz und Messing), siehe `Bau` in ../welt.
 *
 * Maße: x nach rechts, y nach oben (Bühnenboden = 0), z zum Betrachter.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Bau, baum, blume, bretterwand, busch, dielen, FARBE, laterne, Q, textur, wolke, zahnrad, zufall, type V3 } from "../welt";

export type SpalteArt = "ton" | "gross" | "klein";
export interface Spalte {
  key: string;
  art: SpalteArt;
  pitch: number;
  /** Beschriftung auf dem Namensbrett */
  name: string;
}
/** Platz einer Spalte: Mitte und Breite in x */
export interface Platz { x: number; w: number }

/** Farbe je Tonhöhe (c d e f g a h, die Oktaven gleich), wie auf der Notenrolle (musik.css: .t0 bis .t6) */
const TON_FARBEN = ["#e8795a", "#f2a93b", "#f2dc5d", "#6ec3ee", "#46b99a", "#5a86d6", "#c98ab8"];
const VIOLETT = "#7a5cb0";
const VIOLETT_HELL = "#a98bc9";
export const farbeVon = (key: string): string => (key === "d1" ? VIOLETT : key === "d0" ? VIOLETT_HELL : TON_FARBEN[Number(key.slice(1)) % 7]);

export const R_MURMEL = 0.23;
export const WALZE = { y: 3.62, z: -0.2, r: 0.74 };
/** Vorn unten an der Walze lösen die Stifte aus (Winkel unter der Waagerechten). */
export const LESEWINKEL = 0.5;
/** Stabbett: vordere Kante, Neigung zur Kamera; die Stäbe liegen vorn bündig. */
const BETT = { y: 1.14, z: 2.0, kipp: 0.86 };
const ENTLANG = new THREE.Vector3(0, Math.sin(BETT.kipp), -Math.cos(BETT.kipp));
const OBEN = new THREE.Vector3(0, Math.cos(BETT.kipp), Math.sin(BETT.kipp));
/** Namensbrett vor den Stäben: Oberkante, Lage und der Spalt dahinter, durch den die Murmeln fallen */
export const NAMEN = { oben: BETT.y - 0.12, z: BETT.z + 0.3, spalt: BETT.z + 0.1 };
export const RINNE = { y: 0.3, z: 2.82 };
export const TURM = { z: 1.25, oben: 4.95 };
export const RUECKLAUF = { z: -0.2, rechts: 4.98, links: 4.74 };
export const RAND_VORN = 3.15;
const WAND_Z = -1.6;

export interface Masse {
  halb: number;
  figur: number;
  rad: number;
  turm: number;
  links: number;
  rechts: number;
}
export function massVon(breite: number): Masse {
  const halb = breite / 2;
  return { halb, figur: -halb - 2.35, rad: -halb - 0.98, turm: halb + 1.0, links: -halb - 3.6, rechts: halb + 1.75 };
}

/** Verteilt die Klangstäbe und Trommeln auf die Breite; die Bühne ist bei wenigen und vielen Tönen etwa gleich voll. */
export function verteile(spalten: readonly Spalte[]): { plaetze: Map<string, Platz>; breite: number } {
  const plaetze = new Map<string, Platz>();
  const toene = spalten.filter((s) => s.art === "ton");
  const trommeln = spalten.filter((s) => s.art !== "ton");
  const w = toene.length ? Math.min(trommeln.length ? 1.25 : 2, Math.max(0.6, (trommeln.length ? 6.4 : 9) / toene.length)) : 0;
  let x = 0;
  for (const s of toene) { plaetze.set(s.key, { x: x + w / 2, w }); x += w; }
  if (toene.length && trommeln.length) x += 0.3;
  for (const s of trommeln) {
    const breit = toene.length ? (s.art === "gross" ? 2.3 : 1.7) : 3.4;
    plaetze.set(s.key, { x: x + breit / 2, w: breit });
    x += breit;
  }
  const breite = Math.max(x, 4);
  for (const p of plaetze.values()) p.x -= x / 2;
  return { plaetze, breite };
}

export interface StabLage { mitte: THREE.Vector3; laenge: number; treffer: THREE.Vector3 }
/** Tiefe Töne sind lange, hohe Töne kurze Stäbe. */
export function stabLage(x: number, pitch: number, tief: number, hoch: number): StabLage {
  const laenge = 2.05 - 1.0 * ((pitch - tief) / Math.max(1, hoch - tief));
  const vorn = new THREE.Vector3(x, BETT.y, BETT.z);
  return {
    laenge,
    mitte: vorn.clone().addScaledVector(ENTLANG, laenge / 2),
    treffer: vorn.clone().addScaledVector(ENTLANG, 0.56).addScaledVector(OBEN, 0.13 + R_MURMEL * 0.9),
  };
}
export const stabDrehung = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), BETT.kipp);
export const stabNormale = OBEN;
export const stabGeometrie = (): THREE.BufferGeometry => new RoundedBoxGeometry(1, 0.24, 1, 3, 0.09);

export const TROMMEL = {
  gross: { r: 0.98, h: 1.0, y: 1.42, z: 1.35, kipp: 0.5 },
  klein: { r: 0.62, h: 0.46, y: 1.62, z: 1.45, kipp: 0.5 },
} as const;
export function trommelTreffer(x: number, art: "gross" | "klein"): THREE.Vector3 {
  const t = TROMMEL[art];
  return new THREE.Vector3(x, t.y + Math.cos(t.kipp) * R_MURMEL, t.z + Math.sin(t.kipp) * R_MURMEL);
}

/** Start in der Schale und Ende der kleinen Rinne je Spalte */
export function rinneVon(p: Platz, treffer: THREE.Vector3): [THREE.Vector3, THREE.Vector3] {
  const schub = Math.min(0.62, p.w * 0.6);
  return [new THREE.Vector3(p.x - schub, 3.24, 1.3), new THREE.Vector3(p.x, 2.78, treffer.z)];
}

// ------------------------------------------------------------------ Garten

/** Landschaft hinter und neben der Bühne; Boden bei y = −0,7 */
export function garten(b: Bau, halb: number): void {
  const y = -0.7;
  const reihe: [number, number, number, number][] = [];
  for (let i = 0; i < 26; i++) reihe.push([-46 + i * 3.7 + zufall(i) * 1.6, -13 - zufall(i + 40) * 7, 3.6 + zufall(i + 80) * 2.4, i]);
  reihe.push([-halb - 6.2, -3.4, 3.6, 1], [-halb - 9.6, -1.2, 4.2, 3], [-halb - 13, -4.5, 5, 2], [halb + 6.0, -3.6, 3.9, 3], [halb + 9.4, -0.8, 3.7, 2], [halb + 13.2, -4, 5, 1]);
  for (const [x, z, s, art] of reihe) baum(b, x, z, y, s, art);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) busch(b, s * (halb + 3.6 + i * 2.1 + zufall(i + s) * 0.8), -2.4 - zufall(i * 3 + s) * 2.5, y, 2 + zufall(i + 9) * 1.4, i);
  for (const s of [-1, 1]) {
    busch(b, s * (halb + 4.2), 2.2, y, 2.1, s > 0 ? 0 : 1);
    for (let i = 0; i < 16; i++) blume(b, s * (halb + 3.4 + zufall(i * 7 + s) * 9), 0.5 + zufall(i * 5 + s) * 6, y, i);
  }
  for (let i = 0; i < 26; i++) blume(b, (zufall(i * 11) - 0.5) * 30, 4.5 + zufall(i * 13) * 5, y, i);
}
/** Wolken: eigenes Netz, damit sie auch abends leicht leuchten */
export function wolken(): Bau {
  const b = new Bau();
  for (const [x, h, z, s] of [[-19, 13, -40, 2.4], [6, 17, -46, 2.8], [24, 12.5, -40, 2.1], [-6, 26, -52, 3.2], [16, 31, -56, 3]] as const) wolke(b, x, h, z, s);
  return b;
}

// ------------------------------------------------------------------ Bühne

/** Vorhang: Stoffbahn aus Falten, in der Mitte gerafft. `seite` −1 links, 1 rechts (rafft nach außen). */
function vorhang(b: Bau, m: Bau, x: number, z: number, hoch: number, seite: number): void {
  const falten = 7;
  for (let i = 0; i < falten; i++) {
    const oben = x - seite * i * 0.3;
    const mitte = x + seite * 0.12 - seite * i * 0.085;
    const unten = x - seite * i * 0.17;
    const v = z + (i % 2 ? 0.1 : 0);
    b.schlauch([[oben, hoch, v], [oben, hoch * 0.8, v], [mitte, hoch * 0.42, v + 0.12], [unten, hoch * 0.2, v], [unten, 0.02, v]], 0.2, i % 2 ? FARBE.rot : "#cf4a33", {}, 18);
  }
  m.ring(0.36, 0.06, FARBE.messing, { p: [x - seite * 0.14, hoch * 0.42, z + 0.16], r: [Q, 0, 0], s: [1, 0.72, 1] });
}

export interface Lampion { ort: THREE.Vector3; farbe: string }

/** Holzbühne im Garten: Dielen, Rückwand, Vorhang, gestreifte Markise, Laternen. Liefert die Aufhängung der Lampions. */
export function buehne(b: Bau, m: Bau, licht: Bau, masse: Masse, mitLampions: boolean): { lampions: Lampion[]; laternen: V3[] } {
  const mitte = (masse.links + masse.rechts) / 2;
  const breit = masse.rechts - masse.links + 2.7;
  const [l, r] = [mitte - breit / 2, mitte + breit / 2];
  const tiefe = RAND_VORN - WAND_Z + 0.4;
  dielen(b, breit, tiefe, { x: mitte, z: RAND_VORN - tiefe / 2, brett: 0.62 });
  // Vorderkante: rote Blende mit Messingleiste und Glühlämpchen
  b.quader(breit + 0.16, 0.7, 0.2, FARBE.rotDunkel, { p: [mitte, -0.42, RAND_VORN + 0.06] }, 0.04).quader(breit + 0.3, 0.15, 0.34, FARBE.holzHell, { p: [mitte, -0.05, RAND_VORN + 0.06] }, 0.05);
  m.quader(breit + 0.2, 0.06, 0.05, FARBE.messing, { p: [mitte, -0.6, RAND_VORN + 0.18] }, 0.02);
  const lampen = Math.round(breit / 0.95);
  for (let i = 0; i <= lampen; i++) licht.kugel(0.075, FARBE.lampe, { p: [l + 0.2 + ((breit - 0.4) * i) / lampen, -0.33, RAND_VORN + 0.19] }, 8);
  // Rückwand: petrolfarbene Bretter, roter Sockel, cremefarbene Leisten
  const wand = 5.75;
  bretterwand(b, breit - 0.5, wand, { x: mitte, z: WAND_Z, brett: 0.72, farben: ["#3f8f93", "#388488"], pfosten: false });
  b.quader(breit - 0.4, 0.95, 0.16, "#b8412c", { p: [mitte, 0.47, WAND_Z + 0.05] }, 0.03).quader(breit - 0.36, 0.13, 0.22, FARBE.creme, { p: [mitte, 0.98, WAND_Z + 0.08] }, 0.03);
  // Pfosten und Vorhang
  for (const s of [-1, 1]) {
    const x = mitte + s * (breit / 2 - 0.12);
    b.quader(0.3, wand + 0.5, 0.3, FARBE.holzDunkel, { p: [x, (wand + 0.5) / 2, WAND_Z + 1.5] }, 0.05);
    vorhang(b, m, mitte + s * (breit / 2 - 0.42), WAND_Z + 0.62, wand + 0.2, s);
  }
  // Markise in Rot und Creme mit runden Zacken
  const streifen = Math.round((breit + 0.8) / 0.85);
  const sw = (breit + 0.8) / streifen;
  for (let i = 0; i < streifen; i++) {
    const [x, farbe] = [mitte - (breit + 0.8) / 2 + (i + 0.5) * sw, i % 2 ? FARBE.creme : FARBE.rot];
    b.quader(sw, 0.09, 2.5, farbe, { p: [x, wand + 0.72, WAND_Z + 1.02], r: [0.34, 0, 0] }, 0);
    b.quader(sw, 0.34, 0.07, farbe, { p: [x, wand + 0.2, WAND_Z + 2.2] }, 0).rohr(sw / 2, sw / 2, 0.07, farbe, { p: [x, wand + 0.05, WAND_Z + 2.2], r: [Q, 0, 0] }, 16);
  }
  // Lampions an einer Schnur unter der Markise
  const lampions: Lampion[] = [];
  const n = mitLampions ? 7 : 0;
  const [xa, xb] = [l + 1.1, r - 1.1];
  const seil = (t: number) => wand + 0.1 - 0.32 * (1 - (2 * t - 1) ** 2);
  if (n) b.schlauch(Array.from({ length: 13 }, (_, i): V3 => [xa + ((xb - xa) * i) / 12, seil(i / 12), WAND_Z + 1.9]), 0.02, FARBE.holzDunkel);
  const farben = [FARBE.rot, FARBE.gelb, "#5fb8b4", FARBE.creme, FARBE.orange, FARBE.laubHell, FARBE.rosa];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; lampions.push({ ort: new THREE.Vector3(xa + (xb - xa) * t, seil(t), WAND_Z + 1.9), farbe: farben[i] }); }
  const laternen = [-1, 1].map((s) => laterne(b, mitte + s * (breit / 2 - 0.45), 0, RAND_VORN - 0.55, 1.55));
  return { lampions, laternen };
}

/** Papierlampion, Aufhängung im Ursprung; Weiß nimmt die Farbe der Instanz an. */
export function lampionGeometrie(): THREE.BufferGeometry {
  const b = new Bau();
  b.kugel(0.3, "#ffffff", { p: [0, -0.52, 0], s: [1, 0.86, 1] }, 16).rohr(0.012, 0.012, 0.26, "#9a7a5a", { p: [0, -0.13, 0] }, 5).rohr(0.13, 0.13, 0.05, "#6b5238", { p: [0, -0.26, 0] }, 10).rohr(0.13, 0.13, 0.05, "#6b5238", { p: [0, -0.79, 0] }, 10).rohr(0.03, 0.015, 0.2, "#d8b25a", { p: [0, -0.91, 0] }, 6);
  for (const h of [-0.65, -0.52, -0.39]) b.ring(Math.sqrt(1 - ((h + 0.52) / 0.258) ** 2) * 0.3, 0.008, "#c9c0b0", { p: [0, h, 0], r: [Q, 0, 0] });
  return b.geometrie();
}

// ------------------------------------------------------------------ Gestell

/** Alles Feste der Maschine: Wangen, Stabbett, Schienen, Rinnen, Turm, Rücklauf, Hocker, Orgelpfeifen. */
export function gestell(b: Bau, m: Bau, masse: Masse, spalten: readonly Spalte[], plaetze: Map<string, Platz>, staebe: Map<string, StabLage>, floete: boolean): void {
  const { halb, turm } = masse;
  // Wangen links und rechts der Walze
  for (const s of [-1, 1]) {
    const x = s * (halb + 0.2);
    b.quader(0.2, 4.3, 1.3, FARBE.rot, { p: [x, 2.15, -0.3] }, 0.08).quader(0.26, 0.16, 1.46, FARBE.creme, { p: [x, 4.36, -0.3] }, 0.06).quader(0.3, 0.22, 1.6, FARBE.holzDunkel, { p: [x, 0.11, -0.3] }, 0.05);
    m.rohr(0.24, 0.24, 0.3, FARBE.messing, { p: [x, WALZE.y, WALZE.z], r: [0, 0, Q] }, 18);
    b.quader(0.14, 0.14, 1.6, FARBE.holzDunkel, { p: [x, 3.0, 0.75] }, 0.04);
  }
  const lang = halb * 2 + 0.4;
  // Leseleiste vor der Walze und Haltestange der Rinnen
  m.rohr(0.045, 0.045, lang, FARBE.messing, { p: [0, 3.0, 1.3], r: [0, 0, Q] }, 8);
  // Klangstäbe liegen auf Filzleisten in einem Holzrahmen
  const toene = spalten.filter((s) => s.art === "ton");
  if (toene.length) {
    const [a, z] = [plaetze.get(toene[0].key)!, plaetze.get(toene[toene.length - 1].key)!];
    const [xa, xb] = [a.x - a.w / 2 - 0.08, z.x + z.w / 2 + 0.08];
    const punkt = (x: number, weit: number, tief: number) => new THREE.Vector3(x, BETT.y, BETT.z).addScaledVector(ENTLANG, weit).addScaledVector(OBEN, tief);
    const leiste = (von: THREE.Vector3, bis: THREE.Vector3, dick: number, farbe: string) => {
      const d = bis.clone().sub(von);
      const w = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
      b.rohr(dick, dick, d.length(), farbe, { p: von.clone().add(bis).multiplyScalar(0.5).toArray() as V3, r: [w.x, w.y, w.z] }, 10);
    };
    for (const k of [0.2, 0.78]) leiste(punkt(xa, staebe.get(toene[0].key)!.laenge * k, -0.2), punkt(xb, staebe.get(toene[toene.length - 1].key)!.laenge * k, -0.2), 0.09, FARBE.rotDunkel);
    for (const [x, L] of [[xa, staebe.get(toene[0].key)!.laenge], [xb, staebe.get(toene[toene.length - 1].key)!.laenge]] as const) {
      const p = punkt(x, L / 2, -0.24);
      b.quader(0.17, 0.26, L + 0.25, FARBE.holz, { p: p.toArray() as V3, r: [BETT.kipp, 0, 0] }, 0.05);
      const h = punkt(x, L * 0.86, -0.3);
      b.quader(0.16, h.y, 0.16, FARBE.holzDunkel, { p: [x, h.y / 2, h.z] }, 0.03);
    }
    // Schräges Brett unter den Stäben: ruhiger, dunkler Grund für die Farben
    const [la, lb] = [staebe.get(toene[0].key)!.laenge, staebe.get(toene[toene.length - 1].key)!.laenge];
    const g = new THREE.BufferGeometry();
    const [A, B, C, D] = [punkt(xa, 0, -0.34), punkt(xb, 0, -0.34), punkt(xb, lb, -0.34), punkt(xa, la, -0.34)];
    g.setAttribute("position", new THREE.Float32BufferAttribute([A, B, C, A, C, D].flatMap((v) => v.toArray()), 3));
    b.teil(g, "#5b3a26");
  }
  // Schalen und Rinnen je Spalte
  for (const s of spalten) {
    const p = plaetze.get(s.key)!;
    const [P0, P1] = rinneVon(p, staebe.get(s.key)?.treffer ?? trommelTreffer(p.x, s.art as "gross" | "klein"));
    m.teil(new THREE.SphereGeometry(R_MURMEL + 0.06, 14, 6, 0, Math.PI * 2, Q, Q), FARBE.messing, { p: [P0.x, P0.y + 0.02, P0.z], glatt: true });
    const d = P1.clone().sub(P0);
    const L = d.length();
    const w = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize()));
    const c = P0.clone().addScaledVector(d, 0.56);
    m.teil(new THREE.CylinderGeometry(R_MURMEL + 0.03, R_MURMEL + 0.03, L * 0.86, 12, 1, true, -Q, Math.PI).rotateX(Q), "#a56a2c", { p: [c.x, c.y + 0.02, c.z], r: [w.x, w.y, w.z], glatt: true });
    // Messingkanten der Rinne
    const quer = new THREE.Vector3(R_MURMEL + 0.03, 0.02, 0).applyEuler(w);
    for (const q of [-1, 1]) m.teil(new THREE.CylinderGeometry(0.035, 0.035, L * 0.88, 8).rotateX(Q), FARBE.messing, { p: [c.x + q * quer.x, c.y + q * quer.y + 0.02, c.z + q * quer.z], r: [w.x, w.y, w.z], glatt: true });
  }
  // Ständer der kleinen und Bock der großen Trommel
  for (const s of spalten) {
    if (s.art === "ton") continue;
    const p = plaetze.get(s.key)!;
    const t = TROMMEL[s.art];
    if (s.art === "gross") for (const q of [-1, 1]) b.quader(0.18, 1.25, 0.2, FARBE.holzDunkel, { p: [p.x + q * 0.72, 0.55, t.z - 0.42], r: [0, 0, q * 0.2] }, 0.04);
    else {
      m.rohr(0.06, 0.06, t.y - 0.2, FARBE.messing, { p: [p.x, (t.y - 0.2) / 2, t.z - 0.25] }, 10);
      for (let i = 0; i < 3; i++) m.rohr(0.04, 0.05, 0.75, FARBE.messing, { p: [p.x + Math.sin(i * 2.09) * 0.24, 0.26, t.z - 0.25 + Math.cos(i * 2.09) * 0.24], r: [-Math.cos(i * 2.09) * 0.75, 0, Math.sin(i * 2.09) * 0.75] }, 7);
    }
  }
  // Sammelrinne vorn, am Ende um die Ecke zum Turm
  const [ra, rb] = [-halb - 0.1, turm + 0.3];
  b.quader(rb - ra, 0.12, 0.62, FARBE.holz, { p: [(ra + rb) / 2, RINNE.y - R_MURMEL - 0.1, RINNE.z] }, 0.04);
  for (const s of [-1, 1]) m.quader(rb - ra, 0.15, 0.06, FARBE.messing, { p: [(ra + rb) / 2, RINNE.y - R_MURMEL + 0.02, RINNE.z + s * 0.29] }, 0.02);
  for (let x = ra + 0.3; x < rb; x += 1.6) b.quader(0.16, 0.14, 0.5, FARBE.holzDunkel, { p: [x, 0.06, RINNE.z] }, 0.03);
  b.quader(0.62, 0.12, RINNE.z - TURM.z, FARBE.holz, { p: [turm, RINNE.y - R_MURMEL - 0.1, (RINNE.z + TURM.z) / 2] }, 0.03);
  // Murmelturm: Rückwand, Messingstangen, rotes Dach mit Kugel
  const th = TURM.oben + 0.3;
  b.quader(1.0, th, 0.2, FARBE.creme, { p: [turm, th / 2, TURM.z - 0.52] }, 0.05).quader(0.62, th - 0.7, 0.08, "#5b3a26", { p: [turm, th / 2 - 0.05, TURM.z - 0.4] }, 0.03);
  for (const s of [-1, 1]) b.quader(0.17, th + 0.1, 0.34, FARBE.rot, { p: [turm + s * 0.52, th / 2, TURM.z - 0.46] }, 0.05);
  for (const s of [-1, 1]) m.rohr(0.04, 0.04, th - 0.5, FARBE.messing, { p: [turm + s * 0.34, th / 2, TURM.z + 0.05] }, 8);
  b.quader(1.4, 0.16, 1.1, FARBE.creme, { p: [turm, th + 0.05, TURM.z - 0.35] }, 0.05).kegel(0.98, 0.85, FARBE.rot, { p: [turm, th + 0.55, TURM.z - 0.35], r: [0, Q / 2, 0] }, 4);
  m.kugel(0.13, FARBE.messing, { p: [turm, th + 1.05, TURM.z - 0.35] }, 12);
  // Rücklauf über der Walze nach links, dort ein Trichter
  const [ta, tb] = [-halb + 0.35, turm + 0.1];
  const steig = Math.atan2(RUECKLAUF.rechts - RUECKLAUF.links, turm - ta);
  const [rx, ry] = [(ta + tb) / 2, (RUECKLAUF.links + RUECKLAUF.rechts) / 2 - R_MURMEL - 0.05];
  b.quader(tb - ta, 0.09, 0.56, FARBE.holz, { p: [rx, ry, RUECKLAUF.z], r: [0, 0, steig] }, 0.03);
  for (const s of [-1, 1]) m.quader(tb - ta, 0.13, 0.055, FARBE.messing, { p: [rx, ry + 0.09, RUECKLAUF.z + s * 0.27], r: [0, 0, steig] }, 0.02);
  b.quader(0.6, 0.09, TURM.z - RUECKLAUF.z, FARBE.holz, { p: [turm, RUECKLAUF.rechts - R_MURMEL - 0.05, (TURM.z + RUECKLAUF.z) / 2 - 0.3] }, 0.03);
  m.teil(new THREE.CylinderGeometry(0.44, 0.15, 0.42, 18, 1, true), FARBE.messing, { p: [ta - 0.32, RUECKLAUF.links - 0.42, RUECKLAUF.z], glatt: true }).ring(0.44, 0.035, FARBE.messing, { p: [ta - 0.32, RUECKLAUF.links - 0.21, RUECKLAUF.z], r: [Q, 0, 0] });
  for (const x of [-halb - 0.2, halb + 0.2]) b.quader(0.13, 0.45, 0.13, FARBE.holzDunkel, { p: [x, 4.6, RUECKLAUF.z] }, 0.03);
  // Ständer für Kurbelrad und Zwischenrad
  b.quader(0.24, 2.2, 0.2, FARBE.holzDunkel, { p: [masse.rad, 1.05, 1.18], r: [0, 0, 0] }, 0.05).quader(0.9, 0.18, 0.7, FARBE.holzDunkel, { p: [masse.rad, 0.09, 1.2] }, 0.05).quader(0.2, 2.1, 0.18, FARBE.holzDunkel, { p: [masse.rad + 0.42, 2.2, 1.0], r: [0, 0, -0.18] }, 0.05);
  // Hocker
  const hx = masse.figur;
  b.profil([[0, 0], [0.86, 0], [0.92, 0.1], [0.74, 0.42], [0.8, 0.74], [0, 0.74]], FARBE.rot, { p: [hx, 0, 0.75] }, 22).rohr(0.88, 0.88, 0.16, FARBE.creme, { p: [hx, 0.8, 0.75] }, 26);
  m.ring(0.82, 0.045, FARBE.messing, { p: [hx, 0.7, 0.75], r: [Q, 0, 0] }).ring(0.89, 0.045, FARBE.messing, { p: [hx, 0.08, 0.75], r: [Q, 0, 0] });
  // Orgelpfeifen der Flöte: hinter der Walze, tiefe Töne lang
  if (floete)
    for (const s of toene) {
      const p = plaetze.get(s.key)!;
      const [r, hoch] = [Math.min(0.24, p.w * 0.3), pfeifeOben(s, toene)];
      m.rohr(r, r, hoch - 2.6, "#cfd8dd", { p: [p.x, (hoch + 2.6) / 2, -1.05] }, 14).ring(r, 0.03, FARBE.messing, { p: [p.x, hoch, -1.05], r: [Q, 0, 0] });
      b.quader(r * 1.3, 0.13, 0.05, FARBE.dunkel, { p: [p.x, 5.12, -1.05 + r] }, 0.02);
    }
}
/** Obere Öffnung der Pfeife eines Tons */
export function pfeifeOben(s: Spalte, toene: readonly Spalte[]): number {
  const [tief, hoch] = [toene[0].pitch, toene[toene.length - 1].pitch];
  return 6.15 - 0.75 * ((s.pitch - tief) / Math.max(1, hoch - tief));
}

// ------------------------------------------------------------------ Bewegte Teile

/** Walze längs x um den Ursprung: Papierband auf Holz, Linien je Schlag, kräftige Linie je Takt (dreht sich sichtbar mit) */
export function walze(b: Bau, m: Bau, laenge: number, schlaege: number, jeTakt: number): void {
  const r = WALZE.r;
  b.rohr(r, r, laenge - 0.3, FARBE.papier, { r: [0, 0, Q] }, 48);
  for (const s of [-1, 1]) {
    b.rohr(r + 0.05, r + 0.05, 0.16, FARBE.holz, { p: [s * (laenge / 2 - 0.14), 0, 0], r: [0, 0, Q] }, 36);
    m.rohr(r + 0.075, r + 0.075, 0.05, FARBE.messing, { p: [s * (laenge / 2 - 0.25), 0, 0], r: [0, 0, Q] }, 36);
  }
  for (let i = 0; i < schlaege; i++) {
    const phi = (i / schlaege) * Math.PI * 2 - LESEWINKEL;
    const takt = i % jeTakt === 0;
    b.quader(laenge - 0.36, takt ? 0.055 : 0.025, 0.012, takt ? FARBE.rot : "#cdb58a", { p: [0, Math.sin(phi) * r, Math.cos(phi) * r], r: [-phi, 0, 0] }, 0);
  }
}

/** Trommel, Schlagfell oben im Ursprung */
export function trommel(art: "gross" | "klein"): Bau {
  const { r, h } = TROMMEL[art];
  const farbe = farbeVon(art === "gross" ? "d1" : "d0");
  const b = new Bau();
  b.rohr(r, r, h, farbe, { p: [0, -h / 2, 0] }, 32).rohr(r - 0.05, r - 0.05, 0.05, "#fff6e0", { p: [0, 0.005, 0] }, 32);
  for (const y of [-0.05, -h + 0.05]) b.rohr(r + 0.05, r + 0.05, 0.13, FARBE.creme, { p: [0, y - 0.03, 0] }, 32).ring(r + 0.04, 0.03, FARBE.messing, { p: [0, y + 0.03, 0], r: [Q, 0, 0] });
  // Spannschnüre im Zickzack
  const n = art === "gross" ? 9 : 7;
  for (let i = 0; i < n * 2; i++) {
    const [a, c] = [(i / (n * 2)) * Math.PI * 2, ((i + 1) / (n * 2)) * Math.PI * 2];
    const [ya, yc] = i % 2 ? [-0.14, -h + 0.14] : [-h + 0.14, -0.14];
    b.schlauch([[Math.sin(a) * (r + 0.02), ya, Math.cos(a) * (r + 0.02)], [Math.sin((a + c) / 2) * (r + 0.03), (ya + yc) / 2, Math.cos((a + c) / 2) * (r + 0.03)], [Math.sin(c) * (r + 0.02), yc, Math.cos(c) * (r + 0.02)]], 0.022, "#f3e2b8", {}, 3);
  }
  return b;
}

/** Zahnrad mit Scheibe und Löchern; Mitte im Ursprung, Zähne in der xy-Ebene */
export function rad(r: number, zaehne: number, farbe: string, innen: string, dick = 0.16): Bau {
  const b = new Bau();
  zahnrad(b, r, zaehne, farbe, [0, 0, 0], dick);
  b.rohr(r * 0.72, r * 0.72, dick * 1.2, innen, { r: [Q, 0, 0] }, 28).rohr(r * 0.2, r * 0.2, dick * 1.7, FARBE.messing, { r: [Q, 0, 0] }, 14);
  for (let i = 0; i < 5; i++) b.rohr(r * 0.13, r * 0.13, dick * 1.26, FARBE.holzDunkel, { p: [Math.cos(i * 1.2566) * r * 0.46, Math.sin(i * 1.2566) * r * 0.46, 0], r: [Q, 0, 0] }, 12);
  return b;
}
/** Winkel des Rads 2, das in Rad 1 (Winkel `w1`) greift; `richtung` zeigt von Mitte 1 zu Mitte 2. */
export const greift = (w1: number, n1: number, n2: number, richtung: number): number =>
  richtung + Math.PI - Math.PI / (4 * n2) - (1.25 * Math.PI - (richtung - w1) * n1) / n2;

/** Achtelnote als kleine Figur (steigt beim Treffer auf) */
export function notenGeometrie(): THREE.BufferGeometry {
  return new Bau().kugel(0.13, "#ffffff", { p: [-0.1, 0, 0], s: [1.25, 0.9, 0.5], r: [0, 0, 0.35] }, 12).quader(0.045, 0.56, 0.045, "#ffffff", { p: [0.04, 0.3, 0] }, 0).platte([[0, 0], [0.2, -0.16], [0.17, -0.34], [0.11, -0.2], [0, -0.14]], 0.045, "#ffffff", { p: [0.04, 0.58, 0] }).geometrie();
}

/** Namensbrett vor den Stäben: ein Bild für alle Namen. */
export function namensbrett(spalten: readonly Spalte[], plaetze: Map<string, Platz>, breite: number, hoehe: number): THREE.Mesh {
  const px = 110;
  const c = document.createElement("canvas");
  c.width = Math.round(breite * px);
  c.height = Math.round(hoehe * px);
  const g = c.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const s of spalten) {
    const p = plaetze.get(s.key)!;
    const [x, w] = [(p.x + breite / 2) * px, (s.art === "ton" ? p.w - 0.05 : Math.min(p.w - 0.1, 2)) * px];
    g.fillStyle = "#fff8e6";
    g.beginPath();
    g.roundRect(x - w / 2, 2, w, c.height - 4, 14);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = farbeVon(s.key);
    g.fillRect(x - w / 2, 0, w, c.height * 0.17);
    g.restore();
    g.fillStyle = FARBE.tinte;
    g.font = `800 ${Math.round(c.height * 0.76)}px "DM Sans Variable", system-ui, sans-serif`;
    const breit = g.measureText(s.name).width;
    g.save();
    g.translate(x, c.height * 0.57);
    g.scale(Math.min(1, (w * 0.86) / breit), 1);
    g.fillText(s.name, 0, 0);
    g.restore();
  }
  const netz = new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), new THREE.MeshBasicMaterial({ map: textur(c), transparent: true, toneMapped: false }));
  netz.position.set(0, NAMEN.oben - hoehe / 2, NAMEN.z);
  netz.rotation.x = -0.25;
  return netz;
}
