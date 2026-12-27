// Brettart „bogen“: Kisten unter einem Brückenbogen y = scheitel − x² : teiler. Sie rasten auf halbe Meter ein und fallen auf den Boden, mit stapeln auch
// auf eine andere Kiste. Der Stand merkt sich nur, wie weit links und wie hoch eine Kiste steht; nichts schwebt.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface BogenBrett { art: "bogen"; scheitel: number; teiler: number; /** [Breite, Höhe] in Metern */ kisten: [number, number][]; stapeln?: true }
/** je Kiste [linke Kante, Unterkante]; null = noch draußen */
export type Platz = [links: number, unten: number] | null;
export interface BogenStand { art: "bogen"; lagen: Platz[] }
declare module "./typen" {
  interface BrettArten { bogen: BogenBrett }
  interface StandArten { bogen: BogenStand }
}

const E = 1e-9;
/** halbe Breite des Bogens am Boden */
export const halbeBreite = (b: Pick<BogenBrett, "scheitel" | "teiler">): number => Math.sqrt(b.scheitel * b.teiler);
export const bogenhoehe = (b: Pick<BogenBrett, "scheitel" | "teiler">, x: number): number => b.scheitel - (x * x) / b.teiler;
/** so weit links bzw. rechts darf eine Kante stehen (in halben Metern, etwas über den Bogen hinaus) */
export const rand = (b: Pick<BogenBrett, "scheitel" | "teiler">): number => Math.ceil(halbeBreite(b));
const nebeneinander = (a: number, breiteA: number, c: number, breiteC: number): boolean => a + breiteA <= c + E || c + breiteC <= a + E;
/** alle Kisten fallen, von unten nach oben; oben (Nummern) zuletzt. Ohne stapeln steht jede auf dem Boden. */
export function fallen(b: BogenBrett, lagen: readonly Platz[], zuletzt: readonly number[] = []): Platz[] {
  const neu: Platz[] = lagen.map(() => null), da: number[] = [];
  const reihe = lagen.map((_, i) => i).filter((i) => lagen[i]).sort((i, j) => Number(zuletzt.includes(i)) - Number(zuletzt.includes(j)) || lagen[i]![1] - lagen[j]![1] || i - j);
  for (const i of reihe) {
    const links = lagen[i]![0];
    neu[i] = [links, b.stapeln ? Math.max(0, ...da.filter((j) => !nebeneinander(links, b.kisten[i][0], neu[j]![0], b.kisten[j][0])).map((j) => neu[j]![1] + b.kisten[j][1])) : 0];
    da.push(i);
  }
  return neu;
}
/** Kisten, die auf dieser stehen, mit allem darüber */
export function darauf(b: BogenBrett, lagen: readonly Platz[], i: number): number[] {
  const out: number[] = [], offen = [i];
  while (offen.length) {
    const u = offen.pop()!, p = lagen[u];
    if (p) lagen.forEach((q, j) => { if (q && j !== i && !out.includes(j) && Math.abs(q[1] - p[1] - b.kisten[u][1]) < E && !nebeneinander(p[0], b.kisten[u][0], q[0], b.kisten[j][0])) { out.push(j); offen.push(j); } });
  }
  return out;
}
/** ragt die obere Ecke links bzw. rechts heraus? */
export const ragtRaus = (b: BogenBrett, i: number, p: Platz): [boolean, boolean] => { if (!p) return [false, false]; const [breite, h] = b.kisten[i]; return [p[0], p[0] + breite].map((x) => p[1] + h > bogenhoehe(b, x) + E) as [boolean, boolean]; };
/** zwei Kisten, die ineinander stehen */
export function ineinander(b: BogenBrett, lagen: readonly Platz[]): [number, number] | null {
  for (let i = 0; i < lagen.length; i++) for (let j = 0; j < i; j++) {
    const p = lagen[i], q = lagen[j];
    if (p && q && !nebeneinander(p[0], b.kisten[i][0], q[0], b.kisten[j][0]) && p[1] < q[1] + b.kisten[j][1] - E && q[1] < p[1] + b.kisten[i][1] - E) return [j, i];
  }
  return null;
}
/** erste Kiste, die nicht ganz auf einer einzigen anderen liegt */
export const steheUeber = (b: BogenBrett, lagen: readonly Platz[]): number => lagen.findIndex((p, i) => !!p && p[1] > E && !lagen.some((q, j) => q && j !== i && Math.abs(q[1] + b.kisten[j][1] - p[1]) < E && q[0] <= p[0] + E && q[0] + b.kisten[j][0] >= p[0] + b.kisten[i][0] - E));

