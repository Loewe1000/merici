// Physik-Kern des Doppelspalts mit einzelnen Quantenobjekten (S15), ohne Grafik. SI-Einheiten.
//
// Eine Quelle schickt einzelne Photonen oder Elektronen auf einen Doppelspalt (Spaltabstand g, Spaltbreite b); im Abstand a steht der Schirm. Jedes Objekt
// erzeugt genau einen Treffer; wo er liegt, ist zufällig. Die Wahrscheinlichkeit für einen Ort ist das Quadrat des resultierenden Zeigers (kern/welle.ts):
//   p(s) ~ sinc²(β)·cos²(δ/2)   mit δ = 2π·g·sin(α)/λ        (Welcher-Weg unbekannt: Interferenz)
//   p(s) ~ sinc²(β)                                           (Welcher-Weg bekannt: die Wahrscheinlichkeiten der beiden Wege addieren sich)
// Ein Welcher-Weg-Detektor mit der Güte D (0 bis 1) mischt beides: p = (1 − D)·p_Interferenz + D·p_ohne. Der Kontrast der Streifen ist 1 − D.
// Die Reihenfolge der Treffer ist durch einen festen Zufallsstrom (Durchlauf-Nummer) festgelegt: gleiche Einstellung, gleiche Treffer.
import { E_LADUNG, H_PLANCK, M_ELEKTRON, intensitaet, sinWinkel, type Struktur } from "../kern/welle";

export const K = {
  photon: {
    farben: [{ name: "rot", nm: 650 }, { name: "grün", nm: 532 }, { name: "blau", nm: 450 }],
    g: 250e-6, b: 60e-6, a: 1.0, halb: 12e-3,
  },
  elektron: { g: 0.8e-6, b: 0.2e-6, a: 0.4, halb: 0.5e-3, uMin: 25, uMax: 100 },
  raten: [1, 5, 20, 100],
  /** Zahl der Teilintervalle der Verteilung */
  bins: 800,
  maxTreffer: 20000,
  /** ab so vielen Treffern lassen sich die Maxima im Histogramm ablesen (darunter: „Sammle mehr Treffer“) */
  minTreffer: 1000,
  /** Treffer, die ein Kind in der Musterlösung gesammelt hat (Messen ohne Zeitangabe, ohne Anzeige) */
  musterTreffer: 5000,
  /** Säulen des Histogramms: Teiler von bins; mindestens so viele Säulen je Streifenabstand */
  saeulenJeStreifen: 8,
} as const;

export type EinzelZustand = {
  /** 0 Photonen, 1 Elektronen */
  quelle: number;
  /** Photonen: Farbe (Index) */
  farbe: number;
  /** Elektronen: Beschleunigungsspannung in V */
  U: number;
  /** Treffer je Sekunde */
  rate: number;
  /** Welcher-Weg-Detektor an einem Spalt */
  detektor: boolean;
  /** Güte des Detektors 0 bis 1 */
  guete: number;
  /** Beobachtungspunkt auf dem Schirm von −1 bis 1 (Anteil der halben Schirmbreite) */
  s: number;
  /** Nummer des Durchlaufs (Zufallsstrom) */
  lauf: number;
};

export const START: EinzelZustand = { quelle: 0, farbe: 1, U: 50, rate: 20, detektor: false, guete: 1, s: 0.3, lauf: 1 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(6));
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): EinzelZustand {
  const rate = zahl(z.rate, START.rate);
  return {
    quelle: Math.round(grenze(zahl(z.quelle, START.quelle), 0, 1)),
    farbe: Math.round(grenze(zahl(z.farbe, START.farbe), 0, K.photon.farben.length - 1)),
    U: raster(grenze(zahl(z.U, START.U), K.elektron.uMin, K.elektron.uMax), 5),
    rate: K.raten.reduce((b, x) => (Math.abs(x - rate) < Math.abs(b - rate) ? x : b), K.raten[0] as number),
    detektor: typeof z.detektor === "boolean" ? z.detektor : START.detektor,
    guete: raster(grenze(zahl(z.guete, START.guete), 0, 1), 0.1),
    s: raster(grenze(zahl(z.s, START.s), -1, 1), 0.01),
    lauf: Math.round(grenze(zahl(z.lauf, START.lauf), 1, 20)),
  };
}

export interface Aufbau { lam: number; g: number; b: number; a: number; halb: number }

export function aufbau(z: EinzelZustand): Aufbau {
  if (z.quelle === 0) return { lam: K.photon.farben[z.farbe]!.nm * 1e-9, g: K.photon.g, b: K.photon.b, a: K.photon.a, halb: K.photon.halb };
  return { lam: H_PLANCK / Math.sqrt(2 * M_ELEKTRON * E_LADUNG * z.U), g: K.elektron.g, b: K.elektron.b, a: K.elektron.a, halb: K.elektron.halb };
}

