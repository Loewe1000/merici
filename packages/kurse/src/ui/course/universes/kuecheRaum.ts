/**
 * Raum und Möbel der Küche als offene Puppenstube: vorn die Zeile mit Arbeitsplatte, Herd und Ablage, dahinter der Gang für Nutrotto, an der
 * Wand Spüle, Regal, Ofen und Fenster zum Garten. Der Grundriss richtet sich nach dem Rezept: nur Geräte, die es gibt, und so viele Platten.
 */
import * as THREE from "three";
import type { KuecheSetup } from "../../../course/universes/kueche";
import { aufschrift, baum, Bau, busch, blume, dielen, FARBE, leuchtMaterial, Q, zufall, type V3 } from "../welt";

/** Oberkante der Arbeitsplatte, Tiefe der vorderen Zeile, Gang und Wand */
export const PLATTE_Y = 0.8;
export const GANG_Z = -0.72;
/** Höhe des Tritts, auf dem die Figur hinter der Zeile steht */
export const TRITT_Y = 0.3;
const TIEF = 0.86;
const WAND_Z = -1.95;

export interface Grundriss {
  /** Linkes und rechtes Ende der vorderen Zeile */
  links: number;
  rechts: number;
  /** Mitte des Arbeitsbretts */
  hand: V3;
  /** Mitte jeder Herdplatte */
  platten: V3[];
  herd: { x: number; breite: number } | null;
  /** Innenraum des Ofens */
  ofen: V3 | null;
  /** Plätze für Fertiges */
  ablage: V3[];
  /** Klingel auf der Ablage */
  glocke: V3;
}

export function grundriss(setup: KuecheSetup): Grundriss {
  const handBreit = 1.95;
  const herdBreit = setup.platten ? 0.42 + 0.78 * setup.platten : 0;
  const ablageBreit = 1.6;
  const links = -(handBreit + herdBreit + ablageBreit) / 2;
  const herdLinks = links + handBreit;
  const a = herdLinks + herdBreit;
  return {
    links,
    rechts: -links,
    hand: [links + 1.05, PLATTE_Y, -0.08],
    platten: Array.from({ length: setup.platten }, (_, i) => [herdLinks + 0.21 + 0.78 * (i + 0.5), PLATTE_Y + 0.035, 0.02] as V3),
    herd: setup.platten ? { x: herdLinks + herdBreit / 2, breite: herdBreit } : null,
    ofen: setup.ofen ? [a + 0.95, 1.12, WAND_Z + 0.42] : null,
    ablage: [[a + 0.4, PLATTE_Y, 0.12], [a + 1.1, PLATTE_Y, 0.12], [a + 0.72, PLATTE_Y, -0.2], [a + 1.4, PLATTE_Y, -0.2], [links + 0.32, PLATTE_Y, 0.1], [links + 0.36, PLATTE_Y, -0.22]],
    glocke: [a + 1.43, PLATTE_Y, 0.3],
  };
}

const FRONT = FARBE.petrol;
const FRONT_HELL = "#3c9da0";
const PLATTE = "#dba768";

