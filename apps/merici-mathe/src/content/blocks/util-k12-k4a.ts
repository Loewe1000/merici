// Jahrgang 12/13 · Kapitel 4 Teil A (alle eA): Helfer für k12-k4a-abschnitt-modellfunktionen.ts (4.1, 4.2, Streifzug Splines).
// Siehe scratchpad q/DESIGN-KAP4.md. Erweiterungen NUR additiv.
//
// §1 Re-Exporte (Felder, Auswahl, Lösungsweg) und kleine Textbausteine
// §2 Abschnittsweise Funktionen: Teilstücke als Polynome, Bedingungen (≤ / <), Zeilen für die Anzeige, Naht-Art
// §3 Taylor-Fortsetzung (Rückwärts-Bau glatter Übergänge)
// §4 Trassen: Verbindungspolynome Grad 3/4/5 (exakt) und Kontexte

import type { Content, NumberGap, Rng } from "../types";
import { at, derive, mul, scale, add, trim, polyTex, polyInput, polyFn, type Poly } from "./util-k11-poly";
import { blk, byLevel, cl, N, pm as pmBase, tm as tmBase, T, Tc, choiceOf as choiceOfBase, selGap as selGapBase, fm, tx, txp, isInt, cap, type Opt } from "./util-k12-k2c";
import { mcq as mcqBase, mcqMulti as mcqMultiBase, distinctOptions } from "./util-k12-k2";
import { pick, randInt, retry, sample, shuffle, step, text, wl, coin, type Draft, type Coord } from "./util-k8-k4";
import { window2, coordOf, aligned, W, type Win } from "./util-k12-k3c";

export { blk, byLevel, cl, N, T, Tc, fm, tx, txp, isInt, cap, distinctOptions };
export { pick, randInt, retry, sample, shuffle, step, text, wl, coin, window2, coordOf, aligned, W };
export { polyTex, polyInput, polyFn, at, derive, mul, scale, add, trim };
export type { Opt, Draft, Coord, Win, Poly, Content, NumberGap, Rng };

/** Stichwort und Regel zu häufigen Fehlerarten – schlüsselneutral, ergänzt nur die Fehlerkarte */
function mistMeta(why?: string, message?: string): { tag?: string; rule?: string } {
  const t = `${why ?? ""} ${message ?? ""}`;
  if (/Vorzeichen/.test(t)) return { tag: "Vorzeichen", rule: "Achte auf das Vorzeichen: negative Zahlen in Klammern setzen und jeden Umformungsschritt prüfen." };
  if (/nur einmal abgeleitet|Ableitung fehlt|zu wenig gebildet|noch einmal ab|Leite die Ableitung|Leite f′ noch einmal|zweimal ab/i.test(t)) return { tag: "Ableitung fehlt", rule: "Wert, Steigung und Krümmung kommen von f, f′ und f″ – leite so oft ab, wie es die Größe verlangt." };
  if (/falschen Term|falsche[rn]? Bereich|anderen Bereich|Bereich des Terms|nicht in dessen Bereich|Bereich ihres Terms|Bereichs/.test(t)) return { tag: "falscher Bereich", rule: "Jedes Stück gilt nur in seinem Bedingungsbereich; die Grenze gehört zum Stück mit ≤ bzw. ≥." };
  if (/vertauscht|Vertausch/.test(t)) return { tag: "vertauscht", rule: "Prüfe, welche Größe zu welcher Achse, Stelle oder Größe gehört." };
  if (/Steigung/.test(t) && /Krümmung|zweite Ableitung/.test(t)) return { tag: "Ableitungsebene", rule: "f liefert Funktionswerte, f′ die Steigung, f″ die Krümmung." };
  if (/Minuten|Dezimalstellen|Uhrzeit/.test(t)) return { tag: "Minuten umrechnen", rule: "Zeiten: 60 min = 1 h – teile die Minuten durch 60." };
  if (/Grundwert/.test(t)) return { tag: "Grundwert", rule: "Vor dem Vergleichen zweier Messwerte zuerst den Grundwert abziehen." };
  if (/Kehrwert/.test(t)) return { tag: "Kehrwert", rule: "e^(−x) ist der Kehrwert von e^x; e^(−ln(m)) = 1/m." };
  if (/Reihenfolge/.test(t)) return { tag: "Reihenfolge", rule: "Die kleinere Stelle steht zuerst: x₁ < x₂." };
  return {};
}
/** Fehlerzahl mit Fehlerkarte (wie pm) plus Stichwort und Regel zu häufigen Fehlerarten */
export const pm = (value: number, message: string, why: string, next: string, row = 0, short?: string, code?: string): ReturnType<typeof pmBase> =>
  ({ ...pmBase(value, message, why, next, row, short, code), ...mistMeta(why, message) });
