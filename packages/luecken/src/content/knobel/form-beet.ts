// Form „beet“ des Zahlenbretts: ein Beet aus a mal b Feldern, daran ein Weg aus Platten, ringsum, an drei Seiten (Hauswand) oder an zwei (Mauerecke).
// Zwei Felder je Beet. Felder und Platten werden erst nach „Prüfen“ gezählt.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

/** a liegt bei „wand“ an der Hauswand, w = Breite des Wegs in Platten */
export type BeetLage = "ring" | "wand" | "ecke";
export interface BeetAngabe { lage: BeetLage; weg: number; /** Felder = mal · Platten + plus */ mal: number; plus: number }
declare module "./typen" {
  interface ZahlenFormen { beet: true }
  interface ZahlenBrett { beet?: BeetAngabe }
}

/** Platten des Wegs um ein Beet a × b */
export function platten({ lage, weg: w }: Pick<BeetAngabe, "lage" | "weg">, a: number, b: number): number {
  return lage === "ring" ? (a + 2 * w) * (b + 2 * w) - a * b : lage === "wand" ? (a + 2 * w) * (b + w) - a * b : (a + w) * (b + w) - a * b;
}
export const passtBeet = (beet: BeetAngabe, a: number, b: number): boolean => a * b === beet.mal * platten(beet, a, b) + beet.plus;
/** Seiten je Beet, null = leer */
export const beeteVon = (stand: Stand): [number | null, number | null][] => { const w = stand.art === "zahlen" ? stand.texte.map(feldZahl) : []; return Array.from({ length: w.length / 2 }, (_, i) => [w[2 * i], w[2 * i + 1]]); };
const ganze = (stand: Stand) => beeteVon(stand) as [number, number][];
/** gleiches Beet; an der Hauswand zählt gedreht als verschieden */
const gleich = (lage: BeetLage, [a, b]: readonly number[], [c, d]: readonly number[]): boolean => (a === c && b === d) || (lage !== "wand" && a === d && b === c);
const ORT = { ring: "ringsum", wand: "an einer Hauswand, Weg an den drei anderen Seiten", ecke: "in einer Mauerecke, Weg an den zwei anderen Seiten" } as const;
const n = (z: number, eins: string, viele: string) => `${z} ${z === 1 ? eins : viele}`;

knobelForm("zahlen", "beet", {
  brettText: (brett) => { const b = brett.beet!, viele = brett.felder.length > 2; return `${viele ? "Zwei Beete" : "Beet"} ${ORT[b.lage]}, der Weg ist ${n(b.weg, "Platte", "Platten")} breit. Einzustellen sind die Seiten${viele ? " beider Beete" : ""}${b.lage === "wand" ? " (zuerst die an der Wand)" : ""}, ${brett.felder[0].von} bis ${brett.felder[0].bis}. Zahl der Felder = ${b.mal === 1 ? "" : `${b.mal} · `}Zahl der Platten${b.plus ? ` ${b.plus > 0 ? "+" : "−"} ${Math.abs(b.plus)}` : ""}.`; },
  standText: (_, s) => beeteVon(s).map(([a, b]) => `${a ?? "?"} mal ${b ?? "?"} Felder`).join("; "),
  maengel: (brett) => (brett.beet && brett.felder.length % 2 === 0 && brett.felder.every((f) => (f.von ?? 0) >= 1) ? [] : ["Beet: zwei Felder je Beet, jedes mindestens 1"]),
});

const beetVon = (v: { brett: unknown }) => (v.brett as ZahlenBrett).beet!;
/** Zeile für den Zettel: „3 mal 8 → 24 und 12“ */
knobelMessung("beet.zeile", (v) => ganze(v.stand).map(([a, b]) => `${a} · ${b} → ${a * b} und ${platten(beetVon(v), a, b)}`).join(";  "));
knobelMessung("beet.felder", (v) => { const [a, b] = ganze(v.stand)[0]; return a * b; });
/** Felder und Platten passen bei jedem Beet zueinander; stellen = [[Beet]] */
knobelRegel("beet.passt", (v) => {
  const beet = beetVon(v), alle = ganze(v.stand), i = alle.findIndex(([a, b]) => !passtBeet(beet, a, b));
  if (i < 0) return null;
  const [a, b] = alle[i], p = platten(beet, a, b), soll = beet.mal * p + beet.plus;
  return { text: `${alle.length > 1 ? `Beet ${i + 1}: ` : ""}Der Weg hat ${n(p, "Platte", "Platten")}. ${soll < 1 ? `${-beet.plus} Felder weniger kann kein Beet haben.` : `Dazu ${soll === 1 ? "gehört" : "gehören"} ${n(soll, "Feld", "Felder")}, dein Beet hat ${a * b}.`}`, stellen: [[i]] };
});
knobelRegel("beet.verschieden", (v) => { const [x, y] = ganze(v.stand), { lage } = beetVon(v); return !y || !gleich(lage, x, y) ? null : `Beide Beete sind gleich${x[0] === y[0] ? "" : ", nur gedreht"}. Gesucht sind zwei verschiedene.`; });
/** Das größte: { ziel }, steht mit weiter: true am Ende (gelb, kein Fehlversuch) */
knobelRegel("beet.groesstes", (v, d) => { const [a, b] = ganze(v.stand)[0]; return a * b >= Number(d.ziel) ? null : `Das stimmt, dein Beet hat ${a * b} Felder. Es geht noch größer.`; });
