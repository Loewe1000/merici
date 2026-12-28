// Gerundete Messwerte in Meldungen: nie so gerundet, dass ein verfehltes Ziel wie erreicht aussieht (0,297 bei Ziel 0,3 bleibt 0,297).
/** Kommazahl mit höchstens stellen Nachkommastellen, ohne Nullen am Ende; so viele mehr wie nötig, damit sie auf derselben Seite von ziel liegt */
export function knapp(wert: number, ziel = NaN, stellen = 2): string {
  for (let s = stellen; s < 7; s++) {
    const r = Number(wert.toFixed(s));
    if (Number.isNaN(ziel) || Math.abs(wert - ziel) < 1e-9 || Math.sign(r - ziel) === Math.sign(wert - ziel)) return komma(r);
  }
  return komma(Number(wert.toFixed(7)));
}
const komma = (x: number): string => String(x || 0).replace("-", "−").replace(".", ",");
