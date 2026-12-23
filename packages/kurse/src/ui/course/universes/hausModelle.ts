/**
 * Smarthaus: alle Modelle. Das Haus ist ein aufgeschnittenes Puppenhaus (vorn offen): links Wohnzimmer, rechts Flur, darüber ein
 * Walmdach, davor und dahinter ein Garten. Jeder Sensor und jeder Aktor ist ein eigener Gegenstand mit einer Hülle (`feld`), an der
 * die Ansicht das Schildchen ausrichtet. Geräte, die das Level nicht braucht, bekommen blasse Farben (`Toene`).
 */
import * as THREE from "three";
import type { AktorName, Sensor } from "../../../course/universes/haus";
import { aufschrift, Bau, baum, blume, busch, dielen, FARBE, fass, fels, leuchtMaterial, Q, schein, wiese, zaun, zufall, type V3 } from "../welt";

export type Geraet = Sensor | AktorName;

/** Maße in Weltmaß: Fußboden y = 0, Rückwand innen z = HINTEN, Schnittkante vorn z = VORN */
export const LINKS = -4.3;
export const RECHTS = 4.3;
const TRENNWAND = 0.95;
const HINTEN = -1.35;
const VORN = 1.35;
const HOCH = 3.1;
export const BODEN = -0.2;
const FENSTER = { x: -2.92, y: 1.78, b: 1.44, h: 1.36 };
const TUER = { x: 3.46, b: 1.0, h: 2.0 };
/** Traufe und First des Daches: halbe Breite, Höhe, Tiefe */
const TRAUFE = { b: 4.86, y: 3.24, z: -0.02 };
export const FIRST = { b: 3.15, y: 4.12, z: -1.4 };
const WAND = { wohnen: ["#cfe4d8", "#c3dccd"], flur: ["#f8e3c2", "#f3d9b2"] };

/** Farbe eines Geräts: kräftig, wenn das Level es braucht, sonst fast wie sein Hintergrund */
type Toene = (farbe: string) => string;
const toene = (egal: boolean, hinter: string): Toene => {
  if (!egal) return (farbe) => farbe;
  const h = new THREE.Color(hinter);
  return (farbe) => `#${new THREE.Color(farbe).lerp(h, 0.72).getHexString()}`;
};

// ------------------------------------------------------------------ Haus

const flaeche = (punkte: V3[]): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  const ecken = punkte.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  g.setAttribute("position", new THREE.Float32BufferAttribute(ecken.flatMap((i) => punkte[i]), 3));
  return g;
};

/** Tapete in Streifen mit ausgesparter Öffnung [links, rechts, unten, oben] */
function tapete(b: Bau, von: number, bis: number, farben: string[], loch: [number, number, number, number]): void {
  const stueck = (x0: number, x1: number, y0: number, y1: number, farbe: string) => {
    if (x1 - x0 > 0.001 && y1 - y0 > 0.001) b.quader(x1 - x0, y1 - y0, 0.16, farbe, { p: [(x0 + x1) / 2, (y0 + y1) / 2, HINTEN - 0.08] }, 0);
  };
  const streifen = 0.21;
  const n = Math.round((bis - von) / streifen);
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [von + ((bis - von) * i) / n, von + ((bis - von) * (i + 1)) / n];
    const farbe = farben[i % 2];
    const [a, c] = [Math.max(x0, loch[0]), Math.min(x1, loch[1])];
    if (a >= c) { stueck(x0, x1, 0, HOCH, farbe); continue; }
    stueck(x0, a, 0, HOCH, farbe);
    stueck(c, x1, 0, HOCH, farbe);
    stueck(a, c, 0, loch[2], farbe);
    stueck(a, c, loch[3], HOCH, farbe);
  }
}

/** Punkt auf der vorderen Dachfläche: `x`, Anteil `t` von der Traufe (0) zum First (1) */
const aufDach = (x: number, t: number): V3 => [x, TRAUFE.y + (FIRST.y - TRAUFE.y) * t, TRAUFE.z + (FIRST.z - TRAUFE.z) * t];
const DACHWINKEL = -Math.atan2(TRAUFE.z - FIRST.z, FIRST.y - TRAUFE.y);

function dach(b: Bau): void {
  const hinten = 2 * FIRST.z - TRAUFE.z;
  const [vl, vr, fl, fr]: V3[] = [[-TRAUFE.b, TRAUFE.y, TRAUFE.z], [TRAUFE.b, TRAUFE.y, TRAUFE.z], [-FIRST.b, FIRST.y, FIRST.z], [FIRST.b, FIRST.y, FIRST.z]];
  const [hl, hr]: V3[] = [[-TRAUFE.b, TRAUFE.y, hinten], [TRAUFE.b, TRAUFE.y, hinten]];
  b.teil(flaeche([vl, vr, fr, fl]), "#a34c39").teil(flaeche([hr, hl, fl, fr]), "#a34c39").teil(flaeche([vr, hr, fr]), "#b05540").teil(flaeche([hl, vl, fl]), "#b05540");
  const reihen = 6;
  const lang = Math.hypot(FIRST.y - TRAUFE.y, FIRST.z - TRAUFE.z);
  const ton = [FARBE.ziegel, "#cf6d53", "#b95642", "#d67a5c"];
  for (let i = 0; i < reihen; i++) {
    const t = (i + 0.42) / reihen;
    const halb = TRAUFE.b + (FIRST.b - TRAUFE.b) * ((i + 0.75) / reihen);
    const n = Math.floor((halb * 2) / 0.29);
    for (let k = 0; k < n; k++) {
      const [x, y, z] = aufDach(-halb + ((k + 0.5) * 2 * halb) / n, t);
      const g = new THREE.CylinderGeometry(0.145, 0.165, (lang / reihen) * 1.22, 6, 1, true, -Q, Math.PI);
      b.teil(g, ton[Math.floor(zufall(i * 31 + k * 7) * 4)], { p: [x, y + 0.02, z + 0.015], r: [DACHWINKEL + 0.05, 0, 0], s: [1, 1, 0.62], glatt: true });
    }
  }
  for (const s of [-1, 1]) b.schlauch([[s * TRAUFE.b, TRAUFE.y + 0.04, TRAUFE.z], [s * (TRAUFE.b + FIRST.b) * 0.5, (TRAUFE.y + FIRST.y) / 2 + 0.05, (TRAUFE.z + FIRST.z) / 2], [s * FIRST.b, FIRST.y + 0.05, FIRST.z]], 0.085, "#a8493a");
  b.rohr(0.095, 0.095, FIRST.b * 2, "#a8493a", { p: [0, FIRST.y + 0.05, FIRST.z], r: [0, 0, Q] }, 8);
  // Traufbrett, Regenrinne und Fallrohr
  b.quader(TRAUFE.b * 2, 0.13, 0.07, FARBE.creme, { p: [0, TRAUFE.y - 0.07, TRAUFE.z - 0.02] }, 0.02).rohr(0.055, 0.055, TRAUFE.b * 2 + 0.06, FARBE.metallHell, { p: [0, TRAUFE.y - 0.02, TRAUFE.z + 0.08], r: [0, 0, Q] }, 8);
  b.schlauch([[RECHTS + 0.5, TRAUFE.y - 0.05, TRAUFE.z + 0.06], [RECHTS + 0.32, TRAUFE.y - 0.35, -0.3], [RECHTS + 0.24, TRAUFE.y - 0.6, -0.4], [RECHTS + 0.24, 1.4, -0.4], [RECHTS + 0.34, 0.62, -0.4]], 0.05, FARBE.metallHell);
  // Gaube mit rundem Fenster
  const g = aufDach(-0.15, 0.32);
  b.quader(0.86, 0.6, 0.7, FARBE.creme, { p: [g[0], g[1] + 0.2, g[2] - 0.12] }, 0.02).rohr(0.2, 0.2, 0.06, "#7fc3d8", { p: [g[0], g[1] + 0.24, g[2] + 0.23], r: [Q, 0, 0] }, 20).ring(0.21, 0.035, FARBE.holz, { p: [g[0], g[1] + 0.24, g[2] + 0.25] });
  b.quader(0.03, 0.38, 0.03, FARBE.holz, { p: [g[0], g[1] + 0.24, g[2] + 0.26] }, 0).quader(0.38, 0.03, 0.03, FARBE.holz, { p: [g[0], g[1] + 0.24, g[2] + 0.26] }, 0);
  b.platte([[-0.43, 0], [0.43, 0], [0, 0.34]], 0.68, FARBE.creme, { p: [g[0], g[1] + 0.49, g[2] - 0.13] });
  for (const s of [-1, 1]) b.quader(0.68, 0.07, 0.86, FARBE.ziegel, { p: [g[0] + s * 0.25, g[1] + 0.67, g[2] - 0.1], r: [0, 0, -s * 0.67] }, 0.02);
}
/** Schornstein; Rauch steigt auf, solange die Heizung läuft. */
export const SCHORNSTEIN: V3 = [-1.75, 4.78, -1.3];

