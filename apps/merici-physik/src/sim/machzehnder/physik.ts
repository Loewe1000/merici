// Mach-Zehnder-Interferometer: Strahlteiler 1, zwei Arme mit je einem Spiegel, Strahlteiler 2, Detektoren D1 und D2.
// Reine Rechnung. Jeder Weg bekommt einen Zeiger (komplexe Zahl) je Polarisationsrichtung; die Zeiger desselben Ausgangs und derselben Richtung
// werden addiert, die Längenquadrate der Richtungen ergeben die Nachweiswahrscheinlichkeit. Quelle: unter 45° linear polarisiert.
// Verlängert man Arm 1 um d, dreht sich sein Zeiger um 2π·d/λ. Bei d = 0 landet (ohne Störung) alles in D1.
import { poisson, zufallszahl } from "../kern/zufall";
import type { SimZustand } from "../kern/typen";

export const K = {
  /** Wellenlängen in m: 0 Laser, 1 Einzelphotonenquelle (rot), 2 Quelle B (infrarot) */
  lambda: [632.8e-9, 632.8e-9, 810e-9],
  /** Photonen je Sekunde am ersten Strahlteiler */
  rate: 1000,
  /** Dunkelzählrate je Detektor (je Sekunde) */
  dunkel: 4,
  /** höchste Sichtbarkeit des echten Aufbaus (Justierung); beim Zählen mit Messzeit */
  v0: 0.96,
  /** schlechter justierter Aufbau (Zustand just = 1) */
  v1: 0.9,
  dMax: 1600,
  nMax: 20000,
};

export interface MzZustand {
  /** 0 Laserstrahl, 1 einzelne Photonen, 2 einzelne Photonen aus Quelle B */
  q: number;
  /** 0 Photonen einzeln schicken, 1 Zähler mit Messzeit */
  modus: number;
  /** Verlängerung von Arm 1 in nm */
  d: number;
  /** Strahlteiler 2: 0 entfernt, 1 eingesetzt, 2 Zufall (nach Strahlteiler 1 entschieden) */
  bs2: number;
  /** 0 frei, 1 Arm 1 versperrt, 2 Arm 2 versperrt */
  sperre: number;
  /** Polarisationsfilter in beiden Armen */
  pf: boolean;
  /** Winkel zwischen den beiden Filtern in Grad */
  theta: number;
  /** Filter vor den Detektoren: 0 keines, 1 bei 0°, 2 bei 45°, 3 bei 90°, 4 bei −45° */
  rad: number;
  /** Messzeit in s */
  tor: number;
  /** ausgesendete Photonen (einzeln) */
  n: number;
  lauf: number;
  /** Ausbaustufe: 0 Grundaufbau, 1 Sperre, 2 Filter, 3 Filter und Radierer, 4 Strahlteiler 2 wählbar, 5 alles */
  geraet: number;
  /** 1: Zeigerkarte anbieten */
  zg: number;
  /** 1: Quellenblende zu, die Zähler sehen nur den Untergrund */
  zu: number;
  /** Justierung: 0 gut, 1 etwas schlechter */
  just: number;
}

export const START: SimZustand = { q: 1, modus: 0, d: 0, bs2: 1, sperre: 0, pf: false, theta: 90, rad: 0, tor: 1, n: 0, lauf: 1, geraet: 5, zg: 1, zu: 0, just: 0 };

const zahl = (v: unknown, standard: number, min: number, max: number, schritt = 1): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : standard;
  return Math.round(Math.min(max, Math.max(min, x)) / schritt) * schritt;
};

export function normalisiere(z: Partial<SimZustand>): MzZustand {
  return {
    q: zahl(z.q, 1, 0, 2),
    modus: zahl(z.modus, 0, 0, 1),
    d: zahl(z.d, 0, 0, K.dMax, 10),
    bs2: zahl(z.bs2, 1, 0, 2),
    sperre: zahl(z.sperre, 0, 0, 2),
    pf: z.pf === true || z.pf === 1,
    theta: zahl(z.theta, 90, 0, 90, 5),
    rad: zahl(z.rad, 0, 0, 4),
    tor: z.tor === 10 ? 10 : 1,
    n: zahl(z.n, 0, 0, K.nMax),
    lauf: zahl(z.lauf, 1, 0, 9999),
    geraet: zahl(z.geraet, 5, 0, 6),
    zg: zahl(z.zg, 1, 0, 1),
    zu: zahl(z.zu, 0, 0, 1),
    just: zahl(z.just, 0, 0, 1),
  };
}

