// Rechnen im Raum für alle Bretter der Familie RAUM: Vektoren, Ebene durch drei Punkte, Schnitt einer Ebene mit einem Quader.
// Koordinaten wie in der Schule: x₁ nach vorn, x₂ nach rechts, x₃ nach oben. Ohne React, läuft auch auf dem Server.
export type V3 = [x1: number, x2: number, x3: number];
/** Punkt oder Vektor zum Lesen */
export type V = readonly number[];

export const gleich3 = (a: V, b: V): boolean => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const plus3 = (a: V, b: V): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a − b, also der Vektor von b nach a */
export const minus3 = (a: V, b: V): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mal3 = (a: V, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const skalar = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const kreuz = (a: V, b: V): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const laenge3 = (a: V): number => Math.hypot(a[0], a[1], a[2]);
/** Quadrat des Abstands, bei ganzen Zahlen genau */
export const abstand2 = (a: V, b: V): number => { const d = minus3(a, b); return skalar(d, d); };
export const spat = (a: V, b: V, c: V): number => skalar(a, kreuz(b, c));
/** Liegen die vier Punkte in einer Ebene? */
export const inEinerEbene = (a: V, b: V, c: V, d: V): boolean => spat(minus3(b, a), minus3(c, a), minus3(d, a)) === 0;

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
/** ganzzahliger Vektor so kurz wie möglich, Richtung bleibt */
export const gekuerzt = (v: V): V3 => { const g = ggt(ggt(v[0], v[1]), v[2]) || 1; return [v[0] / g, v[1] / g, v[2] / g].map((x) => x || 0) as V3; };

/** Ebene n · x = d */
export interface Ebene3 { n: V3; d: number }
/** null = die drei Punkte liegen auf einer Geraden */
export function ebeneDurch(a: V, b: V, c: V): Ebene3 | null {
  const n = gekuerzt(kreuz(minus3(b, a), minus3(c, a)));
  return n.every((x) => x === 0) ? null : { n, d: skalar(n, a) };
}
/** Vieleck, in dem die Ebene den Quader von … bis … schneidet, Ecken der Reihe nach; weniger als drei = kein Schnitt */
export function schnittvieleck({ n, d }: Ebene3, von: V, bis: V): V3[] {
  const ecke = (i: number): V3 => [0, 1, 2].map((k) => ((i >> k) & 1 ? bis[k] : von[k])) as V3, out: V3[] = [];
  const dazu = (p: V3) => { if (!out.some((q) => abstand2(p, q) < 1e-12)) out.push(p); };
  for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) {
    if ((i >> k) & 1) continue;
    const a = ecke(i), b = ecke(i | (1 << k)), fa = skalar(n, a) - d, fb = skalar(n, b) - d;
    if (Math.abs(fa) < 1e-9) dazu(a);
    if (Math.abs(fb) < 1e-9) dazu(b);
    if (fa * fb < -1e-12) { const t = fa / (fa - fb); dazu(plus3(a, mal3(minus3(b, a), t))); }
  }
  if (out.length < 3) return out;
  const m = mal3(out.reduce((s, p) => plus3(s, p), [0, 0, 0] as V3), 1 / out.length), u = minus3(out[0], m), w = kreuz(n, u), lu = laenge3(u), lw = laenge3(w);
  const winkel = (p: V) => { const v = minus3(p, m); return Math.atan2(skalar(v, w) / lw, skalar(v, u) / lu); };
  return out.sort((p, q) => winkel(p) - winkel(q));
}

const zahl = (n: number): string => String(n).replace("-", "−").replace(".", ",");
/** „(2 | −1 | 0)“, bricht nie um */
export const ortText = (p: V): string => `(${p.map(zahl).join("\u00a0|\u2060\u00a0")})`;
/** kurz für enge Knöpfe: „2|−1|0“ */
export const ortKurz = (p: V): string => p.map(zahl).join("|");
/** zum Vorlesen: „2, minus 1, 0“ */
export const ortLaut = (p: V): string => p.map((n) => String(n).replace("-", "minus ")).join(", ");
/** streng: genau drei ganze Zahlen zwischen von und bis (für istStand) */
export const istOrt = (w: unknown, von: number, bis: number): w is V3 => Array.isArray(w) && w.length === 3 && w.every((n) => typeof n === "number" && Number.isInteger(n) && n >= von && n <= bis);
