// Kleine Zufalls-Hilfen für die Klasse-6-Spiele (Bruch-Labyrinth, Zahlenmaschine, Mandala-Maler, Winkel-Detektiv, Kennwert-Jäger).
// Ohne React, damit die Regeln im Test laufen. Zufall wird immer als Funktion übergeben.
export type Rnd = () => number;
export type Stufe = 1 | 2 | 3;

export const ganz = (rnd: Rnd, von: number, bis: number): number => von + Math.floor(rnd() * (bis - von + 1));
export const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
export function misch<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Zahl mit Komma und Minuszeichen (kein Tausenderabstand unter 10 000, sonst schmaler Abstand) */
export function zahlText(n: number): string {
  const s = String(Math.round(n * 1e9) / 1e9);
  const [ganzTeil, rest] = s.replace("-", "").split(".");
  const g = ganzTeil.length > 4 ? ganzTeil.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : ganzTeil;
  return (n < 0 ? "−" : "") + g + (rest ? "," + rest : "");
}