/** Fehler-Term mit Fehlerkarte (wie tm) plus Stichwort und Regel zu häufigen Fehlerarten */
export const tm = (term: string, message: string, why: string, next: string, row = 0, short?: string): ReturnType<typeof tmBase> =>
  ({ ...tmBase(term, message, why, next, row, short), ...mistMeta(why, message) });

type ChoiceContent = Extract<Content, { t: "choice" }>;
/** Fehlerkarten einer Auswahl um Stichwort/Regel ergänzen (schlüsselneutral) */
function enrichChoice(c: ChoiceContent): ChoiceContent {
  if (c.mistakes?.length) c.mistakes = c.mistakes.map((m) => ({ ...m, ...mistMeta(m.why, m.message) }));
  return c;
}
/** Auswahl wie choiceOf, Fehlerkarten zusätzlich mit Stichwort und Regel zu häufigen Fehlerarten */
export const choiceOf = (rng: Rng, right: string, wrong: Opt[], row = 0, shuffleOpts = true): ChoiceContent =>
  enrichChoice(choiceOfBase(rng, right, wrong, row, shuffleOpts));
/** Mehrfachauswahl wie mcq, Fehlerkarten zusätzlich mit Stichwort und Regel zu häufigen Fehlerarten */
export const mcq = (rng: Rng, right: string | Opt, wrongs: (string | Opt)[], count = 4): ChoiceContent =>
  enrichChoice(mcqBase(rng, right, wrongs, count));
/** Mehrfachauswahl wie mcqMulti, Fehlerkarten zusätzlich mit Stichwort und Regel zu häufigen Fehlerarten */
export const mcqMulti = (rng: Rng, rights: (string | Opt)[], wrongs: (string | Opt)[], count = 4, minRight = 1, maxRight = count - 1): ChoiceContent | null => {
  const c = mcqMultiBase(rng, rights, wrongs, count, minRight, maxRight);
  return c ? enrichChoice(c) : null;
};
/** Auswahllücke wie selGap, Fehlerkarten zusätzlich mit Warum, Stichwort und Regel zu häufigen Fehlerarten */
export const selGap = (options: string[], answer: number, msgs: Record<number, string> = {}): ReturnType<typeof selGapBase> => {
  const g = selGapBase(options, answer, msgs);
  if (g.mistakes?.length) g.mistakes = g.mistakes.map((m) => ({ ...m, ...(m.why ? {} : { why: m.message }), ...mistMeta(m.why ?? m.message, m.message) }));
  return g;
};

// ===========================================================================
// §1 Bausteine

