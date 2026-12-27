// Brettart „regression“: Messungen auf einem Gitter, gestrichelt die Gerade, die herauskommen soll. form neu = zwei Messungen dazusetzen, schieben = Punkte um 1
// hoch oder runter, teilen = jede Messung bekommt die eine oder die andere Seite. Die eigene Regressionsgerade kommt erst nach „Prüfen“.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface Zielgerade { /** Vielfache von 0,5 */ m: number; c: number }
export interface RegressionBrett {
  art: "regression"; form: "neu" | "schieben" | "teilen";
  /** Gitter 0 bis 8 und 0 bis 6 */
  punkte: Zelle[];
  /** teilen: eine je Seite */
  ziele: Zielgerade[];
  /** teilen: Namen der beiden Seiten */
  namen?: string[];
}
export interface RegressionStand { art: "regression"; /** neu: dazugesetzte Messungen */ neu: Zelle[]; /** je Messung: schieben −1, 0, 1; teilen 0 = übrig, 1, 2 */ wert: number[] }
declare module "./typen" {
  interface BrettArten { regression: RegressionBrett }
  interface StandArten { regression: RegressionStand }
}
export const XMAX = 8, YMAX = 6, ZWEI = 2;

/** Zähler und Nenner der Regressionsgeraden, alles ganze Zahlen; null = keine Gerade */
export function regression(punkte: readonly (readonly number[])[]): { m: number; c: number; n: number } | null {
  let x = 0, y = 0, xx = 0, xy = 0;
  for (const [a, b] of punkte) { x += a; y += b; xx += a * a; xy += a * b; }
  const k = punkte.length, n = k * xx - x * x;
  return n ? { m: k * xy - x * y, c: y * xx - x * xy, n } : null;
}
export const trifft = (g: ReturnType<typeof regression>, z: Zielgerade): boolean => !!g && 2 * g.m === 2 * z.m * g.n && 2 * g.c === 2 * z.c * g.n;
const rund = (n: number, stellen: number) => Number(n.toFixed(stellen)) || 0;
/** „y = −0,5 · x + 3“ */
export function gerade(m: number, c: number, stellen = 2): string {
  const a = rund(m, stellen), b = rund(c, stellen), vorn = a === 0 ? "" : a === 1 ? "x" : a === -1 ? "−x" : `${formatNumber(a)} · x`;
  return `y = ${vorn ? `${vorn}${b ? ` ${b < 0 ? "−" : "+"} ${formatNumber(Math.abs(b))}` : ""}` : formatNumber(b)}`;
}
/** Text einer Geraden, die das Ziel verfehlt: so viele Stellen, dass sie nie aussieht wie das Ziel */
export function danebenText(g: NonNullable<ReturnType<typeof regression>>, z: Zielgerade): string {
  for (let s = 2; s < 6; s++) { const t = gerade(g.m / g.n, g.c / g.n, s); if (t !== gerade(z.m, z.c)) return t; }
  return gerade(g.m / g.n, g.c / g.n, 6);
}
/** Punkte, aus denen die Gerade der Seite entsteht */
export function punkteVon(b: RegressionBrett, s: RegressionStand, seite = 0): Zelle[] {
  if (b.form === "neu") return [...b.punkte, ...s.neu];
  return b.form === "schieben" ? b.punkte.map(([x, y], i): Zelle => [x, y + s.wert[i]]) : b.punkte.filter((_, i) => s.wert[i] === seite + 1);
}
export const verschoben = (s: RegressionStand): number => s.wert.filter((w) => w !== 0).length;
const punkt = (p: readonly number[]) => `(${p[0]} | ${p[1]})`, im = (p: readonly number[]) => p[0] >= 0 && p[0] <= XMAX && p[1] >= 0 && p[1] <= YMAX, gleich = (p: readonly number[], q: readonly number[]) => p[0] === q[0] && p[1] === q[1];
const namen = (b: RegressionBrett) => b.namen ?? ["A", "B"];

