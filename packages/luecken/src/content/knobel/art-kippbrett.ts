// Brettart „kippbrett“: ein welliges Brett aus geraden Stücken, in jeder Mulde im Innern liegt eine Murmel. Gekippt wird als Scherung: Aus f(x) wird f(x) − a · x.
// Eine Murmel rollt immer zum tieferen Nachbarn, bis beide Nachbarn höher sind oder der Rand erreicht ist, dort fällt sie herunter.
import { knobelArt } from "./arten";
import { type Fest, hoehenDaneben, istHoehen, liste, passenHoehen, teileHoehen, zahl } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface KippbrettBrett {
  art: "kippbrett"; stellen: number; hoechstens: number; fest: Fest[];
  /** so viel nimmt das erste und das zweite Kippen insgesamt von jeder Steigung weg; beim Sammeln geht das zweite zur anderen Seite */
  kippen: [number, number];
  /** das erste Kippen geht nach links statt nach rechts */
  links?: true;
  /** bleiben: so viele Murmeln liegen nach dem ersten und zweiten Kippen noch; tiefe: erst fällt nur die tiefste, dann die zweittiefste; sammeln: alle am Ende in dieser Mulde (0 = links, 2 = rechts) */
  ziel: { bleiben: [number, number] } | { tiefe: true } | { sammeln: number };
}
export interface KippbrettStand { art: "kippbrett"; hoehen: number[] }
declare module "./typen" {
  interface BrettArten { kippbrett: KippbrettBrett }
  interface StandArten { kippbrett: KippbrettStand }
}

/** Stellen im Innern, bei denen beide Nachbarn höher sind */
export const mulden = (h: readonly number[]): number[] => h.flatMap((x, i) => (i > 0 && i < h.length - 1 && h[i - 1] > x && h[i + 1] > x ? [i] : []));
export const gleicheNachbarn = (h: readonly number[]): number => h.slice(1).findIndex((x, i) => x === h[i]);
/** Weg einer Murmel auf dem Brett f(x) − a · x; endet er mit −1 oder der Zahl der Stellen, ist sie heruntergefallen */
export function rollt(h: readonly number[], start: number, a: number): number[] {
  const n = h.length, g = h.map((x, i) => x - a * i), weg = [start];
  for (let i = start; ;) {
    if (i <= 0 || i >= n - 1) { weg.push(i <= 0 ? -1 : n); return weg; }
    const links = g[i - 1] < g[i], rechts = g[i + 1] < g[i];
    if (!links && !rechts) return weg;
    i += links && (!rechts || g[i - 1] < g[i + 1]) ? -1 : 1;
    weg.push(i);
  }
}
export const gefallen = (i: number, n: number): boolean => i < 0 || i >= n;
export interface Kipplauf { start: number[]; /** der Reihe nach: a (0 = zurück in die Waage, nur beim Sammeln) und der Weg jeder Murmel (leer = sie ist schon unten) */ kippen: { a: number; wege: number[][] }[] }
export const kippenNachRechts = (b: KippbrettBrett, k: number): boolean => !b.links !== ("sammeln" in b.ziel && k === 1);
export function kipplauf(b: KippbrettBrett, h: readonly number[]): Kipplauf {
  const start = mulden(h), n = h.length;
  let wo = start;
  const kippen = b.kippen.flatMap((x, k) => [kippenNachRechts(b, k) ? x : -x, ...("sammeln" in b.ziel ? [0] : [])]).map((a) => { const wege = wo.map((i) => (gefallen(i, n) ? [] : rollt(h, i, a))); wo = wege.map((w, m) => w.at(-1) ?? wo[m]); return { a, wege }; });
  return { start, kippen };
}
const WORT = ["keine", "eine", "zwei", "drei", "vier", "fünf"];
const murmeln = (n: number) => `${n === 1 ? "fällt" : "fallen"} ${WORT[n] ?? n} ${n === 1 ? "Murmel" : "Murmeln"}`.replace("fallen keine Murmeln", "fällt keine Murmel");
/** Was stimmt nicht? phase = nach dem wievielten Abschnitt von kipplauf es sich zeigt, 0 = schon am Brett */
export function kippfehler(b: KippbrettBrett, h: readonly number[]): { phase: number; text: string; stellen: number[][] } | null {
  const gleich = gleicheNachbarn(h), n = h.length;
  if (gleich >= 0) return { phase: 0, text: `Bei ${gleich} und ${gleich + 1} ist das Brett gleich hoch. Nachbarn sollen verschieden hoch sein.`, stellen: [[gleich, gleich + 1]] };
  const da = mulden(h);
  if (da.length !== 3) return { phase: 0, text: `Dein Brett hat ${da.length === 1 ? "eine Mulde" : `${WORT[da.length]} Mulden`}. Gesucht sind drei.`, stellen: [da] };
  const lauf = kipplauf(b, h), faellt = lauf.kippen.map(({ wege }) => da.filter((_, m) => wege[m].length > 0 && gefallen(wege[m].at(-1)!, n)));
  if ("bleiben" in b.ziel) {
    const soll = [3 - b.ziel.bleiben[0], b.ziel.bleiben[0] - b.ziel.bleiben[1]], k = soll.findIndex((s, i) => faellt[i].length !== s);
    return k < 0 ? null : { phase: k + 1, text: `Beim ${k ? "zweiten" : "ersten"} Kippen ${murmeln(faellt[k].length)} herunter. Gesucht ${soll[k] < 2 ? "ist" : "sind"} ${WORT[soll[k]]}.`, stellen: [faellt[k]] };
  }
  if ("tiefe" in b.ziel) {
    const tief = [...da].sort((p, q) => h[p] - h[q]);
    if (h[tief[0]] === h[tief[1]] || h[tief[1]] === h[tief[2]]) return { phase: 0, text: `Die Mulden liegen auf den Höhen ${liste(da.map((i) => h[i]))}. Gesucht sind drei verschiedene.`, stellen: [da] };
    const k = [0, 1].findIndex((i) => faellt[i].length !== 1 || faellt[i][0] !== tief[i]);
    return k < 0 ? null : { phase: k + 1, text: `Beim ${k ? "zweiten" : "ersten"} Kippen ${faellt[k].length > 1 ? `fallen die Murmeln bei ${liste(faellt[k])}` : faellt[k].length ? `fällt die Murmel bei ${faellt[k][0]}` : "fällt keine Murmel"} herunter. Gesucht ist nur die bei ${tief[k]}.`, stellen: [faellt[k]] };
  }
  const k = faellt.findIndex((f) => f.length > 0), ziel = da[b.ziel.sammeln], ende = lauf.kippen[3].wege.map((w) => w.at(-1)!);
  if (k >= 0) return { phase: k + 1, text: `${lauf.kippen[k].a ? `Beim Kippen nach ${lauf.kippen[k].a > 0 ? "rechts" : "links"}` : "Beim Zurückkippen"} ${murmeln(faellt[k].length)}. Es soll keine fallen.`, stellen: [faellt[k]] };
  return ende.every((i) => i === ziel) ? null : { phase: 4, text: `Am Ende liegen die Murmeln bei ${liste(ende)}. Alle drei sollen bei ${ziel} liegen.`, stellen: [ende] };
}

