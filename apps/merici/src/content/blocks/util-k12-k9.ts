// Jahrgang 12/13 · Kapitel 9 (Binomialverteilung): gemeinsame Bausteine für k12-k9a, -k9b, -k9c.
// Siehe scratchpad q/DESIGN-KAP9.md, Abschnitt 0.3. Erweiterungen NUR additiv am Dateiende (neue Exporte), nie Signaturen ändern.
//
// §1 Binomialfunktionen: binomCoef, binomCoefRat, binomPmf, binomCdf, binomRange, binomPmfRat, binomMu/Var/Sigma
// §2 Rundung: roundDec, roundSig, safeRound (Rundungsfalle), ceilSafe, floorSafe, pctOf
// §3 Formel-Bausteine (TeX): binTex, powTex, pmfTex, numTexN, pctTex
// §4 Kontexte: Alltag mit Prozentwert (LIFE), Zufallsgeräte mit Bruchwahrscheinlichkeit (devOf); Text-Helfer (cnt)
//
// Alle Funktionen sind rein (kein Zufall außer den Kontext-Ziehern, die rng nutzen).

import { cl } from "./util-k12-k2c";
import { R1, rat, rMul, rPow, rSub, rVal, rTex, type Rat, choose, nTex, pick, randInt, sample } from "./util-k12-k8";
import type { Rng } from "../types";

// ===========================================================================
// §1 Binomialfunktionen

/** log(n!) für n ≤ 2000 */
const LF: number[] = [0];
for (let i = 1; i <= 2000; i++) LF[i] = LF[i - 1] + Math.log(i);

/** Binomialkoeffizient (n über k), exakt über BigInt; wirft bei Ergebnis > 2^53; 0 außerhalb 0 ≤ k ≤ n */
export function binomCoef(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k)) throw new Error(`binomCoef: ${n}, ${k}`);
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let r = 1n;
  for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  if (r > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("binomCoef > 2^53");
  return Number(r);
}
/** (n über k) als Rat (ganze Zahl) */
export const binomCoefRat = (n: number, k: number): Rat => rat(binomCoef(n, k), 1);
/** P(X = k) für X ~ B(n; p) (Summe der Logarithmen, stabil bis n = 2000) */
export function binomPmf(n: number, p: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(LF[n] - LF[k] - LF[n - k] + k * Math.log(p) + (n - k) * Math.log1p(-p));
}
/** P(X ≤ k); summiert die kleinere Seite (k ≤ n·p unten, sonst 1 − oben), auf [0; 1] geklemmt */
export function binomCdf(n: number, p: number, k: number): number {
  if (k < 0) return 0;
  if (k >= n) return 1;
  if (k <= n * p) {
    let s = 0;
    for (let i = 0; i <= k; i++) s += binomPmf(n, p, i);
    return Math.min(1, s);
  }
  let s = 0;
  for (let i = k + 1; i <= n; i++) s += binomPmf(n, p, i);
  return Math.max(0, 1 - s);
}
/** P(a ≤ X ≤ b) aus ungerundeten Werten */
export const binomRange = (n: number, p: number, a: number, b: number): number => (b < a ? 0 : Math.max(0, binomCdf(n, p, b) - binomCdf(n, p, a - 1)));
/** P(X = k) exakt als Bruch (p Bruch; n ≤ 12 bei Nennern bis 8, sonst Überlaufprüfung durch rat) */
export const binomPmfRat = (n: number, p: Rat, k: number): Rat => rMul(rat(choose(n, k)), rMul(rPow(p, k), rPow(rSub(R1, p), n - k)));
/** Erwartungswert μ = n · p */
export const binomMu = (n: number, p: number): number => cl(n * p);
/** Varianz V(X) = n · p · (1 − p) */
export const binomVar = (n: number, p: number): number => n * p * (1 - p);
/** Standardabweichung σ = √(n · p · (1 − p)) */
export const binomSigma = (n: number, p: number): number => Math.sqrt(binomVar(n, p));

// ===========================================================================
// §2 Rundung

