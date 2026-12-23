// Rechnung zum Kurs „Wellen und stehende Wellen“ (SI-Einheiten, ohne Grafik). Vier Aufbauten:
//   0 Seil mit Erreger links: rechts fest (Reflexion) oder mit Dämpfer (keine Reflexion)
//   1 Ultraschallsender, verschiebbares Mikrofon, Reflexionswand
//   2 zwei Ultraschallsender nebeneinander, Mikrofon auf einer Querschiene
//   3 Mikrowellensender, Empfänger, Metallplatte (gleiche Schiene wie 1)

export const K = {
  g: 9.81,
  /** Seil: Länge (m), Masse je Meter (kg/m), Auslenkung des Erregers (m), Dämpfung (1/m) beim festen Ende und mit Dämpfer */
  L: 1.2, mu: 0.0034, a0: 0.004, alpha: 0.1, alphaLauf: 0.03,
  fMin: 5, fMax: 60, fStep: 0.5,
  mMin: 0.05, mMax: 0.45, mStep: 0.05,
  /** Luft bei 21 °C */
  cSchall: 331.5 + 0.6 * 21,
  fUS: 40000,
  /** Schiene: Lage der Wand, Fahrbereich des Mikrofons, Feinheit (alles m, vom Sender aus) */
  wandUS: 0.25, sMin: 0.16, sMax: 0.24, sStep: 0.0001,
  /** Ort, an dem Mikrofon- und Sendersignal deckungsgleich sind */
  sRef: 0.18,
  /** Spannung des Mikrofons: A / (Weg + s0), Reflexionsfaktor der Wand */
  A: 0.26, s0: 0.03, R: 0.8,
  /** Amplitude der Sender-Kurve am Oszilloskop (V); deutlich größer als die des Mikrofons am Start, damit beide zu sehen sind */
  USender: 1.6,
  /** Zwei Sender: Abstand zur Querschiene, Abstand der Sender, Fahrbereich (m) */
  a: 0.6, d: 0.05, yMax: 0.2, yStep: 0.001, A2: 0.5,
  /** Mikrowellen */
  fMW: 9.4e9, cLicht: 299792458, wandMW: 0.5, mMinMW: 0.25, mMaxMW: 0.45, mStepMW: 0.0005, AMW: 40,
} as const;

export interface WellenZustand {
  versuch: number;
  f: number;
  /** angehängte Masse (kg) */
  m: number;
  /** 0 festes Ende, 1 Dämpfer */
  ende: number;
  /** 0 echtes Tempo, 1 Zeitlupe */
  zeitlupe: number;
  /** Mikrofon auf der Schiene (m vom Sender) */
  s: number;
  /** Empfänger auf der Mikrowellenschiene (m vom Sender) */
  sm: number;
  wand: boolean;
  /** Sendersignal als zweite Kurve */
  ref: boolean;
  /** Zählwerk: Nummer des Minimums */
  nr: number;
  y: number;
  /** zweiter Sender an */
  s2: boolean;
  ablesen: number;
}

export const START: WellenZustand = { versuch: 0, f: 20, m: 0.2, ende: 0, zeitlupe: 1, s: 0.2, sm: 0.35, wand: true, ref: false, nr: 0, y: 0, s2: true, ablesen: 0 };

const zahl = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const raster = (v: number, lo: number, hi: number, schritt: number) => {
  const r = Math.round(Math.min(hi, Math.max(lo, v)) / schritt) * schritt;
  return Number(Math.min(hi, Math.max(lo, r)).toFixed(6));
};

export function normalisiere(z: object): WellenZustand {
  const e = z as Partial<Record<keyof WellenZustand, unknown>>;
  const bit = (v: unknown, d: number) => { const n = zahl(v, d); return n === 1 ? 1 : n === 0 ? 0 : d; };
  const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
  return {
    versuch: Math.min(3, Math.max(0, Math.round(zahl(e.versuch, START.versuch)))),
    f: raster(zahl(e.f, START.f), K.fMin, K.fMax, K.fStep),
    m: raster(zahl(e.m, START.m), K.mMin, K.mMax, K.mStep),
    ende: bit(e.ende, START.ende),
    zeitlupe: bit(e.zeitlupe, START.zeitlupe),
    s: raster(zahl(e.s, START.s), K.sMin, K.sMax, K.sStep),
    sm: raster(zahl(e.sm, START.sm), K.mMinMW, K.mMaxMW, K.mStepMW),
    wand: bool(e.wand, START.wand),
    ref: bool(e.ref, START.ref),
    nr: Math.round(Math.min(30, Math.max(0, zahl(e.nr, 0)))),
    y: raster(zahl(e.y, START.y), -K.yMax, K.yMax, K.yStep),
    s2: bool(e.s2, START.s2),
    ablesen: bit(e.ablesen, 0),
  };
}

// ---- Seil ----
/** Ausbreitungsgeschwindigkeit auf dem gespannten Seil */
export const seilC = (m: number) => Math.sqrt((m * K.g) / K.mu);
export const seilLambda = (z: WellenZustand) => seilC(z.m) / z.f;
/** Frequenz der Grundschwingung (ein Bauch) */
export const grundfrequenz = (m: number) => seilC(m) / (2 * K.L);
/** Zahl der Bäuche, wenn das Seil (festes Ende) nahe genug an einer Eigenfrequenz schwingt, sonst 0 */
export function baeuche(z: WellenZustand): number {
  if (z.ende !== 0) return 0;
  const f1 = grundfrequenz(z.m);
  const n = Math.round(z.f / f1);
  return n >= 1 && Math.abs(z.f - n * f1) <= 0.5 ? n : 0;
}