function schale(b: Bau): void {
  // Sockel aus Steinen
  b.quader(RECHTS - LINKS + 0.62, 0.2, VORN - HINTEN + 0.62, FARBE.steinDunkel, { p: [0, -0.13, 0] }, 0.03);
  for (let i = 0; i < 17; i++) b.quader(0.5, 0.17, 0.1, i % 3 ? FARBE.stein : FARBE.steinHell, { p: [LINKS - 0.05 + i * 0.538, -0.115, VORN + 0.29], r: [0, 0, (zufall(i) - 0.5) * 0.03] }, 0.035);
  dielen(b, TRENNWAND - LINKS, VORN - HINTEN, { x: (LINKS + TRENNWAND) / 2, brett: 0.34, farben: ["#d29a60", "#c88f56", "#d9a56c"] });
  // Fliesen im Flur
  const kachel = (RECHTS - TRENNWAND) / 8;
  b.quader(RECHTS - TRENNWAND, 0.06, VORN - HINTEN, "#cdb892", { p: [(RECHTS + TRENNWAND) / 2, -0.045, 0] }, 0);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) b.quader(kachel * 0.95, 0.03, 0.43, (i + k) % 2 ? "#f6ead0" : "#e2a98a", { p: [TRENNWAND + (i + 0.5) * kachel, -0.012, HINTEN + (k + 0.5) * 0.45] }, 0);
  // Rückwände, Fußleisten, Decke
  const loch: [number, number, number, number] = [FENSTER.x - FENSTER.b / 2, FENSTER.x + FENSTER.b / 2, FENSTER.y - FENSTER.h / 2, FENSTER.y + FENSTER.h / 2];
  tapete(b, LINKS, TRENNWAND, WAND.wohnen, loch);
  tapete(b, TRENNWAND, RECHTS, WAND.flur, [TUER.x - TUER.b / 2, TUER.x + TUER.b / 2, 0, TUER.h]);
  b.quader(TRENNWAND - LINKS, 0.14, 0.05, FARBE.weiss, { p: [(LINKS + TRENNWAND) / 2, 0.07, HINTEN + 0.025] }, 0.01);
  for (const [x0, x1] of [[TRENNWAND, TUER.x - TUER.b / 2 - 0.08], [TUER.x + TUER.b / 2 + 0.08, RECHTS]]) b.quader(x1 - x0, 0.14, 0.05, FARBE.holz, { p: [(x0 + x1) / 2, 0.07, HINTEN + 0.025] }, 0.01);
  b.quader(RECHTS - LINKS + 0.32, 0.1, 1.5, FARBE.creme, { p: [0, HOCH + 0.05, -0.8] }, 0.01).quader(RECHTS - LINKS + 0.32, 0.16, 0.12, FARBE.holz, { p: [0, HOCH + 0.03, -0.1] }, 0.03);
  // Seitenwände: nach vorn abfallend aufgeschnitten, Schnittkante aus Holz
  const seite: [number, number][] = [[-VORN, 0], [-VORN, 1.15], [-0.75, 1.5], [0.02, HOCH], [1.51, HOCH], [1.51, 0]];
  const kante: V3[] = [[0, -0.05, VORN], [0, 1.15, VORN], [0, 1.5, 0.75], [0, HOCH, -0.02]];
  for (const s of [-1, 1]) {
    const x = s > 0 ? RECHTS + 0.08 : LINKS - 0.08;
    b.platte(seite, 0.16, s > 0 ? "#f8e3c2" : "#d5e8dc", { p: [x, 0, 0], r: [0, Q, 0] });
    b.platte(seite.map(([z, y]) => [z, y] as [number, number]), 0.03, FARBE.creme, { p: [x + s * 0.09, 0, 0], r: [0, Q, 0] });
    for (let i = 0; i < 3; i++) {
      const [p, q] = [kante[i], kante[i + 1]];
      const [dy, dz] = [q[1] - p[1], q[2] - p[2]];
      b.quader(0.24, Math.hypot(dy, dz) + 0.06, 0.09, FARBE.holz, { p: [x, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], r: [Math.atan2(dz, dy), 0, 0] }, 0.03);
    }
  }
  // Trennwand mit offenem Durchgang
  b.quader(0.14, HOCH, 0.62, "#fbf1dc", { p: [TRENNWAND, HOCH / 2, HINTEN + 0.31] }, 0.01).quader(0.2, HOCH, 0.09, FARBE.holz, { p: [TRENNWAND, HOCH / 2, HINTEN + 0.64] }, 0.03);
  // Stufe zum Garten
  b.quader(1.5, 0.1, 0.42, FARBE.holzHell, { p: [3.1, -0.15, VORN + 0.5] }, 0.03).quader(1.02, 0.03, 0.5, FARBE.petrol, { p: [3.1, 0.015, 0.98] }, 0.01).quader(0.86, 0.03, 0.36, "#4fa7a4", { p: [3.1, 0.022, 0.98] }, 0.01);
  // Schornstein
  const [sx, sy, sz] = SCHORNSTEIN;
  b.quader(0.42, 1.0, 0.42, "#b5614c", { p: [sx, sy - 0.56, sz] }, 0.03).quader(0.54, 0.12, 0.54, FARBE.creme, { p: [sx, sy - 0.08, sz] }, 0.03).rohr(0.1, 0.12, 0.16, FARBE.ziegel, { p: [sx, sy + 0.04, sz] }, 10);
}