/** Unterschrank mit Türen, Sockel und Holzplatte; Vorderkante bei z = vorn */
function schrank(b: Bau, x0: number, x1: number, vorn: number, tiefe: number, front: string, hell: string): void {
  const breit = x1 - x0;
  const mitte = (x0 + x1) / 2;
  b.quader(breit, PLATTE_Y - 0.2, tiefe - 0.08, front, { p: [mitte, 0.42, vorn - tiefe / 2 - 0.02] }, 0.02).quader(breit - 0.06, 0.12, tiefe - 0.2, FARBE.dunkel, { p: [mitte, 0.06, vorn - tiefe / 2 - 0.05] }, 0);
  b.quader(breit + 0.05, 0.09, tiefe + 0.06, PLATTE, { p: [mitte, PLATTE_Y - 0.045, vorn - tiefe / 2] }, 0.03);
  const n = Math.max(1, Math.round(breit / 0.62));
  const w = breit / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    b.quader(w - 0.05, 0.14, 0.035, hell, { p: [x, 0.62, vorn - 0.045] }, 0.015).quader(w - 0.05, 0.37, 0.035, hell, { p: [x, 0.335, vorn - 0.045] }, 0.015);
    b.quader(w - 0.2, 0.22, 0.02, front, { p: [x, 0.335, vorn - 0.024] }, 0.01);
    b.quader(0.16, 0.025, 0.03, FARBE.messing, { p: [x, 0.62, vorn - 0.012] }, 0.012).kugel(0.024, FARBE.messing, { p: [x + (i % 2 ? -1 : 1) * (w / 2 - 0.07), 0.42, vorn - 0.012] }, 8);
  }
}
function glas(b: Bau, x: number, y: number, z: number, r: number, h: number, inhalt: string): void {
  b.rohr(r, r, h * 0.7, inhalt, { p: [x, y + h * 0.35, z] }, 12).rohr(r * 1.01, r * 1.01, h * 0.26, "#e6f3f1", { p: [x, y + h * 0.83, z] }, 12).rohr(r * 1.05, r * 1.05, h * 0.1, FARBE.holzHell, { p: [x, y + h * 0.99, z] }, 12);
}
function topfpflanze(b: Bau, x: number, y: number, z: number, s: number, farbe: string = FARBE.laub): void {
  b.rohr(0.12 * s, 0.085 * s, 0.17 * s, FARBE.ziegel, { p: [x, y + 0.085 * s, z] }, 12).ring(0.12 * s, 0.018 * s, "#d97a5e", { p: [x, y + 0.165 * s, z], r: [Q, 0, 0] });
  for (let i = 0; i < 7; i++) b.klumpen(0.085 * s, i % 2 ? farbe : FARBE.laubHell, { p: [x + Math.cos(i * 2.4) * 0.09 * s, y + (0.24 + (i % 3) * 0.07) * s, z + Math.sin(i * 2.4) * 0.09 * s], s: [1, 0.8, 1], r: [i, i, 0] });
}

/** Fenster: Mitte x, Breite, Unter- und Oberkante */
const FENSTER = { breite: 1.7, unten: 1.22, oben: 2.62 };
const WAND_HOCH = 7;
const WAND_WEIT = 14;

/** Mitte der Anrichte rechts; darüber hängt die Uhr frei an der Wand */
export const anrichteX = (g: Grundriss): number => g.rechts + (g.ofen ? 1.35 : 1.15);

