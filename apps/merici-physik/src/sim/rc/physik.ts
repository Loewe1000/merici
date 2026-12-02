// Physik-Kern des RC-Kreises (S5, zweiter Teil): Laden und Entladen eines Kondensators über einen Widerstand. Die Kurven kommen aus dem ODE-Löser
// (kern/schaltung.ts, im Panel); hier stehen Zustand, τ = R·C und die geschlossenen Lösungen für das Ablesen und die Prüfung. Alles in SI.
import { rcEntladenI, rcEntladenU, rcLadenI, rcLadenU } from "../kern/schaltung";

export const K = {
  rMin: 1e3, rMax: 1e5,
  cMin: 1e-5, cMax: 4.7e-4,
  uMin: 2, uMax: 12,
  tempi: [1, 2, 5],
  /** der Durchlauf endet nach so vielen Zeitkonstanten */
  laufTau: 6,
  /** Rechenschritte pro Zeitkonstante */
  schritteProTau: 500,
} as const;

export type RcZustand = {
  /** Widerstand in Ω */
  R: number;
  /** Kapazität in F */
  C: number;
  /** Spannung der Quelle in V */
  U0: number;
  /** false = Laden aus der Quelle, true = Entladen über den Widerstand */
  entladen: boolean;
  /** Ablaufgeschwindigkeit (1 = Grundtempo, in dem 5 Zeitkonstanten gut 10 Sekunden dauern) */
  tempo: number;
  /** Messen: 0 = „Messwert übernehmen“ trägt I selbst ein, 1 = I am Strommesser ablesen (Toleranz ein Teilstrich), 2 = ablesen (halber Teilstrich); das Level legt es fest, Standard 0 */
  ablesen: number;
};

export const START: RcZustand = { R: 1e4, C: 1e-4, U0: 6, entladen: false, tempo: 1, ablesen: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const runde = (v: number, schritt: number) => Number((Math.round(v / schritt) * schritt).toPrecision(10));
const naechster = (v: number, liste: readonly number[]) => liste.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), liste[0]!);
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): RcZustand {
  return {
    R: runde(grenze(zahl(z.R, START.R), K.rMin, K.rMax), 500),
    C: runde(grenze(zahl(z.C, START.C), K.cMin, K.cMax), 1e-5),
    U0: runde(grenze(zahl(z.U0, START.U0), K.uMin, K.uMax), 1),
    entladen: z.entladen === undefined ? START.entladen : !!z.entladen,
    tempo: naechster(zahl(z.tempo, START.tempo), K.tempi),
    ablesen: Math.min(2, Math.max(0, Math.round(zahl(z.ablesen, START.ablesen)))),
  };
}

export const tau = (z: RcZustand): number => z.R * z.C;
/** Anfangsstrom U0/R */
export const strom0 = (z: RcZustand): number => z.U0 / z.R;
/** Spannung am Kondensator zur Zeit t */
export const uC = (z: RcZustand, t: number): number => (z.entladen ? rcEntladenU(z.U0, tau(z), t) : rcLadenU(z.U0, tau(z), t));
/** Betrag des Stroms zur Zeit t */
export const strom = (z: RcZustand, t: number): number => (z.entladen ? rcEntladenI(z.U0, z.R, tau(z), t) : rcLadenI(z.U0, z.R, tau(z), t));
/** Halbwertszeit des Stroms (und der Spannung beim Entladen) T½ = τ·ln(2) */
export const halbwert = (z: RcZustand): number => tau(z) * Math.LN2;
export const laufDauer = (z: RcZustand): number => K.laufTau * tau(z);
/** Ladung, die insgesamt fließt: Q = C·U0 */
export const ladung = (z: RcZustand): number => z.C * z.U0;

export function kennzahlen(z: RcZustand): Record<string, number | string | boolean> {
  return { tau: tau(z), R: z.R, C: z.C, I0: strom0(z), halbwert: halbwert(z), Q: ladung(z), entladen: z.entladen };
}

export const ablesen = (v: number, stellen = 3): number => Number(v.toPrecision(stellen));

/** Nachkommastellen für Zeiten in s: unter 1 s drei, unter 10 s zwei, sonst eine */
export const zeitStellen = (v: number): number => (v < 1 ? 3 : v < 10 ? 2 : 1);

/** Mindestabstand zweier Messzeiten in Einheiten von τ: Sechs Zeiten decken so mindestens 2τ ab (5 · 0,4 τ) */
export const MESS_ABSTAND_TAU = 0.4;
