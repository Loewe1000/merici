// Brettart „gipfel“: Karten machen der Reihe nach etwas mit x („hoch 2“, „− 3“, „· (−1)“, „e hoch“). Gezählt werden die Hochpunkte des Graphen. f′ ist ein Produkt
// (Kettenregel) und kann nur 0 werden, wo eine Karte „hoch 2“ eine 0 bekommt: Diese Stellen werden durch Rückwärtsrechnen gefunden, nicht am Bild abgelesen.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { plaetzeFrei } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";
import { faecherPassen, istFaecher } from "./verteilen";

/** Alle Karten kommen in eine Reihe. hoehen: Höhe an jeden Gipfel schreiben */
export interface GipfelBrett { art: "gipfel"; karten: string[]; hoehen?: true }
export interface GipfelStand { art: "gipfel"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { gipfel: GipfelBrett }
  interface StandArten { gipfel: GipfelStand }
}

interface Wirkung { was: "quadrat" | "e" | "plus" | "mal"; n: number }
const gelesen = new Map<string, Wirkung>();
/** „· (−2)“ → { was: "mal", n: −2 } */
export function karteLesen(karte: string): Wirkung {
  let w = gelesen.get(karte);
  if (!w) gelesen.set(karte, (w = lies(karte)));
  return w;
}
function lies(karte: string): Wirkung {
  if (karte === "hoch 2") return { was: "quadrat", n: 0 };
  if (karte === "e hoch") return { was: "e", n: 0 };
  const n = Number(/\d+/.exec(karte)![0]) * (karte.includes("(") ? -1 : 1);
  return karte[0] === "+" ? { was: "plus", n } : karte[0] === "−" ? { was: "plus", n: -n } : { was: "mal", n: karte[0] === ":" ? 1 / n : n };
}
export function anwenden(karte: string, x: number): number {
  const { was, n } = karteLesen(karte);
  return was === "quadrat" ? x * x : was === "e" ? Math.exp(x) : was === "plus" ? x + n : x * n || 0;
}
export const wertVon = (reihe: readonly string[], x: number): number => reihe.reduce((y, k) => anwenden(k, y), x);
/** Aufdruck als TeX; das Kästchen steht für das, was die Karte bekommt */
export const karteTex = (karte: string): string => (karte === "hoch 2" ? "\\square^2" : karte === "e hoch" ? "e^{\\square}" : karte.replace("· ", "{\\cdot}\\,").replace(": ", "{:}\\,").replace(/^([+−]) /, "{$1}\\,").replace(/−/g, "-"));
/** Term f(x) zur Reihe, von innen nach außen aufgeschrieben */
export function termTexVon(reihe: readonly string[]): string {
  let tex = "x", art: "einfach" | "potenz" | "produkt" | "summe" = "einfach";
  for (const k of reihe) {
    const { was, n } = karteLesen(k), zahl = Number(/\d+/.exec(k)?.[0]), klammer = `\\left(${tex}\\right)`;
    if (was === "quadrat") { tex = `${art === "einfach" ? tex : klammer}^2`; art = "potenz"; }
    else if (was === "e") { tex = `e^{${tex}}`; art = "potenz"; }
    else if (was === "plus") { tex = `${tex} ${n < 0 ? "-" : "+"} ${zahl}`; art = "summe"; }
    else if (k[0] === ":") { tex = `\\tfrac{1}{${zahl}}${art === "summe" || tex[0] === "-" || art === "produkt" ? klammer : tex}`; art = "produkt"; }
    else { tex = `${n < 0 ? "-" : ""}${zahl === 1 ? "" : zahl}${zahl !== 1 && art === "produkt" ? "\\cdot " : ""}${art === "summe" || tex[0] === "-" || (art === "produkt" && zahl !== 1) ? klammer : tex}`; art = "produkt"; }
  }
  return tex;
}
/** Stellen, die eine Karte auf y abbildet */
function zurueck(karte: string, y: number): number[] {
  const { was, n } = karteLesen(karte);
  if (was === "plus") return [y - n];
  if (was === "mal") return [y / n || 0];
  if (was === "e") return y > 1e-12 ? [Math.log(y)] : [];
  return y > 1e-12 ? [Math.sqrt(y), -Math.sqrt(y)] : y > -1e-12 ? [0] : [];
}
export interface Extrem { x: number; y: number; hoch: boolean }
/** alle Hoch- und Tiefpunkte von links nach rechts */
export function extrema(reihe: readonly string[]): Extrem[] {
  const roh = reihe.flatMap((k, i) => (k === "hoch 2" ? reihe.slice(0, i).reduceRight<number[]>((ys, q) => ys.flatMap((y) => zurueck(q, y)), [0]) : [])).sort((a, b) => a - b);
  const xs = roh.filter((x, i) => i === 0 || x - roh[i - 1] > 1e-7);
  /** Vorzeichen von f′: „hoch 2“ gibt das Vorzeichen seines Eingangs dazu, „· (−1)“ dreht um, der Rest ist positiv */
  const steigt = (x: number) => { let s = 1, y = x; for (const k of reihe) { const { was, n } = karteLesen(k), z = Math.min(1e150, Math.max(-1e150, anwenden(k, y))); if (was === "quadrat") s *= Math.sign(y); else if (was === "mal") s *= Math.sign(n); y = was === "quadrat" || was === "e" ? Math.max(z, 1e-290) : z; } return s; };
  const v = xs.length ? [xs[0] - 1, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), xs[xs.length - 1] + 1].map(steigt) : [];
  return xs.flatMap((x, i) => (v[i] === v[i + 1] ? [] : [{ x, y: wertVon(reihe, x), hoch: v[i] > v[i + 1] }]));
}
export const gipfel = (reihe: readonly string[]): Extrem[] => extrema(reihe).filter((p) => p.hoch);
export const gleichHoch = (g: readonly Extrem[]): boolean => g.every((p) => Math.abs(p.y - g[0].y) <= 1e-9 * Math.max(1, Math.abs(g[0].y)));
const reiheVon = (v: Versuch): string[] => (v.stand as GipfelStand).faecher[0].map((k) => (v.brett as Brett as GipfelBrett).karten[k]);
export const gerundet = (y: number): string => (Math.abs(y) >= 1e6 ? "über 1 000 000" : formatNumber(Math.round(y * 100) / 100 || 0));

