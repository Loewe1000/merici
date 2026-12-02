// Jahrgang 12/13 · Kapitel 3 (Integralrechnung), Agent A: Bilder und Streckenzüge (§3, §4) und Kontexte (§5 für 3.1/3.2).
// Von A, B und C genutzt – nur additiv erweitern, Signaturen nie ändern.
//
// §3 Flächen im Bild:  areasFor, stepsPoly, treppe, fitWin, windowForArea, niceStep
// §4 Streckenzüge:     Pw (Stützpunkte), pwAt, pwPieces, pwIntegral, pwAbs, pwScale, pwLine, pwA4, pwSteps, pieceRows, rateCoord
// §5 Kontexte:         RATE_CTX, pickCtx, utex, rateU, numU, axisLabels

import type { Content, Pt, Rng } from "../types";
import { fracOf, fxFn, rq, windowFor, type Fx } from "./util-k12-k2";
import { coin, pick, randInt, retry, sample, shuffle, t, tx } from "./util-k12-k2";

export { coin, pick, randInt, retry, sample, shuffle };

/** Tiefgestellte Ziffern: A₁, A₂ … */
const SUBD = "₀₁₂₃₄₅₆₇₈₉";
export const sub = (n: number): string => String(n).split("").map((d) => SUBD[Number(d)]).join("");
/** Teilflächen-Name „A₁“ (n ab 1) */
export const areaName = (n: number): string => "A" + sub(n);

// ===========================================================================
// §3 Flächen im Bild

export type Coord = Extract<Content, { t: "coord" }>;
export interface Win { xMin: number; xMax: number; yMin: number; yMax: number; xStep?: number; yStep?: number }

/** schöne Achsenschrittweite: höchstens maxDiv Kästchen auf der Spanne */
export function niceStep(span: number, maxDiv = 10): number {
  for (const s of [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000]) if (span / s <= maxDiv) return s;
  return 10000;
}

/**
 * Fenster aus Datenbereich: Grenzen sind Vielfache der Schrittweite (keine Gleitkomma-Achsenzahlen), die Daten liegen mindestens
 * 0,4 Kästchen vom Rand entfernt (keine Nullstelle/Integrationsgrenze auf dem Rand). kx/ky = feste Kästchengröße (sonst automatisch).
 */
export function fitWin(o: { x0: number; x1: number; y0: number; y1: number; kx?: number; ky?: number; maxDiv?: number }): Win {
  const x0 = Math.min(o.x0, 0), x1 = Math.max(o.x1, 0), y0 = Math.min(o.y0, 0), y1 = Math.max(o.y1, 0);
  const xs = o.kx ?? niceStep(x1 - x0, o.maxDiv ?? 10), ys = o.ky ?? niceStep(y1 - y0, o.maxDiv ?? 8);
  const snap = (v: number, s: number) => rq(Math.round(v / s) * s);
  let xMin = snap(Math.floor(x0 / xs) * xs, xs), xMax = snap(Math.ceil(x1 / xs) * xs, xs);
  let yMin = snap(Math.floor(y0 / ys) * ys, ys), yMax = snap(Math.ceil(y1 / ys) * ys, ys);
  if (x0 - xMin < 0.4 * xs) xMin = snap(xMin - xs, xs);
  if (xMax - x1 < 0.4 * xs) xMax = snap(xMax + xs, xs);
  if (y0 - yMin < 0.4 * ys) yMin = snap(yMin - ys, ys);
  if (yMax - y1 < 0.4 * ys) yMax = snap(yMax + ys, ys);
  const w: Win = { xMin, xMax, yMin, yMax };
  if (xs !== 1) w.xStep = xs;
  if (ys !== 1) w.yStep = ys;
  return w;
}