/** Funktionsbuchstabe */
export const fname = (rng: Rng): string => pick(rng, ["f", "g", "h"]);
/** Zahl als TeX mit Dezimalkomma (Minus „-“) */
export const num$ = (v: number): string => tx(v);
/** Text mit Formeln: $…$ */
export const M$ = (tex: string): string => `$${tex}$`;
/** Zahl für Fließtext (Komma, Minus „−“) */
export const ft = (v: number): string => fm(v);
/** Zahl im Term-Feld-Text */
export const inp = (v: number): string => String(cl(v));
/** Zahl in Klammern, wenn negativ (TeX) */
export const tp = (v: number): string => (v < 0 ? `\\left(${tx(v)}\\right)` : tx(v));
/** Polynom als TeX mit Bruchkoeffizienten */
export const P = (p: Poly, v = "x"): string => polyTex(p, { v });
/** Polynom in Klammern bei mehreren Gliedern */
export const PP = (p: Poly, v = "x"): string => (trim(p).filter((c) => c !== 0).length > 1 ? `\\left(${P(p, v)}\\right)` : P(p, v));
/** Polynom als Term-Feld-Text */
export const PI = (p: Poly, v = "x"): string => polyInput(p, { v });
/** Wert von p an x, ohne Gleitkomma-Rest */
export const val = (p: Poly, x: number): number => cl(at(p, x), 9);
/** n-te Ableitung des Polynoms an x */
export const dval = (p: Poly, x: number, n: number): number => val(derive(p, n), x);
/** Koeffizienten auf Vielfache von 1/24 prüfen (Anzeige als Bruch möglich) */
export const nice = (p: Poly): boolean => p.every((c) => Math.abs(c * 24 - Math.round(c * 24)) < 1e-9);

/** Fehlerzahl nur, wenn sie von der Lösung abweicht */
export const differs = (a: number, b: number): boolean => Math.abs(a - b) > 1e-9;
/** Fehlerliste ohne Lösung und Doppelte */
export function mis(list: (ReturnType<typeof pm> | null)[], ans: number): ReturnType<typeof pm>[] {
  const seen = new Set<number>();
  return list.filter((m): m is ReturnType<typeof pm> => !!m && differs(m.value, ans) && !seen.has(m.value) && !!seen.add(m.value));
}

// ===========================================================================
// §2 Abschnittsweise Funktionen

/** Teilstück: Polynom p auf einem Intervall; Rand gehört (closedL/R) zum Stück oder nicht */
export interface Piece { p: Poly; lo: number | null; hi: number | null; loC: boolean; hiC: boolean }
export interface Pw { name: string; pieces: Piece[]; seams: number[] }

/**
 * Funktion aus Polynomen und Nahtstellen; own[j] = "L": die Nahtstelle j gehört zum linken Stück (≤ links, > rechts), sonst zum rechten.
 */
export function makePw(name: string, polys: Poly[], seams: number[], own: ("L" | "R")[]): Pw {
  const pieces = polys.map((p, i): Piece => ({
    p, lo: i === 0 ? null : seams[i - 1], hi: i === polys.length - 1 ? null : seams[i],
    loC: i > 0 && own[i - 1] === "R", hiC: i < polys.length - 1 && own[i] === "L",
  }));
  return { name, pieces, seams };
}
/** Bedingung des Stücks als TeX: x \le 2 · -1 < x < 2 · x \ge 2 */
export function condTex(pc: Piece): string {
  const n = (v: number) => tx(v);
  if (pc.lo === null) return `x${pc.hiC ? "\\le " : "<"}${n(pc.hi!)}`;
  if (pc.hi === null) return `x${pc.loC ? "\\ge " : ">"}${n(pc.lo)}`;
  return `${n(pc.lo)}${pc.loC ? "\\le " : "<"}x${pc.hiC ? "\\le " : "<"}${n(pc.hi)}`;
}
/** Bedingung als Text mit Unicode */
export function condText(pc: Piece): string {
  const n = (v: number) => ft(v);
  if (pc.lo === null) return `x ${pc.hiC ? "≤" : "<"} ${n(pc.hi!)}`;
  if (pc.hi === null) return `x ${pc.loC ? "≥" : ">"} ${n(pc.lo)}`;
  return `${n(pc.lo)} ${pc.loC ? "≤" : "<"} x ${pc.hiC ? "≤" : "<"} ${n(pc.hi)}`;
}
/** liegt x im Stück */
export function inPiece(pc: Piece, x: number): boolean {
  if (pc.lo !== null && (x < pc.lo - 1e-12 || (x <= pc.lo + 1e-12 && !pc.loC))) return false;
  if (pc.hi !== null && (x > pc.hi + 1e-12 || (x >= pc.hi - 1e-12 && !pc.hiC))) return false;
  return true;
}
/** Index des zuständigen Stücks */
export function pieceIndex(pw: Pw, x: number): number {
  const i = pw.pieces.findIndex((pc) => inPiece(pc, x));
  if (i < 0) throw new Error("pieceIndex: keine Zuständigkeit");
  return i;
}
export const pwAt = (pw: Pw, x: number): number => val(pw.pieces[pieceIndex(pw, x)].p, x);
/** Anzeige: eine Formel mit je einer Zeile je Stück */
export function pwTex(pw: Pw, fnTex = pw.name): string {
  const rows = pw.pieces.map((pc) => `${fnTex}(x)&=${P(pc.p)} &&\\text{für } ${condTex(pc)}`);
  return aligned(rows);
}
export const pwMath = (pw: Pw, fnTex = pw.name): Content => ({ t: "math", tex: pwTex(pw, fnTex), align: "left" });
/** coord.graphs-Einträge je Stück (domain), Fenster-Zeichnung */
export function pwGraphs(pw: Pw, lo: number, hi: number, label = true): NonNullable<Coord["graphs"]> {
  return pw.pieces.map((pc, i) => ({ fn: polyFn(pc.p.map((c) => cl(c, 6))), domain: [pc.lo ?? lo, pc.hi ?? hi] as [number, number], ...(label && i === pw.pieces.length - 1 ? { label: pw.name } : {}) }));
}