/** Einrichtung, die nichts misst und nichts tut: niedrig und ruhig, damit die Geräte vorn stehen */
function einrichtung(b: Bau): void {
  // Teppich
  b.rohr(0.98, 0.98, 0.03, "#e7c98f", { p: [-1.75, 0.012, 0.42] }, 40).rohr(0.84, 0.84, 0.03, FARBE.petrol, { p: [-1.75, 0.018, 0.42] }, 40).rohr(0.56, 0.56, 0.03, "#4fa7a4", { p: [-1.75, 0.024, 0.42] }, 40).rohr(0.22, 0.22, 0.03, "#f2dfb4", { p: [-1.75, 0.03, 0.42] }, 24);
  // Kommode unter dem Fenster
  const k = FENSTER.x;
  b.quader(1.5, 0.5, 0.36, FARBE.holzHell, { p: [k, 0.33, HINTEN + 0.2] }, 0.03).quader(1.6, 0.06, 0.42, FARBE.holz, { p: [k, 0.6, HINTEN + 0.22] }, 0.02);
  for (const s of [-1, 1]) b.quader(0.68, 0.4, 0.03, "#f0cb95", { p: [k + s * 0.36, 0.33, HINTEN + 0.39] }, 0.02).kugel(0.035, FARBE.messing, { p: [k + s * 0.36, 0.36, HINTEN + 0.42] }, 8).quader(0.06, 0.1, 0.06, FARBE.holzDunkel, { p: [k + s * 0.66, 0.05, HINTEN + 0.3] }, 0);
  // Zimmerpflanze in der Ecke
  b.profil([[0, 0], [0.15, 0], [0.2, 0.3], [0.17, 0.3], [0, 0.28]], FARBE.ziegel, { p: [-3.98, 0.01, -0.62] });
  for (let i = 0; i < 9; i++) { const w = i * 2.4; b.kugel(0.13, i % 2 ? FARBE.laub : FARBE.laubHell, { p: [-3.98 + Math.cos(w) * 0.15, 0.5 + i * 0.055, -0.62 + Math.sin(w) * 0.13], r: [0.4, w, 0.6], s: [0.5, 1.3, 0.24] }, 8); }
  // Sessel mit Kissen, daneben ein Tischchen mit Buch und Tasse
  const s: V3 = [-3.38, 0, 0.42];
  b.quader(0.92, 0.32, 0.78, "#d9694f", { p: [s[0], 0.27, s[2]] }, 0.1).quader(0.26, 0.86, 0.82, FARBE.rot, { p: [s[0] - 0.42, 0.55, s[2]], r: [0, 0, 0.12] }, 0.11);
  for (const q of [-1, 1]) b.quader(0.84, 0.3, 0.2, FARBE.rot, { p: [s[0] + 0.02, 0.46, s[2] + q * 0.38] }, 0.09);
  b.quader(0.12, 0.34, 0.4, FARBE.gelb, { p: [s[0] - 0.2, 0.58, s[2] - 0.05], r: [0, 0.1, 0.3] }, 0.06);
  for (const [dx, dz] of [[-0.36, 0.3], [0.36, 0.3], [0.36, -0.3]]) b.rohr(0.04, 0.03, 0.12, FARBE.holzDunkel, { p: [s[0] + dx, 0.06, s[2] + dz] }, 7);
  b.rohr(0.27, 0.27, 0.05, FARBE.holzHell, { p: [-1.75, 0.38, 0.5] }, 22).rohr(0.05, 0.13, 0.36, FARBE.holz, { p: [-1.75, 0.2, 0.5] }, 10);
  b.quader(0.24, 0.045, 0.18, FARBE.blau, { p: [-1.82, 0.43, 0.5], r: [0, 0.4, 0] }, 0.01).quader(0.22, 0.03, 0.16, FARBE.papier, { p: [-1.82, 0.462, 0.5], r: [0, 0.4, 0] }, 0.005).rohr(0.055, 0.045, 0.1, FARBE.weiss, { p: [-1.6, 0.455, 0.53] }, 12);
  // Flur: Haken mit Mantel an der Seitenwand, Schuhe, Schirmständer
  b.quader(0.05, 0.12, 0.8, FARBE.holz, { p: [RECHTS - 0.03, 1.42, -0.75] }, 0.02);
  for (const z of [-1.0, -0.75, -0.5]) b.kugel(0.04, FARBE.messing, { p: [RECHTS - 0.08, 1.4, z] }, 8);
  b.quader(0.12, 0.72, 0.34, FARBE.gelb, { p: [RECHTS - 0.11, 1.05, -0.52] }, 0.06);
  b.rohr(0.12, 0.1, 0.34, FARBE.petrolDunkel, { p: [4.08, 0.17, 0.32] }, 14).rohr(0.02, 0.02, 0.66, FARBE.holzDunkel, { p: [4.1, 0.42, 0.32], r: [0, 0, 0.12] }, 6).kegel(0.07, 0.42, FARBE.rot, { p: [4.05, 0.42, 0.34], r: [Math.PI, 0, 0.1] }, 8);
}

/** Kleines Bild im Rahmen */
function bild(b: Bau, x: number, y: number, h: number, hinter: string, vorn: string): void {
  const z = HINTEN + 0.03;
  b.quader(h * 1.25, h, 0.05, FARBE.holz, { p: [x, y, z] }, 0.02).quader(h * 1.05, h * 0.8, 0.02, hinter, { p: [x, y, z + 0.025] }, 0).platte([[-h * 0.52, -h * 0.4], [h * 0.52, -h * 0.4], [h * 0.52, -h * 0.05], [h * 0.12, h * 0.16], [-h * 0.2, -h * 0.12]], 0.01, vorn, { p: [x, y, z + 0.04] });
}

const huegel = (x: number, z: number): number => (z < -6.5 ? Math.min(2.6, (-6.5 - z) * 0.24) * (0.75 + 0.35 * Math.sin(x * 0.33)) : 0);

function garten(b: Bau): void {
  let k = 1;
  // Baumreihe am Horizont: in der Mitte niedriger, damit über dem Dach Himmel bleibt
  for (let i = 0; i < 34; i++) {
    const x = -21 + (i % 17) * 2.6 + zufall(i) * 1.5;
    const z = -7 - Math.floor(i / 17) * 2.6 - zufall(i * 9) * 1.4;
    baum(b, x, z, BODEN + huegel(x, z) * 0.9, (Math.abs(x) < 6 ? 0.75 : 1.05) + zufall(i * 4) * 0.5, k++);
  }
  baum(b, -6.6, -2.6, BODEN, 1.5, 1);
  baum(b, 7.0, -3.2, BODEN, 1.55, 3);
  baum(b, 8.6, -1.2, BODEN, 1.2, 2);
  baum(b, -8.4, 0.2, BODEN, 1.25, 3);
  for (const [x, z, g] of [[-5.15, -0.2, 0.9], [-5.3, 0.75, 1.1], [5.5, -1.3, 1.2], [6.3, 0.2, 0.9], [-6.5, 1.8, 1], [7.3, 1.6, 1.1], [-3.7, -3.6, 1.3], [-1.9, -4.4, 1], [2.4, -4.2, 1.1], [4.6, -3.6, 1.2]]) busch(b, x, z, BODEN, g, k++);
  // Weg zur Stufe und hinter der Haustür
  for (let i = 0; i < 9; i++) b.rohr(0.27, 0.3, 0.06, i % 2 ? "#d9cfae" : FARBE.sand, { p: [3.2 + i * 0.3 + Math.sin(i * 1.9) * 0.12, BODEN + 0.02, 2.35 + i * 0.36] }, 9);
  for (let i = 0; i < 7; i++) b.rohr(0.3, 0.32, 0.06, i % 2 ? "#d9cfae" : FARBE.sand, { p: [3.45 + Math.sin(i * 1.4) * 0.16, BODEN + 0.02, -1.95 - i * 0.55] }, 9);
  zaun(b, [-9.5, 2.9], [-4.9, 3.3], BODEN, 0.95);
  zaun(b, [6.4, 3.1], [10.4, 2.7], BODEN, 0.95);
  // Regentonne am Fallrohr, Beet mit Karotten
  fass(b, RECHTS + 0.52, BODEN, -0.4, 1);
  b.quader(1.5, 0.2, 0.7, FARBE.holz, { p: [-5.75, BODEN + 0.08, 2.35] }, 0.03).quader(1.36, 0.06, 0.56, FARBE.erdeDunkel, { p: [-5.75, BODEN + 0.18, 2.35] }, 0.02);
  for (let i = 0; i < 8; i++) { const [x, z] = [-6.25 + (i % 4) * 0.34, 2.22 + Math.floor(i / 4) * 0.27]; b.kegel(0.05, 0.12, FARBE.orange, { p: [x, BODEN + 0.24, z], r: [Math.PI, 0, 0] }, 7).kegel(0.09, 0.26, i % 2 ? FARBE.laub : FARBE.laubHell, { p: [x, BODEN + 0.4, z] }, 5); }
  // Briefkasten
  b.quader(0.08, 0.8, 0.08, FARBE.holzDunkel, { p: [5.4, BODEN + 0.4, 2.0] }, 0.01).quader(0.34, 0.26, 0.42, FARBE.blau, { p: [5.4, BODEN + 0.9, 2.0], r: [0, 0.35, 0] }, 0.09).quader(0.04, 0.2, 0.03, FARBE.rot, { p: [5.6, BODEN + 1.02, 2.08] }, 0);
  fels(b, -7.4, 2.9, BODEN + 0.05, 0.3);
  fels(b, 6.9, 2.5, BODEN + 0.05, 0.24);
  for (let i = 0; i < 46; i++) { const x = -9 + zufall(i * 11) * 18; const z = 2.0 + zufall(i * 7) * 3.6; if (Math.abs(x - 4.2 - (z - 2.3) * 0.8) > 0.9 && !(x < -4.9 && x > -6.7 && z < 2.8)) blume(b, x, z, BODEN, i); }
}