/** Fenster für Funktionsgraphen mit Flächen: Grenzen, Nullstellen und Punkte im Fenster, y-Grenzen Vielfache der Schrittweite */
export function windowForArea(o: { fns: ((x: number) => number)[]; from: number; to: number; roots?: number[]; points?: Pt[]; ys?: number[]; cap?: number; padX?: number }): Win {
  const roots = o.roots ?? [];
  const lo = Math.min(o.from, ...roots), hi = Math.max(o.to, ...roots);
  const pad = o.padX ?? 1;
  const w = windowFor({ xMin: Math.floor(lo - pad), xMax: Math.ceil(hi + pad), fns: o.fns, points: o.points, ys: o.ys, cap: o.cap ?? 40, minSpan: 4 });
  const edge = (v: number) => Math.abs(v - w.xMin) < 1e-9 || Math.abs(v - w.xMax) < 1e-9;
  const xs = w.xStep ?? 1;
  while ([o.from, o.to, ...roots].some(edge)) {
    if ([o.from, ...roots].some((v) => Math.abs(v - w.xMin) < 1e-9)) w.xMin = rq(w.xMin - xs);
    if ([o.to, ...roots].some((v) => Math.abs(v - w.xMax) < 1e-9)) w.xMax = rq(w.xMax + xs);
  }
  return w;
}

/** Eintrag für coord.areas (Fläche zwischen fn und der x-Achse bzw. g; Vorzeichenfarbe automatisch) */
export const areasFor = (fn: string | Fx, g: string | Fx | undefined, from: number, to: number, label?: string, sign: "auto" | "pos" | "neg" = "auto"): NonNullable<Coord["areas"]>[number] => ({
  fn: typeof fn === "string" ? fn : fxFn(fn), ...(g !== undefined ? { g: typeof g === "string" ? g : fxFn(g) } : {}), from, to, sign, ...(label ? { label } : {}),
});

type Poly = NonNullable<Coord["polygons"]>[number];

/** Rechtecke einer Treppe: unter (kleinster Wert im Teilintervall) · ober (größter) · links · rechts. crit = Stellen mit Extremum (für unter/ober) */
export function treppe(f: (x: number) => number, a: number, b: number, n: number, mode: "unter" | "ober" | "links" | "rechts", crit: number[] = []): { polys: Poly[]; heights: number[] } {
  const dx = (b - a) / n;
  const heights: number[] = [];
  const polys: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx, x1 = a + (i + 1) * dx;
    let h: number;
    if (mode === "links") h = f(x0);
    else if (mode === "rechts") h = f(x1);
    else {
      const xs = [x0, x1, ...crit.filter((c) => c > x0 + 1e-9 && c < x1 - 1e-9)];
      for (let k = 1; k < 24; k++) xs.push(x0 + ((x1 - x0) * k) / 24);
      const ys = xs.map(f);
      h = mode === "unter" ? Math.min(...ys) : Math.max(...ys);
    }
    heights.push(h);
    polys.push(mode === "ober" ? { points: [[x0, 0], [x0, h], [x1, h], [x1, 0]], fill: false, hatch: "accent", color: "accent" } : { points: [[x0, 0], [x0, h], [x1, h], [x1, 0]], fill: "accent", color: "accent" });
  }
  return { polys, heights };
}

// ===========================================================================
// §4 Stückweise lineare Graphen (Stützpunkte; gleiche x-Werte hintereinander = Sprung)

export type Pw = Pt[];

/** Wert an der Stelle x (an einem Sprung gilt der spätere Wert) */
export function pwAt(pw: Pw, x: number): number {
  let y = pw[0][1];
  for (let i = 0; i + 1 < pw.length; i++) {
    const [x0, y0] = pw[i], [x1, y1] = pw[i + 1];
    if (x1 > x0 && x >= x0 - 1e-12 && x <= x1 + 1e-12) { y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); if (x < x1 - 1e-12) return rq(y); }
    else if (x1 === x0 && Math.abs(x - x0) < 1e-12) y = y1;
  }
  return rq(y);
}