/** Streifenabstand auf dem Schirm in m (Kleinwinkelnäherung λ·a/g) */
export const streifenAbstand = (z: EinzelZustand): number => { const A = aufbau(z); return (A.lam * A.a) / A.g; };
/** Güte, mit der der Weg bekannt ist (0 ohne Detektor) */
export const wegGuete = (z: EinzelZustand): number => (z.detektor ? z.guete : 0);
/** Kontrast der Streifen 1 − D */
export const kontrast = (z: EinzelZustand): number => 1 - wegGuete(z);

const struktur = (A: Aufbau, N: 1 | 2): Struktur => ({ N, g: A.g, b: A.b });
/** Wahrscheinlichkeitsdichte am Schirmort s (m), nicht normiert; Interferenz-Anteil und Anteil ohne Interferenz einzeln */
export const dichteInterferenz = (A: Aufbau, s: number): number => intensitaet(struktur(A, 2), A.lam, sinWinkel(s, A.a));
export const dichteOhne = (A: Aufbau, s: number): number => intensitaet(struktur(A, 1), A.lam, sinWinkel(s, A.a));

const speicher = new Map<string, Float64Array>();

/** Wahrscheinlichkeit je Teilintervall (K.bins Stück über die Schirmbreite von −halb bis +halb); Summe 1 */
export function verteilung(z: EinzelZustand): Float64Array {
  const A = aufbau(z);
  const D = wegGuete(z);
  const key = `${z.quelle}|${z.quelle === 0 ? z.farbe : z.U}|${D}`;
  const alt = speicher.get(key);
  if (alt) return alt;
  const n = K.bins;
  const mit = new Float64Array(n), ohne = new Float64Array(n);
  let sm = 0, so = 0;
  for (let i = 0; i < n; i++) {
    const s = -A.halb + ((i + 0.5) / n) * 2 * A.halb;
    mit[i] = dichteInterferenz(A, s); ohne[i] = dichteOhne(A, s);
    sm += mit[i]!; so += ohne[i]!;
  }
  const p = new Float64Array(n);
  for (let i = 0; i < n; i++) p[i] = (1 - D) * (mit[i]! / sm) + D * (ohne[i]! / so);
  if (speicher.size > 60) speicher.clear();
  speicher.set(key, p);
  return p;
}

/** Zufallszahl 0 bis 1 aus Durchlauf und Nummer (fester Zufallsstrom) */
export function zufallszahl(lauf: number, i: number): number {
  let x = (Math.imul(lauf, 0x9e3779b1) + Math.imul(i + 1, 0x85ebca6b)) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Ort des i-ten Treffers auf dem Schirm von −1 bis 1 (Anteil der halben Breite) */
export function trefferOrt(z: EinzelZustand, i: number): number {
  const p = verteilung(z);
  const u = zufallszahl(z.lauf, i);
  let summe = 0;
  for (let k = 0; k < p.length; k++) {
    const nach = summe + p[k]!;
    if (u <= nach || k === p.length - 1) {
      const innen = p[k]! > 0 ? (u - summe) / p[k]! : 0.5;
      return -1 + ((k + Math.min(1, Math.max(0, innen))) / p.length) * 2;
    }
    summe = nach;
  }
  return 0;
}

const TEILER = [40, 50, 80, 100, 160, 200, 400, 800];
/** Zahl der Säulen des Histogramms: wächst mit der Zahl der Streifen auf dem Schirm, damit jedes Maximum mehrere Säulen breit ist */
export function histogrammSaeulen(z: EinzelZustand): number {
  const A = aufbau(z);
  const soll = K.saeulenJeStreifen / (streifenAbstand(z) / (2 * A.halb));
  return TEILER.find((b) => b >= soll) ?? TEILER[TEILER.length - 1]!;
}

/** Treffer sammeln: Ort und Histogramm */
export class Trefferliste {
  readonly orte = new Float32Array(K.maxTreffer);
  n = 0;
  readonly zaehler: Int32Array;
  constructor(readonly z: EinzelZustand, readonly bins = 40) { this.zaehler = new Int32Array(bins); }
  add(m: number): void {
    for (let k = 0; k < m && this.n < K.maxTreffer; k++) {
      const o = trefferOrt(this.z, this.n);
      this.orte[this.n++] = o;
      this.zaehler[Math.min(this.bins - 1, Math.floor(((o + 1) / 2) * this.bins))]!++;
    }
  }
}

/** erwartete Zahl der Treffer je Histogramm-Intervall bei n Treffern */
export function erwartung(z: EinzelZustand, n: number, bins: number): number[] {
  const p = verteilung(z);
  const out = new Array<number>(bins).fill(0);
  const pro = p.length / bins;
  for (let i = 0; i < p.length; i++) out[Math.min(bins - 1, Math.floor(i / pro))]! += p[i]! * n;
  return out;
}

/**
 * Streifenabstand, den ein Kind aus den Treffern abliest: Im Histogramm wiederholt sich das Streifenmuster; die Periode wird aus der Schwingung der
 * Säulenhöhen bestimmt (Fourier-Analyse über den ganzen Schirm). Das ist genauer als der Abstand einzelner Maxima, die durch die Einhüllende des Einzelspalts
 * etwas verschoben liegen. Der Wert streut: Mit wenigen Treffern ist das Muster verrauscht, mit vielen wird er genauer. Er ist auf 0,1 µm (Elektronen)
 * bzw. 0,01 mm (Photonen) gerundet. Unter K.minTreffer Treffern liest niemand ein Muster ab.
 */
export function abstandAusTreffern(z: EinzelZustand, L: Trefferliste): { ok: true; d: number } | { ok: false; grund: string } {
  const mehr = "Sammle mehr Treffer";
  if (L.n < K.minTreffer) return { ok: false, grund: `${mehr}: Bei ${L.n} Treffern lassen sich die Maxima im Histogramm noch nicht ablesen. Es sollten mindestens ${K.minTreffer} sein.` };
  const nb = L.bins, c = Array.from(L.zaehler);
  const A = aufbau(z);
  // Hann-Fenster über den Schirm; der Mittelwert fällt weg
  const mw = c.reduce((x, y) => x + y, 0) / nb;
  const y = c.map((v, i) => (v - mw) * (0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / nb)));
  const amp = (periode: number): number => {
    let re = 0, im = 0;
    for (let i = 0; i < nb; i++) { const w = (2 * Math.PI * (i + 0.5)) / periode; re += y[i]! * Math.cos(w); im += y[i]! * Math.sin(w); }
    return re * re + im * im;
  };
  // Suche: Perioden von 4 Säulen bis zu einem Fünftel des Schirms (mindestens fünf Streifen), erst grob, dann fein
  let bestP = 0, best = -1;
  for (let p = 4; p <= nb / 5; p *= 1.01) { const a = amp(p); if (a > best) { best = a; bestP = p; } }
  let lo = bestP / 1.02, hi = bestP * 1.02;
  for (let r = 0; r < 40; r++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (amp(m1) < amp(m2)) lo = m1; else hi = m2; }
  const periode = (lo + hi) / 2;
  const d = (periode / nb) * 2 * A.halb;
  return { ok: true, d: z.quelle === 1 ? Number((Math.round(d / 1e-7) * 1e-7).toFixed(9)) : Number((Math.round(d / 1e-5) * 1e-5).toFixed(7)) };
}

