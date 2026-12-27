// Wo stehen die Winkelzahlen in einem zerschnittenen Dreieck? Am liebsten im Winkel selbst, ohne eine Linie oder eine andere Zahl zu berühren;
// ist dort kein Platz, außerhalb mit einem Strich. Gerechnet in px, y nach oben.
import type { Punkt } from "../../content/knobel";

export interface Zahlenort { bei: Punkt; /** Strich von der Zahl in den Winkel */ strich: [Punkt, Punkt] | null }
/** halbe Breite und Höhe einer Zahl wie „118°“ in px */
export const ZAHL_B = 19, ZAHL_H = 10;

const minus = (a: Punkt, b: Punkt): Punkt => [a[0] - b[0], a[1] - b[1]], laenge = (a: Punkt) => Math.hypot(a[0], a[1]), einheit = (a: Punkt): Punkt => { const l = laenge(a); return [a[0] / l, a[1] / l]; };
/** Abstand zur Geraden durch a und b, innen positiv */
const innen = (p: Punkt, a: Punkt, b: Punkt) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / laenge(minus(b, a));
const eckpunkte = ([x, y]: Punkt, b: number, h: number): Punkt[] => [[x - b, y - h], [x + b, y - h], [x + b, y + h], [x - b, y + h]];

export function zahlenorte(teile: readonly { ecken: readonly Punkt[]; winkel: readonly number[] }[], ganz: readonly Punkt[], rahmen: { x0: number; x1: number; y0: number; y1: number }): Zahlenort[][] {
  const belegt: Punkt[] = [], striche: [Punkt, Punkt][] = [], orte: (Zahlenort | null)[][] = teile.map(() => [null, null, null]);
  const breite = (w: number) => (w >= 100 ? ZAHL_B : 15);
  const frei = (p: Punkt) => belegt.every((q) => Math.abs(p[0] - q[0]) >= ZAHL_B * 2 - 3 || Math.abs(p[1] - q[1]) >= ZAHL_H * 2);
  const alle = teile.flatMap((t, i) => t.winkel.map((w, k) => ({ i, k, w }))).sort((a, b) => b.w - a.w);
  const drin = (p: Punkt, ecken: readonly Punkt[], b: number, h: number, luft: number) => eckpunkte(p, b, h).every((q) => ecken.every((a, n) => innen(q, a, ecken[(n + 1) % 3]) >= luft));
  const rest: typeof alle = [];
  for (const x of alle) {
    const { ecken } = teile[x.i], P = ecken[x.k], u = einheit(minus(ecken[(x.k + 1) % 3], P)), v = einheit(minus(ecken[(x.k + 2) % 3], P)), m = einheit([u[0] + v[0], u[1] + v[1]]);
    let ort: Punkt | null = null;
    for (let r = 18; r <= 130 && !ort; r += 2) for (const dreh of [0, 0.12, -0.12]) {
      const c = Math.cos(dreh), s = Math.sin(dreh), p: Punkt = [P[0] + r * (m[0] * c - m[1] * s), P[1] + r * (m[0] * s + m[1] * c)];
      if (drin(p, ecken, breite(x.w) - 2, ZAHL_H - 3, 1) && frei(p)) { ort = p; break; }
    }
    if (ort) { belegt.push(ort); orte[x.i][x.k] = { bei: ort, strich: null }; } else rest.push(x);
  }
  const kreuzt = (a: Punkt, b: Punkt, c: Punkt, d: Punkt) => innen(c, a, b) * innen(d, a, b) < 0 && innen(a, c, d) * innen(b, c, d) < 0;
  for (const x of rest) {
    const { ecken } = teile[x.i], P = ecken[x.k], u = einheit(minus(ecken[(x.k + 1) % 3], P)), v = einheit(minus(ecken[(x.k + 2) % 3], P)), m = einheit([u[0] + v[0], u[1] + v[1]]);
    const r = Math.min(30, 0.3 * Math.min(laenge(minus(ecken[(x.k + 1) % 3], P)), laenge(minus(ecken[(x.k + 2) % 3], P)))), fuss: Punkt = [P[0] + m[0] * r, P[1] + m[1] * r];
    let beste: Punkt | null = null, gut = Infinity;
    for (let w = 0; w < 360; w += 10) for (let weit = 24; weit <= 190; weit += 6) {
      const p: Punkt = [fuss[0] + weit * Math.cos((w * Math.PI) / 180), fuss[1] + weit * Math.sin((w * Math.PI) / 180)];
      if (p[0] < rahmen.x0 + ZAHL_B || p[0] > rahmen.x1 - ZAHL_B || p[1] < rahmen.y0 + ZAHL_H || p[1] > rahmen.y1 - ZAHL_H) continue;
      if (!ganz.some((a, n) => eckpunkte(p, ZAHL_B, ZAHL_H).every((q) => innen(q, a, ganz[(n + 1) % 3]) <= -3)) || !frei(p)) continue;
      const note = weit + 40 * striche.filter(([a, b]) => kreuzt(a, b, fuss, p)).length + 25 * belegt.filter((q) => Math.abs(innen(q, fuss, p)) < 12 && (q[0] - fuss[0]) * (p[0] - fuss[0]) + (q[1] - fuss[1]) * (p[1] - fuss[1]) > 0 && laenge(minus(q, fuss)) < weit).length;
      if (note < gut) { gut = note; beste = p; }
    }
    const bei: Punkt = beste ?? [P[0] + m[0] * 30, P[1] + m[1] * 30];
    belegt.push(bei);
    const um = einheit(minus(fuss, bei)), strich: [Punkt, Punkt] | null = beste ? [[bei[0] + um[0] * (Math.abs(um[0]) > 0.7 ? 17 : 11), bei[1] + um[1] * (Math.abs(um[0]) > 0.7 ? 17 : 11)], fuss] : null;
    if (strich) striche.push(strich);
    orte[x.i][x.k] = { bei, strich };
  }
  return orte as Zahlenort[][];
}