/** ein geradliniges Teilstück zwischen zwei Stellen (Rechteck, Dreieck oder Trapez); area mit Vorzeichen */
export interface Piece { x0: number; x1: number; y0: number; y1: number; area: number; kind: "rect" | "tri" | "trap"; pos: boolean }

/** Teilstücke über [a; b]: an Knicken, Sprüngen und Nullstellen geteilt (nur Stücke mit Breite > 0 und Fläche ≠ 0) */
export function pwPieces(pw: Pw, a = pw[0][0], b = pw[pw.length - 1][0]): Piece[] {
  const out: Piece[] = [];
  for (let i = 0; i + 1 < pw.length; i++) {
    let [x0, y0] = pw[i];
    let [x1, y1] = pw[i + 1];
    if (x1 <= x0) continue;
    const slope = (y1 - y0) / (x1 - x0);
    const yAt = (x: number) => y0 + slope * (x - x0);
    const lo = Math.max(a, x0), hi = Math.min(b, x1);
    if (hi <= lo + 1e-12) continue;
    const ya = yAt(lo), yb = yAt(hi);
    const push = (p0: number, p1: number, q0: number, q1: number) => {
      const area = rq(((q0 + q1) / 2) * (p1 - p0));
      if (Math.abs(area) < 1e-12) return;
      const kind: Piece["kind"] = Math.abs(Math.abs(q0) - Math.abs(q1)) < 1e-12 ? "rect" : Math.abs(q0) < 1e-12 || Math.abs(q1) < 1e-12 ? "tri" : "trap";
      out.push({ x0: rq(p0), x1: rq(p1), y0: rq(q0), y1: rq(q1), area, kind, pos: area > 0 });
    };
    if (ya * yb < -1e-12) {
      const xz = lo + ((hi - lo) * ya) / (ya - yb);
      push(lo, xz, ya, 0);
      push(xz, hi, 0, yb);
    } else push(lo, hi, ya, yb);
  }
  return out;
}
/** orientiertes Integral der Streckenzüge */
export const pwIntegral = (pw: Pw, a?: number, b?: number): number => rq(pwPieces(pw, a, b).reduce((s, p) => s + p.area, 0));
/** gesamter Flächeninhalt (Summe der Beträge) */
export const pwAbs = (pw: Pw, a?: number, b?: number): number => rq(pwPieces(pw, a, b).reduce((s, p) => s + Math.abs(p.area), 0));
/** alle Teilstück-Grenzen (auch Nullstellen) sind ganze oder halbe Zahlen? */
export const pwOnGrid = (pw: Pw, a?: number, b?: number, step = 1): boolean => pwPieces(pw, a, b).every((p) => [p.x0, p.x1].every((x) => Math.abs(x / step - Math.round(x / step)) < 1e-9));
/** Skalieren (Kästchengröße): x · kx, y · ky */
export const pwScale = (pw: Pw, kx: number, ky: number): Pw => pw.map(([x, y]) => [rq(x * kx), rq(y * ky)]);
export const pwMirror = (pw: Pw): Pw => pw.map(([x, y]) => [x, rq(-y)]);
/** Ausdehnung */
export const pwExtent = (pw: Pw) => ({ x0: Math.min(...pw.map((p) => p[0])), x1: Math.max(...pw.map((p) => p[0])), y0: Math.min(...pw.map((p) => p[1])), y1: Math.max(...pw.map((p) => p[1])) });

/** Polygone der Teilstücke (grün positiv, Koralle negativ + Schraffur); label = „A₁“, „A₂“ … */
export function stepsPoly(pieces: Piece[], o: { label?: boolean } = {}): Poly[] {
  return pieces.map((p, i): Poly => ({
    points: [[p.x0, 0], [p.x0, p.y0], [p.x1, p.y1], [p.x1, 0]],
    fill: p.pos ? "accent" : "coral",
    ...(p.pos ? {} : { hatch: "coral" as const }),
    color: p.pos ? "accent" : "coral",
    ...(o.label ? { label: areaName(i + 1) } : {}),
  }));
}

