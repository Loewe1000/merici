// Physik-Kern des Doppelspalts mit einzelnen Quantenobjekten (S15), ohne Grafik. SI-Einheiten.
//
// Eine Quelle schickt einzelne Photonen oder Elektronen auf einen Doppelspalt (Spaltabstand g, Spaltbreite b); im Abstand a steht der Schirm. Jedes Objekt
// erzeugt genau einen Treffer; wo er liegt, ist zufällig. Die Wahrscheinlichkeit für einen Ort ist das Quadrat des resultierenden Zeigers (kern/welle.ts):
//   p(s) ~ sinc²(β)·cos²(δ/2)   mit δ = 2π·g·sin(α)/λ        (Welcher-Weg unbekannt: Interferenz)
//   p(s) ~ sinc²(β)                                           (Welcher-Weg bekannt: die Wahrscheinlichkeiten der beiden Wege addieren sich)
// Ein Welcher-Weg-Detektor mit der Güte D (0 bis 1) mischt beides: p = (1 − D)·p_Interferenz + D·p_ohne. Der Kontrast der Streifen ist 1 − D.
// Die Reihenfolge der Treffer ist durch einen festen Zufallsstrom (Durchlauf-Nummer) festgelegt: gleiche Einstellung, gleiche Treffer.
// Quellen: 0 Photonen (Laser, mit Graufilter gedämpft), 1 Elektronen, 2 kalte Neutronen, 3 Fulleren C60, 4 ein unbekanntes Molekül X.
// Bei Photonen lässt sich ein Spalt schließen (spalt = 1): dann entsteht das Beugungsbild eines Einzelspalts der Breite bE (Unbestimmtheit).
// Zweiter Versuch (versuch = 1): Strahlteiler mit zwei Detektoren und Koinzidenzzähler.
import { E_LADUNG, H_PLANCK, M_ELEKTRON, intensitaet, sinWinkel, spektralRgb, zeigerKette, type Struktur } from "../kern/welle";

export const K = {
  photon: {
    farben: [{ name: "rot", nm: 650 }, { name: "grün", nm: 532 }, { name: "blau", nm: 450 }],
    g: 250e-6, b: 60e-6, a: 1.0, halb: 12e-3,
  },
  elektron: { g: 0.8e-6, b: 0.2e-6, a: 0.4, halb: 0.5e-3, uMin: 25, uMax: 100 },
  neutron: { g: 126e-6, b: 30e-6, a: 5, halb: 0.4e-3, masse: 1.674927498e-27 },
  /** Fulleren C60 (720 u) und das Molekül X: gleiche Anlage (Gitter mit zwei Schlitzen im Nanometerbereich) */
  molekuel: { g: 100e-9, b: 25e-9, a: 1.25, halb: 200e-6, masseC60: 720 * 1.66053906660e-27, masseX: 840 * 1.66053906660e-27 },
  /** Geschwindigkeit der Neutronen und Moleküle in m/s */
  vMin: 100, vMax: 250,
  /** Breite des einzelnen Spalts in m (nur Photonen) */
  einzel: { bMin: 60e-6, bMax: 200e-6 },
  /** ab dieser Zahl „ohne Graufilter“: Das Bild ist hell und gleichmäßig, keine einzelnen Treffer */
  hell: 1_000_000,
  raten: [1, 5, 20, 100, 1_000_000],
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
  /** 0 Doppelspalt, 1 Strahlteiler mit Koinzidenzzähler */
  versuch: number;
  /** Neutronen und Moleküle: Geschwindigkeit in m/s */
  v: number;
  /** Photonen: 0 beide Spalte offen, 1 nur ein Spalt */
  spalt: number;
  /** Breite des einzelnen Spalts in m */
  bE: number;
  /** 1: Den Abstand liest das Kind selbst am Histogramm ab */
  ablesen: number;
  /** Koinzidenz: 0 gedämpfter Laser, 1 Quelle für Photonenpaare mit Auslösedetektor */
  kq: number;
  /** Koinzidenz: Messzeit (Torzeit) in s */
  tor: number;
  /** Koinzidenz: Zeitfenster in ns */
  tau: number;
};

