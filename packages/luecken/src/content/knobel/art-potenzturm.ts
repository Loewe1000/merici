// Brettart „potenzturm“: Karten zu Potenztürmen stapeln, unten die Grundzahl, darauf eine oder zwei Hochzahlen. Gerechnet wird genau:
// Jeder Wert ist ± r^x mit einer Grundzahl r, die selbst keine Potenz ist, und x als Produkt von Primzahlen mit Bruchhochzahlen.
import { formatNumber } from "../check";
import { type Bruch, bruchLesen, mal } from "./bruch";
import { knobelArt } from "./arten";
import { freiePlaetze, istPlaetze, leerePlaetze, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";

export interface PotenzturmBrett {
  art: "potenzturm";
  /** „8“, „−1“, „1/3“ */
  karten: string[];
  tuerme: 2 | 3;
  /** Karten je Turm */
  hoehe: 2 | 3;
}
export interface PotenzturmStand { art: "potenzturm"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { potenzturm: PotenzturmBrett }
  interface StandArten { potenzturm: PotenzturmStand }
}

/** ± Produkt p^e, der Größe nach; leer = 1 */
interface Produkt { minus: boolean; prim: [p: number, e: Bruch][] }
function zerlege(b: Bruch): Produkt {
  const prim: [number, Bruch][] = [];
  for (const [n, vz] of [[Math.abs(b[0]), 1], [b[1], -1]]) for (let rest = n, p = 2; rest > 1; p++) { let e = 0; while (rest % p === 0) { rest /= p; e++; } if (e) prim.push([p, [vz * e, 1]]); }
  return { minus: b[0] < 0, prim: prim.sort((x, y) => x[0] - y[0]) };
}
const zahl = (z: Produkt): number => (z.minus ? -1 : 1) * Math.exp(z.prim.reduce((s, [p, e]) => s + (e[0] / e[1]) * Math.log(p), 0));
const ganzzahlig = (z: Produkt): boolean => z.prim.every(([, e]) => e[1] === 1 && e[0] >= 0);
/** z hoch c; null = Wurzel aus einer negativen Zahl */
const hoch = (z: Produkt, c: Bruch): Produkt | null => (z.minus && c[1] > 1 ? null : { minus: z.minus && c[0] % 2 !== 0, prim: z.prim.map(([p, e]) => [p, mal(e, c)]) });

export interface Turmwert { minus: boolean; r: number; x: Produkt; /** ln des Betrags */ ln: number; /** gleiche Werte haben dieselbe Marke */ marke: string }
/** Wert von a^b bzw. a^(b^c); Text = warum es keinen gibt */
export function turmwert(karten: readonly string[]): Turmwert | string {
  const [a, b, c] = karten.map((k) => bruchLesen(k)!), e = c ? hoch(zerlege(b), c) : zerlege(b), wurzelAus = (k: string) => `hier eine Wurzel aus ${k} gezogen wird`;
  if (!e) return wurzelAus(karten[1]);
  const unten = zerlege(a);
  if (unten.minus && !ganzzahlig(e)) return e.prim.every(([, h]) => h[1] === 1) ? wurzelAus(karten[0]) : `${karten[0]} hier keine ganze Hochzahl bekommt`;
  const ungerade = !e.prim.some(([p]) => p === 2), minus = unten.minus && ungerade;
  if (!unten.prim.length) return { minus, r: 1, x: { minus: false, prim: [] }, ln: 0, marke: `${minus ? "-" : ""}1` };
  // Grundzahl ohne gemeinsamen Teiler der Hochzahlen und größer als 1
  const ggt = (m: number, n: number): number => (n ? ggt(n, m % n) : Math.abs(m)), g = unten.prim.reduce((t, [, h]) => ggt(t, h[0]), 0), kern: Produkt = { minus: false, prim: unten.prim.map(([p, h]) => [p, [h[0] / g, 1]]) };
  const klein = zahl(kern) < 1, r = Math.round(klein ? 1 / zahl(kern) : zahl(kern)), faktor = zerlege([klein ? -g : g, 1]);
  const prim = new Map(e.prim);
  for (const [p, h] of faktor.prim) prim.set(p, [(prim.get(p)?.[0] ?? 0) + h[0] * (prim.get(p)?.[1] ?? 1), prim.get(p)?.[1] ?? 1]);
  const x: Produkt = { minus: e.minus !== faktor.minus, prim: [...prim].filter(([, h]) => h[0] !== 0).sort((m, n) => m[0] - n[0]) };
  return { minus, r, x, ln: zahl(x) * Math.log(r), marke: `${minus ? "-" : ""}${r}^${x.minus ? "-" : ""}${x.prim.map(([p, h]) => `${p}:${h[0]}/${h[1]}`).join(",")}` };
}
const HOCH = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** ganze Hochzahl als kleine Ziffern */
export const hochText = (n: number): string => (n < 0 ? "⁻" : "") + [...String(Math.abs(n))].map((z) => HOCH[Number(z)]).join("");
/** „512“, „1/9“, „≈ 1,8 · 10¹⁹“ */
export function wertText(w: Turmwert): string {
  const vor = w.minus ? "−" : "", x = zahl(w.x);
  if (w.r === 1) return `${vor}1`;
  if (ganzzahlig(w.x) && Math.abs(w.ln) < 23) { const n = Math.round(w.r ** Math.abs(Math.round(x))); return x > 0 ? vor + formatNumber(n) : `${vor}1/${n}`; }
  if (w.ln > 2302) return `${vor ? "unter −" : "über "}10¹⁰⁰⁰`;
  if (w.ln < -6) return "fast 0";
  if (w.ln < 14) return `≈ ${vor}${formatNumber(Math.round(Math.exp(w.ln) * 100) / 100)}`;
  let zehner = Math.floor(w.ln / Math.LN10), vorn = Math.round(10 ** (w.ln / Math.LN10 - zehner) * 10) / 10;
  if (vorn >= 10) { zehner++; vorn = 1; }
  // eine reine Zehnerpotenz ist genau
  if (Number.isInteger(Math.log10(w.r)) && ganzzahlig(w.x)) return `${vor}10${hochText(zehner)}`;
  return `≈ ${vor}${formatNumber(vorn)} · 10${hochText(zehner)}`;
}
/** Kartentexte eines Turms von unten nach oben; null = noch nicht fertig */
export const turmKarten = (b: PotenzturmBrett, s: PotenzturmStand, turm: number): string[] | null => { const da = s.plaetze.slice(turm * b.hoehe, (turm + 1) * b.hoehe); return da.some((k) => k === null) ? null : da.map((k) => b.karten[k!]); };
const klammer = (k: string): string => (/[−/]/.test(k) ? `(${k})` : k);

const WO = [["ersten", "zweiten"], ["ersten", "zweiten", "dritten"]];
knobelArt("potenzturm", {
  leer: (b) => ({ art: "potenzturm", plaetze: leerePlaetze(b.tuerme * b.hoehe) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, b.tuerme * b.hoehe, b.karten.length),
  fehlt: (b, s) => {
    const n = freiePlaetze(s), turm = Math.floor(s.plaetze.indexOf(null) / b.hoehe);
    return !n ? null : n === 1 ? `Im ${WO[b.tuerme - 2][turm]} Turm fehlt noch eine Karte.` : `Es sind noch ${n} Plätze frei.`;
  },
  brettText: (b) => `Karten ${b.karten.join(", ")}; ${b.tuerme === 2 ? "zwei" : "drei"} Türme mit je ${b.hoehe} Plätzen: unten die Grundzahl, darauf ${b.hoehe === 2 ? "die Hochzahl" : "zwei Hochzahlen"}`,
  standText: (b, s) => Array.from({ length: b.tuerme }, (_, t) => s.plaetze.slice(t * b.hoehe, (t + 1) * b.hoehe).map((k) => (k === null ? "_" : klammer(b.karten[k]))).join("^")).join(" und "),
  nachbarn: (b, l) => plaetzeNachbarn(l, b.karten.length),
  teile: plaetzeTeile,
  maengel: (b) => [...(new Set(b.karten).size === b.karten.length ? [] : ["Potenzturm: Eine Karte kommt doppelt vor."]), ...(b.karten.every((k) => { const z = bruchLesen(k); return z && z[0] !== 0; }) ? [] : ["Potenzturm: Eine Karte ist keine Zahl oder 0."])],
});

/** Alle Türme haben einen Wert, und zwar denselben; stellen = [Turm] */
knobelRegel("potenzturm.gleich", (v: Versuch) => {
  const b = v.brett as PotenzturmBrett, s = v.stand as PotenzturmStand, tuerme = Array.from({ length: b.tuerme }, (_, t) => turmKarten(b, s, t)!), werte = tuerme.map(turmwert);
  const ohne = werte.findIndex((w) => typeof w === "string");
  if (ohne >= 0) return { text: `Turm ${ohne + 1} hat keinen Wert, weil ${werte[ohne] as string}.`, stellen: [[ohne]] };
  const da = werte as Turmwert[];
  if (da.every((w) => w.marke === da[0].marke)) return null;
  if (b.tuerme === 3) { const gleich = da.findIndex((w, i) => da.some((x, j) => j !== i && x.marke === w.marke)); return gleich < 0 ? "Die drei Türme sind verschieden viel wert. Alle drei sollen gleich sein." : "Nur zwei der Türme sind gleich viel wert. Alle drei sollen gleich sein."; }
  return `Die Türme sind ${wertText(da[0])} und ${wertText(da[1])} wert. Beide sollen gleich sein.`;
});