/** Alles, was fest an der Wand steht, dazu Boden und Garten */
export function raum(g: Grundriss): Bau {
  const b = new Bau();
  dielen(b, WAND_WEIT * 2, 15, { z: WAND_Z + 7.4, brett: 0.62, farben: ["#d39a5e", "#c98f55", "#dba468"] });
  const fx = g.hand[0] - 0.1;
  const [fl, fr] = [fx - FENSTER.breite / 2, fx + FENSTER.breite / 2];
  // Wand um die Fensteröffnung
  const putz = "#cfe6d8";
  const stueck = (x0: number, x1: number, y0: number, y1: number, farbe: string) => b.quader(x1 - x0, y1 - y0, 0.14, farbe, { p: [(x0 + x1) / 2, (y0 + y1) / 2, WAND_Z - 0.07] }, 0);
  stueck(-WAND_WEIT, fl, 0, WAND_HOCH, putz);
  stueck(fr, WAND_WEIT, 0, WAND_HOCH, putz);
  stueck(fl, fr, 0, FENSTER.unten, putz);
  stueck(fl, fr, FENSTER.oben, WAND_HOCH, putz);
  b.quader(WAND_WEIT * 2, 0.16, 0.3, FARBE.holzDunkel, { p: [0, WAND_HOCH + 0.06, WAND_Z - 0.05] }, 0.03).quader(WAND_WEIT * 2, 0.09, 0.05, "#f3ead2", { p: [0, 3.55, WAND_Z + 0.02] }, 0.015).quader(WAND_WEIT * 2, 0.16, 0.05, "#f3ead2", { p: [0, 0.08, WAND_Z + 0.02] }, 0.015);
  // Fliesenspiegel
  const k = 0.31;
  for (let x = g.links - 0.2; x < g.rechts + 0.2; x += k) for (let y = 0; y < 3; y++) {
    if (x + k > fl - 0.1 && x < fr + 0.1 && 0.84 + (y + 1) * k > FENSTER.unten - 0.06) continue;
    const i = Math.round(x / k) + y;
    b.quader(k - 0.02, k - 0.02, 0.03, i % 4 === 0 ? "#8cc5c6" : i % 2 ? "#fbf4e3" : "#f3e8cd", { p: [x + k / 2, 0.84 + (y + 0.5) * k, WAND_Z + 0.015] }, 0);
  }
  // Fensterrahmen, Brett, Kräuter
  const [fm, fh] = [(FENSTER.unten + FENSTER.oben) / 2, FENSTER.oben - FENSTER.unten];
  for (const x of [fl, fx, fr]) b.quader(x === fx ? 0.06 : 0.12, fh + 0.12, 0.16, FARBE.creme, { p: [x, fm, WAND_Z + 0.02] }, 0.02);
  for (const y of [FENSTER.unten, fm + 0.18, FENSTER.oben]) b.quader(FENSTER.breite + 0.12, y === fm + 0.18 ? 0.05 : 0.12, 0.16, FARBE.creme, { p: [fx, y, WAND_Z + 0.02] }, 0.02);
  b.quader(FENSTER.breite + 0.36, 0.07, 0.34, FARBE.holzHell, { p: [fx, FENSTER.unten - 0.05, WAND_Z + 0.14] }, 0.02);
  topfpflanze(b, fx - 0.68, FENSTER.unten - 0.02, WAND_Z + 0.16, 0.85);
  topfpflanze(b, fx + 0.66, FENSTER.unten - 0.02, WAND_Z + 0.16, 0.95, "#6cb060");
  // Garten vor dem Fenster
  b.quader(12, 0.1, 6, FARBE.grasHell, { p: [fx, 0.7, WAND_Z - 3.4], r: [0.07, 0, 0] }, 0).kugel(2.4, FARBE.gras, { p: [fx - 2.2, -0.55, WAND_Z - 5], s: [1.5, 1, 0.6] }, 16).kugel(2.2, FARBE.laubHell, { p: [fx + 2.3, -0.5, WAND_Z - 5.4], s: [1.5, 1, 0.6] }, 16);
  baum(b, fx - 0.75, WAND_Z - 2.6, 0.9, 0.85, 1);
  baum(b, fx + 0.62, WAND_Z - 3.4, 0.9, 1, 3);
  baum(b, fx + 1.5, WAND_Z - 2.7, 0.9, 0.8, 2);
  busch(b, fx + 0.1, WAND_Z - 1.6, 0.85, 1, 0);
  for (let i = 0; i < 9; i++) blume(b, fx - 0.8 + i * 0.2, WAND_Z - 1.2 - zufall(i) * 0.6, 1.02, i);

  // Zeile an der Wand mit Spüle unter dem Fenster
  const ofenX = g.ofen?.[0];
  const zeileRechts = ofenX === undefined ? g.rechts - 0.1 : ofenX - 0.62;
  schrank(b, g.links - 0.1, zeileRechts, WAND_Z + 0.62, 0.62, "#e9d9b4", FARBE.creme);
  b.quader(0.8, 0.02, 0.4, FARBE.metallHell, { p: [fx, PLATTE_Y + 0.005, WAND_Z + 0.33] }, 0.008).quader(0.66, 0.02, 0.3, FARBE.metall, { p: [fx, PLATTE_Y + 0.015, WAND_Z + 0.33] }, 0.008);
  b.schlauch([[fx, PLATTE_Y, WAND_Z + 0.1], [fx, PLATTE_Y + 0.34, WAND_Z + 0.1], [fx, PLATTE_Y + 0.38, WAND_Z + 0.22], [fx, PLATTE_Y + 0.27, WAND_Z + 0.32]], 0.025, FARBE.messing);

  // Regal mit Gläsern und Geschirr, darunter Kupferpfannen am Haken
  const rx = (fr + zeileRechts) / 2 + 0.12;
  const rb = Math.max(0.9, zeileRechts - fr - 0.3);
  for (const y of [1.98, 2.5]) {
    b.quader(rb, 0.06, 0.3, FARBE.holz, { p: [rx, y, WAND_Z + 0.16] }, 0.015);
    for (const s of [-1, 1]) b.quader(0.05, 0.16, 0.22, FARBE.holzDunkel, { p: [rx + s * (rb / 2 - 0.12), y - 0.1, WAND_Z + 0.12] }, 0.012);
  }
  const farben = ["#e98a3a", "#f3ead2", "#b9763a", "#7cc04a", "#e2573d", "#f7cf63"];
  const n = Math.max(3, Math.floor(rb / 0.25));
  for (let i = 0; i < n; i++) {
    const x = rx - rb / 2 + (rb * (i + 0.5)) / n;
    glas(b, x, 2.01, WAND_Z + 0.17, 0.085, 0.24 + (i % 2) * 0.07, farben[i % farben.length]);
    if (i % 3 === 0) for (let j = 0; j < 4; j++) b.rohr(0.11, 0.07, 0.03, j % 2 ? "#7fb6c4" : FARBE.weiss, { p: [x, 2.55 + j * 0.032, WAND_Z + 0.17] }, 14);
    else if (i % 3 === 1) topfpflanze(b, x, 2.53, WAND_Z + 0.17, 0.75);
    else b.profil([[0, 0], [0.09, 0], [0.11, 0.12], [0.07, 0.24], [0.09, 0.28], [0, 0.28]], "#d97a5e", { p: [x, 2.53, WAND_Z + 0.17] }, 14);
  }
  b.rohr(0.014, 0.014, rb, FARBE.messing, { p: [rx, 1.84, WAND_Z + 0.2], r: [0, 0, Q] }, 8);
  for (let i = 0; i < Math.max(2, Math.floor(rb / 0.42)); i++) {
    const x = rx - rb / 2 + 0.24 + i * 0.4;
    const r = 0.12 + (i % 2) * 0.03;
    b.quader(0.03, 0.2, 0.02, "#a35a34", { p: [x, 1.74, WAND_Z + 0.2] }, 0.008).rohr(r, r * 0.9, 0.05, "#cf7d4c", { p: [x, 1.6 - r * 0.6, WAND_Z + 0.2], r: [Q, 0, 0] }, 18).rohr(r * 0.8, r * 0.8, 0.01, "#a35a34", { p: [x, 1.6 - r * 0.6, WAND_Z + 0.23], r: [Q, 0, 0] }, 18);
  }

  // Kühlschrank am linken Ende
  const kx = g.links - 0.62;
  b.quader(0.92, 2.15, 0.78, "#f0dfb8", { p: [kx, 1.1, WAND_Z + 0.42] }, 0.12).quader(0.84, 0.66, 0.05, FARBE.creme, { p: [kx, 1.77, WAND_Z + 0.82] }, 0.05).quader(0.84, 1.24, 0.05, FARBE.creme, { p: [kx, 0.76, WAND_Z + 0.82] }, 0.05);
  for (const y of [1.6, 1.2]) b.quader(0.05, 0.26, 0.05, FARBE.messing, { p: [kx + 0.32, y, WAND_Z + 0.88] }, 0.02);
  b.quader(0.2, 0.26, 0.012, FARBE.weiss, { p: [kx - 0.14, 1.78, WAND_Z + 0.853], r: [0, 0, 0.08] }, 0).kugel(0.03, FARBE.rot, { p: [kx - 0.14, 1.9, WAND_Z + 0.86] }, 8).quader(0.16, 0.18, 0.012, "#fdeec2", { p: [kx + 0.08, 0.98, WAND_Z + 0.853], r: [0, 0, -0.1] }, 0).kugel(0.03, FARBE.blau, { p: [kx + 0.08, 1.06, WAND_Z + 0.86] }, 8);
  topfpflanze(b, kx, 2.17, WAND_Z + 0.42, 1.3);
  // Weiter links und rechts: Tür, Bilder, Anrichte, damit breite Bilder nicht ins Leere laufen
  const tx = kx - 1.45;
  b.quader(1.2, 2.5, 0.08, FARBE.creme, { p: [tx, 1.25, WAND_Z + 0.02] }, 0.03).quader(1, 2.32, 0.08, "#c4604a", { p: [tx, 1.18, WAND_Z + 0.06] }, 0.03).quader(0.7, 0.7, 0.05, "#a94f3c", { p: [tx, 0.6, WAND_Z + 0.09] }, 0.03).quader(0.7, 0.9, 0.05, "#a94f3c", { p: [tx, 1.62, WAND_Z + 0.09] }, 0.03).kugel(0.05, FARBE.messing, { p: [tx + 0.4, 1.1, WAND_Z + 0.14] }, 10);
  topfpflanze(b, tx - 1.1, 0, WAND_Z + 0.5, 2.6);
  const ax = anrichteX(g);
  b.quader(1.7, 0.95, 0.55, FARBE.holz, { p: [ax, 0.5, WAND_Z + 0.32] }, 0.05).quader(1.8, 0.07, 0.62, FARBE.holzHell, { p: [ax, 0.99, WAND_Z + 0.32] }, 0.02);
  for (const s of [-1, 1]) b.quader(0.74, 0.74, 0.04, FARBE.holzHell, { p: [ax + s * 0.4, 0.48, WAND_Z + 0.61] }, 0.03).kugel(0.035, FARBE.messing, { p: [ax + s * 0.08, 0.52, WAND_Z + 0.64] }, 8);
  topfpflanze(b, ax + 0.6, 1.02, WAND_Z + 0.32, 1.35);
  b.profil([[0, 0], [0.13, 0], [0.17, 0.13], [0.09, 0.3], [0.12, 0.35], [0, 0.35]], "#7fb6c4", { p: [ax - 0.55, 1.02, WAND_Z + 0.32] }, 16);
  for (const [dx, y, w, h, farbe] of [[0.4, 1.98, 0.5, 0.62, "#f7bc43"]] as const) b.quader(w + 0.1, h + 0.1, 0.05, FARBE.holzDunkel, { p: [ax + dx, y, WAND_Z + 0.03] }, 0.015).quader(w, h, 0.05, "#fffaf0", { p: [ax + dx, y, WAND_Z + 0.04] }, 0).klumpen(h * 0.26, farbe, { p: [ax + dx, y, WAND_Z + 0.07], s: [1, 1, 0.1] });
  const wx = ax + 2;
  b.quader(1, 2.6, 0.5, "#e9d9b4", { p: [wx, 1.3, WAND_Z + 0.28] }, 0.05);
  for (const y of [0.55, 1.15, 1.75, 2.3]) { b.quader(0.88, 0.05, 0.5, FARBE.holz, { p: [wx, y, WAND_Z + 0.32] }, 0.01); for (let i = 0; i < 4; i++) glas(b, wx - 0.32 + i * 0.21, y + 0.03, WAND_Z + 0.52, 0.075, 0.24, farben[(i + Math.round(y * 3)) % 6]); }
  return b;
}

