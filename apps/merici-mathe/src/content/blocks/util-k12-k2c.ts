// Jahrgang 12/13 · Kapitel 2 (Agent C: 2.7 e-Funktionen untersuchen, 2.9 logistisches Wachstum, 2.10 Differenzialgleichungen):
// gemeinsame Bausteine für k12-k2c-graphen-logistik-dgl.ts. Siehe scratchpad q/DESIGN-KAP2.md.
//
// ZAHLEN/TEXT: cl (Rundungsreste weg), tx (Zahl als TeX mit Dezimalkomma), fm (Text), N (Zahlfeld, Minus- und Komma-Taste immer),
//   T (Term-Feld mit exp/ln-Tasten in ALLEN Feldern), tm (Fehler-Term), cs (Auswahl mit Fehlerkarten je Option), pm (Fehler-Zahl).
// e-TERME: ep(p, k) = p(x)·e^(kx) mit Poly aus util-k11-poly (Koeffizienten aufsteigend), epD (Ableitung (p′ + k·p)·e^(kx)),
//   epTex/epInput/epFn (Formel, Term-Feld, coord.graphs), exTex/exInput (exakter Wert c·e^r), expTex/expInput (e^(kx)).
// GRAPHENFENSTER: fitWin(f, xLo, xHi, pts, opts) → Fenster, das alle Punkte/Linien enthält (oder null), winCoord(win, graphs, extra).
// WACHSTUM: logistisches Modell Logi { S, a, k } (S/(1 + a·e^(−kx))), logiVal/logiD/logiTex/logiInput/logiFn, dglTex (Karten),
//   Kontext-Pools für Sachaufgaben (kleine Sätze statt Artikel-Bausteinen, damit Genus und Kasus immer stimmen).
// Gemeinsame Regeln: alle Zahlen exakt (Brüche/endliche Dezimalzahlen), kein Gleitkomma-Rest, keine Lösung in Tipps.

import { texNum } from "@schule/luecken/src/content/math";
import { equivalentTerms, parseTerm } from "@schule/luecken/src/content/term";
import type { Content, Mistake, MistakeDetail, NumberGap, Rng, SelectGap, TermGap } from "../types";
import { polyFn, polyInput, polyTex, trim, add as padd, scale as pscale, derive as pderive, at as pat, type Poly } from "./util-k11-poly";
import { fmt, mk, pick, randInt, retry, sample, shuffle, step, text, wl, coin, type Coord, type Draft } from "./util-k8-k4";
import { ALL, blk as blkBase, byLevel, distinctN } from "./util-k9-k1";
import { num as numBase } from "./util-k9-k1";

export { ALL, byLevel, distinctN, coin, fmt, mk, pick, randInt, retry, sample, shuffle, step, text, wl, polyTex, polyInput, polyFn, trim };
export type { Coord, Draft, Poly };
export { mis, misSel } from "./util-k11-k3b";

// ---------------------------------------------------------------------------
// Aufräumen: Dezimalpunkt → Komma und ASCII-Minus → „−“ in allen Anzeigetexten (nie in answer/term/fn), Dezimalpunkt in TeX → {,}

