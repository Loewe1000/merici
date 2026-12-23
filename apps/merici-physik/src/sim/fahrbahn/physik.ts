// Fahrbahn: Gleiter auf der Luftkissenbahn, Lichtschranken, Zugfaden mit Massestücken über eine Umlenkrolle, neigbare Bahn. Reine Rechnung, SI.
// Ohne Reibung: a = F / m_ges. Zeiten mit kleiner Streuung wie ein echtes Zeitmessgerät (fest je Einstellung).
import type { SimZustand } from "../kern/typen";
import { dunkelzeit, digital } from "../kern/geraete";
import { normal } from "../kern/zufall";

export const G = 9.81;
/** Masse des leeren Gleiters mit Fahne (kg) */
export const M0 = 0.2;
/** Breite der Fahne (m) */
export const FAHNE = 0.02;
/** Masse des unbekannten Klotzes (kg) */
export const KLOTZ = 0.155;
/** Ende der Fahrstrecke (m) */
export const S_ENDE = 1.35;

export interface FahrbahnZustand {
  /** 0: gleiten (Anstoß), 1: Zugfaden mit Massestück */
  versuch: number;
  /** Orte der Lichtschranken vom Start aus (m) */
  s1: number;
  s2: number;
  /** Geschwindigkeit des Anstoßes (m/s), nur beim Gleiten */
  v0: number;
  /** Neigung der Bahn (Grad, positiv: in Fahrtrichtung abwärts) */
  neigung: number;
  /** Masse am Faden (kg) */
  mz: number;
  /** Zusatzmasse auf dem Gleiter (kg) */
  zu: number;
  zwei: number;
  kippen: number;
  klotz: number;
  halt: number;
  blatt: number;
  sensor: number;
  energie: number;
  diagramm: number;
  /** 1: Stärke des Anstoßes nicht anzeigen (sie ist gesucht) */
  v0weg: number;
}

export const START: SimZustand = { versuch: 1, s1: 0.2, s2: 0.6, v0: 0.4, neigung: 0, mz: 0.02, zu: 0.05, zwei: 0, kippen: 0, klotz: 0, halt: 0, blatt: 0, sensor: 0, energie: 0, diagramm: 0, v0weg: 0 };

const klemme = (v: unknown, min: number, max: number, schritt: number, start: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : start;
  return Number((Math.round(Math.min(max, Math.max(min, x)) / schritt) * schritt).toFixed(4));
};
const flag = (v: unknown) => (v === 1 || v === true ? 1 : 0);

export function normalisiere(z: Partial<SimZustand>): FahrbahnZustand {
  const g = (k: keyof FahrbahnZustand) => z[k] ?? START[k];
  return {
    versuch: z.versuch === 0 ? 0 : 1,
    s1: klemme(g("s1"), 0.1, 1.1, 0.05, 0.2),
    s2: klemme(g("s2"), 0.1, 1.2, 0.05, 0.6),
    v0: klemme(g("v0"), 0.2, 0.6, 0.05, 0.4),
    neigung: klemme(g("neigung"), -1, 1, 0.1, 0),
    mz: klemme(g("mz"), 0.005, 0.05, 0.005, 0.02),
    zu: klemme(g("zu"), 0, 0.3, 0.005, 0.05),
    zwei: flag(g("zwei")), kippen: flag(g("kippen")), klotz: flag(g("klotz")), halt: flag(g("halt")),
    blatt: klemme(g("blatt"), 0, 4, 1, 0), sensor: flag(g("sensor")), energie: flag(g("energie")), diagramm: flag(g("diagramm")), v0weg: flag(g("v0weg")),
  };
}

/** Masse auf dem Gleiter samt Gleiter (kg) */
export const gleiterMasse = (z: FahrbahnZustand) => M0 + z.zu + (z.klotz ? KLOTZ : 0);
/** alles, was beschleunigt wird (kg) */
export const gesamtMasse = (z: FahrbahnZustand) => gleiterMasse(z) + (z.versuch === 1 ? z.mz : 0);
/** ziehende Kraft (N): Gewichtskraft des Zugstücks oder Hangabtrieb der geneigten Bahn */
export const zugKraft = (z: FahrbahnZustand) => (z.versuch === 1 ? z.mz * G : gleiterMasse(z) * G * Math.sin((z.neigung * Math.PI) / 180));
export const beschleunigung = (z: FahrbahnZustand) => zugKraft(z) / gesamtMasse(z);
export const startTempo = (z: FahrbahnZustand) => (z.versuch === 0 ? z.v0 : 0);
/** Kraft im Faden am Gleiter (N), so zeigt sie der Kraftsensor */
export const fadenKraft = (z: FahrbahnZustand) => gleiterMasse(z) * beschleunigung(z);

/** Zeit (s), nach der die Vorderkante der Fahne den Ort s erreicht; null: nie */
export function zeitBei(z: FahrbahnZustand, s: number): number | null {
  const a = beschleunigung(z), v0 = startTempo(z);
  if (Math.abs(a) < 1e-9) return v0 > 0 ? s / v0 : null;
  const d = v0 * v0 + 2 * a * s;
  return d < 0 ? null : (-v0 + Math.sqrt(d)) / a;
}

/** Ort und Geschwindigkeit zur Zeit t (mit Anschlag am Ende) */
export function lage(z: FahrbahnZustand, t: number): { s: number; v: number } {
  if (z.halt) return { s: 0, v: 0 };
  const a = beschleunigung(z), v0 = startTempo(z);
  const s = v0 * t + 0.5 * a * t * t, v = v0 + a * t;
  if (s >= S_ENDE) return { s: S_ENDE, v: 0 };
  if (s <= 0 && t > 0 && v < 0) return { s: 0, v: 0 };
  return { s, v };
}

/** Dauer des Durchlaufs (s) */
export const dauer = (z: FahrbahnZustand) => zeitBei(z, S_ENDE) ?? 8;

/** Kennung einer Einstellung für die Streuung */
const kenn = (z: FahrbahnZustand, s: number) => Math.round(s * 1000) + 7 * Math.round(z.mz * 1000) + 131 * Math.round(z.zu * 1000) + 17 * Math.round(z.v0 * 100) + 29 * Math.round(z.neigung * 10) + 3 * z.klotz;

/** Anzeige „Zeit vom Start bis zur Schranke“ (s) */
export function gemesseneZeit(z: FahrbahnZustand, s: number): number | null {
  const t = zeitBei(z, s);
  return t === null ? null : digital(t + 0.0012 * normal(5, kenn(z, s)), 0.001);
}
/** Anzeige „Verdunkelungszeit“ der Schranke am Ort s (s) */
export function gemesseneDunkelzeit(z: FahrbahnZustand, s: number): number | null {
  const a = zeitBei(z, s), b = zeitBei(z, s + FAHNE);
  if (a === null || b === null || !(b > a)) return null;
  return dunkelzeit(FAHNE, FAHNE / (b - a), 1, kenn(z, s));
}
/** ist die Fahne zur Zeit t schon ganz durch die Schranke am Ort s? */
export function vorbei(z: FahrbahnZustand, s: number, t: number): boolean {
  const e = zeitBei(z, s + FAHNE);
  return !z.halt && e !== null && t >= e - 1e-9;
}

export interface Energien { lage: number; gleiter: number; zugstueck: number }
/** Energien zur Zeit t (J): verlorene Lageenergie des Zugstücks und Bewegungsenergien */
export function energien(z: FahrbahnZustand, s: number, v: number): Energien {
  return { lage: z.mz * G * s, gleiter: 0.5 * gleiterMasse(z) * v * v, zugstueck: 0.5 * z.mz * v * v };
}