/** Naht-Art: höchste erfüllte Ordnung an x0 zwischen zwei Polynomen */
export type Seam = "sprung" | "knick" | "ruck" | "glatt";
export function seamKind(g: Poly, h: Poly, x0: number): Seam {
  if (differs(val(g, x0), val(h, x0))) return "sprung";
  if (differs(dval(g, x0, 1), dval(h, x0, 1))) return "knick";
  if (differs(dval(g, x0, 2), dval(h, x0, 2))) return "ruck";
  return "glatt";
}

// ===========================================================================
// §3 Taylor-Fortsetzung

/** Taylorpolynom von g bei x0 bis zur Ordnung r (r = 0 Wert, 1 Steigung, 2 Krümmung) als Polynom in x */
export function taylor(g: Poly, x0: number, r: number): Poly {
  let out: Poly = [0];
  let pw: Poly = [1];
  let fact = 1;
  for (let k = 0; k <= r; k++) {
    if (k > 0) fact *= k;
    out = add(out, scale(pw, dval(g, x0, k) / fact));
    pw = mul(pw, [-x0, 1]);
  }
  return trim(out);
}
/** h so, dass die ersten `order` Ableitungen (0..order−1) mit g bei x0 übereinstimmen und die nächste um d abweicht */
export function taylorJoin(g: Poly, x0: number, order: number, d: number): Poly {
  // gleiche Ableitungen 0..order−1: Taylorpolynom Ordnung order−1; Abweichung in Ordnung `order` um d
  const base = order === 0 ? [0] : taylor(g, x0, order - 1);
  const k = order;
  let fact = 1; for (let i = 2; i <= k; i++) fact *= i;
  let pw: Poly = [1]; for (let i = 0; i < k; i++) pw = mul(pw, [-x0, 1]);
  const own = dval(g, x0, k) + d;
  return trim(add(base, scale(pw, own / fact)));
}

// ===========================================================================
// §4 Trassen: Verbindung zwischen zwei Geraden (exakt, Brüche)

export type TrasseKind = "g1" | "g3" | "g4" | "g5";
export interface Trasse {
  kind: TrasseKind;
  /** Naht bei ±L */
  L: number;
  /** linke und rechte Gerade (Polynome Grad ≤ 1) */
  left: Poly; right: Poly;
  /** Verbindung k (Koeffizienten aufsteigend) */
  k: Poly;
  /** Zahl der Bedingungen an einer Naht */
  perSeam: number;
  /** Ansatz-Exponenten */
  exps: number[];
  /** Gleichungen an der rechten Naht: Koeffizienten der Ansatz-Unbekannten und rechte Seite */
  eqs: { cof: number[]; rhs: number; what: "k" | "k'" | "k''" }[];
}
/** Ansatzpolynom k(x) = Σ a_i x^e_i aus Koeffizienten */
export const polyFromExps = (cs: number[], exps: number[]): Poly => { const p: Poly = []; exps.forEach((e, i) => { p[e] = (p[e] ?? 0) + cs[i]; }); for (let i = 0; i < p.length; i++) p[i] = p[i] ?? 0; return trim(p); };

