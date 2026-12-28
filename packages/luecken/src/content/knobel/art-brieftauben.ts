// Brettart „brieftauben“: Jede Taube kommt mit der Wahrscheinlichkeit 1/2 an, also sind alle Morgen gleich wahrscheinlich. Entweder tragen die Tauben
// Kopien von Briefseiten (alle Seiten sollen da sein) oder Zettel mit Termen (alle Geheimzahlen sollen sich ausrechnen lassen, voller Rang).
import { knobelArt } from "./arten";
import { kleineZahlen } from "./deckung";
import { istPlaetze, leerePlaetze, plaetzeFrei, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface BrieftaubenBrett {
  art: "brieftauben";
  /** so viele Seiten oder Zettel trägt jede Taube */
  je: number[];
  /** an mindestens so vielen Morgen soll alles da sein */
  ziel: number;
  /** Briefseiten A, B … statt Zetteln */
  seiten?: number;
  /** Terme wie „2a − b + c“, jeder einmal */
  zettel?: string[];
  /** Zahl der Geheimzahlen a, b … */
  zahlen?: number;
}
/** kopien: Taube für Taube je Seite 0 oder 1; plaetze: Taube für Taube die Nummern der Zettel. Das jeweils andere bleibt leer. */
export interface BrieftaubenStand { art: "brieftauben"; kopien: number[]; plaetze: (number | null)[] }
declare module "./typen" { interface BrettArten { brieftauben: BrieftaubenBrett } interface StandArten { brieftauben: BrieftaubenStand } }

/** alle Morgen als Bitmuster der angekommenen Tauben (Bit 0 = Taube 1), erst die mit vielen Tauben */
export const morgenListe = (tauben: number): number[] => { const n = (m: number) => { let z = 0; for (let x = m; x; x >>= 1) z += x & 1; return z; }; return Array.from({ length: 2 ** tauben }, (_, m) => m).sort((a, b) => n(b) - n(a) || a - b); };
export const angekommen = (m: number, tauben: number): number[] => Array.from({ length: tauben }, (_, i) => i).filter((i) => m & (1 << i));
/** Vorfaktoren von a, b, c … in einem Term */
export const vorfaktoren = (term: string, zahlen: number): number[] => { const v = Array.from({ length: zahlen }, () => 0); for (const [, vz, zahl, x] of term.replace(/\s/g, "").matchAll(/([+−]?)(\d*)([a-d])/g)) v[x.charCodeAt(0) - 97] += (vz === "−" ? -1 : 1) * Number(zahl || 1); return v; };
/** Nummern der Zeilen, die schon aus den vorigen folgen */
export function ueberfluessig(zeilen: readonly (readonly number[])[]): number[] {
  const da: number[][] = [], out: number[] = [];
  zeilen.forEach((z, nr) => {
    let v = [...z];
    for (const d of da) { const k = d.findIndex((x) => x !== 0); if (v[k]) { const a = d[k], b = v[k]; v = v.map((x, i) => x * a - d[i] * b); } }
    if (v.some((x) => x !== 0)) da.push(v); else out.push(nr);
  });
  return out;
}
/** Plätze der Taube t */
export const plaetzeDer = (b: BrieftaubenBrett, t: number): number[] => { const ab = b.je.slice(0, t).reduce((x, y) => x + y, 0); return Array.from({ length: b.je[t] }, (_, i) => ab + i); };
export interface Morgen { gut: boolean; /** diese Seite fehlt (0 = A) */ fehlt?: number; /** dieser Platz trägt einen Zettel, der nichts Neues sagt */ zuviel?: number }
export function morgenVon(b: BrieftaubenBrett, s: BrieftaubenStand, m: number): Morgen {
  const da = angekommen(m, b.je.length);
  if (b.seiten) { const f = Array.from({ length: b.seiten }, (_, q) => q).find((q) => !da.some((t) => s.kopien[t * b.seiten! + q])); return f === undefined ? { gut: true } : { gut: false, fehlt: f }; }
  const orte = da.flatMap((t) => plaetzeDer(b, t)).filter((p) => s.plaetze[p] !== null), weg = ueberfluessig(orte.map((p) => vorfaktoren(b.zettel![s.plaetze[p]!], b.zahlen!)));
  return orte.length - weg.length === b.zahlen ? { gut: true } : { gut: false, ...(weg.length ? { zuviel: orte[weg[0]] } : {}) };
}
export const guteMorgen = (b: BrieftaubenBrett, s: BrieftaubenStand): number => morgenListe(b.je.length).filter((m) => morgenVon(b, s, m).gut).length;
/** diesen schlechten Morgen zeigt das Brett: bei Zetteln einen, an dem es genug Zettel wären */
export function beispielMorgen(b: BrieftaubenBrett, s: BrieftaubenStand): number {
  const alle = morgenListe(b.je.length), genug = b.zettel ? Math.ceil(b.zahlen! / b.je[0]) : 0, schlecht = alle.flatMap((m, i) => (morgenVon(b, s, m).gut ? [] : [i]));
  return (genug ? schlecht.find((i) => angekommen(alle[i], b.je.length).length === genug) : undefined) ?? schlecht[0];
}

export const SEITE = "ABCDEF";
const von = (v: Versuch): [BrieftaubenBrett, BrieftaubenStand] => [v.brett as Brett as BrieftaubenBrett, v.stand as BrieftaubenStand];
const kopienVon = (b: BrieftaubenBrett, s: BrieftaubenStand, t: number) => Array.from({ length: b.seiten! }, (_, q) => q).filter((q) => s.kopien[t * b.seiten! + q]);
knobelArt("brieftauben", {
  leer: (b) => ({ art: "brieftauben", kopien: Array.from({ length: b.seiten ? b.seiten * b.je.length : 0 }, () => 0), plaetze: b.zettel ? leerePlaetze(b.je.reduce((x, y) => x + y, 0)) : [] }),
  istStand: (w) => (Array.isArray(w.kopien) && w.kopien.length === 0 ? true : kleineZahlen(w.kopien, 1, 36)) && istPlaetze(w.plaetze),
  passt: (b, s) => (b.seiten ? s.kopien.length === b.seiten * b.je.length && s.plaetze.length === 0 : s.kopien.length === 0 && plaetzePassen(s, b.je.reduce((x, y) => x + y, 0), b.zettel!.length)),
  fehlt: (b, s) => {
    if (b.zettel) { const n = s.plaetze.filter((p) => p === null).length; return b.zettel.length > s.plaetze.length ? plaetzeFrei(s) : !n ? null : n === 1 ? "Ein Zettel liegt noch da. Alle sollen mitfliegen." : `Es liegen noch ${n} Zettel da. Alle sollen mitfliegen.`; }
    const t = b.je.findIndex((n, i) => kopienVon(b, s, i).length !== n), n = t < 0 ? 0 : kopienVon(b, s, t).length;
    return t < 0 ? null : `Taube ${t + 1} trägt ${n === 0 ? "keine Seite" : n === 1 ? "eine Seite" : `${n} Seiten`}, ${b.je[t] === 1 ? "es soll eine" : `es sollen ${b.je[t]}`} sein.`;
  },
  brettText: (b) => `${b.je.length} Tauben, jede kommt mit der Wahrscheinlichkeit 1/2 an. ${b.seiten ? `Sie tragen Kopien der Seiten ${[...SEITE.slice(0, b.seiten)].join(", ")}, und zwar ${b.je.join(", ")} Seiten.` : `Zettel: ${b.zettel!.join("; ")}. Jede Taube trägt ${b.je[0]}.`} Alles soll an mindestens ${b.ziel} von ${2 ** b.je.length} Morgen bekannt sein.`,
  standText: (b, s) => b.je.map((_, t) => `Taube ${t + 1}: ${(b.seiten ? kopienVon(b, s, t).map((q) => SEITE[q]) : plaetzeDer(b, t).flatMap((p) => (s.plaetze[p] === null ? [] : [b.zettel![s.plaetze[p]!]]))).join(" und ") || "leer"}`).join("; "),
  nachbarn: (b, l) => (b.zettel ? plaetzeNachbarn(l, b.zettel.length) : b.je.flatMap((_, t) => kopienVon(b, l, t).flatMap((q) => Array.from({ length: b.seiten! }, (_, r) => r).filter((r) => !l.kopien[t * b.seiten! + r]).map((r) => ({ ...l, kopien: l.kopien.map((x, i) => (i === t * b.seiten! + q ? 0 : i === t * b.seiten! + r ? 1 : x)) }))))),
  teile: (s) => (s.kopien.length ? s.kopien.map((x, i) => `${i}:${x}`) : plaetzeTeile(s)),
  maengel: (b) => [...(!b.seiten === !b.zettel ? ["Brieftauben: Entweder Seiten oder Zettel."] : []), ...(b.zettel && new Set(b.zettel).size !== b.zettel.length ? ["Brieftauben: Ein Zettel kommt doppelt vor."] : [])],
});
knobelMessung("brieftauben.morgen", (v) => guteMorgen(...von(v)));
/** genug gute Morgen; stellen = [[Nummer eines schlechten Morgens]] */
knobelRegel("brieftauben.genug", (v) => {
  const [b, s] = von(v), n = guteMorgen(b, s), alle = 2 ** b.je.length;
  if (n >= b.ziel) return null;
  const nie = b.seiten ? Array.from({ length: b.seiten }, (_, q) => q).find((q) => b.je.every((_, t) => !s.kopien[t * b.seiten! + q])) : undefined, bsp = beispielMorgen(b, s);
  return { text: nie !== undefined ? `Die Seite ${SEITE[nie]} trägt niemand.` : b.seiten ? `Der ganze Brief kommt an ${n} von ${alle} Morgen an, gesucht sind mindestens ${b.ziel}.` : `An ${n} von ${alle} Morgen kennst du alle Zahlen, gesucht sind mindestens ${b.ziel}.`, stellen: [[bsp]] };
});
