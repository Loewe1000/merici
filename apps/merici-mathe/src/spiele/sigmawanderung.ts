// Sigma-Wanderung (Q Kapitel 9, Binomialverteilung): Eine Maschine liefert Stichproben (Trefferzahl bei n Versuchen,
// Trefferwahrscheinlichkeit p). Das Kind setzt eine Zone [von, bis] so, dass etwa 68 % oder 95 % der Ergebnisse darin
// liegen (Sigma-Regeln mit μ und σ). Stufe 3: p ist verdeckt, das Kind erforscht erst mit Stichproben. Gewertet wird
// die rechnerische Wahrscheinlichkeit der Zone (Binomialverteilung), die 200 simulierten Stichproben sind nur Anschauung.
import { binomBereich, binomKenn, folge, type Geraet, type Rnd } from "./zufallslabor";

export type SigmaStufe = 1 | 2 | 3;

export interface SigmaRunde {
  n: number;
  p: number;
  /** p ist dem Kind unbekannt (Stufe 3) */
  verdeckt: boolean;
  /** gesuchter Anteil der Ergebnisse in der Zone */
  ziel: 0.68 | 0.95;
  /** erlaubter Bereich der echten Zonenwahrscheinlichkeit */
  band: [number, number];
  /** Stichproben, die das Kind vorab ziehen darf */
  budget: number;
}

export const SIGMA_RUNDEN = 5;
export const SIGMA_FEHLER = 2;
/** Stichproben, die nach dem Prüfen als „Soll gegen Ist“ laufen */
export const SIGMA_SIMULATION = 200;

const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

/** n · p · (1 − p) ist eine Quadratzahl: σ ist eine ganze Zahl */
const GLATT: [number, number][] = [[100, 0.5], [400, 0.5], [100, 0.2], [400, 0.2], [900, 0.5], [225, 0.2], [64, 0.5], [144, 0.5], [196, 0.5], [324, 0.5], [100, 0.8], [100, 0.1], [900, 0.1]];
const KRUMM: [number, number][] = [[200, 0.25], [150, 0.4], [300, 0.3], [250, 0.5], [120, 0.5], [180, 0.2], [500, 0.4], [160, 0.5], [200, 0.4], [1000, 0.3]];

const BAND: Record<string, [number, number]> = { "0.68": [0.645, 0.79], "0.95": [0.92, 0.99], verdeckt: [0.93, 0.98] };

export function sigmaRunde(stufe: SigmaStufe, rnd: Rnd): SigmaRunde {
  if (stufe === 1) {
    const [n, p] = waehle(rnd, GLATT);
    return { n, p, verdeckt: false, ziel: 0.68, band: BAND["0.68"], budget: 10 };
  }
  if (stufe === 2) {
    const [n, p] = waehle(rnd, KRUMM);
    const ziel = waehle(rnd, [0.68, 0.95] as const);
    return { n, p, verdeckt: false, ziel, band: BAND[String(ziel)], budget: 10 };
  }
  const n = waehle(rnd, [100, 150, 200]);
  const p = waehle(rnd, [0.2, 0.3, 0.4, 0.5, 0.6]);
  return { n, p, verdeckt: true, ziel: 0.95, band: BAND.verdeckt, budget: 20 };
}

export const sigmaGeraet = (r: SigmaRunde): Geraet => ({ art: "stichprobe", n: r.n, p: r.p });

/** rechnerische Wahrscheinlichkeit, dass eine Stichprobe in der Zone liegt */
export const zoneP = (r: SigmaRunde, von: number, bis: number) => binomBereich(r.n, r.p, von, bis);

/** Wahrscheinlichkeit im Band? */
export const inBand = (r: SigmaRunde, von: number, bis: number) => {
  const a = zoneP(r, von, bis);
  return a >= r.band[0] - 1e-9 && a <= r.band[1] + 1e-9;
};

/** Zone liegt um den Erwartungswert: Mitte höchstens σ/2 daneben */
export const zoneUmMu = (r: SigmaRunde, von: number, bis: number) => {
  const { mu, sigma } = binomKenn(r.n, r.p);
  return Math.abs((von + bis) / 2 - mu) <= sigma / 2 + 1e-9;
};

