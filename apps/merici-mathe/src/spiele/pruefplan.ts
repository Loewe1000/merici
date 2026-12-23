// Prüfplan-Planer (Q Kapitel 9, kumulierte Binomialverteilung): Eine Lieferung wird mit einer Stichprobe vom Umfang n geprüft
// und angenommen, wenn höchstens c Stücke defekt sind. Das Kind stellt n und c so ein, dass gute Lieferungen (p klein) fast
// immer angenommen und schlechte (p groß) fast nie angenommen werden, und zwar mit möglichst wenig Prüfaufwand.
// Gewertet wird die exakte Binomialverteilung. Die Annahmewahrscheinlichkeit ist A(p) = P(X ≤ c).
import type { Rnd } from "./zufallslabor";

export type PStufe = 1 | 2 | 3;

export interface PRunde {
  stufe: PStufe;
  /** Geschichte in ein bis zwei Sätzen, mit $…$ möglich */
  szenario: string;
  /** Ausschussanteil guter und schlechter Lieferungen */
  pGut: number;
  pSchlecht: number;
  /** gute Lieferungen sollen mit mindestens 1 − alpha angenommen werden */
  alpha: number;
  /** schlechte Lieferungen sollen mit höchstens beta angenommen werden */
  beta: number;
  /** höchstens so viele Stücke dürfen geprüft werden */
  budget: number;
  /** kleinster mögliche Stichprobenumfang (nur für Wertung und Tests) */
  nMin: number;
  /** Werte beim Einstellen live mit Kurve zeigen (Stufe 1) */
  live: boolean;
  /** Test zeigt Zahlen (Stufe 2) oder nur Haken (Stufe 3) */
  zahlen: boolean;
  runden: number;
  fehler: number;
  /** Anzahl der Tests je Runde (0 = unbegrenzt; Stufe 1 hat Live-Anzeige) */
  tests: number;
  /** Startwerte der Regler (nahe am Lösungsbereich) */
  startN: number;
  startC: number;
  /** Nummer der Vorlage (Szenen kommen in einem Spiel nicht doppelt) */
  vorlageNr: number;
}

export const N_MAX = 200;

/** P(X ≤ c) für X ~ B(n; p), numerisch stabil über die Rekursion der Einzelwahrscheinlichkeiten */
export function binomKum(n: number, p: number, c: number): number {
  if (c < 0) return 0;
  if (c >= n) return 1;
  if (p <= 0) return 1;
  if (p >= 1) return 0;
  const q = p / (1 - p);
  let pmf = Math.pow(1 - p, n);
  let s = pmf;
  for (let k = 0; k < c; k++) {
    pmf *= ((n - k) / (k + 1)) * q;
    s += pmf;
  }
  return Math.min(1, s);
}

export const annahme = (n: number, c: number, p: number) => binomKum(n, p, c);

export interface PBewertung {
  gut: number;
  schlecht: number;
  gutOk: boolean;
  schlechtOk: boolean;
  /** Kosten im Rahmen */
  billigGenug: boolean;
}

export function bewerte(r: PRunde, n: number, c: number): PBewertung {
  const gut = annahme(n, c, r.pGut), schlecht = annahme(n, c, r.pSchlecht);
  return { gut, schlecht, gutOk: gut >= 1 - r.alpha - 1e-12, schlechtOk: schlecht <= r.beta + 1e-12, billigGenug: n <= r.budget };
}

/** kleinstes n, mit dem es überhaupt ein c gibt, das beide Bedingungen erfüllt (und ein solches c) */
export function optimum(pGut: number, pSchlecht: number, alpha: number, beta: number, nMax = 400): { n: number; c: number } | null {
  for (let n = 1; n <= nMax; n++) {
    for (let c = 0; c <= n; c++) {
      const g = binomKum(n, pGut, c);
      if (g >= 1 - alpha - 1e-12) {
        if (binomKum(n, pSchlecht, c) <= beta + 1e-12) return { n, c };
        break; // größeres c macht beide Wahrscheinlichkeiten nur größer
      }
    }
  }
  return null;
}

interface Vorlage { pGut: number; pSchlecht: number; alpha: number; beta: number; text: string }

const prozent = (p: number) => String(Math.round(p * 1000) / 10).replace(".", ",") + " %";

