// Klasse 11 · Kapitel 5 (Untersuchen von Funktionen): gemeinsame Helfer für k11-k5a-extrem.ts (5.1–5.4) und k11-k5b-anwendungen.ts (5.5–5.7).
// Alles baut auf util-k11-poly.ts auf (Polynom = Koeffizienten aufsteigend) und liefert „schöne“ Zahlen: Ergebnisse zuerst, daraus der Term.
//
// ZAHLEN UND TERME
//  · derive(p, n): Ableitung mit exakten Koeffizienten (rundet nicht auf 0,999999999); snap(p) macht Koeffizienten exakt (Brüche, Nenner ≤ 12).
//    Wichtig: util-k11-poly.derive rundet auf 9 Stellen – bei Drittel-Koeffizienten (x⁴/4 − x³/3 …) immer dieses derive und snap benutzen.
//  · analyse(f) → { d1, d2, d3, crit (x, y, kind H/T/S), extrema, wend (x, y, m = f′(x)), wendAll }: Extrem-/Wendestellen mit Schrittweite ½, symbolisch.
//  · fx("f'", p) = „$f'(x)=…$“, fxTex, disp(...tex) (Formelzeile als Anzeige), ptTxt("H", x, y) = „H(−1 | 7)“, pin(p) (Term-Feld-Antwort), par/sgn/M.
// FUNKTIONSFAMILIEN (alle mit rng, Optionen für Bereiche; Ergebnisse garantiert ganz bzw. halbzahlig)
//  · famQ   Parabel a(x − x0)² + e                      · famK   Kubik f′ = k(x − p)(x − q), ganzzahlige Koeffizienten (ks, maxExt, intExt, maxDen)
//  · famK0  Kubik ohne Extremstelle a(x − w)³ + m(x − w) + v, Wendepunkt W(w | v) (m = 0: Sattelpunkt)
//  · famK3  Kubik a(x − r)²(x − s) mit ganzzahliger Extrem- und Wendestelle (alle 18 Formen, K3_PAIRS)
//  · famB   biquadratisch a·x⁴ − 2a·m²·x² + c (Extremstellen 0, ±m; Wendestellen irrational – nie abfragen)
//  · famS4  Quartik mit Sattelstelle bei 0 und Extremstelle s (Wendestellen 0 und 2s/3, ganzzahlig nur für |s| = 3)
//  · famE4  Quartik mit genau einem Extrempunkt a·x⁴ + 4a·m³·x + c (Extremstelle −m)      · famX3  Quartik mit drei Extremstellen 0, p, q (nur für Graphen)
// VORZEICHENTABELLE (Tabelle mit Auswahl-Lücken) UND ART-AUSWAHL
//  · vzTable({ roots, rows: [{ label: "f′(x)", poly, ask }], verlauf?: { label, words, ask, rootText }, rootRow?, rootCols? }) → { content, heads, signs, tests }
//    Köpfe „x < −1 | x = −1 | −1 < x < 3 | …“; ask = true: +/−-Auswahl (feste Optionen), false: Anzeige. Mehrere rows = Faktor-Vorzeichentabelle
//    (rootCols: false lässt die Stellenspalten weg). verlauf = Zeile „steigt/fällt“ (oder KRUEMMUNG) aus der LETZTEN Zeile; rootRow = Auswahl nur in den
//    Stellenspalten (z. B. „Wendestelle? ja/nein“). emptyVz(roots, labels) = dieselbe Tabelle ohne Lücken (hintShow).
//  · bereichRows(roots) = Zeilen „x ≤ a | a ≤ x ≤ b | x ≥ b“ mit Testwert; plainTable(head, rows) = Tabelle mit Zeilenköpfen.
//  · Auswahlen mit festen Optionen (verraten nichts): ART3, ARTF2, ARTEXTR, KRUEMMUNG, WENDEJN, STRENG, PM; signGap, pickGap, artGap.
// FEHLER UND LÖSUNGSWEGE
//  · derivMistakes(src, n) → mistakes für TermGap (Faktor vergessen, Exponent nicht gesenkt, Konstante, zu wenig/zu oft abgeleitet);
//    rootMist(f, roots, { name }) → mistakes für solset (Nullstellen von f statt f′, Vorzeichen der Lösung vertauscht).
//  · antwortSatz(rng, extrema) → Antwortsatz als Auswahl (richtig, Art vertauscht, x/y vertauscht, nur Stelle).
// GRAPHEN: gridWin(ps, xLo, xHi, { cap, maxYStep }) (Fenster mit Gitter), graphCoord(specs, win, extra) (Koordinatensystem mit Polynomgraphen, domain/color/dashed).
// WRAPPER: nn = Zahlfeld mit Minus- UND Komma-Taste (Regel: gleiche Tasten in allen Feldern), lm/lmPairs = Lösungsmenge mit 3 Feldern.
// Regeln (Design A1): ein Schritt = eine Prüfung; Folgeschritte zeigen das RICHTIGE Vorergebnis als Anzeige (keine Folgefehler); Optionslisten sind in jeder
// Aufgabe einer Stufe gleich (Art-Auswahl hat immer alle Optionen); Schrittzahl je Stufe fest (Fehlersuche nur über showIf).

