// Teilchenbild für Elektronengas und Höhe, reine Rechnung ohne Grafik. Ein Leiterstück hat an jeder Stelle s eine Teilchendichte n(s). Die Teilchen
// werden nicht einzeln angetrieben: Je Sekunde treten vorn so viele ein, wie hinten austreten (Fluss). Damit ist der Strom vor und hinter einer
// Lampe immer gleich, auch wenn die Dichte verschieden ist. Wo das Gas dünn oder der Leiter eng ist, laufen die Teilchen schneller.

/** Stützstellen je Leiterstück */
export const N_STUETZ = 32;
/** Teilchen je Meter Leiter bei Normaldruck */
export const DICHTE = 240;
/** Teilchen je Sekunde und Ampere */
export const FLUSS = 36;

/** Teilchendichte zum Druck p (0 bis 1): Unterdruck die Hälfte, Überdruck das Anderthalbfache des Normalen. Stark übertrieben, damit man es sieht */
export const dichte = (p: number): number => DICHTE * (0.5 + p);

/** Aufsummierte Teilchenzahl an den Stützstellen (N_STUETZ + 1 Werte), auf eine ganze Zahl gebracht. dichteAn: Teilchen je Meter bei s (0 bis 1); laenge in m */
export function summen(dichteAn: (s: number) => number, laenge: number, aus: Float32Array): number {
  aus[0] = 0;
  for (let i = 0; i < N_STUETZ; i++) aus[i + 1] = aus[i]! + (dichteAn((i + 0.5) / N_STUETZ) * laenge) / N_STUETZ;
  const n = Math.max(1, Math.round(aus[N_STUETZ]!));
  const f = n / aus[N_STUETZ]!;
  for (let i = 1; i <= N_STUETZ; i++) aus[i]! *= f;
  return n;
}

/** Ort (0 bis 1), bis zu dem c Teilchen liegen: Umkehrung von `summen` */
export function ortVon(c: number, su: Float32Array): number {
  let lo = 0, hi = N_STUETZ;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (su[m]! <= c) lo = m; else hi = m; }
  const d = su[hi]! - su[lo]!;
  return (lo + (d > 0 ? Math.min(1, (c - su[lo]!) / d) : 0)) / N_STUETZ;
}

/** Fester Zufallswert von 0 bis 1 je Teilchen */
export function streu(k: number, salz: number): number {
  const x = Math.sin(k * 127.1 + salz * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
