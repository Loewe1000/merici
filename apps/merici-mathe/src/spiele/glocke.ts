// Glockenkurven-Passer (Q Kapitel 10, Normalverteilung als Modell): Ein Histogramm aus Messdaten ist gegeben. Das Kind stellt μ und σ
// einer Glockenkurve so ein, dass sie zu den Daten passt. Die Passung ist die Überdeckung von Säulen und Glocke
// (Summe der kleineren Werte je Klasse, 100 % = deckungsgleich). Stufe 3 mischt Daten ein, zu denen keine Glocke passt:
// Dann muss das Kind „Keine Glocke passt“ sagen und den Grund aus einer Auswahl nennen.
import type { Rnd } from "./zufallslabor";

export type GStufe = 1 | 2 | 3;
export type GArt = "normal" | "schief" | "zwei" | "gleich";

export interface Szene {
  name: string;
  einheit: string;
  muWerte: number[];
  sigmaWerte: number[];
  muSchritt: number;
  sigmaSchritt: number;
  breite: number;
}

export interface GRunde {
  stufe: GStufe;
  art: GArt;
  name: string;
  einheit: string;
  /** Klassengrenzen: Klasse i = [grenzen[i], grenzen[i+1]) */
  grenzen: number[];
  /** relative Häufigkeiten der Klassen (Summe 1) */
  haeufig: number[];
  n: number;
  /** Mittelwert und Standardabweichung der Stichprobe (für Hinweise, nicht angezeigt) */
  mittel: number;
  sd: number;
  muSchritt: number;
  sigmaSchritt: number;
  /** ein Bereich, in dem μ und σ eingestellt werden können */
  muBereich: [number, number];
  sigmaBereich: [number, number];
  start: { mu: number; sigma: number };
  /** nötige Passung (0 bis 1) für „passt“ */
  schranke: number;
  /** die Werte, mit denen die Daten erzeugt wurden (Test) */
  wahr?: { mu: number; sigma: number };
  live: boolean;
}

export const GLOCKE_RUNDEN = 4;
export const GLOCKE_FEHLER = 2;

const SZENEN: Szene[] = [
  { name: "Körpergröße von Erwachsenen", einheit: "cm", muWerte: [162, 165, 168, 171, 174, 177], sigmaWerte: [6, 6.5, 7, 7.5, 8], muSchritt: 1, sigmaSchritt: 0.5, breite: 4 },
  { name: "Füllmenge von Wasserflaschen", einheit: "ml", muWerte: [498, 499, 500, 501, 502], sigmaWerte: [3, 3.5, 4, 4.5], muSchritt: 1, sigmaSchritt: 0.5, breite: 2 },
  { name: "Reaktionszeit beim Fangtest", einheit: "ms", muWerte: [230, 240, 250, 260, 270, 280], sigmaWerte: [25, 30, 35], muSchritt: 5, sigmaSchritt: 5, breite: 20 },
  { name: "Gewicht von Broten", einheit: "g", muWerte: [740, 750, 760], sigmaWerte: [10, 12.5, 15], muSchritt: 5, sigmaSchritt: 2.5, breite: 10 },
  { name: "Punkte in einem Intelligenztest", einheit: "Punkte", muWerte: [95, 100, 105], sigmaWerte: [12, 15], muSchritt: 1, sigmaSchritt: 1, breite: 10 },
];

// ---------- Normalverteilung ----------

/** Standardnormalverteilung Φ (Abramowitz/Stegun 7.1.26, Fehler unter 1,5 · 10⁻⁷) */
export function phi(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const poly = ((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592;
  const erf = 1 - poly * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}
export const normalAnteil = (mu: number, sigma: number, a: number, b: number) => phi((b - mu) / sigma) - phi((a - mu) / sigma);
export const dichte = (mu: number, sigma: number, x: number) => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI));

/** Passung: Überdeckung der Säulen durch die Glocke, 0 bis 1 */
export function passung(r: Pick<GRunde, "grenzen" | "haeufig">, mu: number, sigma: number): number {
  let s = 0;
  r.haeufig.forEach((h, i) => { s += Math.min(h, normalAnteil(mu, sigma, r.grenzen[i], r.grenzen[i + 1])); });
  return s;
}