export function baueHaus(mat: THREE.Material, { wohnbild, flurbild }: { wohnbild: boolean; flurbild: boolean }): THREE.Group {
  const gruppe = new THREE.Group();
  const boden = wiese(56, 30, mat, { hoehe: huegel });
  boden.position.y = BODEN;
  boden.position.z = -3;
  // `wiese` misst von der Mitte: Hügel erst hinter dem Haus
  const p = boden.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, huegel(p.getX(i), p.getZ(i) - 3));
  boden.geometry.computeVertexNormals();
  const drin = new Bau();
  schale(drin);
  dach(drin);
  einrichtung(drin);
  if (flurbild) bild(drin, 2.42, 2.42, 0.42, "#bfe3ea", FARBE.laub);
  if (wohnbild) bild(drin, -0.75, 1.95, 0.5, "#fbe3b0", FARBE.petrol);
  const draussen = new Bau();
  garten(draussen);
  gruppe.add(boden, drin.netz(mat), draussen.netz(mat));
  return gruppe;
}

// ------------------------------------------------------------------ Geräte

/** Ein Gerät in der Szene: `feld` ist seine Hülle in Weltmaß für das Schildchen. Die Stellgrößen gehen von 0 bis 1. */
export interface GeraetTeil {
  gruppe: THREE.Group;
  feld: THREE.Box3;
}
const feld = (x: number, y: number, z: number, b: number, h: number): THREE.Box3 => new THREE.Box3(new THREE.Vector3(x - b / 2, y - h / 2, z), new THREE.Vector3(x + b / 2, y + h / 2, z + 0.02));
const setze = (gruppe: THREE.Group, ...teile: THREE.Object3D[]): THREE.Group => { gruppe.add(...teile); return gruppe; };
const ohneSchatten = <T extends THREE.Object3D>(o: T): T => { o.castShadow = o.receiveShadow = false; return o; };
/** Farbiger Schein, der auch auf hellen Wänden zu sehen ist (nicht additiv) */
const warmerSchein = (farbe: string, radius: number): ReturnType<typeof schein> => {
  const s = schein(farbe, radius, 0);
  s.material.blending = THREE.NormalBlending;
  return s;
};

export interface Thermometer extends GeraetTeil { saeule: (grad: number) => void }
export function thermometer(mat: THREE.Material, egal: boolean): Thermometer {
  const f = toene(egal, WAND.wohnen[0]);
  const [x, y, z] = [-1.42, 1.62, HINTEN + 0.05];
  const b = new Bau();
  b.quader(0.62, 1.42, 0.08, f(FARBE.holz), {}, 0.05).quader(0.54, 1.34, 0.04, f(FARBE.papier), { p: [0, 0, 0.04] }, 0.03);
  // Skala von −10 bis 35 Grad: Strich alle 5 Grad, lang alle 10 Grad
  const yVon = (grad: number) => -0.42 + ((grad + 10) / 45) * 0.98;
  for (let g = -10; g <= 35; g += 5) b.quader(g % 10 ? 0.08 : 0.13, g === 0 ? 0.028 : 0.016, 0.01, f(g === 0 ? FARBE.blauDunkel : FARBE.tinte), { p: [-0.045 + (g % 10 ? 0.04 : 0.065), yVon(g), 0.066] }, 0);
  b.quader(0.03, yVon(0) - yVon(-10), 0.01, f(FARBE.blau), { p: [-0.235, (yVon(0) + yVon(-10)) / 2, 0.066] }, 0).quader(0.03, yVon(35) - yVon(25), 0.01, f(FARBE.rot), { p: [-0.235, (yVon(35) + yVon(25)) / 2, 0.066] }, 0);
  b.rohr(0.062, 0.062, 1.08, f("#ffffff"), { p: [-0.14, 0.05, 0.075], s: [1, 1, 0.5] }, 12).kugel(0.115, f(FARBE.fehler), { p: [-0.14, -0.53, 0.085], s: [1, 1, 0.6] });
  const saeule = ohneSchatten(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1, 10).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: f(FARBE.fehler), roughness: 0.4 })));
  saeule.position.set(-0.14, -0.5, 0.1);
  const gruppe = setze(new THREE.Group(), b.netz(mat), saeule);
  if (!egal) for (const g of [0, 20]) { const zahl = aufschrift(String(g), 0.2); zahl.position.set(0.175, yVon(g), 0.075); gruppe.add(zahl); }
  gruppe.position.set(x, y, z);
  return { gruppe, feld: feld(x, y, z, 0.62, 1.42), saeule: (grad) => { saeule.scale.y = Math.max(0.03, yVon(Math.max(-12, Math.min(37, grad))) + 0.5); } };
}

