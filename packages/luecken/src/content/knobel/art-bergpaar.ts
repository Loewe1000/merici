// Brettart „bergpaar“: Zwei oder drei Leute auf einem Berg aus geraden Hängen, immer alle gleich hoch. Ein Zug sagt je Person links oder rechts („lr“); alle
// steigen oder alle fallen, bis jemand auf einem Hoch- oder Tiefpunkt oder am Fuß steht. Der Stand ist nur die Zugfolge, die Orte werden nachgespielt.
import { knobelArt } from "./arten";
import { liste } from "./profil";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface BergpaarBrett {
  art: "bergpaar";
  /** Höhen der Hoch- und Tiefpunkte von links, immer im Wechsel, Anfang und Ende sind der Fuß */
  hoehen: number[];
  /** start und ziel = Nummern der Punkte */
  leute: { name: string; start: number; ziel: number }[];
}
export interface BergpaarStand { art: "bergpaar"; zuege: string[] }
declare module "./typen" {
  interface BrettArten { bergpaar: BergpaarBrett }
  interface StandArten { bergpaar: BergpaarStand }
}

/** s = Nummer des Punkts links davon, h = Höhe; steht jemand genau auf Punkt s, ist h dessen Höhe */
export interface Ort { s: number; h: number }
export type Richtung = "l" | "r";
export const aufPunkt = (f: readonly number[], o: Ort): boolean => f[o.s] === o.h;
export const ortX = (f: readonly number[], o: Ort): number => (aufPunkt(f, o) ? o.s : o.s + (o.h - f[o.s]) / (f[o.s + 1] - f[o.s]));
/** 1 = hinauf, −1 = hinunter, 0 = dort ist der Berg zu Ende */
export function geht(f: readonly number[], o: Ort, r: Richtung): -1 | 0 | 1 {
  const punkt = aufPunkt(f, o), zu = r === "r" ? o.s + 1 : punkt ? o.s - 1 : o.s;
  return zu < 0 || zu >= f.length ? 0 : f[zu] > o.h ? 1 : -1;
}
/** Richtungen, in denen es hinauf (1) bzw. hinunter (−1) geht */
export const wege = (f: readonly number[], o: Ort, auf: -1 | 1): Richtung[] => (["l", "r"] as const).filter((r) => geht(f, o, r) === auf);
/** ein Zug; null = nicht alle steigen bzw. fallen */
export function zug(f: readonly number[], orte: readonly Ort[], wort: string): Ort[] | null {
  const auf = geht(f, orte[0], wort[0] as Richtung);
  if (!auf || wort.length !== orte.length || orte.some((o, i) => geht(f, o, wort[i] as Richtung) !== auf)) return null;
  const strecken = orte.map((o, i) => { const s = wort[i] === "r" ? o.s : aufPunkt(f, o) ? o.s - 1 : o.s; return { s, bis: wort[i] === "r" ? s + 1 : s }; });
  const weit = Math.min(...strecken.map(({ bis }, i) => Math.abs(f[bis] - orte[i].h)));
  return strecken.map(({ s, bis }, i) => { const h = orte[i].h + auf * weit; return { s: h === f[bis] ? bis : s, h }; });
}
export const anfang = (b: BergpaarBrett): Ort[] => b.leute.map((p) => ({ s: p.start, h: b.hoehen[p.start] }));
/** Orte nach jedem Zug, der Anfang zuerst; null = ein Zug geht nicht */
export function halte(b: BergpaarBrett, zuege: readonly string[]): Ort[][] | null {
  const out = [anfang(b)];
  for (const w of zuege) { const n = zug(b.hoehen, out[out.length - 1], w); if (!n) return null; out.push(n); }
  return out;
}
export const amZiel = (b: BergpaarBrett, orte: readonly Ort[]): boolean[] => b.leute.map((p, i) => aufPunkt(b.hoehen, orte[i]) && orte[i].s === p.ziel);
/** alle möglichen Züge an einem Halt */
export const zuegeVon = (f: readonly number[], orte: readonly Ort[]): string[] => ([1, -1] as const).flatMap((auf) => orte.reduce<string[]>((l, o) => l.flatMap((w) => wege(f, o, auf).map((r) => w + r)), [""])).filter((w) => w.length === orte.length);
/** ein kürzester Weg */
export function kuerzester(b: BergpaarBrett): string[] {
  const key = (o: readonly Ort[]) => o.map((p) => `${p.s},${p.h}`).join(";"), von = new Map<string, { vor: string; wort: string } | null>([[key(anfang(b)), null]]);
  let rand = [anfang(b)];
  while (rand.length) {
    const neu: Ort[][] = [];
    for (const o of rand) {
      if (amZiel(b, o).every(Boolean)) { const weg: string[] = []; for (let k = key(o), v = von.get(k); v; k = v.vor, v = von.get(k)) weg.unshift(v.wort); return weg; }
      for (const w of zuegeVon(b.hoehen, o)) { const n = zug(b.hoehen, o, w)!; if (!von.has(key(n))) { von.set(key(n), { vor: key(o), wort: w }); neu.push(n); } }
    }
    rand = neu;
  }
  return [];
}
/** „bei 3“ oder „zwischen 3 und 4“ */
export const ortText = (f: readonly number[], o: Ort): string => (aufPunkt(f, o) ? `bei ${o.s}` : `zwischen ${o.s} und ${o.s + 1}`);

