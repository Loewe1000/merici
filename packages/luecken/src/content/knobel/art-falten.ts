// Brettart „falten“: eine dicke Decke, deren Länge und Breite man halbiert oder drittelt. Jede Faltung legt alles doppelt bzw. dreifach übereinander.
// Ziel ist ein Würfel oder ein Paket in der Form einer Kiste. Bei mehreren Decken sucht man erst eine aus, jede behält ihre Faltungen.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett, Stand } from "./typen";

/** Länge, Breite, Dicke in cm */
export type Masse = [laenge: number, breite: number, dicke: number];
export interface FaltenBrett { art: "falten"; decken: Masse[]; /** Kistenmaße; fehlt = Würfel */ kiste?: Masse }
/** je Decke ihre Faltungen als Zeichenkette: l, L = Länge halbieren, dritteln; b, B = Breite halbieren, dritteln */
export interface FaltenStand { art: "falten"; wahl: number | null; zuege: string[] }
declare module "./typen" {
  interface BrettArten { falten: FaltenBrett }
  interface StandArten { falten: FaltenStand }
}

export type Zug = "l" | "L" | "b" | "B";
export const ZUEGE: readonly Zug[] = ["l", "L", "b", "B"];
export const teiler = (z: string): 2 | 3 => (z === "l" || z === "b" ? 2 : 3);
export const seite = (z: string): 0 | 1 => (z === "l" || z === "L" ? 0 : 1);
/** Maße nach diesen Faltungen; null = eine geht nicht auf */
export function gefaltet(decke: Masse, zuege: string): Masse | null {
  const m = [...decke] as Masse;
  for (const z of zuege) { const s = seite(z), t = teiler(z); if (m[s] % t) return null; m[s] /= t; m[2] *= t; }
  return m;
}
export const buchstabe = (i: number): string => "ABCD"[i];
export const masseText = (m: readonly number[]): string => m.join(" × ");
const HOECHSTENS = 12;
/** Decke in der Hand und ihre Maße gerade */
export const paket = (b: FaltenBrett, s: FaltenStand): Masse | null => (s.wahl === null ? null : gefaltet(b.decken[s.wahl], s.zuege[s.wahl]));
export const amZiel = (m: Masse, kiste?: Masse): boolean => { const x = [...m].sort((a, b) => a - b), y = kiste ? [...kiste].sort((a, b) => a - b) : [x[0], x[0], x[0]]; return x.every((n, i) => n === y[i]); };
const mit = (s: FaltenStand, wahl: number, zuege: string): FaltenStand => ({ ...s, wahl, zuege: s.zuege.map((z, i) => (i === wahl ? zuege : z)) });
export const falte = (b: FaltenBrett, s: FaltenStand, z: Zug): FaltenStand | null => { if (s.wahl === null) return null; const neu = s.zuege[s.wahl] + z; return neu.length <= HOECHSTENS && gefaltet(b.decken[s.wahl], neu) ? mit(s, s.wahl, neu) : null; };

knobelArt("falten", {
  leer: (b) => ({ art: "falten", wahl: b.decken.length > 1 ? null : 0, zuege: b.decken.map(() => "") }),
  istStand: (w) => (w.wahl === null || (Number.isInteger(w.wahl) && Number(w.wahl) >= 0 && Number(w.wahl) < 4)) && Array.isArray(w.zuege) && w.zuege.length >= 1 && w.zuege.length <= 4 && w.zuege.every((z) => typeof z === "string" && /^[lLbB]{0,12}$/.test(z)),
  passt: (b, s) => s.zuege.length === b.decken.length && (s.wahl === null || s.wahl < b.decken.length) && s.zuege.every((z, i) => !!gefaltet(b.decken[i], z)),
  fehlt: (_, s) => (s.wahl === null ? "Such dir zuerst eine Decke aus." : s.zuege[s.wahl] ? null : "Falte die Decke zuerst."),
  brettText: (b) => `${b.decken.length > 1 ? `Vier Decken: ${b.decken.map((d, i) => `${buchstabe(i)} ${masseText(d)} cm`).join("; ")}` : `Decke ${masseText(b.decken[0])} cm`} (Länge, Breite, Dicke). Länge und Breite kann man halbieren und dritteln, die Dicke wächst mit. Ziel: ${b.kiste ? `passt genau in die Kiste ${masseText(b.kiste)} cm` : "ein Würfel"}.`,
  standText: (b, s) => { const p = paket(b, s); return p ? `${b.decken.length > 1 ? `Decke ${buchstabe(s.wahl!)}: ` : ""}${masseText(p)} cm nach ${s.zuege[s.wahl!].length} ${s.zuege[s.wahl!].length === 1 ? "Faltung" : "Faltungen"}` : "keine Decke gewählt"; },
  nachbarn: (b, l) => { if (l.wahl === null) return []; const da = l.zuege[l.wahl]; return [...(da ? [mit(l, l.wahl, da.slice(0, -1))] : []), ...ZUEGE.flatMap((z) => { const n = falte(b, l, z); return n ? [n] : []; })]; },
  teile: (s) => (s.wahl === null ? [] : [`decke ${s.wahl}`, ...s.zuege[s.wahl]]),
  maengel: (b) => (b.decken.every((d) => d.every((n) => Number.isInteger(n) && n >= 1 && n <= 999)) && (b.decken.length === 1 || b.decken.length === 4) && b.decken.every((d) => d[0] >= d[1]) ? [] : ["Falten: eine oder vier Decken mit ganzen Maßen, Länge vor Breite"]),
});

/** Das Paket hat die verlangte Form */
knobelRegel("falten.form", (v) => {
  const b = v.brett as Brett as FaltenBrett, s = v.stand as Stand as FaltenStand, p = paket(b, s)!;
  if (amZiel(p, b.kiste)) return null;
  return `${b.decken.length > 1 ? `Decke ${buchstabe(s.wahl!)}` : "Dein Paket"} ist ${b.decken.length > 1 ? "jetzt " : ""}${masseText(p)} cm groß. ${b.kiste ? `In die Kiste passt ${masseText(b.kiste)}.` : "Beim Würfel sind alle drei Maße gleich."}`;
});
