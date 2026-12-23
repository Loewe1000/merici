// Schul-Röntgengerät: Röhre (Molybdän oder Kupfer), Kollimator, Kristall auf dem Goniometer, Zählrohr bei 2θ. Reine Rechnung in SI (Winkel in Grad).
// Spektrum: Bremskontinuum (Kramers) bis zur Grenzwellenlänge λ = hc/(eU), charakteristische Linien Kα und Kβ, Reflexion nach Bragg in mehreren
// Ordnungen. Die Zählrate streut wie beim echten Zählrohr (Poisson, Nulleffekt, Totzeit aus kern/geraete).
import { impulse } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";

export const NAT = { h: 6.62607015e-34, e: 1.602176634e-19, c: 2.99792458e8 };
/** h·c/e in V·m */
export const HC_E = (NAT.h * NAT.c) / NAT.e;

export interface Anode { name: string; z: number; kAlpha: number; kBeta: number; /** Mindestspannung der K-Linien (V) */ uK: number }
export const ANODEN: readonly Anode[] = [
  { name: "Molybdän", z: 42, kAlpha: 71.07e-12, kBeta: 63.09e-12, uK: 20000 },
  { name: "Kupfer", z: 29, kAlpha: 154.18e-12, kBeta: 139.22e-12, uK: 8980 },
];
export interface Kristall { name: string; d: number; guete: number }
export const KRISTALLE: readonly Kristall[] = [
  { name: "LiF", d: 201.4e-12, guete: 1 },
  { name: "NaCl", d: 282.0e-12, guete: 0.8 },
  { name: "Kristall X", d: 314.6e-12, guete: 0.65 },
];

/** Grenzen des Goniometers in Grad */
export const TH_MIN = 2.5, TH_MAX = 35;
/** Reflexionsvermögen der Ordnungen 1 bis 3 */
const ORDNUNG = [1, 0.22, 0.07];
/** bei den Linien fallen die höheren Ordnungen weniger stark ab, damit auch die kleine Spitze erkennbar bleibt */
const ORDNUNG_LINIE = [1, 0.36, 0.14];
/** Breite einer Linie (Standardabweichung in Grad) durch die Spalte des Kollimators */
const SIGMA = 0.17;

export interface RxZustand {
  U: number; I: number; theta: number; anode: number; kristall: number; tor: number; lauf: number;
  /** Wiederholung des Zählens am selben Winkel */
  zl: number;
  /** Ablesemarke im Spektrum (Grad) */
  marke: number;
  /** Ausschnitt: 0 ganz, 1 Anfang, 2 Lupe um die Marke */
  fenster: number;
  /** 0 keine Tabelle, 1 Linie in mehreren Ordnungen, 2 Netzebenenabstand, 3 Grenzwellenlänge */
  protokoll: number;
  ordnung: number; linie: number;
  /** 1: Spektrum aufnehmen ist abgeschaltet (Einstellaufgaben) */
  ohneScan: number;
  /** aufgenommenes Spektrum: Einstellungen und letzter Winkel (sB = 0: keines) */
  sU: number; sI: number; sA: number; sK: number; sT: number; sB: number;
  /** davor aufgenommenes Spektrum zum Vergleich */
  mU: number; mI: number; mA: number; mK: number; mT: number; mB: number;
}

export const START: SimZustand = {
  U: 35000, I: 1e-3, theta: TH_MIN, anode: 0, kristall: 0, tor: 3, lauf: 0, zl: 0, marke: 10, fenster: 0, protokoll: 0, ordnung: 1, linie: 0, ohneScan: 0,
  sU: 35000, sI: 1e-3, sA: 0, sK: 0, sT: 3, sB: 0, mU: 35000, mI: 1e-3, mA: 0, mK: 0, mT: 3, mB: 0,
};

const zahl = (v: unknown, standard: number, min: number, max: number, schritt: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : standard;
  return Number((Math.round(Math.min(max, Math.max(min, x)) / schritt) * schritt).toPrecision(12));
};
const wahl = (v: unknown, werte: readonly number[]): number => (typeof v === "number" && werte.includes(v) ? v : werte[0]!);
const U = (v: unknown) => zahl(v, 35000, 5000, 35000, 500);
const I = (v: unknown) => zahl(v, 1e-3, 0, 1e-3, 5e-5);
const TOR = (v: unknown) => wahl(v, [3, 1, 10]);
const bis = (v: unknown) => zahl(v, 0, 0, TH_MAX, 0.1);