import type { Content, Inline, Mistake, NumberGap, Pt, Rng, SelectGap, SolutionSet, TermGap, WorkedLine } from "../types";
import { add, at, derive as deriveBase, fromRoots, mul, polyInput, polyTex, scale, shiftX, trim, ratio, type Poly } from "./util-k11-poly";
import { mis, misSel, nn as nnBase, lm as lmBase, lmPairs as lmPairsBase, tf, polyWin, sup, polyText, type PolyWin } from "./util-k11-k3b";

export { mis, misSel, tf, polyWin, sup, polyText };
/** Zahlfeld: Minus- UND Komma-Taste immer (die Tastenbelegung verrät nie, ob das Ergebnis ganz oder negativ ist); Anzahlen: decimal: false */
export const nn = (answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap => nnBase(answer, mistakes, { decimal: true, ...extra });
/** Lösungsmenge für Stellen: immer 3 Felder, Minus- und Komma-Taste */
export const lm = (answer: number[], o: Partial<SolutionSet> = {}): SolutionSet => lmBase(answer, { fields: 3, decimal: true, ...o });
/** Lösungsmenge für Punkte (x | y): Feldzahl festlegen (Standard 3) */
export const lmPairs = (answer: Pt[], o: Partial<SolutionSet> = {}): SolutionSet => lmPairsBase(answer, { fields: 3, decimal: true, ...o });
export type { PolyWin };
export { ALL, blk, choiceFixed, distinctN, WF } from "./util-k9-k1";
export { card, coin, coord, fmt, fmtP, mk, pick, r6, randInt, retry, sample, sel, shuffle, step, text, wl, choice, LETTERS, type Coord, type Draft } from "./util-k8-k4";
export { quota, multiChoice } from "./util-common";
export { add, at, fromRoots, mul, polyInput, polyTex, scale, shiftX, trim, ratio, type Poly };

/** Koeffizienten, die bis auf Rundungsreste (1e-6) ein Bruch mit Nenner ≤ 12 sind, exakt machen (aus 0,999999999 wird 1) */
export function snap(p: Poly): Poly {
  return p.map((c) => { for (let q = 1; q <= 12; q++) { const n = Math.round(c * q); if (Math.abs(c * q - n) < 1e-6) return n / q + 0; } return c; });
}
/** n-te Ableitung mit exakten Koeffizienten (util-k11-poly.derive rundet auf 9 Stellen; hier wird danach gesnappt) */
export const derive = (p: Poly, times = 1): Poly => snap(deriveBase(p, times));

import { fmt, r6, randInt, retry, pick, choice, type Coord } from "./util-k8-k4";
import { polyFn as polyFn2 } from "./util-k11-poly";

/** Formelstück im Text: $…$ */
export const M = (tex: string) => `$${tex}$`;
/** Name mit Strichen als TeX: f, f', f'' */
export const primes = (name: string, n: number) => name + "'".repeat(n);
/** „$f'(x)=3x^{2}-6x$“ */
export const fx = (name: string, p: Poly, v = "x") => M(`${name}(${v})=${polyTex(p)}`);
/** TeX-Zeile einer Funktion (für math-Inhalt) */
export const fxTex = (name: string, p: Poly) => `${name}(x)=${polyTex(p)}`;
/** Anzeige-Zeile (math-Inhalt, eine oder mehrere Zeilen nebeneinander) */
export const disp = (...tex: string[]): Content => ({ t: "math", tex: tex.join("\\qquad ") });
/** Punkt als Text: H(−1 | 7) */
export const ptTxt = (name: string, x: number, y: number) => `${name}(${fmt(x)} | ${fmt(y)})`;
/** Wert mit Vorzeichen als Text („+3“, „−2“) */
export const sgn = (v: number) => (v < 0 ? `−${fmt(-v)}` : `+${fmt(v)}`);
/** Klammer um negative Zahlen (Text) */
export const par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
export const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
export const isHalf = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
export const uniqSorted = (xs: number[]) => [...new Set(xs.map(r6))].sort((a, b) => a - b);
/** Polynom als Term-Feld-Antwort (Dezimalzahlen statt Brüche) */
export const pin = (p: Poly) => polyInput(p, { frac: false });
/** Worked-Zeile mit Darstellung ohne Lücken (z. B. beschriftete Figur zur Aufgabe) */
export const wlShow = (title: string, text: string, show: Content[]): WorkedLine => ({ title, text, show });
/** Polynom in Klammern, wenn mehrere Glieder (TeX) */
export const sign = (v: number): -1 | 0 | 1 => (Math.abs(v) < 1e-9 ? 0 : v > 0 ? 1 : -1);

// ---------------------------------------------------------------------------
// Analyse

export interface Crit { x: number; y: number; kind: "H" | "T" | "S" }
export interface Infl { x: number; y: number; m: number }
export interface Analysis { f: Poly; d1: Poly; d2: Poly; d3: Poly; crit: Crit[]; extrema: Crit[]; wend: Infl[]; wendAll: number[] }

/** Nullstellen in Schritten von ½ (mit Vielfachheit egal) */
export function halfRoots(p: Poly, range = 12): number[] {
  const out: number[] = [];
  for (let n = -range * 2; n <= range * 2; n++) if (Math.abs(at(p, n / 2)) < 1e-6) out.push(n / 2);
  return out;
}

export function analyse(f: Poly): Analysis {
  const d1 = derive(f), d2 = derive(f, 2), d3 = derive(f, 3);
  const crit: Crit[] = halfRoots(d1).map((x) => {
    const l = sign(at(d1, x - 0.25)), r = sign(at(d1, x + 0.25));
    return { x, y: at(f, x), kind: l > 0 && r < 0 ? "H" : l < 0 && r > 0 ? "T" : "S" } as Crit;
  });
  const wendAll = halfRoots(d2);
  const wend: Infl[] = wendAll.filter((x) => sign(at(d2, x - 0.25)) !== sign(at(d2, x + 0.25))).map((x) => ({ x, y: at(f, x), m: at(d1, x) }));
  return { f, d1, d2, d3, crit, extrema: crit.filter((c) => c.kind !== "S"), wend, wendAll };
}

// ---------------------------------------------------------------------------
// Funktionsfamilien (alle Zahlen so, dass Ergebnisse schön sind)

const nice = (p: Poly, maxDen: number) => p.every((c) => ratio(c, maxDen) !== null);

/** Parabel a(x − x0)² + e, Extremstelle x0, Extremwert e */
export interface FamQ { f: Poly; a: number; x0: number; e: number }
export function famQ(rng: Rng, o: { x0Lo?: number; x0Hi?: number; as?: number[]; eLo?: number; eHi?: number; intCoef?: boolean } = {}): FamQ {
  return retry(() => {
    const x0 = randInt(rng, o.x0Lo ?? -4, o.x0Hi ?? 4);
    const a = pick(rng, o.as ?? [1, -1, 2, -2, 3, -3]);
    const e = randInt(rng, o.eLo ?? -8, o.eHi ?? 8);
    const f = add(scale(mul([-x0, 1], [-x0, 1]), a), [e]);
    if ((o.intCoef ?? true) && !nice(f, 1)) return null;
    return { f, a, x0, e };
  });
}

/** Kubik mit f′ = k(x − p)(x − q): f = (k/3)x³ − (k/2)(p + q)x² + k·p·q·x + d */
export interface FamK { f: Poly; p: number; q: number; k: number; d: number; xw: number }
export function famK(rng: Rng, o: { ks?: number[]; pLo?: number; qHi?: number; gapMin?: number; gapMax?: number; dLo?: number; dHi?: number; maxExt?: number; maxDen?: number; intExt?: boolean; maxCoef?: number } = {}): FamK {
  return retry(() => {
    const k = pick(rng, o.ks ?? [3, -3, 6, -6]);
    const p = randInt(rng, o.pLo ?? -4, (o.qHi ?? 4) - (o.gapMin ?? 2));
    const q = p + randInt(rng, o.gapMin ?? 2, o.gapMax ?? 8);
    if (q > (o.qHi ?? 4)) return null;
    const d = randInt(rng, o.dLo ?? -5, o.dHi ?? 5);
    const f = snap(trim([d, k * p * q, -(k / 2) * (p + q), k / 3]));
    if (!nice(f, o.maxDen ?? 1)) return null;
    const fp = at(f, p), fq = at(f, q);
    if (Math.abs(fp) > (o.maxExt ?? 25) || Math.abs(fq) > (o.maxExt ?? 25)) return null;
    if (o.intExt && (!isInt(fp) || !isInt(fq))) return null;
    if (o.maxCoef !== undefined && f.some((c) => Math.abs(c) > o.maxCoef!)) return null;
    return { f, p, q, k, d, xw: (p + q) / 2 };
  });
}

/** Kubik ohne Extremstelle a(x − w)³ + m(x − w) + v (a, m gleiches Vorzeichen), Wendepunkt W(w | v) */
export interface FamK0 { f: Poly; a: number; m: number; w: number; v: number }
export function famK0(rng: Rng, o: { as?: number[]; ms?: number[]; wLo?: number; wHi?: number; vLo?: number; vHi?: number; maxDen?: number } = {}): FamK0 {
  return retry(() => {
    const a = pick(rng, o.as ?? [1, -1, 0.5, -0.5]);
    const m = pick(rng, (o.ms ?? [1, 2, 3]).map((x) => (a < 0 ? -x : x) + 0));
    const w = randInt(rng, o.wLo ?? -3, o.wHi ?? 3), v = randInt(rng, o.vLo ?? -3, o.vHi ?? 3);
    const f = add(add(scale(shiftX([0, 0, 0, 1], w), a), scale(shiftX([0, 1], w), m)), [v]);
    if (!nice(f, o.maxDen ?? 2)) return null;
    return { f, a, m, w, v };
  });
}

/** Kubik mit Doppelnullstelle a(x − r)²(x − s): Extrem- und Wendestelle ganzzahlig (r ≡ s mod 3) */
export interface FamK3 { f: Poly; a: number; r: number; s: number }
export const K3_PAIRS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let r = -4; r <= 4; r++) for (let s = -4; s <= 4; s++) if (r !== s && (((r - s) % 3) + 3) % 3 === 0) out.push([r, s]);
  return out;
})();
export function famK3(rng: Rng, o: { as?: number[]; maxExt?: number } = {}): FamK3 {
  return retry(() => {
    const [r, s] = pick(rng, K3_PAIRS);
    const a = pick(rng, o.as ?? [1, -1, 2, -2, 3, -3]);
    const f = fromRoots([r, r, s], a);
    const xe = (r + 2 * s) / 3;
    if (Math.abs(at(f, xe)) > (o.maxExt ?? 30)) return null;
    return { f, a, r, s };
  });
}

