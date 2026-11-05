// Jahrgang 12/13 · Kapitel 8 (Teil C: 8.5 Unabhängigkeit, 8.6 Simulation, Streifzug Bayes): gemeinsame Bausteine für util-k12-k8c-*.ts
// Baut auf util-k12-k8.ts (Rat, Dist, Lücken, Auswahl) und util-k12-k8-tafel.ts (Vierfeldertafel) auf – beide werden nur importiert.
//
// §1 Umrechnung Rat ↔ Q          §2 Ergebnisräume mit Ereignissen (2 Würfel, Münzen) mit exakten Wahrscheinlichkeiten
// §3 Tafeln (unabhängig / abhängig) §4 Simulation (Zufallslisten aus dem Seed, Bänder, Trennschärfe)
// §5 Auswahl-Helfer und Texte

import type { BlockDef, Content, Inline, Rng } from "../types";
import {
  R0, R1, rat, rAdd, rSub, rMul, rDiv, rEq, rCmp, rText, rTex, rVal, rIsDec, rSum,
  nf, bf, pick, randInt, shuffle, sample, until, choiceOpts, wl, step, text, pm, cl, capFirst, range,
  type Rat, type MOpt, type WrongFrac,
} from "./util-k12-k8";
import type { Q } from "./util-k12-k8b";

export type Draft = ReturnType<BlockDef["generate"]>;
export { R0, R1, rat, rAdd, rSub, rMul, rDiv, rEq, rCmp, rText, rTex, rVal, rIsDec, rSum, nf, bf, pick, randInt, shuffle, sample, until, choiceOpts, wl, step, text, pm, cl, capFirst, range };
export type { Rat, MOpt, WrongFrac, Q };

// ===========================================================================
// §1 Umrechnung

export const toQ = (r: Rat): Q => [r.n, r.d];
export const toR = (a: Q): Rat => rat(a[0], a[1]);
/** Dezimalzahl als TeX mit Komma ({,}) */
export const dTex = (v: number): string => String(cl(v)).replace(".", "{,}").replace(/^-/, "-");
/** Dezimalzahl als Text mit Komma und Minus „−“ */
export const dText = (v: number): string => String(cl(v)).replace(".", ",").replace(/^-/, "−");
/** Bruchfeld nur, wenn der Wert keine ganze Zahl ist */
export const isFrac = (r: Rat): boolean => r.d !== 1;

// ===========================================================================
// §2 Ergebnisräume

export interface EvDef { id: string; text: string; f: (o: number[]) => boolean }
export interface Space { id: string; outs: number[][]; evs: EvDef[]; intro: string; /** „den Würfen“ */ dat: string; n: number }

const outsOf = (k: number, m: number): number[][] => {
  let out: number[][] = [[]];
  for (let i = 0; i < k; i++) out = out.flatMap((o) => range(1, m).map((v) => [...o, v]));
  return out;
};
const sum = (o: number[]): number => o.reduce((a, b) => a + b, 0);

