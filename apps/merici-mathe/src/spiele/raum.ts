// Kleine Vektorrechnung im Raum für die Spiele der Kapitel 6 und 7 (reine Funktionen, ohne React).
import type { Rnd } from "./zufallslabor";

export type V3 = [number, number, number];

export const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mal = (k: number, a: V3): V3 => [k * a[0], k * a[1], k * a[2]];
export const skalar = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const kreuz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const betrag = (a: V3) => Math.sqrt(skalar(a, a));
export const istNull = (a: V3) => a[0] === 0 && a[1] === 0 && a[2] === 0;
/** a und b sind Vielfache voneinander (Kreuzprodukt 0) */
export const parallel = (a: V3, b: V3) => istNull(kreuz(a, b));

/** Zahl mit Komma und echtem Minuszeichen */
export const z = (x: number): string => {
  const r = Math.round(x * 1e6) / 1e6;
  return String(r).replace("-", "−").replace(".", ",");
};
/** Punkt als „(1|2|−3)“ */
export const punktText = (p: V3) => `(${p.map(z).join("|")})`;
/** Punkt mit Name: „A(1|2|−3)“ */
export const benannt = (name: string, p: V3) => name + punktText(p);

export const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
export const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

/** alle ganzzahligen Vektoren mit Beträgen der Komponenten höchstens m (ohne Nullvektor) */
export function gitterVektoren(m: number): V3[] {
  const r: V3[] = [];
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) for (let w = -m; w <= m; w++) if (x || y || w) r.push([x, y, w]);
  return r;
}

export const ggT = (a: number, b: number): number => (b === 0 ? Math.abs(a) : ggT(b, a % b));

/** Spaltenvektor als Formel für RichText ($…$); `roh` = ohne Dollarzeichen */
export const spalte = (v: readonly number[], roh = false): string => {
  const t = "\\begin{pmatrix}" + v.map((x) => String(Math.round(x * 1e6) / 1e6)).join("\\\\") + "\\end{pmatrix}";
  return roh ? t : "$" + t + "$";
};
/** Geradengleichung als Formel: x = p + t · u */
export const geradeTex = (p: readonly number[], u: readonly number[], t = "t") => "$\\vec{x}=" + spalte(p, true) + "+" + t + "\\cdot" + spalte(u, true) + "$";

/** kürzester ganzzahliger Vektor in Richtung a */
export function kuerzen(a: V3): V3 {
  const g = ggT(ggT(a[0], a[1]), a[2]) || 1;
  return [a[0] / g, a[1] / g, a[2] / g];
}