const letzte = (v: Versuch) => { const b = v.brett as Brett as BergpaarBrett, h = halte(b, (v.stand as BergpaarStand).zuege); return { b, orte: h?.at(-1) ?? anfang(b) }; };
knobelArt("bergpaar", {
  leer: () => ({ art: "bergpaar", zuege: [] }),
  istStand: (w) => Array.isArray(w.zuege) && w.zuege.length <= 400 && w.zuege.every((z) => typeof z === "string" && /^[lr]{2,3}$/.test(z)),
  passt: (b, s) => halte(b, s.zuege) !== null,
  fehlt: (b, s) => {
    const da = amZiel(b, halte(b, s.zuege)!.at(-1)!), i = da.indexOf(false);
    return s.zuege.length === 0 ? "Noch steht jeder am Start." : i < 0 ? null : `${b.leute[i].name} ist noch nicht am Ziel.`;
  },
  brettText: (b) => `Berg aus geraden Hängen, Hoch- und Tiefpunkte ab 0 mit den Höhen ${b.hoehen.join(", ")}. ${b.leute.map((p) => `${p.name} startet bei ${p.start} und soll zu ${p.ziel}.`).join(" ")} Alle sind immer gleich hoch.`,
  standText: (b, s) => { const o = halte(b, s.zuege)?.at(-1); return s.zuege.length && o ? `nach ${s.zuege.length} Zügen ${liste(o.map((p, i) => `${b.leute[i].name} ${ortText(b.hoehen, p)}`))}` : "leer"; },
  nachbarn: (_, l) => [{ ...l, zuege: l.zuege.slice(0, -1) }],
  teile: (s) => s.zuege.map((z, i) => `${i}${z}`),
  maengel: (b) => (b.hoehen.every((h, i) => i === 0 || h !== b.hoehen[i - 1]) && b.hoehen.slice(1, -1).every((h, i) => (b.hoehen[i] < h) === (b.hoehen[i + 2] < h)) && new Set(b.leute.map((p) => b.hoehen[p.start])).size === 1 ? [] : ["Bergpaar: Hoch- und Tiefpunkte wechseln sich ab, alle starten gleich hoch."]),
});
knobelRegel("bergpaar.oben", (v) => { const { b, orte } = letzte(v), i = amZiel(b, orte).indexOf(false); return i < 0 ? null : `${b.leute[i].name} ist noch nicht am Ziel.`; });
knobelMessung("bergpaar.zuege", (v) => (v.stand as BergpaarStand).zuege.length);