/** Runden auf d Nachkommastellen, halbe aufwärts (wie NumberGap.round) */
export const roundDec = (x: number, d: number): number => { const f = 10 ** d; return Math.round(x * f + (x >= 0 ? 1e-9 : -1e-9)) / f + 0; };
/** Runden auf s geltende Stellen (Zwischenwerte der Rechnung: 4 Stellen) */
export const roundSig = (x: number, s = 4): number => (x === 0 ? 0 : Number(x.toPrecision(s)));
/**
 * Rundungsfalle: true, wenn `exact` auf d Stellen eindeutig rundet (nicht nahe an …5 der nächsten Stelle) UND jeder Wert aus
 * `derived` (z. B. Produkt oder Differenz der 4-stelligen Zwischenwerte, wie das Kind sie aus dem Rechner abliest) auf dieselbe Stelle rundet.
 */
export function safeRound(exact: number, d: number, derived: number[] = []): boolean {
  const s = exact * 10 ** d;
  if (Math.abs(s - Math.floor(s) - 0.5) < 0.05) return false;
  const r = roundDec(exact, d);
  return derived.every((v) => roundDec(v, d) === r);
}
/** aufrunden, nur wenn der Abstand zur nächsten ganzen Zahl ≥ 0,05 ist (sonst null: Seed verwerfen) */
export const ceilSafe = (x: number): number | null => (Math.abs(x - Math.round(x)) < 0.05 ? null : Math.ceil(x));
/** abrunden, nur wenn der Abstand zur nächsten ganzen Zahl ≥ 0,05 ist (sonst null) */
export const floorSafe = (x: number): number | null => (Math.abs(x - Math.round(x)) < 0.05 ? null : Math.floor(x));
/** Prozentwert eines Anteils (auf d Stellen gerundet), z. B. pctOf(0.20386, 1) = 20,4 */
export const pctOf = (p: number, d = 1): number => roundDec(p * 100, d);

// ===========================================================================
// §3 Formel-Bausteine (TeX)

/** Zahl mit s geltenden Stellen als TeX; sehr kleine Werte als Zehnerpotenz (7{,}776\\cdot 10^{-7}) */
export function sigTex(v: number, s = 4): string {
  if (v === 0) return "0";
  if (Math.abs(v) >= 1e-4) return nTex(cl(Number(v.toPrecision(s)), 12));
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = Number((v / 10 ** e).toPrecision(s));
  return `${nTex(m)}\\cdot 10^{${e}}`;
}
/** (n über k) */
export const binTex = (n: number | string, k: number | string): string => `\\binom{${n}}{${k}}`;
/** Basis hoch Exponent; Exponent 1 entfällt, Exponent 0 gibt 1 (Basis mit Klammern vorbereiten, z. B. \left(\frac{1}{6}\right)) */
export const powTex = (base: string, e: number | string): string => (e === 1 ? base : e === 0 ? "1" : `${base}^{${e}}`);
/** Basis einer Wahrscheinlichkeit: Dezimalzahl 0{,}3 oder Bruch in Klammern */
export const baseTex = (p: Rat): string => { const t = rTex(p, "auto"); return t.includes("\\frac") ? `\\left(${t}\\right)` : t; };
/** (n über k) · p^k · (1 − p)^(n − k) mit Rat-Basen; Exponent 1 entfällt, Faktor mit Exponent 0 entfällt nicht (k = 0 bzw. n wird vermieden) */
export const pmfTex = (n: number, k: number, p: Rat): string => `${binTex(n, k)}\\cdot ${powTex(baseTex(p), k)}\\cdot ${powTex(baseTex(rSub(R1, p)), n - k)}`;
/** Dezimalzahl als TeX mit Komma (Minus „-“), höchstens die genannten Stellen, ohne Endnullen */
export const numTexN = (v: number, places = 4): string => nTex(cl(roundDec(v, places), 9));
/** Zahl in Prozent als TeX: 20{,}4\,\% */
export const pctTex = (v: number): string => `${nTex(cl(v, 6))}\\,\\%`;
/** Prozent als Text: „24 %“ bzw. „20,4 %“ */
export const pctText = (v: number): string => `${String(cl(v, 6)).replace(".", ",")} %`;
/** Dezimalzahl als Text mit Komma */
export const decText = (v: number, places = 4): string => String(cl(roundDec(v, places), 9)).replace(".", ",");
/** Anzahl mit Nomen: cnt(1, "Folge", "Folgen") = „1 Folge“, cnt(3, …) = „3 Folgen“ */
export const cnt = (k: number, sg: string, pl: string): string => `${k} ${k === 1 ? sg : pl}`;