export const DICE2: Space = {
  id: "dice2", outs: outsOf(2, 6), n: 36, dat: "Würfen", intro: "Zwei Würfel werden geworfen.",
  evs: [
    { id: "w1-6", text: "der 1. Würfel zeigt eine 6", f: (o) => o[0] === 6 },
    { id: "w1-gerade", text: "der 1. Würfel zeigt eine gerade Zahl", f: (o) => o[0] % 2 === 0 },
    { id: "w2-ungerade", text: "der 2. Würfel zeigt eine ungerade Zahl", f: (o) => o[1] % 2 === 1 },
    { id: "w1-gt4", text: "der 1. Würfel zeigt eine Zahl größer als 4", f: (o) => o[0] > 4 },
    { id: "w2-le2", text: "der 2. Würfel zeigt höchstens eine 2", f: (o) => o[1] <= 2 },
    { id: "s7", text: "die Augensumme ist 7", f: (o) => sum(o) === 7 },
    { id: "s8", text: "die Augensumme ist 8", f: (o) => sum(o) === 8 },
    { id: "s-ge10", text: "die Augensumme ist mindestens 10", f: (o) => sum(o) >= 10 },
    { id: "s-gt10", text: "die Augensumme ist größer als 10", f: (o) => sum(o) > 10 },
    { id: "s-le4", text: "die Augensumme ist höchstens 4", f: (o) => sum(o) <= 4 },
    { id: "s-gerade", text: "die Augensumme ist gerade", f: (o) => sum(o) % 2 === 0 },
    { id: "pasch", text: "beide Würfel zeigen dieselbe Zahl", f: (o) => o[0] === o[1] },
    { id: "sechs", text: "mindestens ein Würfel zeigt eine 6", f: (o) => o[0] === 6 || o[1] === 6 },
    { id: "lt", text: "der 1. Würfel zeigt eine kleinere Zahl als der 2.", f: (o) => o[0] < o[1] },
    { id: "diff3", text: "die beiden Zahlen unterscheiden sich um mindestens 3", f: (o) => Math.abs(o[0] - o[1]) >= 3 },
  ],
};
export const COINS3: Space = {
  id: "coins3", outs: outsOf(3, 2), n: 8, dat: "Münzwürfen", intro: "Drei Münzen werden geworfen (1 = Wappen, 2 = Zahl).",
  evs: [
    { id: "m1-w", text: "die 1. Münze zeigt Wappen", f: (o) => o[0] === 1 },
    { id: "m2-z", text: "die 2. Münze zeigt Zahl", f: (o) => o[1] === 2 },
    { id: "genau2", text: "genau zwei Münzen zeigen Wappen", f: (o) => o.filter((v) => v === 1).length === 2 },
    { id: "min2", text: "mindestens zwei Münzen zeigen Wappen", f: (o) => o.filter((v) => v === 1).length >= 2 },
    { id: "alle", text: "alle drei Münzen zeigen dasselbe", f: (o) => o[0] === o[1] && o[1] === o[2] },
    { id: "max1", text: "höchstens eine Münze zeigt Wappen", f: (o) => o.filter((v) => v === 1).length <= 1 },
    { id: "min1z", text: "mindestens eine Münze zeigt Zahl", f: (o) => o.some((v) => v === 2) },
    { id: "m13", text: "die 1. und die 3. Münze zeigen dasselbe", f: (o) => o[0] === o[2] },
  ],
};
export const COINS2: Space = {
  id: "coins2", outs: outsOf(2, 2), n: 4, dat: "Münzwürfen", intro: "Zwei Münzen werden geworfen.",
  evs: [
    { id: "m1-w", text: "die 1. Münze zeigt Wappen", f: (o) => o[0] === 1 },
    { id: "m2-w", text: "die 2. Münze zeigt Wappen", f: (o) => o[1] === 1 },
    { id: "gleich", text: "beide Münzen zeigen dasselbe", f: (o) => o[0] === o[1] },
    { id: "min1w", text: "mindestens eine Münze zeigt Wappen", f: (o) => o[0] === 1 || o[1] === 1 },
    { id: "beide-w", text: "beide Münzen zeigen Wappen", f: (o) => o[0] === 1 && o[1] === 1 },
  ],
};
export const SPACES: Space[] = [DICE2, COINS3, COINS2];

export const probOf = (sp: Space, ...fs: ((o: number[]) => boolean)[]): Rat => rat(sp.outs.filter((o) => fs.every((f) => f(o))).length, sp.n);
export const countOf = (sp: Space, ...fs: ((o: number[]) => boolean)[]): number => sp.outs.filter((o) => fs.every((f) => f(o))).length;
export const notF = (f: (o: number[]) => boolean) => (o: number[]) => !f(o);

export interface EvPair { sp: Space; e: EvDef; f: EvDef; pe: Rat; pf: Rat; pef: Rat; indep: boolean }
/** Zwei Ereignisse eines Ergebnisraums mit exakten Wahrscheinlichkeiten */
export function evPair(rng: Rng, spaces: Space[], ok: (p: EvPair) => boolean): EvPair {
  return until(() => {
    const sp = pick(rng, spaces);
    const [e, f] = sample(rng, sp.evs, 2);
    const pe = probOf(sp, e.f), pf = probOf(sp, f.f), pef = probOf(sp, e.f, f.f);
    return { sp, e, f, pe, pf, pef, indep: rEq(pef, rMul(pe, pf)) };
  }, ok, 20000);
}
export const nonTrivial = (r: Rat): boolean => rCmp(r, R0) > 0 && rCmp(r, R1) < 0;
/** P_E(F) mit P(E) > 0 */
export const condP = (pef: Rat, pe: Rat): Rat => rDiv(pef, pe);

// ===========================================================================
// §3 Tafeln (Anzahlen), unabhängig oder abhängig

export interface Tab { a: number; b: number; c: number; d: number }
export const tabN = (t: Tab): number => t.a + t.b + t.c + t.d;
/** unabhängig (Produktkriterium exakt, ganzzahlig)? */
export const tabIndep = (t: Tab): boolean => t.a * tabN(t) === (t.a + t.b) * (t.a + t.c);
/**
 * unabhängige Tafel (Anzahlen): n, Zeilensumme nE und Spaltensumme nF mit nE·nF durch n teilbar, alle Felder ≥ 1
 */
