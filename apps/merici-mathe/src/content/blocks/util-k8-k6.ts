// Helfer für Klasse 8, Kapitel 6 (Mehrstufige Zufallsexperimente): Brüche als Paare, Baumdiagramme, Formeln mit Bruch-Gruppen.
// Zufall nur über das übergebene rng.

import type { Content, Inline, MathContent, MathGroup, MathSlot, Mistake, NumberGap, Rng, SelectGap, TreeBranch } from "../types";
import { F, fmt, num, reduce, r6 } from "./util-f7-k6";
import { mistake } from "./util-k1a";

// ---------------------------------------------------------------------------
// Brüche

export type Fr = [number, number];
export const fr = (n: number, d: number): Fr => reduce(n, d) as Fr;
export const fmul = (...xs: Fr[]): Fr => fr(xs.reduce((a, x) => a * x[0], 1), xs.reduce((a, x) => a * x[1], 1));
export const fadd = (...xs: Fr[]): Fr => xs.reduce<Fr>((a, x) => fr(a[0] * x[1] + x[0] * a[1], a[1] * x[1]), [0, 1]);
export const fsub = (a: Fr, b: Fr): Fr => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const fcomp = (a: Fr): Fr => fsub([1, 1], a);
export const fpow = (a: Fr, k: number): Fr => fmul(...Array.from({ length: k }, () => a));
export const fval = (a: Fr) => a[0] / a[1];
export const feq = (a: Fr, b: Fr) => a[0] * b[1] === b[0] * a[1];
/** „3/5“ (gekürzt) */
export const ft = (a: Fr) => { const [n, d] = reduce(a[0], a[1]); return d === 1 ? String(n) : `${n}/${d}`; };
/** Dezimalzahl als Text */
export const dt = (a: Fr) => fmt(r6(fval(a)));
/** Prozent als Text */
export const pt = (a: Fr) => fmt(r6(fval(a) * 100)) + " %";
/** endliche Dezimalzahl? */
export const finiteDec = (a: Fr, digits = 4) => { const v = fval(a) * 10 ** digits; return Math.abs(v - Math.round(v)) < 1e-9; };

/** Bruch ohne Lücken (gekürzt) */
export const fx = (a: Fr): Inline => { const [n, d] = reduce(a[0], a[1]); return F(n, d); };

export type PStyle = "frac" | "dec";
/** Wahrscheinlichkeit als Beschriftung: Bruch oder Dezimalzahl */
export const pin = (a: Fr, style: PStyle = "frac"): Inline[] => (style === "dec" ? [dt(a)] : [fx(a)]);

// ---------------------------------------------------------------------------
// Baumdiagramme

export interface TNode { label: string; p: Fr; children?: TNode[]; /** interne Kennung (z. B. Farbe) */ key?: string }

/** Baum aus Stufen: outcomes(path) liefert die Ergebnisse nach dem bisherigen Pfad */
export function stageTree(depth: number, outcomes: (path: TNode[]) => TNode[], path: TNode[] = []): TNode[] {
  return outcomes(path).map((node) => {
    const next = [...path, node];
    return next.length < depth ? { ...node, children: stageTree(depth, outcomes, next) } : { ...node };
  });
}

/** alle Pfade (Blätter von oben nach unten) */
export function paths(nodes: TNode[], path: TNode[] = []): TNode[][] {
  return nodes.flatMap((node) => (node.children?.length ? paths(node.children, [...path, node]) : [[...path, node]]));
}

export const pathP = (path: TNode[]): Fr => fmul(...path.map((node) => node.p));
export const pathName = (path: TNode[], sep = " – ") => path.map((node) => node.label).join(sep);

export interface TreeOpts {
  style?: PStyle;
  /** Ast-Beschriftung (Standard: Wahrscheinlichkeit); null = unbeschriftet */
  p?: (path: TNode[]) => Inline[] | null;
  label?: (path: TNode[]) => Inline[];
  end?: (path: TNode[]) => Inline[] | null;
}

/** TNode-Baum → TreeBranch[] */
export function toBranches(nodes: TNode[], opts: TreeOpts = {}, path: TNode[] = []): TreeBranch[] {
  return nodes.map((node) => {
    const here = [...path, node];
    const p = opts.p ? opts.p(here) : pin(node.p, opts.style);
    const branch: TreeBranch = { label: opts.label ? opts.label(here) : [node.label] };
    if (p) branch.p = p;
    if (node.children?.length) branch.children = toBranches(node.children, opts, here);
    else if (opts.end) { const end = opts.end(here); if (end) branch.end = end; }
    return branch;
  });
}