// ===========================================================================
// §4 Kontexte

/**
 * Alltagskontext mit Prozentwert: Genus/Artikel/Verb stecken in den Sätzen; keine festen Nomen in Hinweisen.
 * Frage immer „genau k der n <unit> <hitVerb>“ (Plural-Verb, daher k ≥ 2 in Verbaltexten).
 */
export interface Ctx9 {
  id: string;
  /** Nomen im Plural: „Bestellungen“ */
  unit: string;
  /** Prozentwerte, die die Aufgabe nutzen darf (ganze Prozent) */
  ps: number[];
  /** Satz mit Anteil: p z. B. „24 %“ */
  rate: (p: string) => string;
  /** Plural-Verbphrase: „werden zurückgeschickt“ */
  hitVerb: string;
  /** Genitiv-Phrase für X: „die Anzahl der zurückgeschickten Bestellungen“ */
  xCount: string;
  /** Genitiv-Phrase für das Gegenteil: „die Anzahl der behaltenen Bestellungen“ */
  yCount: string;
  /** Nomen für einen Treffer (Singular) im Kopf: „zurückgeschickte Bestellung“ (nur Beschreibung, optional) */
  hitAdj: string;
  /** Plural-Verbphrase für den Nicht-Treffer: „werden behalten“ */
  missVerb: string;
  /** Zufallsgrößen-Buchstabe (aus dem Kontext) */
  letter: string;
  /** erlaubter Bereich der Anzahl n */
  n: [number, number];
}
/** Verbotene Trefferwahrscheinlichkeiten (stehen im Buch): nie als Prozentwert verwenden */
export const BANNED_PCT = [2, 3, 9, 35, 51, 64, 70, 75, 80, 85, 90, 95, 98];
/** Alltag (Prozentwerte ohne gesperrte Zahlen) */
export const LIFE: Ctx9[] = [
  { id: "onlineshop", unit: "Bestellungen", ps: [12, 14, 15, 18, 20, 22, 25, 28], rate: (p) => `${p} der Bestellungen eines Onlineshops werden zurückgeschickt.`, hitVerb: "werden zurückgeschickt", xCount: "die Anzahl der zurückgeschickten Bestellungen", yCount: "die Anzahl der Bestellungen, die behalten werden", hitAdj: "zurückgeschickte Bestellung", missVerb: "werden behalten", letter: "R", n: [8, 25] },
  { id: "mensa", unit: "Gäste", ps: [20, 25, 30, 32, 40, 45], rate: (p) => `${p} der Gäste einer Schulmensa wählen die Pasta.`, hitVerb: "wählen die Pasta", xCount: "die Anzahl der Gäste, die die Pasta wählen", yCount: "die Anzahl der Gäste, die etwas anderes wählen", hitAdj: "Gast mit Pasta", missVerb: "wählen etwas anderes", letter: "G", n: [6, 20] },
  { id: "podcast", unit: "Nutzer", ps: [15, 20, 25, 30, 38, 42], rate: (p) => `${p} der Nutzer einer Streamingplattform hören in einer Woche einen bestimmten Podcast.`, hitVerb: "hören den Podcast", xCount: "die Anzahl der Nutzer, die den Podcast hören", yCount: "die Anzahl der Nutzer, die den Podcast nicht hören", hitAdj: "Podcast-Hörer", missVerb: "hören den Podcast nicht", letter: "H", n: [8, 25] },
  { id: "bahn", unit: "Fahrten", ps: [8, 10, 12, 15, 18, 22, 25], rate: (p) => `Ein Regionalzug kommt bei ${p} seiner Fahrten verspätet an.`, hitVerb: "kommen verspätet an", xCount: "die Anzahl der verspäteten Fahrten", yCount: "die Anzahl der pünktlichen Fahrten", hitAdj: "verspätete Fahrt", missVerb: "sind pünktlich", letter: "V", n: [10, 30] },
  { id: "akku", unit: "Handys", ps: [55, 60, 65, 72, 78, 82, 88], rate: (p) => `Bei ${p} der Handys eines Modells hält der Akku einen ganzen Tag durch.`, hitVerb: "halten durch", xCount: "die Anzahl der Handys, deren Akku durchhält", yCount: "die Anzahl der Handys, deren Akku nicht durchhält", hitAdj: "Handy mit Akku-Reserve", missVerb: "halten nicht durch", letter: "A", n: [8, 25] },
  { id: "spam", unit: "Mails", ps: [10, 12, 15, 20, 25, 30], rate: (p) => `${p} der eingehenden Mails einer Schülerin sind Spam.`, hitVerb: "sind Spam", xCount: "die Anzahl der Spam-Mails", yCount: "die Anzahl der Mails, die kein Spam sind", hitAdj: "Spam-Mail", missVerb: "sind kein Spam", letter: "S", n: [8, 25] },
  { id: "rad", unit: "Fahrräder", ps: [5, 6, 8, 10, 12, 15], rate: (p) => `Bei ${p} der Fahrräder, die zum Frühjahrs-Check kommen, wird ein Defekt festgestellt.`, hitVerb: "haben einen Defekt", xCount: "die Anzahl der Fahrräder mit Defekt", yCount: "die Anzahl der Fahrräder ohne Defekt", hitAdj: "defektes Fahrrad", missVerb: "haben keinen Defekt", letter: "D", n: [10, 30] },
  { id: "led", unit: "Leuchtdioden", ps: [4, 5, 6, 8, 10, 12], rate: (p) => `${p} der Leuchtdioden aus einer Produktion sind Ausschuss.`, hitVerb: "sind Ausschuss", xCount: "die Anzahl der Leuchtdioden, die Ausschuss sind", yCount: "die Anzahl der einwandfreien Leuchtdioden", hitAdj: "defekte Leuchtdiode", missVerb: "sind einwandfrei", letter: "A", n: [12, 40] },
  { id: "ticket", unit: "Fahrgäste", ps: [4, 5, 6, 8, 10], rate: (p) => `Bei Kontrollen in einer Stadtbahn sind ${p} der Fahrgäste ohne gültigen Fahrschein.`, hitVerb: "haben keinen gültigen Fahrschein", xCount: "die Anzahl der Fahrgäste ohne gültigen Fahrschein", yCount: "die Anzahl der Fahrgäste mit gültigem Fahrschein", hitAdj: "Fahrgast ohne Fahrschein", missVerb: "haben einen gültigen Fahrschein", letter: "F", n: [10, 30] },
  { id: "app", unit: "Mitteilungen", ps: [25, 30, 40, 45, 55, 60], rate: (p) => `${p} der Mitteilungen einer Lern-App werden geöffnet.`, hitVerb: "werden geöffnet", xCount: "die Anzahl der geöffneten Mitteilungen", yCount: "die Anzahl der Mitteilungen, die ungeöffnet bleiben", hitAdj: "geöffnete Mitteilung", missVerb: "bleiben ungeöffnet", letter: "M", n: [8, 25] },
  { id: "lieferdienst", unit: "Lieferungen", ps: [68, 72, 78, 82, 88], rate: (p) => `Ein Lieferdienst bringt ${p} seiner Lieferungen pünktlich.`, hitVerb: "kommen pünktlich an", xCount: "die Anzahl der pünktlichen Lieferungen", yCount: "die Anzahl der verspäteten Lieferungen", hitAdj: "pünktliche Lieferung", missVerb: "kommen verspätet an", letter: "L", n: [8, 25] },
  { id: "linkshaender", unit: "Kinder", ps: [10, 11, 12], rate: (p) => `Etwa ${p} aller Kinder sind Linkshänder.`, hitVerb: "sind Linkshänder", xCount: "die Anzahl der Linkshänder", yCount: "die Anzahl der Rechtshänder", hitAdj: "linkshändiges Kind", missVerb: "sind Rechtshänder", letter: "L", n: [10, 30] },
  { id: "dosen", unit: "Würfe", ps: [40, 45, 55, 60, 65], rate: (p) => `Eine Basketballerin trifft im Training mit ${p} ihrer Würfe.`, hitVerb: "sind Treffer", xCount: "die Anzahl der Treffer", yCount: "die Anzahl der Fehlwürfe", hitAdj: "Treffer", missVerb: "sind Fehlwürfe", letter: "T", n: [8, 20] },
  { id: "keimung", unit: "Samen", ps: [60, 65, 72, 78, 82, 88], rate: (p) => `${p} der Samen einer Kräutersorte keimen.`, hitVerb: "keimen", xCount: "die Anzahl der gekeimten Samen", yCount: "die Anzahl der Samen, die nicht keimen", hitAdj: "gekeimter Samen", missVerb: "keimen nicht", letter: "K", n: [8, 25] },
  { id: "paketbox", unit: "Pakete", ps: [10, 12, 15, 18, 22, 25], rate: (p) => `Bei ${p} der Pakete an eine Packstation liegt der Abholcode zu spät vor.`, hitVerb: "kommen mit verspätetem Code an", xCount: "die Anzahl der Pakete mit verspätetem Code", yCount: "die Anzahl der Pakete mit rechtzeitigem Code", hitAdj: "Paket mit verspätetem Code", missVerb: "kommen mit rechtzeitigem Code an", letter: "P", n: [8, 25] },
];
/** Satz: Man betrachtet n <unit>. */
export const sampleSentence = (c: Ctx9, n: number): string => `Man betrachtet ${n} ${c.unit}.`;
/** Frage nach genau k Treffern: „genau 5 der 12 Gäste wählen die Pasta“ */
export const exactPhrase = (c: Ctx9, n: number, k: number): string => `genau ${k} der ${n} ${c.unit} ${c.hitVerb}`;