/** biquadratisch a·x⁴ − 2a·m²·x² + c: Extremstellen 0, ±m; Extremwerte c (bei 0) und c − a·m⁴ */
export interface FamB { f: Poly; a: number; m: number; c: number }
export function famB(rng: Rng, o: { maxDepth?: number; cLo?: number; cHi?: number; as?: number[] } = {}): FamB {
  return retry(() => {
    const a = pick(rng, o.as ?? [0.25, 0.5, 1, 2, -0.25, -0.5, -1, -2]);
    const m = pick(rng, [1, 2, 3]);
    const depth = a * m ** 4;
    if (!isInt(depth) || Math.abs(depth) > (o.maxDepth ?? 20)) return null;
    const c = randInt(rng, o.cLo ?? -4, o.cHi ?? 4);
    return { f: trim([c, 0, -2 * a * m * m, 0, a]), a, m, c };
  });
}

/** Quartik mit Sattelstelle bei 0: a·x⁴ − (4a·s/3)·x³ + c, Extremstelle s (Extremwert c − a·s⁴/3) */
export interface FamS4 { f: Poly; a: number; s: number; c: number }
const S4_AS: [number, number][] = [[1, 3], [1, -3], [0.25, 3], [0.25, -3], [3, 1], [3, -1], [3, 2], [3, -2]];
export function famS4(rng: Rng, o: { cLo?: number; cHi?: number; pairs?: [number, number][]; neg?: boolean } = {}): FamS4 {
  const [a0, s] = pick(rng, o.pairs ?? S4_AS);
  const a = (o.neg ?? true) && rng() < 0.5 ? -a0 : a0;
  const c = randInt(rng, o.cLo ?? -4, o.cHi ?? 4);
  return { f: trim([c, 0, 0, -(4 * a * s) / 3, a]), a, s, c };
}

