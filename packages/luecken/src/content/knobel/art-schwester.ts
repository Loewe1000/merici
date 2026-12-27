// Brettart „schwester“: ein Dreieck mit derselben Form wie ein graues, aber in anderer Größe. Verglichen werden nur Quadrate von Längen, alles ganzzahlig.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { drehsinn, gitterOrt, laengenQuadrat, rundNeben } from "./laengen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface SchwesterBrett {
  art: "schwester"; xMax: number; yMax: number; grau: Zelle[];
  /** so viel mal die Fläche des grauen; fehlt = eine Ecke des grauen Dreiecks versetzen, jede andere Größe zählt */ mal?: number;
  /** eine Ecke des eigenen Dreiecks steht fest */ fest?: Zelle;
}
export interface SchwesterStand { art: "schwester"; ecken: Zelle[] }
declare module "./typen" {
  interface BrettArten { schwester: SchwesterBrett }
  interface StandArten { schwester: SchwesterStand }
}

/** eigenes Dreieck mit der festen Ecke */
export const eigeneEcken = (b: SchwesterBrett, s: SchwesterStand): Zelle[] => (b.fest ? [b.fest, ...s.ecken] : s.ecken);
export const doppelteGroesse = ([a, b, c]: readonly Punkt[]): number => Math.abs(drehsinn(a, b, c));
const seitenquadrate = ([a, b, c]: readonly Punkt[]) => [laengenQuadrat(a, b), laengenQuadrat(b, c), laengenQuadrat(c, a)].sort((x, y) => x - y);
/** gleiche Form? Seitenverhältnisse über Kreuz verglichen */
export const gleicheForm = (d: readonly Punkt[], e: readonly Punkt[]): boolean => { const s = seitenquadrate(d), u = seitenquadrate(e); return s[0] * u[1] === s[1] * u[0] && s[0] * u[2] === s[2] * u[0]; };
/** „2,5-mal“, „≈ 0,9-mal“; gerundet nie so, dass es wie das Gesuchte aussieht */
const malText = (z: number, n: number, mal: number): string => (Number.isInteger((z / n) * 100) ? `${formatNumber(z / n)}-mal` : `≈ ${rundNeben(z / n, mal)}-mal`);
const soll = (mal: number) => (mal === 2 ? "Gesucht ist das Doppelte." : mal === 5 ? "Gesucht ist das Fünffache." : `Gesucht ist ${mal}-mal so viel.`);

const lies = (v: Versuch) => { const b = v.brett as Brett as SchwesterBrett, d = eigeneEcken(b, v.stand as SchwesterStand); return { b, d: d.length === 3 && doppelteGroesse(d) ? d : null }; };
const anzahl = (b: SchwesterBrett) => (b.fest ? 2 : 3);
knobelArt("schwester", {
  leer: (b) => ({ art: "schwester", ecken: b.mal ? [] : b.grau }),
  istStand: (w) => Array.isArray(w.ecken) && w.ecken.length <= 3 && w.ecken.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (b, s) => { const d = eigeneEcken(b, s); return s.ecken.length <= anzahl(b) && d.every(([x, y], i) => x <= b.xMax && y <= b.yMax && !d.slice(0, i).some((q) => gleicherPunkt(q, [x, y]))) && (!!b.mal || (s.ecken.length === 3 && s.ecken.filter((p, i) => !gleicherPunkt(p, b.grau[i])).length <= 1)); },
  fehlt: (b, s) => {
    if (!b.mal && s.ecken.every((p, i) => gleicherPunkt(p, b.grau[i]))) return "Versetze zuerst eine Ecke.";
    const n = anzahl(b) - s.ecken.length;
    return n > 0 ? `Dein Dreieck braucht noch ${["eine Ecke", "zwei Ecken", "drei Ecken"][n - 1]}.` : doppelteGroesse(eigeneEcken(b, s)) ? null : "Die drei Ecken liegen auf einer Linie. Das ist kein Dreieck.";
  },
  brettText: (b) => `Gitter von (0|0) bis (${b.xMax}|${b.yMax}). ${b.mal ? "Graues Dreieck" : "Dreieck"} ${b.grau.map(gitterOrt).join(", ")}.${b.fest ? ` Feste Ecke des eigenen Dreiecks: ${gitterOrt(b.fest)}.` : ""}`,
  standText: (_, s) => s.ecken.map(gitterOrt).join(", ") || "leer",
  nachbarn: (b, l) => l.ecken.flatMap((p, i) => (b.mal || !gleicherPunkt(p, b.grau[i]) ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : []).flatMap(([dx, dy]) => { const q: Zelle = [p[0] + dx, p[1] + dy], s: SchwesterStand = { ...l, ecken: l.ecken.map((r, k): Zelle => (k === i ? q : r)) }; return q[0] >= 0 && q[1] >= 0 && q[0] <= b.xMax && q[1] <= b.yMax && doppelteGroesse(eigeneEcken(b, s)) ? [s] : []; })),
  teile: (s) => s.ecken.map(String),
  verraet: (b, l, tipp) => l.ecken.filter((p) => b.mal || !b.grau.some((q) => gleicherPunkt(p, q))).every((p) => tipp.includes(gitterOrt(p))),
});
/** eigene Fläche, verglichen mit der grauen */
knobelMessung("schwester.mal", (v) => { const { b, d } = lies(v); return d && malText(doppelteGroesse(d), doppelteGroesse(b.grau), b.mal ?? 1); });
knobelRegel("schwester.passt", (v) => {
  const { b, d } = lies(v);
  if (!d) return "Das ist kein Dreieck.";
  const ist = doppelteGroesse(d), grau = doppelteGroesse(b.grau), form = gleicheForm(b.grau, d);
  if (!b.mal) return !form ? "Dein Dreieck hat eine andere Form als vorher." : ist === grau ? "Dein Dreieck ist genauso groß wie vorher. Gesucht ist eine andere Größe." : null;
  if (form && ist === b.mal * grau) return null;
  if (form) return ist === grau ? `Die Form stimmt. Dein Dreieck ist genauso groß wie das graue. ${soll(b.mal)}` : `Die Form stimmt. Dein Dreieck hat ${malText(ist, grau, b.mal)} so viel Fläche. ${soll(b.mal)}`;
  return ist === b.mal * grau ? "Deine Fläche stimmt, die Form noch nicht." : "Dein Dreieck hat eine andere Form als das graue.";
});