/**
 * trassePoly(kind, L, h, m): rechte Gerade y = m·x + n mit Wert hR = k(L); Punktsymmetrie (g3, g5, linke Gerade gespiegelt) bzw. Achsensymmetrie (g4).
 * g3: waagerecht (Steigung 0): k(L) = h, k′(L) = 0, k = a x³ + b x, a = −h/(2L³), b = 3h/(2L).
 * g4: Achsensymmetrie, Steigung m: k = a x⁴ + b x² + c, k(L) = h, k′(L) = m, k″(L) = 0.
 * g5: Punktsymmetrie, Steigung m: k = a x⁵ + b x³ + c x, k(L) = h, k′(L) = m, k″(L) = 0.
 */
export function trassePoly(kind: TrasseKind, L: number, h: number, m: number): Trasse | null {
  const L2 = L * L, L3 = L2 * L, L4 = L3 * L, L5 = L4 * L;
  if (kind === "g1") {
    const a = h / L3;
    return { kind, L, left: [-h], right: [h], k: polyFromExps([a], [3]), perSeam: 1, exps: [3], eqs: [{ cof: [L3], rhs: h, what: "k" }] };
  }
  if (kind === "g3") {
    const a = -h / (2 * L3), b = (3 * h) / (2 * L);
    const k = polyFromExps([a, b], [3, 1]);
    return { kind, L, left: [-h], right: [h], k, perSeam: 2, exps: [3, 1], eqs: [{ cof: [L3, L], rhs: h, what: "k" }, { cof: [3 * L2, 1], rhs: 0, what: "k'" }] };
  }
  if (kind === "g4") {
    // Gerade rechts: y = m x + n mit k(L) = mL + n = h
    // k″(L) = 12 a L² + 2 b = 0 → b = −6 a L²; k′(L) = 4 a L³ + 2 b L = m → 4aL³ − 12 a L³ = −8 a L³ = m → a = −m/(8L³)
    const a = -m / (8 * L3), b = -6 * a * L2;
    const c = h - a * L4 - b * L2;
    const k = polyFromExps([a, b, c], [4, 2, 0]);
    const n = h - m * L;
    return { kind, L, left: [n, -m], right: [n, m], k, perSeam: 3, exps: [4, 2, 0], eqs: [{ cof: [L4, L2, 1], rhs: h, what: "k" }, { cof: [4 * L3, 2 * L, 0], rhs: m, what: "k'" }, { cof: [12 * L2, 2, 0], rhs: 0, what: "k''" }] };
  }
  // g5: k″(L) = 20 a L³ + 6 b L = 0 → b = −10 a L²/3; k′(L) = 5 a L⁴ + 3 b L² + c = m
  const a = (3 * (h - m * L)) / (8 * L5), b = (-10 * a * L2) / 3;
  const c = m - 5 * a * L4 - 3 * b * L2;
  const k = polyFromExps([a, b, c], [5, 3, 1]);
  const n = h - m * L;
  return { kind, L, left: [-n, m], right: [n, m], k, perSeam: 3, exps: [5, 3, 1], eqs: [{ cof: [L5, L3, L], rhs: h, what: "k" }, { cof: [5 * L4, 3 * L2, 1], rhs: m, what: "k'" }, { cof: [20 * L3, 6 * L, 0], rhs: 0, what: "k''" }] };
}
/** Prüfung der Verbindung: Werte, Steigungen, Krümmungen an beiden Nähten */
export function trasseOk(tr: Trasse): boolean {
  const { k, L, left, right } = tr;
  const ok = (x: number, line: Poly, ord: number) => !differs(dval(k, x, ord), dval(line, x, ord));
  if (!ok(L, right, 0) || !ok(-L, left, 0)) return false;
  if (tr.kind === "g1") return true;
  if (!ok(L, right, 1) || !ok(-L, left, 1)) return false;
  if (tr.kind !== "g3" && (!ok(L, right, 2) || !ok(-L, left, 2))) return false;
  return true;
}
/** Anzeige: Gleichung zum Ansatz an der rechten Naht, z. B. 27a+3b=2 (Buchstaben a, b, c) */
export function eqText(cof: number[], rhs: number, letters: string[]): { tex: string; inp: string } {
  let tex = "", inpS = "";
  cof.forEach((c, i) => {
    if (c === 0) return;
    const a = Math.abs(c);
    const lead = tx(a) === "1" ? "" : tx(a);
    const sg = c < 0 ? "-" : tex ? "+" : "";
    tex += `${sg}${lead}${letters[i]}`;
    inpS += `${c < 0 ? "-" : inpS ? "+" : ""}${a === 1 ? "" : inp(a)}${letters[i]}`;
  });
  return { tex: `${tex}=${tx(rhs)}`, inp: `${inpS}=${inp(rhs)}` };
}

