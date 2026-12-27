// Brettart „schienen“: ein Dreieck auf Gitterpunkten, dessen Ecken nur parallel zur Seite gegenüber rutschen. Am Ende liegt es auf einem Umriss.
// Zug = [Nummer der Ecke, x, y] wie bei „eckenzug“. Steine halten Ecken auf, nicht aber Seiten.
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export type Rutsch = [ecke: number, x: number, y: number];
export interface SchienenBrett {
  art: "schienen"; xMax: number; yMax: number; start: Zelle[];
  /** ein Umriss oder mehrere (dann mit Buchstaben) */ umrisse: Zelle[][];
  steine?: Zelle[]; zuege: number;
}
export interface SchienenStand { art: "schienen"; zuege: Rutsch[] }
declare module "./typen" {
  interface BrettArten { schienen: SchienenBrett }
  interface StandArten { schienen: SchienenStand }
}

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
/** Punkte, auf die eine Ecke p rutschen darf, wenn gegenüber die Seite von a nach b liegt; in Reihenfolge der Schiene, p selbst ist dabei */
export function schiene(brett: Pick<SchienenBrett, "xMax" | "yMax" | "steine">, p: Punkt, a: Punkt, b: Punkt): Zelle[] {
  const g = ggt(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / g, dy = (b[1] - a[1]) / g;
  const lauf = (um: 1 | -1) => {
    const out: Zelle[] = [];
    if (!dx && !dy) return out;
    for (let x = p[0] + um * dx, y = p[1] + um * dy; x >= 0 && y >= 0 && x <= brett.xMax && y <= brett.yMax && !brett.steine?.some((s) => gleicherPunkt(s, [x, y])); x += um * dx, y += um * dy) out.push([x, y]);
    return out;
  };
  return [...lauf(-1).reverse(), [p[0], p[1]], ...lauf(1)];
}
export const schieneVon = (brett: SchienenBrett, ecken: readonly Punkt[], i: number): Zelle[] => schiene(brett, ecken[i], ecken[(i + 1) % 3], ecken[(i + 2) % 3]);
/** Alle Stationen: Start, dann nach jedem Zug */
export function rutschWeg(brett: SchienenBrett, zuege: readonly Rutsch[]): Zelle[][] {
  const weg: Zelle[][] = [brett.start];
  for (const [i, x, y] of zuege) weg.push(weg.at(-1)!.map((p, k) => (k === i ? [x, y] : p)));
  return weg;
}
const trifft = (umriss: readonly Punkt[], ecken: readonly Punkt[]): number => ecken.filter((p) => umriss.some((q) => gleicherPunkt(p, q))).length;
/** Nummer des Umrisses, auf dem das Dreieck liegt; -1 = keiner */
export const aufWelchem = (brett: SchienenBrett, ecken: readonly Punkt[]): number => brett.umrisse.findIndex((u) => trifft(u, ecken) === 3);
export const inhaltVon = ([a, b, c]: readonly Punkt[]): number => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;

const zelle = (p: readonly number[]) => `(${p[0]} | ${p[1]})`;
const liste = (l: readonly (readonly number[])[]) => l.map(zelle).join(", ");
knobelArt("schienen", {
  leer: () => ({ art: "schienen", zuege: [] }),
  istStand: (w) => Array.isArray(w.zuege) && w.zuege.length <= 12 && w.zuege.every((z) => Array.isArray(z) && z.length === 3 && z.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (brett, s) => { const weg = rutschWeg(brett, s.zuege); return s.zuege.length <= brett.zuege && s.zuege.every(([i, x, y], k) => i < 3 && !gleicherPunkt(weg[k][i], [x, y]) && schieneVon(brett, weg[k], i).some((p) => gleicherPunkt(p, [x, y]))); },
  fehlt: (_, s) => (s.zuege.length ? null : "Lass zuerst eine Ecke rutschen."),
  brettText: (brett) => `Gitter von (0 | 0) bis (${brett.xMax} | ${brett.yMax}). Dreieck ${liste(brett.start)}. ${brett.umrisse.length > 1 ? brett.umrisse.map((u, i) => `Umriss ${String.fromCharCode(65 + i)} ${liste(u)}`).join("; ") : `Umriss ${liste(brett.umrisse[0])}`}. ${brett.zuege} Züge; jeder verschiebt eine Ecke parallel zur Seite gegenüber.${brett.steine ? ` Steine: ${liste(brett.steine)}.` : ""}`,
  standText: (brett, s) => { const weg = rutschWeg(brett, s.zuege); return s.zuege.map(([i, x, y], k) => `${zelle(weg[k][i])} nach ${zelle([x, y])}`).join("; ") || "leer"; },
  nachbarn: (_, l) => [{ ...l, zuege: l.zuege.slice(0, -1) }],
  teile: (s) => s.zuege.map(String),
  maengel: (brett) => (inhaltVon(brett.start) ? [] : ["Schienen: Das Dreieck am Anfang ist flach."]),
});

knobelRegel("schienen.amZiel", (v: Versuch) => {
  const brett = v.brett as Brett as SchienenBrett, { zuege } = v.stand as SchienenStand, ecken = rutschWeg(brett, zuege).at(-1)!, leer = zuege.length >= brett.zuege;
  if (aufWelchem(brett, ecken) >= 0) return null;
  if (brett.umrisse.length > 1) return leer ? `Dein Dreieck liegt auf keinem Umriss. Alle ${brett.zuege} Züge sind verbraucht.` : "Dein Dreieck liegt auf keinem der vier Umrisse.";
  const n = trifft(brett.umrisse[0], ecken);
  return `Dein Dreieck liegt noch nicht auf dem Umriss. ${leer ? `Alle ${brett.zuege} Züge sind verbraucht.` : n === 0 ? "Keine Ecke stimmt." : n === 1 ? "Eine Ecke stimmt." : "Zwei Ecken stimmen."}`;
});