/** Quartik mit genau einem Extrempunkt a·x⁴ + 4a·m³·x + c (Extremstelle −m) */
export interface FamE4 { f: Poly; a: number; m: number; c: number }
export function famE4(rng: Rng, o: { as?: number[]; ms?: number[]; cLo?: number; cHi?: number } = {}): FamE4 {
  const a = pick(rng, o.as ?? [1, 2, -1, -2]);
  const m = pick(rng, o.ms ?? [1, 2]);
  const c = randInt(rng, o.cLo ?? -5, o.cHi ?? 5);
  return { f: trim([c, 4 * a * m ** 3, 0, 0, a]), a, m, c };
}

/** Quartik mit drei Extremstellen p < 0 < q: f′ = k·x(x − p)(x − q), f = k(x⁴/4 − (p + q)x³/3 + p·q·x²/2) + c; Extremwert bei 0 ist c */
export interface FamX3 { f: Poly; p: number; q: number; k: number; c: number }
export function famX3(rng: Rng, o: { ks?: number[]; ps?: number[]; qs?: number[]; cLo?: number; cHi?: number; minDiff?: number; maxAbs?: number } = {}): FamX3 {
  return retry(() => {
    const k = pick(rng, o.ks ?? [0.25, 0.5, -0.25, -0.5]);
    const p = pick(rng, o.ps ?? [-3, -2, -1]), q = pick(rng, o.qs ?? [1, 2, 3]);
    const c = randInt(rng, o.cLo ?? -3, o.cHi ?? 3);
    const f = snap(trim([c, 0, (k * p * q) / 2, (-k * (p + q)) / 3, k / 4]));
    const md = o.minDiff ?? 1.2;
    if (Math.abs(at(f, p) - c) < md || Math.abs(at(f, q) - c) < md) return null; // alle drei Extrempunkte deutlich erkennbar
    if (Math.abs(at(f, p)) > (o.maxAbs ?? 12) || Math.abs(at(f, q)) > (o.maxAbs ?? 12)) return null; // im Fenster sichtbar
    return { f, p, q, k, c };
  });
}