/** Ereignis als Hauptsatz in Anführungszeichen: „Genau 5 der 12 Gäste wählen die Pasta.“ – verb-zweit, nach „Ereignis:“ verwendbar */
export const eventSentence = (c: Ctx9, n: number, k: number): string => `Genau ${k} der ${n} ${c.unit} ${c.hitVerb}.`;
/** Ereignis des Gegenteils als Hauptsatz */
export const eventMiss = (c: Ctx9, n: number, k: number): string => `Genau ${k} der ${n} ${c.unit} ${c.missVerb}.`;

/** plausible Trefferzahl k (P(X = k) ≥ minP), k zwischen kMin und n − 1 */
export function kNear(rng: Rng, n: number, p: number, kMin = 2, minP = 0.02, kMax = n - 1): number {
  const ks = range0(kMin, kMax).filter((k) => binomPmf(n, p, k) >= minP);
  return ks.length ? pick(rng, ks) : Math.max(kMin, Math.min(kMax, Math.round(n * p)));
}
/** wie kNear, aber null statt Ersatzwert, wenn keine Trefferzahl plausibel ist */
export function kNearOpt(rng: Rng, n: number, p: number, kMin = 2, minP = 0.02, kMax = n - 1): number | null {
  const ks = range0(kMin, kMax).filter((k) => binomPmf(n, p, k) >= minP);
  return ks.length ? pick(rng, ks) : null;
}
const range0 = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/** Kontext, Prozentwert und n ziehen */
export function lifeOf(rng: Rng, pool: readonly Ctx9[] = LIFE): { c: Ctx9; p: number; n: number } {
  const c = pick(rng, pool);
  return { c, p: pick(rng, c.ps), n: randInt(rng, c.n[0], c.n[1]) };
}

