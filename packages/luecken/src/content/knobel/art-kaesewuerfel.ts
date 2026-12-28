// Brettart „kaesewuerfel“: Ein Würfel mit Marken im Abstand 1 cm auf den Kanten wird mit einem ebenen Schnitt durch drei Marken geteilt. Verlangt ist
// eine bestimmte Schnittfigur. Gerechnet wird mit Brüchen: Ecken als ganze Zahlen über einem gemeinsamen Nenner, Längen als Quadrate.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import { abstand2, ebeneDurch, gleich3, istOrt, kreuz, minus3, skalar, type Ebene3, type V, type V3 } from "./raum";

/** gekürzter Bruch [Zähler, Nenner] */
export type Quadrat = [number, number];
export interface KaesewuerfelBrett { art: "kaesewuerfel"; kante: number; /** Zahl der Ecken der Scheibe */ ecken: number; /** Quadrate aller Abstände der Ecken: 0 zu 1, 0 zu 2 … 1 zu 2 …, Ecken der Reihe nach */ maasse: Quadrat[] }
/** höchstens drei Marken, die älteste zuerst */
export interface KaesewuerfelStand { art: "kaesewuerfel"; punkte: V3[] }
declare module "./typen" {
  interface BrettArten { kaesewuerfel: KaesewuerfelBrett }
  interface StandArten { kaesewuerfel: KaesewuerfelStand }
}

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
/** Marken des Würfels: alle ganzen Punkte auf seinen Kanten */
export const marken = (k: number): V3[] => { const out: V3[] = []; for (let x = 0; x <= k; x++) for (let y = 0; y <= k; y++) for (let z = 0; z <= k; z++) if ([x, y, z].filter((n) => n === 0 || n === k).length > 1) out.push([x, y, z]); return out; };

/** Ebene durch die drei gesetzten Punkte; null = sie liegen auf einer Geraden */
export const ebeneAus = ([a, b, c]: readonly V[]): Ebene3 | null => ebeneDurch(a, b, c);
export interface Schnittfigur { /** Ecken der Reihe nach, mal nenner */ ecken: V3[]; nenner: number }
/** Schnitt der Ebene mit dem Würfel von 0 bis k */
export function schnittfigur(k: number, { n, d }: Ebene3): Schnittfigur {
  const nenner = n.reduce((a, x) => (x ? (a * Math.abs(x)) / ggt(a, x) : a), 1), ecken: V3[] = [], K = k * nenner;
  for (const a of [0, 1, 2]) {
    const [i, j] = [0, 1, 2].filter((x) => x !== a);
    if (n[a]) for (const u of [0, k]) for (const v of [0, k]) {
      const p: V3 = [0, 0, 0];
      p[a] = ((d - n[i] * u - n[j] * v) * nenner) / n[a]; p[i] = u * nenner; p[j] = v * nenner;
      if (p[a] >= 0 && p[a] <= K && !ecken.some((q) => gleich3(p, q))) ecken.push(p);
    }
  }
  // im Kreis ordnen: zwei Nachbarn liegen auf derselben Würfelfläche (die Ebene ist selbst keine)
  const mitte = [0, 1, 2].map((i) => ecken.reduce((s, p) => s + p[i], 0) / ecken.length), e = minus3(ecken[0], mitte), f = kreuz(n, e), l = Math.hypot(...e), m = Math.hypot(...f), w = (p: V) => Math.atan2(skalar(minus3(p, mitte), f) / m, skalar(minus3(p, mitte), e) / l);
  return { ecken: ecken.sort((p, q) => w(p) - w(q)), nenner };
}
export const istFlaeche = ({ n, d }: Ebene3, k: number): boolean => n.filter((x) => x !== 0).length === 1 && (d === 0 || d === k);
export const orte = ({ ecken, nenner }: Schnittfigur): V3[] => ecken.map((p) => p.map((x) => x / nenner) as V3);

