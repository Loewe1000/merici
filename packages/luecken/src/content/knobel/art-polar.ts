// Brettart „polar“: Ein Eisbär läuft Schritt für Schritt über eine Karte mit vier Kreisen um den Pol. Ein Schritt im Kreis ist immer gleich lang und führt
// deshalb innen weiter herum als außen. Zwei Bären machen dieselben Schritte. Gerechnet wird in ganzen Grad.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

/** Kreis (1 = 10 m … 4 = 40 m) und Winkel in Grad, 0 = rechts, gegen den Uhrzeigersinn */
export type Pol = [kreis: number, grad: number];
export interface PolarBrett {
  art: "polar";
  /** höchstens so viele Schritte */
  hoechstens: number;
  /** so weit führt ein Schritt auf dem kleinsten Kreis herum: 360 (62,8 m) oder 180 (31,4 m) */
  grad: 360 | 180;
  baeren: { start: Pol; ziel: Pol }[];
  /** unterwegs zu holen; das Ziel ist dann eine Höhle */
  fisch?: Pol;
}
/** Schritte: 0 zum Pol, 1 nach außen, 2 links herum, 3 rechts herum */
export interface PolarStand { art: "polar"; schritte: number[] }
declare module "./typen" {
  interface BrettArten { polar: PolarBrett }
  interface StandArten { polar: PolarStand }
}

export const POLAR_SCHRITTE = ["zum Pol", "nach außen", "links herum", "rechts herum"];
const rund = (g: number) => ((g % 360) + 360) % 360;
/** Winkel zwischen zwei Richtungen, höchstens 180 */
export const abstandGrad = (a: number, b: number): number => { const d = rund(a - b); return Math.min(d, 360 - d); };
/** Orte nach jedem Schritt, vorn der Start (Winkel laufen weiter, auch über 360). Endet im Wasser: Kreis 0 oder 5. */
export function polarLauf(brett: PolarBrett, schritte: readonly number[], baer = 0): Pol[] {
  const lauf: Pol[] = [brett.baeren[baer].start];
  for (const s of schritte) {
    const [k, g] = lauf[lauf.length - 1];
    if (k < 1 || k > 4) break;
    lauf.push(s === 0 ? [k - 1, g] : s === 1 ? [k + 1, g] : [k, g + ((s === 2 ? 1 : -1) * brett.grad) / k]);
  }
  return lauf;
}
/** nach so vielen Schritten ist der Fisch geholt, auch mitten im Bogen; null = nie */
export function fischBei(brett: PolarBrett, lauf: readonly Pol[]): number | null {
  if (!brett.fisch) return null;
  const [fk, fg] = brett.fisch;
  for (let i = 1; i < lauf.length; i++) {
    const [k, g] = lauf[i], von = lauf[i - 1][1];
    if (k !== fk) continue;
    const ab = Math.min(von, g), bis = Math.max(von, g);
    if (ab + rund(fg - ab) <= bis) return i;
  }
  return null;
}
const nass = ([k]: Pol) => k < 1 || k > 4;
const ist = (a: Pol, b: Pol) => a[0] === b[0] && abstandGrad(a[1], b[1]) === 0;
const meter = (k: number) => `${k * 10}\u2011m\u2011Kreis`;

knobelArt("polar", {
  leer: () => ({ art: "polar", schritte: [] }),
  istStand: (w) => Array.isArray(w.schritte) && w.schritte.length <= 12 && w.schritte.every((s) => s === 0 || s === 1 || s === 2 || s === 3),
  passt: (brett, s) => s.schritte.length <= brett.hoechstens,
  fehlt: (_, s) => (s.schritte.length ? null : "Drücke zuerst einen Knopf."),
  brettText: (b) => `Karte rund um den Pol mit Kreisen von 10, 20, 30 und 40 m. ${b.baeren.map((x, i) => `${b.baeren.length > 1 ? `Bär ${i + 1}` : "Der Bär"} startet auf dem ${meter(x.start[0])} bei ${x.start[1]}°, Ziel auf dem ${meter(x.ziel[0])} bei ${x.ziel[1]}°.`).join(" ")}${b.fisch ? ` Der Fisch liegt auf dem ${meter(b.fisch[0])} bei ${b.fisch[1]}°.` : ""} Höchstens ${b.hoechstens} Schritte: ${POLAR_SCHRITTE.join(", ")}.`,
  standText: (_, s) => s.schritte.map((k) => POLAR_SCHRITTE[k]).join(", ") || "nichts gedrückt",
  nachbarn: (_, l) => [{ art: "polar", schritte: l.schritte.slice(0, -1) }, ...l.schritte.flatMap((s, i) => [0, 1, 2, 3].filter((k) => k !== s).map((k) => ({ art: "polar" as const, schritte: l.schritte.map((q, j) => (j === i ? k : q)) })))],
  teile: (s) => s.schritte.map((k, i) => `${i}:${k}`),
});

knobelRegel("polar.ziel", (v: Versuch) => {
  if (v.brett.art !== "polar" || v.stand.art !== "polar") return "Die Karte fehlt.";
  const b = v.brett, schritte = v.stand.schritte, laeufe = b.baeren.map((_, i) => polarLauf(b, schritte, i)), zwei = laeufe.length > 1;
  const wasser = Math.min(...laeufe.map((l) => (nass(l[l.length - 1]) ? l.length - 1 : 99)));
  if (wasser < 99) return `Schritt ${wasser} führt ${zwei ? "einen Bären " : ""}ins Wasser.`;
  const enden = laeufe.map((l) => l[l.length - 1]), ziele = b.baeren.map((x) => x.ziel), da = enden.map((e, i) => ist(e, ziele[i]));
  if (zwei) {
    if (da[0] && da[1]) return null;
    const falsch = enden.findIndex((e, i) => e[0] !== ziele[i][0]);
    if (falsch >= 0) return `Der Bär ${falsch ? "ohne" : "mit"} Schal steht auf dem ${meter(enden[falsch][0])}. Sein Fisch liegt auf dem ${meter(ziele[falsch][0])}.`;
    const w = enden.map((e, i) => abstandGrad(e[1], ziele[i][1]));
    return da[0] ? `Der Bär mit Schal ist da. Der andere steht ${w[1]}° neben seinem Fisch.` : da[1] ? `Der Bär ohne Schal ist da. Der andere steht ${w[0]}° neben seinem Fisch.` : `Der Bär mit Schal steht ${w[0]}° neben seinem Fisch, der andere ${w[1]}°.`;
  }
  const [e, z] = [enden[0], ziele[0]], hoehle = !!b.fisch;
  if (da[0]) return hoehle && fischBei(b, laeufe[0]) === null ? "Der Eisbär steht in der Höhle, aber ohne Fisch." : null;
  if (e[0] !== z[0]) return `Der Eisbär steht auf dem ${meter(e[0])}. ${hoehle ? "Die Höhle" : "Der Fisch"} liegt auf dem ${meter(z[0])}.`;
  return `Der Eisbär steht auf dem ${meter(e[0])}, ${abstandGrad(e[1], z[1])}° ${hoehle ? "von der Höhle" : "vom Fisch"} entfernt.`;
});