/** Vordere Zeile: Arbeitsplatte mit Brett, Herd in Rot, Ablage mit Lattenrost */
export function zeile(g: Grundriss): Bau {
  const b = new Bau();
  const vorn = TIEF / 2;
  const herdLinks = g.herd ? g.herd.x - g.herd.breite / 2 : g.rechts;
  schrank(b, g.links, herdLinks, vorn, TIEF, FRONT, FRONT_HELL);
  // Brett und Kochbuchständer
  b.quader(0.84, 0.05, 0.56, FARBE.holzHell, { p: [g.hand[0], PLATTE_Y + 0.02, g.hand[2]] }, 0.025).quader(0.72, 0.012, 0.03, FARBE.holz, { p: [g.hand[0], PLATTE_Y + 0.047, g.hand[2] + 0.23] }, 0);
  if (g.herd) {
    const { x, breite } = g.herd;
    schrank(b, x + breite / 2, g.rechts, vorn, TIEF, FRONT, FRONT_HELL);
    b.quader(breite - 0.03, PLATTE_Y - 0.1, TIEF, FARBE.rot, { p: [x, 0.42, -0.0] }, 0.05).quader(breite - 0.06, 0.1, TIEF - 0.16, FARBE.dunkel, { p: [x, 0.05, -0.04] }, 0);
    b.quader(breite + 0.01, 0.06, TIEF + 0.06, "#454b52", { p: [x, PLATTE_Y - 0.005, 0] }, 0.02);
    b.quader(breite - 0.22, 0.3, 0.03, FARBE.rotDunkel, { p: [x, 0.3, vorn + 0.005] }, 0.02).rohr(0.02, 0.02, breite - 0.3, FARBE.messing, { p: [x, 0.5, vorn + 0.06], r: [0, 0, Q] }, 8);
    for (const p of g.platten) {
      b.ring(0.31, 0.018, "#6d757c", { p: [p[0], PLATTE_Y + 0.028, p[2]], r: [Q, 0, 0] });
      b.rohr(0.055, 0.055, 0.05, FARBE.messing, { p: [p[0] + 0.2, 0.645, vorn + 0.02], r: [Q, 0, 0] }, 12).quader(0.02, 0.09, 0.03, FARBE.dunkel, { p: [p[0] + 0.2, 0.645, vorn + 0.05] }, 0.006);
      b.rohr(0.1, 0.1, 0.02, FARBE.creme, { p: [p[0] - 0.02, 0.645, vorn + 0.005], r: [Q, 0, 0] }, 18);
    }
  }
  // Lattenrost der Ablage
  const [a0, a1] = [g.ablage[0][0] - 0.32, g.ablage[1][0] + 0.12];
  for (let x = a0; x < a1; x += 0.13) b.quader(0.075, 0.018, 0.66, "#efc78e", { p: [x + 0.06, PLATTE_Y + 0.008, 0] }, 0.006);
  // Tritt für die Figur
  b.quader(g.rechts - g.links + 0.1, TRITT_Y, 0.56, FARBE.holzDunkel, { p: [0, TRITT_Y / 2, GANG_Z] }, 0.02);
  return b;
}
/** Nummern der Platten auf der Herdfront (wie die Zeilen im Zeitplan) */
export function plattenNummern(g: Grundriss): THREE.Mesh[] {
  return g.platten.map((p, i) => {
    const m = aufschrift(String(i + 1), 0.21, { farbe: FARBE.tinte });
    m.position.set(p[0] - 0.02, 0.645, TIEF / 2 + 0.02);
    return m;
  });
}
/** Klingel: läutet, wenn ein Gerät fertig ist oder serviert wird */
export const glocke = (): Bau => new Bau().rohr(0.13, 0.14, 0.03, FARBE.dunkel, { p: [0, 0.015, 0] }, 18).profil([[0.125, 0.04], [0.12, 0.08], [0.08, 0.13], [0, 0.15]], FARBE.messing, {}, 20).kugel(0.022, FARBE.rot, { p: [0, 0.165, 0] }, 8);

