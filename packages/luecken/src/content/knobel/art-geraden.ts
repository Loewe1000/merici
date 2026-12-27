// Brettart „geraden“: eigene Geraden durch je zwei Gitterpunkte legen. Ohne Messpunkte zählen Kreuzungen (auch weit außerhalb des Blatts),
// mit Messpunkten die getroffenen Messungen. Alles mit ganzen Zahlen gerechnet.
import { knobelArt } from "./arten";
import type { Punkt } from "./ebene";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export type Strecke = [x1: number, y1: number, x2: number, y2: number];
export interface GeradenBrett {
  art: "geraden"; xMax: number; yMax: number;
  /** so viele eigene Geraden, höchstens 4 (rot, blau, grün, gelb) */ eigene: number;
  /** gegebene Geraden */ fest?: Strecke[];
  /** Messungen (Stunde | Höhe): dann zählt, welche auf einer Geraden liegen */ messungen?: Zelle[];
}
/** je eigene Gerade [], [x, y] (erster Punkt) oder [x1, y1, x2, y2] */
export interface GeradenStand { art: "geraden"; geraden: number[][] }
declare module "./typen" {
  interface BrettArten { geraden: GeradenBrett }
  interface StandArten { geraden: GeradenStand }
}

export const FARBEN = [["Rot", "rote"], ["Blau", "blaue"], ["Grün", "grüne"], ["Gelb", "gelbe"]] as const;
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
/** a · x + b · y = c, gekürzt und mit festem Vorzeichen: gleiche Gerade, gleiche Zahlen */
export function gerade([x1, y1, x2, y2]: readonly number[]): [number, number, number] {
  let a = y2 - y1, b = x1 - x2;
  const g = ggt(a, b) || 1, um = a < 0 || (a === 0 && b < 0) ? -1 : 1;
  a = (um * a) / g || 0; b = (um * b) / g || 0;
  return [a, b, a * x1 + b * y1];
}
export const gleicheGerade = (p: readonly number[], q: readonly number[]): boolean => String(gerade(p)) === String(gerade(q));
export const aufGerade = (g: readonly number[], [x, y]: Punkt): boolean => { const [a, b, c] = gerade(g); return a * x + b * y === c; };
export const ganzeGeraden = (s: GeradenStand): Strecke[] => s.geraden.filter((g) => g.length === 4) as Strecke[];
/** Höhe der Geraden bei x; null = senkrecht */
export const hoeheBei = ([x1, y1, x2, y2]: readonly number[], x: number): number | null => (x1 === x2 ? null : y1 + ((y2 - y1) * (x - x1)) / (x2 - x1));
export const faellt = ([x1, y1, x2, y2]: readonly number[]): boolean => (x2 - x1) * (y2 - y1) < 0;

/** Alle verschiedenen Schnittpunkte; gleiche Punkte zählen einmal (Vergleich als gekürzte Brüche) */
export function kreuzungen(liste: readonly (readonly number[])[]): Punkt[] {
  const da = new Map<string, Punkt>(), g = liste.map(gerade);
  const kurz = (z: number, n: number) => { const t = ggt(z, n) || 1, um = n < 0 ? -1 : 1; return `${(um * z) / t || 0}/${(um * n) / t}`; };
  for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) {
    const [a, b, c] = g[i], [d, e, f] = g[j], n = a * e - b * d;
    if (n) da.set(`${kurz(c * e - b * f, n)} ${kurz(a * f - c * d, n)}`, [(c * e - b * f) / n || 0, (a * f - c * d) / n || 0]);
  }
  return [...da.values()];
}
export const aufBlatt = (b: Pick<GeradenBrett, "xMax" | "yMax">, [x, y]: Punkt): boolean => x >= 0 && y >= 0 && x <= b.xMax && y <= b.yMax;
/** Messungen, die auf keiner eigenen Geraden liegen (Nummern) */
export const uebrig = (b: GeradenBrett, s: GeradenStand): number[] => (b.messungen ?? []).flatMap((m, i) => (ganzeGeraden(s).some((g) => aufGerade(g, m)) ? [] : [i]));

