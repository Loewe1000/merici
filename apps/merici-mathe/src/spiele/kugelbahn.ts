// Kugelbahn-Prognose (Klasse 8, Kapitel 6): Kugeln fallen durch ein Brett mit Weichen (Galton-Brett) in Fächer. Das Kind
// sagt voraus, wie viele von n Kugeln in ein Fach (oder in zwei Fächer) fallen. Gewertet wird die Prognose gegen den
// Erwartungswert n · P (Pfadregeln), nicht gegen das, was die Simulation danach zufällig ergibt.
import { binomKenn, bruchVon, fachName, folge, rundungsToleranz, verteilung, type Geraet, type Rnd } from "./zufallslabor";

export type BahnStufe = 1 | 2 | 3;

export interface BahnRunde {
  /** Wahrscheinlichkeit, an der Weiche der Reihe links abzubiegen */
  reihen: number[];
  /** Anzahl Kugeln der Prognose */
  n: number;
  /** gefragte Fächer (Index 0 = A) */
  faecher: number[];
  /** Wahrscheinlichkeit des Ereignisses (Summe der Fächer) */
  p: number;
}

export const BAHN_RUNDEN = 5;
export const BAHN_FEHLER = 2;
/** Probekugeln vor der Prognose (nur zum Erkunden) */
export const BAHN_PROBE = 20;

const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

export const bahnGeraet = (r: BahnRunde): Geraet => ({ art: "bahn", reihen: r.reihen });

/** Wahrscheinlichkeit des gefragten Ereignisses */
export function ereignisP(reihen: number[], faecher: number[]): number {
  const v = verteilung({ art: "bahn", reihen });
  return faecher.reduce((a, k) => a + v[k], 0);
}

/** Alle Wege (0 = links, 1 = rechts) mit Wahrscheinlichkeit und Fach */
export function alleWege(reihen: number[]): { pfad: (0 | 1)[]; p: number; fach: number }[] {
  const R = reihen.length;
  const wege: { pfad: (0 | 1)[]; p: number; fach: number }[] = [];
  for (let m = 0; m < 1 << R; m++) {
    const pfad = Array.from({ length: R }, (_, i) => ((m >> (R - 1 - i)) & 1) as 0 | 1);
    const p = pfad.reduce<number>((a, b, i) => a * (b === 0 ? reihen[i] : 1 - reihen[i]), 1);
    wege.push({ pfad, p, fach: pfad.reduce<number>((a, b) => a + b, 0) });
  }
  return wege;
}

const FAECHER_WAHL: Record<number, number[][]> = {
  2: [[0], [1], [2], [0, 2], [0, 1], [1, 2]],
  3: [[0], [1], [2], [3], [0, 1], [2, 3], [1, 2], [0, 3]],
};

export function bahnRunde(stufe: BahnStufe, rnd: Rnd, reihenStufe1: 2 | 3 = 2): BahnRunde {
  let reihen: number[];
  let n: number;
  if (stufe === 1) {
    reihen = new Array(reihenStufe1).fill(1 / 2);
    // bei drei Reihen durch 8 teilbar
    n = waehle(rnd, reihenStufe1 === 2 ? [80, 100, 200] : [80, 160, 200, 240]);
  } else if (stufe === 2) {
    // an jeder Weiche 1/3 zu 2/3 (je nach Brett links oder rechts die größere Chance)
    const pl = waehle(rnd, [1 / 3, 2 / 3]);
    reihen = [pl, pl];
    n = waehle(rnd, [90, 180]);
  } else {
    // zwei Brettteile hintereinander: drei Reihen, mindestens eine Weiche mit 1/2
    const w = [1 / 2, 1 / 3, 2 / 3];
    do { reihen = [waehle(rnd, w), waehle(rnd, w), waehle(rnd, w)]; } while (!reihen.includes(1 / 2) || new Set(reihen).size === 1);
    n = 360;
  }
  // Fächer so wählen, dass „alle Fächer gleich wahrscheinlich“ nicht zufällig die richtige Zahl ergibt
  let faecher: number[];
  let p: number;
  let versuche = 0;
  do {
    faecher = waehle(rnd, FAECHER_WAHL[reihen.length]);
    p = ereignisP(reihen, faecher);
    versuche++;
  } while (versuche < 50 && Math.abs(n * p - (n / (reihen.length + 1)) * faecher.length) <= rundungsToleranz(n) + 1);
  return { reihen, n, faecher, p };
}

/** fünf Runden ohne gleiche Frage (Brett und Fächer); Stufe 1: erst drei Runden mit zwei Reihen, dann drei Reihen */
export function bahnFolge(stufe: BahnStufe, rnd: Rnd, anzahl = BAHN_RUNDEN): BahnRunde[] {
  const teil = (k: number, reihen: 2 | 3 = 2) => folge(k, () => bahnRunde(stufe, rnd, reihen), (r) => `${r.reihen.map((x) => x.toFixed(3)).join(",")}|${r.faecher.join(",")}`);
  if (stufe !== 1) return teil(anzahl);
  const zwei = Math.min(3, anzahl);
  return [...teil(zwei), ...teil(anzahl - zwei, 3)];
}

export const faecherText = (f: number[]) => f.map(fachName).join(" oder ");

/** Rechnung für die Erfolgsmeldung: „90 · 1/9 = 10“ */
export const rechnung = (r: BahnRunde) => `${r.n} · ${bruchVon(r.p)} = ${erwartet(r)}`;