// ===========================================================================
// §5 Einsetzen (TeX) und Auswahl-/Lückenhelfer

/** p(x) mit eingesetzter Zahl, ohne Auswertung: x = −1, p = x²−1 → (-1)^{2}-1 (negative Zahlen in Klammern) */
export function substTex(p: Poly, x: number): string {
  const ts = trim(p).map((c, i) => [c, i] as [number, number]).filter(([c]) => c !== 0).reverse();
  if (!ts.length) return "0";
  const xs = x < 0 ? `\\left(${tx(x)}\\right)` : tx(x);
  return ts.map(([c, i], k) => {
    const a = Math.abs(c);
    const body = i === 0 ? "" : i === 1 ? xs : `${xs}^{${i}}`;
    const coef = a === 1 && body ? "" : tx(a);
    const mid = coef && body ? "\\cdot " : "";
    return (c < 0 ? "-" : k > 0 ? "+" : "") + coef + mid + body;
  }).join("");
}
/** Formel mit Lücken */
export const slotMath = (tex: string, slots: NonNullable<Extract<Content, { t: "math" }>["slots"]>): Content => ({ t: "math", tex, slots });
export const mathOnly = (tex: string, align?: "left" | "center"): Content => ({ t: "math", tex, ...(align ? { align } : {}) });
/** Plan: Zeilen aus Formeln zu einem Lösungsweg-Eintrag */
export const rowsTex = (rows: string[]): string => aligned(rows);
/** Anzahl Dezimalstellen sauber: ganze Zahl oder Dezimalkomma */
export const nz0 = (v: number): number => (Math.abs(v) < 1e-12 ? 0 : v);

/** lhs = p(x) eingesetzt = Wert; ohne doppelte Zeile, wenn das Einsetzen schon der Wert ist (konstantes Stück) */
export function evalChain(lhs: string, p: Poly, x: number): string {
  const sub = substTex(p, x), v = tx(val(p, x));
  return sub === v ? `${lhs}=${v}` : `${lhs}=${sub}=${v}`;
}

/** Produkt als TeX: Faktoren 1 entfallen, führendes −1 wird zum Minus, andere Negative in Klammern; Zahlen oder fertige TeX-Strings */
export function pr(...f: (number | string)[]): string {
  const items: string[] = [];
  let neg = false;
  f.forEach((x, i) => {
    if (typeof x === "number") {
      if (x === 1) return;
      if (x === -1 && i === 0) { neg = true; return; }
      items.push(i === 0 ? tx(x) : tp(x));
    } else items.push(x);
  });
  const body = items.length ? items.join("\\cdot ") : "1";
  return (neg ? "-" : "") + body;
}

/** Summand mit Vorzeichen für TeX: 0 entfällt, sonst „+3“ bzw. „-3“ */
export const sg = (v: number): string => (v === 0 ? "" : v < 0 ? tx(v) : `+${tx(v)}`);
