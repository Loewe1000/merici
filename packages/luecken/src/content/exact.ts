// Exakte Bruchrechnung (BigInt) für Vektor-Prüfungen: kein Gleitkomma-Vergleich. Eingaben sind Dezimalzahlen (Ziffernfeld:
// Komma, Minus) und werden als Bruch gelesen („−0,25“ = −1/4); Generatorzahlen kommen über fromNumber (auf 12 Stellen gerundet).
// Eigene kleine Rechnung statt Bibliothek: nur +, −, ·, ÷, Vergleich, Gauß-Rang – kein Abhängigkeitsrisiko.

export interface Rat { n: bigint; d: bigint }

const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };

export function rat(n: bigint, d: bigint = 1n): Rat {
  if (d === 0n) throw new Error("Division durch 0");
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}
export const ZERO: Rat = { n: 0n, d: 1n };
export const ONE: Rat = { n: 1n, d: 1n };
export const add = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
export const div = (a: Rat, b: Rat): Rat => rat(a.n * b.d, a.d * b.n);
export const isZero = (a: Rat): boolean => a.n === 0n;
export const eq = (a: Rat, b: Rat): boolean => a.n === b.n && a.d === b.d;
export const toNumber = (a: Rat): number => Number(a.n) / Number(a.d);
export const toText = (a: Rat): string => (a.d === 1n ? String(a.n) : `${a.n}/${a.d}`);

/** Dezimaltext („-1,25“, „3.5“, „2e-3“) → Bruch, sonst null */
export function parseDecimal(text: string): Rat | null {
  const m = /^([+-]?)(\d*)(?:[.,](\d*))?(?:[eE]([+-]?\d+))?$/.exec(text.replace(/[\s  ]/g, "").replace("−", "-"));
  if (!m || (!m[2] && !m[3])) return null;
  const digits = (m[2] ?? "") + (m[3] ?? "");
  let n = BigInt(digits || "0");
  let d = 10n ** BigInt((m[3] ?? "").length);
  const exp = m[4] ? Number(m[4]) : 0;
  if (exp > 0) n *= 10n ** BigInt(exp); else if (exp < 0) d *= 10n ** BigInt(-exp);
  return rat(m[1] === "-" ? -n : n, d);
}

/** Zahl eines Generators → Bruch (auf 12 gültige Stellen gerundet, damit 0,1 + 0,2 genau 3/10 ist) */
export function fromNumber(x: number): Rat {
  if (!Number.isFinite(x)) throw new Error("keine Zahl: " + x);
  const r = parseDecimal(String(Number(x.toPrecision(12))));
  if (!r) throw new Error("nicht lesbar: " + x);
  return r;
}

export type RV = readonly Rat[];
export const rvFrom = (v: readonly number[]): Rat[] => v.map(fromNumber);
export const rvSub = (a: RV, b: RV): Rat[] => a.map((x, i) => sub(x, b[i]));
export const rvAdd = (a: RV, b: RV): Rat[] => a.map((x, i) => add(x, b[i]));
export const rvScale = (a: RV, r: Rat): Rat[] => a.map((x) => mul(x, r));
export const rvDot = (a: RV, b: RV): Rat => a.reduce((s, x, i) => add(s, mul(x, b[i])), ZERO);
export const rvIsZero = (a: RV): boolean => a.every(isZero);
export const rvEq = (a: RV, b: RV): boolean => a.length === b.length && a.every((x, i) => eq(x, b[i]));
export const rvCross = (a: RV, b: RV): Rat[] => [sub(mul(a[1], b[2]), mul(a[2], b[1])), sub(mul(a[2], b[0]), mul(a[0], b[2])), sub(mul(a[0], b[1]), mul(a[1], b[0]))];

/** Rang (Gauß über ℚ) */
export function rvRank(vs: readonly RV[]): number {
  const rows = vs.map((v) => [...v]);
  const n = rows[0]?.length ?? 0;
  let r = 0;
  for (let c = 0; c < n && r < rows.length; c++) {
    const pivot = rows.findIndex((row, i) => i >= r && !isZero(row[c]));
    if (pivot < 0) continue;
    [rows[r], rows[pivot]] = [rows[pivot], rows[r]];
    for (let i = 0; i < rows.length; i++) {
      if (i === r || isZero(rows[i][c])) continue;
      const f = div(rows[i][c], rows[r][c]);
      for (let j = c; j < n; j++) rows[i][j] = sub(rows[i][j], mul(f, rows[r][j]));
    }
    r++;
  }
  return r;
}

/** v = r·u (u ≠ 0) → r, sonst null */
export function rvFactor(v: RV, u: RV): Rat | null {
  const k = u.findIndex((x) => !isZero(x));
  if (k < 0) return null;
  const r = div(v[k], u[k]);
  return rvEq(v, rvScale(u, r)) ? r : null;
}
export const rvCollinear = (v: RV, u: RV): boolean => (rvIsZero(u) ? rvIsZero(v) : rvFactor(v, u) !== null);
export const rvInSpan = (v: RV, of: readonly RV[]): boolean => rvRank([...of, v]) === rvRank(of);
export const rvOnLine = (q: RV, p: RV, u: RV): boolean => rvCollinear(rvSub(q, p), u);
export const rvOnPlane = (q: RV, p: RV, u: RV, w: RV): boolean => rvInSpan(rvSub(q, p), [u, w]);