const OFEN_B = 0.84;
const OFEN_H = 0.5;
export interface OfenTeile { gruppe: THREE.Group; tuer: THREE.Group; glut: THREE.MeshStandardMaterial }
/** Hochofen an der Wand; Ursprung = Boden des Garraums, die Klappe öffnet nach unten */
export function ofen(mat: THREE.Material): OfenTeile {
  const gruppe = new THREE.Group();
  const b = new Bau();
  const [w, y0, y1] = [1.16, -1.12, 1.0];
  const rot = FARBE.rot;
  const vorn = 0.24;
  const t = 0.62;
  const zm = vorn - t / 2;
  b.quader(w, -0.06 - y0, t, rot, { p: [0, (y0 - 0.06) / 2, zm] }, 0.04).quader(w, y1 - OFEN_H - 0.02, t, rot, { p: [0, (y1 + OFEN_H + 0.02) / 2, zm] }, 0.04);
  for (const s of [-1, 1]) b.quader((w - OFEN_B) / 2, OFEN_H + 0.14, t, rot, { p: [s * (w + OFEN_B) * 0.25, OFEN_H / 2 - 0.02, zm] }, 0.02);
  // Garraum
  b.quader(OFEN_B + 0.04, 0.03, t, "#4a3a36", { p: [0, -0.02, zm] }, 0).quader(OFEN_B + 0.04, 0.03, t, "#4a3a36", { p: [0, OFEN_H + 0.01, zm] }, 0);
  // Schublade, Leiste mit Knöpfen, Kranz
  b.quader(w - 0.16, 0.44, 0.03, FARBE.rotDunkel, { p: [0, -0.68, vorn + 0.005] }, 0.02).rohr(0.02, 0.02, 0.7, FARBE.messing, { p: [0, -0.36, vorn + 0.05], r: [0, 0, Q] }, 8);
  b.quader(w - 0.12, 0.2, 0.03, FARBE.creme, { p: [0, 0.68, vorn + 0.01] }, 0.02);
  for (const x of [-0.36, -0.12, 0.12, 0.36]) b.rohr(0.05, 0.05, 0.05, FARBE.messing, { p: [x, 0.68, vorn + 0.04], r: [Q, 0, 0] }, 12);
  b.quader(w + 0.1, 0.09, t + 0.1, FARBE.creme, { p: [0, y1 + 0.03, zm + 0.02] }, 0.03);
  b.rohr(0.15, 0.15, 2.6, "#cf7d4c", { p: [0.2, y1 + 1.3, zm - 0.05] }, 16).ring(0.155, 0.025, FARBE.messing, { p: [0.2, y1 + 0.6, zm - 0.05], r: [Q, 0, 0] });
  gruppe.add(b.netz(mat));
  const glut = leuchtMaterial("#ffa23c", 0);
  glut.color.set("#5a443c");
  const wand = new THREE.Mesh(new THREE.PlaneGeometry(OFEN_B + 0.02, OFEN_H + 0.02), glut);
  wand.position.set(0, OFEN_H / 2, vorn - t + 0.05);
  gruppe.add(wand);
  const tuer = new THREE.Group();
  tuer.position.set(0, -0.03, vorn + 0.02);
  const r = 0.075;
  const rahmen = new Bau().quader(OFEN_B + 0.1, r, 0.045, FARBE.rotDunkel, { p: [0, r / 2, 0] }, 0.02).quader(OFEN_B + 0.1, r, 0.045, FARBE.rotDunkel, { p: [0, OFEN_H + 0.06 - r / 2, 0] }, 0.02);
  for (const s of [-1, 1]) rahmen.quader(r, OFEN_H + 0.06, 0.045, FARBE.rotDunkel, { p: [s * (OFEN_B / 2 + 0.012), (OFEN_H + 0.06) / 2, 0] }, 0.02);
  rahmen.rohr(0.024, 0.024, OFEN_B - 0.1, FARBE.messing, { p: [0, OFEN_H + 0.015, 0.07], r: [0, 0, Q] }, 10);
  const scheibe = new THREE.Mesh(new THREE.PlaneGeometry(OFEN_B, OFEN_H), new THREE.MeshBasicMaterial({ color: "#fff1d6", transparent: true, opacity: 0.1, depthWrite: false }));
  scheibe.position.y = OFEN_H / 2 + 0.03;
  tuer.add(rahmen.netz(mat), scheibe);
  gruppe.add(tuer);
  return { gruppe, tuer, glut };
}

