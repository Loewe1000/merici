// Michelson-Interferometer: mit Laser, mit Mikrowellen und mit Gasküvette in einem Arm. Reine Rechnung.
// Wegunterschied Δs = 2 · x (x: Spiegelweg), in der Küvette Δs = 2 · L · Änderung von n. Die Mitte ist hell, wenn Δs ein Vielfaches von λ ist.
// Am Start (Schraube auf 0, Druck wie außen) ist die Mitte hell.
import { normal } from "../kern/zufall";
import type { SimZustand } from "../kern/typen";

export const K = {
  /** Wellenlängen der Laser in m: 1 Helium-Neon-Laser (rot), 2 Laser X (grün) */
  lambda: { 1: 632.8e-9, 2: 532e-9 } as Record<number, number>,
  /** Hebelübersetzung zwischen Mikrometerschraube und Spiegel */
  hebel: 10,
  /** Anzeige der Mikrometerschraube am Start in mm */
  x0: 5,
  /** Trommelweg höchstens (µm) */
  xMax: 250,
  /** Mikrowelle: Wellenlänge (m), erste Stelle mit Maximum (mm), Lage des Maßbands (mm) bei s = 0 */
  lambdaMw: 0.032,
  s0: 7.5,
  lineal0: 200,
  sMax: 100,
  /** Küvette: innere Länge (m), n − 1 von Luft bei 1013 hPa */
  kuevette: 0.05,
  nLuft: 2.72e-4,
  pAussen: 1013,
  pMin: 113,
  /** Metallstab: so viel länger wird er beim Erwärmen (13,5 Maxima des roten Lasers), in m */
  stabHub: (13.5 * 632.8e-9) / 2,
  /** Metallstab: Erwärmung vom Start bis zur Endtemperatur in K */
  stabDT: 3,
};

export interface MiZustand {
  /** 0 Laser, 1 Mikrowellen, 2 Laser mit Küvette, 3 Laser mit Metallstab an Spiegel 2 */
  versuch: number;
  /** Erwärmung des Stabs in % */
  w: number;
  laser: number;
  /** Trommelweg der Mikrometerschraube seit dem Start in µm */
  x: number;
  /** Lage der Reflektorplatte (Mikrowellen) in mm */
  s: number;
  /** Druck in der Küvette in hPa */
  p: number;
  /** Stand des Handzählers */
  strich: number;
  /** 1: Stellungen liest das Kind selbst ab */
  ablesen: number;
  lauf: number;
}

export const START: SimZustand = { versuch: 0, laser: 1, x: 0, s: 0, p: K.pAussen, strich: 0, ablesen: 0, lauf: 0, w: 0 };

const zahl = (v: unknown, standard: number, min: number, max: number, schritt: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : standard;
  return Number((Math.round(Math.min(max, Math.max(min, x)) / schritt) * schritt).toPrecision(12));
};

export function normalisiere(z: Partial<SimZustand>): MiZustand {
  return {
    versuch: z.versuch === 1 || z.versuch === 2 || z.versuch === 3 ? z.versuch : 0,
    w: zahl(z.w, 0, 0, 100, 0.1),
    laser: z.laser === 2 ? 2 : 1,
    x: zahl(z.x, 0, 0, K.xMax, 0.2),
    s: zahl(z.s, 0, 0, K.sMax, 0.5),
    p: zahl(z.p, K.pAussen, K.pMin, K.pAussen, 1),
    strich: zahl(z.strich, 0, 0, 999, 1),
    ablesen: z.ablesen === 1 ? 1 : 0,
    lauf: zahl(z.lauf, 0, 0, 9999, 1),
  };
}

/** Wellenlänge im Vakuum bzw. in Luft, mit der der Aufbau arbeitet (m) */
export const lambdaVon = (z: MiZustand): number => (z.versuch === 1 ? K.lambdaMw : K.lambda[z.laser]!);
/** Weg des Spiegels seit dem Start in m (Laser: über den Hebel) */
export const spiegelweg = (z: MiZustand): number => (z.versuch === 1 ? (z.s - K.s0) / 1000 : z.versuch === 3 ? (z.w / 100) * K.stabHub : (z.x * 1e-6) / K.hebel);
/** Erwärmung des Stabs seit dem Start in K, auf die zwei Stellen des Thermometers */
export const erwaermungK = (z: MiZustand): number => Math.round(z.w * K.stabDT) / 100;
/** Änderung des Wegunterschieds seit dem hellen Start in m */
export function wegunterschied(z: MiZustand): number {
  if (z.versuch === 2) return -2 * K.kuevette * K.nLuft * ((K.pAussen - z.p) / K.pAussen);
  return 2 * spiegelweg(z);
}
/** Helligkeit der Mitte (0 bis 1); radius 0 bis 1 für die Ringe auf dem Schirm */
export function helligkeit(z: MiZustand, radius = 0): number {
  const phase = wegunterschied(z) / lambdaVon(z) - 4 * radius * radius;
  return Math.cos(Math.PI * phase) ** 2;
}
/** so viele Wellenlängen hat sich der Wegunterschied geändert (= durchgelaufene Maxima) */
export const maximaZahl = (z: MiZustand): number => Math.abs(wegunterschied(z)) / lambdaVon(z);

/** Anzeige der Mikrometerschraube in mm */
export const schraubeMm = (z: MiZustand): number => K.x0 + z.x / 1000;
/** Stelle der Platte am Maßband in mm */
export const linealMm = (z: MiZustand): number => K.lineal0 + z.s;
/** Anzeige des Mikrowellen-Empfängers in µA: Maxima alle λ/2 Plattenweg, etwas Untergrund */
export function empfang(z: MiZustand): number {
  const I = 6 + 72 * Math.cos((2 * Math.PI * spiegelweg(z)) / K.lambdaMw) ** 2;
  return Math.round(I + 0.5 * normal(z.lauf + 17, Math.round(z.s * 2)));
}
