// Helfer für Klasse 8, Kapitel 3.6–3.10 (Ausklammern, zwei Klammern, binomische Formeln).
// Terme mit mehreren Variablen und Potenzen als Liste von Monomen (Koeffizient exakt als Bruch Q, Exponenten je Variable).
// Anzeige als TeX (für m`…` und $…$ in Texten), Antworten für Termlücken in Tipp-Schreibweise („3x^2y-1/4“).

import { texNum } from "@schule/luecken/src/content/math";
import type { Inline, MathContent, MistakeDetail, NumberGap, Rng, TermGap } from "../types";
import { gcd, isInt, mul, neg, places, pick, Q, randInt, shuffle, tg, val } from "./util-f7-k7";
import { add } from "./util-f7-k3b";

export { tg };

// ---------------------------------------------------------------------------
// Monome und Polynome

export interface Mn { c: Q; e: Record<string, number> }
export type P = Mn[];

const toQ = (c: number | Q): Q => (typeof c === "number" ? Q(Math.round(c * 10000), 10000) : c);

/** Monom aus Koeffizient und Variablenteil: mn(3, "ab2") = 3ab², mn(-1, "x") = −x, mn(5) = 5 */
export function mn(c: number | Q, spec = ""): Mn {
  const e: Record<string, number> = {};
  for (const [, v, k] of spec.matchAll(/([a-z])(\d*)/g)) e[v] = (e[v] ?? 0) + (k ? Number(k) : 1);
  return { c: toQ(c), e };
}

export const ekey = (e: Record<string, number>) => Object.keys(e).filter((k) => e[k]).sort().map((k) => k + e[k]).join("");
export const deg = (m: Mn) => Object.values(m.e).reduce((a, b) => a + b, 0);
export const isConst = (m: Mn) => deg(m) === 0;

/** gleichartige Glieder zusammenfassen (Reihenfolge des ersten Auftretens), Nullglieder weg */
export function norm(p: P): P {
  const out: Mn[] = [];
  for (const t of p) {
    const k = ekey(t.e);
    const same = out.find((o) => ekey(o.e) === k);
    if (same) same.c = add(same.c, t.c);
    else out.push({ c: t.c, e: { ...t.e } });
  }
  return out.filter((t) => t.c.n !== 0).map((t) => ({ c: t.c, e: Object.fromEntries(Object.entries(t.e).filter(([, k]) => k)) }));
}

export const mmul = (a: Mn, b: Mn): Mn => {
  const e: Record<string, number> = { ...a.e };
  for (const [v, k] of Object.entries(b.e)) e[v] = (e[v] ?? 0) + k;
  return { c: mul(a.c, b.c), e };
};
export const mneg = (a: Mn): Mn => ({ c: neg(a.c), e: { ...a.e } });
export const mscale = (a: Mn, k: number | Q): Mn => ({ c: mul(a.c, toQ(k)), e: { ...a.e } });
export const padd = (...ps: P[]): P => norm(ps.flat());
export const pneg = (p: P): P => p.map(mneg);
export const psub = (p: P, q: P): P => norm([...p, ...pneg(q)]);
/** alle Teilprodukte (jedes mit jedem, in Reihenfolge), NICHT zusammengefasst */
export const partials = (p: P, q: P): P => p.flatMap((a) => q.map((b) => mmul(a, b)));
export const pmul = (p: P, q: P): P => norm(partials(p, q));
export const psq = (p: P): P => pmul(p, p);
export const pscale = (p: P, k: number | Q): P => norm(p.map((t) => mscale(t, k)));

