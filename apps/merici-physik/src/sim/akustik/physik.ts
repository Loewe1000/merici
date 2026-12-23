// Physik zum Versuch „Schall messen“: Signale am Mikrofon, Frequenzanalyse, Schallpegel, Schallgeschwindigkeit und Laufzeit.
// Reine Rechnung in SI (Spannung in V, Zeit in s, Weg in m), ohne Grafik.
import { digital, oszillogramm } from "../kern/geraete";
import { normal, zufallszahl } from "../kern/zufall";
import type { SimZustand } from "../kern/typen";

export const QUELLEN = ["Stimmgabel", "Tongenerator", "Blockflöte", "Geige", "Rascheln", "Klatschen"] as const;
export const MEDIEN = ["Luft", "Wasser", "Aluminium"] as const;
/** Womit der Schall je Stoff ausgelöst wird */
export const ANSCHLAGEN = ["Schlag zuerst die Klappe", "Schlag zuerst den Stab an", "Schlag zuerst auf die Stange"] as const;
/** Stimmgabeln: a′ mit Aufdruck und eine ohne */
export const GABELN = [440, 349] as const;
/** Grundton der Instrumente (a′) */
export const TON_A = 440;
export const ZEITEN = [0.2, 0.5, 1, 2, 5, 10] as const;
export const SPANNUNGEN = [0.05, 0.1, 0.2, 0.5, 1] as const;

export interface AkustikZustand {
  [id: string]: number;
  versuch: number;
  quelle: number;
  gabel: number;
  anschlag: number;
  f: number;
  u: number;
  /** Zeit je Kästchen in ms */
  tb: number;
  /** Spannung je Kästchen in V */
  vd: number;
  n: number;
  ablesen: number;
  ziel: number;
  spektrum: number;
  pegel: number;
  medium: number;
  s: number;
  temp: number;
  lauf: number;
  /** Kennung der Einstellung, bei der zuletzt die Klappe geschlagen wurde */
  gemessen: number;
  /** die Messung davor: Kennung und Durchgang */
  alt: number;
  altlauf: number;
}

export const START: AkustikZustand = { versuch: 0, quelle: 0, gabel: 0, anschlag: 0, f: 250, u: 80, tb: 1, vd: 0.2, n: 1, ablesen: 0, ziel: 0, spektrum: 0, pegel: 0, medium: 0, s: 0.6, temp: 20, lauf: 1, gemessen: 0, alt: 0, altlauf: 1 };

const zahl = (v: unknown, std: number, min: number, max: number, schritt: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : std;
  return Number((Math.round(Math.max(min, Math.min(max, x)) / schritt) * schritt).toPrecision(12));
};
const aus = (v: unknown, werte: readonly number[], std: number): number => (typeof v === "number" && werte.includes(v) ? v : std);
const bis = (n: number) => Array.from({ length: n }, (_, i) => i);

export function normalisiere(z: SimZustand | Partial<SimZustand>): AkustikZustand {
  return {
    versuch: aus(z.versuch, bis(2), START.versuch),
    quelle: aus(z.quelle, bis(QUELLEN.length), START.quelle),
    gabel: aus(z.gabel, bis(GABELN.length), START.gabel),
    anschlag: aus(z.anschlag, bis(2), START.anschlag),
    f: zahl(z.f, START.f, 50, 2000, 5),
    u: zahl(z.u, START.u, 10, 100, 5),
    tb: aus(z.tb, ZEITEN, START.tb),
    vd: aus(z.vd, SPANNUNGEN, START.vd),
    n: zahl(z.n, START.n, 1, 8, 1),
    ablesen: aus(z.ablesen, bis(2), 0),
    ziel: aus(z.ziel, bis(3), 0),
    spektrum: aus(z.spektrum, bis(2), 0),
    pegel: aus(z.pegel, bis(2), 0),
    medium: aus(z.medium, bis(MEDIEN.length), 0),
    s: zahl(z.s, START.s, 0.2, 2, 0.05),
    temp: zahl(z.temp, START.temp, 0, 40, 1),
    lauf: zahl(z.lauf, START.lauf, 1, 100000, 1),
    gemessen: zahl(z.gemessen, 0, 0, 3000000, 1),
    alt: zahl(z.alt, 0, 0, 3000000, 1),
    altlauf: zahl(z.altlauf, 1, 1, 100000, 1),
  };
}

// ---------------------------------------------------------------- Signal am Mikrofon

/** Klang aus Anteilen: [Vielfaches des Grundtons, Amplitude in V, Phase] */
type Anteil = readonly [number, number, number];
export const FLOETE: readonly Anteil[] = [[1, 0.5, 0], [2, 0.09, 0.6], [3, 0.04, 1.4]];
export const GEIGE: readonly Anteil[] = [[1, 0.36, 0], [2, 0.2, 2.4], [3, 0.15, 0.9], [4, 0.09, 3.6], [5, 0.08, 1.8], [6, 0.04, 0.3]];

/** Frequenz des Grundtons; null: kein Ton mit fester Höhe (Rascheln, Klatschen) */
export function grundfrequenz(z: AkustikZustand): number | null {
  if (z.quelle === 0) return GABELN[z.gabel]!;
  if (z.quelle === 1) return z.f;
  if (z.quelle === 2 || z.quelle === 3) return TON_A;
  return null;
}