/** Esstisch mit Decke, Ursprung am Boden */
export const TISCH_Y = 0.62;
export function tisch(breite: number, tiefe: number): Bau {
  const b = new Bau();
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.rohr(0.05, 0.035, TISCH_Y - 0.08, FARBE.holzDunkel, { p: [x * (breite / 2 - 0.14), (TISCH_Y - 0.08) / 2, z * (tiefe / 2 - 0.14)] }, 10);
  b.quader(breite, 0.08, tiefe, FARBE.holz, { p: [0, TISCH_Y - 0.06, 0] }, 0.03);
  // Decke mit Streifen am Rand
  b.quader(breite - 0.02, 0.02, tiefe + 0.04, "#fdf3de", { p: [0, TISCH_Y - 0.012, 0] }, 0.008).quader(breite - 0.02, 0.15, 0.018, "#fdf3de", { p: [0, TISCH_Y - 0.08, tiefe / 2 + 0.02] }, 0.006);
  for (const z of [-1, 1]) b.quader(breite - 0.02, 0.006, 0.05, FARBE.rot, { p: [0, TISCH_Y, z * (tiefe / 2 - 0.05)] }, 0);
  b.quader(breite - 0.02, 0.035, 0.02, FARBE.rot, { p: [0, TISCH_Y - 0.13, tiefe / 2 + 0.022] }, 0);
  // Blumen am Rand
  const vx = -breite / 2 + 0.17;
  b.profil([[0, 0], [0.05, 0], [0.065, 0.07], [0.035, 0.14], [0.05, 0.17], [0, 0.17]], FARBE.petrol, { p: [vx, TISCH_Y, -tiefe / 2 + 0.17] }, 12);
  for (const [i, [x, h, z]] of ([[-0.05, 0.3, 0.02], [0.05, 0.33, -0.02], [0, 0.26, 0.05]] as V3[]).entries()) b.rohr(0.008, 0.008, 0.17, "#5da33f", { p: [vx + x * 0.6, TISCH_Y + h - 0.07, -tiefe / 2 + 0.17 + z * 0.6], r: [z * 3, 0, -x * 5] }, 5).klumpen(0.045, [FARBE.rosa, "#ffd75e", FARBE.weiss][i], { p: [vx + x, TISCH_Y + h, -tiefe / 2 + 0.17 + z] });
  // Teppich
  b.rohr(1, 1, 0.02, "#c4604a", { p: [0, 0.012, 0.1], s: [breite * 0.72, 1, tiefe * 0.95] }, 40).rohr(1, 1, 0.02, "#f3dfb6", { p: [0, 0.017, 0.1], s: [breite * 0.67, 1, tiefe * 0.87] }, 40).rohr(1, 1, 0.02, "#d97a5e", { p: [0, 0.022, 0.1], s: [breite * 0.62, 1, tiefe * 0.79] }, 40);
  return b;
}
/** Hängelampe, Ursprung am Lampenschirm */
export const lampe = (): Bau => new Bau().rohr(0.012, 0.012, 3, FARBE.dunkel, { p: [0, 1.65, 0] }, 6).profil([[0.05, 0.2], [0.09, 0.17], [0.24, 0.02], [0.25, 0], [0.22, 0.01], [0.07, 0.15]], FARBE.petrol, {}, 20).kugel(0.075, "#fff0c2", { p: [0, 0.03, 0] }, 12);
export const wanduhr = (): Bau => {
  const b = new Bau().rohr(0.3, 0.3, 0.06, FARBE.holzDunkel, { r: [Q, 0, 0] }, 28).rohr(0.25, 0.25, 0.02, "#fffaf0", { p: [0, 0, 0.03], r: [Q, 0, 0] }, 28);
  for (let i = 0; i < 12; i++) b.quader(0.018, i % 3 ? 0.035 : 0.06, 0.01, FARBE.tinte, { p: [Math.sin(i * Q / 3) * 0.2, Math.cos(i * Q / 3) * 0.2, 0.042], r: [0, 0, -i * Q / 3] }, 0);
  return b;
};
export const zeiger = (): Bau => new Bau().quader(0.026, 0.19, 0.014, FARBE.rot, { p: [0, 0.075, 0] }, 0.005).rohr(0.03, 0.03, 0.02, FARBE.tinte, { r: [Q, 0, 0] }, 12);

export const WAND = WAND_Z;