export const treeC = (nodes: TNode[], opts: TreeOpts = {}, extra: { endHead?: string; pick?: number[]; pickMistakes?: { option: number; message: string }[]; root?: string } = {}): Content => {
  const c: Content = { t: "tree", children: toBranches(nodes, opts) };
  if (extra.endHead) c.endHead = extra.endHead;
  if (extra.root) c.root = extra.root;
  if (extra.pick) { c.pick = { answer: extra.pick }; if (extra.pickMistakes?.length) c.pick.mistakes = extra.pickMistakes; }
  return c;
};

/** gleiche Pfade (Knoten-Identität) */
export const samePath = (a: TNode[], b: TNode[]) => a.length === b.length && a.every((node, i) => node === b[i]);

// ---------------------------------------------------------------------------
// Lücken

/** typische falsche Brüche (Zähler, Nenner, Meldung) – werden als Paar gedacht */
export interface FHint {
  /** [Zähler, Nenner, Meldung, vorrangig?] – vorrangig: darf bei gleichem Zähler auch den natürlichen Nenner belegen */
  pairs?: [number, number, string, boolean?][];
  /** alte Form (Hinweise je Feld) – nur noch für ältere Aufrufer; mit pairs gelten nur die Einträge aus `loose` */
  num: Mistake[];
  den: Mistake[];
  /** Hinweise je Feld aus Einträgen ohne Paar (gemischte wfs-Aufrufe) – werden zusätzlich zu den Paaren gesetzt */
  loose?: { num: Mistake[]; den: Mistake[] };
  /**
   * „natürlicher“ Nenner der Aufgabe (z. B. n − 1 Kugeln nach dem ersten Zug, gemeinsamer Nenner der Pfade). Nur wenn gesetzt:
   * Nenner-Hinweise auch bei Vielfachen des gekürzten Nenners; beim natürlichen Nenner selbst greift der Zähler-Hinweis.
   */
  natural?: number;
}

/**
 * Bruch-Hinweise „als Paar“: Die Prüfung kennt nur Hinweise je Feld. Damit ein Hinweis nicht bei einem halb richtigen
 * Bruch falsch auslöst, kommt er nur dorthin, wo ein Feld allein den Fehler anzeigt:
 * - an den Nenner, wenn der falsche Nenner kein Vielfaches des gekürzten richtigen Nenners ist (dann ist der Wert sicher falsch);
 *   mit `natural` auch bei Vielfachen, außer beim natürlichen Nenner,
 * - an den Zähler, wenn der falsche Bruch den gekürzten, den angegebenen oder den natürlichen Nenner hat.
 * Wertgleiche Eingaben entscheidet ohnehin die gemeinsame Wertprüfung (sie überschreibt Feld-Hinweise).
 */
export function pairMistakes(ans: Fr, hint: Partial<FHint> = {}, raw = false): { num: Mistake[]; den: Mistake[] } {
  if (!hint.pairs) return { num: hint.num ?? [], den: hint.den ?? [] };
  // raw: Musterlösung ungekürzt (Felder erwarten genau ans) – dann nur die wörtlichen Fehlerbrüche, verglichen mit ans selbst
  const [a, b] = raw ? ans : reduce(ans[0], ans[1]);
  const numM: Mistake[] = [], denM: Mistake[] = [];
  const nat = hint.natural;
  const seenVal: Fr[] = [];
  for (const [p, q, msg, strong] of hint.pairs ?? []) {
    if (q <= 0 || p * b === a * q) continue;
    // Wertgleich mit einem früheren Fehlerbruch (z. B. „Nenner addiert“ 8/30 = „nur ein Pfad“ 4/15): nur die wörtliche Form
    // behalten, die gekürzte bzw. erweiterte Form gehört dem früheren Hinweis
    const dupValue = seenVal.some(([x, y]) => x * q === p * y);
    seenVal.push([p, q]);
    const forms: Fr[] = [[p, q]];
    const r = reduce(p, q) as Fr;
    if (!raw && r[1] !== q) forms.push(r);
    if (!raw && nat && nat % r[1] === 0 && nat !== q && nat !== r[1]) forms.push([(r[0] * nat) / r[1], nat]);
    for (const [x, y] of dupValue ? forms.slice(0, 1) : forms) {
      const numDen = y === b || y === ans[1] || y === nat;
      // Zähler gleich dem Zähler der Musterlösung (Feld wäre „richtig“): Hinweis an den Nenner, sofern der sich unterscheidet
      const toDen = y % b !== 0 || (raw && x === a && y !== b) || (nat !== undefined && !numDen) || (numDen && x === a && y !== b && (strong || y !== nat));
      if (toDen) { if (!denM.some((m) => m.value === y)) denM.push(mistake(y, msg)); }
      else if (numDen && x !== (a * y) / b) { if (!numM.some((m) => m.value === x)) numM.push(mistake(x, msg)); }
    }
  }
  for (const m of hint.loose?.num ?? []) if (!numM.some((x) => x.value === m.value)) numM.push(m);
  for (const m of hint.loose?.den ?? []) if (!denM.some((x) => x.value === m.value)) denM.push(m);
  return { num: numM, den: denM };
}