/** Linienzug für coord.lines */
export const pwLine = (pw: Pw, label?: string, extra: { dashed?: boolean; color?: "accent" | "coral" | "muted"; dots?: boolean } = {}): NonNullable<Coord["lines"]>[number] =>
  ({ points: pw.map(([x, y]) => [x, y] as Pt), ...(label ? { label } : {}), ...extra });

// ---- Familien (in Kästchen; jede Nullstelle und jeder Knick auf einem Gitterpunkt) ----

/** Treppenfunktion: n Stufen, Breiten 1…wMax, Höhen 1…hMax, benachbarte Höhen verschieden */
export function pwSteps(rng: Rng, n: number, wMax = 3, hMax = 5): Pw {
  const pw: Pw = [];
  let x = 0, last = 0;
  for (let i = 0; i < n; i++) {
    const w = randInt(rng, 1, wMax);
    let h = randInt(rng, 1, hMax);
    while (h === last) h = randInt(rng, 1, hMax);
    last = h;
    pw.push([x, h], [x + w, h]);
    x += w;
  }
  return pw;
}

export type A4Family = "dreieck-rechteck" | "rechteck-dreieck" | "trapez";
/**
 * Streckenzug mit GENAU vier Teilstücken und einem Vorzeichenwechsel auf einem Gitterpunkt.
 *  dreieck-rechteck: Dreieck + Rechteck + Dreieck (oben) + Dreieck (unten)
 *  rechteck-dreieck: Rechteck (oben) + Dreieck (oben) + Dreieck (unten) + Rechteck (unten)
 *  trapez:           Trapez + Dreieck (oben) + Dreieck (unten) + Rechteck (unten)
 * mirror = alles an der x-Achse gespiegelt (erst negativ, dann positiv).
 */
export function pwA4(rng: Rng, family: A4Family, mirror = false): Pw {
  const h = randInt(rng, 2, 3);
  const rho = pick(rng, [1, 1, 2]);
  const h2 = h * rho;
  const d = randInt(rng, 1, 2);
  const drop = (1 + rho) * d;
  let pw: Pw;
  if (family === "dreieck-rechteck") {
    const a = randInt(rng, 1, 3), b = a + randInt(rng, 1, 3);
    pw = [[0, 0], [a, h], [b, h], [b + drop, -h2]];
  } else if (family === "rechteck-dreieck") {
    const a = randInt(rng, 1, 3), c = a + drop, e = c + randInt(rng, 1, 3);
    pw = [[0, h], [a, h], [c, -h2], [e, -h2]];
  } else {
    const h1 = retry(() => { const v = randInt(rng, 1, 4); return v !== h ? v : null; });
    const a = randInt(rng, 1, 3), b = a + drop, c = b + randInt(rng, 1, 2);
    pw = [[0, h1], [a, h], [b, -h2], [c, -h2]];
  }
  return mirror ? pwMirror(pw) : pw;
}

// ---- Zeilen im Lösungsweg ----

/**
 * Rechenzeilen (aligned, ohne \begin) für ein Teilstück: Formel, dann mit Zahlen und Einheiten, Ergebnis mit Einheit.
 * unit = { x: Einheit der Breite (min), y: Einheit der Höhe als TeX (\tfrac{\text{l}}{\text{min}}), a: Einheit der Fläche als TeX (\text{l}) } oder null (ohne Einheiten).
 * kx, ky = Kästchengröße: das Stück liegt in Kästchen (p.x…, p.y…); die Anzeige rechnet in Achsenwerten (Kästchen · k).
 */
