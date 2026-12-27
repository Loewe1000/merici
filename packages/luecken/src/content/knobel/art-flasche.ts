// Brettart „flasche“: Körper (alle 1 cm hoch) zu einer Flasche stapeln, die gefüllt und dann umgedreht wird. Mengen in „engen Kegeln“ (Kegel mit Radius 1).
// Ein Stumpf mit Radius a unten und r in Höhe x fasst x · (a² + a·r + r²), eine Halbkugel bis zur Tiefe t genau t² · (3 − t).
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

export type Flaschenteil = "Z1" | "Z2" | "Z3" | "S12" | "S13" | "S23" | "K1" | "K2" | "K3" | "H1";
/** Radien am schmalen und am weiten Ende */
export const FLASCHENTEILE: Record<Flaschenteil, { name: string; r: string; radien: [number, number]; inhalt: number }> = {
  Z1: { name: "enger Zylinder", r: "r = 1", radien: [1, 1], inhalt: 3 }, Z2: { name: "mittlerer Zylinder", r: "r = 2", radien: [2, 2], inhalt: 12 }, Z3: { name: "weiter Zylinder", r: "r = 3", radien: [3, 3], inhalt: 27 },
  S12: { name: "kleiner Kegelstumpf", r: "r = 1 und 2", radien: [1, 2], inhalt: 7 }, S13: { name: "schräger Kegelstumpf", r: "r = 1 und 3", radien: [1, 3], inhalt: 13 }, S23: { name: "großer Kegelstumpf", r: "r = 2 und 3", radien: [2, 3], inhalt: 19 },
  K1: { name: "enger Kegel", r: "r = 1", radien: [0, 1], inhalt: 1 }, K2: { name: "mittlerer Kegel", r: "r = 2", radien: [0, 2], inhalt: 4 }, K3: { name: "weiter Kegel", r: "r = 3", radien: [0, 3], inhalt: 9 }, H1: { name: "Halbkugel", r: "r = 1", radien: [0, 1], inhalt: 2 },
};
export const istSpitz = (t: Flaschenteil): boolean => t[0] === "K" || t[0] === "H";
export const istStumpf = (t: Flaschenteil): boolean => t[0] === "S";
export interface FlaschenBrett {
  art: "flasche";
  teile: Flaschenteil[];
  /** enge Kegel voll Wasser */
  wasser: number;
  /** auf dem Kopf steht es so viel Mal so hoch */
  mal: 1 | 2 | 3;
}
/** plaetze von unten nach oben; weit = Kegelstümpfe, deren weites Ende unten ist */
export interface FlaschenStand { art: "flasche"; plaetze: (number | null)[]; weit: number[] }
declare module "./typen" {
  interface BrettArten { flasche: FlaschenBrett }
  interface StandArten { flasche: FlaschenStand }
}

/** Teil in der Flasche: Radius unten und oben, rund = Halbkugel */
export interface Schicht { t: Flaschenteil; unten: number; oben: number; rund: boolean }
/** Schichten von unten nach oben; Spitzen zeigen ganz unten nach unten und ganz oben nach oben */
export const schichten = (b: FlaschenBrett, s: FlaschenStand): (Schicht | null)[] => s.plaetze.map((k, i) => {
  if (k === null) return null;
  const t = b.teile[k], [a, r] = FLASCHENTEILE[t].radien, dreht = istSpitz(t) ? i > 0 : s.weit.includes(k);
  return { t, unten: dreht ? r : a, oben: dreht ? a : r, rund: t[0] === "H" };
});
/** Inhalt einer Schicht bis zur Höhe x (0 bis 1) */
export function schichtMenge(s: Schicht, x: number): number {
  if (s.rund) return s.unten === 0 ? x * x * (3 - x) : 2 - (1 - x) ** 2 * (2 + x);
  const r = s.unten + (s.oben - s.unten) * x;
  return x * (s.unten ** 2 + s.unten * r + r * r);
}
export function wasserstand(teile: readonly Schicht[], wasser: number): number {
  let rest = wasser;
  for (let i = 0; i < teile.length; i++) {
    const ganz = FLASCHENTEILE[teile[i].t].inhalt;
    if (rest >= ganz - 1e-9) { rest -= ganz; if (rest < 1e-9) return i + 1; continue; }
    let [u, o] = [0, 1];
    for (let j = 0; j < 48; j++) { const m = (u + o) / 2; if (schichtMenge(teile[i], m) < rest) u = m; else o = m; }
    return i + (u + o) / 2;
  }
  return teile.length;
}
export const aufDenKopf = (teile: readonly Schicht[]): Schicht[] => [...teile].reverse().map((s) => ({ ...s, unten: s.oben, oben: s.unten }));
/** Wasserstände aufrecht und auf dem Kopf; null = noch nicht fertig gestapelt */
export function staende(b: FlaschenBrett, s: FlaschenStand): [number, number] | null {
  const da = schichten(b, s);
  if (da.some((x) => !x)) return null;
  const voll = da as Schicht[];
  return [wasserstand(voll, b.wasser), wasserstand(aufDenKopf(voll), b.wasser)];
}
export const cm = (x: number): string => x.toFixed(2).replace(".", ",");
/** Darf das Teil auf diesen Platz? Spitzen nur ganz unten oder ganz oben */
export const darfHin = (b: FlaschenBrett, k: number, platz: number): boolean => !istSpitz(b.teile[k]) || platz === 0 || platz === b.teile.length - 1;
const ZAHL = ["", "Ein Teil fehlt", "Zwei Teile fehlen", "Drei Teile fehlen", "Vier Teile fehlen"];

