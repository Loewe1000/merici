// Fester Zufall für Messungen: Aus einer Laufnummer und einem Zähler folgt immer dieselbe Zahl. So zeigt ein Gerät nach dem Neuladen denselben Wert,
// und Tests sind wiederholbar. Ein neuer Versuch (Neustart, noch einmal zählen) erhöht die Laufnummer.

/** gleichverteilt in [0, 1) */
export function zufallszahl(lauf: number, i: number): number {
  let x = (Math.imul(lauf, 0x9e3779b1) + Math.imul(i + 1, 0x85ebca6b)) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** standardnormalverteilt (Mittelwert 0, Streuung 1) */
export function normal(lauf: number, i: number): number {
  const u = Math.max(1e-9, zufallszahl(lauf, i)), v = zufallszahl(lauf + 7919, i);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Poisson-verteilte Zahl mit dem Mittelwert m (Zählstatistik) */
export function poisson(m: number, lauf: number, i: number): number {
  if (m <= 0) return 0;
  if (m < 40) {
    let p = Math.exp(-m), summe = p, k = 0;
    const u = zufallszahl(lauf + 101, i);
    while (u > summe && k < 200) { k++; p *= m / k; summe += p; }
    return k;
  }
  const u = Math.max(1e-9, zufallszahl(lauf + 101, i)), v = zufallszahl(lauf + 211, i);
  return Math.max(0, Math.round(m + Math.sqrt(m) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
}