export interface UnitTex { x: string; y: string; a: string }
export function pieceRows(p: Piece, index: number, unit: UnitTex | null, k: { x: number; y: number } = { x: 1, y: 1 }): string[] {
  const g = rq((p.x1 - p.x0) * k.x);
  const h0 = rq(Math.abs(p.y0) * k.y), h1 = rq(Math.abs(p.y1) * k.y);
  const A = rq(Math.abs(p.area) * k.x * k.y);
  const sign = p.pos ? "" : "-";
  const gU = unit ? `${tx(g)}\\,${unit.x}` : tx(g);
  const hu = (v: number) => (unit ? `${tx(v)}\\,${unit.y}` : tx(v));
  const aU = unit ? `${tx(p.pos ? A : -A)}\\,${unit.a}` : tx(p.pos ? A : -A);
  const nm = `A_{${index}}`;
  if (p.kind === "rect") return [`${nm}&=${sign}g\\cdot h`, `&=${sign}${gU}\\cdot ${hu(h0)}=${aU}`];
  if (p.kind === "tri") {
    const h = Math.max(h0, h1);
    return [`${nm}&=${sign}\\frac{g\\cdot h}{2}`, `&=${sign}\\frac{${gU}\\cdot ${hu(h)}}{2}=${aU}`];
  }
  const sum = unit ? `\\left(${tx(h0)}+${tx(h1)}\\right)\\,${unit.y}` : `\\left(${tx(h0)}+${tx(h1)}\\right)`;
  return [`${nm}&=${sign}\\frac{h_{1}+h_{2}}{2}\\cdot g`, `&=${sign}\\frac{${sum}}{2}\\cdot ${gU}=${aU}`];
}

// ===========================================================================
// §5 Kontexte für Änderungsraten (Bestand, Rate, Einheiten)

export interface RateCtx {
  id: string;
  /** Einheit des Bestands („l“, „m³“) und der Zeit („min“) */
  u: string;
  tu: string;
  /** Rate nur positiv: Funktionsbuchstabe und Name; mit Vorzeichen: Buchstabe und Name */
  fnPos: string;
  fnSig: string;
  /** Bestand: Funktionsbuchstabe, Nomen im Nominativ MIT Artikel („das Wasservolumen im Tank“) */
  stockFn: string;
  stock: string;
  /** Größe der Fläche als weibliches Nomen ohne Artikel: „Wassermenge“ (für „Eine Wassermenge von 10 l“) */
  qty: string;
  /** Rate als weibliches Nomen ohne Artikel: „Zuflussrate“ */
  rateWord: string;
  /** Satz zur Situation, ohne Rate (positiv/negativ erklärt der Zusatz) */
  situation: string;
  /** Satz zur Rate (nur positiv) mit Buchstaben und Einheit */
  rateSentencePos: (fn: string) => string;
  /** Satz zur Rate (mit Vorzeichen) */
  rateSentenceSig: (fn: string) => string;
  /** Kästchengrößen (Zeit · Rate): Fläche je Kästchen immer ganzzahlig */
  cells: [number, number][];
  /** Einheit der Rate, wenn nicht Bestandseinheit/Zeiteinheit (z. B. „kW“ statt kWh/h) */
  ru?: string;
  /** Anfangsbestand min, max, Schritt; Ratenbetrag min, max (konstante Rate); Dauern */
  b0: [number, number, number];
  mag: [number, number];
  dur: number[];
}

