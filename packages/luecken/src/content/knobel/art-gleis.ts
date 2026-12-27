// Brettart „gleis“: Karten mit Termen ax³ + bx² + cx als Gleise über je ein Kästchen aneinanderlegen. Ohne Knick heißt: f′(1) links = f′(0) rechts, an den
// Bahnsteigen ist die Steigung 0. ziel = Höhe des Bahnhofs; frei = eine Strecke über beide Reihen, Lücken rücken zusammen; paar = zwei Strecken, gleiche Höhe.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { istPlaetze, leerePlaetze, plaetzeFrei, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface GleisBrett { art: "gleis"; karten: [a: number, b: number, c: number][]; form: "ziel" | "frei" | "paar"; ziel?: number }
export interface GleisStand { art: "gleis"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { gleis: GleisBrett }
  interface StandArten { gleis: GleisStand }
}

export const platzZahl = (b: Pick<GleisBrett, "form">): number => (b.form === "ziel" ? 4 : 8);
type Term = readonly number[];
export const vorn = ([, , c]: Term): number => c;
export const hinten = ([a, b, c]: Term): number => 3 * a + 2 * b + c;
export const gewinn = ([a, b, c]: Term): number => a + b + c;
/** „−2x³ + 4x² − 2x“ in Summanden: ["−2x³", "+ 4x²", "− 2x"] */
export function summanden(k: Term): string[] {
  const da = k.map((n, i) => ({ n, x: ["x³", "x²", "x"][i] })).filter(({ n }) => n !== 0);
  return da.map(({ n, x }, i) => `${n < 0 ? (i ? "− " : "−") : i ? "+ " : ""}${Math.abs(n) === 1 ? "" : Math.abs(n)}${x}`);
}
export const gleisTerm = (k: Term): string => summanden(k).join(" ");
/** gelegte Strecken: Nummern der Karten mit ihrem Platz, Lücken rücken zusammen */
export function strecken(b: Pick<GleisBrett, "form">, s: GleisStand): { karte: number; platz: number }[][] {
  const reihe = (von: number, bis: number) => s.plaetze.slice(von, bis).flatMap((karte, i) => (karte === null ? [] : [{ karte, platz: von + i }]));
  return b.form === "paar" ? [reihe(0, 4), reihe(4, 8)] : [reihe(0, 8)];
}
/** erster Knick einer Strecke: vor Gleis nr (ab 0; nr = Länge: am Bahnhof), Steigung davor und danach; null = keiner */
export function knick(b: Pick<GleisBrett, "karten">, strecke: readonly { karte: number }[]): { nr: number; vor: number; nach: number } | null {
  let vor = 0;
  for (const [nr, { karte }] of strecke.entries()) { const nach = vorn(b.karten[karte]); if (nach !== vor) return { nr, vor, nach }; vor = hinten(b.karten[karte]); }
  return vor ? { nr: strecke.length, vor, nach: 0 } : null;
}
export const endhoehe = (b: Pick<GleisBrett, "karten">, strecke: readonly { karte: number }[]): number => strecke.reduce((h, { karte }) => h + gewinn(b.karten[karte]), 0);
const text = (b: GleisBrett, k: number | null) => (k === null ? "_" : gleisTerm(b.karten[k]));

knobelArt("gleis", {
  leer: (b) => ({ art: "gleis", plaetze: leerePlaetze(platzZahl(b)) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, platzZahl(b), b.karten.length),
  fehlt: (b, s) => (b.form === "frei" ? (s.plaetze.some((k) => k !== null) ? null : "Lege zuerst ein Gleis.") : plaetzeFrei(s)),
  brettText: (b) => `Gleise ${b.karten.map(gleisTerm).join("; ")}, jedes von x = 0 bis x = 1. ${b.form === "ziel" ? `Eine Reihe mit 4 Plätzen, der Bahnhof liegt auf Höhe ${formatNumber(b.ziel ?? 0)}, der Start auf Höhe 0.` : b.form === "frei" ? "Eine Strecke mit bis zu 8 Plätzen." : "Zwei Strecken mit je 4 Plätzen."}`,
  standText: (b, s) => (b.form === "paar" ? [s.plaetze.slice(0, 4), s.plaetze.slice(4)] : [s.plaetze]).map((r) => r.map((k) => text(b, k)).join(" | ")).join(" / "),
  nachbarn: (b, l) => plaetzeNachbarn(l, b.karten.length),
  teile: plaetzeTeile,
});

/** Kein Knick; von links nach rechts gemeldet, stellen = betroffene Plätze */
knobelRegel("gleis.glatt", (v: Versuch) => {
  const b = v.brett as Brett as GleisBrett, alle = strecken(b, v.stand as GleisStand), z = formatNumber;
  for (const [i, s] of alle.entries()) {
    const k = knick(b, s);
    if (!k) continue;
    const wo = b.form === "paar" ? `Strecke ${i + 1}: ` : "", stellen = [s[k.nr - 1], s[k.nr]].filter(Boolean).map((q) => [q.platz]);
    if (k.nr === 0) return { text: `${wo}Der Bahnsteig ist waagerecht, Gleis 1 beginnt mit Steigung ${z(k.nach)}.`, stellen };
    if (k.nr === s.length) return { text: `${wo}Der Zug kommt mit Steigung ${z(k.vor)} an, der Bahnsteig ist waagerecht.`, stellen };
    return { text: `${wo}Knick zwischen Gleis ${k.nr} und ${k.nr + 1}, die Steigung springt von ${z(k.vor)} auf ${z(k.nach)}.`, stellen };
  }
  return null;
});
/** Der Bahnhof liegt auf Höhe ziel (form „ziel“) bzw. beide Strecken enden gleich hoch (form „paar“) */
knobelRegel("gleis.hoehe", (v: Versuch) => {
  const b = v.brett as Brett as GleisBrett, h = strecken(b, v.stand as GleisStand).map((s) => endhoehe(b, s)), z = formatNumber;
  if (b.form === "paar") return h[0] === h[1] ? null : `Ein Zug kommt auf Höhe ${z(h[0])} an, der andere auf Höhe ${z(h[1])}. Beide sollen zum selben Bahnhof.`;
  return h[0] === b.ziel ? null : `Der Zug kommt auf Höhe ${z(h[0])} an, der Bahnhof liegt auf Höhe ${z(b.ziel ?? 0)}. Der Start ist Höhe 0.`;
});
/** So hoch wie möglich; mit weiter: true angeben */
knobelRegel("gleis.hoch", (v: Versuch, { soll }) => {
  const b = v.brett as Brett as GleisBrett, h = endhoehe(b, strecken(b, v.stand as GleisStand)[0]);
  return h === soll ? null : `Der Bahnhof liegt auf Höhe ${formatNumber(h)}. Es geht noch höher.`;
});
