// Physik der Kreisbewegung: Zentralkraftgerät (Wagen auf drehender Schiene, Faden zum Kraftsensor in der Achse) und Scheibe am Faden
// auf dem Luftkissentisch (Faden durchtrennen). SI-Einheiten.
import { digital, lichtschranke } from "../kern/geraete";
import { normal } from "../kern/zufall";
import type { SimZustand } from "../kern/typen";

/** unbekannte Masse im Messauftrag (kg) */
export const MASSE_X = 0.137;
/** Kraftsensor: Messbereich und Auflösung (N) */
export const SENSOR = { max: 10, aufloesung: 0.01, streuung: 0.01 };
/** Lichtschrankenfahne: Abstand von der Achse (m) */
export const FAHNE_R = 0.45;
/** Scheibe: Radius (m), Drehfrequenz (Hz), Zeitpunkt des Schnitts (s): nach 1¼ Umläufen ist sie ganz oben */
export const SCHEIBE = { r: 0.25, f: 1, schnitt: 1.25, flug: 0.25 };

export interface KreisZustand {
  /** 0: Zentralkraftgerät, 1: Scheibe am Faden */
  versuch: number;
  r: number;
  m: number;
  U: number;
  schnitt: boolean;
  /** Schalter zum Durchtrennen ist da */
  schere: number;
  /** Pfeile für v und F in der Draufsicht */
  pfeile: number;
  /** Kraftsensor abgedeckt */
  verdeckt: number;
  /** Wagen mit unbekannter Masse */
  unbek: number;
  /** Messblatt: 0 mit Masse, 1 Zeit und Kraft werden abgelesen */
  blatt: number;
}

export const START: KreisZustand = { versuch: 0, r: 0.25, m: 0.1, U: 5, schnitt: false, schere: 0, pfeile: 0, verdeckt: 0, unbek: 0, blatt: 0 };

const zahl = (v: unknown, d: number, lo: number, hi: number, schritt: number) => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : d;
  return Number((Math.round(Math.min(hi, Math.max(lo, x)) / schritt) * schritt).toFixed(4));
};
const flag = (v: unknown, max = 1) => (typeof v === "number" && v >= 0 && v <= max ? Math.round(v) : 0);

export function normalisiere(z: Partial<SimZustand>): KreisZustand {
  return {
    versuch: flag(z.versuch),
    r: zahl(z.r, START.r, 0.1, 0.4, 0.05),
    m: zahl(z.m, START.m, 0.05, 0.25, 0.05),
    U: zahl(z.U, START.U, 2, 9, 0.1),
    schnitt: z.schnitt === true,
    schere: flag(z.schere),
    pfeile: flag(z.pfeile),
    verdeckt: flag(z.verdeckt),
    unbek: flag(z.unbek),
    blatt: flag(z.blatt),
  };
}

/** Drehfrequenz des Motors: läuft ab 1 V an, je weiteres Volt 0,25 Hz */
export const frequenz = (z: KreisZustand): number => (z.versuch === 1 ? SCHEIBE.f : Number((0.25 * Math.max(0, z.U - 1)).toFixed(4)));
export const radius = (z: KreisZustand): number => (z.versuch === 1 ? SCHEIBE.r : z.r);
export const masse = (z: KreisZustand): number => (z.unbek ? MASSE_X : z.m);
export const umlaufdauer = (z: KreisZustand): number => 1 / frequenz(z);
export const bahngeschwindigkeit = (z: KreisZustand): number => 2 * Math.PI * radius(z) * frequenz(z);
export const zentripetalkraft = (m: number, r: number, f: number): number => m * r * (2 * Math.PI * f) ** 2;
export const kraft = (z: KreisZustand): number => zentripetalkraft(masse(z), radius(z), frequenz(z));

/** Anzeige des Kraftsensors (N); null: Messbereich überschritten */
export function sensorKraft(z: KreisZustand): number | null {
  const F = kraft(z);
  if (F > SENSOR.max) return null;
  const i = Math.round(z.U * 10) * 101 + Math.round(z.r * 100) * 7 + Math.round(masse(z) * 1000);
  // Streuung relativ zum Wert und begrenzt, damit die Anzeige mit der Spannung nie rückwärts springt
  const s = Math.max(-1.2, Math.min(1.2, normal(19, i)));
  return digital(Math.max(0, F * (1 + SENSOR.streuung * s)), SENSOR.aufloesung);
}
/** Umlaufdauer, wie sie die Lichtschranke zeigt (s) */
export const gemesseneDauer = (z: KreisZustand): number => lichtschranke(umlaufdauer(z), 3, Math.round(z.U * 10));

export interface Ort { x: number; y: number; vx: number; vy: number; frei: boolean }
/** Ort des Körpers von oben (x nach rechts, y nach hinten), Drehung gegen den Uhrzeigersinn. Nach dem Schnitt geradeaus mit der Geschwindigkeit im Schnittpunkt. */
export function ort(z: KreisZustand, t: number): Ort {
  const r = radius(z), w = 2 * Math.PI * frequenz(z);
  const frei = z.versuch === 1 && z.schnitt && t >= SCHEIBE.schnitt;
  const phi = w * (frei ? SCHEIBE.schnitt : t);
  const x = r * Math.cos(phi), y = r * Math.sin(phi), vx = -r * w * Math.sin(phi), vy = r * w * Math.cos(phi);
  if (!frei) return { x, y, vx, vy, frei };
  const s = t - SCHEIBE.schnitt;
  return { x: x + vx * s, y: y + vy * s, vx, vy, frei };
}