/** Ordnung für Ergebnisse: höherer Grad zuerst, dann nach Exponenten der Variablen in alphabetischer Reihenfolge */
export function sortP(p: P): P {
  // Variablen in der Reihenfolge des ersten Auftretens (im Glied alphabetisch) – (2t − s)(…) ergibt 2t² − 3st + s²
  const vars = [...new Set(p.flatMap((t) => Object.keys(t.e).filter((v) => t.e[v]).sort()))];
  return [...p].sort((a, b) => {
    if (deg(b) !== deg(a)) return deg(b) - deg(a);
    for (const v of vars) if ((b.e[v] ?? 0) !== (a.e[v] ?? 0)) return (b.e[v] ?? 0) - (a.e[v] ?? 0);
    return 0;
  });
}

/** Ergebnis: zusammengefasst und geordnet */
export const res = (p: P): P => sortP(norm(p));

export const samePoly = (p: P, q: P) => psub(p, q).length === 0;
export const varsOf = (...ps: P[]): string[] => [...new Set(ps.flat().flatMap((t) => Object.keys(t.e).filter((v) => t.e[v])))].sort();
export const maxExp = (...ps: P[]) => Math.max(0, ...ps.flat().flatMap((t) => Object.values(t.e)));

// ---------------------------------------------------------------------------
// Anzeige

export type Sty = "dec" | "frac";

/** Koeffizient (Betrag) als TeX */
function cTex(c: Q, sty: Sty): string {
  const a = Q(Math.abs(c.n), c.d);
  if (isInt(a)) return texNum(a.n);
  if (sty === "dec" && places(a) !== null) return texNum(val(a));
  return `\\frac{${a.n}}{${a.d}}`;
}

const varTex = (e: Record<string, number>) => Object.keys(e).filter((v) => e[v]).sort().map((v) => (e[v] === 1 ? v : `${v}^{${e[v]}}`)).join("");

/** Monom als TeX; first = am Anfang (Vorzeichen ohne Abstand) */
export function mTex(m: Mn, first = true, sty: Sty = "dec"): string {
  const v = varTex(m.e);
  const one = Math.abs(m.c.n) === 1 && m.c.d === 1;
  const body = v ? (one ? v : cTex(m.c, sty) + v) : cTex(m.c, sty);
  if (first) return (m.c.n < 0 ? "-" : "") + body;
  return (m.c.n < 0 ? " - " : " + ") + body;
}

/** Polynom als TeX in der gegebenen Reihenfolge (nicht zusammengefasst) */
export function pTex(p: P, sty: Sty = "dec"): string {
  const list = p.filter((t) => t.c.n !== 0);
  if (!list.length) return "0";
  return list.map((t, i) => mTex(t, i === 0, sty)).join("");
}

/** Monom in Klammern, falls negativ (für Produkte wie 2 · (−3x)) */
export const mTexP = (m: Mn, sty: Sty = "dec") => (m.c.n < 0 ? `(${mTex(m, true, sty)})` : mTex(m, true, sty));

/** Klammer um eine Summe (einzelnes nicht-negatives Monom ohne Klammer) */
export const parTex = (p: P, sty: Sty = "dec") => (p.length === 1 && p[0].c.n > 0 ? pTex(p, sty) : `(${pTex(p, sty)})`);

/** Tipp-Schreibweise für Termlücken */
export function pTip(p: P, sty: Sty = "dec"): string {
  let list = p.filter((t) => t.c.n !== 0);
  if (!list.length) return "0";
  // führendes negatives Nicht-Ganzzahl-Glied nach hinten (sonst liest die Formprüfung „−0.16k²“ als zwei Zahlen)
  if (list[0].c.n < 0 && !isInt(list[0].c)) {
    const k = list.findIndex((t) => t.c.n > 0);
    if (k > 0) list = [list[k], ...list.filter((_, i) => i !== k)];
  }
  return list.map((t, i) => {
    const a = Q(Math.abs(t.c.n), t.c.d);
    const sign = t.c.n < 0 ? "-" : i === 0 ? "" : "+";
    const v = Object.keys(t.e).filter((x) => t.e[x]).sort().map((x) => (t.e[x] === 1 ? x : `${x}^${t.e[x]}`)).join("");
    let n: string;
    if (isInt(a)) n = String(a.n);
    else if (sty === "dec" && places(a) !== null) n = String(val(a));
    else n = `${a.n}/${a.d}`;
    return sign + (v ? (n === "1" ? v : n + v) : n);
  }).join("");
}