export function normalisiere(z: Partial<SimZustand>): RxZustand {
  return {
    U: U(z.U), I: I(z.I), theta: zahl(z.theta, TH_MIN, TH_MIN, TH_MAX, 0.05), anode: wahl(z.anode, [0, 1]), kristall: wahl(z.kristall, [0, 1, 2]), tor: TOR(z.tor),
    lauf: zahl(z.lauf, 0, 0, 999, 1), zl: zahl(z.zl, 0, 0, 999, 1), marke: zahl(z.marke, 10, TH_MIN, TH_MAX, 0.05), fenster: wahl(z.fenster, [0, 1, 2]),
    protokoll: wahl(z.protokoll, [0, 1, 2, 3]), ordnung: wahl(z.ordnung, [1, 2, 3]), linie: wahl(z.linie, [0, 1]), ohneScan: wahl(z.ohneScan, [0, 1]),
    sU: U(z.sU), sI: I(z.sI), sA: wahl(z.sA, [0, 1]), sK: wahl(z.sK, [0, 1, 2]), sT: TOR(z.sT), sB: bis(z.sB),
    mU: U(z.mU), mI: I(z.mI), mA: wahl(z.mA, [0, 1]), mK: wahl(z.mK, [0, 1, 2]), mT: TOR(z.mT), mB: bis(z.mB),
  };
}

/** Die Einstellungen, die ein Spektrum festlegen */
export interface Aufnahme { U: number; I: number; anode: number; kristall: number; tor: number; lauf: number }
export const aktuell = (z: RxZustand): Aufnahme => ({ U: z.U, I: z.I, anode: z.anode, kristall: z.kristall, tor: z.tor, lauf: z.lauf });
/** Gehört das aufgenommene Spektrum zu den jetzigen Einstellungen? */
export const passt = (z: RxZustand): boolean => z.sU === z.U && z.sI === z.I && z.sA === z.anode && z.sK === z.kristall && z.sT === z.tor;
/** bis zu welchem Winkel das Spektrum der jetzigen Einstellungen aufgenommen ist (0: nicht) */
export const aufgenommenBis = (z: RxZustand): number => (passt(z) && z.sB > TH_MIN ? z.sB : 0);

export const grenzwellenlaenge = (u: number): number => HC_E / u;
/** Winkel (Grad), unter dem die Wellenlänge λ in der Ordnung n reflektiert wird; null: gibt es nicht */
export function braggWinkel(lambda: number, d: number, n = 1): number | null {
  const s = (n * lambda) / (2 * d);
  return s <= 1 ? (Math.asin(s) * 180) / Math.PI : null;
}

const durchlass = (lambda: number) => Math.exp(-((lambda / 190e-12) ** 3));
const brems = (lambda: number, lm: number) => (lambda > lm ? (lambda / lm - 1) / lambda ** 2 : 0);
// Maßstab: Mo, 35 kV, 1 mA, LiF, erste Ordnung: rund 300 Impulse je Sekunde bei der doppelten Grenzwellenlänge
const BEZUG = (() => {
  const lm = HC_E / 35000, l = 2 * lm, d = KRISTALLE[0]!.d;
  return 300 / (brems(l, lm) * durchlass(l) * 2 * d * Math.sqrt(1 - (l / (2 * d)) ** 2));
})();

/** erwartete Zählrate (je Sekunde, ohne Nulleffekt) beim Kristallwinkel `theta` in Grad */
export function rate(a: Aufnahme, theta: number): number {
  const an = ANODEN[a.anode]!, k = KRISTALLE[a.kristall]!;
  const mA = a.I * 1000;
  const rad = (theta * Math.PI) / 180, sin = Math.sin(rad), cos = Math.cos(rad);
  const lm = grenzwellenlaenge(a.U);
  let r = 1.5 * mA * (a.U / 35000) ** 2;
  for (let n = 1; n <= 3; n++) {
    const l = (2 * k.d * sin) / n;
    r += BEZUG * mA * (an.z / 42) * brems(l, lm) * durchlass(l) * ((2 * k.d * cos) / n) * ORDNUNG[n - 1]! * k.guete;
  }
  if (a.U > an.uK) {
    const staerke = ((a.U / an.uK - 1) / (35000 / an.uK - 1)) ** 1.5;
    for (const [lambda, hoehe] of [[an.kAlpha, 1400], [an.kBeta, 520]] as const) {
      for (let n = 1; n <= 3; n++) {
        const t = braggWinkel(lambda, k.d, n);
        if (t !== null) r += hoehe * mA * staerke * durchlass(lambda) * ORDNUNG_LINIE[n - 1]! * k.guete * Math.exp(-((theta - t) ** 2) / (2 * SIGMA ** 2));
      }
    }
  }
  return r;
}

/** gezählte Impulse in der Torzeit beim Winkel `theta`; gleiche Einstellung gibt denselben Wert, `neu` zählt neu */
export function zaehlung(a: Aufnahme, theta: number, neu = 0): number {
  const lauf = a.lauf * 131 + neu * 9973 + a.U / 500 + Math.round(a.I * 2e4) * 101 + a.anode * 3001 + a.kristall * 7001 + a.tor * 13;
  return impulse(rate(a, theta), a.tor, lauf, Math.round(theta * 20));
}

/** aufgenommenes Spektrum: Winkel in Schritten von 0,1° und gezählte Impulse */
export function spektrum(a: Aufnahme, bisWinkel: number, von = TH_MIN, ende = TH_MAX): [number, number][] {
  const p: [number, number][] = [];
  const letzter = Math.min(bisWinkel, ende);
  for (let i = Math.round(Math.max(von, TH_MIN) * 10); i <= Math.round(letzter * 10); i++) p.push([i / 10, zaehlung(a, i / 10)]);
  return p;
}