knobelArt("kippbrett", {
  leer: (b) => ({ art: "kippbrett", hoehen: Array.from({ length: b.stellen }, (_, i) => b.fest.find((f) => f[0] === i)?.[1] ?? 1 + ((b.links ? b.stellen - 1 - i : i) % 2)) }),
  istStand: (w) => istHoehen(w.hoehen),
  passt: (b, s) => passenHoehen(s.hoehen, b.stellen, 0, b.hoechstens, b.fest),
  // Fehler am ruhenden Brett: da gibt es nichts zu kippen, also auch keinen Versuch
  fehlt: (b, s) => { const f = kippfehler(b, s.hoehen); return f?.phase === 0 ? f.text : null; },
  brettText: (b) => `Welliges Brett mit den Stellen 0 bis ${b.stellen - 1}, Höhen 0 bis ${b.hoechstens}, in jeder Mulde eine Murmel.${b.fest.map(([i, h]) => ` Bei ${i} fest auf Höhe ${h}.`).join("")} ${"sammeln" in b.ziel ? `Kippen nach ${b.links ? "links" : "rechts"} um ${zahl(b.kippen[0])}, dann nach ${b.links ? "rechts" : "links"} um ${zahl(b.kippen[1])}. Am Ende sollen alle in der ${["linken", "mittleren", "rechten"][b.ziel.sammeln]} Mulde liegen.` : `Kippen nach ${b.links ? "links" : "rechts"} um ${zahl(b.kippen[0])}, dann um ${zahl(b.kippen[1])}. ${"tiefe" in b.ziel ? "Erst soll nur die Murmel aus der tiefsten Mulde fallen, dann nur die aus der zweittiefsten." : `Auf dem Brett sollen danach ${b.ziel.bleiben[0]} und ${b.ziel.bleiben[1]} Murmeln liegen.`}`}`,
  standText: (_, s) => s.hoehen.join(", "),
  nachbarn: (b, l) => hoehenDaneben(l.hoehen, 0, b.hoechstens, b.fest).map((hoehen) => ({ art: "kippbrett", hoehen })),
  teile: (s) => teileHoehen(s.hoehen),
  maengel: (b) => (b.kippen.every((a) => a > 0 && !Number.isInteger(a)) ? [] : ["Kippbrett: Gekippt wird um halbe Zahlen, sonst kann ein Stück genau waagerecht liegen."]),
});
knobelRegel("kippbrett.kippt", (v: Versuch) => { const f = kippfehler(v.brett as Brett as KippbrettBrett, (v.stand as KippbrettStand).hoehen); return f && { text: f.text, stellen: f.stellen.filter((s) => s.length) }; });
