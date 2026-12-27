// Brettart „faeden“: Jeder Faden ist der Graph einer ganzrationalen Funktion. Verlangt ist, in welcher Reihenfolge die Fäden ganz weit links, ganz weit
// rechts und vielleicht bei x = 0 übereinanderliegen. Faktoren stehen in Zehnteln, verglichen wird exakt: Weit draußen entscheidet die höchste Hochzahl,
// in der sich zwei Funktionen unterscheiden, links bei ungerader Hochzahl umgekehrt.
import { knobelArt } from "./arten";
import { istPlaetze, leerePlaetze, freiePlaetze, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** [Hochzahl, Faktor in Zehnteln], höchste Hochzahl zuerst */
export type Fadenterm = [hoch: number, zehntel: number][];
export type Ort = "links" | "mitte" | "rechts";
export interface FaedenBrett {
  art: "faeden"; karten: Fadenterm[];
  /** Fäden von oben nach unten; Faden 0 = A. Links liegen sie immer der Reihe nach */
  rechts: number[]; mitte?: number[];
}
export interface FaedenStand { art: "faeden"; /** Karte je Faden */ plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { faeden: FaedenBrett }
  interface StandArten { faeden: FaedenStand }
}

export const fadenName = (i: number): string => "ABCDEFG"[i];
const HOCH = ["", "", "²", "³", "⁴", "⁵"];
/** „−0,1x⁴ + 3x²“ */
export const termText = (t: Fadenterm): string => t.map(([h, z], i) => {
  const betrag = String(Math.abs(z) / 10).replace(".", ","), zahl = h > 0 && betrag === "1" ? "" : betrag;
  return `${i ? (z < 0 ? " − " : " + ") : z < 0 ? "−" : ""}${zahl}${h ? `x${HOCH[h]}` : ""}`;
}).join("");
const faktor = (t: Fadenterm, h: number) => t.find(([x]) => x === h)?.[1] ?? 0;
/** > 0: a liegt dort über b */
export function ueber(a: Fadenterm, b: Fadenterm, wo: Ort): number {
  if (wo === "mitte") return faktor(a, 0) - faktor(b, 0);
  for (let h = 6; h >= 0; h--) { const d = faktor(a, h) - faktor(b, h); if (d) return wo === "links" && h % 2 ? -d : d; }
  return 0;
}
/** Reihenfolge der Fäden von oben nach unten mit diesen Karten */
export const reihenfolge = (terme: readonly Fadenterm[], wo: Ort): number[] => terme.map((_, i) => i).sort((p, q) => ueber(terme[q], terme[p], wo));
export const sollReihe = (b: FaedenBrett, wo: Ort): number[] | undefined => (wo === "links" ? b.rechts.map((_, i) => i) : b[wo]);
export const ORTE: Ort[] = ["links", "mitte", "rechts"];
/** erste zwei Fäden, die dort falsch herum liegen: [liegt oben, sollte oben liegen] */
export function verkehrt(b: FaedenBrett, terme: readonly Fadenterm[], wo: Ort): [number, number] | null {
  const soll = sollReihe(b, wo);
  if (!soll) return null;
  const ist = reihenfolge(terme, wo), i = ist.findIndex((x, k) => x !== soll[k]);
  return i < 0 ? null : [ist[i], soll[i]];
}
export const termeVon = (b: FaedenBrett, s: FaedenStand): Fadenterm[] => s.plaetze.map((k) => b.karten[k!]);

const brett = (v: Versuch) => v.brett as Brett as FaedenBrett, stand = (v: Versuch) => v.stand as FaedenStand, reihe = (l: readonly number[]) => l.map(fadenName).join(", ");
export const WO: Record<Ort, string> = { links: "Ganz weit links", mitte: "Bei x = 0", rechts: "Ganz weit rechts" };
knobelArt("faeden", {
  leer: (b) => ({ art: "faeden", plaetze: leerePlaetze(b.rechts.length) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, b.rechts.length, b.karten.length),
  fehlt: (_, s) => (freiePlaetze(s) ? "Es hat noch nicht jeder Faden eine Karte." : null),
  brettText: (b) => `Karten: ${b.karten.map(termText).join("; ")}. Fäden von oben nach unten: ${ORTE.flatMap((o) => { const s = sollReihe(b, o); return s ? [`${WO[o].toLowerCase()} ${reihe(s)}`] : []; }).join("; ")}.`,
  standText: (b, s) => s.plaetze.flatMap((k, i) => (k === null ? [] : [`${fadenName(i)}: ${termText(b.karten[k])}`])).join("; ") || "keine Karte",
  nachbarn: (b, l) => plaetzeNachbarn(l, b.karten.length),
  teile: plaetzeTeile,
  maengel: (b) => [...(b.mitte && new Set(b.karten.map((k) => faktor(k, 0))).size < b.karten.length ? ["Fäden: Bei x = 0 liegen zwei Karten gleich hoch."] : []), ...(b.karten.some((k, i) => b.karten.some((l, j) => j > i && !ueber(k, l, "rechts"))) ? ["Fäden: Zwei Karten sind gleich."] : [])],
});
/** alle verlangten Reihenfolgen stimmen */
knobelRegel("faeden.reihenfolge", (v) => {
  const b = brett(v), terme = termeVon(b, stand(v));
  for (const wo of ORTE) { const f = verkehrt(b, terme, wo); if (f) return `${WO[wo]} liegt Faden ${fadenName(f[0])} über Faden ${fadenName(f[1])}. Er soll darunter liegen.`; }
  return null;
});
