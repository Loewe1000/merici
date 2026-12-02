// Physik-Kern des Plattenkondensators (S5, erster Teil): C = ε0·ε_r·A/d (auch bei teilweise eingeschobenem Dielektrikum), E = U/d, Q = C·U,
// Energie W = ½·Q·U, Probeladung am Faden. Mit angeschlossener Quelle ist U fest und Q folgt; ist die Quelle getrennt, bleibt Q und U folgt.
// Alles in SI. Der Zustand ist ein flaches Objekt (JSON); Q wird von normalisiere() geführt (die Ladung „merkt“ sich der Zustand).
import { EPS0 } from "../kern/schaltung";

export const K = {
  dMin: 1e-3, dMax: 20e-3,
  aMin: 1e-2, aMax: 5e-2,
  uMin: 10, uMax: 500,
  /** Dielektrika: ε_r (Material X ist das unbekannte Material des Ergebnislevels) */
  eps: [1, 2.3, 3.4, 6],
  epsNamen: ["Luft", "Kunststoff", "Material X", "Glas"],
  /** Probekugel: Ladung, Masse */
  qProbe: 10e-9,
  mProbe: 2e-4,
  g: 9.81,
  /** Durchschlagfeldstärke von Luft (V/m) */
  eDurch: 3e6,
} as const;

export type KondZustand = {
  /** Plattenabstand in m */
  d: number;
  /** Plattenfläche in m² */
  A: number;
  /** ε_r des Dielektrikums */
  eps: number;
  /** Anteil der Platte, den das Dielektrikum bedeckt (0 bis 1) */
  einschub: number;
  /** Spannung der Quelle in V */
  Uq: number;
  /** Quelle vom Kondensator getrennt */
  getrennt: boolean;
  /** dasselbe als Zahl (0 angeschlossen, 1 getrennt): damit der Regler für die Spannung der Quelle nur bei angeschlossener Quelle erscheint */
  /** Probeladung am Faden zeigen */
  probe: boolean;
  /** Ladung der Platten in C (wird geführt) */
  Q: number;
  /** Messen: 0 = „Messwert übernehmen“ trägt Q selbst ein, 1 = Q am Messverstärker ablesen (mit Angabe des Skalenteils), 2 = ablesen ohne Hilfe, 3 = den Ausschlagwinkel α der Probeladung am Gradbogen ablesen (das Level legt es fest, Standard 0) */
  ablesen: number;
};

export const START: KondZustand = { d: 5e-3, A: 2.5e-2, eps: 1, einschub: 1, Uq: 200, getrennt: false, probe: true, Q: 0, ablesen: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const runde = (v: number, schritt: number) => Number((Math.round(v / schritt) * schritt).toPrecision(10));
const naechster = (v: number, liste: readonly number[]) => liste.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), liste[0]!);
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

/** Kapazität: Luftanteil und Dielektrikumsanteil liegen parallel */
export const kapazitaet = (d: number, A: number, eps: number, einschub = 1): number => (EPS0 * A) / d * (1 + (eps - 1) * einschub);

export function normalisiere(z: Partial<Record<string, number | boolean>>): KondZustand {
  const d = runde(grenze(zahl(z.d, START.d), K.dMin, K.dMax), 5e-4);
  const A = runde(grenze(zahl(z.A, START.A), K.aMin, K.aMax), 1e-3);
  const eps = naechster(zahl(z.eps, START.eps), K.eps);
  const einschub = runde(grenze(zahl(z.einschub, START.einschub), 0, 1), 0.05);
  const Uq = runde(grenze(zahl(z.Uq, START.Uq), K.uMin, K.uMax), 10);
  const getrennt = z.getrennt === undefined ? START.getrennt : !!z.getrennt;
  const C = kapazitaet(d, A, eps, einschub);
  const Qalt = zahl(z.Q, 0);
  // Quelle angeschlossen: U = U_q. Getrennt: die Ladung bleibt (hat der Zustand noch keine, lädt die Quelle zuerst).
  const Q = getrennt && Qalt > 0 ? Qalt : C * Uq;
  const ablesen = Math.round(grenze(zahl(z.ablesen, 0), 0, 3));
  return { d, A, eps, einschub, Uq, getrennt, probe: z.probe === undefined ? START.probe : !!z.probe, Q, ablesen };
}

export const spannung = (z: KondZustand): number => z.Q / kapazitaet(z.d, z.A, z.eps, z.einschub);
export const feldstaerke = (z: KondZustand): number => spannung(z) / z.d;
export const energie = (z: KondZustand): number => 0.5 * z.Q * spannung(z);
export const kraftProbe = (z: KondZustand): number => K.qProbe * feldstaerke(z);
/** Ausschlag des Fadens: tan α = F/(m·g) */
export const winkelProbe = (z: KondZustand): number => (Math.atan2(kraftProbe(z), K.mProbe * K.g) * 180) / Math.PI;

export function kennzahlen(z: KondZustand): Record<string, number | string | boolean> {
  const C = kapazitaet(z.d, z.A, z.eps, z.einschub);
  return { C, Q: z.Q, U: spannung(z), E: feldstaerke(z), W: energie(z), alpha: winkelProbe(z), F: kraftProbe(z), getrennt: z.getrennt, eps: z.eps, ueberschlag: feldstaerke(z) > K.eDurch };
}

/** Ablesen mit dem Messverstärker: Ladung auf drei Stellen, Spannung auf 1 V */
export const ablesenQ = (Q: number): number => Number(Q.toPrecision(3));
export const ablesenU = (U: number): number => Math.round(U);