/** größte Spannung am Mikrofon (V) */
export const amplitude = (z: AkustikZustand): number =>
  z.quelle === 0 ? (z.anschlag ? 0.7 : 0.35) : z.quelle === 1 ? z.u / 100 : z.quelle === 2 ? 0.55 : z.quelle === 3 ? 0.65 : z.quelle === 4 ? 0.3 : 0.75;

/** fest gemischtes Rauschen: viele Schwingungen mit zufälligen Frequenzen und Phasen */
const RAUSCH: readonly Anteil[] = bis(40).map((i) => [300 + 5700 * zufallszahl(5, i), 0.045 + 0.04 * zufallszahl(9, i), 6.283 * zufallszahl(13, i)] as const);
const rauschen = (t: number) => RAUSCH.reduce((s, [f, a, p]) => s + a * Math.sin(2 * Math.PI * f * t + p), 0);

const knall = (t: number) => rauschen(t) * Math.exp(-(t - 0.0008) / 0.0016);
const KNALL_MASS = 0.75 / Math.max(...bis(4000).map((i) => Math.abs(knall(0.0008 + i * 5e-6))));

export function signal(z: AkustikZustand): (t: number) => number {
  const f = grundfrequenz(z);
  if (z.quelle === 0 || z.quelle === 1) return (t) => amplitude(z) * Math.sin(2 * Math.PI * f! * t);
  if (z.quelle === 2 || z.quelle === 3) {
    const teile = z.quelle === 2 ? FLOETE : GEIGE;
    return (t) => teile.reduce((s, [k, a, p]) => s + a * Math.sin(2 * Math.PI * k * TON_A * t + p), 0);
  }
  if (z.quelle === 4) return rauschen;
  // Klatschen: kurz nach dem Start ein heftiger, schnell abklingender Stoß; die größte Spannung ist `amplitude`
  return (t) => (t < 0.0008 ? 0 : KNALL_MASS * knall(t));
}

/** Schirmbild in Kästchen (x 0 bis 10, y −4 bis 4); periodische Signale starten bei steigendem Nulldurchgang */
export function schirm(z: AkustikZustand): [number, number][] {
  const f = grundfrequenz(z);
  return oszillogramm(signal(z), { zeit: z.tb / 1000, spannung: z.vd, rauschen: 0.002, punkte: 700, ...(f ? { trigger: 2 / f } : {}) });
}
/** gestrichelte Vorlagen am Tongenerator (Regler „ziel“: 1 oder 2) */
export const VORLAGEN = [{ f: 500, u: 40 }, { f: 440, u: 40 }] as const;
export const vorlage = (z: AkustikZustand): [number, number][] => schirm({ ...z, quelle: 1, ...VORLAGEN[z.ziel === 2 ? 1 : 0] });

/** Frequenzanalyse: [Frequenz in Hz, Stärke in V] */
export function spektrum(z: AkustikZustand): [number, number][] {
  const f = grundfrequenz(z);
  if (z.quelle === 0 || z.quelle === 1) return [[f!, amplitude(z)]];
  if (z.quelle === 2 || z.quelle === 3) return (z.quelle === 2 ? FLOETE : GEIGE).map(([k, a]) => [k * TON_A, a]);
  if (z.quelle === 4) return RAUSCH.map(([fr, a]) => [fr, a]);
  return bis(80).map((i) => [100 + i * 75, 0.09 * Math.exp(-i / 70) * (0.8 + 0.4 * zufallszahl(17, i))]);
}

/** Schalldruckpegel am Mikrofon in dB: doppelte Amplitude sind 6 dB mehr */
export const pegel = (z: AkustikZustand): number => 82 + 20 * Math.log10(amplitude(z));

// ---------------------------------------------------------------- Laufzeit

/** Schallgeschwindigkeit (m/s): Luft je nach Temperatur, Wasser bei 20 °C, Aluminiumstange */
export const schallgeschwindigkeit = (medium: number, temp: number): number => (medium === 1 ? 1482 : medium === 2 ? 5100 : 331.3 * Math.sqrt(1 + temp / 273.15));

/** Kennung der Einstellung: Ändert sie sich, zeigt der Kurzzeitmesser wieder nichts */
export const kennung = (z: AkustikZustand): number => 1 + z.medium * 1000000 + Math.round(z.s * 100) * 1000 + (z.medium === 0 ? z.temp : 0);
/** die Einstellung einer früheren Messung aus Kennung und Durchgang */
export const ausKennung = (k: number, lauf: number): AkustikZustand => {
  const r = k - 1;
  const medium = Math.floor(r / 1000000);
  return normalisiere({ versuch: 1, medium, s: Math.floor((r % 1000000) / 1000) / 100, temp: medium === 0 ? r % 1000 : START.temp, lauf });
};

/** Kurzzeitmesser: Auflösung 1 µs. Das zweite Mikrofon löst etwas später aus (fester Fehler), dazu streut die Anzeige */
export const ZAEHLER = { aufloesung: 1e-6, versatz: [30e-6, 4e-6, 2e-6], streuung: [12e-6, 3e-6, 2e-6] } as const;
export const laufzeit = (z: AkustikZustand): number =>
  digital(z.s / schallgeschwindigkeit(z.medium, z.temp) + ZAEHLER.versatz[z.medium]! + ZAEHLER.streuung[z.medium]! * normal(z.lauf + 97, kennung(z)), ZAEHLER.aufloesung);