/** Anteil der Messwerte zwischen a und b (innerhalb einer Klasse gleichmäßig verteilt angenommen) */
export function anteilImBereich(r: Pick<GRunde, "grenzen" | "haeufig">, a: number, b: number): number {
  let s = 0;
  r.haeufig.forEach((h, i) => {
    const lo = r.grenzen[i], hi = r.grenzen[i + 1];
    s += h * Math.max(0, Math.min(1, (Math.min(b, hi) - Math.max(a, lo)) / (hi - lo)));
  });
  return s;
}

// ---------- Daten erzeugen ----------

const norm = (rnd: Rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

function histogramm(daten: number[], breite: number, lo?: number, hi?: number) {
  const mn = lo ?? Math.floor(Math.min(...daten) / breite) * breite;
  const mx = hi ?? (Math.floor(Math.max(...daten) / breite) + 1) * breite;
  const k = Math.round((mx - mn) / breite);
  const zahl = new Array(k).fill(0);
  for (const x of daten) { const i = Math.min(k - 1, Math.max(0, Math.floor((x - mn) / breite))); zahl[i]++; }
  return { grenzen: Array.from({ length: k + 1 }, (_, i) => mn + i * breite), haeufig: zahl.map((c) => c / daten.length) };
}

const mittelwert = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const standardabw = (xs: number[]) => { const m = mittelwert(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

export const SCHIEF = { name: "Wartezeit am Schalter", einheit: "min", mittel: 6, breite: 2 };
export const ZWEI = { name: "Körpergröße einer gemischten Gruppe aus Kindern und Erwachsenen", einheit: "cm", mu1: 122, mu2: 172, sigma: 8, breite: 6 };
export const GLEICH = { name: "Wartezeit an einer Bahnschranke", einheit: "min", von: 0, bis: 12, breite: 1.5 };

export function gRunde(stufe: GStufe, rnd: Rnd, art?: GArt): GRunde {
  const welche: GArt = art ?? (stufe < 3 ? "normal" : rnd() < 0.5 ? waehle(rnd, ["schief", "zwei", "gleich"] as const) : "normal");
  const n = stufe === 1 ? 500 : stufe === 2 ? 400 : 350;
  let daten: number[] = [];
  let name = "", einheit = "";
  let breite = 1, lo: number | undefined, hi: number | undefined;
  let wahr: GRunde["wahr"];
  let szene: Szene | null = null;
  if (welche === "normal") {
    szene = waehle(rnd, SZENEN);
    const mu = waehle(rnd, szene.muWerte), sigma = waehle(rnd, szene.sigmaWerte);
    daten = Array.from({ length: n }, () => mu + sigma * norm(rnd));
    name = szene.name; einheit = szene.einheit; breite = szene.breite; wahr = { mu, sigma };
    lo = Math.floor((mu - 4 * sigma) / breite) * breite;
    hi = Math.ceil((mu + 4 * sigma) / breite) * breite;
  } else if (welche === "schief") {
    const mittel = waehle(rnd, [3, 6, 9]);
    daten = Array.from({ length: n }, () => -mittel * Math.log(1 - rnd()));
    name = SCHIEF.name; einheit = SCHIEF.einheit; breite = mittel / 3; lo = 0; hi = 4 * mittel;
  } else if (welche === "zwei") {
    const m1 = waehle(rnd, [118, 122, 126]), m2 = waehle(rnd, [168, 172, 176]);
    daten = Array.from({ length: n }, () => (rnd() < 0.5 ? m1 : m2) + ZWEI.sigma * norm(rnd));
    name = ZWEI.name; einheit = ZWEI.einheit; breite = ZWEI.breite; lo = 90; hi = 210;
  } else {
    const bis = waehle(rnd, [8, 12, 16]);
    daten = Array.from({ length: n }, () => GLEICH.von + (bis - GLEICH.von) * rnd());
    name = GLEICH.name; einheit = GLEICH.einheit; breite = bis / 8; lo = GLEICH.von; hi = bis;
  }
  if (stufe === 3) { name = "Messreihe"; einheit = "Messwerte"; }
  const { grenzen, haeufig } = histogramm(daten, breite, lo, hi);
  const mittel = mittelwert(daten), sd = standardabw(daten);
  const ms = szene?.muSchritt ?? 1, ss = szene?.sigmaSchritt ?? 1;
  const spanne = grenzen[grenzen.length - 1] - grenzen[0];
  const muBereich: [number, number] = [grenzen[0], grenzen[grenzen.length - 1]];
  const sigmaBereich: [number, number] = [ss, Math.max(ss, Math.round(spanne / 3 / ss) * ss)];
  const ref = passung({ grenzen, haeufig }, mittel, sd);
  const abstand = stufe === 1 ? 0.1 : 0.09;
  // Startwerte deutlich daneben: μ links vom Gipfel, σ doppelt so groß
  const startMu = Math.round((mittel - 1.5 * sd) / ms) * ms;
  const startSigma = Math.max(ss, Math.round((2 * sd) / ss) * ss);
  return {
    stufe, art: welche, name, einheit, grenzen, haeufig, n, mittel, sd,
    muSchritt: ms, sigmaSchritt: ss, muBereich, sigmaBereich,
    start: { mu: startMu, sigma: startSigma }, schranke: Math.ceil((ref - abstand) * 100) / 100, wahr, live: stufe === 1,
  };
}

/** Stufe 3: genau zwei normale und zwei verschiedene nicht normale Messreihen, gemischt. Sonst kommt der Kern der Stufe
 *  (keine Glocke passt) in manchen Durchgängen gar nicht vor. */
export function gDeck(stufe: GStufe, rnd: Rnd): GArt[] {
  if (stufe < 3) return Array.from({ length: GLOCKE_RUNDEN }, () => "normal" as const);
  const misch = <T,>(xs: T[]) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
  const andere = misch<GArt>(["schief", "zwei", "gleich"]).slice(0, 2);
  return misch<GArt>(["normal", "normal", ...andere]);
}

/** Passung in ganzen Prozent, so wie sie angezeigt wird; die Wertung rechnet mit derselben Zahl */
export const prozentWert = (x: number) => Math.round(x * 100);
export const genug = (r: Pick<GRunde, "schranke">, wert: number) => prozentWert(wert) >= prozentWert(r.schranke);

export type GPruefung =
  | { art: "ok"; wert: number }
  | { art: "falsch"; wert: number; text: string };

/** Prüfung einer eingestellten Glocke bei normal verteilten Daten */
export function pruefeGlocke(r: GRunde, mu: number, sigma: number): GPruefung {
  const wert = passung(r, mu, sigma);
  if (genug(r, wert)) return { art: "ok", wert };
  const dMu = mu - r.mittel;
  let text: string;
  if (Math.abs(dMu) > 0.12 * r.sd) text = dMu < 0 ? "Der Gipfel deiner Glocke liegt zu weit links. Wo ist der höchste Balken?" : "Der Gipfel deiner Glocke liegt zu weit rechts. Wo ist der höchste Balken?";
  else if (sigma > 1.15 * r.sd) text = "Deine Glocke ist zu breit. Zwischen μ − σ und μ + σ sollen etwa zwei Drittel der Daten liegen.";
  else if (sigma < 0.87 * r.sd) text = "Deine Glocke ist zu schmal. Zwischen μ − σ und μ + σ sollen etwa zwei Drittel der Daten liegen.";
  else text = "Fast. Kleine Schritte bei μ und σ helfen noch.";
  return { art: "falsch", wert, text };
}

export const GRUENDE: { id: Exclude<GArt, "normal">; text: string }[] = [
  { id: "schief", text: "Die Daten sind schief: links steil, rechts ein langer Ausläufer." },
  { id: "zwei", text: "Die Daten haben zwei Gipfel, nicht einen." },
  { id: "gleich", text: "Alle Klassen sind etwa gleich hoch, es gibt keinen Gipfel." },
];

/** Rückmeldung bei „keine Glocke“ mit falschem Grund */
export function grundHinweis(art: GArt, gewaehlt: Exclude<GArt, "normal">): string {
  const wahrheit: Record<Exclude<GArt, "normal">, string> = {
    schief: "Schau auf die Form: Ist das Histogramm symmetrisch zu einer Mitte?",
    zwei: "Zähle die Gipfel. Wie oft steigen die Balken an und fallen wieder?",
    gleich: "Vergleiche die Höhen der Balken in der Mitte mit denen am Rand.",
  };
  void gewaehlt;
  return art === "normal" ? "" : "Das ist nicht der Grund. " + wahrheit[art as Exclude<GArt, "normal">];
}

export const LISTEN = { SZENEN };