export type LineRelation = "identical" | "parallel" | "intersect" | "skew";

/** Lage der Geraden p + t·u und q + s·v (u, v ≠ 0); Schnittpunkt bei „intersect“ */
export function lineRelation(p: RV, u: RV, q: RV, v: RV): { rel: LineRelation; point?: Rat[] } {
  const d = rvSub(q, p);
  if (rvCollinear(u, v)) return { rel: rvCollinear(d, u) ? "identical" : "parallel" };
  if (rvRank([u, v, d]) === 3) return { rel: "skew" };
  // t aus (q − p) × v = t · (u × v)
  const uv = rvCross(u, v), dv = rvCross(d, v);
  const k = uv.findIndex((x) => !isZero(x));
  const t = div(dv[k], uv[k]);
  return { rel: "intersect", point: rvAdd(p, rvScale(u, t)) };
}

// ---------------------------------------------------------------------------
// Ebenen in Koordinatenform n·x = d (Kapitel 6/7): Punkt, Gerade, Lage Gerade–Ebene und Ebene–Ebene, alles exakt.

export const cmp = (a: Rat, b: Rat): number => { const l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; };
export const abs = (a: Rat): Rat => (a.n < 0n ? { n: -a.n, d: a.d } : a);

/** (n2, d2) = r·(n, d) mit r ≠ 0 → r, sonst null */
export function ratEqProportional(n: RV, d: Rat, n2: RV, d2: Rat): Rat | null {
  const r = rvFactor([...n2, d2], [...n, d]);
  return r === null || isZero(r) ? null : r;
}
/** der Punkt P liegt auf der Ebene n·x = d */
export const planeContainsPoint = (n: RV, d: Rat, P: RV): boolean => eq(rvDot(n, P), d);
/** die Gerade p + t·u liegt ganz in der Ebene n·x = d */
export const planeContainsLine = (n: RV, d: Rat, p: RV, u: RV): boolean => isZero(rvDot(n, u)) && planeContainsPoint(n, d, p);

/** Ebene aus Parameterform p + r·u + s·w als Koordinatenform: n = u × w, d = n·p (n = o bei abhängigen u, w) */
export function planeFromParam(p: RV, u: RV, w: RV): { n: Rat[]; d: Rat } {
  const n = rvCross(u, w);
  return { n, d: rvDot(n, p) };
}

export type PlaneLineRelation = "intersect" | "parallel" | "inside";
/** Lage der Geraden p + t·u (u ≠ o) zur Ebene n·x = d (n ≠ o): schneidet (mit t und Durchstoßpunkt), echt parallel, liegt in der Ebene */
export function planeLineRelation(n: RV, d: Rat, p: RV, u: RV): { rel: PlaneLineRelation; t?: Rat; point?: Rat[]; orthogonal?: boolean } {
  const nu = rvDot(n, u);
  if (isZero(nu)) return { rel: planeContainsPoint(n, d, p) ? "inside" : "parallel" };
  const t = div(sub(d, rvDot(n, p)), nu);
  return { rel: "intersect", t, point: rvAdd(p, rvScale(u, t)), orthogonal: rvCollinear(u, n) };
}

export type PlanePlaneRelation = "identical" | "parallel" | "intersect";
/**
 * Lage zweier Ebenen n1·x = d1 und n2·x = d2 (n ≠ o). Bei „intersect“ die Schnittgerade: u = n1 × n2, Stützpunkt aus dem
 * 2×2-System, in dem die Koordinate mit dem betragsgrößten u_k gleich 0 gesetzt wird.
 */
export function planePlaneRelation(n1: RV, d1: Rat, n2: RV, d2: Rat): { rel: PlanePlaneRelation; line?: { p: Rat[]; u: Rat[] } } {
  const u = rvCross(n1, n2);
  if (rvIsZero(u)) return { rel: ratEqProportional(n1, d1, n2, d2) ? "identical" : "parallel" };
  let k = 0;
  for (let i = 1; i < 3; i++) if (cmp(abs(u[i]), abs(u[k])) > 0) k = i;
  const i = (k + 1) % 3, j = (k + 2) % 3;
  const det = sub(mul(n1[i], n2[j]), mul(n1[j], n2[i]));        // = ± u_k ≠ 0
  const p: Rat[] = [ZERO, ZERO, ZERO];
  p[i] = div(sub(mul(d1, n2[j]), mul(n1[j], d2)), det);
  p[j] = div(sub(mul(n1[i], d2), mul(d1, n2[i])), det);
  return { rel: "intersect", line: { p, u } };
}