export const START: EinzelZustand = { quelle: 0, farbe: 1, U: 50, rate: 20, detektor: false, guete: 1, s: 0.3, lauf: 1, versuch: 0, v: 150, spalt: 0, bE: 100e-6, ablesen: 0, kq: 0, tor: 10, tau: 10 };
export const TORZEITEN = [1, 10, 100];
export const FENSTER = [5, 10, 50];
const naechstes = (liste: readonly number[], v: number) => liste.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), liste[0]!);

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(6));
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): EinzelZustand {
  const rate = zahl(z.rate, START.rate);
  return {
    quelle: Math.round(grenze(zahl(z.quelle, START.quelle), 0, 4)),
    farbe: Math.round(grenze(zahl(z.farbe, START.farbe), 0, K.photon.farben.length - 1)),
    U: raster(grenze(zahl(z.U, START.U), K.elektron.uMin, K.elektron.uMax), 5),
    rate: K.raten.reduce((b, x) => (Math.abs(x - rate) < Math.abs(b - rate) ? x : b), K.raten[0] as number),
    detektor: typeof z.detektor === "boolean" ? z.detektor : START.detektor,
    guete: raster(grenze(zahl(z.guete, START.guete), 0, 1), 0.1),
    s: raster(grenze(zahl(z.s, START.s), -1, 1), 0.01),
    lauf: Math.round(grenze(zahl(z.lauf, START.lauf), 1, 20)),
    versuch: Math.round(grenze(zahl(z.versuch, START.versuch), 0, 1)),
    v: raster(grenze(zahl(z.v, START.v), K.vMin, K.vMax), 5),
    spalt: Math.round(grenze(zahl(z.spalt, START.spalt), 0, 1)),
    bE: Number((Math.round(grenze(zahl(z.bE, START.bE), K.einzel.bMin, K.einzel.bMax) / 10e-6) * 10e-6).toFixed(9)),
    ablesen: Math.round(grenze(zahl(z.ablesen, START.ablesen), 0, 1)),
    kq: Math.round(grenze(zahl(z.kq, START.kq), 0, 1)),
    tor: naechstes(TORZEITEN, zahl(z.tor, START.tor)),
    tau: naechstes(FENSTER, zahl(z.tau, START.tau)),
  };
}

export interface Aufbau { lam: number; g: number; b: number; a: number; halb: number }

/** nur ein Spalt offen (nur bei Photonen) */
export const einSpalt = (z: EinzelZustand): boolean => z.quelle === 0 && z.spalt === 1;
export const masse = (z: EinzelZustand): number => (z.quelle === 1 ? M_ELEKTRON : z.quelle === 2 ? K.neutron.masse : z.quelle === 3 ? K.molekuel.masseC60 : K.molekuel.masseX);

export function aufbau(z: EinzelZustand): Aufbau {
  if (z.quelle === 0) return { lam: K.photon.farben[z.farbe]!.nm * 1e-9, g: K.photon.g, b: einSpalt(z) ? z.bE : K.photon.b, a: K.photon.a, halb: K.photon.halb };
  if (z.quelle === 1) return { lam: H_PLANCK / Math.sqrt(2 * M_ELEKTRON * E_LADUNG * z.U), g: K.elektron.g, b: K.elektron.b, a: K.elektron.a, halb: K.elektron.halb };
  const A = z.quelle === 2 ? K.neutron : K.molekuel;
  return { lam: H_PLANCK / (masse(z) * z.v), g: A.g, b: A.b, a: A.a, halb: A.halb };
}

/** Streifenabstand auf dem Schirm in m (Kleinwinkelnäherung λ·a/g) */
export const streifenAbstand = (z: EinzelZustand): number => { const A = aufbau(z); return (A.lam * A.a) / A.g; };
/** Güte, mit der der Weg bekannt ist (0 ohne Detektor) */
export const wegGuete = (z: EinzelZustand): number => (z.detektor && !einSpalt(z) ? z.guete : 0);
/** Kontrast der Streifen 1 − D (bei nur einem Spalt gibt es keine Doppelspaltstreifen) */
export const kontrast = (z: EinzelZustand): number => (einSpalt(z) ? 0 : 1 - wegGuete(z));
/** Wie deutlich die Streifen noch sind: Teilweise Weginformation lässt sie schwächer, aber nicht verschwinden */
export const streifenStufe = (z: EinzelZustand): "deutlich" | "schwach" | "keine" => (kontrast(z) > 0.8 ? "deutlich" : kontrast(z) > 0.05 ? "schwach" : "keine");
/** Kennung aller Größen, die die Verteilung und damit die Treffer festlegen (ohne die Zählrate) */
export const trefferSchluessel = (z: EinzelZustand): string => JSON.stringify([z.quelle, z.quelle === 0 ? z.farbe : z.quelle === 1 ? z.U : z.v, einSpalt(z) ? z.bE : 0, wegGuete(z), z.lauf]);

