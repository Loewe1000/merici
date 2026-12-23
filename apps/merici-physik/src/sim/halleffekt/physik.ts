// Physik-Kern zum Hall-Effekt (reine Rechnung, SI-Einheiten, läuft in Node): ein stromdurchflossenes Plättchen im Magnetfeld.
// Lage: Der Strom fließt waagerecht (+x), das Feld zeigt senkrecht in die Plättchenebene. U_H ist die Spannung „oberer minus unterer Querkontakt“.
// Elektronen werden nach oben gedrängt (U_H negativ), Löcher ebenfalls nach oben (U_H positiv): Das Vorzeichen folgt der Ladungsart.
import { digital, teslameter } from "../kern/geraete";
import { normal } from "../kern/zufall";

export const K = {
  e: 1.602e-19,
  /** Feld des Elektromagneten je Ampere Spulenstrom (T/A) */
  bJeA: 0.1,
  spuleMax: 3,
  /** Stromstärke durch das Plättchen: Halbleiter (A), Kupfer (A) */
  isMax: 0.05,
  icMax: 15,
  /** Flussdichte des unbekannten Dauermagneten (T) */
  bUnbekannt: 0.137,
  /** Widerstand, um den die Querkontakte versetzt sind (Ω): Fehlspannung U = I · R */
  rFehl: 0.2,
  /** Widerstand je Teilstrich des Abgleichs (Ω) */
  rAbgleich: 0.05,
} as const;

export interface Material {
  name: string;
  /** Ladungsträgerdichte in 1/m³ */
  n: number;
  /** Dicke (entlang des Feldes) und Breite (zwischen den Querkontakten) in m */
  d: number;
  b: number;
  /** +1: positive Ladungsträger (Löcher), −1: Elektronen */
  vz: 1 | -1;
  /** Metall (Ströme in A, Spannungen in µV) */
  metall: boolean;
}
export const MATERIALIEN: readonly Material[] = [
  { name: "Germanium (n)", n: 1.25e21, d: 1e-3, b: 0.01, vz: -1, metall: false },
  { name: "Germanium (p)", n: 1.25e21, d: 1e-3, b: 0.01, vz: 1, metall: false },
  { name: "Kupferfolie", n: 8.5e28, d: 2.5e-5, b: 0.018, vz: -1, metall: true },
  { name: "Probe X", n: 2.6e21, d: 5e-4, b: 0.01, vz: 1, metall: false },
];

export interface HallZustand {
  material: number;
  /** Strom durch ein Halbleiterplättchen (A) */
  is: number;
  /** Strom durch die Kupferfolie (A) */
  ic: number;
  /** Spulenstrom des Elektromagneten (A) */
  im: number;
  umgepolt: boolean;
  /** 0: Elektromagnet mit Teslameter, 1: unbekannter Dauermagnet */
  quelle: number;
  /** 1: Querkontakte sind etwas versetzt (Fehlspannung) */
  fehl: number;
  /** Stellung des Nullabgleichs in Teilstrichen */
  abgleich: number;
  /** 1: Ladungsträger und Kräfte dürfen gezeigt werden (nach der Erklärung) */
  zeig: number;
  /** 1: U_H wird vom Kind am Gerät abgelesen */
  ablesen: number;
}
export const START: HallZustand = { material: 0, is: 0.03, ic: 10, im: 2, umgepolt: false, quelle: 0, fehl: 0, abgleich: 0, zeig: 0, ablesen: 0 };

const grenze = (v: unknown, lo: number, hi: number, std: number, schritt: number) => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : std;
  return Number((Math.round(Math.min(hi, Math.max(lo, x)) / schritt) * schritt).toPrecision(10)) + 0;
};

export function normalisiere(z: Partial<Record<keyof HallZustand, number | boolean>>): HallZustand {
  return {
    material: grenze(z.material, 0, MATERIALIEN.length - 1, START.material, 1),
    is: grenze(z.is, 0, K.isMax, START.is, 0.001),
    ic: grenze(z.ic, 0, K.icMax, START.ic, 0.5),
    im: grenze(z.im, 0, K.spuleMax, START.im, 0.05),
    umgepolt: typeof z.umgepolt === "boolean" ? z.umgepolt : START.umgepolt,
    quelle: grenze(z.quelle, 0, 1, START.quelle, 1),
    fehl: grenze(z.fehl, 0, 1, START.fehl, 1),
    abgleich: grenze(z.abgleich, -10, 10, START.abgleich, 0.1),
    zeig: grenze(z.zeig, 0, 1, START.zeig, 1),
    ablesen: grenze(z.ablesen, 0, 1, START.ablesen, 1),
  };
}

export const material = (z: HallZustand): Material => MATERIALIEN[z.material]!;
export const strom = (z: HallZustand): number => (material(z).metall ? z.ic : z.is);
/** Flussdichte am Plättchen (T), mit Vorzeichen */
export const feld = (z: HallZustand): number => (z.quelle === 1 ? K.bUnbekannt : z.im * K.bJeA) * (z.umgepolt ? -1 : 1);
/** Driftgeschwindigkeit (m/s): v = I / (n·e·b·d) */
export const drift = (z: HallZustand): number => { const m = material(z); return strom(z) / (m.n * K.e * m.b * m.d); };
/** Hallspannung (V): U_H = ± B·v·b = ± B·I / (n·e·d) */
export const hallSpannung = (z: HallZustand): number => material(z).vz * feld(z) * drift(z) * material(z).b + 0;
/** Fehlspannung durch versetzte Kontakte (V), proportional zum Strom; mit dem Abgleich aufhebbar */
export const fehlSpannung = (z: HallZustand): number => (z.fehl === 1 ? strom(z) * (K.rFehl - z.abgleich * K.rAbgleich) : 0);
/** Spannung zwischen den Querkontakten (V), ohne Rauschen */
export const querSpannung = (z: HallZustand): number => hallSpannung(z) + fehlSpannung(z) + 0;

/** Auflösung des Spannungsmessers in V: 0,1 mV bei Halbleitern, 0,1 µV (Messverstärker) bei Kupfer */
export const aufloesungU = (z: HallZustand): number => (material(z).metall ? 1e-7 : 1e-4);
const schluessel = (...w: number[]) => w.reduce((h, v) => (Math.imul(h, 31) + Math.round(v * 1e4)) | 0, 7) >>> 0;
/** Anzeige des Spannungsmessers (V): Auflösung und kleines Rauschen, bei gleicher Einstellung immer gleich */
export const anzeigeU = (z: HallZustand): number => {
  const res = aufloesungU(z);
  return digital(querSpannung(z) + 0.25 * res * normal(11, schluessel(z.material, strom(z), feld(z), z.fehl, z.abgleich)), res);
};
/** Anzeige des Teslameters (T) oder null beim unbekannten Magneten */
export const anzeigeB = (z: HallZustand): number | null => (z.quelle === 1 ? null : teslameter(feld(z), 3, schluessel(z.im)));
