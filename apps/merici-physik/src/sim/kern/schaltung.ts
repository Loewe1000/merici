// Schaltungs-Kern (Plan Teil C, S4/S5/S10): gewöhnliche Differentialgleichungen für RC-, RL- und RLC-Kreise mit festem Zeitschritt (Runge-Kutta 4. Ordnung),
// dazu die geschlossenen Lösungen (für den Selbsttest und für Kurven, die nicht mitgerechnet werden müssen). Alles in SI, ohne Grafik und ohne React.
// Vorzeichen: u_C ist die Spannung am Kondensator, i der Strom im Kreis; positiv, wenn er den Kondensator auflädt (du_C/dt = i/C).

export const MU0 = 4e-7 * Math.PI;
export const EPS0 = 8.8541878128e-12;

/** Ableitungen: f(t, y, dy) schreibt dy aus y */
export type Ableitung = (t: number, y: readonly number[], dy: number[]) => void;

/** Fester Zeitschritt, RK4; die Arbeitsfelder werden nur einmal angelegt (keine Speicherzuteilung im Lauf) */
export class Loeser {
  t: number;
  readonly y: number[];
  private readonly k1: number[]; private readonly k2: number[]; private readonly k3: number[]; private readonly k4: number[]; private readonly h: number[];
  constructor(private readonly f: Ableitung, y0: readonly number[], t0 = 0) {
    this.y = [...y0];
    this.t = t0;
    const n = y0.length;
    this.k1 = new Array<number>(n).fill(0); this.k2 = [...this.k1]; this.k3 = [...this.k1]; this.k4 = [...this.k1]; this.h = [...this.k1];
  }
  schritt(dt: number): void {
    const { y, k1, k2, k3, k4, h, f } = this;
    const n = y.length;
    f(this.t, y, k1);
    for (let i = 0; i < n; i++) h[i] = y[i]! + 0.5 * dt * k1[i]!;
    f(this.t + 0.5 * dt, h, k2);
    for (let i = 0; i < n; i++) h[i] = y[i]! + 0.5 * dt * k2[i]!;
    f(this.t + 0.5 * dt, h, k3);
    for (let i = 0; i < n; i++) h[i] = y[i]! + dt * k3[i]!;
    f(this.t + dt, h, k4);
    for (let i = 0; i < n; i++) y[i] = y[i]! + (dt / 6) * (k1[i]! + 2 * k2[i]! + 2 * k3[i]! + k4[i]!);
    this.t += dt;
  }
  /** bis t_ende in Schritten von höchstens dt rechnen */
  bis(tEnde: number, dt: number): void {
    const n = Math.max(1, Math.ceil((tEnde - this.t) / dt - 1e-9));
    const s = (tEnde - this.t) / n;
    for (let i = 0; i < n; i++) this.schritt(s);
  }
}

export interface Rlc { R: number; L: number; C: number }
export type Quelle = (t: number) => number;
const keine: Quelle = () => 0;

/** Reihenkreis aus R, L, C mit Quellenspannung e(t): y = [u_C, i, E_R]; E_R ist die am Widerstand in Wärme umgesetzte Energie */
export const reihenkreis = (p: Rlc, e: Quelle = keine): Ableitung => (t, y, dy) => {
  const uC = y[0]!, i = y[1]!;
  dy[0] = i / p.C;
  dy[1] = (e(t) - p.R * i - uC) / p.L;
  dy[2] = p.R * i * i;
};

/** RC-Kreis (Aufladen über R aus der Quelle e(t)): y = [u_C]; der Strom folgt aus i = (e − u_C)/R */
export const rcKreis = (R: number, C: number, e: Quelle): Ableitung => (t, y, dy) => { dy[0] = (e(t) - y[0]!) / (R * C); };

/** RL-Kreis: y = [i] */
export const rlKreis = (R: number, L: number, e: Quelle): Ableitung => (t, y, dy) => { dy[0] = (e(t) - R * y[0]!) / L; };

// ---------- Dämpfung und geschlossene Lösungen des freien Kreises (u_C(0) = U0, i(0) = 0) ----------

export type Daempfung = "ungedaempft" | "schwach" | "grenzfall" | "kriech";
export interface Schwingung {
  /** Abklingkonstante δ = R/(2L) */
  delta: number;
  /** Eigenkreisfrequenz ω0 = 1/√(L·C) */
  w0: number;
  /** Kreisfrequenz der gedämpften Schwingung (0, wenn der Kreis nicht schwingt) */
  wd: number;
  /** Periodendauer T = 2π/ω_d (Infinity, wenn der Kreis nicht schwingt) */
  T: number;
  /** Widerstand des aperiodischen Grenzfalls 2·√(L/C) */
  rKrit: number;
  art: Daempfung;
}