const STUFE1: Vorlage[] = [
  { pGut: 0.02, pSchlecht: 0.1, alpha: 0.05, beta: 0.1, text: "Eine Schraubenfabrik liefert Kisten. Eine Kiste gilt als gut, wenn nur 2 % der Schrauben defekt sind, und als schlecht bei 10 % Ausschuss." },
  { pGut: 0.05, pSchlecht: 0.2, alpha: 0.05, beta: 0.1, text: "Ein Bäcker bekommt Eier in Paletten. Eine Palette ist gut bei 5 % angeschlagenen Eiern und schlecht bei 20 %." },
  { pGut: 0.03, pSchlecht: 0.15, alpha: 0.05, beta: 0.1, text: "Eine Spielzeugfirma prüft Lieferungen von Plastikfiguren. Gut sind 3 % fehlerhafte, schlecht sind 15 %." },
];
const STUFE2: Vorlage[] = [
  { pGut: 0.02, pSchlecht: 0.09, alpha: 0.05, beta: 0.1, text: "Ein Handyhersteller prüft Akkus aus einer Lieferung. Gut ist eine Lieferung mit 2 % defekten Akkus, schlecht eine mit 9 %." },
  { pGut: 0.04, pSchlecht: 0.12, alpha: 0.05, beta: 0.1, text: "Eine Apotheke prüft Tabletten-Blister. Gute Lieferungen haben 4 % fehlerhafte Blister, schlechte 12 %." },
  { pGut: 0.03, pSchlecht: 0.1, alpha: 0.05, beta: 0.1, text: "Ein Fahrradladen prüft Ventile aus einer Lieferung: gut bei 3 % Ausschuss, schlecht bei 10 %." },
];
const STUFE3: Vorlage[] = [
  { pGut: 0.03, pSchlecht: 0.12, alpha: 0.05, beta: 0.05, text: "Ein Hersteller von Sicherheitsgurten liefert in Chargen. Gut sind Chargen mit 3 % Fehlern, schlecht mit 12 %. Schlechte Chargen sollen nur selten durchrutschen." },
  { pGut: 0.01, pSchlecht: 0.06, alpha: 0.05, beta: 0.1, text: "Ein Impfstoff-Hersteller prüft Ampullen. Gut sind Lieferungen mit 1 % unbrauchbaren Ampullen, schlecht mit 6 %." },
  { pGut: 0.05, pSchlecht: 0.12, alpha: 0.1, beta: 0.1, text: "Eine Kaffeerösterei prüft Säcke auf Fremdkörper. Gut sind Lieferungen mit 5 % belasteten Säcken, schlecht mit 12 %. Gute Lieferungen sollen mit mindestens 90 % angenommen werden." },
];

const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

export function pruefRunde(stufe: PStufe, rnd: Rnd, bereits: readonly number[] = []): PRunde {
  const liste = stufe === 1 ? STUFE1 : stufe === 2 ? STUFE2 : STUFE3;
  const frei = liste.map((_, i) => i).filter((i) => !bereits.includes(i));
  const vorlageNr = waehle(rnd, frei.length ? frei : liste.map((_, i) => i));
  const v = liste[vorlageNr];
  const opt = optimum(v.pGut, v.pSchlecht, v.alpha, v.beta);
  if (!opt) throw new Error("pruefplan: kein Optimum");
  const budget = stufe === 1 ? Math.min(N_MAX, Math.ceil(opt.n * 1.8)) : stufe === 2 ? Math.min(N_MAX, opt.n + Math.max(3, Math.ceil(opt.n * 0.15))) : Math.min(N_MAX, opt.n + Math.max(2, Math.ceil(opt.n * 0.05)));
  const szenario = `${v.text}`;
  return {
    stufe, szenario, pGut: v.pGut, pSchlecht: v.pSchlecht, alpha: v.alpha, beta: v.beta, budget, nMin: opt.n,
    live: stufe === 1, zahlen: stufe <= 2, runden: 3, fehler: stufe === 1 ? 3 : 2, tests: stufe === 1 ? 0 : stufe === 2 ? 8 : 5, vorlageNr, startN: stufe === 1 ? 20 : Math.max(10, Math.round((opt.n * 0.65) / 10) * 10), startC: stufe === 1 ? 1 : Math.max(1, Math.round((Math.max(10, Math.round((opt.n * 0.65) / 10) * 10) * (v.pGut + v.pSchlecht)) / 2)),
  };
}

export const pz = prozent;

/** Münzen für eine Lieferung: Lohn minus 1 je geprüftem Stück minus Strafe je falsch sortierter Kiste */
export const LOHN = 600, STRAFE = 60;
export const gewinn = (n: number, falsch: number) => LOHN - n - STRAFE * falsch;

/** Vorhersage „von 100 Kisten gehen etwa … durch“ passt zur Wahrscheinlichkeit (abgelesen, auf 6 genau) */
export const vorhersagePasst = (vorhersage: number, wahrscheinlichkeit: number) => Math.abs(vorhersage - 100 * wahrscheinlichkeit) <= 6;

/** Rückmeldung zum eingereichten Plan (nennt n und c der Lösung nie) */
export function pruefHinweis(r: PRunde, b: PBewertung, n: number, c: number, mitZahlen: boolean): string {
  const t: string[] = [];
  if (!b.gutOk) t.push(mitZahlen ? `Gute Lieferungen werden nur zu ${prozent(b.gut)} angenommen, nötig sind ${prozent(1 - r.alpha)}.` : "Gute Lieferungen werden zu selten angenommen.");
  if (!b.schlechtOk) t.push(mitZahlen ? `Schlechte Lieferungen rutschen zu ${prozent(b.schlecht)} durch, erlaubt sind ${prozent(r.beta)}.` : "Schlechte Lieferungen rutschen zu oft durch.");
  void c;
  if (!b.billigGenug) return `Das ist zu teuer: ${n} Stück übersteigen das Budget von ${r.budget}. Wähle ein kleineres n.`;
  return t.join(" ");
}