const z = (n: number) => String(n).replace(".", ",").replace("-", "−");
/** „2 × 6,5“, das Malzeichen klebt an den Zahlen */
export const kisteText = ([b, h]: readonly [number, number]): string => `${z(b)}\u00a0×\u00a0${z(h)}`;
const halb = (n: unknown, bis: number): boolean => typeof n === "number" && Number.isInteger(n * 2) && Math.abs(n) <= bis;
knobelArt("bogen", {
  leer: (b) => ({ art: "bogen", lagen: b.kisten.map(() => null) }),
  istStand: (w) => Array.isArray(w.lagen) && w.lagen.length <= 12 && w.lagen.every((p) => p === null || (Array.isArray(p) && p.length === 2 && halb(p[0], 40) && halb(p[1], 80) && p[1] >= 0)),
  passt: (b, s) => s.lagen.length === b.kisten.length && s.lagen.every((p, i) => !p || (p[0] >= -rand(b) && p[0] + b.kisten[i][0] <= rand(b) && (!!b.stapeln || p[1] === 0))) && JSON.stringify(fallen(b, s.lagen)) === JSON.stringify(s.lagen),
  fehlt: (_, s) => { const n = s.lagen.filter((p) => !p).length; return n ? (n === 1 ? "1 Kiste steht noch im Regen." : `${n} Kisten stehen noch im Regen.`) : null; },
  brettText: (b) => `Brückenbogen y = ${z(b.scheitel)} − x² : ${z(b.teiler)}, Boden bei y = 0. Kisten (Breite × Höhe): ${b.kisten.map(kisteText).join(", ")}. ${b.stapeln ? "Stapeln erlaubt, ohne Überstand." : "Alle nebeneinander auf dem Boden."}`,
  standText: (b, s) => s.lagen.flatMap((p, i) => (p ? [`${kisteText(b.kisten[i])} ab x = ${z(p[0])}${p[1] ? ` in Höhe ${z(p[1])}` : ""}`] : [])).join("; ") || "leer",
  nachbarn: (b, l) => l.lagen.flatMap((p, i) => (p && !p[1] ? [-0.5, 0.5, -1.5, 1.5].map((d) => ({ ...l, lagen: fallen(b, l.lagen.map((q, j) => (j === i ? [p[0] + d, 0] : q))) })) : [])),
  teile: (s) => s.lagen.map((p, i) => (p ? `${i}: ${p.join("|")}` : "")).filter(Boolean),
  maengel: (b) => (Number.isInteger(b.scheitel * 2) && b.kisten.every(([x, y]) => halb(x, 20) && halb(y, 40)) ? [] : ["Bogen: Die Kisten haben Maße in halben Metern."]),
});

knobelRegel("bogen.trocken", (v: Versuch) => {
  const b = v.brett as Brett as BogenBrett, { lagen } = v.stand as BogenStand;
  if (ineinander(b, lagen)) return "Zwei Kisten stehen ineinander.";
  const ueber = steheUeber(b, lagen);
  if (ueber >= 0) return `Die Kiste ${kisteText(b.kisten[ueber])} steht über den Rand der Kiste darunter.`;
  const i = lagen.findIndex((p, k) => ragtRaus(b, k, p).includes(true));
  if (i < 0) return null;
  const [links, rechts] = ragtRaus(b, i, lagen[i]);
  return `Die Kiste ${kisteText(b.kisten[i])} ragt ${links && rechts ? "oben auf beiden Seiten" : `${links ? "links" : "rechts"} oben`} aus dem Bogen.`;
});