export function schwingung(p: Rlc): Schwingung {
  const delta = p.R / (2 * p.L);
  const w0 = 1 / Math.sqrt(p.L * p.C);
  const rKrit = 2 * Math.sqrt(p.L / p.C);
  const d2 = w0 * w0 - delta * delta;
  const rel = (p.R - rKrit) / rKrit;
  const art: Daempfung = p.R <= 0 ? "ungedaempft" : Math.abs(rel) < 1e-9 ? "grenzfall" : d2 > 0 ? "schwach" : "kriech";
  const wd = art === "ungedaempft" ? w0 : art === "schwach" ? Math.sqrt(d2) : 0;
  return { delta, w0, wd, T: wd > 0 ? (2 * Math.PI) / wd : Infinity, rKrit, art };
}

/** Thomsonsche Gleichung T = 2π·√(L·C) */
export const thomson = (L: number, C: number): number => 2 * Math.PI * Math.sqrt(L * C);

export function uCFrei(p: Rlc, U0: number, t: number): number {
  const s = schwingung(p);
  const e = Math.exp(-s.delta * t);
  if (s.art === "grenzfall") return U0 * e * (1 + s.delta * t);
  if (s.art === "kriech") { const b = Math.sqrt(s.delta * s.delta - s.w0 * s.w0); return U0 * e * (Math.cosh(b * t) + (s.delta / b) * Math.sinh(b * t)); }
  return U0 * e * (Math.cos(s.wd * t) + (s.delta / s.wd) * Math.sin(s.wd * t));
}

export function iFrei(p: Rlc, U0: number, t: number): number {
  const s = schwingung(p);
  const e = Math.exp(-s.delta * t);
  if (s.art === "grenzfall") return -(U0 / p.L) * t * e;
  if (s.art === "kriech") { const b = Math.sqrt(s.delta * s.delta - s.w0 * s.w0); return -(U0 / (p.L * b)) * e * Math.sinh(b * t); }
  return -(U0 / (p.L * s.wd)) * e * Math.sin(s.wd * t);
}

/** Energie im Kondensator, in der Spule */
export const feldEnergieC = (C: number, u: number) => 0.5 * C * u * u;
export const feldEnergieL = (L: number, i: number) => 0.5 * L * i * i;

// ---------- erzwungene Schwingung (Reihenkreis an der Wechselspannung U_G·sin(2π·f·t)) ----------

export interface Erzwungen {
  /** Amplitude des Stroms */
  iAmp: number;
  /** Amplitude der Kondensatorspannung */
  uCAmp: number;
  /** Verhältnis Û_C/Û_G */
  verhaeltnis: number;
  /** Phase des Stroms gegenüber U_G im Bogenmaß (positiv: Strom eilt voraus) */
  psi: number;
  /** Phase von U_C gegenüber U_G im Bogenmaß: 0 bei kleinen, −π/2 bei der Resonanz, −π bei großen Frequenzen */
  phiC: number;
}

export function erzwungen(p: Rlc, UG: number, f: number): Erzwungen {
  const w = 2 * Math.PI * f;
  const X = w * p.L - 1 / (w * p.C);
  const Z = Math.hypot(p.R, X);
  const iAmp = UG / Z;
  const psi = Math.atan2(-X, p.R);
  return { iAmp, uCAmp: iAmp / (w * p.C), verhaeltnis: iAmp / (w * p.C) / UG, psi, phiC: psi - Math.PI / 2 };
}

// ---------- RC und RL ----------

export const tauRC = (R: number, C: number) => R * C;
export const tauRL = (R: number, L: number) => L / R;
/** Aufladen aus der Quelle U0 (u_C(0) = 0): Spannung, Strom */
export const rcLadenU = (U0: number, tau: number, t: number) => U0 * (1 - Math.exp(-t / tau));
export const rcLadenI = (U0: number, R: number, tau: number, t: number) => (U0 / R) * Math.exp(-t / tau);
/** Entladen über R (u_C(0) = U0): Spannung, Betrag des Stroms */
export const rcEntladenU = (U0: number, tau: number, t: number) => U0 * Math.exp(-t / tau);
export const rcEntladenI = rcLadenI;
/** Einschalten der Spule: I(t) = (U/R)·(1 − e^(−t/τ)); Ausschalten über denselben Widerstand: I(t) = I0·e^(−t/τ) */
export const rlEin = (U0: number, R: number, tau: number, t: number) => (U0 / R) * (1 - Math.exp(-t / tau));
export const rlAus = (I0: number, tau: number, t: number) => I0 * Math.exp(-t / tau);

/** Trapezregel für ∫ y dx über Wertepaare (Fläche unter dem Diagramm) */
export function flaeche(punkte: readonly (readonly [number, number])[]): number {
  let s = 0;
  for (let k = 1; k < punkte.length; k++) s += 0.5 * (punkte[k]![1] + punkte[k - 1]![1]) * (punkte[k]![0] - punkte[k - 1]![0]);
  return s;
}
