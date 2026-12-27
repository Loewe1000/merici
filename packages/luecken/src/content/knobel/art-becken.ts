// Brettart „becken“: Steine in ein Wasserbecken stellen, bis das Wasser genau am Rand steht. Alles in der Ansicht von vorn auf Kästchenpapier. Ein Stein
// steht auf dem Boden, flach oder hochkant, das Brett schiebt sie von links zusammen. Er hebt das Wasser nur mit dem Teil unter dem Rand.
import { knobelArt } from "./arten";
import { alsZahl, bruch, minus, NULL, plus, vergleiche, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

/** Rechteck oder rechtwinkliges Dreieck (rechter Winkel unten links), kürzere Seite zuerst */
export type Stein = ["R" | "D", number, number];
export interface BeckenBrett { art: "becken"; /** Breite, Höhe des Rands, Höhe des Wassers */ becken: [number, number, number][]; steine: Stein[]; /** alle Steine müssen hinein */ alle?: true }
/** je hineingestelltem Stein: Nummer, Becken, 1 = hochkant; in der Reihenfolge, in der sie stehen */
export interface BeckenStand { art: "becken"; drin: [number, number, number][] }
declare module "./typen" {
  interface BrettArten { becken: BeckenBrett }
  interface StandArten { becken: BeckenStand }
}
/** Breite und Höhe, wie der Stein steht */
export const masseVon = ([, p, q]: Stein, hoch: number): [number, number] => (hoch ? [p, q] : [q, p]);
/** Teil der Vorderfläche unter der Höhe r */
export function nass(stein: Stein, hoch: number, r: number): Bruch {
  const [b, h] = masseVon(stein, hoch), t = Math.min(h, r);
  return stein[0] === "R" ? bruch(b * t) : bruch(b * (2 * h * t - t * t), 2 * h);
}
/** dasselbe für jede Höhe, nur zum Zeichnen */
const nassZahl = (stein: Stein, hoch: number, r: number): number => { const [b, h] = masseVon(stein, hoch), t = Math.min(h, r); return stein[0] === "R" ? b * t : (b * (2 * h * t - t * t)) / (2 * h); };
export const breiteIm = (brett: BeckenBrett, drin: BeckenStand["drin"], becken: number): number => drin.reduce((s, [n, b, h]) => s + (b === becken ? masseVon(brett.steine[n], h)[0] : 0), 0);
/** was die Steine heben minus was bis zum Rand fehlt: negativ = unter dem Rand, 0 = genau, positiv = läuft über */
export function zuviel(brett: BeckenBrett, drin: BeckenStand["drin"], becken: number): Bruch {
  const [b, rand, wasser] = brett.becken[becken];
  return minus(drin.reduce((s, [n, k, h]) => (k === becken ? plus(s, nass(brett.steine[n], h, rand)) : s), NULL), bruch(b * (rand - wasser)));
}
/** Wasserhöhe zum Zeichnen, höchstens bis zum Rand */
export function pegel(brett: BeckenBrett, drin: BeckenStand["drin"], becken: number): number {
  const [b, rand, wasser] = brett.becken[becken], hier = drin.filter(([, k]) => k === becken), frei = (h: number) => b * h - hier.reduce((s, [n, , o]) => s + nassZahl(brett.steine[n], o, h), 0);
  if (vergleiche(zuviel(brett, drin, becken), NULL) >= 0) return rand;
  let u = wasser, o = rand;
  for (let i = 0; i < 40; i++) { const m = (u + o) / 2; if (frei(m) < b * wasser) u = m; else o = m; }
  return (u + o) / 2;
}
/** Stein hineinstellen, kippen oder herausnehmen; null = dafür ist kein Platz. lage: 0 flach, 1 hochkant, null = heraus */
export function stelleStein(brett: BeckenBrett, s: BeckenStand, nr: number, becken: number, lage: number | null): BeckenStand | null {
  const bei = s.drin.findIndex(([n]) => n === nr), ohne = s.drin.filter(([n]) => n !== nr);
  if (lage === null) return { art: "becken", drin: ohne };
  if (breiteIm(brett, ohne, becken) + masseVon(brett.steine[nr], lage)[0] > brett.becken[becken][0]) return null;
  const neu: [number, number, number] = [nr, becken, lage], gleich = bei >= 0 && s.drin[bei][1] === becken;
  return { art: "becken", drin: gleich ? s.drin.map((d) => (d[0] === nr ? neu : d)) : [...ohne, neu] };
}
export const steinText = ([form, p, q]: Stein): string => `${form === "D" ? "Dreieck" : "Stein"} ${p} × ${q}`;
const ganz = (n: unknown, bis: number): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < bis;
const WO = ["links", "rechts"];

knobelArt("becken", {
  leer: () => ({ art: "becken", drin: [] }),
  istStand: (w) => Array.isArray(w.drin) && w.drin.length <= 10 && w.drin.every((d) => Array.isArray(d) && d.length === 3 && ganz(d[0], 10) && ganz(d[1], 2) && ganz(d[2], 2)) && new Set(w.drin.map((d) => d[0])).size === w.drin.length,
  passt: (brett, s) => s.drin.every(([n, b]) => n < brett.steine.length && b < brett.becken.length) && brett.becken.every(([breit], i) => breiteIm(brett, s.drin, i) <= breit),
  fehlt: (brett, s) => { const n = brett.steine.length - s.drin.length; return !s.drin.length ? "Stelle zuerst einen Stein hinein." : brett.alle && n ? (n === 1 ? "Es ist noch ein Stein übrig." : `Es sind noch ${n} Steine übrig.`) : null; },
  brettText: (brett) => `${brett.becken.map(([b, r, w], i) => `${brett.becken.length > 1 ? `Becken ${WO[i]}` : "Becken"}: ${b} breit, Rand ${r} hoch, Wasser ${w} hoch`).join(". ")}. ${brett.steine.map(steinText).join(", ")}. Jeder Stein steht flach oder hochkant auf dem Boden.`,
  standText: (brett, s) => (s.drin.length ? s.drin.map(([n, b, h]) => `${steinText(brett.steine[n])} ${brett.steine[n][1] === brett.steine[n][2] ? "drin" : h ? "hochkant" : "flach"}${brett.becken.length > 1 ? ` ${WO[b]}` : ""}`).join(", ") : "kein Stein im Becken"),
  nachbarn: (brett, l) => l.drin.flatMap(([n, b, h]) => [stelleStein(brett, l, n, b, null), stelleStein(brett, l, n, b, 1 - h), ...(brett.becken.length > 1 ? [stelleStein(brett, l, n, 1 - b, h)] : [])].filter((s) => s !== null)),
  teile: (s) => s.drin.map((d) => d.join(":")),
  verraet: (brett, l, tipp) => l.drin.every(([n]) => tipp.includes(steinText(brett.steine[n]))),
  maengel: (brett) => (brett.becken.some(([b, r, w]) => w >= r || b < 2) || brett.steine.some(([, p, q]) => p > q) ? ["Becken: Das Wasser muss unter dem Rand stehen, und bei Steinen kommt die kürzere Seite zuerst."] : []),
});
const drin = (v: Versuch): { brett: BeckenBrett; drin: BeckenStand["drin"] } | null => (v.brett.art === "becken" && v.stand.art === "becken" ? { brett: v.brett, drin: v.stand.drin } : null);
/** Kästchen unter Wasser: was die Steine heben. Daten: becken (fehlt = alle) */
knobelMessung("becken.nass", (v, d) => { const s = drin(v); return s && alsZahl(s.brett.becken.reduce((summe, [b, r, w], i) => (d.becken === undefined || d.becken === i ? plus(plus(summe, zuviel(s.brett, s.drin, i)), bruch(b * (r - w))) : summe), NULL)); });
/** In jedem Becken steht das Wasser genau am Rand */
knobelRegel("becken.rand", (v) => {
  const s = drin(v);
  if (!s) return "Das Becken fehlt.";
  const l = s.brett.becken.map((_, i) => vergleiche(zuviel(s.brett, s.drin, i), NULL));
  if (l.every((n) => n === 0)) return null;
  if (l.length === 1) return `Das Wasser ${l[0] < 0 ? "steht unter dem Rand. Es soll genau am Rand stehen." : "läuft über. Es soll genau am Rand stehen."}`;
  const wort = (n: number, was: string) => (n < 0 ? `steht ${was} unter dem Rand` : n > 0 ? `läuft ${was} über` : `steht ${was} genau am Rand`);
  if (l[0] === l[1]) return `Links und rechts ${l[0] < 0 ? "steht das Wasser unter dem Rand" : "läuft das Wasser über"}.`;
  return `Links ${wort(l[0], "das Wasser")}, rechts ${wort(l[1], "es")}.`;
});