/** Faktor · (Summe) in Tipp-Schreibweise */
export const prodTip = (f: Mn, inner: P) => {
  const ft = pTip([f]);
  return `${ft === "1" ? "" : ft === "-1" ? "-" : ft}(${pTip(inner)})`;
};
/** Faktor · (Summe) als TeX */
export const prodTex = (f: Mn, inner: P, sty: Sty = "dec") => {
  const ft = mTex(f, true, sty);
  return `${ft === "1" ? "" : ft === "-1" ? "-" : ft}(${pTex(inner, sty)})`;
};

// ---------------------------------------------------------------------------
// ggT und Ausklammern

export const gcdList = (list: number[]) => list.reduce((a, b) => gcd(a, b), 0);

/** größter gemeinsamer Faktor (ganzzahlige Koeffizienten): ggT der Koeffizienten, kleinste Exponenten gemeinsamer Variablen */
export function commonFactor(p: P): Mn {
  const g = gcdList(p.map((t) => Math.abs(t.c.n)));
  const e: Record<string, number> = {};
  for (const v of varsOf(p)) {
    const k = Math.min(...p.map((t) => t.e[v] ?? 0));
    if (k > 0) e[v] = k;
  }
  return { c: Q(g), e };
}

/** Summe durch ein Monom teilen (jedes Glied) */
export function pdivm(p: P, f: Mn): P {
  return p.map((t) => {
    const e: Record<string, number> = {};
    for (const v of new Set([...Object.keys(t.e), ...Object.keys(f.e)])) {
      const k = (t.e[v] ?? 0) - (f.e[v] ?? 0);
      if (k < 0) throw new Error("pdivm: nicht teilbar");
      if (k) e[v] = k;
    }
    return { c: Q(t.c.n * f.c.d, t.c.d * f.c.n), e };
  });
}

// ---------------------------------------------------------------------------
// Binomische Formeln

export type BinomType = 1 | 2 | 3;

/** Produktform als TeX: (a + b)², (a − b)², (a + b)(a − b) */
export function binomTex(type: BinomType, a: Mn, b: Mn, sty: Sty = "dec"): string {
  const A = mTex(a, true, sty);
  const B = mTex(b, true, sty);
  const minusB = b.c.n < 0 ? ` + ${mTex(mneg(b), true, sty)}` : ` - ${B}`;
  const plusB = b.c.n < 0 ? ` - ${mTex(mneg(b), true, sty)}` : ` + ${B}`;
  if (type === 1) return `(${A}${plusB})^2`;
  if (type === 2) return `(${A}${minusB})^2`;
  return `(${A}${plusB})(${A}${minusB})`;
}

export function binomTip(type: BinomType, a: Mn, b: Mn): string {
  const A = pTip([a]);
  const plus = pTip([a, b]);
  const minus = pTip([a, mneg(b)]);
  if (type === 1) return `(${plus})^2`;
  if (type === 2) return `(${minus})^2`;
  void A;
  return `(${plus})(${minus})`;
}

/** Ergebnis der Formel in der Reihenfolge a², ±2ab, b² (bzw. a² − b²) */
export function binomExpand(type: BinomType, a: Mn, b: Mn): P {
  const a2 = mmul(a, a), b2 = mmul(b, b), ab2 = mscale(mmul(a, b), 2);
  if (type === 1) return [a2, ab2, b2];
  if (type === 2) return [a2, mneg(ab2), b2];
  return [a2, mneg(b2)];
}

type TermMistake = { term: string; message: string } & MistakeDetail;