knobelArt("regression", {
  leer: (b) => ({ art: "regression", neu: [], wert: b.form === "neu" ? [] : b.punkte.map(() => 0) }),
  istStand: (w) => Array.isArray(w.neu) && w.neu.length <= 6 && w.neu.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n)) && im(p)) && Array.isArray(w.wert) && w.wert.length <= 20 && w.wert.every((n) => Number.isInteger(n) && n >= -1 && n <= 2),
  passt: (b, s) => (b.form === "neu"
    ? !s.wert.length && s.neu.length <= ZWEI && s.neu.every((p, i) => !b.punkte.some((q) => gleich(p, q)) && !s.neu.slice(0, i).some((q) => gleich(p, q)))
    : !s.neu.length && s.wert.length === b.punkte.length && s.wert.every((w, i) => (b.form === "schieben" ? w < 2 && im([b.punkte[i][0], b.punkte[i][1] + w]) : w >= 0))),
  fehlt: (b, s) => {
    if (b.form === "neu") return s.neu.length === ZWEI ? null : s.neu.length ? "Es fehlt noch ein Punkt." : "Setz erst zwei Punkte.";
    if (b.form === "schieben") return verschoben(s) ? null : "Verschieb erst einen Punkt.";
    const rest = s.wert.filter((w) => !w).length, wenig = [1, 2].find((k) => s.wert.filter((w) => w === k).length < 2);
    return rest > 1 ? `${rest} Messungen sind noch nicht verteilt. Höchstens eine darf übrig bleiben.` : wenig ? `Für eine Gerade braucht ${namen(b)[wenig - 1]} mindestens zwei Messungen.` : null;
  },
  brettText: (b) => `Messungen: ${b.punkte.map(punkt).join(", ")}. Gesucht: ${b.ziele.map((z, i) => `${b.form === "teilen" ? `${namen(b)[i]} ` : ""}${gerade(z.m, z.c)}`).join("; ")}.`,
  standText: (b, s) => (b.form === "neu" ? s.neu.map(punkt).join(", ") || "noch kein Punkt"
    : b.form === "schieben" ? b.punkte.flatMap((p, i) => (s.wert[i] ? [`${punkt(p)} ${s.wert[i] > 0 ? "hoch" : "runter"}`] : [])).join(", ") || "nichts verschoben"
    : [1, 2, 0].map((k) => `${k ? namen(b)[k - 1] : "übrig"} ${b.punkte.filter((_, i) => s.wert[i] === k).map(punkt).join(", ") || "nichts"}`).join("; ")),
  nachbarn: (b, l) => (b.form === "neu"
    ? l.neu.flatMap((p, i) => [-1, 1].flatMap((d) => { const q: Zelle = [p[0], p[1] + d]; return im(q) && ![...b.punkte, ...l.neu].some((r) => gleich(r, q)) ? [{ ...l, neu: l.neu.map((r, k) => (k === i ? q : r)) }] : []; }))
    : l.wert.flatMap((w, i) => (b.form === "schieben" ? (w ? [{ ...l, wert: l.wert.map((v, k) => (k === i ? 0 : v)) }] : []) : w ? [{ ...l, wert: l.wert.map((v, k) => (k === i ? 3 - v : v)) }] : []))),
  teile: (s) => [...s.neu.map(String), ...s.wert.map((w, i) => `${i}:${w}`)],
});

/** Jede Regressionsgerade liegt genau auf ihrer gestrichelten */
knobelRegel("regression.trifft", (v) => {
  const b = v.brett as Brett as RegressionBrett, s = v.stand as RegressionStand;
  for (const [i, z] of b.ziele.entries()) {
    const g = regression(punkteVon(b, s, i));
    if (!trifft(g, z)) return `${b.form === "teilen" ? `Die Gerade von ${namen(b)[i]}` : "Deine Gerade"} ist ${g ? danebenText(g, z) : "nicht bestimmt"}. Gesucht ist ${gerade(z.m, z.c)}.`;
  }
  return null;
});
/** schieben: mit genau soll verschobenen Punkten (mit weiter: true eine Zwischenmeldung) */
knobelRegel("regression.wenige", (v, { soll }) => { const n = verschoben(v.stand as RegressionStand); return n > (soll as number) ? `Die Gerade stimmt. Du hast ${n} Punkte verschoben, es geht mit weniger.` : null; });