/** Bruch-Lücke im Text/Baum: nach dem Wert geprüft, ungekürzt = Anmerkung */
export function fgap(a: Fr, hint: Partial<FHint> = {}): Inline {
  const [n, d] = reduce(a[0], a[1]);
  const m = pairMistakes([n, d], hint);
  return { frac: { num: num(n, { width: 3, mistakes: m.num }), den: num(d, { width: 3, mistakes: m.den }), reduce: "remark" } };
}
/** Fehlerbruch (Wert p/q) als Hinweis */
export function wf(p: Fr, message: string): FHint {
  return { pairs: [[p[0], p[1], message]], num: [mistake(p[0], message)], den: [mistake(p[1], message)] };
}
export function wfs(...items: Partial<FHint>[]): FHint {
  const out: FHint = { num: items.flatMap((x) => x.num ?? []), den: items.flatMap((x) => x.den ?? []) };
  if (items.some((x) => x.pairs)) {
    // Paare behalten; Einträge nur in alter Form (ohne Paar) bleiben als Hinweise je Feld dabei
    out.pairs = items.flatMap((x) => x.pairs ?? []);
    const loose = items.filter((x) => !x.pairs);
    const ln = [...loose.flatMap((x) => x.num ?? []), ...items.flatMap((x) => x.loose?.num ?? [])];
    const ld = [...loose.flatMap((x) => x.den ?? []), ...items.flatMap((x) => x.loose?.den ?? [])];
    if (ln.length || ld.length) out.loose = { num: ln, den: ld };
    const nat = items.find((x) => x.natural)?.natural;
    if (nat) out.natural = nat;
  }
  return out;
}

/** Teil einer Formel: TeX, Lücke oder gemeinsam geprüfter Bruch */
export type MP = string | number | NumberGap | SelectGap | ({ fg: Fr; /** ungekürzt als Musterlösung, Kürzen nicht verlangt */ raw?: boolean } & Partial<FHint>);

/** Formel mit Bruch-Gruppen: mline(["P = ", { fg: [3, 5] }, " \\cdot ", …]) */
export function mline(parts: MP[], align?: "left" | "center"): MathContent {
  const slots: MathSlot[] = [];
  const groups: MathGroup[] = [];
  let tex = "";
  for (const part of parts) {
    if (typeof part === "string") tex += part;
    else if (typeof part === "number") tex += texN(part);
    else if ("fg" in part) {
      const [a, b] = part.raw ? part.fg : reduce(part.fg[0], part.fg[1]);
      const m = pairMistakes([a, b], part, !!part.raw);
      const ni = slots.push(num(a, { width: 3, mistakes: m.num })) - 1;
      const di = slots.push(num(b, { width: 3, mistakes: m.den })) - 1;
      tex += `\\frac{\\slot{${ni}}}{\\slot{${di}}}`;
      // Wahrscheinlichkeiten und Anteile sind nie negativ: keine Minus-Taste
      groups.push(part.raw ? { kind: "frac", num: ni, den: di, value: [a, b], unsigned: true } : { kind: "frac", num: ni, den: di, value: [a, b], reduce: "remark", unsigned: true });
    } else tex += `\\slot{${slots.push(part) - 1}}`;
  }
  const out: MathContent = { t: "math", tex };
  if (slots.length) out.slots = slots;
  if (groups.length) out.groups = groups;
  if (align) out.align = align;
  return out;
}

/** Zahl in TeX (deutsches Komma) */
export const texN = (x: number) => { const s = fmt(r6(x)).replace(/ | | /g, "\\,"); return s.replace(",", "{,}"); };
/** Bruch in TeX */
export const texF = (a: Fr) => { const [n, d] = reduce(a[0], a[1]); return d === 1 ? String(n) : `\\frac{${n}}{${d}}`; };
/** Text in TeX */
export const tx = (s: string) => `\\text{${s}}`;

// ---------------------------------------------------------------------------
// Sonstiges

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
export const prodRange = (from: number, count: number) => Array.from({ length: count }, (_, i) => from - i).reduce((a, b) => a * b, 1);

/** zufällige Teilmenge der Indizes 0..n−1 der Größe k */
export function pickIdx(rng: Rng, n: number, k: number): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, k).sort((a, b) => a - b);
}

/** Farbwörter */
export const COLORS: { w: string; adj: string; pl: string }[] = [
  { w: "rot", adj: "rote", pl: "rote" },
  { w: "blau", adj: "blaue", pl: "blaue" },
  { w: "grün", adj: "grüne", pl: "grüne" },
  { w: "gelb", adj: "gelbe", pl: "gelbe" },
  { w: "weiß", adj: "weiße", pl: "weiße" },
  { w: "schwarz", adj: "schwarze", pl: "schwarze" },
];