/** Zufallsgerät mit Bruchwahrscheinlichkeit */
export interface Dev {
  id: string;
  /** Einleitung: „Ein Würfel wird 8-mal geworfen.“ */
  setup: (n: number) => string;
  /** Treffer-Beschreibung als Text für Fragen: „eine Sechs“ */
  hit: string;
  /** Treffer im Plural: „Sechsen“ (mit Zahl: „genau 2 Sechsen“) */
  hitPl: string;
  hitSg: string;
  /** Nicht-Treffer-Beschreibung: „keine Sechs“ */
  miss: string;
  p: Rat;
  /** Zufallsgröße: „die Anzahl der Sechsen“ */
  xCount: string;
  /** Plural Durchführung: „Würfe“ */
  trialPl: string;
  /** Buchstabe der Zufallsgröße */
  letter: string;
}
const wheelP = (deg: number): Rat => rat(deg, 360);
/** Zufallsgerät: Würfel, Münze, Kreisel, Glücksrad, Urne mit Zurücklegen; p als Bruch (1/6, 1/2, 1/3, 1/4, 1/5, 1/8, 2/3, 3/4 …) */
export function devOf(rng: Rng, allow: (d: Dev) => boolean = () => true): Dev {
  for (let t = 0; t < 200; t++) {
    const kind = randInt(rng, 0, 4);
    let d: Dev;
    if (kind === 0) {
      const v = pick(rng, [{ hit: "eine Sechs", sg: "Sechs", pl: "Sechsen", miss: "keine Sechs", p: rat(1, 6), count: "die Anzahl der Sechsen" },
        { hit: "eine Zahl größer als 4", sg: "Zahl größer als 4", pl: "Zahlen größer als 4", miss: "keine Zahl größer als 4", p: rat(1, 3), count: "die Anzahl der Würfe mit einer Zahl größer als 4" },
        { hit: "eine gerade Zahl", sg: "gerade Zahl", pl: "gerade Zahlen", miss: "keine gerade Zahl", p: rat(1, 2), count: "die Anzahl der Würfe mit einer geraden Zahl" },
        { hit: "eine Zahl kleiner als 3", sg: "Zahl kleiner als 3", pl: "Zahlen kleiner als 3", miss: "keine Zahl kleiner als 3", p: rat(1, 3), count: "die Anzahl der Würfe mit einer Zahl kleiner als 3" }]);
      d = { id: "wuerfel", setup: (n) => `Ein Würfel wird ${n}-mal geworfen.`, hit: v.hit, hitSg: v.sg, hitPl: v.pl, miss: v.miss, p: v.p, xCount: v.count, trialPl: "Würfe", letter: "X" };
    } else if (kind === 1) {
      d = { id: "muenze", setup: (n) => `Eine Münze wird ${n}-mal geworfen.`, hit: "Zahl", hitSg: "Zahl", hitPl: "Zahl", miss: "Wappen", p: rat(1, 2), xCount: "die Anzahl der Würfe mit Zahl", trialPl: "Würfe", letter: "Z" };
    } else if (kind === 2) {
      const v = pick(rng, [{ hit: "eine Drei", sg: "Drei", pl: "Dreien", miss: "keine Drei", p: rat(1, 8), count: "die Anzahl der Dreien" },
        { hit: "eine gerade Zahl", sg: "gerade Zahl", pl: "gerade Zahlen", miss: "keine gerade Zahl", p: rat(1, 2), count: "die Anzahl der Drehungen mit einer geraden Zahl" },
        { hit: "eine Zahl über 6", sg: "Zahl über 6", pl: "Zahlen über 6", miss: "keine Zahl über 6", p: rat(1, 4), count: "die Anzahl der Drehungen mit einer Zahl über 6" }]);
      d = { id: "kreisel", setup: (n) => `Ein Kreisel hat 8 gleich große Felder mit den Zahlen 1 bis 8. Er wird ${n}-mal gedreht.`, hit: v.hit, hitSg: v.sg, hitPl: v.pl, miss: v.miss, p: v.p, xCount: v.count, trialPl: "Drehungen", letter: "X" };
    } else if (kind === 3) {
      const deg = pick(rng, [60, 72, 90, 120, 180, 240, 270]);
      const col = pick(rng, ["blau", "rot", "grün", "gelb"]);
      d = { id: "rad", setup: (n) => `Ein Glücksrad hat einen ${col}en Sektor mit dem Mittelpunktswinkel ${deg}°, der Rest ist weiß. Es wird ${n}-mal gedreht.`, hit: `${col}`, hitSg: `${col}es Feld`, hitPl: `${col}e Felder`, miss: `nicht ${col}`, p: wheelP(deg), xCount: `die Anzahl der Drehungen, bei denen der Zeiger im ${col}en Sektor stehen bleibt`, trialPl: "Drehungen", letter: "B" };
    } else {
      const tot = pick(rng, [4, 5, 6, 8, 10]);
      const red = pick(rng, [1, 2, 3, 4].filter((r) => r < tot));
      d = { id: "urne", setup: (n) => `In einer Urne liegen ${red} rote und ${tot - red} weiße Kugeln. Es wird ${n}-mal eine Kugel gezogen, notiert und wieder zurückgelegt.`, hit: "eine rote Kugel", hitSg: "rote Kugel", hitPl: "rote Kugeln", miss: "keine rote Kugel", p: rat(red, tot), xCount: "die Anzahl der gezogenen roten Kugeln", trialPl: "Züge", letter: "R" };
    }
    if (allow(d)) return d;
  }
  throw new Error("devOf: kein passendes Gerät");
}
/** p als Text: Bruch „1/6“ oder Dezimalzahl */
export const devPText = (p: Rat): string => (p.d === 1 ? String(p.n) : `${p.n}/${p.d}`);
export { sample };
export { rVal };