/**
 * Typische Fehler beim Ausmultiplizieren eines Binoms: Mittelglied fehlt, nicht verdoppelt, Faktor nicht mitquadriert,
 * Vorzeichen des letzten Glieds, andere binomische Formel. (tg entfernt Fehler-Terme, die gleichwertig zur Lösung sind.)
 */
export function binomMistakes(type: BinomType, a: Mn, b: Mn): TermMistake[] {
  const a2 = mmul(a, a), b2 = mmul(b, b), ab = mmul(a, b), ab2 = mscale(ab, 2);
  const sgn = type === 2 ? -1 : 1;
  const out: TermMistake[] = [];
  const naive = (m: Mn): Mn => ({ c: m.c, e: Object.fromEntries(Object.entries(m.e).map(([v, k]) => [v, 2 * k])) });
  // negatives Glied quadriert und negativ gelassen: (−3)² = −9
  if (a.c.n < 0) {
    const e = type === 3 ? [a2, mneg(b2)] : [a2, mscale(ab2, sgn), b2];
    out.push({ term: pTip([mneg(a2), ...e.slice(1)]), message: `Ein Quadrat ist nie negativ: $(${mTex(a)})^2$ ergibt ein Plus.`, code: "binom.quadrat-negativ", tag: "(−a)² negativ" });
  }
  if (type === 1 || type === 2) {
    out.push({ term: pTip([a2, b2]), message: "Das Mittelglied fehlt: (a ± b)² hat drei Glieder.", code: "binom.mittelglied-fehlt", tag: "Mittelglied fehlt", rule: type === 1 ? "(a + b)² = a² + 2ab + b²" : "(a − b)² = a² − 2ab + b²" });
    if (type === 2) out.push({ term: pTip([a2, mneg(b2)]), message: "Das Mittelglied fehlt – und b² wird addiert, nicht subtrahiert.", code: "binom.mittelglied-fehlt", tag: "Mittelglied fehlt", rule: "(a − b)² = a² − 2ab + b²" });
    out.push({ term: pTip([a2, mscale(ab, sgn), b2]), message: "Das Mittelglied ist 2 · a · b – vergiss die 2 nicht.", code: "binom.mittelglied-einfach", tag: "nicht verdoppelt" });
    out.push({ term: pTip([a2, mscale(ab2, -sgn), b2]), message: "Prüfe das Vorzeichen des Mittelglieds.", code: "binom.falsche-formel", tag: "andere binomische Formel", rule: type === 1 ? "(a + b)² = a² + 2ab + b²" : "(a − b)² = a² − 2ab + b²" });
    if (type === 2) out.push({ term: pTip([a2, mneg(ab2), mneg(b2)]), message: "b² ist ein Quadrat – es wird addiert.", code: "binom.vorzeichen", tag: "Vorzeichen von b²" });
    out.push({ term: pTip([a2, mscale(ab2, sgn), mneg(b2)]), message: "b² ist ein Quadrat – es wird addiert.", code: "binom.vorzeichen", tag: "Vorzeichen von b²" });
    // Faktor nicht mitquadriert: (3x)² → 3x²
    if (!(Math.abs(a.c.n) === 1 && a.c.d === 1) && !isConst(a)) out.push({ term: pTip([naive(a), mscale(ab2, sgn), b2]), message: "Quadriere auch die Zahl vor der Variablen: (3x)² = 9x².", code: "binom.faktor-quadrat", tag: "Faktor nicht quadriert" });
    if (!(Math.abs(b.c.n) === 1 && b.c.d === 1) && !isConst(b)) out.push({ term: pTip([a2, mscale(ab2, sgn), naive(b)]), message: "Quadriere auch die Zahl vor der Variablen: (3x)² = 9x².", code: "binom.faktor-quadrat", tag: "Faktor nicht quadriert" });
    if (isConst(b)) out.push({ term: pTip([a2, mscale(ab2, sgn), mscale(b, 2)]), message: "b² heißt b · b, nicht 2 · b.", code: "binom.quadrat-verdoppelt", tag: "b² = 2b?" });
    if (isConst(b)) out.push({ term: pTip([a2, mscale(ab2, sgn), b]), message: "Auch b wird quadriert: Das letzte Glied ist b · b.", code: "binom.nicht-quadriert", tag: "b nicht quadriert" });
    if (!isConst(a)) out.push({ term: pTip([mscale(a, 2), mscale(ab2, sgn), b2]), message: "a² heißt a · a, nicht 2 · a.", code: "binom.quadrat-verdoppelt", tag: "a² = 2a?" });
  } else {
    out.push({ term: pTip([a2, b2]), message: "Bei (a + b)(a − b) steht zwischen a² und b² ein Minus.", code: "binom.vorzeichen", tag: "Plus statt Minus", rule: "(a + b)(a − b) = a² − b²" });
    out.push({ term: pTip([a2, ab2, mneg(b2)]), message: "Die Mittelglieder heben sich auf: +ab und −ab ergeben 0.", code: "binom.falsche-formel", tag: "Mittelglied zu viel" });
    out.push({ term: pTip([a2, mneg(ab2), b2]), message: "Das ist die 2. binomische Formel. Hier steht aber (a + b)(a − b).", code: "binom.falsche-formel", tag: "andere binomische Formel" });
    out.push({ term: pTip([mneg(a2), b2]), message: "Achte auf die Reihenfolge: a² − b², also erstes Glied zum Quadrat minus zweites.", code: "binom.vorzeichen", tag: "vertauscht" });
    if (!(Math.abs(a.c.n) === 1 && a.c.d === 1) && !isConst(a)) out.push({ term: pTip([naive(a), mneg(b2)]), message: "Quadriere auch die Zahl vor der Variablen: (3x)² = 9x².", code: "binom.faktor-quadrat", tag: "Faktor nicht quadriert" });
    if (!(Math.abs(b.c.n) === 1 && b.c.d === 1) && !isConst(b)) out.push({ term: pTip([a2, mneg(naive(b))]), message: "Quadriere auch die Zahl vor der Variablen: (3x)² = 9x².", code: "binom.faktor-quadrat", tag: "Faktor nicht quadriert" });
    if (isConst(b)) out.push({ term: pTip([a2, mneg(b)]), message: "Auch das zweite Glied wird quadriert.", code: "binom.nicht-quadriert", tag: "nicht quadriert" });
  }
  return out;
}