const TEXT_KEYS = new Set(["instruction", "hint", "explanation", "text", "message", "why", "next", "short", "rule", "title", "direction", "label"]);
const fixPlain = (t: string) => t.replace(/\)\/1(?![\d,.])/g, ")").replace(/(\d)\.(?=\d)/g, "$1,").replace(/(^|[\s(=:;])-(?=\d)/g, "$1−");
/** e^(…) im Fließtext als Formel setzen */
const texInner = (t: string) => t.replace(/−/g, "-").replace(/(\d),(\d)/g, "$1{,}$2").replace(/·/g, "\\cdot ");
const eFormula = (seg: string) => seg.replace(/e\^\(([^()$]*)\)/g, (_m, inner: string) => `$e^{${texInner(inner)}}$`);
/** nur außerhalb von $…$ */
const fixText = (t: string, formulas = true) => t.split(/(\$[^$]*\$)/).map((seg, i) => (i % 2 === 1 ? seg.replace(/(\d)\.(\d)/g, "$1{,}$2") : (formulas ? eFormula(fixPlain(seg)) : fixPlain(seg)))).join("");
/** Faktor 1 und „/1“ in TeX entfernen */
function fixTexOne(t: string): string {
  return t.replace(/(\d)\.(\d)/g, "$1{,}$2")
    .replace(/(^|[=+(\s-]|\\cdot ?|\\left\()1\\,(?=e\^|\\ln)/g, "$1")
    .replace(/\\cdot 1\\cdot /g, "\\cdot ")
    .replace(/\\frac\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\{1\}/g, "$1")
    .replace(/(^|[=+(\s-])1\\ln(?=[ (])/g, "$1\\ln")
    .replace(/\\frac\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\{1\\,\\text\{([^{}]*)\}\}/g, "\\frac{$1}{\\text{$2}}")
    .replace(/\\Longleftrightarrow/g, "\\text{wird gelöst von}");
}
function clean(node: unknown, key = ""): unknown {
  if (typeof node === "string") {
    if (key === "tex" || key === "math") return fixTexOne(node);
    if (key === "instruction" || key === "title") return fixText(node, false);
    if (TEXT_KEYS.has(key) || key === "") return fixText(node);
    if (key === "options" || key === "left" || key === "right" || key === "items" || key === "calc" || key === "parts") return fixText(node);
    return node;
  }
  if (Array.isArray(node)) return node.map((x) => clean(x, key));
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(o)) {
      if (k === "answer" || k === "term" || k === "equation" || k === "interval" || k === "fn" || k === "kind" || k === "gap" || k === "t") { out[k] = v; continue; }
      out[k] = clean(v, k);
    }
    return out;
  }
  return node;
}
/** Entwurf aufräumen (siehe oben) */
export const cleanDraft = (d: Draft): Draft => {
  const out = clean(d) as Draft;
  // row der Fehlerkarten liegt immer innerhalb des Lösungswegs
  const clamp = (node: unknown, max: number) => {
    if (Array.isArray(node)) node.forEach((x) => clamp(x, max));
    else if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      if (typeof o.row === "number") o.row = Math.max(0, Math.min(o.row, max));
      for (const v of Object.values(o)) clamp(v, max);
    }
  };
  out.steps.forEach((st) => clamp(st.content, Math.max(0, (st.worked?.length ?? 1) - 1)));
  return out;
};
/** BlockDef wie blk (gleiche Tasten), zusätzlich mit cleanDraft */
export function blk(id: string, gen: Parameters<typeof blkBase>[1], levels: Parameters<typeof blkBase>[2] = ALL) {
  const def = blkBase(id, gen, levels);
  const g = def.generate;
  def.generate = (level, rng) => cleanDraft(g(level, rng));
  return def;
}

// ---------------------------------------------------------------------------
// Zahlen und Texte

export const cl = (x: number, d = 9) => Number(x.toFixed(d)) + 0;
/** Zahl als TeX (Dezimalkomma, Minus als „-“) */
export const tx = (x: number) => texNum(cl(x));
/** Zahl als Text (Dezimalkomma, Minus „−“) */
export const fm = (x: number) => fmt(cl(x));
/** Klammer um negative Zahlen (TeX) */
export const txp = (x: number) => (x < 0 ? `\\left(${tx(x)}\\right)` : tx(x));
export const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
export const sgnOf = (v: number): -1 | 0 | 1 => (Math.abs(v) < 1e-12 ? 0 : v > 0 ? 1 : -1);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Zahlfeld: Minus- und Komma-Taste immer (die Tastenbelegung verrät nie das Vorzeichen oder „ganz“) */
export function N(answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  const gap = numBase(answer, { mistakes, ...extra });
  gap.signed = true;
  gap.decimal = true;
  return gap;
}

/** Zahlfeld mit Toleranz (Ablesen): Fehlerwerte innerhalb der Toleranz entfallen, Antwort auf zwei Stellen gerundet */
export function NT(answer: number, tolerance: number, mistakes: Mistake[] = []): NumberGap {
  const a = cl(answer, 2);
  return N(a, mistakes.filter((x) => Math.abs(x.value - a) > tolerance * 1.3 + 1e-9), { tolerance });
}

/** Fehlerzahl mit Fehlerkarte: message am Feld; why/short/next werden nur gesetzt, wenn sie geliefert werden (kein Wiederholen von message) */
export const pm = (value: number, message: string, why?: string, next?: string, row = 0, short?: string, code?: string): Mistake =>
  mk(value, message, why, code, { ...(next ? { next } : {}), row, ...(short ? { short } : {}) });

type TermMistake = { term: string; message: string; remark?: boolean } & MistakeDetail;
/** Fehler-Term (gleichwertig zur Lösung fällt später weg) */
export const tm = (term: string, message: string, why: string, next: string, row = 0, short?: string): TermMistake =>
  ({ term, message, why, next, row, ...(short ? { short } : {}) });

/** Term-Feld mit Tasten e^ und ln in jedem Feld (Regel: gleiche Tasten, damit die Tasten nichts verraten); Fehlerterme gleichwertig zur Lösung fallen weg */
export function T(answer: string, mistakes: TermMistake[] = [], extra: Partial<TermGap> = {}): TermGap {
  const opts = { exp: true, ln: true };
  const gap: TermGap = { gap: "term", answer, vars: ["x"], exp: true, ln: true, fraction: true, ...extra };
  if (mistakes.length) {
    const sol = parseTerm(answer, opts);
    const seen: ReturnType<typeof parseTerm>[] = [];
    const keep = mistakes.filter((m) => {
      const t = parseTerm(m.term, opts);
      if (!t.ok || !sol.ok || equivalentTerms(t.node, sol.node)) return false;
      if (seen.some((s) => s.ok && equivalentTerms(s.node, t.node))) return false;
      seen.push(t);
      return true;
    });
    if (keep.length) gap.mistakes = keep;
  }
  return gap;
}
/** exakter Wert ohne Variable (ln(3)/2, 1/e …): Dezimalnäherung zählt nicht */
export const Tc = (answer: string, mistakes: TermMistake[] = [], extra: Partial<TermGap> = {}): TermGap => T(answer, mistakes, { exact: true, ...extra });

/** Auswahl in Reihenfolge der Optionen, jede falsche Option mit eigener Fehlerkarte (message/why/next/short) */
export interface Opt { text: string; message?: string; why?: string; next?: string; short?: string }
export function choiceOf(rng: Rng, right: string, wrong: Opt[], row = 0, shuffleOpts = true): Extract<Content, { t: "choice" }> {
  const all = [{ text: right } as Opt, ...wrong.filter((w, i) => w.text !== right && wrong.findIndex((x) => x.text === w.text) === i)];
  const opts = shuffleOpts ? shuffle(rng, all) : all;
  const answer = opts.findIndex((o) => o.text === right);
  const mistakes = opts.map((o, i) => (i !== answer && o.message ? { option: i, message: o.message, ...(o.why ? { why: o.why } : {}), ...(o.next ? { next: o.next } : {}), row, ...(o.short ? { short: o.short } : {}) } : null)).filter((m): m is NonNullable<typeof m> => !!m);
  return { t: "choice", options: opts.map((o) => o.text), answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}

/** Auswahl-Lücke im Text/Formel (feste Reihenfolge) */
export function selGap(options: string[], answer: number, msgs: Record<number, string> = {}): SelectGap {
  const mistakes = Object.entries(msgs).map(([k, message]) => ({ option: Number(k), message })).filter((x) => x.option !== answer);
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// e-Terme: p(x) · e^(k·x)

/** e^(kx) als TeX: e^{x}, e^{-x}, e^{0{,}5x}, e^{-2x} */
export const expTex = (k: number): string => `e^{${k === 1 ? "" : k === -1 ? "-" : tx(k)}x}`;
/** e^(kx) als Term-Feld-Text */
export const expInput = (k: number): string => `e^(${k === 1 ? "" : k === -1 ? "-" : String(cl(k))}x)`;
/** e^(kx) als coord-Vorschrift */
export const expFn = (k: number): string => `exp(${cl(k)}*x)`;

export interface EP { p: Poly; k: number }
export const ep = (p: Poly, k: number): EP => ({ p: trim(p), k });
/** (p′ + k·p) · e^(kx) */
export const epD = (f: EP, n = 1): EP => { let g = f; for (let i = 0; i < n; i++) g = ep(padd(pderive(g.p), pscale(g.p, g.k)), g.k); return g; };
export const epAt = (f: EP, x: number) => pat(f.p, x) * Math.exp(f.k * x);
const nTerms = (p: Poly) => trim(p).filter((c) => c !== 0).length;
/** TeX: p(x)·e^{kx}; Klammern nur bei mehreren Gliedern */
export function epTex(f: EP): string {
  const p = trim(f.p);
  if (p.length === 1 && p[0] === 1) return expTex(f.k);
  if (p.length === 1 && p[0] === -1) return `-${expTex(f.k)}`;
  const head = nTerms(p) > 1 ? `\\left(${polyTex(p, { frac: false })}\\right)` : polyTex(p, { frac: false });
  return `${head}\\,${expTex(f.k)}`;
}
/** Term-Feld-Text */
export function epInput(f: EP): string {
  const p = trim(f.p);
  if (p.length === 1 && p[0] === 1) return expInput(f.k);
  if (p.length === 1 && p[0] === -1) return `-${expInput(f.k)}`;
  const head = nTerms(p) > 1 ? `(${polyInput(p, { frac: false })})` : polyInput(p, { frac: false });
  return `${head}${expInput(f.k)}`;
}
export const epFn = (f: EP): string => `(${polyFn(f.p)})*exp(${cl(f.k)}*x)`;
/** exakter Wert c·e^r (c, r rational mit endlicher Dezimaldarstellung) als TeX */
export function exTex(c: number, r: number): string {
  if (r === 0) return tx(c);
  if (r === 1) return c === 1 ? "e" : c === -1 ? "-e" : `${tx(c)}e`;
  if (r < 0 && isInt(r)) { const d = r === -1 ? "e" : `e^{${-r}}`; return c === 1 ? `\\frac{1}{${d}}` : c === -1 ? `-\\frac{1}{${d}}` : `${c < 0 ? "-" : ""}\\frac{${tx(Math.abs(c))}}{${d}}`; }
  const e = `e^{${tx(r)}}`;
  return c === 1 ? e : c === -1 ? `-${e}` : `${tx(c)}${e}`;
}
/** dasselbe als Term-Feld-Text */
export function exInput(c: number, r: number): string {
  if (r === 0) return String(cl(c));
  if (r < 0 && isInt(r)) { const d = r === -1 ? "e" : `e^${-r}`; return `${cl(c)}/${d}`; }
  const e = `e^(${cl(r)})`;
  return c === 1 ? e : c === -1 ? `-${e}` : `${cl(c)}${e}`;
}
export const exVal = (c: number, r: number) => c * Math.exp(r);

// ---------------------------------------------------------------------------
// Graphenfenster

export interface Win { xMin: number; xMax: number; yMin: number; yMax: number; xStep: number; yStep: number; xLabelEvery: number; yLabelEvery: number }
const STEPS = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
/**
 * Fenster: x von xLo bis xHi (ganz), y so, dass f über [xLo, xHi], alle Punkte (pts) und waagerechte Linien (ys) mit Rand hineinpassen
 * (und 0). Liefert null, wenn der y-Bereich mehr als `maxSpan` × der Spanne der Punkte umfasst (dann schneidet das Fenster den Graphen sinnlos ab).
 */
export function fitWin(fns: ((x: number) => number)[], xLo: number, xHi: number, pts: [number, number][] = [], ys: number[] = [], o: { maxSpan?: number; keepZero?: boolean; yCap?: number } = {}): Win | null {
  let lo = Infinity, hi = -Infinity;
  const take = (v: number) => { if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
  const cap = o.yCap ?? Infinity;
  for (let i = 0; i <= 240; i++) { const x = xLo + ((xHi - xLo) * i) / 240; for (const f of fns) { const v = f(x); if (Math.abs(v) <= cap) take(v); } }
  for (const [, y] of pts) take(y);
  for (const y of ys) take(y);
  if (o.keepZero !== false) take(0);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  for (const [x] of pts) if (x < xLo || x > xHi) return null;
  const span = Math.max(hi - lo, 1e-6);
  if (span > (o.maxSpan ?? 1e9)) return null;
  const pad = span * 0.1;
  let yStep = STEPS.find((s) => span + 2 * pad <= s * 12) ?? 1000;
  const yMin = Math.floor((lo - pad) / yStep) * yStep, yMax = Math.ceil((hi + pad) / yStep) * yStep;
  while ((yMax - yMin) / yStep > 14) yStep = STEPS[STEPS.indexOf(yStep) + 1] ?? yStep * 2;
  const xs = xHi - xLo;
  const xStep = xs <= 14 ? 1 : 2;
  return { xMin: xLo, xMax: xHi, yMin: Math.floor(yMin / yStep) * yStep, yMax: Math.ceil(yMax / yStep) * yStep, xStep, yStep, xLabelEvery: xStep, yLabelEvery: yStep };
}
/** liegt der Punkt im Fenster (mit Abstand zum Rand) */
export const inWin = (w: Win, x: number, y: number, m = 0.05) => x >= w.xMin + (w.xMax - w.xMin) * m * 0.2 && x <= w.xMax - (w.xMax - w.xMin) * m * 0.2 && y >= w.yMin + (w.yMax - w.yMin) * m && y <= w.yMax - (w.yMax - w.yMin) * m;
export function winCoord(w: Win, graphs: NonNullable<Coord["graphs"]>, extra: Partial<Coord> = {}): Coord {
  return { t: "coord", xMin: w.xMin, xMax: w.xMax, yMin: w.yMin, yMax: w.yMax, xStep: w.xStep, yStep: w.yStep, xLabelEvery: w.xLabelEvery, yLabelEvery: w.yLabelEvery, graphs, ...extra };
}

// ---------------------------------------------------------------------------
// Logistisches Wachstum: f(x) = S / (1 + a·e^(−k x))

export interface Logi { S: number; a: number; k: number }
export const logiVal = (m: Logi, x: number) => m.S / (1 + m.a * Math.exp(-m.k * x));
/** f′(x) = S·a·k·e^(−kx) / (1 + a·e^(−kx))² */
export const logiD = (m: Logi, x: number) => { const e = Math.exp(-m.k * x); return (m.S * m.a * m.k * e) / (1 + m.a * e) ** 2; };
/** Wendestelle ln(a)/k */
export const logiW = (m: Logi) => Math.log(m.a) / m.k;
/** TeX des Bruchs; name = Funktionsbuchstabe, v = Variable */
export function logiTex(m: Logi, name = "f", v = "x"): string {
  return `${name}(${v})=\\frac{${tx(m.S)}}{1+${m.a === 1 ? "" : tx(m.a)}e^{-${m.k === 1 ? "" : tx(m.k)}${v}}}`;
}
export function logiRhs(m: Logi, v = "x"): string {
  return `\\frac{${tx(m.S)}}{1+${m.a === 1 ? "" : tx(m.a)}e^{-${m.k === 1 ? "" : tx(m.k)}${v}}}`;
}
export const logiFn = (m: Logi): string => `${cl(m.S)}/(1+${cl(m.a)}*exp(-${cl(m.k)}*x))`;
/** f′ als TeX-Formel (wird in Aufgaben vorgegeben) */
export function logiDTex(m: Logi, name = "f", v = "x"): string {
  const e = `e^{-${m.k === 1 ? "" : tx(m.k)}${v}}`;
  const c = cl(m.S * m.a * m.k);
  return `${name}'(${v})=\\frac{${tx(c)}\\,${e}}{\\left(1+${m.a === 1 ? "" : tx(m.a)}${e}\\right)^{2}}`;
}

/** Differenzialgleichung als TeX: Art "exp" f′ = k·f, "lim" f′ = k·(S − f), "log" f′ = r·f·(S − f) */
export type DglKind = "exp" | "lim" | "log";
export interface Dgl { kind: DglKind; k: number; S?: number }
export function dglTex(d: Dgl, name = "f", v = "x"): string {
  const f = `${name}(${v})`, fp = `${name}'(${v})`;
  if (d.kind === "exp") return `${fp}=${d.k === 1 ? "" : d.k === -1 ? "-" : tx(d.k) + "\\cdot "}${f}`.replace("=-" + f, "=-" + f);
  if (d.kind === "lim") return `${fp}=${tx(d.k)}\\cdot\\left(${tx(d.S!)}-${f}\\right)`;
  return `${fp}=${tx(d.k)}\\cdot ${f}\\cdot\\left(${tx(d.S!)}-${f}\\right)`;
}
export const dglText = (d: Dgl, name = "f") => {
  const f = `${name}(x)`, fp = `${name}′(x)`;
  const kk = (v: number) => fm(v);
  if (d.kind === "exp") return `${fp} = ${d.k === 1 ? "" : d.k === -1 ? "−" : kk(d.k) + " · "}${f}`;
  if (d.kind === "lim") return `${fp} = ${kk(d.k)} · (${fm(d.S!)} − ${f})`;
  return `${fp} = ${kk(d.k)} · ${f} · (${fm(d.S!)} − ${f})`;
};

/** MathContent mit einem Block aligned aus Zeilen */
export const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;

export type { Rng };

// ---------------------------------------------------------------------------
// Familie A: f(x) = a·(x − z)·e^(kx) = (ax + b)·e^(kx) mit b = −a·z.
// Extremstelle x₀ = z − 1/k, Wendestelle x_W = z − 2/k, Nullstelle z, y-Achsenabschnitt b = −a·z (Rückwärts-Bau: z und k zuerst).

export interface FA { a: number; b: number; k: number; z: number; f: EP; f1: EP; f2: EP; f3: EP; x0: number; xW: number }
export function famA(rng: Rng, o: { ks?: number[]; as?: number[]; zs?: number[]; nonzeroB?: boolean } = {}): FA {
  return retry(() => {
    const k = pick(rng, o.ks ?? [1, -1, 0.5, -0.5]), a = pick(rng, o.as ?? [1, 2, 3, -1, -2]), z = pick(rng, o.zs ?? [-3, -2, -1, 0, 1, 2, 3]);
    const b = cl(-a * z);
    if (o.nonzeroB && b === 0) return null;
    const x0 = cl(z - 1 / k), xW = cl(z - 2 / k);
    if (Math.abs(x0) > 6 || Math.abs(xW) > 8 || Math.abs(b) > 24) return null;
    const f = ep([b, a], k), f1 = epD(f), f2 = epD(f, 2), f3 = epD(f, 3);
    return { a, b, k, z, f, f1, f2, f3, x0, xW };
  });
}
/** Wert p(x₀)·e^(k·x₀) als exakte Konstante c·e^r */
export const exAt = (f: EP, x: number): { c: number; r: number } => ({ c: cl(pat(f.p, x)), r: cl(f.k * x) });
export const exTexV = (v: { c: number; r: number }) => exTex(v.c, v.r);
export const exInV = (v: { c: number; r: number }) => exInput(v.c, v.r);
export const exNum = (v: { c: number; r: number }) => v.c * Math.exp(v.r);

/** typische falsche Ableitungen von p·e^(kx) */
export function epDMistakes(f: EP, row = 0): TermMistake[] {
  const out: TermMistake[] = [];
  out.push(tm(epInput(ep(pderive(f.p), f.k)), "Auch e^(kx) wird abgeleitet: Produktregel.", "Du hast nur den Faktor vor e^(kx) abgeleitet.", "Produktregel: (u·v)′ = u′·v + u·v′ mit u = Polynom, v = e^(kx).", row, "Beide Faktoren werden abgeleitet."));
  if (f.k !== 1) out.push(tm(epInput(ep(padd(pderive(f.p), f.p), f.k)), "Kettenregel: e^(kx) hat die Ableitung k·e^(kx).", "Der Faktor k aus dem Exponenten fehlt.", "Leite den Exponenten kx nach x ab: Das ergibt k.", row, "Die innere Ableitung k fehlt."));
  out.push(tm(epInput(ep(padd(pscale(f.p, -1), pscale(pderive(f.p), 1)), f.k)), "Prüfe die Vorzeichen in der Produktregel.", "Beim Zusammenfassen wurde ein Vorzeichen verdreht.", "Schreibe u′·v + u·v′ mit k·e^(kx) auf und fasse dann zusammen.", row, "Vorzeichenfehler beim Zusammenfassen."));
  return out;
}