/** komplexe Zahl [Re, Im] */
type C = readonly [number, number];
const csin = (u: number, v: number): C => [Math.sin(u) * Math.cosh(v), Math.cos(u) * Math.sinh(v)];
const cdiv = (a: C, b: C): C => { const n = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; };

/** Zeiger der Auslenkung an der Stelle x: y(x, t) = Im[P · e^{iωt}] */
export function seilZeiger(z: WellenZustand, x: number): C {
  const k = (2 * Math.PI * z.f) / seilC(z.m);
  if (z.ende === 1) {
    const a = K.a0 * Math.exp(-K.alphaLauf * x);
    return [a * Math.cos(k * x), -a * Math.sin(k * x)];
  }
  // getriebenes Seil mit fest eingespanntem Ende, komplexe Wellenzahl k − iα
  const q = cdiv(csin(k * (K.L - x), -K.alpha * (K.L - x)), csin(k * K.L, -K.alpha * K.L));
  return [K.a0 * q[0], K.a0 * q[1]];
}
export function seilY(z: WellenZustand, x: number, t: number): number {
  const [re, im] = seilZeiger(z, x);
  const w = 2 * Math.PI * z.f * t;
  return re * Math.sin(w) + im * Math.cos(w);
}
export const seilAmplitude = (z: WellenZustand, x: number) => Math.hypot(...seilZeiger(z, x));

// ---- Schiene (Ultraschall und Mikrowellen) ----
export const lambdaUS = K.cSchall / K.fUS;
export const lambdaMW = K.cLicht / K.fMW;

/** Zeiger der Spannung am Mikrofon beziehungsweise Empfänger an der Stelle s */
export function feldZeiger(z: WellenZustand, s: number = z.versuch === 3 ? z.sm : z.s): C {
  const mw = z.versuch === 3;
  const lambda = mw ? lambdaMW : lambdaUS;
  const k = (2 * Math.PI) / lambda;
  const A = mw ? K.AMW / 1000 : K.A;
  const D = mw ? K.wandMW : K.wandUS;
  // Phase so, dass am Ort sRef das Signal des Senders und das direkte Signal übereinstimmen
  const ph = (weg: number) => -k * (weg - (mw ? 0 : K.sRef));
  const hin = A / (s + K.s0);
  let re = hin * Math.cos(ph(s)), im = hin * Math.sin(ph(s));
  if (z.wand) {
    // Metallplatte kehrt das elektrische Feld um, die harte Wand kehrt den Schalldruck nicht um
    const r = mw ? -0.8 : K.R;
    const weg = 2 * D - s;
    const zur = (r * A) / (weg + K.s0);
    re += zur * Math.cos(ph(weg));
    im += zur * Math.sin(ph(weg));
  }
  return [re, im];
}
/** Amplitude der Spannung in V */
export const feldAmplitude = (z: WellenZustand, s?: number) => Math.hypot(...feldZeiger(z, s));
/** Mikrowellen-Empfänger: angezeigte Spannung in V (ganze mV, etwas Rauschen) */
export const anzeigeMW = (z: WellenZustand) => {
  const rausch = 0.0004 * Math.sin(z.sm * 71317) * Math.cos(z.sm * 9173);
  return Math.round((feldAmplitude(z) + rausch) * 1000) / 1000;
};

/** Ortslagen der Minima (m) auf dem Fahrbereich, mit Wand, aufsteigend */
export function minima(versuch: 1 | 3): number[] {
  const z: WellenZustand = { ...START, versuch, wand: true };
  const lo = versuch === 3 ? K.mMinMW : K.sMin, hi = versuch === 3 ? K.mMaxMW : K.sMax;
  const schritt = 0.00001;
  const n = Math.round((hi - lo) / schritt);
  const out: number[] = [];
  let a = feldAmplitude(z, lo), b = feldAmplitude(z, lo + schritt);
  for (let i = 2; i <= n; i++) {
    const c = feldAmplitude(z, lo + i * schritt);
    if (b < a && b <= c) out.push(lo + (i - 1) * schritt);
    a = b; b = c;
  }
  return out;
}

// ---- Zwei Sender ----
export const abstandZu = (y: number, yQuelle: number) => Math.hypot(K.a, y - yQuelle);
/** Gangunterschied der beiden Wege zum Mikrofon (m), positiv auf der oberen Seite */
export const gang = (y: number) => abstandZu(y, -K.d / 2) - abstandZu(y, K.d / 2);
export function zweiZeiger(z: WellenZustand, y: number = z.y): C {
  const k = (2 * Math.PI) / lambdaUS;
  let re = 0, im = 0;
  for (const q of z.s2 ? [K.d / 2, -K.d / 2] : [K.d / 2]) {
    const r = abstandZu(y, q);
    const u = K.A2 / r;
    re += u * Math.cos(-k * r);
    im += u * Math.sin(-k * r);
  }
  return [re, im];
}
/** Ort (m, y > 0) mit dem Gangunterschied n·λ (Bisektion) */
export function ortMitGang(n: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (gang(m) < n * lambdaUS) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
