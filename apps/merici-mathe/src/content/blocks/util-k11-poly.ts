// Klasse 11 · gemeinsame Helfer für ganzrationale Funktionen (Kapitel 3–5): Koeffizienten-Listen, Ableiten, Nullstellen-Bau,
// Ausgabe als TeX (Formel-Baustein), als Term-Feld-Text (answer von TermGap) und als Vorschrift für coord.graphs.
// Ein Polynom ist eine Liste der Koeffizienten nach steigender Potenz: [a0, a1, a2, …] = a0 + a1·x + a2·x² + …

export type Poly = number[];

const EPS = 1e-9;
/** fast 0 → 0; nahe an einem Bruch mit Nenner ≤ 12 → genau dieser Bruch (1/3 bleibt 1/3, ⅓ · 3 wird genau 1) */
function clean(v: number): number {
  if (Math.abs(v) < EPS) return 0;
  for (let q = 1; q <= 12; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9 * Math.max(1, Math.abs(v))) return p / q;
  }
  return Math.round(v * 1e12) / 1e12;
}

/** hinten Nullen weg (Grad stimmt) */
export function trim(p: Poly): Poly {
  const out = p.map(clean);
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out.length ? out : [0];
}

export const degree = (p: Poly): number => trim(p).length - 1;
export const lead = (p: Poly): number => { const t = trim(p); return t[t.length - 1]; };

export function add(p: Poly, q: Poly): Poly {
  const n = Math.max(p.length, q.length);
  return trim(Array.from({ length: n }, (_, i) => (p[i] ?? 0) + (q[i] ?? 0)));
}
export const scale = (p: Poly, k: number): Poly => trim(p.map((c) => c * k));
export const sub = (p: Poly, q: Poly): Poly => add(p, scale(q, -1));

export function mul(p: Poly, q: Poly): Poly {
  const out = new Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => { out[i + j] += a * b; }));
  return trim(out);
}

/** a · (x − r1)(x − r2)… (Vielfachheit = Wert mehrfach in roots) */
export function fromRoots(roots: number[], a = 1): Poly {
  return roots.reduce<Poly>((acc, r) => mul(acc, [-r, 1]), [a]);
}

/** Wert an der Stelle x (Horner) */
export function at(p: Poly, x: number): number {
  let v = 0;
  for (let i = p.length - 1; i >= 0; i--) v = v * x + p[i];
  return clean(v);
}

/** Ableitung (n-te mit times) */
export function derive(p: Poly, times = 1): Poly {
  let q = trim(p);
  for (let t = 0; t < times; t++) q = q.length <= 1 ? [0] : trim(q.slice(1).map((c, i) => c * (i + 1)));
  return q;
}

/** Verschieben/Strecken: p(x − c) */
export function shiftX(p: Poly, c: number): Poly {
  let out: Poly = [0];
  let pw: Poly = [1];
  trim(p).forEach((coef) => { out = add(out, scale(pw, coef)); pw = mul(pw, [-c, 1]); });
  return out;
}

/** Nur gerade bzw. nur ungerade Exponenten (Symmetrie zur y-Achse / zum Ursprung)? */
export function symmetry(p: Poly): "achse" | "ursprung" | "keine" {
  const t = trim(p);
  if (t.every((c, i) => i % 2 === 0 || c === 0)) return "achse";
  if (t.every((c, i) => i % 2 === 1 || c === 0)) return "ursprung";
  return "keine";
}

/** ganzzahlige Nullstellen (Kandidaten: Teiler des Absolutglieds, mit Vielfachheit), nur wenn alle Koeffizienten ganz sind */
export function integerRoots(p: Poly, range = 20): number[] {
  const out: number[] = [];
  let q = trim(p);
  for (let x = -range; x <= range; x++) {
    while (degree(q) > 0 && Math.abs(at(q, x)) < 1e-7) { out.push(x); q = divideLinear(q, x).quotient; }
  }
  return out.sort((a, b) => a - b);
}

/** Division durch (x − r) (Horner-Schema): Quotient und Rest */
export function divideLinear(p: Poly, r: number): { quotient: Poly; rest: number } {
  const t = trim(p);
  const n = t.length - 1;
  if (n < 1) return { quotient: [0], rest: t[0] };
  const q = new Array(n).fill(0);
  let carry = 0;
  for (let i = n; i >= 1; i--) { carry = t[i] + carry * r; q[i - 1] = carry; }
  return { quotient: trim(q), rest: clean(t[0] + carry * r) };
}