const von = (v: Versuch): [GeradenBrett, GeradenStand] => [v.brett as Brett as GeradenBrett, v.stand as GeradenStand];
const durch = (g: readonly number[]) => (g.length === 4 ? `durch (${g[0]} | ${g[1]}) und (${g[2]} | ${g[3]})` : g.length ? `nur (${g[0]} | ${g[1]})` : "fehlt");
const ganz = (z: number) => String(Math.round(z) || 0).replace("-", "−");
knobelArt("geraden", {
  leer: (b) => ({ art: "geraden", geraden: Array.from({ length: b.eigene }, () => []) }),
  istStand: (w) => Array.isArray(w.geraden) && w.geraden.length <= 4 && w.geraden.every((g) => Array.isArray(g) && [0, 2, 4].includes(g.length) && g.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (b, s) => s.geraden.length === b.eigene && s.geraden.every((g) => g.every((n, i) => n <= (i % 2 ? b.yMax : b.xMax)) && (g.length < 4 || g[0] !== g[2] || g[1] !== g[3])),
  fehlt: (b, s) => {
    const offen = s.geraden.filter((g) => g.length < 4).length;
    if (offen) return offen === 1 ? "Es fehlt noch eine Gerade." : `Es fehlen noch ${offen} Geraden.`;
    const alle = [...(b.fest ?? []), ...s.geraden];
    for (let i = 0; i < alle.length; i++) for (let j = 0; j < i; j++) if (gleicheGerade(alle[i], alle[j])) return j < (b.fest?.length ?? 0) ? "Eine deiner Geraden liegt auf einer, die schon da war." : "Zwei deiner Geraden liegen aufeinander.";
    return null;
  },
  brettText: (b) => `Koordinatensystem, x von 0 bis ${b.xMax}, y von 0 bis ${b.yMax}.${b.fest ? ` Gegebene Geraden ${b.fest.map(durch).join("; ")}.` : ""}${b.messungen ? ` Messungen (Stunde | Höhe in cm): ${b.messungen.map((p) => `(${p[0]} | ${p[1]})`).join(", ")}.` : ""} Eigene Geraden: ${b.eigene}.`,
  standText: (_, s) => s.geraden.map((g, i) => `${FARBEN[i][0]} ${durch(g)}`).join("; "),
  nachbarn: (b, l) => l.geraden.flatMap((g, i) => [1, -1].flatMap((d) => { const y = g[3] + d, neu = l.geraden.map((h, k) => (k === i ? [g[0], g[1], g[2], y] : h)); return y >= 0 && y <= b.yMax && (g[0] !== g[2] || g[1] !== y) ? [{ ...l, geraden: neu }] : []; })),
  teile: (s) => ganzeGeraden(s).map((g) => String(gerade(g))),
  maengel: (b) => (b.eigene > FARBEN.length ? ["Geraden: höchstens vier eigene."] : []),
});
knobelMessung("geraden.kreuzungen", (v) => { const [b, s] = von(v); return kreuzungen([...(b.fest ?? []), ...ganzeGeraden(s)]).length; });
knobelMessung("geraden.getroffen", (v) => { const [b, s] = von(v); return (b.messungen?.length ?? 0) - uebrig(b, s).length; });
/** genau so viele Kreuzungen. Daten: ziel */
knobelRegel("geraden.kreuzungen", (v, d) => {
  const [b, s] = von(v), liste = kreuzungen([...(b.fest ?? []), ...ganzeGeraden(s)]), n = liste.length, ziel = Number(d.ziel);
  if (n === ziel) return null;
  const weg = ([x, y]: Punkt) => Math.max(-x, x - b.xMax, -y, y - b.yMax), draussen = liste.filter((p) => !aufBlatt(b, p)).sort((p, q) => weg(q) - weg(p));
  return `Es gibt ${n === 1 ? "1 Kreuzung" : `${n} Kreuzungen`}, gesucht sind\u00a0${ziel}.${draussen.length === 1 ? ` Eine liegt außerhalb, etwa bei (${ganz(draussen[0][0])}|${ganz(draussen[0][1])}).` : draussen.length ? ` Außerhalb des Blatts liegen ${draussen.length}.` : ""}`;
});
/** Kerzen: jede Gerade fällt, höchstens falsch Messungen bleiben übrig. Daten: falsch */
knobelRegel("geraden.kerzen", (v, d) => {
  const [b, s] = von(v), steigt = s.geraden.findIndex((g) => !faellt(g)), rest = uebrig(b, s), falsch = Number(d.falsch ?? 0);
  if (steigt >= 0) return { text: `Die ${FARBEN[steigt][1]} Kerze würde mit der Zeit nicht kürzer.`, stellen: [[steigt]] };
  if (rest.length === falsch) return null;
  return `${rest.length === 1 ? "1 Messung liegt" : `${rest.length} Messungen liegen`} auf keiner Geraden.${falsch ? " Nur eine ist falsch." : ""}`;
});
