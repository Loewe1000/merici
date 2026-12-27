// Brettart „gruppenfoto“: Leute aufs Foto holen, jeder mit oder ohne Mütze, Brille und Schal. Gezählt wird in Vierfeldertafeln, ob ein Merkmal etwas
// über ein anderes verrät.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface GruppenfotoBrett {
  art: "gruppenfoto"; /** je Person die Summe ihrer Merkmale: 1 = Mütze, 2 = Brille, 4 = Schal */ leute: number[]; /** 3 = auch Schal */ merkmale: 2 | 3; /** genau so viele aufs Foto; fehlt = so viele wie möglich */ genau?: number;
}
export interface GruppenfotoStand { art: "gruppenfoto"; drin: number[] }
declare module "./typen" {
  interface BrettArten { gruppenfoto: GruppenfotoBrett }
  interface StandArten { gruppenfoto: GruppenfotoStand }
}
export const MERKMALE = [{ mit: "mit Mütze", ohne: "ohne Mütze", ein: "eine Mütze", kein: "keine Mütze" }, { mit: "mit Brille", ohne: "ohne Brille", ein: "eine Brille", kein: "keine Brille" }, { mit: "mit Schal", ohne: "ohne Schal", ein: "einen Schal", kein: "keinen Schal" }] as const;
/** Sorte, die fehlt: Mütze und Brille, nur Mütze, nur Brille, keins von beiden */
const FEHLT = ["Auf dem Foto trägt niemand Mütze und Brille zusammen.", "Auf dem Foto trägt niemand nur eine Mütze.", "Auf dem Foto trägt niemand nur eine Brille.", "Auf dem Foto trägt jeder eine Mütze oder eine Brille."];
/** Paare der Merkmale: [Zeilen, Spalten] der Tafeln */
export const paare = (merkmale: number): [number, number][] => (merkmale === 2 ? [[0, 1]] : [[0, 1], [0, 2], [1, 2]]);
/** Vierfeldertafel [mit mit, mit ohne, ohne mit, ohne ohne] zu zwei Merkmalen */
export function tafelVon(leute: readonly number[], drin: readonly number[], [z, s]: readonly [number, number]): [number, number, number, number] {
  const t: [number, number, number, number] = [0, 0, 0, 0];
  leute.forEach((p, i) => { if (drin[i]) t[((p >> z) & 1 ? 0 : 2) + ((p >> s) & 1 ? 0 : 1)]++; });
  return t;
}
export const verraetNichts = ([a, b, c, d]: readonly number[]): boolean => a > 0 && b > 0 && c > 0 && d > 0 && a * d === b * c;

const b = (v: Versuch) => v.brett as Brett as GruppenfotoBrett, drin = (v: Versuch) => (v.stand as GruppenfotoStand).drin, zahl = (d: readonly number[]) => d.filter(Boolean).length;
knobelArt("gruppenfoto", {
  leer: (w) => ({ art: "gruppenfoto", drin: Array(w.leute.length).fill(0) }),
  istStand: (w) => Array.isArray(w.drin) && w.drin.length <= 30 && w.drin.every((f) => f === 0 || f === 1),
  passt: (w, s) => s.drin.length === w.leute.length,
  fehlt: (w, s) => { const n = zahl(s.drin); return !n ? "Hol zuerst Leute aufs Foto." : w.genau && n !== w.genau ? `Es ${n === 1 ? "ist eine Person" : `sind ${n} Leute`} auf dem Foto, es sollen ${w.genau} sein.` : null; },
  brettText: (w) => `Zur Auswahl stehen ${w.leute.length} Leute: ${Array.from({ length: 1 << w.merkmale }, (_, m) => [w.leute.filter((p) => p === m).length, MERKMALE.slice(0, w.merkmale).map((x, k) => ((m >> k) & 1 ? x.mit : x.ohne)).join(", ")] as const).filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join("; ")}.`,
  standText: (w, s) => Array.from({ length: 1 << w.merkmale }, (_, m) => [w.leute.filter((p, i) => p === m && s.drin[i]).length, ["M", "B", "S"].filter((_, k) => (m >> k) & 1).join("") || "ohne alles"] as const).filter(([n]) => n).map(([n, t]) => `${n}x ${t}`).join(", ") || "niemand",
  // jemand geht, jemand anderes kommt
  nachbarn: (w, l) => l.drin.flatMap((f, i): GruppenfotoStand[] => (f ? l.drin.flatMap((g, j) => (g || w.leute[i] === w.leute[j] ? [] : [{ art: "gruppenfoto" as const, drin: l.drin.map((h, k) => (k === i ? 0 : k === j ? 1 : h)) }])) : [])).slice(0, 24),
  teile: (s) => s.drin.map((f, i) => `${i}.${f}`),
  maengel: (w) => (w.leute.some((p) => p < 0 || p >= 1 << w.merkmale) ? ["Person mit unbekanntem Merkmal"] : []),
});
knobelMessung("gruppenfoto.leute", (v) => zahl(drin(v)));
/** alle vier Sorten müssen da sein (bei jedem Paar von Merkmalen) */
knobelRegel("gruppenfoto.sorten", (v) => {
  for (const [z, s] of paare(b(v).merkmale)) {
    const t = tafelVon(b(v).leute, drin(v), [z, s]), k = t.findIndex((n) => !n);
    if (k < 0) continue;
    if (b(v).merkmale === 2) return FEHLT[k];
    const a = MERKMALE[z], c = MERKMALE[s];
    return k === 3 ? `Auf dem Foto trägt jeder ${a.ein} oder ${c.ein}.` : `Auf dem Foto trägt niemand ${k === 2 ? a.kein : a.ein} ${k === 0 ? "und" : "und dazu"} ${k === 1 ? c.kein : c.ein}.`;
  }
  return null;
});
/** gleiche Anteile in beiden Zeilen, bei jedem Paar */
knobelRegel("gruppenfoto.anteile", (v) => {
  for (const [z, s] of paare(b(v).merkmale)) {
    const [a, c, d, e] = tafelVon(b(v).leute, drin(v), [z, s]);
    if (a * e !== c * d) return `${MERKMALE[z].mit.replace("mit", "Mit")} ${a === 1 && a + c > 1 ? "trägt" : "tragen"} ${a} von ${a + c} ${MERKMALE[s].ein}, ${MERKMALE[z].ohne} ${d} von ${d + e}. Die Anteile sind ungleich.`;
  }
  return null;
});