knobelArt("gipfel", {
  leer: () => ({ art: "gipfel", faecher: [[]] }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, 1, b.karten.length),
  fehlt: (b, s) => plaetzeFrei({ plaetze: b.karten.map((_, i) => s.faecher[0][i] ?? null) }),
  brettText: (b) => `Karten ${b.karten.join("; ")}. Sie machen der Reihe nach etwas mit x, alle kommen in eine Reihe.`,
  standText: (b, s) => { const r = s.faecher[0].map((k) => b.karten[k]); return r.length ? `x → ${r.join(" → ")} (Gipfel: ${gipfel(r).map((p) => `(${gerundet(p.x)} | ${gerundet(p.y)})`).join(", ") || "keiner"})` : "leer"; },
  nachbarn: (b, l) => { const f = l.faecher[0]; return f.flatMap((k, i) => f.slice(i + 1).flatMap((q, j) => (b.karten[k] === b.karten[q] ? [] : [{ ...l, faecher: [f.map((x, m) => (m === i ? q : m === i + 1 + j ? k : x))] }]))); },
  teile: (s) => s.faecher[0].map((k, i) => `${i}:${k}`),
});

const WORT = ["keinen", "einen", "zwei", "drei", "vier"], hat = (n: number) => `Dein Graph hat ${WORT[n] ?? n} Gipfel.`;
/** genau soll Gipfel; gleich: true = alle gleich hoch */
knobelRegel("gipfel.genau", (v, { soll, gleich }) => {
  const g = gipfel(reiheVon(v));
  if (g.length !== soll) return `${hat(g.length)} Es sollen genau ${WORT[Number(soll)]} sein.`;
  return gleich && !gleichHoch(g) ? `Drei Gipfel sind da, aber sie sind ${g.map((p) => gerundet(p.y)).join("; ")} hoch. Sie sollen gleich hoch sein.` : null;
});
/** so viele wie möglich; mit weiter: true angeben */
knobelRegel("gipfel.meiste", (v, { soll }) => { const n = gipfel(reiheVon(v)).length; return n >= Number(soll) ? null : `${hat(n)} Es geht noch mehr.`; });