// ---------------------------------------------------------------------------
// Graphen

/** Fenster mit Gitter: ganze Grenzen; yStep so, dass (wenn verlangt) alle `onGrid`-Werte auf Gitterlinien liegen */
export function gridWin(ps: Poly[], xLo: number, xHi: number, o: { cap?: number; onGrid?: number[]; maxYStep?: number } = {}): PolyWin | null {
  const w = polyWin(ps, xLo, xHi, o.cap ?? 40);
  if (o.maxYStep !== undefined && w.yStep > o.maxYStep) return null;
  if (o.onGrid && o.onGrid.some((v) => !isInt(v / w.yStep))) return null;
  return w;
}

/** Fenster wie gridWin, aber die Kappung (cap) wächst so mit, dass alle Schlüsselstellen keyXs (Extrema, Wendestellen, Nullstellen) mit Rand im Bild liegen */
export function winFor(ps: Poly[], xLo: number, xHi: number, keyXs: number[], o: { cap?: number; maxYStep?: number } = {}): PolyWin {
  const need = Math.max(0, ...ps.flatMap((p) => keyXs.map((x) => Math.abs(at(p, x)))));
  const xl = Math.min(xLo, ...keyXs.map((x) => Math.floor(x) - 1)), xh = Math.max(xHi, ...keyXs.map((x) => Math.ceil(x) + 1));
  const w = polyWin(ps, xl, xh, Math.max(o.cap ?? 10, Math.ceil(need) + 3));
  const vals = ps.flatMap((p) => keyXs.map((x) => at(p, x)));
  while (w.yMax < Math.max(...vals) + 0.7) w.yMax += w.yStep;
  while (w.yMin > Math.min(...vals) - 0.7) w.yMin -= w.yStep;
  return w;
}

export interface GraphSpec { p: Poly; label?: string; dashed?: boolean; color?: "accent" | "coral" | "muted"; domain?: [number, number] }
/** Koordinatensystem mit Polynomgraphen, ggf. Punkte (Kreuz + Name), Kreise und senkrechte Linien */
export function graphCoord(specs: GraphSpec[], win: PolyWin, extra: Partial<Coord> = {}): Coord {
  return {
    t: "coord", xMin: win.xMin, xMax: win.xMax, yMin: win.yMin, yMax: win.yMax, xStep: win.xStep, yStep: win.yStep, yLabelEvery: win.yLabelEvery,
    graphs: specs.map((s) => ({ fn: polyFn2(s.p), ...(s.label ? { label: s.label } : {}), ...(s.dashed ? { dashed: true } : {}), ...(s.color ? { color: s.color } : {}), ...(s.domain ? { domain: s.domain } : {}) })),
    ...extra,
  };
}

/** kleines Kärtchen-Fenster für Graph-Auswahl (alle Kärtchen einer Aufgabe gleich) */
export function cardWin(ps: Poly[], xLo: number, xHi: number): PolyWin {
  const w = polyWin(ps, xLo, xHi, 30);
  return { ...w, xStep: 1, yLabelEvery: w.yStep * 2 };
}

// ---------------------------------------------------------------------------
// Auswahl-Lücken

export const PM = ["+", "−"];
/** Vorzeichen-Auswahl + / − (Antwort nach v) */
export function signGap(v: number, msg?: string, extra: { why?: string; next?: string; tag?: string; code?: string } = {}): SelectGap {
  const ans = v > 0 ? 0 : 1;
  return { gap: "select", options: PM, answer: ans, mistakes: [{ option: 1 - ans, message: msg ?? "Setze eine Zahl aus dem Bereich ein und achte auf das Vorzeichen.", tag: "Vorzeichen", code: "k11.vz-testwert", ...extra }] };
}
/** Auswahl mit einer festen Meldung für jede falsche Option */
export function pickGap(options: string[], answer: number, msg: string, extra: { why?: string; next?: string; tag?: string; code?: string; row?: number } = {}): SelectGap {
  return { gap: "select", options, answer, mistakes: options.map((_, i) => i).filter((i) => i !== answer).map((i) => ({ option: i, message: msg, ...extra })) };
}
export const VERLAUF = ["steigt", "fällt"];
export const STRENG = ["streng monoton steigend", "streng monoton fallend"];
export const KRUEMMUNG = ["Linkskurve", "Rechtskurve"];
export const ART3 = ["Hochpunkt", "Tiefpunkt", "Sattelpunkt"];
export const ARTF2 = ["Hochpunkt", "Tiefpunkt", "keine Aussage"];
export const ARTEXTR = ["Hochpunkt", "Tiefpunkt", "keine Extremstelle"];
export const WENDEJN = ["Wendestelle", "keine Wendestelle"];