export function indepTab(rng: Rng, ns: number[], fine = false): Tab {
  return until(() => {
    const n = pick(rng, ns);
    const nE = randInt(rng, Math.ceil(n * 0.2), Math.floor(n * 0.8)), nF = randInt(rng, Math.ceil(n * 0.2), Math.floor(n * 0.8));
    if ((nE * nF) % n !== 0) return null;
    const a = (nE * nF) / n;
    if (!fine && (2 * nE === n || 2 * nF === n)) return null;
    const t = { a, b: nE - a, c: nF - a, d: n - nE - nF + a };
    return t;
  }, (t) => t !== null && t.a >= 1 && t.b >= 1 && t.c >= 1 && t.d >= 1 && (fine || (t.a + t.b !== t.a + t.c)), 20000) as Tab;
}
/** abhängig machen: ein Wert um δ verschieben (Zeilen- und Spaltensummen bleiben) */
export function shiftTab(t: Tab, delta: number): Tab {
  return { a: t.a + delta, b: t.b - delta, c: t.c - delta, d: t.d + delta };
}
export const tabMin = (t: Tab): number => Math.min(t.a, t.b, t.c, t.d);
export const qOf = (num: number, den: number): Rat => rat(num, den);

// ===========================================================================
// §4 Simulation

/** deterministische Folge von Zufallszahlen aus dem Zufallsgenerator der Aufgabe */
export const ints = (rng: Rng, n: number, lo: number, hi: number): number[] => Array.from({ length: n }, () => randInt(rng, lo, hi));
/** Bernoulli-Liste (true = Treffer) mit Trefferzahl in [kMin, kMax] */
export function bern(rng: Rng, n: number, p: number, kMin = 0, kMax = n): boolean[] {
  return until(() => Array.from({ length: n }, () => rng() < p), (l) => { const k = l.filter(Boolean).length; return k >= kMin && k <= kMax; }, 5000);
}
/** Band für die Trefferzahl (z · σ, Standard 4σ) */
export function countBand(n: number, p: number, z = 4): { lo: number; hi: number; sd: number } {
  const sd = Math.sqrt(n * p * (1 - p));
  return { lo: Math.max(0, Math.ceil(n * p - z * sd - 1e-9)), hi: Math.min(n, Math.floor(n * p + z * sd + 1e-9)), sd };
}
/** Band für die relative Häufigkeit, nach außen auf Hundertstel gerundet (mit Rundungsreserve) */
export function relBand(n: number, p: number, z = 4): { lo: number; hi: number; sdRel: number } {
  const sdRel = Math.sqrt((p * (1 - p)) / n);
  return { lo: Math.max(0, Math.floor((p - z * sdRel) * 100 - 1e-9) / 100), hi: Math.min(1, Math.ceil((p + z * sdRel) * 100 + 1e-9) / 100), sdRel };
}
/** accept-Bedingung mit Dezimalpunkt */
export const between = (lo: number, hi: number): string => `x >= ${cl(lo)} and x <= ${cl(hi)}`;

// ===========================================================================
// §5 Auswahl, Texte

/** TeX-Option für Auswahl */
export const opt$ = (t: string): string => `$${t}$`;
/** Satzanfang groß, Punkt am Ende */
export const sentence = (s: string): string => capFirst(s).replace(/\.?$/, ".");
/** „E: …“-Zeile (Ereignisbeschreibung mit Buchstaben) */
export const legendLine = (sym: string, t: string): string => `$${sym}$: ${sentence(t)}`;
/** Fehler-Zahl, nur wenn der Fehlerwert von der Lösung verschieden ist */
export const wrongNum = (value: number, answer: number, message: string, why: string, next: string): ReturnType<typeof pm>[] => (Math.abs(value - answer) < 1e-9 ? [] : [pm(value, message, why, next)]);
/** Einheit für Zahlfeld mit Anzeige in Text */
export const inl = (...p: Inline[]): Inline[] => p;
export type { Content };

/**
 * Allgemeine Ereignisnamen E und F in festen Hinweis- und Fehlertexten durch die Buchstaben der Aufgabe ersetzen
 * (nur alleinstehende Buchstaben E/F; Index- und Überstrichformen stehen schon mit den Aufgabenbuchstaben im Text).
 */
export function renameEF<T>(node: T, e: string, f: string): T {
  if (e === "E" && f === "F") return node;
  const fix = (s: string): string => s
    .replace(/P_E\(F\)/g, `P_${e}(${f})`).replace(/P_F\(E\)/g, `P_${f}(${e})`)
    .replace(/(?<![A-Za-zÄÖÜäöüß0-9_\\{])([EF])(?![A-Za-zÄÖÜäöüß0-9_}])/g, (_m, c: string) => (c === "E" ? e : f));
  const walk = (x: unknown): unknown => {
    if (typeof x === "string") return fix(x);
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x as Record<string, unknown>).map(([k, v]) => [k, k === "gap" || k === "t" || k === "kind" ? v : walk(v)]));
    return x;
  };
  return walk(node) as T;
}