export const RATE_CTX: RateCtx[] = [
  {
    id: "tank", u: "l", tu: "min", fnPos: "z", fnSig: "r", stockFn: "V", stock: "das Wasservolumen im Tank", qty: "Wassermenge", rateWord: "Zuflussrate",
    situation: "In einen Tank fließt Wasser hinein und aus ihm heraus.",
    rateSentencePos: (fn) => `Der Graph zeigt die Zuflussrate ${fn}(t) in l/min.`,
    rateSentenceSig: (fn) => `Der Graph zeigt die Änderungsrate ${fn}(t) des Wasservolumens in l/min (positiv: Zufluss, negativ: Abfluss).`,
    cells: [[1, 1], [1, 2], [2, 1], [1, 5], [2, 5], [1, 10]], b0: [40, 400, 10], mag: [2, 20], dur: [2, 3, 4, 5, 6, 8, 10],
  },
  {
    id: "becken", u: "m³", tu: "h", fnPos: "z", fnSig: "r", stockFn: "V", stock: "das Wasservolumen im Becken", qty: "Wassermenge", rateWord: "Zuflussrate",
    situation: "Ein Becken wird mit Wasser gefüllt und wieder geleert.",
    rateSentencePos: (fn) => `Der Graph zeigt die Zuflussrate ${fn}(t) in m³/h.`,
    rateSentenceSig: (fn) => `Der Graph zeigt die Änderungsrate ${fn}(t) des Wasservolumens in m³/h (positiv: Zufluss, negativ: Abfluss).`,
    cells: [[1, 1], [1, 2], [0.5, 2], [0.5, 4], [2, 1]], b0: [10, 80, 5], mag: [1, 8], dur: [2, 3, 4, 5, 6, 8],
  },
  {
    id: "halle", u: "Personen", tu: "h", fnPos: "b", fnSig: "r", stockFn: "N", stock: "die Zahl der Besucher in der Halle", qty: "Besucherzahl", rateWord: "Zustromrate",
    situation: "Eine Ausstellungshalle wird besucht.",
    rateSentencePos: (fn) => `Der Graph zeigt die Zustromrate ${fn}(t) in Personen pro Stunde.`,
    rateSentenceSig: (fn) => `Der Graph zeigt die Änderungsrate ${fn}(t) der Besucherzahl in Personen pro Stunde (positiv: mehr kommen, als gehen).`,
    cells: [[1, 10], [1, 20], [0.5, 20], [2, 10], [1, 50]], b0: [100, 400, 20], mag: [10, 60], dur: [2, 3, 4, 5, 6],
  },
  {
    id: "akku", u: "kWh", tu: "h", ru: "kW", fnPos: "p", fnSig: "r", stockFn: "E", stock: "die gespeicherte Energie", qty: "Energiemenge", rateWord: "Ladeleistung",
    situation: "Ein Batteriespeicher wird geladen und entladen.",
    rateSentencePos: (fn) => `Der Graph zeigt die Ladeleistung ${fn}(t) in kW.`,
    rateSentenceSig: (fn) => `Der Graph zeigt die Leistung ${fn}(t) in kW (positiv: laden, negativ: entladen).`,
    cells: [[1, 1], [1, 2], [0.5, 2], [0.5, 4], [2, 1], [1, 5]], b0: [5, 40, 5], mag: [1, 6], dur: [2, 3, 4, 5, 6, 8],
  },
  {
    id: "lager", u: "Stück", tu: "h", fnPos: "z", fnSig: "r", stockFn: "B", stock: "der Lagerbestand", qty: "Warenmenge", rateWord: "Eingangsrate",
    situation: "In einem Lager kommt Ware an und wird ausgeliefert.",
    rateSentencePos: (fn) => `Der Graph zeigt die Eingangsrate ${fn}(t) in Stück pro Stunde.`,
    rateSentenceSig: (fn) => `Der Graph zeigt die Änderungsrate ${fn}(t) des Lagerbestands in Stück pro Stunde (positiv: Wareneingang, negativ: Warenausgang).`,
    cells: [[1, 5], [1, 10], [2, 5], [0.5, 10], [1, 20]], b0: [50, 300, 10], mag: [5, 30], dur: [2, 3, 4, 5, 6, 8],
  },
];

export const pickCtx = (rng: Rng, ids?: string[]): RateCtx => pick(rng, ids ? RATE_CTX.filter((c) => ids.includes(c.id)) : RATE_CTX);

