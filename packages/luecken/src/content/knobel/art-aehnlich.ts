// Brettart „aehnlich“: ein Blatt Papier auf Gitterpunkten mit geraden Schnitten in Dreiecke zerlegen, die alle dieselbe Form, aber verschiedene Größen haben.
// Ein Schnitt geht von einem Gitterpunkt am Rand eines Teils zu einem anderen am Rand desselben Teils und macht daraus zwei. Alles in ganzen Zahlen.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export type Schnitt = [x1: number, y1: number, x2: number, y2: number];
export interface AehnlichBrett { art: "aehnlich"; blatt: Zelle[]; teile: number; /** halbe Quadrate sind verlangt */ halb?: true }
export interface AehnlichStand { art: "aehnlich"; schnitte: Schnitt[] }
declare module "./typen" {
  interface BrettArten { aehnlich: AehnlichBrett }
  interface StandArten { aehnlich: AehnlichStand }
}
type P = readonly [number, number];

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
const kreuz = (a: P, b: P, c: P): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const quad = (a: P, b: P): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const gleich = (a: P, b: P): boolean => a[0] === b[0] && a[1] === b[1];
const zwischen = (a: P, b: P, p: P): boolean => kreuz(a, b, p) === 0 && Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
/** doppelte Fläche */
export const flaeche2 = (t: readonly P[]): number => Math.abs(t.reduce((s, p, i) => { const q = t[(i + 1) % t.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
/** ohne Punkte, die nur auf einer Seite liegen */
const eckenVon = (t: readonly P[]): Zelle[] => t.filter((p, i) => kreuz(t[(i + t.length - 1) % t.length], p, t[(i + 1) % t.length]) !== 0).map(([x, y]): Zelle => [x, y]);
/** alle Gitterpunkte auf dem Rand, der Reihe nach */
export const randpunkte = (t: readonly P[]): Zelle[] => t.flatMap((a, i): Zelle[] => { const b = t[(i + 1) % t.length], g = ggt(b[0] - a[0], b[1] - a[1]); return Array.from({ length: g }, (_, k): Zelle => [a[0] + ((b[0] - a[0]) / g) * k, a[1] + ((b[1] - a[1]) / g) * k]); });
/** liegt der Punkt (in halben Kästchen) wirklich im Inneren? */
function innen(t: readonly P[], [x, y]: P): boolean {
  let drin = false;
  for (let i = 0; i < t.length; i++) {
    const a: P = [2 * t[i][0], 2 * t[i][1]], n = t[(i + 1) % t.length], b: P = [2 * n[0], 2 * n[1]];
    if (zwischen(a, b, [x, y])) return false;
    if ((a[1] > y) !== (b[1] > y) && (kreuz(a, b, [x, y]) > 0) === (b[1] > a[1])) drin = !drin;
  }
  return drin;
}
/** teilt der Schnitt genau dieses Teil? */
export function teile2(t: readonly P[], a: P, b: P): [Zelle[], Zelle[]] | null {
  const r = randpunkte(t), i = r.findIndex((p) => gleich(p, a)), j = r.findIndex((p) => gleich(p, b));
  if (i < 0 || j < 0 || i === j || !innen(t, [a[0] + b[0], a[1] + b[1]])) return null;
  for (let k = 0; k < r.length; k++) {
    const c = r[k], d = r[(k + 1) % r.length];
    if (k !== i && k !== j && zwischen(a, b, c)) return null;
    if (kreuz(a, b, c) * kreuz(a, b, d) < 0 && kreuz(c, d, a) * kreuz(c, d, b) < 0) return null;
  }
  const [von, bis] = i < j ? [i, j] : [j, i];
  return [eckenVon(r.slice(von, bis + 1)), eckenVon([...r.slice(bis), ...r.slice(0, von + 1)])];
}
/** Teile nach allen Schnitten; null = ein Schnitt trifft kein Teil */
export function teileVon(brett: AehnlichBrett, schnitte: readonly Schnitt[]): Zelle[][] | null {
  let teile: Zelle[][] = [brett.blatt];
  for (const [a, b, c, d] of schnitte) {
    const wo = teile.findIndex((t) => teile2(t, [a, b], [c, d]));
    if (wo < 0) return null;
    teile = [...teile.slice(0, wo), ...teile2(teile[wo], [a, b], [c, d])!, ...teile.slice(wo + 1)];
  }
  return teile;
}
/** Form eines Dreiecks: Quadrate der Seiten, gekürzt, der Größe nach. Ähnliche Dreiecke haben dieselbe. */
export function formVon(t: readonly P[]): string { const s = [quad(t[0], t[1]), quad(t[1], t[2]), quad(t[2], t[0])].sort((a, b) => a - b), g = ggt(ggt(s[0], s[1]), s[2]); return s.map((n) => n / g).join(":"); }

const ort = (p: P) => `(${p[0]} | ${p[1]})`;
knobelArt("aehnlich", {
  leer: () => ({ art: "aehnlich", schnitte: [] }),
  istStand: (w) => Array.isArray(w.schnitte) && w.schnitte.length <= 8 && w.schnitte.every((q) => Array.isArray(q) && q.length === 4 && q.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (b, s) => s.schnitte.length < b.teile && teileVon(b, s.schnitte) !== null,
  fehlt: (b, s) => { const n = s.schnitte.length + 1; return n < b.teile ? (n === 1 ? "Das Blatt ist noch ganz." : `Das sind ${n} Teile. Gesucht sind ${b.teile}.`) : null; },
  brettText: (b) => `Blatt mit den Ecken ${b.blatt.map(ort).join(", ")}. Mit geraden Schnitten von Gitterpunkt zu Gitterpunkt in ${b.teile} ${b.halb ? "halbe Quadrate" : "ähnliche Dreiecke"} zerlegen, alle verschieden groß.`,
  standText: (_, s) => s.schnitte.map(([a, c, d, e]) => `${ort([a, c])} nach ${ort([d, e])}`).join("; ") || "leer",
  nachbarn: (b, l) => {
    const vorher = l.schnitte.slice(0, -1), out: AehnlichStand[] = [];
    for (const t of teileVon(b, vorher) ?? []) { const r = randpunkte(t); for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) if (teile2(t, r[i], r[j])) out.push({ art: "aehnlich", schnitte: [...vorher, [...r[i], ...r[j]] as Schnitt] }); }
    return out.slice(0, 60);
  },
  teile: (s) => s.schnitte.map(([a, b, c, d]) => [`${a}|${b}`, `${c}|${d}`].sort().join(" ")),
  maengel: (b) => (flaeche2(b.blatt) && b.blatt.every(([x, y]) => x >= 0 && y >= 0) ? [] : ["Dreiecksfamilie: Das Blatt liegt nicht im Feld."]),
});

/** Alle Teile sind Dreiecke derselben Form (mit halb: halbe Quadrate) und alle verschieden groß. stellen = Ecken der Teile, um die es geht (Nummer des Teils zuerst) */
knobelRegel("aehnlich.familie", (v: Versuch) => {
  const b = v.brett as Brett as AehnlichBrett, teile = teileVon(b, (v.stand as AehnlichStand).schnitte) ?? [], nr = (l: number[]) => l.map((i) => [i]);
  const viele = teile.flatMap((t, i) => (t.length === 3 ? [] : [i]));
  if (viele.length) return { text: viele.length === 1 ? "Ein Teil ist kein Dreieck." : `${viele.length} Teile sind keine Dreiecke.`, stellen: nr(viele) };
  const formen = teile.map(formVon);
  if (b.halb) { const falsch = formen.flatMap((f, i) => (f === "1:1:2" ? [] : [i])); if (falsch.length) return { text: falsch.length === 1 ? "Ein Dreieck ist kein halbes Quadrat." : `${falsch.length} Dreiecke sind keine halben Quadrate.`, stellen: nr(falsch) }; }
  const zahl = (f: string) => formen.filter((q) => q === f).length, haupt = [...formen].sort((p, q) => zahl(q) - zahl(p))[0], anders = formen.flatMap((f, i) => (f === haupt ? [] : [i]));
  if (anders.length) return anders.length === 1 && teile.length > 2 ? { text: "Ein Dreieck hat eine andere Form als die anderen.", stellen: nr(anders) } : zahl(haupt) > 1 && zahl(haupt) > anders.length ? { text: `${anders.length} Dreiecke haben eine andere Form.`, stellen: nr(anders) } : "Die Dreiecke haben nicht alle dieselbe Form.";
  const f = teile.map(flaeche2), doppelt = f.flatMap((x, i) => (f.indexOf(x) !== f.lastIndexOf(x) ? [i] : [])).filter((i, _, l) => f[i] === f[l[0]]);
  return doppelt.length ? { text: doppelt.length === 2 ? "Zwei Dreiecke sind gleich groß." : `${doppelt.length} Dreiecke sind gleich groß.`, stellen: nr(doppelt) } : null;
});
