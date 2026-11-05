// Wahrscheinlichkeiten einer Verteilungsreihe (Binomialverteilung oder Wertetabelle) für das Säulendiagramm t:"dist".
import type { DistSeries } from "@app/src/content/types";

/** Wahrscheinlichkeiten P(X = k) für k = start, start + 1, … */
export function distPmf(series: DistSeries): { start: number; p: number[] } {
  if (series.binom) {
    const { n, p } = series.binom;
    const out: number[] = [];
    if (!(n >= 0) || !Number.isFinite(n)) return { start: 0, p: [] };
    if (p <= 0) { for (let k = 0; k <= n; k++) out.push(k === 0 ? 1 : 0); return { start: 0, p: out }; }
    if (p >= 1) { for (let k = 0; k <= n; k++) out.push(k === n ? 1 : 0); return { start: 0, p: out }; }
    // im Logarithmus (große n): ln C(n, k) fortlaufend
    let lnC = 0;
    for (let k = 0; k <= n; k++) {
      if (k > 0) lnC += Math.log((n - k + 1) / k);
      out.push(Math.exp(lnC + k * Math.log(p) + (n - k) * Math.log(1 - p)));
    }
    return { start: 0, p: out };
  }
  return { start: series.start ?? 0, p: series.values ?? [] };
}
