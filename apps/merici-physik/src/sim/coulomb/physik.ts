// Coulomb-Versuch: zwei geladene Metallkugeln, eine am Kraftsensor, die andere auf einem Schlitten. Reine Rechnung, SI-Einheiten.
// Punktladungen: F = Q₁·Q₂ / (4π·ε₀·r²). Bei kleinem Abstand verschieben sich die Ladungen auf den Kugeln (Influenz): für gleich große
// Kugeln mit Radius R näherungsweise Faktor 1 − 4·(R/r)³ bei gleichnamigen und 1 + 4·(R/r)³ bei ungleichnamigen Ladungen.
// Ladung einer Kugel: Q = 4π·ε₀·R·U. Sie fließt langsam ab: Q(t) = Q(0)·exp(−t/τ).
import type { SimZustand } from "../kern/typen";
import { digital } from "../kern/geraete";
import { normal } from "../kern/zufall";

export const K = {
  eps0: 8.854e-12,
  /** Radius beider Kugeln in m */
  R: 0.02,
  uMax: 25000,
  rMin: 0.05,
  rMax: 0.25,
  /** Zeitkonstante des Ladungsverlusts in Minuten (trockene Luft, saubere Isolierstäbe) */
  tau: 28,
  /** Auflösung des Kraftsensors (N) und des Messverstärkers (C) */
  sensor: 1e-5,
  ladung: 1e-10,
};
export const COULOMB = 1 / (4 * Math.PI * K.eps0);

export interface CoulombZustand {
  /** Ladespannungen in V */
  U1: number;
  U2: number;
  /** Kugel 2 negativ geladen (Kugel 1 ist immer positiv) */
  minus: boolean;
  /** Abstand der Kugelmitten in m */
  r: number;
  /** Minuten seit dem Aufladen (nur im Versuch zum Ladungsverlust) */
  t: number;
  /** 1: Regler für die Wartezeit sichtbar */
  warten: number;
  /** 1: Die Kraft liest das Kind selbst am Sensor ab */
  ablesen: number;
  /** 1: Der Kraftsensor ist abgedeckt (Rechenaufgabe) */
  blind: number;
  lauf: number;
}

export const START: SimZustand = { U1: 15000, U2: 15000, minus: false, r: 0.2, t: 0, warten: 0, ablesen: 0, blind: 0, lauf: 0 };

const zahl = (v: unknown, standard: number, min: number, max: number, schritt: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : standard;
  return Number((Math.round(Math.min(max, Math.max(min, x)) / schritt) * schritt).toPrecision(12));
};

export function normalisiere(z: Partial<SimZustand>): CoulombZustand {
  const s = START as unknown as CoulombZustand;
  return {
    U1: zahl(z.U1, s.U1, 0, K.uMax, 1000),
    U2: zahl(z.U2, s.U2, 0, K.uMax, 1000),
    minus: z.minus === true,
    r: zahl(z.r, s.r, K.rMin, K.rMax, 0.005),
    t: zahl(z.t, 0, 0, 15, 1),
    warten: z.warten === 1 ? 1 : 0,
    ablesen: z.ablesen === 1 ? 1 : 0,
    blind: z.blind === 1 ? 1 : 0,
    lauf: zahl(z.lauf, 0, 0, 9999, 1),
  };
}

const rest = (z: CoulombZustand) => Math.exp(-z.t / K.tau);
const ladungAus = (U: number) => 4 * Math.PI * K.eps0 * K.R * U;
/** wahre Ladungen in C (mit Vorzeichen) */
export const q1 = (z: CoulombZustand): number => ladungAus(z.U1) * rest(z);
export const q2 = (z: CoulombZustand): number => (z.minus ? -1 : 1) * ladungAus(z.U2) * rest(z);

/** Kraft zwischen Punktladungen in N; positiv: Abstoßung */
export const punktKraft = (a: number, b: number, r: number): number => (COULOMB * a * b) / (r * r);
/** Korrektur durch Influenz bei gleich großen Kugeln */
export const influenzFaktor = (r: number, gleichnamig: boolean): number => 1 + (gleichnamig ? -1 : 1) * 4 * (K.R / r) ** 3;
/** Kraft auf die Kugeln in N; positiv: Abstoßung */
export const kraft = (z: CoulombZustand): number => punktKraft(q1(z), q2(z), z.r) * influenzFaktor(z.r, !z.minus);