/** Art einer Stelle (H, T, S) → Index in ART3 */
export const art3 = (k: "H" | "T" | "S") => (k === "H" ? 0 : k === "T" ? 1 : 2);

/** Art-Auswahl mit Standardmeldungen (vertauscht) */
export function artGap(options: string[], answer: number, o: { swapMsg?: string; why?: string; next?: string; nullMsg?: string } = {}): SelectGap {
  const mistakes = options.map((_, i) => i).filter((i) => i !== answer).map((i) => {
    const opt = options[i];
    const isSwap = (opt === "Hochpunkt" && options[answer] === "Tiefpunkt") || (opt === "Tiefpunkt" && options[answer] === "Hochpunkt");
    const toSattel = opt === "Sattelpunkt";
    const fromSattel = options[answer] === "Sattelpunkt";
    return {
      option: i,
      message: isSwap ? (o.swapMsg ?? "Der Hochpunkt ist der höchste Punkt in seiner Umgebung: Der Graph steigt davor und fällt danach.") : (o.nullMsg ?? (toSattel ? "Ein Sattelpunkt ist kein Extrempunkt: Hier liegt ein Hoch- oder Tiefpunkt vor." : fromSattel ? "Der Graph geht hier durch die Tangente hindurch: Das ist kein Extrempunkt." : "Schau noch einmal auf das Vorzeichen von f′ vor und nach der Stelle.")),
      tag: isSwap ? "Art vertauscht" : "andere Art", code: isSwap ? "k11.art-vertauscht" : "k11.art-falsch", ...(o.why ? { why: o.why } : {}), ...(o.next ? { next: o.next } : {}),
    };
  });
  return { gap: "select", options, answer, mistakes };
}

// ---------------------------------------------------------------------------
// Vorzeichentabelle

const lab = (v: number) => fmt(v);
/** Bereichsköpfe: „x < −1“, „x = −1“, „−1 < x < 3“ … (mit Stellenspalten) bzw. nur die Bereiche */
export function vzHeads(roots: number[], rootCols = true): { heads: string[]; tests: number[]; isRoot: boolean[] } {
  const heads: string[] = [], tests: number[] = [], isRoot: boolean[] = [];
  roots.forEach((r, i) => {
    heads.push(i === 0 ? `x < ${lab(r)}` : `${lab(roots[i - 1])} < x < ${lab(r)}`);
    tests.push(i === 0 ? r - 1 : (roots[i - 1] + r) / 2); isRoot.push(false);
    if (rootCols) { heads.push(`x = ${lab(r)}`); tests.push(r); isRoot.push(true); }
  });
  const last = roots[roots.length - 1];
  heads.push(`x > ${lab(last)}`); tests.push(last + 1); isRoot.push(false);
  return { heads, tests, isRoot };
}
/** ein Testwert im Bereich, möglichst ganzzahlig (für Tipps): Mitte bzw. Rand ± 1 */
export const testPoint = (roots: number[], i: number): number => (i === 0 ? roots[0] - 1 : i === roots.length ? roots[roots.length - 1] + 1 : (roots[i - 1] + roots[i]) / 2);

export interface VzRow { label: string; poly: Poly; ask: boolean; msg?: string }
export interface VzOpts {
  roots: number[];
  rows: VzRow[];
  /** zweite Zeile unter den Vorzeichen: Verlauf von f (steigt/fällt) bzw. Krümmung (Linkskurve/Rechtskurve) aus der LETZTEN Zeile */
  verlauf?: { label: string; words?: string[]; ask: boolean; msg?: string; why?: string; /** Text in den Stellenspalten (Standard „–“), z. B. „Wendestelle“ */ rootText?: string };
  /** zusätzliche Zeile unter dem Verlauf: Auswahl NUR in den Stellenspalten (z. B. „Wendestelle? ja/nein“), answers = Options-Index je Stelle */
  rootRow?: { label: string; options: string[]; answers: number[]; msg: string; why?: string; code?: string };
  rootCols?: boolean;
  /** Vorzeichen-Zeile: Meldung bei Fehler */
  signMsg?: string;
}
export interface VzResult { content: Content; heads: string[]; signs: number[][]; tests: number[] }