export interface Fenster extends GeraetTeil { auf: (t: number) => void; wehe: (zeit: number, t: number) => void }
export function fenster(mat: THREE.Material, egal: boolean): Fenster {
  const f = toene(egal, WAND.wohnen[0]);
  const { x, y, b: breit, h } = FENSTER;
  const z = HINTEN;
  const rahmen = new Bau();
  for (const s of [-1, 1]) rahmen.quader(0.12, h + 0.2, 0.26, f(FARBE.weiss), { p: [s * (breit / 2 + 0.03), 0, -0.05] }, 0.02).quader(breit + 0.18, 0.12, 0.26, f(FARBE.weiss), { p: [0, s * (h / 2 + 0.04), -0.05] }, 0.02);
  rahmen.quader(breit + 0.34, 0.07, 0.36, f(FARBE.holz), { p: [0, -h / 2 - 0.08, 0.04] }, 0.02);
  // Blumentöpfe auf der Fensterbank
  for (const [dx, art] of [[-0.5, 0], [0.52, 1]] as const) {
    rahmen.profil([[0, 0], [0.07, 0], [0.095, 0.13], [0, 0.13]], f(FARBE.ziegel), { p: [dx, -h / 2 - 0.045, 0.13] }, 12);
    for (let i = 0; i < 4; i++) rahmen.kugel(0.05, f(i === 3 ? (art ? FARBE.gelb : FARBE.rosa) : FARBE.laub), { p: [dx + Math.cos(i * 2) * 0.045, -h / 2 + 0.12 + i * 0.025, 0.13 + Math.sin(i * 2) * 0.04] }, 8);
  }
  rahmen.rohr(0.028, 0.028, breit + 0.95, f(FARBE.messing), { p: [0, h / 2 + 0.24, 0.16], r: [0, 0, Q] }, 8);
  for (const s of [-1, 1]) rahmen.kugel(0.06, f(FARBE.messing), { p: [s * (breit / 2 + 0.48), h / 2 + 0.24, 0.16] }, 10);
  // Zwei Flügel, außen angeschlagen, öffnen in den Raum
  const glas = new THREE.MeshStandardMaterial({ color: "#d6f1fa", transparent: true, opacity: 0.34, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const fluegel = [-1, 1].map((s) => {
    const g = new THREE.Group();
    const w = breit / 2 - 0.02;
    const r = new Bau();
    for (const [dx, bb, hh, dy] of [[0.05, 0.09, h - 0.06, 0], [w - 0.045, 0.09, h - 0.06, 0], [w / 2, w, 0.09, h / 2 - 0.07], [w / 2, w, 0.09, -h / 2 + 0.07], [w / 2, w, 0.045, 0.02]]) r.quader(bb, hh, 0.07, f(FARBE.weiss), { p: [-s * dx, dy, 0] }, 0.015);
    r.quader(0.035, 0.16, 0.06, f(FARBE.messing), { p: [-s * (w - 0.045), -0.05, 0.05] }, 0.01);
    const scheibe = ohneSchatten(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.16), glas));
    scheibe.position.x = -s * (w / 2);
    g.add(r.netz(mat), scheibe);
    g.position.set((s * breit) / 2, 0, 0.02);
    return g;
  });
  // Vorhang: zwei Bahnen in EINEM Netz, die Ecken bewegt `wehe`
  const [spalten, zeilen] = [8, 9];
  const stoff = new THREE.PlaneGeometry(1, 1, spalten * 2 + 1, zeilen);
  const farben = new Float32Array(stoff.attributes.position.count * 3);
  const [hell, dunkel] = [new THREE.Color(f("#f6a35f")), new THREE.Color(f(FARBE.creme))];
  stoff.setAttribute("color", new THREE.BufferAttribute(farben, 3));
  // Zwischen beiden Bahnen liegt eine leere Spalte
  const index: number[] = [];
  const reihe = spalten * 2 + 2;
  for (let r = 0; r < zeilen; r++) for (let c = 0; c < reihe - 1; c++) if (c !== spalten) { const a = r * reihe + c; index.push(a, a + reihe, a + 1, a + 1, a + reihe, a + reihe + 1); }
  stoff.setIndex(index);
  for (let r = 0; r <= zeilen; r++) for (let c = 0; c < reihe; c++) (r >= zeilen - 1 || c % 3 === 1 ? dunkel : hell).toArray(farben, (r * reihe + c) * 3);
  const vorhang = new THREE.Mesh(stoff, mat);
  vorhang.castShadow = vorhang.receiveShadow = true;
  const wehe = (zeit: number, t: number) => {
    const p = stoff.attributes.position;
    for (let r = 0; r <= zeilen; r++) for (let c = 0; c < reihe; c++) {
      const s = c <= spalten ? -1 : 1;
      const u = (c <= spalten ? c : c - spalten - 1) / spalten;
      const v = r / zeilen;
      const wind = t * v * v;
      const welle = Math.sin(zeit * 3.1 - v * 3.4 + u * 1.5 + s * 0.8);
      const px = s * (breit / 2 + 0.42 - (s < 0 ? u : 1 - u) * 0.46) - s * wind * (0.16 + 0.1 * Math.sin(zeit * 1.7 + s));
      p.setXYZ(r * reihe + c, px, h / 2 + 0.22 - v * (h + 0.42 - wind * 0.2), 0.19 + Math.sin(u * Math.PI * 4) * 0.035 + wind * (0.36 + 0.17 * welle));
    }
    p.needsUpdate = true;
    stoff.computeVertexNormals();
  };
  wehe(0, 0);
  const gruppe = setze(new THREE.Group(), rahmen.netz(mat), ...fluegel, vorhang);
  gruppe.position.set(x, y, z);
  return { gruppe, wehe, feld: feld(x, y, z, breit + 0.8, h + 0.4), auf: (t) => fluegel.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * t * 1.32; }) };
}

export interface Lampe extends GeraetTeil {
  an: (t: number) => void;
  schwing: (w: number) => void;
  /** Tageslicht 0 bis 1: Im Dunkeln wirkt die Lampe stärker. */
  umgebung: (hell: number) => void;
}
export function lampe(mat: THREE.Material, egal: boolean, imFlur: boolean): Lampe {
  const f = toene(egal, imFlur ? WAND.flur[0] : WAND.wohnen[0]);
  const [x, z] = [imFlur ? 2.2 : -0.6, imFlur ? -0.3 : -0.35];
  const unten = 2.12;
  const b = new Bau();
  b.rohr(0.1, 0.12, 0.05, f(FARBE.messing), { p: [0, -0.02, 0] }, 14).rohr(0.014, 0.014, HOCH - unten - 0.2, f(FARBE.dunkel), { p: [0, -(HOCH - unten - 0.2) / 2, 0] }, 6);
  const tief = unten - HOCH;
  b.profil([[0.045, 0.3], [0.1, 0.27], [0.18, 0.18], [0.36, 0.02], [0.375, 0], [0.34, 0.01], [0.16, 0.17], [0.05, 0.25]], f(FARBE.rot), { p: [0, tief, 0] }, 26).ring(0.365, 0.018, f(FARBE.creme), { p: [0, tief + 0.005, 0], r: [Q, 0, 0] });
  const birne = leuchtMaterial("#fff1c4", 0);
  const kugel = ohneSchatten(new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), birne));
  kugel.position.y = tief - 0.01;
  const [aus, an] = [new THREE.Color(f("#b9bdb9")), new THREE.Color("#ffe9a8")];
  // Lichtkegel und Schein, dazu ein warmes Licht ohne Schatten
  const strahl = ohneSchatten(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 1.05, 1.98, 28, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: "varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying float h; uniform float t; void main(){ gl_FragColor = vec4(1., .86, .45, t * .3 * h * h); }",
  })));
  strahl.position.y = tief - 1.0;
  strahl.renderOrder = 3;
  const glanz = warmerSchein("#ffd867", 0.95);
  glanz.position.set(0, tief - 0.02, 0.2);
  const fleck = warmerSchein("#ffdf8a", 1.15);
  fleck.rotation.x = -Q;
  fleck.position.y = -HOCH + 0.04;
  const licht = new THREE.PointLight("#ffbe78", 0, 7.5, 1.5);
  licht.position.set(0, tief - 0.25, 0.35);
  const pendel = setze(new THREE.Group(), b.netz(mat), kugel, strahl, glanz);
  const gruppe = setze(new THREE.Group(), pendel, fleck, licht);
  gruppe.position.set(x, HOCH, z);
  let [stand, tag] = [0, 1];
  const leuchte = () => {
    const kraft = 1 - tag * 0.55;
    glanz.material.opacity = stand * 0.62;
    fleck.material.opacity = stand * 0.55 * kraft;
    licht.intensity = stand * 10 * kraft;
  };
  return {
    gruppe, feld: feld(x, unten + 0.1, z, 0.78, 0.5),
    umgebung: (hell) => { tag = hell; leuchte(); },
    schwing: (w) => { pendel.rotation.z = w; },
    an: (t) => {
      birne.color.copy(aus).lerp(an, t);
      birne.emissive.copy(an);
      birne.emissiveIntensity = t * 1.1;
      strahl.material.uniforms.t.value = t;
      stand = t;
      leuchte();
      strahl.visible = glanz.visible = fleck.visible = t > 0.01;
    },
  };
}

