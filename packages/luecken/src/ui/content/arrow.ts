// Pfeilspitze für Vektoren (Anzeige): gefülltes Dreieck am Ende einer Strecke – reines Modul ohne React.

/** Dreieck an der Spitze `tip` für eine Strecke von `from` nach `tip` (px); len = Länge, wid = halbe Breite */
export function arrowHeadPath(from: readonly [number, number], tip: readonly [number, number], len = 13, wid = 5.5): string {
  const dx = tip[0] - from[0], dy = tip[1] - from[1];
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return "";
  // kurze Pfeile: Spitze höchstens halb so lang wie der Pfeil
  const l = Math.min(len, d * 0.6), w = wid * (l / len);
  const ux = dx / d, uy = dy / d;
  const bx = tip[0] - ux * l, by = tip[1] - uy * l;
  const f = (n: number) => n.toFixed(1);
  return `M ${f(tip[0])} ${f(tip[1])} L ${f(bx - uy * w)} ${f(by + ux * w)} L ${f(bx + uy * w)} ${f(by - ux * w)} Z`;
}