export function vzTable(o: VzOpts): VzResult {
  const rc = o.rootCols ?? true;
  const { heads, tests, isRoot } = vzHeads(o.roots, rc);
  const signs = o.rows.map((r) => tests.map((x, j) => (isRoot[j] ? sign(at(r.poly, x)) : sign(at(r.poly, x)))));
  const rowsOut: Inline[][][] = o.rows.map((r, ri) => [[r.label], ...tests.map((x, j): Inline[] => {
    const s = signs[ri][j];
    if (s === 0) return ["0"];
    if (!r.ask) return [s > 0 ? "+" : "−"];
    const why = `Bereich „${heads[j]}“: einen Testwert einsetzen, z. B. x = ${lab(x)}.`;
    return [signGap(s, r.msg ?? o.signMsg, { why, tag: "Vorzeichen" })];
  })]);
  if (o.verlauf) {
    const words = o.verlauf.words ?? VERLAUF;
    const last = signs[signs.length - 1];
    rowsOut.push([[o.verlauf.label], ...tests.map((_x, j): Inline[] => {
      if (isRoot[j]) return [o.verlauf!.rootText ?? "–"];
      const idx = last[j] > 0 ? 0 : 1;
      if (!o.verlauf!.ask) return [words[idx]];
      return [pickGap(words, idx, o.verlauf!.msg ?? "f′ > 0 bedeutet: Der Graph steigt. f′ < 0: Der Graph fällt.", { tag: "vertauscht", code: "k11.bereich-vertauscht", ...(o.verlauf!.why ? { why: o.verlauf!.why } : {}) })];
    })]);
  }
  if (o.rootRow) {
    const rr = o.rootRow;
    let ri = -1;
    rowsOut.push([[rr.label], ...tests.map((_x, j): Inline[] => {
      if (!isRoot[j]) return ["–"];
      ri++;
      return [pickGap(rr.options, rr.answers[ri], rr.msg, { tag: "falsche Auswahl", code: rr.code ?? "k11.vz-wechsel", ...(rr.why ? { why: rr.why } : {}) })];
    })]);
  }
  return { content: { t: "table", head: [["x"], ...heads.map((h) => [h])], rows: rowsOut, rowHeads: true }, heads, signs, tests };
}

/** dieselbe Tabelle als Bild ohne Lücken (Tipp Stufe 2): Zellen „?“ */
export function emptyVz(roots: number[], rowLabels: string[], rootCols = true): Content {
  const { heads, isRoot } = vzHeads(roots, rootCols);
  return { t: "table", head: [["x"], ...heads.map((h) => [h])], rows: rowLabels.map((l) => [[l], ...heads.map((_, j): Inline[] => [isRoot[j] ? "0" : "?"])]), rowHeads: true };
}

/** Bereichstabelle: Spalten „Bereich | Verlauf“; Bereiche mit ≤ bzw. ≥ (Randpunkte gehören zu beiden Intervallen) */
export function bereichRows(roots: number[]): { text: string; x: number }[] {
  const out: { text: string; x: number }[] = [];
  roots.forEach((r, i) => {
    out.push({ text: i === 0 ? `x ≤ ${lab(r)}` : `${lab(roots[i - 1])} ≤ x ≤ ${lab(r)}`, x: testPoint(roots, i) });
  });
  out.push({ text: `x ≥ ${lab(roots[roots.length - 1])}`, x: testPoint(roots, roots.length) });
  return out;
}

// ---------------------------------------------------------------------------
// Ableiten: typische Fehler und Lösungsweg

type TM = NonNullable<TermGap["mistakes"]>;
/** typische falsche Terme beim Bilden der n-ten Ableitung von src (n = 1, 2, 3) */
export function derivMistakes(src: Poly, n = 1): TM {
  const out: TM = [];
  const s = trim(src);
  if (n === 1) {
    out.push({ term: pin(snap(trim(s.slice(1)))), message: "Der Exponent wird zum Faktor vor x – und der Exponent selbst wird um 1 kleiner.", tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: "Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor x geschrieben.", next: "Aus $x^{n}$ wird $n\\cdot x^{n-1}$.", row: 0 });
    out.push({ term: pin(snap(trim(s.map((c, i) => i * c)))), message: "Der Exponent muss um 1 kleiner werden: aus x³ wird x².", tag: "Exponent nicht gesenkt", code: "k11.ableitung-exponent", why: "Du hast den Faktor gebildet, den Exponenten aber stehen lassen.", row: 0 });
    if (s[0] !== 0) out.push({ term: pin(trim(derive(s).map((c, i) => (i === 0 ? c + s[0] : c)))), message: "Der Summand ohne x verschwindet beim Ableiten.", tag: "Konstante bleibt", code: "k11.ableitung-konstante", why: "Eine Zahl ohne x hat die Steigung 0; sie fällt beim Ableiten weg.", row: 0 });
  } else {
    out.push({ term: pin(derive(s, n - 1)), message: "Hier wird noch einmal abgeleitet: Leite das Ergebnis der vorigen Ableitung ab.", tag: "zu wenig abgeleitet", code: "k11.zweimal-abgeleitet", why: "Du hast den Term der vorigen Ableitung eingegeben.", row: 0 });
    out.push({ term: pin(derive(s, n + 1)), message: "Das ist schon eine Ableitung zu viel.", tag: "zu oft abgeleitet", code: "k11.zu-oft-abgeleitet", why: "Du hast einmal öfter abgeleitet als verlangt.", row: 0 });
    out.push({ term: pin(trim(derive(s, n - 1).slice(1))), message: "Der Exponent wird zum Faktor vor x – und der Exponent selbst wird um 1 kleiner.", tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: "Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor x geschrieben.", row: 0 });
  }
  return out.filter((m) => m.term.length > 0);
}

