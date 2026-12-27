// Brettart „drehbank“: eine Blechplatte aus Kästchen (1 cm breit) wird in ein rotes und ein blaues Stück zersägt. Dreht sich ein Stück um den Plattenrand,
// wird aus jedem Kästchen ein Ring: im n-ten Abstand von der Achse (2n − 1)π cm³. Beide Stücke sollen gleich viel Rauminhalt ergeben.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export type Drehachse = "unten" | "links";
export interface DrehbankBrett { art: "drehbank"; /** Zeilen von oben nach unten, „#“ = Blech, „.“ = fehlt */ platte: string[]; /** Ränder, um die gedreht wird */ achsen: Drehachse[]; /** verlangte Kästchen für Rot und Blau */ anzahl?: [number, number] }
/** Zeile für Zeile von oben links: 0 = kein Stück, 1 = rot, 2 = blau; Löcher immer 0 */
export interface DrehbankStand { art: "drehbank"; farben: number[] }
declare module "./typen" {
  interface BrettArten { drehbank: DrehbankBrett }
  interface StandArten { drehbank: DrehbankStand }
}
export const FARBWORT = ["", "Rot", "Blau"] as const;
export const ACHSWORT: Record<Drehachse, string> = { unten: "untere", links: "linke" };

export const breiteVon = (b: DrehbankBrett): number => b.platte[0].length;
export const istBlech = (b: DrehbankBrett, i: number): boolean => b.platte[Math.floor(i / breiteVon(b))]?.[i % breiteVon(b)] === "#";
/** Spalte und Reihe ab 1, Reihe 1 unten */
export const ortVon = (b: DrehbankBrett, i: number): { spalte: number; reihe: number } => ({ spalte: (i % breiteVon(b)) + 1, reihe: b.platte.length - Math.floor(i / breiteVon(b)) });
/** Rauminhalt des Stücks einer Farbe in π cm³ */
export const rauminhalt = (b: DrehbankBrett, farben: readonly number[], farbe: number, achse: Drehachse): number => farben.reduce((s, f, i) => { if (f !== farbe) return s; const { spalte, reihe } = ortVon(b, i); return s + 2 * (achse === "links" ? spalte : reihe) - 1; }, 0);
/** hängen alle Kästchen dieser Farbe über Seiten zusammen? */
export function zusammen(b: DrehbankBrett, farben: readonly number[], farbe: number): boolean {
  const n = breiteVon(b), start = farben.indexOf(farbe), da = new Set([start]), offen = [start];
  while (offen.length) { const i = offen.pop()!, x = i % n; for (const j of [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (j >= 0 && farben[j] === farbe && !da.has(j)) { da.add(j); offen.push(j); } }
  return da.size === farben.filter((f) => f === farbe).length;
}
const b = (v: Versuch) => v.brett as Brett as DrehbankBrett, farben = (v: Versuch) => (v.stand as DrehbankStand).farben, zahl = (l: readonly number[], f: number) => l.filter((x) => x === f).length;

knobelArt("drehbank", {
  leer: (w) => ({ art: "drehbank", farben: Array(w.platte.length * breiteVon(w)).fill(0) }),
  istStand: (w) => Array.isArray(w.farben) && w.farben.length <= 49 && w.farben.every((f) => f === 0 || f === 1 || f === 2),
  passt: (w, s) => s.farben.length === w.platte.length * breiteVon(w) && s.farben.every((f, i) => f === 0 || istBlech(w, i)),
  fehlt: (w, s) => {
    const leer = s.farben.filter((f, i) => f === 0 && istBlech(w, i)).length, ohne = [1, 2].find((f) => !s.farben.includes(f));
    return leer ? `${leer} Kästchen der Platte ${leer === 1 ? "gehört" : "gehören"} noch zu keinem Stück.` : ohne ? `Das ${ohne === 1 ? "rote" : "blaue"} Stück fehlt noch.` : null;
  },
  brettText: (w) => `Blechplatte, Zeilen von oben: ${w.platte.join(" / ")} (# = Blech). Jedes Kästchen wird rot oder blau. Gedreht wird um ${w.achsen.map((a) => `den ${a === "unten" ? "unteren" : "linken"} Rand`).join(" und um ")}.${w.anzahl ? ` Rot ${w.anzahl[0]} Kästchen, Blau ${w.anzahl[1]}.` : ""}`,
  standText: (w, s) => { const n = breiteVon(w); return w.platte.map((_, y) => s.farben.slice(y * n, y * n + n).map((f, x) => (istBlech(w, y * n + x) ? "-RB"[f] : ".")).join("")).join(" "); },
  nachbarn: (_, l) => l.farben.flatMap((f, i): DrehbankStand[] => (f ? [{ art: "drehbank", farben: l.farben.map((q, j) => (j === i ? 3 - f : q)) }] : [])),
  teile: (s) => s.farben.map((f, i) => `${i}.${f}`),
  maengel: (w) => { const n = breiteVon(w); return w.platte.every((z) => z.length === n && /^[#.]+$/.test(z)) && n <= 7 && w.platte.length <= 7 && w.achsen.length ? [] : ["Drehbank: höchstens 7 × 7 Kästchen, gleich lange Zeilen, mindestens eine Achse"]; },
});
/** Kästchen einer Farbe. Daten: farbe (1 rot, 2 blau) */
knobelMessung("drehbank.kaestchen", (v, d) => zahl(farben(v), Number(d.farbe)));
knobelRegel("drehbank.anzahl", (v) => { const [r, l] = [1, 2].map((f) => zahl(farben(v), f)), soll = b(v).anzahl!; return r === soll[0] && l === soll[1] ? null : `Rot hat ${r} Kästchen, Blau ${l}. Es sollen ${soll[0]} und ${soll[1]} sein.`; });
knobelRegel("drehbank.zusammen", (v) => { const f = [1, 2].find((q) => !zusammen(b(v), farben(v), q)); return f ? `Das ${f === 1 ? "rote" : "blaue"} Stück hängt nicht zusammen.` : null; });
knobelRegel("drehbank.gleich", (v) => {
  for (const a of b(v).achsen) { const [r, l] = [1, 2].map((f) => rauminhalt(b(v), farben(v), f, a)); if (r !== l) return `Um die ${ACHSWORT[a]} Achse ergibt Rot ${r}π\u00a0cm³ und Blau ${l}π\u00a0cm³. Es soll gleich viel sein.`; }
  return null;
});
/** nur als Bedingung für den Satz danach: die Stücke haben verschieden viele Kästchen */
knobelRegel("drehbank.verschiedenviel", (v) => (zahl(farben(v), 1) !== zahl(farben(v), 2) ? null : "Beide Stücke haben gleich viele Kästchen."));
