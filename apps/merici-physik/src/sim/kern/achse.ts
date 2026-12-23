// Achsen der Auswertungs-Diagramme (rein, ohne Darstellung): Bereich mit Null, schöne Teilstriche, auch für negative Werte.

export interface Achsbereich { lo: number; hi: number; ticks: number[] }

/** Beträge, die gegenüber `massstab` nur Rechenrauschen sind (z. B. −1,7·10⁻¹⁵ mV als Achsenabschnitt), werden zu genau null */
export const ohneRauschen = (v: number, massstab: number): number => (Math.abs(v) <= 1e-9 * Math.abs(massstab) ? 0 : v);

/** schöne Obergrenze (1, 2, 5 mal Zehnerpotenz) und Teilstriche von 0 bis dahin */
function positiv(max: number, hoechstens: number): { max: number; ticks: number[] } {
  if (!(max > 0)) return { max: 1, ticks: [0, 1] };
  const e = Math.floor(Math.log10(max));
  const f = max / 10 ** e;
  let schritt = (f <= 1 ? 0.2 : f <= 2 ? 0.5 : f <= 5 ? 1 : 2) * 10 ** e;
  // zu viele Teilstriche für die Schriftgröße: gröberen Schritt (2-, 2,5- oder 5-fach) nehmen
  for (const g of [2, 2.5, 2]) { if (Math.ceil(max / schritt - 1e-9) <= hoechstens) break; schritt *= g; }
  const n = Math.ceil(max / schritt - 1e-9);
  return { max: n * schritt, ticks: Array.from({ length: n + 1 }, (_, i) => Number((i * schritt).toPrecision(6))) };
}

/** Achse, die null und alle `werte` enthält. Teilstriche sind ganze Vielfache eines Schritts, die Null ist also genau 0.
 *  Mit `ab` beginnt sie dort statt bei null (z. B. Resonanzkurve ab der kleinsten Frequenz); kleinere Werte bleiben sichtbar */
export function achsbereich(werte: readonly number[], hoechstens = 6, ab = 0): Achsbereich {
  const endlich = werte.filter((v) => Number.isFinite(v));
  const betrag = Math.max(0, ...endlich.map(Math.abs));
  const sauber = endlich.map((v) => ohneRauschen(v, betrag));
  const min = Math.min(ab, ...sauber);
  const max = Math.max(ab, ...sauber) === min && min !== 0 ? min + 1 : Math.max(ab, ...sauber);
  if (min === 0) { const a = positiv(max, hoechstens); return { lo: 0, hi: a.max, ticks: a.ticks }; }
  const spanne = max - min;
  const e = Math.floor(Math.log10(spanne / hoechstens));
  let schritt = 10 ** e;
  const teile = (s: number) => Math.ceil(max / s - 1e-9) - Math.floor(min / s + 1e-9);
  for (const g of [1, 2, 5, 10, 20, 50, 100]) { schritt = g * 10 ** e; if (teile(schritt) <= Math.max(2, hoechstens)) break; }
  const k0 = Math.floor(min / schritt + 1e-9), k1 = Math.ceil(max / schritt - 1e-9);
  const ticks = Array.from({ length: k1 - k0 + 1 }, (_, i) => Number(((k0 + i) * schritt).toPrecision(6)) + 0);
  return { lo: ticks[0]!, hi: ticks[ticks.length - 1]!, ticks };
}