/** Richtwert des Streifenabstands in m (auf 0,1 µm bei Elektronen, 0,01 mm bei Photonen gerundet), ohne Treffer: für Aufgabentexte und Musterwerte, nicht für die Messung am Gerät */
export function abstandAblesen(z: EinzelZustand): number {
  const d = streifenAbstand(z);
  return z.quelle === 1 ? Number((Math.round(d / 1e-7) * 1e-7).toFixed(9)) : Number((Math.round(d / 1e-5) * 1e-5).toFixed(7));
}

/** Treffer, die zum Messen vorliegen: die Liste des Schirms (wenn die Fläche offen ist) oder, ohne Fläche (Musterlösung, Selbsttest), so viele, wie bis zur Zeit t entstehen */
export const sichtbar: { liste: Trefferliste | null } = { liste: null };
export function messTreffer(z: EinzelZustand, t?: number): Trefferliste | null {
  const l = sichtbar.liste;
  if (l && l.z.quelle === z.quelle && l.z.farbe === z.farbe && l.z.U === z.U && l.z.detektor === z.detektor && l.z.guete === z.guete && l.z.lauf === z.lauf) return l;
  if (l) return null;
  const m = new Trefferliste(z, histogrammSaeulen(z));
  m.add(t === undefined ? K.musterTreffer : Math.floor(z.rate * t + 1e-9));
  return m;
}

/** Zahl der Treffer, die zur aktuellen Einstellung auf dem Schirm liegen (ohne offene Fläche, z. B. Musterlösung: Muster-Treffer) */
export function trefferZahl(z: EinzelZustand): number {
  const l = sichtbar.liste;
  if (!l) return K.musterTreffer;
  return l.z.quelle === z.quelle && l.z.farbe === z.farbe && l.z.U === z.U && l.z.detektor === z.detektor && l.z.guete === z.guete && l.z.lauf === z.lauf ? l.n : 0;
}

export function kennzahlen(z: EinzelZustand): Record<string, number | string | boolean> {
  const A = aufbau(z);
  return {
    quelle: z.quelle === 0 ? "photon" : "elektron",
    lambdaNm: A.lam * 1e9,
    streifenabstand: streifenAbstand(z),
    kontrast: kontrast(z),
    detektor: z.detektor,
    rate: z.rate,
    beschleunigung: z.quelle === 1 ? z.U : 0,
    treffer: trefferZahl(z),
  };
}

