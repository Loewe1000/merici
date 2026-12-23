// Klasse 11 · Kapitel 3 · knobel-k11-kombi: Eigenschaften-Kombinationen ganzrationaler Funktionen.
// Jede Kombination (Grad, Zahl der verschiedenen Nullstellen, Symmetrie, Verhalten an den Enden) ist entweder möglich
// oder verletzt GENAU EINE Regel. Mehrere verletzte Regeln werden nicht gezeigt, damit die Begründung eindeutig bleibt.

import type { Level, Rng } from "../types";
import { fmt, randInt, shuffle } from "./util-knobel-k11";
import { mul, symmetry, trim, type Poly } from "./util-k11-poly";

export type Rule = "zuviele" | "ungerade" | "achse" | "punkt" | "punktanzahl" | "enden";
export type Sym = "achse" | "punkt";
/** ends: 0 beide oben, 1 beide unten, 2 links unten nach rechts oben, 3 links oben nach rechts unten */
export interface Combo { n: number; k?: number; sym?: Sym; ends?: 0 | 1 | 2 | 3 }

/** Begründungen (ungefähr gleich lang, jede nennt ihre Regel) */
export const REASON_TEXT: Record<Rule, string> = {
  zuviele: "Eine Funktion vom Grad n hat höchstens n Nullstellen. Hier sollen es mehr sein, als der Grad erlaubt.",
  ungerade: "Bei ungeradem Grad zeigt ein Ende nach oben, das andere nach unten. Der Graph muss die x-Achse schneiden.",
  achse: "Achsensymmetrie braucht lauter gerade Hochzahlen. Bei ungeradem Grad steht aber vorn eine ungerade.",
  punkt: "Punktsymmetrie braucht lauter ungerade Hochzahlen. Bei geradem Grad steht aber vorn eine gerade.",
  punktanzahl: "Bei Punktsymmetrie ist 0 Nullstelle, alle anderen kommen als Paar x und −x. Ihre Zahl ist immer ungerade.",
  enden: "Bei geradem Grad zeigen beide Enden gleich, bei ungeradem entgegengesetzt. Das passt hier nicht zusammen.",
};

export function violations(c: Combo): Rule[] {
  const out: Rule[] = [];
  const odd = c.n % 2 === 1;
  if (c.sym === "achse" && odd) out.push("achse");
  if (c.sym === "punkt" && !odd) out.push("punkt");
  if (c.ends !== undefined && (c.ends >= 2) !== odd) out.push("enden");
  if (c.k !== undefined && c.k > c.n) out.push("zuviele");
  if (c.k === 0 && odd) out.push("ungerade");
  if (c.sym === "punkt" && c.k !== undefined && c.k % 2 === 0) out.push("punktanzahl");
  return out;
}
/** null = möglich, sonst die eine verletzte Regel */
export const comboVerdict = (c: Combo): Rule | null => violations(c)[0] ?? null;

const ENDS_TEXT = ["beide Enden nach oben", "beide Enden nach unten", "von links unten nach rechts oben", "von links oben nach rechts unten"];
export function comboText(c: Combo): string {
  const parts = [`Grad ${c.n}`];
  if (c.sym) parts.push(c.sym === "achse" ? "achsensymmetrisch zur y-Achse" : "punktsymmetrisch zum Ursprung");
  if (c.ends !== undefined) parts.push(ENDS_TEXT[c.ends]);
  if (c.k !== undefined) parts.push(c.k === 0 ? "keine Nullstelle" : c.k === 1 ? "genau eine Nullstelle" : `genau ${c.k} verschiedene Nullstellen`);
  return parts.join(", ");
}

// ---------------------------------------------------------------------------
// Beispiel-Funktion zu einer möglichen Kombination (als Faktoren in TeX und als Polynom)

const xPow = (e: number): { tex: string; p: Poly } => ({ tex: e === 1 ? "x" : `x^{${e}}`, p: [...Array(e).fill(0), 1] });
const lin = (r: number): { tex: string; p: Poly } => ({ tex: r === 0 ? "x" : `(x${r < 0 ? "+" : "-"}${Math.abs(r)})`, p: [-r, 1] });
const sqf = (j: number): { tex: string; p: Poly } => ({ tex: `(x^{2}-${j * j})`, p: [-j * j, 0, 1] });
const plus1 = (e: number): { tex: string; p: Poly } => {
  let p: Poly = [1];
  for (let i = 0; i < e; i++) p = mul(p, [1, 0, 1]);
  return { tex: e === 1 ? "(x^{2}+1)" : `(x^{2}+1)^{${e}}`, p };
};