/** Wellenlänge der Quelle in m */
export const lambdaVon = (z: MzZustand): number => K.lambda[z.q]!;
/** Drehung des Zeigers von Arm 1 gegen Arm 2 */
export const phase = (z: MzZustand): number => (2 * Math.PI * z.d * 1e-9) / lambdaVon(z);

export type Zeiger = [re: number, im: number];
/** Zeiger eines Wegs an einem Ausgang, getrennt nach den beiden Polarisationsrichtungen (waagerecht, senkrecht) */
export type Weg = [Zeiger, Zeiger];

const RAD_WINKEL = [0, 0, 45, 90, -45];
const G = Math.PI / 180;

/** Die Zeiger der beiden Wege an D1 und D2. `mitBs2` überschreibt die Stellung bei Zufallswahl */
export function wege(z: MzZustand, mitBs2 = z.bs2 !== 0): { d1: [Weg, Weg]; d2: [Weg, Weg] } {
  const fi = phase(z);
  const pol = (arm: 1 | 2): [number, number] => {
    // ohne Filter: Richtung der Quelle (45°); mit Filter: Anteil in Filterrichtung, symmetrisch um 45°
    if (!z.pf) return [Math.SQRT1_2, Math.SQRT1_2];
    const a = (45 + (arm === 1 ? -1 : 1) * (z.theta / 2)) * G;
    const durch = Math.cos(a - 45 * G);
    return [durch * Math.cos(a), durch * Math.sin(a)];
  };
  const arm = (nr: 1 | 2, faktor: number): Weg => {
    const offen = z.sperre === nr ? 0 : 1;
    const [x, y] = pol(nr);
    const w = nr === 1 ? fi : 0;
    let v: Weg = [[x * faktor * offen * Math.cos(w), x * faktor * offen * Math.sin(w)], [y * faktor * offen * Math.cos(w), y * faktor * offen * Math.sin(w)]];
    if (z.rad > 0) {
      // Filter hinter Strahlteiler 2: nur der Anteil in Filterrichtung kommt durch
      const b = RAD_WINKEL[z.rad]! * G, c = Math.cos(b), s = Math.sin(b);
      const re = v[0][0] * c + v[1][0] * s, im = v[0][1] * c + v[1][1] * s;
      v = [[re * c, im * c], [re * s, im * s]];
    }
    return v;
  };
  const leer: Weg = [[0, 0], [0, 0]];
  if (!mitBs2) return { d1: [arm(1, Math.SQRT1_2), leer], d2: [leer, arm(2, Math.SQRT1_2)] };
  // Strahlteiler 2 teilt jeden Arm noch einmal; an D2 zeigt Arm 2 entgegengesetzt
  return { d1: [arm(1, 0.5), arm(2, 0.5)], d2: [arm(1, 0.5), arm(2, -0.5)] };
}

const q2 = (w: Zeiger) => w[0] * w[0] + w[1] * w[1];
const summe = ([a, b]: [Weg, Weg], v: number): number => {
  // Längenquadrat der Summe; bei unvollkommener Justierung (v < 1) wird der Anteil, der sich überlagert, verkleinert
  let ohne = 0, misch = 0;
  for (const k of [0, 1] as const) {
    ohne += q2(a[k]) + q2(b[k]);
    misch += 2 * (a[k][0] * b[k][0] + a[k][1] * b[k][1]);
  }
  return Math.max(0, ohne + v * misch);
};

/** Wahrscheinlichkeit, dass ein ausgesendetes Photon in D1 bzw. D2 klickt (Rest: in Sperre oder Filter geschluckt) */
export function wahrscheinlich(z: MzZustand, mitBs2 = z.bs2 !== 0, v = 1): [number, number] {
  const w = wege(z, mitBs2);
  return [summe(w.d1, v), summe(w.d2, v)];
}

export interface Zaehlung { n: number; d1: number; d2: number; weg: number }
const leer = (): Zaehlung => ({ n: 0, d1: 0, d2: 0, weg: 0 });

