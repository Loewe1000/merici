// Mechanische Schwingungen am Stativ: Federpendel (mit Dämpfung), Fadenpendel und Federpendel mit Erreger (erzwungene Schwingung).
// Rein rechnerisch, SI-Einheiten. Die Auslenkung y(t) ist analytisch: freie Schwingung y = ŷ·e^(−δt)·sin(ω_d·t) (Start in der Ruhelage nach oben),
// erzwungene Schwingung als Summe aus stationärem Anteil Â·cos(Ω·t − φ) und abklingender Eigenschwingung (Start in Ruhe), damit sind
// beim Einschwingen Schwebungen zu sehen. Die Federmasse bleibt unberücksichtigt.
import type { SimZustand } from "../kern/typen";

export const G = 9.81;
/** Erregeramplitude (m): Hub des Exzenters */
export const S_ERREGER = 0.004;
/** Federn der Sammlung: Zustandswert → Federkonstante in N/m. X und Y sind Federn ohne Aufdruck */
export const FEDERN: Record<number, { name: string; D: number; unbekannt?: boolean }> = {
  1: { name: "A", D: 10 },
  2: { name: "B", D: 20 },
  3: { name: "C", D: 40 },
  4: { name: "X", D: 16, unbekannt: true },
  5: { name: "Y", D: 25, unbekannt: true },
};
/** Dämpfer: Reibungskoeffizient b in kg/s */
export const DAEMPFER: Record<number, { name: string; b: number }> = {
  0: { name: "Luft", b: 0.004 },
  1: { name: "Pappscheibe", b: 0.12 },
  2: { name: "Wasserbad", b: 0.35 },
};
export const PERIODEN = [1, 5, 10, 20] as const;

export interface PendelZustand extends SimZustand {
  /** 0 Federpendel, 1 Fadenpendel, 2 Federpendel mit Erreger */
  versuch: number;
  feder: number;
  /** Masse in kg */
  m: number;
  /** Amplitude des Anstoßes in m */
  A: number;
  /** Fadenlänge in m */
  l: number;
  daempfer: number;
  /** Erregerfrequenz in Hz */
  fE: number;
  /** Anzahl der gestoppten Schwingungen */
  perioden: number;
  /** abgelesene Stoppuhr in s (0: noch nicht gestoppt) */
  stopp: number;
  /** Bewegungssensor mit Diagramm (1) oder nur Stoppuhr (0) */
  sensor: number;
  /** Kraftsensor am Aufhänger */
  kraft: number;
  /** Energiebalken */
  energie: number;
  /** 1: die Zahl am Anstoß ist verdeckt (die Amplitude wird im Diagramm abgelesen) */
  verdeckt: number;
  /** Gipfel im Diagramm ablesen: 0 aus, 1 ihre Zeit, 2 ihre Höhe */
  gipfel: number;
  /** mit Erreger: Frequenz, bei der sich die Schwingung schon aufgebaut hat (0: noch nicht), setzt die Anzeige nach der Einschwingzeit */
  eingeschwungen: number;
}

export const START: PendelZustand = { versuch: 0, feder: 2, m: 0.2, A: 0.04, l: 0.6, daempfer: 0, fE: 1, perioden: 10, stopp: 0, sensor: 1, kraft: 0, energie: 0, verdeckt: 0, gipfel: 0, eingeschwungen: 0 };

const zahl = (v: unknown, lo: number, hi: number, schritt: number, ersatz: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : ersatz;
  return Number((Math.min(hi, Math.max(lo, Math.round(x / schritt) * schritt))).toPrecision(10));
};
const eins = (v: unknown, liste: readonly number[], ersatz: number): number => (typeof v === "number" && liste.includes(v) ? v : ersatz);

export function normalisiere(z: Partial<SimZustand>): PendelZustand {
  const versuch = eins(z.versuch, [0, 1, 2], START.versuch);
  return {
    versuch,
    feder: eins(z.feder, [1, 2, 3, 4, 5], START.feder),
    m: zahl(z.m, 0.1, 0.5, 0.05, START.m),
    A: zahl(z.A, 0.01, 0.06, 0.005, START.A),
    l: zahl(z.l, 0.2, 1, 0.005, START.l),
    // Mit Erreger braucht es eine Dämpfung, sonst schlüge das Pendel in der Resonanz an
    daempfer: eins(z.daempfer, versuch === 2 ? [1, 2] : [0, 1, 2], versuch === 2 ? 1 : 0),
    fE: zahl(z.fE, 0.5, 3, 0.01, START.fE),
    perioden: eins(z.perioden, PERIODEN, START.perioden),
    stopp: zahl(z.stopp, 0, 600, 0.01, 0),
    sensor: eins(z.sensor, [0, 1], 1),
    kraft: eins(z.kraft, [0, 1], 0),
    energie: eins(z.energie, [0, 1], 0),
    verdeckt: eins(z.verdeckt, [0, 1], 0),
    gipfel: eins(z.gipfel, [0, 1, 2], 0),
    eingeschwungen: zahl(z.eingeschwungen, 0, 3, 0.01, 0),
  };
}