/** typische falsche Lösungen beim Lösen von f′(x) = 0 (bzw. f″(x) = 0): Nullstellen von f selbst, Vorzeichen der Lösung vertauscht */
export function rootMist(f: Poly, roots: number[], o: { name?: string; other?: Poly } = {}): NonNullable<SolutionSet["mistakes"]> {
  const out: NonNullable<SolutionSet["mistakes"]> = [];
  const name = o.name ?? "f′";
  const src = o.other ?? f;
  for (const x of uniqSorted(halfRoots(src))) {
    if (!roots.some((r) => Math.abs(r - x) < 1e-9)) out.push({ value: x, message: `Du hast ${o.other ? "eine andere Funktion" : "f"} gleich null gesetzt. Setze ${name} gleich null.`, why: `Das sind Nullstellen von ${o.other ? "einer anderen Funktion" : "f"}, nicht von ${name}.`, next: `Gesucht sind die Lösungen von ${name}(x) = 0.`, code: "k11.f-statt-fs" });
  }
  for (const r of roots) if (r !== 0 && !roots.includes(-r)) out.push({ value: -r, message: "Aus x − a = 0 folgt x = a: Prüfe das Vorzeichen.", why: "Du hast das Vorzeichen der Lösung vertauscht.", next: `Setze die Lösung in ${name} ein: Kommt 0 heraus?`, code: "k11.nullfaktor" });
  return out;
}

// ---------------------------------------------------------------------------
// Antwortsätze und Tabellen der Extrempunkte

export interface Stelle { x: number; y: number; kind: "H" | "T" | "S" }
/** Antwortsatz-Auswahl: richtig, Art vertauscht, x/y vertauscht, nur Stelle statt Punkt */
export function antwortSatz(rng: Rng, ext: Stelle[]): Extract<Content, { t: "choice" }> {
  const rel = ext.filter((e) => e.kind !== "S");
  const nameOf = (k: "H" | "T" | "S") => (k === "H" ? "Hochpunkt" : "Tiefpunkt");
  const sentence = (items: { k: "H" | "T" | "S"; x: number; y: number }[]) => `f hat ${items.map((e) => `den ${nameOf(e.k)} ${e.k}(${fmt(e.x)} | ${fmt(e.y)})`).join(" und ")}.`;
  const base = rel.map((e) => ({ k: e.kind, x: e.x, y: e.y }));
  const correct = sentence(base);
  const swapArt = sentence(base.map((e) => ({ ...e, k: e.k === "H" ? ("T" as const) : ("H" as const) })));
  const swapXY = sentence(base.map((e) => ({ ...e, x: e.y, y: e.x })));
  const stelleOnly = `f hat ${rel.map((e) => `${e.kind === "H" ? "einen Hochpunkt" : "einen Tiefpunkt"} bei x = ${fmt(e.x)}`).join(" und ")}.`;
  const mist: Record<string, string> = {
    [swapArt]: "Prüfe die Art noch einmal: f″ < 0 heißt Rechtskurve, also Hochpunkt; f″ > 0 heißt Tiefpunkt.",
    [swapXY]: "Zuerst kommt die x-Koordinate, dann die y-Koordinate.",
    [stelleOnly]: "Ein Punkt hat zwei Koordinaten. Hier fehlen die y-Werte.",
  };
  return choice(rng, correct, [swapArt, swapXY, stelleOnly].filter((w) => w !== correct), mist);
}

/** Tabelle mit festem Text links (Stelle) und beliebigen Zellen */
export function plainTable(head: string[], rows: Inline[][][], rowHeads = true): Content {
  return { t: "table", head: head.map((h) => [h]), rows, rowHeads };
}

export type { Mistake, Pt };