export const quadrat = ({ ecken, nenner }: Schnittfigur, i: number, j: number): Quadrat => { const z = abstand2(ecken[i], ecken[j]), n = nenner * nenner, g = ggt(z, n) || 1; return [z / g, n / g]; };
export const maasse = (f: Schnittfigur): Quadrat[] => f.ecken.flatMap((_, i) => f.ecken.slice(i + 1).map((__, j) => quadrat(f, i, i + 1 + j)));
/** Stelle des Paars in maasse */
const stelle = (n: number, i: number, j: number): number => { const [a, b] = i < j ? [i, j] : [j, i]; return a * n - (a * (a + 1)) / 2 + b - a - 1; };
/** Wie liegt die eigene Figur auf der Scheibe? Ecke i kommt auf Ecke liste[i]; null = nicht deckungsgleich. Umdrehen ist erlaubt. */
export function deckung(eigen: readonly Quadrat[], soll: readonly Quadrat[], n: number): number[] | null {
  if (eigen.length !== soll.length) return null;
  for (const r of [1, -1]) for (let s = 0; s < n; s++) {
    const auf = Array.from({ length: n }, (_, i) => (((s + r * i) % n) + n) % n);
    if (auf.every((a, i) => auf.slice(i + 1).every((b, j) => { const p = eigen[stelle(n, i, i + 1 + j)], q = soll[stelle(n, a, b)]; return p[0] === q[0] && p[1] === q[1]; }))) return auf;
  }
  return null;
}
export const seiten = (m: readonly Quadrat[], n: number): Quadrat[] => Array.from({ length: n }, (_, i) => m[stelle(n, i, (i + 1) % n)]);
/** „4,5“, ganze Längen ohne Komma */
export const cm = ([z, n]: Quadrat): string => { const l = Math.sqrt(z / n); return Math.abs(l - Math.round(l)) < 1e-9 ? String(Math.round(l)) : l.toFixed(1).replace(".", ","); };
/** Die Scheibe flach auf dem Tisch: ebene Ecken aus den Abständen, erste Seite waagerecht */
export function flachGelegt(m: readonly Quadrat[], n: number): [number, number][] {
  const q = (i: number, j: number) => (i === j ? 0 : ((x) => x[0] / x[1])(m[stelle(n, i, j)])), a = Math.sqrt(q(0, 1));
  return Array.from({ length: n }, (_, i) => { const x = (q(0, i) + a * a - q(1, i)) / (2 * a); return [x, Math.sqrt(Math.max(0, q(0, i) - x * x))]; });
}
export const ECKNAMEN = ["", "", "", "Dreieck", "Viereck", "Fünfeck", "Sechseck"];

const ort = (p: V) => `(${p.join(" | ")})`;
knobelArt("kaesewuerfel", {
  leer: () => ({ art: "kaesewuerfel", punkte: [] }),
  istStand: (w) => Array.isArray(w.punkte) && w.punkte.length <= 3 && w.punkte.every((p) => istOrt(p, 0, 9)),
  passt: (b, s) => s.punkte.every((p, i) => p.every((x) => x <= b.kante) && p.filter((x) => x === 0 || x === b.kante).length > 1 && !s.punkte.slice(0, i).some((q) => gleich3(p, q))),
  fehlt: (b, s) => {
    const n = 3 - s.punkte.length;
    if (n) return `Für einen Schnitt ${n === 1 ? "fehlt noch 1 Punkt" : `fehlen noch ${n} Punkte`}.`;
    const e = ebeneAus(s.punkte);
    return !e ? "Deine Punkte liegen auf einer Geraden. So ist noch kein Schnitt festgelegt." : istFlaeche(e, b.kante) ? "Dein Schnitt läuft genau an einer Würfelfläche entlang und schneidet nichts ab." : null;
  },
  brettText: (b) => `Würfel mit ${b.kante} cm langen Kanten und Marken im Abstand 1 cm. Drei Marken legen einen ebenen Schnitt fest. Gesucht ist ein ${ECKNAMEN[b.ecken]} mit den Seiten ${seiten(b.maasse, b.ecken).map(cm).join("; ")} in cm.`,
  standText: (b, s) => { const e = s.punkte.length === 3 ? ebeneAus(s.punkte) : null; return `${s.punkte.map(ort).join(", ") || "kein Punkt gesetzt"}${e && !istFlaeche(e, b.kante) ? `, Schnitt ist ein ${ECKNAMEN[schnittfigur(b.kante, e).ecken.length]}` : ""}`; },
  nachbarn: (b, l) => l.punkte.flatMap((p, i) => marken(b.kante).filter((q) => abstand2(p, q) === 1 && !l.punkte.some((r) => gleich3(r, q))).map((q) => ({ ...l, punkte: l.punkte.map((r, k) => (k === i ? q : r)) }))),
  teile: (s) => s.punkte.map((p) => p.join("")),
  maengel: (b) => (b.ecken >= 3 && b.ecken <= 6 && b.maasse.length === (b.ecken * (b.ecken - 1)) / 2 && b.kante >= 3 && b.kante <= 6 ? [] : ["Käsewürfel: 3 bis 6 Ecken mit allen Abständen, Kante 3 bis 6"]),
});
/** Der Schnitt ist deckungsgleich mit der Scheibe */
knobelRegel("kaesewuerfel.scheibe", (v) => {
  const b = v.brett as unknown as KaesewuerfelBrett, e = ebeneAus((v.stand as unknown as KaesewuerfelStand).punkte)!, f = schnittfigur(b.kante, e), n = f.ecken.length, m = maasse(f);
  if (n !== b.ecken) return `Dein Schnitt ist ein ${ECKNAMEN[n]}. Gesucht ist ein ${ECKNAMEN[b.ecken]}.`;
  if (deckung(m, b.maasse, n)) return null;
  const meine = seiten(m, n).map(cm), soll = seiten(b.maasse, n).map(cm), sortiert = (l: string[]) => [...l].sort().join();
  return sortiert(meine) === sortiert(soll) ? `Das ${ECKNAMEN[n]} hat die richtigen Seiten, aber eine andere Form.` : `${ECKNAMEN[n]} stimmt, die Maße nicht. Deine Seiten: ${meine.join("; ")}.`;
});