export const sigmaOk = (r: SigmaRunde, von: number, bis: number) => inBand(r, von, bis) && zoneUmMu(r, von, bis);

/** Mindestens so viele Stichproben, bevor das Kind bei verdecktem p prüfen darf */
export const SIGMA_MIN_PROBEN = 5;

/** fünf Runden ohne gleiches (n, p, Ziel) */
export const sigmaFolge = (stufe: SigmaStufe, rnd: Rnd, anzahl = SIGMA_RUNDEN): SigmaRunde[] =>
  folge(anzahl, () => sigmaRunde(stufe, rnd), (r) => `${r.n}|${r.p}|${r.ziel}`);

/** Achsenbereich der Säulen: μ ± 4σ (bei verdecktem p nach den Daten, dann undefined) */
export function sigmaBereich(r: SigmaRunde): [number, number] | undefined {
  if (r.verdeckt) return undefined;
  const { mu, sigma } = binomKenn(r.n, r.p);
  return [Math.max(0, Math.floor(mu - 4 * sigma)), Math.min(r.n, Math.ceil(mu + 4 * sigma))];
}

/** Punkte für den Tipp, wie viele Bälle im Korb landen: je näher, desto mehr (100 bei Volltreffer, 4 weniger je Ball) */
export const tippPunkte = (tipp: number, drin: number) => Math.max(0, 100 - 4 * Math.abs(tipp - drin));
export const SCHMAL_BONUS = 30;
/** Korb so schmal wie die Sigma-Regel verlangt (höchstens 1 Treffer Rand): gibt Bonus */
export function schmalerKorb(r: SigmaRunde, von: number, bis: number): boolean {
  const { sigma } = binomKenn(r.n, r.p);
  return bis - von <= 2 * (r.ziel === 0.68 ? 1 : 2) * sigma + 1;
}

/** Rückmeldung zu einer falschen Zone; nennt μ, σ und Zonengrenzen nicht. Bei verdecktem p auch keine Wahrscheinlichkeit. */
export function sigmaHinweis(r: SigmaRunde, von: number, bis: number): string {
  if (bis < von) return "Die obere Grenze muss größer sein als die untere.";
  const a = zoneP(r, von, bis);
  const prozent = Math.round(r.ziel * 100);
  const rechnerisch = r.verdeckt ? "" : ` Deine Zone fängt rechnerisch etwa ${Math.round(a * 100)} % ein, gesucht sind etwa ${prozent} %.`;
  if (inBand(r, von, bis)) return "Die Menge passt, aber die Zone liegt schief. Sie soll um den Erwartungswert herum liegen, links und rechts gleich weit.";
  if (a > r.band[1]) {
    return `Deine Zone von ${von} bis ${bis} ist zu breit.${rechnerisch} ${r.verdeckt ? "Schätze erst p aus den Stichproben und rechne dann σ." : "Prüfe σ und welche Sigma-Regel zu " + prozent + " % passt."}`;
  }
  return `Deine Zone von ${von} bis ${bis} ist zu schmal oder liegt daneben.${rechnerisch} ${r.verdeckt ? "Schätze erst den Mittelwert aus den Stichproben." : "Prüfe μ und σ."}`;
}

/** Sinnvolles Vorgehen für Tests: bekanntes p → μ ± kσ (k = 1 oder 2); verdecktes p → Mittelwert der Stichproben */
export function vernuenftigeZone(r: SigmaRunde, rnd: Rnd, auswahl: "runden" | "aussen" = "runden"): [number, number] {
  let p = r.p;
  if (r.verdeckt) {
    let summe = 0;
    for (let i = 0; i < r.budget; i++) {
      let t = 0;
      for (let j = 0; j < r.n; j++) if (rnd() < r.p) t++;
      summe += t;
    }
    p = summe / r.budget / r.n;
  }
  const { mu, sigma } = binomKenn(r.n, p);
  const k = r.ziel === 0.68 ? 1 : 2;
  return auswahl === "runden" ? [Math.round(mu - k * sigma), Math.round(mu + k * sigma)] : [Math.floor(mu - k * sigma), Math.ceil(mu + k * sigma)];
}