/** Anzeige des tarierten Kraftsensors in N: kleiner Verstärkungsfehler je Abstand, auf 0,01 mN; wächst stetig mit den Ladungen */
export function sensorKraft(z: CoulombZustand): number {
  const F = kraft(z);
  return F === 0 ? 0 : digital(F * (1 + 0.004 * normal(z.lauf * 101 + Math.round(z.r * 200), 1)), K.sensor);
}
/** Anzeige des Messverstärkers in C (mit Vorzeichen) */
export function verstaerker(z: CoulombZustand, kugel: 1 | 2): number {
  const Q = kugel === 1 ? q1(z) : q2(z);
  return Q === 0 ? 0 : digital(Q * (1 + 0.003 * normal(z.lauf + 17 * kugel, 5)), K.ladung);
}

/** Feldstärke der beiden Ladungen (als Punktladungen in den Mitten) in der Zeichenebene; Kugel 1 bei x = 0, Kugel 2 bei x = r */
export function feld(a: number, b: number, r: number, x: number, y: number): [number, number] {
  let ex = 0, ey = 0;
  for (const [q, x0] of [[a, 0], [b, r]] as const) {
    const dx = x - x0, d = Math.hypot(dx, y) || 1e-9;
    const e = (COULOMB * q) / (d * d * d);
    ex += e * dx;
    ey += e * y;
  }
  return [ex, ey];
}

/** Lage des feldfreien Punkts zwischen den Kugeln, gemessen von der Mitte von Kugel 1 (m); null: Dazwischen gibt es keinen */
export function nullstelle(z: CoulombZustand): number | null {
  const a = q1(z), b = q2(z);
  if (!(a > 0 && b > 0)) return null;
  return z.r / (1 + Math.sqrt(b / a));
}

export interface FeldAufbau { a: number; b: number; r: number }
/** Feldlinien in der Zeichenebene (Punkte in m). `voll`: Ladung, zu der 12 Linien gehören */
export function feldlinien({ a, b, r }: FeldAufbau, voll: number, rand = 0.14): [number, number][][] {
  const linien: [number, number][][] = [];
  const radius = K.R, schritt = 0.003;
  const anzahl = (q: number) => (q === 0 ? 0 : Math.max(6, Math.min(28, 2 * Math.round((6 * Math.abs(q)) / voll))));
  const spur = (x0: number, winkel: number, richtung: 1 | -1) => {
    let x = x0 + radius * Math.cos(winkel), y = radius * Math.sin(winkel);
    const p: [number, number][] = [[x, y]];
    const einheit = (px: number, py: number): [number, number] => {
      const [ex, ey] = feld(a, b, r, px, py);
      const n = Math.hypot(ex, ey) || 1;
      return [(richtung * ex) / n, (richtung * ey) / n];
    };
    for (let i = 0; i < 400; i++) {
      const k1 = einheit(x, y);
      const k2 = einheit(x + (schritt / 2) * k1[0], y + (schritt / 2) * k1[1]);
      x += schritt * k2[0];
      y += schritt * k2[1];
      p.push([x, y]);
      if ((a !== 0 && Math.hypot(x, y) < radius) || (b !== 0 && Math.hypot(x - r, y) < radius)) return { p, trifft: true };
      if (x < -rand || x > r + rand || Math.abs(y) > rand) break;
    }
    return { p, trifft: false };
  };
  // Von der positiven Ladung laufen die Linien weg (mit dem Feld), zur negativen hin (gegen das Feld verfolgt)
  for (const [q, x0, erste] of [[a, 0, true], [b, r, false]] as const) {
    const n = anzahl(q);
    for (let i = 0; i < n; i++) {
      const winkel = (2 * Math.PI * (i + 0.5)) / n + (erste ? Math.PI : 0);
      const s = spur(x0, winkel, q > 0 ? 1 : -1);
      // Linien, die von der zweiten Ladung zur ersten laufen, sind schon gezeichnet
      if (!erste && s.trifft && a * b < 0) continue;
      linien.push(q > 0 ? s.p : s.p.reverse());
    }
  }
  return linien;
}