export interface Heizung extends GeraetTeil { an: (t: number) => void; zeit: { value: number } }
export function heizung(mat: THREE.Material, egal: boolean): Heizung {
  const f = toene(egal, WAND.wohnen[0]);
  const [x, y, z] = [-0.28, 0.5, HINTEN + 0.18];
  const rippen = new Bau();
  for (let i = 0; i < 8; i++) rippen.quader(0.145, 0.72, 0.16, "#ffffff", { p: [-0.595 + i * 0.17, 0, 0] }, 0.06);
  for (const h of [-0.27, 0.27]) rippen.rohr(0.045, 0.045, 1.3, "#ffffff", { p: [0, h, -0.02], r: [0, 0, Q] }, 8);
  const glut = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  const fuss = new Bau();
  for (const s of [-1, 1]) fuss.rohr(0.03, 0.03, 0.18, f(FARBE.metall), { p: [s * 0.5, -0.42, 0] }, 8);
  fuss.rohr(0.028, 0.028, 0.5, f(FARBE.metallHell), { p: [0.72, -0.24, -0.02] }, 8).rohr(0.07, 0.07, 0.16, f(FARBE.weiss), { p: [0.76, 0.27, 0], r: [0, 0, Q] }, 12).rohr(0.075, 0.075, 0.03, f(FARBE.rot), { p: [0.82, 0.27, 0], r: [0, 0, Q] }, 12);
  const [kalt, warm] = [new THREE.Color(f("#e4e9ea")), new THREE.Color("#ff9a62")];
  const zeit = { value: 0.6 };
  const waerme = ohneSchatten(new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.05), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { zeit, t: { value: 0 } },
    vertexShader: "varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `varying vec2 q; uniform float zeit, t;
      void main(){
        float x = q.x * 4. + sin(q.y * 7. - zeit * 2.6 + floor(q.x * 4.) * 1.3) * .17 * (.4 + q.y);
        float linie = smoothstep(.19, .07, abs(fract(x) - .5));
        float hoch = smoothstep(0., .12, q.y) * (1. - smoothstep(.45, 1., q.y));
        gl_FragColor = vec4(.93, .36, .12, linie * hoch * t * .85);
        #include <colorspace_fragment>
      }`,
  })));
  waerme.position.set(0, 0.92, 0.02);
  waerme.renderOrder = 3;
  const glanz = warmerSchein("#ff8a3d", 1.05);
  glanz.scale.y = 0.62;
  glanz.position.set(0, 0.05, -0.1);
  const licht = new THREE.PointLight("#ff8a4a", 0, 3.2, 1.6);
  licht.position.set(0, -0.1, 0.8);
  const gruppe = setze(new THREE.Group(), rippen.netz(glut), fuss.netz(mat), waerme, glanz, licht);
  gruppe.position.set(x, y, z);
  return {
    gruppe, zeit, feld: feld(x, y, z, 1.5, 0.84),
    an: (t) => {
      glut.color.copy(kalt).lerp(warm, t);
      glut.emissive.set("#ff4d14");
      glut.emissiveIntensity = t * 0.55;
      waerme.material.uniforms.t.value = t;
      glanz.material.opacity = t * 0.55;
      licht.intensity = t * 2.6;
      waerme.visible = glanz.visible = t > 0.01;
    },
  };
}

export interface Uhr extends GeraetTeil { stelle: (stunde: number) => void }
export function uhr(mat: THREE.Material, egal: boolean): Uhr {
  const f = toene(egal, WAND.wohnen[0]);
  const [x, y, z] = [0.32, 2.06, HINTEN + 0.05];
  const b = new Bau();
  b.rohr(0.42, 0.42, 0.09, f(FARBE.holz), { r: [Q, 0, 0] }, 36).rohr(0.35, 0.35, 0.04, f(FARBE.papier), { p: [0, 0, 0.04], r: [Q, 0, 0] }, 36);
  for (let i = 0; i < 12; i++) { const w = (i * Math.PI) / 6; b.quader(i % 3 ? 0.018 : 0.034, i % 3 ? 0.045 : 0.085, 0.01, f(FARBE.tinte), { p: [Math.sin(w) * 0.29, Math.cos(w) * 0.29, 0.065], r: [0, 0, -w] }, 0); }
  b.quader(0.2, 0.1, 0.05, f(FARBE.holzDunkel), { p: [0, 0.45, 0] }, 0.03);
  const zeiger = (l: number, d: number, farbe: string, tiefe: number) => { const q = new Bau().quader(d, l, 0.02, f(farbe), { p: [0, l / 2 - 0.05, tiefe] }, 0.008).rohr(0.035, 0.035, 0.03, f(farbe), { p: [0, 0, tiefe], r: [Q, 0, 0] }, 12).netz(mat); return ohneSchatten(q); };
  const [klein, gross] = [zeiger(0.24, 0.045, FARBE.tinte, 0.075), zeiger(0.33, 0.028, FARBE.rot, 0.09)];
  const gruppe = setze(new THREE.Group(), b.netz(mat), klein, gross);
  gruppe.position.set(x, y, z);
  return { gruppe, feld: feld(x, y, z, 0.86, 0.9), stelle: (stunde) => { klein.rotation.z = (-stunde * Math.PI) / 6; gross.rotation.z = -stunde * Math.PI * 2; } };
}

export interface Melder extends GeraetTeil { an: (t: number) => void; puls: (zeit: number, t: number) => void }
export const MELDER_MITTE = new THREE.Vector3(2.95, 0, 0.42);
export function melder(mat: THREE.Material, egal: boolean): Melder {
  const f = toene(egal, WAND.flur[0]);
  const [x, y, z] = [1.42, 2.45, HINTEN + 0.06];
  const b = new Bau();
  b.quader(0.36, 0.3, 0.12, f(FARBE.weiss), { p: [0, 0.03, 0] }, 0.06).quader(0.1, 0.12, 0.1, f(FARBE.metallHell), { p: [0, 0.2, 0] }, 0.02);
  const linse = leuchtMaterial(f(FARBE.metallDunkel), 0);
  const auge = ohneSchatten(new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 12), linse));
  auge.position.set(0, -0.02, 0.08);
  auge.scale.y = 0.85;
  const [aus, an] = [new THREE.Color(f("#5d6f80")), new THREE.Color("#28a7ff")];
  const gruppe = setze(new THREE.Group(), b.netz(mat), auge);
  gruppe.position.set(x, y, z);
  // Erfassungsbereich: Kegel vom Melder zum Boden, Ringe um die Mitte
  const ziel = MELDER_MITTE.clone().sub(gruppe.position);
  const kegel = ohneSchatten(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: "attribute float nah; varying float n; void main(){ n = nah; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying float n; uniform float t; void main(){ gl_FragColor = vec4(.12, .5, .85, (.03 + .16 * t) * (.25 + .75 * n * n)); }",
  })));
  const [orte, nah]: [number[], number[]] = [[], []];
  const rand = (i: number): V3 => { const w = (i / 30) * Math.PI * 2; return [ziel.x + Math.cos(w) * 1.02, ziel.y + 0.03, ziel.z + Math.sin(w) * 0.8]; };
  for (let i = 0; i < 30; i++) { orte.push(0, -0.03, 0.12, ...rand(i), ...rand(i + 1)); nah.push(1, 0, 0); }
  kegel.geometry.setAttribute("position", new THREE.Float32BufferAttribute(orte, 3));
  kegel.geometry.setAttribute("nah", new THREE.Float32BufferAttribute(nah, 1));
  kegel.renderOrder = 2;
  const ring = ohneSchatten(new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.66), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, zeit: { value: 0.4 } },
    vertexShader: "varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `varying vec2 q; uniform float t, zeit;
      void main(){ float r = length(q); float w = smoothstep(.13, .02, abs(fract(r * 1.8 - zeit * .55) - .5) * .5); float rand = smoothstep(.05, .015, abs(r - .95));
        gl_FragColor = vec4(.1, .47, .84, (w * t * .75 * (1. - r) + rand * (.35 + .5 * t)) * step(r, 1.)); #include <colorspace_fragment>
      }`.replace("#include", "\n#include"),
  })));
  ring.rotation.x = -Q;
  ring.position.copy(ziel).setY(ziel.y + 0.035);
  ring.renderOrder = 2;
  if (!egal) gruppe.add(kegel, ring);
  return {
    gruppe, feld: feld(x, y + 0.03, z, 0.38, 0.36),
    an: (t) => { linse.color.copy(aus).lerp(an, t); linse.emissive.copy(an); linse.emissiveIntensity = t * 0.9; kegel.material.uniforms.t.value = t; ring.material.uniforms.t.value = t; },
    puls: (zeit, t) => { if (t > 0) ring.material.uniforms.zeit.value = zeit; },
  };
}

export interface Anzeige extends GeraetTeil { zeige: (text: string) => void; schub: (t: number) => void }
export function anzeige(mat: THREE.Material, egal: boolean): Anzeige {
  const f = toene(egal, WAND.flur[0]);
  const [x, y, z] = [1.98, 1.5, HINTEN + 0.06];
  const [breit, hoch] = [1.64, 0.88];
  const b = new Bau();
  b.quader(breit + 0.16, hoch + 0.16, 0.1, f(FARBE.petrolDunkel), {}, 0.07).quader(breit + 0.04, hoch + 0.04, 0.04, f("#0e2226"), { p: [0, 0, 0.045] }, 0.03);
  for (const s of [-1, 1]) b.kugel(0.028, f(FARBE.messing), { p: [s * (breit / 2 + 0.02), -hoch / 2 - 0.02, 0.055] }, 8);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round((512 * hoch) / breit);
  const g = c.getContext("2d")!;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const schirm = ohneSchatten(new THREE.Mesh(new THREE.PlaneGeometry(breit, hoch), egal ? new THREE.MeshStandardMaterial({ map }) : new THREE.MeshBasicMaterial({ map, toneMapped: false })));
  schirm.position.z = 0.07;
  const zeige = (text: string) => {
    const [w, h] = [c.width, c.height];
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, f(text ? "#17383d" : "#1b3034"));
    v.addColorStop(1, f(text ? "#0d2529" : "#14262a"));
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    if (text) {
      g.font = "800 100px \"DM Sans Variable\", system-ui, sans-serif";
      const gross = Math.min(178, (100 * (w - 44)) / Math.max(1, g.measureText(text).width));
      g.font = `800 ${gross}px "DM Sans Variable", system-ui, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.shadowColor = "rgba(120, 255, 190, .55)";
      g.shadowBlur = 16;
      g.fillStyle = "#b6ffd6";
      g.fillText(text, w / 2, h / 2 + gross * 0.05);
      g.shadowBlur = 0;
    }
    map.needsUpdate = true;
  };
  zeige("");
  const gruppe = setze(new THREE.Group(), b.netz(mat), schirm);
  gruppe.position.set(x, y, z);
  return { gruppe, zeige, schub: (t) => gruppe.scale.setScalar(1 + 0.07 * t), feld: feld(x, y, z, breit + 0.16, hoch + 0.16) };
}