export function comboExampleParts(c: Combo): { tex: string; p: Poly } {
  const kk = c.k ?? (c.sym === "achse" || c.sym === "punkt" ? (c.sym === "achse" ? c.n : c.n) : c.n);
  const parts: { tex: string; p: Poly }[] = [];
  if (c.sym === "achse" || c.sym === "punkt") {
    const z = kk % 2;
    const m = Math.floor(kk / 2);
    for (let j = 1; j <= m; j++) parts.push(sqf(j));
    if (z) parts.push(xPow(1 + (c.n - kk)));
    else if (c.n - kk > 0) parts.push(plus1((c.n - kk) / 2));
  } else if (kk === 0) {
    parts.push(plus1(c.n / 2));
  } else {
    const roots = [-1, 1, 2, -2, 3].slice(0, kk);
    roots.forEach((r, i) => {
      const e = i === 0 ? 1 + (c.n - kk) : 1;
      const l = lin(r);
      let p: Poly = [1];
      for (let t = 0; t < e; t++) p = mul(p, l.p);
      parts.push({ tex: e === 1 ? l.tex : r === 0 ? `x^{${e}}` : `${l.tex}^{${e}}`, p });
    });
  }
  const neg = c.ends === 1 || c.ends === 3;
  let p: Poly = [neg ? -1 : 1];
  for (const part of parts) p = mul(p, part.p);
  return { tex: (neg ? "-" : "") + parts.map((x) => x.tex).join(""), p: trim(p) };
}
export const comboExample = (c: Combo): string => comboExampleParts(c).tex;
export { symmetry };

// ---------------------------------------------------------------------------
// Auswahl der sechs Kombinationen

function sampleCombo(rng: Rng, level: Level): Combo {
  const n = randInt(rng, 2, 5);
  if (level === 1) return { n, k: randInt(rng, 0, n + 1) };
  if (level === 2) {
    const sym: Sym = rng() < 0.5 ? "achse" : "punkt";
    return rng() < 0.5 ? { n, sym } : { n, sym, k: randInt(rng, 0, n + 1) };
  }
  const ends = randInt(rng, 0, 3) as 0 | 1 | 2 | 3;
  const c: Combo = { n, ends };
  if (rng() < 0.65) c.k = randInt(rng, 0, n + 1);
  if (rng() < 0.3) c.sym = rng() < 0.5 ? "achse" : "punkt";
  return c;
}

/** sechs Kombinationen: m unmögliche mit verschiedenen Regeln, der Rest möglich, alle verschieden und nicht trivial */
export function pickCombos(rng: Rng, level: Level, wantImp?: number): Combo[] {
  const want = wantImp ?? (level === 1 ? 2 : 2 + (rng() < 0.5 ? 1 : 0));
  // Stufe 1 kennt nur zwei Regeln: eine dritte unmögliche Zeile darf eine davon wiederholen
  const regeln = level === 1 ? 2 : Infinity;
  for (let attempt = 0; attempt < 5000; attempt++) {
    const imp: Combo[] = [], pos: Combo[] = [];
    const rules = new Set<Rule>();
    const seen = new Set<string>();
    for (let i = 0; i < 400 && (imp.length < want || pos.length < 6 - want); i++) {
      const c = sampleCombo(rng, level);
      // Eigenschaften, die nichts aussagen: Grad allein ohne weitere Angabe gibt es nicht (immer eine Eigenschaft dabei)
      const vs = violations(c);
      const key = comboText(c);
      if (seen.has(key) || vs.length > 1) continue;
      if (vs.length === 1) { if (imp.length >= want || (rules.has(vs[0]) && rules.size < regeln)) continue; imp.push(c); rules.add(vs[0]); }
      else if (pos.length < 6 - want) pos.push(c);
      else continue;
      seen.add(key);
    }
    if (imp.length === want && pos.length === 6 - want) return shuffle(rng, [...imp, ...pos]);
  }
  throw new Error("keine Kombinationen gefunden");
}
void fmt;