/** typische Fehler beim Faktorisieren mit einer binomischen Formel */
export function factorMistakes(type: BinomType, a: Mn, b: Mn): TermMistake[] {
  const out: TermMistake[] = [];
  const b2 = mmul(b, b);
  if (type !== 3) {
    out.push({ term: binomTip(3, a, b), message: "Das ergäbe a² − b². Hier gibt es ein Mittelglied – welche Formel hat eins?", code: "binom.falsche-formel", tag: "andere binomische Formel" });
    out.push({ term: binomTip(type === 1 ? 2 : 1, a, b), message: "Schau auf das Vorzeichen des Mittelglieds: Plus → (a + b)², Minus → (a − b)².", code: "binom.falsche-formel", tag: "andere binomische Formel" });
    if (isConst(b) && b.c.d === 1) out.push({ term: binomTip(type, a, b2), message: "In der Klammer steht b, nicht b². Welche Zahl ergibt quadriert das letzte Glied?", code: "binom.wurzel", tag: "b² statt b" });
    out.push({ term: binomTip(type, a, mscale(b, 2)), message: "b ist nicht die Zahl aus dem Mittelglied: b² ist das letzte Glied, und das Mittelglied ist 2 · a · b.", code: "binom.mittelglied-als-b", tag: "Mittelglied als b" });
  } else {
    out.push({ term: binomTip(1, a, b), message: "(a + b)² hätte ein Mittelglied. Eine Differenz von Quadraten wird zu (a + b)(a − b).", code: "binom.falsche-formel", tag: "andere binomische Formel" });
    out.push({ term: binomTip(2, a, b), message: "(a − b)² hätte ein Mittelglied und +b². Eine Differenz von Quadraten wird zu (a + b)(a − b).", code: "binom.falsche-formel", tag: "andere binomische Formel" });
    if (isConst(b) && b.c.d === 1) out.push({ term: binomTip(3, a, b2), message: "In die Klammern gehört b, nicht b². Welche Zahl ergibt quadriert das zweite Glied?", code: "binom.wurzel", tag: "b² statt b" });
  }
  // Wurzel bei a nicht gezogen: (64 + y)(64 − y), (4t + 8)(4t − 8) statt (2t + 8)(2t − 8), Faktor weggelassen: (t + 8)(t − 8)
  const aSq: Mn = isConst(a) ? mmul(a, a) : { c: mul(a.c, a.c), e: a.e };
  const noCoef: Mn = { c: Q(1), e: a.e };
  if (isConst(a) || !(a.c.n === 1 && a.c.d === 1)) out.push({ term: binomTip(type, aSq, b), message: isConst(a) ? "In die Klammer gehört a, nicht a². Welche Zahl ergibt quadriert das erste Glied?" : `Auch vor der Variablen steht die Wurzel: ${pTip([mmul(a, a)]).replace("^2", "²")} = (${pTip([a])})².`, code: "binom.wurzel", tag: "a² statt a" });
  if (!isConst(a) && !(a.c.n === 1 && a.c.d === 1)) out.push({ term: binomTip(type, noCoef, b), message: "Die Zahl vor der Variablen fehlt in der Klammer. Welcher Term ergibt quadriert das erste Glied?", code: "binom.wurzel", tag: "Faktor vergessen" });
  return out;
}

