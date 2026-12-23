// Kraft auf stromdurchflossene Leiter: Leiterschaukel im Hufeisenmagneten und Stromwaage (Leiterrahmen am Kraftsensor). Reine Rechnung, SI-Einheiten.
// F = I · l · B · sin(θ); θ ist der Winkel zwischen Leiter und Feld. Die Richtung folgt aus I⃗ × B⃗ (technische Stromrichtung).
// Koordinaten: Leiter längs z, y nach oben. Schaukel: Grundzustand I nach +z, B nach −y. Waage: Grundzustand I nach −z, B nach +x (Kraft nach unten).
import type { SimZustand } from "../kern/typen";
import { digital } from "../kern/geraete";
import { normal } from "../kern/zufall";

export const K = {
  e: 1.602e-19,
  /** freie Elektronen je Kubikmeter in Kupfer */
  n: 8.5e28,
  g: 9.81,
  /** Flussdichten der beiden Magnete in T: Magnet A für die Untersuchungen, Magnet X ist die Unbekannte */
  B: { 1: 0.08, 2: 0.053 } as Record<number, number>,
  /** Leiterschaukel: Stab im Feld (m), Masse (kg), Länge der Aufhängung (m) */
  stabL: 0.08,
  stabM: 0.01,
  pendel: 0.16,
  /** Breiten der Leiterrahmen (m) */
  breiten: [0.02, 0.04, 0.06, 0.08],
  /** Auflösung des Kraftsensors (N) */
  sensor: 1e-4,
  iMax: 5,
  /** Drahtquerschnitte (m²) */
  querschnitte: { 1: 1e-6, 2: 2e-6 } as Record<number, number>,
};

export interface StromZustand {
  /** 0 Leiterschaukel, 1 Stromwaage */
  versuch: number;
  /** Stromstärke in A (ohne Vorzeichen; die Richtung gibt stromUm) */
  I: number;
  stromUm: boolean;
  /** Magnet gewendet: Nordpol und Südpol getauscht */
  magnetUm: boolean;
  magnet: number;
  /** Breite des Leiterrahmens (Stromwaage) in m */
  l: number;
  /** Winkel zwischen Leiter und Feld in Grad */
  winkel: number;
  /** Querschnitt des Drahts: 1 = 1 mm², 2 = 2 mm² */
  querschnitt: number;
  /** 1: Die Kraft liest das Kind selbst am Sensor ab */
  ablesen: number;
  /** 1: Elektronen-Lupe im Panel (Kapitel für erhöhtes Niveau) */
  lupe: number;
  lauf: number;
}

export const START: SimZustand = { versuch: 0, I: 0, stromUm: false, magnetUm: false, magnet: 1, l: 0.04, winkel: 90, querschnitt: 1, ablesen: 0, lupe: 0, lauf: 0 };

const zahl = (v: unknown, standard: number, min: number, max: number, schritt: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : standard;
  return Number((Math.round(Math.min(max, Math.max(min, x)) / schritt) * schritt).toPrecision(12));
};

export function normalisiere(z: Partial<SimZustand>): StromZustand {
  const s = START as unknown as StromZustand;
  const l = typeof z.l === "number" ? z.l : s.l;
  return {
    versuch: z.versuch === 1 ? 1 : 0,
    I: zahl(z.I, s.I, 0, K.iMax, 0.1),
    stromUm: z.stromUm === true,
    magnetUm: z.magnetUm === true,
    magnet: z.magnet === 2 ? 2 : 1,
    l: K.breiten.reduce((a, b) => (Math.abs(b - l) < Math.abs(a - l) ? b : a)),
    winkel: zahl(z.winkel, s.winkel, 0, 90, 5),
    querschnitt: z.querschnitt === 2 ? 2 : 1,
    ablesen: z.ablesen === 1 ? 1 : 0,
    lupe: z.lupe === 1 ? 1 : 0,
    lauf: zahl(z.lauf, 0, 0, 9999, 1),
  };
}

export const flussdichte = (z: StromZustand): number => K.B[z.magnet]!;
/** Länge des Leiterstücks im Feld */
export const leiterlaenge = (z: StromZustand): number => (z.versuch === 1 ? z.l : K.stabL);

/**
 * Vorzeichen der Kraftrichtung: +1 im Grundzustand (Leiterschaukel: aus dem Magneten heraus, Stromwaage: nach unten),
 * jedes Umpolen von Strom oder Magnet dreht es um.
 */
export const richtung = (z: StromZustand): 1 | -1 => ((z.stromUm ? -1 : 1) * (z.magnetUm ? -1 : 1)) as 1 | -1;

/** Kraft mit Vorzeichen in N (wahrer Wert). Die Leiterschaukel steht immer quer zum Feld */
export const kraft = (z: StromZustand): number =>
  richtung(z) * z.I * leiterlaenge(z) * flussdichte(z) * (z.versuch === 1 ? Math.sin((z.winkel * Math.PI) / 180) : 1);

/** Ausschlag der Leiterschaukel in Grad (positiv: aus dem Magneten heraus) */
export const ausschlag = (z: StromZustand): number => (z.versuch === 0 ? (Math.atan(kraft(z) / (K.stabM * K.g)) * 180) / Math.PI : 0);

/** Anzeige des tarierten Kraftsensors in N (positiv: nach unten): kleiner Verstärkungsfehler und Rauschen, stetig in I */
export function sensorKraft(z: StromZustand): number {
  const F = kraft(z);
  if (z.I === 0) return 0;
  const satz = z.lauf * 101 + Math.round(z.l * 100) * 7 + z.winkel + z.magnet * 977;
  const rausch = K.sensor * 0.9 * Math.sin(5.3 * z.I + 6.28 * normal(satz, 3));
  return digital(F * (1 + 0.006 * normal(satz, 1)) + rausch, K.sensor);
}

/** Driftgeschwindigkeit der Elektronen in m/s */
export const drift = (z: StromZustand): number => z.I / (K.n * K.e * K.querschnitte[z.querschnitt]!);
/** freie Elektronen im Leiterstück */
export const elektronenzahl = (z: StromZustand): number => K.n * K.querschnitte[z.querschnitt]! * leiterlaenge(z);
/** Lorentzkraft auf ein Elektron in N (Betrag, Leiter quer zum Feld) */
export const lorentz = (z: StromZustand): number => K.e * drift(z) * flussdichte(z) * Math.sin((z.versuch === 1 ? z.winkel : 90) * (Math.PI / 180));