/** erwartete Anzahl (ganzzahlig, denn n ist so gewählt) */
export const erwartet = (r: BahnRunde) => Math.round(r.n * r.p);

/** Die Anzahl ist genau berechenbar: nur Rundung ist erlaubt (Toleranz nach σ gehört zur Beurteilung der Simulation) */
export const bahnOk = (r: BahnRunde, antwort: number) => Math.abs(antwort - r.n * r.p) <= rundungsToleranz(r.n) + 1e-9;

export type BahnHinweis = { art: "info" | "falsch"; text: string };

/** Rückmeldung zur Prognose; verrät die Zahl nicht */
export function bahnHinweis(r: BahnRunde, antwort: number): BahnHinweis {
  const tol = rundungsToleranz(r.n) + 1;
  if (antwort > r.n) return { art: "info", text: `Es fallen nur ${r.n} Kugeln. Mehr als ${r.n} geht nicht.` };
  if (Math.abs(antwort - 100 * r.p) <= 1.5 && r.n !== 100 || (antwort <= 1 && Math.abs(antwort - r.p) <= 0.02)) return { art: "falsch", text: `Gefragt ist die Anzahl der Kugeln von ${r.n}, nicht der Anteil.` };
  const R = r.reihen.length;
  const gleich = (r.n / (R + 1)) * r.faecher.length;
  if (Math.abs(antwort - gleich) <= tol) return { art: "falsch", text: "Die Fächer sind nicht gleich wahrscheinlich. Zähle, auf wie vielen Wegen man jedes Fach erreicht." };
  const wege = alleWege(r.reihen).filter((w) => r.faecher.includes(w.fach));
  const einWeg = r.n * Math.max(...wege.map((w) => w.p));
  if (wege.length > 1 && Math.abs(antwort - einWeg) <= tol) return { art: "falsch", text: `Das passt zu einem einzigen Weg. Zu ${faecherText(r.faecher)} führen ${wege.length} Wege. Rechne jeden Weg und addiere.` };
  const summeAeste = r.n * wege.reduce((a, w) => a + w.pfad.reduce<number>((s, b, i) => s + (b === 0 ? r.reihen[i] : 1 - r.reihen[i]), 0), 0);
  if (Math.abs(antwort - summeAeste) <= tol && summeAeste > r.n) return { art: "falsch", text: "Entlang eines Weges multiplizierst du die Wahrscheinlichkeiten. Addiert werden erst die verschiedenen Wege." };
  const beispiel = wege[0].pfad.map((b) => (b === 0 ? "links" : "rechts")).join(", dann ");
  const weitere = wege.length > 1 ? " Suche danach alle anderen Wege dorthin und addiere." : " Gibt es noch andere Wege dorthin?";
  return { art: "falsch", text: `Ein Weg nach ${fachName(wege[0].fach)} ist: ${beispiel}. Multipliziere die Wahrscheinlichkeiten dieses Weges.${weitere}` };
}

// ---------------------------------------------------------------------------------------------------------------
// Fangkorb: Nach der richtigen Rechnung wettet das Kind, wie nah der Zufall an die Rechnung kommt. Enger Korb, mehr
// Punkte. Die Breiten richten sich nach der Standardabweichung, damit sich Risiko und Punkte die Waage halten.
// ---------------------------------------------------------------------------------------------------------------

export interface Korb {
  id: "eng" | "mittel" | "weit";
  name: string;
  /** so viele Kugeln darf die Anzahl von der Prognose abweichen */
  breite: number;
  punkte: number;
}

export function koerbe(r: BahnRunde, gold = false): Korb[] {
  const s = binomKenn(r.n, r.p).sigma;
  const f = gold ? 2 : 1;
  return [
    { id: "eng", name: "Enger Korb", breite: Math.max(1, Math.round(0.4 * s)), punkte: 50 * f },
    { id: "mittel", name: "Mittlerer Korb", breite: Math.max(2, Math.round(1.1 * s)), punkte: 20 * f },
    { id: "weit", name: "Weiter Korb", breite: Math.max(3, Math.round(2 * s)), punkte: 10 * f },
  ];
}

/** Punktemarken für die Pokale: Bronze gibt es mit sicheren Körben, Gold nur mit Wagnis */
export const POKALE = [
  { name: "Bronze", ab: 60 },
  { name: "Silber", ab: 100 },
  { name: "Gold", ab: 180 },
] as const;
/** Anzahl erreichter Pokale (0 bis 3) */
export const pokale = (punkte: number) => POKALE.filter((p) => punkte >= p.ab).length;

export const imKorb = (prognose: number, gefallen: number, k: Korb) => Math.abs(gefallen - prognose) <= k.breite;

/** ein Weg als Rechnung: „1/3 · 2/3 = 2/9“ */
export function wegRechnung(reihen: number[], pfad: readonly (0 | 1)[]): string {
  const faktoren = pfad.map((b, i) => (b === 0 ? reihen[i] : 1 - reihen[i]));
  return `${faktoren.map(bruchVon).join(" · ")} = ${bruchVon(faktoren.reduce((a, b) => a * b, 1))}`;
}

export const wegText = (pfad: readonly (0 | 1)[]) => pfad.map((b) => (b === 0 ? "links" : "rechts")).join(", ");