/** Einheit als TeX-Text: m³ → \text{m}^{3} */
export function utex(u: string): string {
  const m = u.match(/^(.*?)([²³])$/);
  return m ? `\\text{${m[1]}}^{${m[2] === "²" ? 2 : 3}}` : `\\text{${u}}`;
}
/** Einheit der Rate als TeX: \tfrac{\text{l}}{\text{min}} */
export const rateUtex = (u: string, tu: string): string => `\\tfrac{${utex(u)}}{${utex(tu)}}`;
/** Einheit der Rate des Kontexts als Text („l/min“, „kW“) und als TeX */
export const ruText = (c: Pick<RateCtx, "u" | "tu" | "ru">): string => c.ru ?? `${c.u}/${c.tu}`;
export const ruTex = (c: Pick<RateCtx, "u" | "tu" | "ru">): string => (c.ru ? utex(c.ru) : rateUtex(c.u, c.tu));
/** Einheiten für pieceRows */
export const unitsOf = (c: Pick<RateCtx, "u" | "tu" | "ru">): UnitTex => ({ x: utex(c.tu), y: ruTex(c), a: utex(c.u) });
/** Zahl mit Einheit als TeX */
export const numU = (v: number, u: string): string => `${tx(v)}\\,${utex(u)}`;
/** Zahl mit Rate-Einheit als TeX */
export const rateU = (v: number, c: Pick<RateCtx, "u" | "tu" | "ru">): string => `${tx(v)}\\,${ruTex(c)}`;
/** Zahl mit Zeit-Einheit als TeX */
export const timeU = (v: number, c: Pick<RateCtx, "tu">): string => `${tx(v)}\\,${utex(c.tu)}`;
/** Achsenbeschriftungen */
export const axisLabels = (c: RateCtx, fn: string): { xLabel: string; yLabel: string } => ({ xLabel: `t in ${c.tu}`, yLabel: `${fn}(t) in ${ruText(c)}` });

/**
 * Koordinatensystem für einen Streckenzug in Kästchen, angezeigt in Achsenwerten (Kästchen · k): Graph als Linienzug, Teilstücke
 * über [from; to] (Kästchen) als Polygone (grün/Koralle, Beschriftung A₁ …). extraPoints/extraLines nur Anzeige.
 */
export function rateCoord(pw: Pw, c: Pick<RateCtx, "u" | "tu" | "ru">, fn: string, k: { x: number; y: number }, o: { from?: number; to?: number; label?: boolean; fill?: boolean; xMaxCells?: number; extraY?: number[]; xLabel?: string; yLabel?: string; graphLabel?: string; auto?: boolean } = {}): Coord {
  const e = pwExtent(pw);
  const x1c = Math.max(e.x1, o.xMaxCells ?? 0);
  const win = fitWin({ x0: 0, x1: x1c * k.x, y0: Math.min(e.y0 * k.y, ...(o.extraY ?? [])), y1: Math.max(e.y1 * k.y, ...(o.extraY ?? [])), ...(o.auto ? {} : { kx: k.x, ky: k.y }) });
  const scaled = pwScale(pw, k.x, k.y);
  const pieces = pwPieces(pw, o.from, o.to).map((p) => ({ ...p, x0: rq(p.x0 * k.x), x1: rq(p.x1 * k.x), y0: rq(p.y0 * k.y), y1: rq(p.y1 * k.y) }));
  return {
    t: "coord", ...win, xLabel: o.xLabel ?? `t in ${c.tu}`, yLabel: o.yLabel ?? `${fn}(t) in ${ruText(c)}`,
    lines: [pwLine(scaled, o.graphLabel ?? fn)],
    ...(o.fill === false ? {} : { polygons: stepsPoly(pieces, { label: o.label ?? true }) }),
  };
}