// ---------------------------------------------------------------------------
// Lücken und Kleinkram

/** Zahlenlücke ohne Minus-Taste (Koeffizienten in Schemata sind positiv) */
export function nn(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer, ...extra };
  if (!Number.isInteger(answer)) gap.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((m) => Math.abs(m.value - answer) > 1e-9 && !seen.has(m.value) && Number.isFinite(m.value) && (seen.add(m.value), true));
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

/** Termlücke für ein Polynom (Tipp-Schreibweise, Variablen-Tasten, Potenz-Taste wenn nötig) */
export function tp(p: P, opts: Partial<Omit<TermGap, "gap" | "answer">> & { vars: string[] }, sty: Sty = "dec"): TermGap {
  const answer = pTip(p, sty);
  const frac = p.some((t) => !isInt(t.c) && places(t.c) === null);
  return tg(answer, { ...(frac ? { fraction: true } : {}), ...opts });
}

export const coin = (rng: Rng, p = 0.5) => rng() < p;
export const nz = (rng: Rng, lo: number, hi: number) => { let v = 0; while (v === 0) v = randInt(rng, lo, hi); return v; };
export { pick, randInt, shuffle };

/** zwei Variablen, verschieden */
export function twoVars(rng: Rng, pool: string[] = ["a", "b", "x", "y", "m", "n", "r", "s", "p", "q", "u", "v"]): [string, string] {
  const pairs: [string, string][] = [["a", "b"], ["x", "y"], ["m", "n"], ["r", "s"], ["p", "q"], ["u", "v"], ["c", "d"], ["s", "t"]];
  const ok = pairs.filter(([p, q]) => pool.includes(p) && pool.includes(q));
  const [p, q] = pick(rng, ok.length ? ok : pairs);
  return coin(rng, 0.25) ? [q, p] : [p, q];
}

/** Formel als Text-Inline: $…$ */
export const $ = (tex: string) => `$${tex}$`;

export type { Inline, MathContent };