export interface Alarm extends GeraetTeil { an: (t: number) => void; puls: (zeit: number, t: number) => void }
export function alarm(mat: THREE.Material, egal: boolean): Alarm {
  const f = toene(egal, WAND.flur[0]);
  const [x, y, z] = [TUER.x, 2.45, HINTEN + 0.08];
  const b = new Bau();
  b.quader(0.5, 0.12, 0.2, f(FARBE.weiss), { p: [0, -0.16, 0.02] }, 0.05).rohr(0.17, 0.19, 0.06, f(FARBE.metall), { p: [0, -0.08, 0.04] }, 20);
  const glas = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  const haube = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 14, 0, Math.PI * 2, 0, Q).scale(1, 1.35, 1), glas);
  haube.position.set(0, -0.05, 0.04);
  haube.castShadow = true;
  const [aus, an] = [new THREE.Color(f("#9a5a52")), new THREE.Color("#ff2e1f")];
  const wellen = ohneSchatten(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, zeit: { value: 0.35 } },
    vertexShader: "varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `varying vec2 q; uniform float t, zeit;
      void main(){ float r = length(q); float w = smoothstep(.16, .05, abs(fract(r * 2.1 - zeit * .8) - .5)); 
        gl_FragColor = vec4(.86, .14, .09, w * t * smoothstep(.2, .32, r) * smoothstep(1., .45, r) * .95);
        #include <colorspace_fragment>
      }`,
  })));
  wellen.position.set(0, 0.03, 0.14);
  wellen.renderOrder = 3;
  const glanz = warmerSchein("#ff3a26", 0.7);
  glanz.position.set(0, 0.03, 0.12);
  const licht = new THREE.PointLight("#ff4a36", 0, 4.5, 1.5);
  licht.position.set(-0.45, -0.3, 1.2);
  const gruppe = setze(new THREE.Group(), b.netz(mat), haube, glanz, wellen, licht);
  gruppe.position.set(x, y, z);
  /** Ruhiges Auf und Ab, knapp ein Mal je Sekunde */
  const stell = (t: number, kraft: number) => {
    glas.color.copy(aus).lerp(an, t);
    glas.emissive.copy(an);
    glas.emissiveIntensity = t * (0.35 + 0.65 * kraft);
    glanz.material.opacity = t * (0.35 + 0.4 * kraft);
    licht.intensity = t * (1.2 + 2 * kraft);
    wellen.material.uniforms.t.value = t;
    wellen.visible = glanz.visible = t > 0.01;
  };
  return { gruppe, feld: feld(x, y + 0.0, z, 0.52, 0.44), an: (t) => stell(t, 1), puls: (zeit, t) => { if (t > 0) { stell(t, 0.5 + 0.5 * Math.sin(zeit * 5.4)); wellen.material.uniforms.zeit.value = zeit; } } };
}

export interface Tuer extends GeraetTeil { auf: (t: number) => void }
export function tuer(mat: THREE.Material, egal: boolean): Tuer {
  const f = toene(egal, WAND.flur[0]);
  const { x, b: breit, h } = TUER;
  const rahmen = new Bau();
  for (const s of [-1, 1]) rahmen.quader(0.1, h + 0.08, 0.26, f(FARBE.weiss), { p: [s * (breit / 2 + 0.03), h / 2, -0.04] }, 0.02);
  rahmen.quader(breit + 0.18, 0.1, 0.26, f(FARBE.weiss), { p: [0, h + 0.03, -0.04] }, 0.02).quader(breit + 0.1, 0.03, 0.4, f(FARBE.steinHell), { p: [0, 0, -0.1] }, 0.01);
  // Türkontakt: Magnet am Blatt, Sensor am Rahmen
  rahmen.quader(0.2, 0.11, 0.1, f(FARBE.weiss), { p: [-0.18, h + 0.02, 0.12] }, 0.03);
  const blatt = new Bau();
  const [holz, dunkel] = [f("#3f8f7d"), f("#357a6b")];
  blatt.quader(breit - 0.04, h - 0.04, 0.08, holz, { p: [-breit / 2, h / 2, 0] }, 0.02);
  for (const s of [-1, 1]) for (const [dy, hh] of [[0.42, 0.56], [1.02, 0.42]]) blatt.quader(0.32, hh, 0.1, dunkel, { p: [-breit / 2 + s * 0.2, dy, 0] }, 0.03);
  blatt.rohr(0.16, 0.16, 0.1, f("#bfe6f0"), { p: [-breit / 2, 1.52, 0], r: [Q, 0, 0] }, 22).ring(0.165, 0.03, f(FARBE.messing), { p: [-breit / 2, 1.52, 0.05] }).kugel(0.055, f(FARBE.messing), { p: [-breit + 0.12, 0.88, 0.08] }, 12).quader(0.18, 0.09, 0.06, f(FARBE.weiss), { p: [-breit / 2 - 0.18, h - 0.1, 0.065] }, 0.02);
  const fluegel = setze(new THREE.Group(), blatt.netz(mat));
  fluegel.position.set(breit / 2, 0, 0);
  const lampe = leuchtMaterial(f("#5d6f80"), 0);
  const punkt = ohneSchatten(new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), lampe));
  punkt.position.set(-0.18, h + 0.02, 0.17);
  const [aus, an] = [new THREE.Color(f("#8fa0ad")), new THREE.Color("#28a7ff")];
  const gruppe = setze(new THREE.Group(), rahmen.netz(mat), fluegel, punkt);
  gruppe.position.set(x, 0, HINTEN);
  return { gruppe, feld: feld(x, h / 2 + 0.05, HINTEN, breit + 0.2, h + 0.1), auf: (t) => { fluegel.rotation.y = t * 1.5; lampe.color.copy(aus).lerp(an, t); lampe.emissive.copy(an); lampe.emissiveIntensity = t; } };
}

export interface Dachsensor extends GeraetTeil { an: (t: number) => void }
export function regensensor(mat: THREE.Material, egal: boolean): Dachsensor {
  const f = toene(egal, "#c4604a");
  const [x, y, z] = aufDach(2.15, 0.42);
  const b = new Bau();
  b.quader(0.12, 0.3, 0.12, f(FARBE.metall), { p: [0, 0.12, 0] }, 0.02).rohr(0.33, 0.29, 0.1, f(FARBE.weiss), { p: [0, 0.36, 0.06], r: [1.05, 0, 0] }, 26);
  const platte = leuchtMaterial("#ffffff", 0);
  const tropfen = new THREE.Shape();
  tropfen.moveTo(0, 0.2);
  tropfen.bezierCurveTo(0.03, 0.09, 0.13, 0.02, 0.13, -0.06);
  tropfen.absarc(0, -0.06, 0.13, 0, -Math.PI, true);
  tropfen.bezierCurveTo(-0.13, 0.02, -0.03, 0.09, 0, 0.2);
  const zeichen = ohneSchatten(new THREE.Mesh(new THREE.ShapeGeometry(tropfen, 10), platte));
  zeichen.position.set(0, 0.392, 0.112);
  zeichen.rotation.x = 1.05 - Q;
  const glanz = warmerSchein("#57b8ff", 0.62);
  glanz.position.set(0, 0.36, 0.2);
  const [aus, an] = [new THREE.Color(f("#93a4b0")), new THREE.Color("#1f8dff")];
  const gruppe = setze(new THREE.Group(), b.netz(mat), zeichen, glanz);
  gruppe.position.set(x, y, z);
  return { gruppe, feld: feld(x, y + 0.36, z, 0.66, 0.56), an: (t) => { platte.color.copy(aus).lerp(an, t); platte.emissive.copy(an); platte.emissiveIntensity = t * 0.6; glanz.material.opacity = t * 0.7; glanz.visible = t > 0.01; } };
}
export function lichtsensor(mat: THREE.Material, egal: boolean): Dachsensor {
  const f = toene(egal, "#c4604a");
  const [x, y, z] = aufDach(-2.95, 0.36);
  const b = new Bau();
  b.quader(0.12, 0.28, 0.12, f(FARBE.metall), { p: [0, 0.1, 0] }, 0.02).rohr(0.25, 0.28, 0.1, f(FARBE.weiss), { p: [0, 0.26, 0.02] }, 24);
  const strahlen = new Bau();
  for (let i = 0; i < 7; i++) { const w = (i / 6) * Math.PI; strahlen.quader(0.045, 0.13, 0.045, "#ffffff", { p: [Math.cos(w) * 0.36, 0.33 + Math.sin(w) * 0.34, 0.04], r: [0, 0, w - Q] }, 0.02); }
  const kuppel = leuchtMaterial("#ffffff", 0);
  const haube = ohneSchatten(new THREE.Mesh(new THREE.SphereGeometry(0.2, 22, 12, 0, Math.PI * 2, 0, Q), kuppel));
  haube.position.set(0, 0.3, 0.02);
  const strahl = ohneSchatten(strahlen.netz(kuppel));
  const [aus, an] = [new THREE.Color(f("#5c6a86")), new THREE.Color("#ffcf3f")];
  const gruppe = setze(new THREE.Group(), b.netz(mat), haube, strahl);
  gruppe.position.set(x, y, z);
  return { gruppe, feld: feld(x, y + 0.42, z, 0.8, 0.62), an: (hell) => { const t = egal ? 0 : hell; kuppel.color.copy(aus).lerp(an, t); kuppel.emissive.copy(kuppel.color); kuppel.emissiveIntensity = 0.15 + t * 0.6; } };
}

/** Schirm für die Figur, wenn sie im Regen wartet */
export function regenschirm(mat: THREE.Material): THREE.Mesh {
  const b = new Bau();
  b.rohr(0.018, 0.018, 1.0, FARBE.holzDunkel, { p: [0, 0.34, 0] }, 7);
  for (let i = 0; i < 8; i++) b.teil(new THREE.SphereGeometry(0.62, 5, 6, (i * Math.PI) / 4, Math.PI / 4, 0, 1.2), i % 2 ? FARBE.creme : FARBE.rot, { p: [0, 0.38, 0], s: [1, 0.75, 1], glatt: true });
  b.kugel(0.03, FARBE.messing, { p: [0, 0.86, 0] }, 8);
  return b.netz(mat);
}