export const federkonstante = (z: PendelZustand): number => FEDERN[z.feder]!.D;
/** Abklingkonstante δ = b/(2m) in 1/s */
export const delta = (z: PendelZustand): number => (z.versuch === 1 ? 0.002 : DAEMPFER[z.daempfer]!.b / (2 * z.m));
export const omega0 = (z: PendelZustand): number => (z.versuch === 1 ? Math.sqrt(G / z.l) : Math.sqrt(federkonstante(z) / z.m));
export const eigenfrequenz = (z: PendelZustand): number => omega0(z) / (2 * Math.PI);
/** Periodendauer der freien, ungedämpften Schwingung (bei Luft praktisch auch die wirkliche) */
export const periode = (z: PendelZustand): number => (2 * Math.PI) / omega0(z);
const omegaD = (z: PendelZustand): number => Math.sqrt(Math.max(1e-6, omega0(z) ** 2 - delta(z) ** 2));

/** Amplitude der eingeschwungenen erzwungenen Schwingung bei der Erregerfrequenz f (m) */
export function resonanzAmplitude(z: PendelZustand, f = z.fE): number {
  const D = federkonstante(z), b = DAEMPFER[z.daempfer]!.b, w = 2 * Math.PI * f;
  return (D * S_ERREGER) / Math.hypot(D - z.m * w * w, b * w);
}
const phase = (z: PendelZustand): number => {
  const w = 2 * Math.PI * z.fE;
  return Math.atan2(DAEMPFER[z.daempfer]!.b * w, federkonstante(z) - z.m * w * w);
};
/** Zeit, nach der das Einschwingen praktisch vorbei ist (s) */
export const einschwingzeit = (z: PendelZustand): number => 3 / delta(z);

/** Auslenkung aus der Ruhelage zur Zeit t (m), nach oben bzw. zur Seite positiv */
export function auslenkung(z: PendelZustand, t: number): number {
  if (z.versuch === 2) {
    // Lösung mit y(0) = 0 und v(0) = 0: stationäre Schwingung minus ihr Startwert als gedämpfte Eigenschwingung
    const a = resonanzAmplitude(z), w = 2 * Math.PI * z.fE, p = phase(z), d = delta(z), wd = omegaD(z);
    const c = -a * Math.cos(p), s = (-a * w * Math.sin(p) + d * c) / wd;
    return a * Math.cos(w * t - p) + Math.exp(-d * t) * (c * Math.cos(wd * t) + s * Math.sin(wd * t));
  }
  return z.A * Math.exp(-delta(z) * t) * Math.sin(omegaD(z) * t);
}
/** Nummer und Zeit des letzten Umkehrpunkts oben bis zur Zeit t (freie Schwingung); null vor dem ersten */
export function letzterGipfel(z: PendelZustand, t: number): { k: number; t: number } | null {
  const w = omegaD(z), erster = Math.atan2(w, delta(z)) / w, T = (2 * Math.PI) / w;
  const k = Math.floor((t - erster) / T + 1e-9) + 1;
  return k >= 1 ? { k, t: erster + (k - 1) * T } : null;
}
/** Passt die gestoppte Zeit zur Zahl der Schwingungen? Reaktion beim Drücken ist erlaubt, Verzählen und bloßes Antippen nicht */
export const stoppzeitPasst = (z: PendelZustand): boolean => Math.abs(z.stopp - z.perioden * periode(z)) <= Math.max(0.45, 0.08 * z.perioden * periode(z));
/** Auslenkung des Aufhängepunkts durch den Erreger (m) */
export const erreger = (z: PendelZustand, t: number): number => (z.versuch === 2 ? S_ERREGER * Math.cos(2 * Math.PI * z.fE * t) : 0);
export const geschwindigkeit = (z: PendelZustand, t: number): number => (auslenkung(z, t + 1e-5) - auslenkung(z, Math.max(0, t - 1e-5))) / (t >= 1e-5 ? 2e-5 : t + 1e-5);
export function energien(z: PendelZustand, t: number): { spann: number; kin: number; summe: number; anfang: number } {
  const D = federkonstante(z), y = auslenkung(z, t), v = geschwindigkeit(z, t);
  const spann = 0.5 * D * y * y, kin = 0.5 * z.m * v * v;
  return { spann, kin, summe: spann + kin, anfang: 0.5 * z.m * (z.A * omegaD(z)) ** 2 };
}

export function kennzahlen(z: PendelZustand): Record<string, number | string> {
  // Mit Erreger zählt erst, was man sehen konnte: Amplitude und Richtung beim Suchen der Resonanz gibt es nach dem Einschwingen
  const fertig = z.versuch !== 2 || Math.abs(z.eingeschwungen - z.fE) < 0.005;
  const a = resonanzAmplitude(z);
  // −1: Takt zu langsam, +1: zu schnell, 0: passt
  const takt = a >= 0.056 ? 0 : Math.sign(z.fE - eigenfrequenz(z));
  return {
    eingeschwungen: fertig ? "ja" : "nein",
    takt: fertig ? takt : "?",
    T: periode(z), f0: eigenfrequenz(z), A: z.A, m: z.m, l: z.l,
    D: federkonstante(z),
    amplitude: z.versuch !== 2 ? z.A : fertig ? a : "?",
    daempfer: z.daempfer,
  };
}
