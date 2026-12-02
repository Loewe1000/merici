// Gleichstrom-Löser (Knotenpotenzialverfahren mit Quellenströmen, „modified nodal analysis“) für den Schaltplan (schaltplan.ts).
// Reine Zahlenfunktionen ohne Oberfläche (Node-testbar). Knoten 0 ist die Masse (Bezugspotenzial 0 V); Knoten 1 bis n − 1 sind die übrigen Netze.
// Elemente: Widerstand, ideale Spannungsquelle, Diode (stückweise linear: sperrt unterhalb der Flussspannung uf, darüber ein kleiner Durchlasswiderstand).
// Stromrichtung: positiv von a nach b durch das Element. Eine Quelle mit u > 0 hebt das Potenzial von a gegenüber b um u an
// (a = Pluspol), der Strom fließt außen von a über die Schaltung nach b und in der Quelle von b nach a, also hat der Quellenstrom ein negatives Vorzeichen.

export type NetzElement =
  | { art: "R"; a: number; b: number; r: number }
  | { art: "U"; a: number; b: number; u: number }
  | { art: "D"; a: number; b: number; uf: number; r?: number };

export interface NetzLoesung {
  /** Potenzial je Knoten in V (Index 0 = Masse = 0) */
  v: number[];
  /** Strom je Element in A, positiv von a nach b */
  i: number[];
  /** Diode leitet (nur bei art D; sonst false) */
  an: boolean[];
  /** das Gleichungssystem war nicht lösbar (z. B. zwei ideale Quellen gegeneinander) */
  singulaer: boolean;
}

/** kleiner Leitwert jedes Knotens nach Masse: schwebende Teilnetze bleiben lösbar (Potenzial 0) */
const G_MIN = 1e-12;
const R_DIODE_AN = 1e-2;

/** Gaußsches Eliminationsverfahren mit Spaltenpivot; null bei singulärer Matrix */
function gauss(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((z, i) => [...z, b[i]!]);
  for (let s = 0; s < n; s++) {
    let p = s;
    for (let z = s + 1; z < n; z++) if (Math.abs(m[z]![s]!) > Math.abs(m[p]![s]!)) p = z;
    if (Math.abs(m[p]![s]!) < 1e-14) return null;
    [m[s], m[p]] = [m[p]!, m[s]!];
    for (let z = s + 1; z < n; z++) {
      const f = m[z]![s]! / m[s]![s]!;
      if (f === 0) continue;
      for (let k = s; k <= n; k++) m[z]![k]! -= f * m[s]![k]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let z = n - 1; z >= 0; z--) {
    let sum = m[z]![n]!;
    for (let k = z + 1; k < n; k++) sum -= m[z]![k]! * x[k]!;
    x[z] = sum / m[z]![z]!;
  }
  return x;
}

function loeseMitZustand(knoten: number, el: readonly NetzElement[], an: readonly boolean[]): NetzLoesung {
  const qs = el.map((e, k) => (e.art === "U" ? k : -1)).filter((k) => k >= 0);
  const n = knoten - 1 + qs.length;
  const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const z = new Array<number>(n).fill(0);
  const ix = (k: number) => k - 1; // Zeile/Spalte eines Knotens (Masse fällt weg)
  const leitwert = (a: number, b: number, g: number) => {
    if (a > 0) A[ix(a)]![ix(a)]! += g;
    if (b > 0) A[ix(b)]![ix(b)]! += g;
    if (a > 0 && b > 0) { A[ix(a)]![ix(b)]! -= g; A[ix(b)]![ix(a)]! -= g; }
  };
  for (let k = 1; k < knoten; k++) A[ix(k)]![ix(k)]! += G_MIN;
  el.forEach((e, k) => {
    if (e.art === "R") leitwert(e.a, e.b, 1 / e.r);
    else if (e.art === "D" && an[k]) {
      const g = 1 / (e.r ?? R_DIODE_AN);
      leitwert(e.a, e.b, g);
      // Strom a → b = g (Va − Vb − uf): der Anteil −g·uf steht als Quellenstrom rechts
      if (e.a > 0) z[ix(e.a)]! += g * e.uf;
      if (e.b > 0) z[ix(e.b)]! -= g * e.uf;
    }
  });
  qs.forEach((k, j) => {
    const e = el[k] as Extract<NetzElement, { art: "U" }>;
    const row = knoten - 1 + j;
    // Strom der Quelle (a → b durch die Quelle) fließt aus Knoten a heraus
    if (e.a > 0) { A[ix(e.a)]![row]! += 1; A[row]![ix(e.a)]! += 1; }
    if (e.b > 0) { A[ix(e.b)]![row]! -= 1; A[row]![ix(e.b)]! -= 1; }
    z[row] = e.u;
  });
  const x = gauss(A, z);
  if (!x) return { v: new Array(knoten).fill(0), i: el.map(() => 0), an: [...an], singulaer: true };
  const v = [0, ...x.slice(0, knoten - 1)];
  const i = el.map((e, k) => {
    if (e.art === "R") return (v[e.a]! - v[e.b]!) / e.r;
    if (e.art === "U") return x[knoten - 1 + qs.indexOf(k)]!;
    return an[k] ? (v[e.a]! - v[e.b]! - e.uf) / (e.r ?? R_DIODE_AN) : 0;
  });
  return { v, i, an: [...an], singulaer: false };
}

/** Löst das Netz mit `knoten` Knoten (0 = Masse). Dioden: Zustand wird durch Wiederholen bestimmt. */
export function loeseNetz(knoten: number, elemente: readonly NetzElement[]): NetzLoesung {
  const an = elemente.map(() => false);
  let l = loeseMitZustand(knoten, elemente, an);
  for (let runde = 0; runde < 40 && !l.singulaer; runde++) {
    let geaendert = false;
    elemente.forEach((e, k) => {
      if (e.art !== "D") return;
      const u = l.v[e.a]! - l.v[e.b]!;
      if (!an[k] && u > e.uf + 1e-9) { an[k] = true; geaendert = true; }
      else if (an[k] && l.i[k]! < -1e-12) { an[k] = false; geaendert = true; }
    });
    if (!geaendert) break;
    l = loeseMitZustand(knoten, elemente, an);
  }
  return l;
}
