// Brettart „wegenetz“: Kreuzungen in einem Gitter, an jeder Strecke eine normalverteilte Dauer „8 ± 3“. Der Stand ist der Weg als Folge der Kreuzungen
// (Nummern zeilenweise, beginnt immer am Anfang links oben). Ziel ist die Kreuzung rechts unten.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export type Strecke = [von: number, nach: number, mittel: number, sigma: number];
export interface WegenetzBrett { art: "wegenetz"; breite: number; hoehe: number; strecken: Strecke[]; /** Abfahrt in so vielen Minuten */ zeit: number; /** gezeigt wird der Teil, der den Zug noch erwischt (sonst der, der zu spät kommt) */ erwischt?: true }
export interface WegenetzStand { art: "wegenetz"; weg: number[] }
declare module "./typen" {
  interface BrettArten { wegenetz: WegenetzBrett }
  interface StandArten { wegenetz: WegenetzStand }
}

export const ortName = (k: number): string => String.fromCharCode(65 + k);
export const zielOrt = (b: WegenetzBrett): number => b.breite * b.hoehe - 1;
export const strecke = (b: WegenetzBrett, a: number, c: number): Strecke | undefined => b.strecken.find(([x, y]) => (x === a && y === c) || (x === c && y === a));
/** Mittelwert und Varianz der ersten schritte Strecken (ohne Angabe: des ganzen Wegs) */
export function dauerVon(b: WegenetzBrett, weg: readonly number[], schritte = weg.length - 1): { mittel: number; varianz: number } {
  let mittel = 0, varianz = 0;
  for (let i = 0; i < schritte; i++) { const s = strecke(b, weg[i], weg[i + 1])!; mittel += s[2]; varianz += s[3] ** 2; }
  return { mittel, varianz };
}
/** Fläche unter der Glocke links von z (Fehler kleiner als 1e-7) */
export function normalLinks(z: number): number {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x);
  const e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z > 0 ? 1 - e / 2 : e / 2;
}
/** Wahrscheinlichkeit, rechtzeitig da zu sein */
export const rechtzeitig = (zeit: number, mittel: number, varianz: number): number => (varianz ? normalLinks((zeit - mittel) / Math.sqrt(varianz)) : mittel <= zeit ? 1 : 0);
/** alle Wege ohne doppelte Kreuzung */
export function alleWege(b: WegenetzBrett): number[][] {
  const out: number[][] = [], ziel = zielOrt(b), nach = Array.from({ length: ziel + 1 }, (_, k) => b.strecken.flatMap(([x, y]) => (x === k ? [y] : y === k ? [x] : [])));
  const geh = (weg: number[]): void => { const k = weg.at(-1)!; if (k === ziel) { out.push(weg); return; } for (const n of nach[k]) if (!weg.includes(n)) geh([...weg, n]); };
  geh([0]);
  return out;
}
/** Prozent mit einer Stelle; ganz kleine Werte als „weniger als 0,1 %“ */
export const prozentText = (p: number, stellen = 1): string => (p > 0 && p < 0.0005 ? "weniger als 0,1" : p < 1 && p > 0.9995 ? "mehr als 99,9" : (100 * p).toFixed(stellen).replace(/\.0+$/, "").replace(".", ",")) + "\u00a0%";

knobelArt("wegenetz", {
  leer: () => ({ art: "wegenetz", weg: [0] }),
  istStand: (w) => Array.isArray(w.weg) && w.weg.length >= 1 && w.weg.length <= 25 && w.weg[0] === 0 && w.weg.every((k) => Number.isInteger(k) && k >= 0 && k < 25) && new Set(w.weg).size === w.weg.length,
  passt: (b, s) => s.weg.every((k, i) => k <= zielOrt(b) && (!i || !!strecke(b, s.weg[i - 1], k)) && (k !== zielOrt(b) || i === s.weg.length - 1)),
  fehlt: (b, s) => (s.weg.at(-1) === zielOrt(b) ? null : s.weg.length < 2 ? `Der Weg fehlt noch. Er soll von A bis ${ortName(zielOrt(b))} führen.` : `Der Weg endet bei ${ortName(s.weg.at(-1)!)}. Er soll bis ${ortName(zielOrt(b))} führen.`),
  brettText: (b) => `Straßennetz mit ${b.breite} mal ${b.hoehe} Kreuzungen, Abfahrt in ${b.zeit} Minuten. Strecken (Mittelwert ± Standardabweichung): ${b.strecken.map(([x, y, m, s]) => `${ortName(x)}${ortName(y)} ${m} ± ${s}`).join(", ")}.`,
  standText: (_, s) => `Weg ${s.weg.map(ortName).join(" ")}`,
  nachbarn: (b, l) => alleWege(b).filter((w) => w.filter((k) => l.weg.includes(k)).length >= l.weg.length - 1).map((weg) => ({ art: "wegenetz" as const, weg })),
  teile: (s) => s.weg.slice(1).map((k, i) => `${Math.min(k, s.weg[i])}-${Math.max(k, s.weg[i])}`),
  maengel: (b) => (b.breite <= 4 && b.hoehe <= 4 && b.strecken.length === 2 * b.breite * b.hoehe - b.breite - b.hoehe && b.strecken.every(([x, y]) => x < y && (y === x + b.breite || (y === x + 1 && y % b.breite !== 0))) ? [] : ["Wegenetz: höchstens 4 mal 4 Kreuzungen, zwischen allen Nachbarn eine Strecke."]),
});

/** { r: "wegenetz.puenktlich" }: höchstens 2,3 % zu spät, also Mittelwert + 2 Standardabweichungen höchstens zeit (in ganzen Zahlen verglichen) */
knobelRegel("wegenetz.puenktlich", (v) => {
  const b = v.brett as Brett as WegenetzBrett, { mittel, varianz } = dauerVon(b, (v.stand as WegenetzStand).weg), rest = b.zeit - mittel;
  if (rest >= 0 && 4 * varianz <= rest * rest) return null;
  const spaet = 1 - rechtzeitig(b.zeit, mittel, varianz), text = prozentText(spaet);
  return `Zu spät kommst du mit ${text === "2,3\u00a0%" ? prozentText(spaet, 2) : text}, erlaubt sind höchstens 2,3\u00a0%.`;
});
/** { r: "wegenetz.doch", prozent: 15 }: mit mindestens so viel Prozent noch rechtzeitig */
knobelRegel("wegenetz.doch", (v, d) => {
  const b = v.brett as Brett as WegenetzBrett, prozent = d.prozent as number, { mittel, varianz } = dauerVon(b, (v.stand as WegenetzStand).weg), p = rechtzeitig(b.zeit, mittel, varianz);
  return 100 * p >= prozent ? null : `Den Zug erwischst du mit ${prozentText(p)}, gesucht sind mindestens ${prozent}\u00a0%.`;
});