/** Schicksal des Photons Nummer i: Stellung von Strahlteiler 2 und Detektor (0: ohne Klick) */
export interface Klick { drin: boolean; det: 0 | 1 | 2 }
function klickVon(z: MzZustand): (i: number) => Klick {
  const pm = wahrscheinlich(z, true), po = wahrscheinlich(z, false);
  return (i) => {
    const drin = z.bs2 === 2 ? zufallszahl(z.lauf + 4111, i) < 0.5 : z.bs2 === 1;
    const [p1, p2] = drin ? pm : po;
    const u = zufallszahl(z.lauf, i);
    return { drin, det: u < p1 ? 1 : u < p1 + p2 ? 2 : 0 };
  };
}

/** Die letzten (höchstens `anzahl`) der n ausgesendeten Photonen in der Reihenfolge des Aussendens */
export function klickFolge(z: MzZustand, anzahl = 20): Klick[] {
  const k = klickVon(z), ab = Math.max(0, z.n - anzahl);
  return Array.from({ length: z.n - ab }, (_, i) => k(ab + i));
}

/** Die ersten n Photonen des Laufs: jedes Photon landet in genau einem Detektor (oder in keinem). Bei Zufallswahl getrennt nach Stellung des Strahlteilers 2 */
export function einzelKlicks(z: MzZustand): { mit: Zaehlung; ohne: Zaehlung } {
  const mit = leer(), ohne = leer();
  const klick = klickVon(z);
  for (let i = 0; i < z.n; i++) {
    const k = klick(i);
    const g = k.drin ? mit : ohne;
    g.n++;
    if (k.det === 1) g.d1++;
    else if (k.det === 2) g.d2++;
    else g.weg++;
  }
  return { mit, ohne };
}

const schluessel = (z: MzZustand): number => z.d + 2000 * (z.q + 3 * (z.bs2 + 3 * (z.sperre + 3 * ((z.pf ? 1 + z.theta / 5 : 0) + 20 * (z.rad + 5 * (z.tor === 10 ? 1 : 0))))));

/** Zählerstände nach der Messzeit (mit Zählstatistik und Dunkelzählern) */
export function zaehler(z: MzZustand): [number, number] {
  const [p1, p2] = z.zu ? [0, 0] : wahrscheinlich(z, z.bs2 !== 0, z.just ? K.v1 : K.v0);
  const k = schluessel(z);
  return [p1, p2].map((p, i) => poisson((K.rate * p + K.dunkel) * z.tor, z.lauf + 31 * i, k)) as [number, number];
}

// ---------------------------------------------------------------- Auswertung: periodische Kurve y = c + a·cos(2πx/P) + b·sin(2πx/P)

export interface Schwingung { P: number; c: number; A: number; x0: number; rest: number }

function loese(P: number, pkt: readonly (readonly [number, number])[]): Schwingung | null {
  const zeilen = pkt.map(([x, y]) => [[1, Math.cos((2 * Math.PI * x) / P), Math.sin((2 * Math.PI * x) / P)], y] as const);
  const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => zeilen.reduce((s, [b]) => s + b[i]! * b[j]!, 0)));
  const v = [0, 1, 2].map((i) => zeilen.reduce((s, [b, y]) => s + b[i]! * y, 0));
  const det = (q: number[][]) => q[0]![0]! * (q[1]![1]! * q[2]![2]! - q[1]![2]! * q[2]![1]!) - q[0]![1]! * (q[1]![0]! * q[2]![2]! - q[1]![2]! * q[2]![0]!) + q[0]![2]! * (q[1]![0]! * q[2]![1]! - q[1]![1]! * q[2]![0]!);
  const d = det(m);
  if (Math.abs(d) < 1e-3) return null;
  const [c, a, b] = [0, 1, 2].map((k) => det(m.map((z, i) => z.map((w, j) => (j === k ? v[i]! : w)))) / d) as [number, number, number];
  const rest = zeilen.reduce((s, [f, y]) => s + (y - c - a * f[1]! - b * f[2]!) ** 2, 0);
  return { P, c, A: Math.hypot(a, b), x0: (Math.atan2(b, a) * P) / (2 * Math.PI), rest };
}

/** Beste Periode (in m, zwischen 350 nm und 2000 nm) für Messpunkte (Weg in m, Zählrate); null, wenn die Punkte dafür nicht reichen */
export function periodenFit(pkt: readonly (readonly [number, number])[]): Schwingung | null {
  if (new Set(pkt.map((p) => p[0].toPrecision(4))).size < 5) return null;
  let best: Schwingung | null = null;
  for (let P = 350; P <= 2000; P += 1) {
    const s = loese(P * 1e-9, pkt);
    if (s && (!best || s.rest < best.rest)) best = s;
  }
  return best;
}