const struktur = (A: Aufbau, N: 1 | 2): Struktur => ({ N, g: A.g, b: A.b });
/** Wahrscheinlichkeitsdichte am Schirmort s (m), nicht normiert; Interferenz-Anteil und Anteil ohne Interferenz einzeln */
export const dichteInterferenz = (A: Aufbau, s: number): number => intensitaet(struktur(A, 2), A.lam, sinWinkel(s, A.a));
export const dichteOhne = (A: Aufbau, s: number): number => intensitaet(struktur(A, 1), A.lam, sinWinkel(s, A.a));

const speicher = new Map<string, Float64Array>();

/** Wahrscheinlichkeit je Teilintervall (K.bins Stück über die Schirmbreite von −halb bis +halb); Summe 1 */
export function verteilung(z: EinzelZustand): Float64Array {
  const A = aufbau(z);
  const D = wegGuete(z);
  const key = `${z.quelle}|${z.quelle === 0 ? z.farbe : z.quelle === 1 ? z.U : z.v}|${einSpalt(z) ? z.bE : 0}|${D}`;
  const alt = speicher.get(key);
  if (alt) return alt;
  const n = K.bins;
  const mit = new Float64Array(n), ohne = new Float64Array(n);
  let sm = 0, so = 0;
  for (let i = 0; i < n; i++) {
    const s = -A.halb + ((i + 0.5) / n) * 2 * A.halb;
    ohne[i] = dichteOhne(A, s); mit[i] = einSpalt(z) ? ohne[i]! : dichteInterferenz(A, s);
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

/** Periode des Streifenmusters (in Säulen) aus der Schwingung der Säulenhöhen (Fourier-Analyse über den ganzen Schirm) */
function periodeAus(c: readonly number[]): number {
  const nb = c.length;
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
  return (lo + hi) / 2;
}

/** Breite des zentralen Maximums beim Einzelspalt (Abstand der beiden ersten Minima) zu einer Spaltbreite */
export const zentralBreite = (A: Aufbau, b: number): number => 2 * A.a * Math.tan(Math.asin(A.lam / b));

/** Beim Einzelspalt: die Spaltbreite, deren Beugungsbild am besten zu den Säulenhöhen passt, daraus die Breite des zentralen Maximums */
function breiteAus(A: Aufbau, c: readonly number[]): number {
  const nb = c.length;
  const guete = (b: number): number => {
    const q = c.map((_, i) => dichteOhne({ ...A, b }, -A.halb + ((i + 0.5) / nb) * 2 * A.halb) + 1e-9);
    const summe = q.reduce((x, y) => x + y, 0);
    return q.reduce((x, v, i) => x + c[i]! * Math.log(v / summe), 0);
  };
  let best = -Infinity, bestB = 0;
  for (let b = 30e-6; b <= 320e-6; b *= 1.03) { const g = guete(b); if (g > best) { best = g; bestB = b; } }
  let lo = bestB / 1.04, hi = bestB * 1.04;
  for (let r = 0; r < 30; r++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (guete(m1) < guete(m2)) lo = m1; else hi = m2; }
  return zentralBreite(A, (lo + hi) / 2);
}

/** Messgröße aus Säulenhöhen: Streifenabstand (Doppelspalt) oder Breite des zentralen Maximums (Einzelspalt), in m */
function schaetze(z: EinzelZustand, c: readonly number[]): number {
  const A = aufbau(z);
  return einSpalt(z) ? breiteAus(A, c) : (periodeAus(c) / c.length) * 2 * A.halb;
}

/** Schrittweite, auf die ein abgelesener Abstand gerundet ist: 0,1 µm, bei Photonen 0,01 mm */
const rundung = (z: EinzelZustand, d: number): number => (z.quelle !== 0 ? Number((Math.round(d / 1e-7) * 1e-7).toFixed(9)) : Number((Math.round(d / 1e-5) * 1e-5).toFixed(7)));

/**
 * Streifenabstand (oder beim Einzelspalt die Breite des zentralen Maximums), den ein Kind aus den Treffern abliest. Der Wert streut: Mit wenigen
 * Treffern ist das Muster verrauscht, mit vielen wird er genauer. Unter K.minTreffer Treffern liest niemand ein Muster ab.
 */
export function abstandAusTreffern(z: EinzelZustand, L: Trefferliste): { ok: true; d: number } | { ok: false; grund: string } {
  const mehr = "Sammle mehr Treffer";
  if (L.n < K.minTreffer) return { ok: false, grund: `${mehr}: Bei ${L.n} Treffern lassen sich die Maxima im Histogramm noch nicht ablesen. Es sollten mindestens ${K.minTreffer} sein.` };
  return { ok: true, d: rundung(z, schaetze(z, Array.from(L.zaehler))) };
}

/**
 * Statistische Unsicherheit der Messgröße: Die Treffer werden in 10 Gruppen geteilt und jeweils eine Gruppe weggelassen (Jackknife).
 * Wie stark sich das Ergebnis dabei ändert, zeigt, wie sehr es vom Zufall abhängt. Ergebnis in m.
 */
export function unsicherheit(z: EinzelZustand, L: Trefferliste): number {
  const G = 10, nb = L.bins;
  const gruppen = Array.from({ length: G }, () => new Array<number>(nb).fill(0));
  for (let i = 0; i < L.n; i++) gruppen[i % G]![Math.min(nb - 1, Math.floor(((L.orte[i]! + 1) / 2) * nb))]!++;
  const werte = gruppen.map((g) => schaetze(z, g.map((v, i) => L.zaehler[i]! - v)));
  const mw = werte.reduce((a, b) => a + b, 0) / G;
  return Math.sqrt(((G - 1) / G) * werte.reduce((a, b) => a + (b - mw) ** 2, 0));
}

/** Richtwert des Streifenabstands in m (auf 0,1 µm bei Elektronen, 0,01 mm bei Photonen gerundet), ohne Treffer: für Aufgabentexte und Musterwerte, nicht für die Messung am Gerät */
export function abstandAblesen(z: EinzelZustand): number {
  return rundung(z, einSpalt(z) ? zentralBreite(aufbau(z), z.bE) : streifenAbstand(z));
}

/** Treffer, die zum Messen vorliegen: die Liste des Schirms (wenn die Fläche offen ist) oder, ohne Fläche (Musterlösung, Selbsttest), so viele, wie bis zur Zeit t entstehen */
export const sichtbar: { liste: Trefferliste | null } = { liste: null };
export function messTreffer(z: EinzelZustand, t?: number): Trefferliste | null {
  const l = sichtbar.liste;
  if (l && trefferSchluessel(l.z) === trefferSchluessel(z)) return l;
  if (l) return null;
  const m = new Trefferliste(z, histogrammSaeulen(z));
  m.add(t === undefined ? K.musterTreffer : Math.floor(z.rate * t + 1e-9));
  return m;
}

/** Zahl der Treffer, die zur aktuellen Einstellung auf dem Schirm liegen (ohne offene Fläche, z. B. Musterlösung: Muster-Treffer) */
export function trefferZahl(z: EinzelZustand): number {
  const l = sichtbar.liste;
  if (!l) return K.musterTreffer;
  return trefferSchluessel(l.z) === trefferSchluessel(z) ? l.n : 0;
}

const QUELLEN = ["photon", "elektron", "neutron", "fulleren", "molekuel"] as const;

/** Länge² des resultierenden Zeigers am Beobachtungspunkt, 1 = größtes Maximum (mit Detektor gemischt nach der Güte) */
export function zeigerQuadrat(z: EinzelZustand): number {
  const A = aufbau(z);
  const sinA = sinWinkel(z.s * A.halb, A.a);
  if (einSpalt(z)) return dichteOhne(A, z.s * A.halb);
  const k = zeigerKette(struktur(A, 2), A.lam, sinA);
  const D = wegGuete(z);
  return (1 - D) * k.betrag2 + D * 2 * k.laenge * k.laenge;
}

export function kennzahlen(z: EinzelZustand): Record<string, number | string | boolean> {
  const A = aufbau(z);
  return {
    quelle: QUELLEN[z.quelle]!,
    lambdaNm: A.lam * 1e9,
    streifenabstand: streifenAbstand(z),
    kontrast: kontrast(z),
    detektor: z.detektor,
    rate: z.rate,
    einzeln: z.rate < K.hell,
    lauf: z.lauf,
    beschleunigung: z.quelle === 1 ? z.U : 0,
    geschwindigkeit: z.quelle >= 2 ? z.v : 0,
    treffer: trefferZahl(z),
    zeigerQuadrat: zeigerQuadrat(z),
    /** Beobachtungspunkt in Streifenabständen von der Mitte */
    streifen: (z.s * A.halb) / streifenAbstand(z),
    koinzidenzQuelle: z.kq === 1 ? "paar" : "laser",
    messzeit: z.tor,
    strahlteiler: z.versuch === 1,
  };
}

// ---------------------------------------------------------------- Koinzidenz

/** Zählraten der beiden Quellen am Strahlteiler (je Sekunde) */
export const ZAEHLRATEN = {
  /** stark gedämpfter Laser: jeder Detektor für sich */
  laser: { a: 20000, b: 20000 },
  /** Photonenpaare: Der Auslösedetektor T meldet ein Photon, das zweite läuft zum Strahlteiler. Von 100 Meldungen kommen je 5 bei A oder B an */
  paar: { t: 100000, ta: 5000, tb: 5000, /** Anteil gegenüber zufälligem Zusammentreffen bei 10 ns Fenster (mehrere Paare gleichzeitig) */ rest: 0.02 },
};

/** Poisson-verteilte Zahl mit dem Mittelwert m aus zwei festen Zufallszahlen */
function poisson(m: number, lauf: number, i: number): number {
  if (m <= 0) return 0;
  if (m < 40) {
    let p = Math.exp(-m), summe = p, k = 0;
    const u = zufallszahl(lauf + 101, i);
    while (u > summe && k < 200) { k++; p *= m / k; summe += p; }
    return k;
  }
  const u = Math.max(1e-9, zufallszahl(lauf + 101, i)), v = zufallszahl(lauf + 211, i);
  return Math.max(0, Math.round(m + Math.sqrt(m) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
}

export interface Zaehlung {
  /** Auslösedetektor T (nur bei Photonenpaaren) */
  T: number | null;
  /** Meldungen von A und B (bei Photonenpaaren nur die zusammen mit T) */
  A: number; B: number;
  /** A und B gleichzeitig (bei Photonenpaaren dazu T) */
  AB: number;
  /** So viele Zusammentreffen erwartet man, wenn A und B unabhängig voneinander ansprechen */
  zufall: number;
}

export function zaehlung(z: EinzelZustand): Zaehlung {
  const T = z.tor, tau = z.tau * 1e-9, l = z.lauf, s = z.tau * 1000 + z.tor;
  if (z.kq === 0) {
    const R = ZAEHLRATEN.laser;
    const A = poisson(R.a * T, l, s + 1), B = poisson(R.b * T, l, s + 2);
    return { T: null, A, B, AB: poisson(R.a * R.b * tau * T, l, s + 3), zufall: (A * B * tau) / T };
  }
  const R = ZAEHLRATEN.paar;
  const Tn = poisson(R.t * T, l, s + 4), A = poisson(R.ta * T, l, s + 5), B = poisson(R.tb * T, l, s + 6);
  return { T: Tn, A, B, AB: poisson(((R.rest * z.tau) / 10) * ((R.ta * R.tb) / R.t) * T, l, s + 7), zufall: (A * B) / Tn };
}

/** Farbe der Treffer und des Strahls. Grün ohne Rotanteil: Sonst wirkt ein dicht belegtes Maximum gelb */
export const anzeigeFarbe = (z: EinzelZustand): readonly [number, number, number] =>
  z.quelle !== 0 ? [0.45, 1, 0.55] : K.photon.farben[z.farbe]!.nm === 532 ? [0.12, 1, 0.25] : spektralRgb(K.photon.farben[z.farbe]!.nm * 1e-9);

/** Stand der Zähler am Strahlteiler: Anteil der Messzeit, die schon abgelaufen ist (0 vor dem Start). Anzeige und 3D-Zähler lesen beide hier */
export const zaehlStand = { schluessel: "", anteil: 0 };
export const zaehlSchluessel = (z: EinzelZustand): string => `${z.kq}|${z.tor}|${z.tau}|${z.lauf}`;
export const zaehlAnteil = (z: EinzelZustand): number => (zaehlStand.schluessel === zaehlSchluessel(z) ? zaehlStand.anteil : 0);