knobelArt("flasche", {
  leer: (b) => ({ art: "flasche", plaetze: b.teile.map(() => null), weit: [] }),
  istStand: (w) => { const nr = (k: unknown) => typeof k === "number" && Number.isInteger(k) && k >= 0 && k < 8; return Array.isArray(w.plaetze) && w.plaetze.length <= 8 && w.plaetze.every((k) => k === null || nr(k)) && Array.isArray(w.weit) && w.weit.length <= 8 && w.weit.every(nr); },
  passt: (b, s) => { const da = s.plaetze.filter((k): k is number => k !== null); return s.plaetze.length === b.teile.length && new Set(da).size === da.length && da.every((k) => k < b.teile.length) && s.plaetze.every((k, i) => k === null || darfHin(b, k, i)) && s.weit.every((k) => k < b.teile.length && istStumpf(b.teile[k])); },
  fehlt: (b, s) => { const n = s.plaetze.filter((k) => k === null).length; return n === 0 ? null : n === b.teile.length ? "Staple zuerst die Teile." : `${ZAHL[n]} noch.`; },
  brettText: (b) => `Teile für eine Flasche, alle 1 cm hoch: ${b.teile.map((t) => `${FLASCHENTEILE[t].name} (${FLASCHENTEILE[t].r})`).join(", ")}. Eingefüllt werden ${b.wasser} enge Kegel voll Wasser. Auf dem Kopf soll es ${b.mal === 1 ? "gleich hoch" : b.mal === 2 ? "doppelt so hoch" : "dreimal so hoch"} stehen.`,
  standText: (b, s) => (s.plaetze.every((k) => k === null) ? "leer" : `von unten: ${s.plaetze.map((k) => (k === null ? "leer" : `${FLASCHENTEILE[b.teile[k]].name}${s.weit.includes(k) ? " (weit unten)" : ""}`)).join(", ")}`),
  nachbarn: (b, l) => [
    ...l.plaetze.flatMap((k) => (k !== null && istStumpf(b.teile[k]) ? [{ ...l, weit: l.weit.includes(k) ? l.weit.filter((q) => q !== k) : [...l.weit, k] }] : [])),
    ...l.plaetze.slice(1).map((_, i) => ({ ...l, plaetze: l.plaetze.map((k, j, p) => (j === i ? p[i + 1] : j === i + 1 ? p[i] : k)) })).filter((s) => s.plaetze.every((k, i) => k === null || darfHin(b, k, i))),
  ],
  teile: (s) => s.plaetze.flatMap((k, i) => (k === null ? [] : [`${i}:${k}`])),
});

knobelRegel("flasche.staende", (v: Versuch) => {
  if (v.brett.art !== "flasche" || v.stand.art !== "flasche") return "Die Flasche fehlt.";
  const s = staende(v.brett, v.stand), mal = v.brett.mal;
  if (!s) return "Die Flasche ist noch nicht fertig.";
  if (Math.abs(s[1] - mal * s[0]) < 1e-6) return null;
  return `Aufrecht ${cm(s[0])} cm hoch, auf dem Kopf ${cm(s[1])} cm. ${mal === 1 ? "Gesucht ist beide Male gleich hoch." : `Gesucht ist das ${mal === 2 ? "Doppelte" : "Dreifache"}.`}`;
});