/** aligned-Block aus Zeilen (Zeilen enthalten & und werden mit \\ getrennt) */
export const al = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
/** Summe mit Einheit in jedem Glied: „4\,\text{l}+12\,\text{l}-2\,\text{l}=14\,\text{l}“ (vals mit Vorzeichen; Ergebnis = Summe) */
export function sumTex(vals0: number[], unit: string): string {
  const vals = vals0.filter((v, i) => rq(v) !== 0 || i === 0).filter((v, i, a) => !(i === 0 && rq(v) === 0 && a.length > 1));
  if (!vals.length) return `0\\,${unit}`;
  if (vals.length === 1) return `${tx(vals[0])}\\,${unit}`;
  const parts = vals.map((v, i) => (i === 0 ? `${tx(v)}\\,${unit}` : v < 0 ? `-${tx(-v)}\\,${unit}` : `+${tx(v)}\\,${unit}`));
  return `${parts.join("")}=${tx(rq(vals.reduce((s, v) => s + v, 0)))}\\,${unit}`;
}

// ===========================================================================
// §6 Einsetzen in eine Stammfunktion (für Lösungswege mit Klammern bei negativen Werten)

/** Glied c·Körper als TeX-Stück mit Vorzeichen (c rational) */
function subPiece(c: number, body: string): { neg: boolean; tex: string } {
  const neg = rq(c) < 0;
  const a = Math.abs(rq(c));
  const fr = fracOf(a);
  if (fr) {
    const [n, d] = fr;
    const top = body ? (n === 1 ? body : `${n}\\cdot ${body}`) : String(n);
    return { neg, tex: `\\frac{${top}}{${d}}` };
  }
  if (!body) return { neg, tex: tx(a) };
  return { neg, tex: a === 1 ? body : `${tx(a)}\\cdot ${body}` };
}
/**
 * F(x₀) mit eingesetztem Wert als TeX, z. B. `\frac{\left(-2\right)^{3}}{3}-4\cdot \left(-2\right)`. x = TeX des Werts („-2“, „\pi“), neg = Wert negativ (Klammern).
 * Unterstützt Polynomglieder, c·x^n (n ganz, auch negativ), c·e^(kx), c·sin x, c·cos x (jeweils mit innerer Funktion kx).
 */
export function fxSubTex(F: Fx, x: string, neg = false): string {
  const X = neg ? `\\left(${x}\\right)` : x;
  const parts: { neg: boolean; tex: string }[] = [];
  for (const term of F) {
    if (term.u === "poly") {
      for (let j = term.m.length - 1; j >= 0; j--) { const a = term.m[j]; if (rq(a) !== 0) parts.push(subPiece(term.c * a, j === 0 ? "" : j === 1 ? X : `${X}^{${j}}`)); }
    } else if (term.u === "pow" && Number.isInteger(term.n)) {
      const c = rq(term.c);
      if (term.n < 0) {
        const fr = fracOf(Math.abs(c));
        const p = fr ? fr[0] : Math.abs(c), q = fr ? fr[1] : 1;
        const pw = term.n === -1 ? X : `${X}^{${-term.n}}`;
        parts.push({ neg: c < 0, tex: `\\frac{${p}}{${q === 1 ? "" : `${q}\\cdot `}${pw}}` });
      } else parts.push(subPiece(c, `${X}^{${term.n}}`));
    } else if (term.u === "exp") {
      const k = term.v[1] ?? 1;
      parts.push(subPiece(term.c, `\\mathrm{e}^{${rq(k) === 1 ? "" : `${tx(k)}\\cdot `}${X}}`));
    } else if (term.u === "sin" || term.u === "cos") {
      parts.push(subPiece(term.c, `\\${term.u}\\left(${X}\\right)`));
    }
  }
  if (!parts.length) return "0";
  return parts.map((p, i) => (p.neg ? "-" : i > 0 ? "+" : "") + p.tex).join("");
}

/** Zahl als Text mit Dezimalkomma (aus util-k12-k2) */
export { t as txt, tx as texNum };