// ---------------------------------------------------------------------------
// Zahlen als Bruch (Nenner ≤ 12), für Koeffizienten wie 1/3

export function ratio(v: number, maxDen = 12): [number, number] | null {
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9) return [p, q];
  }
  return null;
}

/** Betrag einer Zahl als TeX: Bruch bei Nenner > 1 (sonst Dezimal mit Komma) */
function absTex(v: number, frac: boolean): string {
  const r = frac ? ratio(Math.abs(v)) : null;
  if (r && r[1] > 1) return `\\frac{${r[0]}}{${r[1]}}`;
  const rounded = clean(Math.abs(v));
  const [int, dec] = String(rounded).split(".");
  return int + (dec ? "{,}" + dec : "");
}

/** Betrag als Term-Feld-Text: 1/3 bzw. 2,5 */
function absPlain(v: number, frac: boolean): string {
  const r = frac ? ratio(Math.abs(v)) : null;
  if (r && r[1] > 1) return `${r[0]}/${r[1]}`;
  return String(clean(Math.abs(v))).replace(".", ",");
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).split("").map((d) => SUP[Number(d)]).join("");

export interface PolyFormat {
  /** Variable (Standard x) */
  v?: string;
  /** Koeffizienten mit Nenner ≤ 12 als Bruch (Standard ja) */
  frac?: boolean;
}

/** Glieder von der höchsten Potenz abwärts (Nullen weg) */
const terms = (p: Poly): [number, number][] => trim(p).map((c, i) => [c, i] as [number, number]).filter(([c]) => c !== 0).reverse();

/** TeX für den Formel-Baustein: 2x^{3}-\frac{1}{2}x+1 (Minus als „-“, Temml setzt −) */
export function polyTex(p: Poly, opts: PolyFormat = {}): string {
  const v = opts.v ?? "x";
  const frac = opts.frac ?? true;
  const ts = terms(p);
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const sign = c < 0 ? "-" : k > 0 ? "+" : "";
    const body = i === 0 ? "" : i === 1 ? v : `${v}^{${i}}`;
    const coef = body && Math.abs(c) === 1 ? "" : absTex(c, frac);
    return sign + coef + body;
  }).join("");
}

/** Text für das Term-Feld (answer, mistakes): 2x³−1/2x+1 → mit Bruch als „1/2x“ (Term-Feld liest Bruch-Koeffizienten) */
export function polyInput(p: Poly, opts: PolyFormat = {}): string {
  const v = opts.v ?? "x";
  const frac = opts.frac ?? true;
  const ts = terms(p);
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const sign = c < 0 ? "-" : k > 0 ? "+" : "";
    const body = i === 0 ? "" : i === 1 ? v : v + sup(i);
    const coef = body && Math.abs(c) === 1 ? "" : absPlain(c, frac);
    return sign + coef + body;
  }).join("");
}

/** Vorschrift für coord.graphs: "2*x^3-0.5*x+1" */
export function polyFn(p: Poly): string {
  const ts = terms(p);
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const sign = c < 0 ? "-" : k > 0 ? "+" : "";
    const abs = clean(Math.abs(c));
    const body = i === 0 ? "" : i === 1 ? "x" : `x^${i}`;
    return sign + (body ? (abs === 1 ? "" : `${abs}*`) : String(abs)) + body;
  }).join("");
}

/** Linearfaktor-Darstellung als TeX: a(x-1)^{2}(x+3) – roots mit Vielfachheit */
export function factoredTex(roots: number[], a = 1, v = "x"): string {
  const counts = new Map<number, number>();
  for (const r of roots) counts.set(r, (counts.get(r) ?? 0) + 1);
  const pre = a === 1 ? "" : a === -1 ? "-" : (a < 0 ? "-" : "") + absTex(a, true);
  const parts = [...counts.entries()].sort((x, y) => x[0] - y[0]).map(([r, n]) => {
    const inner = r === 0 ? v : `${v}${r < 0 ? "+" : "-"}${absTex(r, true)}`;
    const base = r === 0 ? inner : `(${inner})`;
    return n > 1 ? `${r === 0 ? inner : base}^{${n}}` : base;
  });
  return pre + (parts.join("") || "1");
}
