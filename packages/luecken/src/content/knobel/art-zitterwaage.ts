// Brettart „zitterwaage“: Gegenstände auf eine ungenaue Balkenwaage legen, je Wägung links, rechts oder gar nicht. Jede Anzeige („links minus rechts“)
// streut mit Standardabweichung 1 g. Aus allen Anzeigen zusammen folgt je Gewicht die beste Formel (kleinste Quadrate) mit ihrer Genauigkeit, alles in Brüchen.
import { knobelArt } from "./arten";
import { bruch, durch, mal, minus, NULL, plus, vergleiche, type Bruch } from "./bruch";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

/** 1 = links, −1 = rechts, 0 = nicht auf der Waage */
export type Seite = 1 | 0 | -1;
export interface ZitterwaageBrett { art: "zitterwaage"; gegenstaende: number; waegungen: number; /** [Wägung, Gegenstand, Seite] mit Schloss, ab 0 */ fest: [waegung: number, gegenstand: number, seite: Seite][]; /** größte erlaubte Varianz [Zähler, Nenner]; echt = kleiner, nicht gleich */ grenze: [number, number]; echt?: true }
/** Seite je Wägung und Gegenstand, zeilenweise */
export interface ZitterwaageStand { art: "zitterwaage"; lage: Seite[] }
declare module "./typen" {
  interface BrettArten { zitterwaage: ZitterwaageBrett }
  interface StandArten { zitterwaage: ZitterwaageStand }
}

export const DING = ["A", "B", "C", "D"], ROEMISCH = ["I", "II", "III", "IV"];
export const zeileVon = (b: ZitterwaageBrett, lage: readonly Seite[], w: number): Seite[] => lage.slice(w * b.gegenstaende, (w + 1) * b.gegenstaende);
/** Formel eines Gewichts: Faktoren der Anzeigen I, II … und Varianz; null = nicht zu berechnen */
export interface Schaetzung { faktoren: Bruch[]; varianz: Bruch }
export function schaetzungen(b: ZitterwaageBrett, lage: readonly Seite[]): (Schaetzung | null)[] {
  const n = b.gegenstaende, zeilen = Array.from({ length: b.waegungen }, (_, w) => zeileVon(b, lage, w));
  // (WᵀW) · y = e_i mit Gauß, rechts stehen alle Einheitsvektoren zugleich; y_i ist die Varianz, W · y sind die Faktoren
  const m: Bruch[][] = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => bruch(zeilen.reduce((s, z) => s + z[i] * z[j], 0))), ...Array.from({ length: n }, (_, j) => bruch(i === j ? 1 : 0))]);
  const pivots: number[] = [];
  for (let s = 0, r = 0; s < n && r < n; s++) {
    const p = m.findIndex((z, i) => i >= r && z[s][0] !== 0);
    if (p < 0) continue;
    [m[r], m[p]] = [m[p], m[r]];
    const teiler = m[r][s];
    m[r] = m[r].map((x) => durch(x, teiler)!);
    m.forEach((z, i) => { if (i !== r && z[s][0]) { const f = z[s]; m[i] = z.map((x, j) => minus(x, mal(f, m[r][j]))); } });
    pivots.push(s); r++;
  }
  return Array.from({ length: n }, (_, i) => {
    // lösbar, wenn in den Nullzeilen rechts nichts übrig bleibt
    if (m.slice(pivots.length).some((z) => z[n + i][0] !== 0)) return null;
    const y = Array.from({ length: n }, (_, j) => { const r = pivots.indexOf(j); return r < 0 ? NULL : m[r][n + i]; });
    return { varianz: y[i], faktoren: zeilen.map((z) => z.reduce((s: Bruch, x, j) => plus(s, mal(bruch(x), y[j])), NULL)) };
  });
}
const ggT = (a: number, b: number): number => (b ? ggT(b, a % b) : a);
/** „(2 · II − I − III) : 4“, Pluszeichen zuerst */
export function formelText({ faktoren }: Schaetzung): string {
  const nenner = faktoren.reduce((k, [, n]) => (k * n) / ggT(k, n), 1), teile = faktoren.flatMap(([z, n], i) => (z ? [{ f: (z * nenner) / n, w: ROEMISCH[i] }] : [])).sort((a, b) => Number(a.f < 0) - Number(b.f < 0));
  const summe = teile.map(({ f, w }, i) => `${i ? (f < 0 ? " − " : " + ") : f < 0 ? "−" : ""}${Math.abs(f) === 1 ? "" : `${Math.abs(f)} · `}${w}`).join("");
  return nenner === 1 ? summe : `${teile.length > 1 || teile[0].f < 0 ? `(${summe})` : summe} : ${nenner}`;
}
/** Standardabweichung mit zwei Stellen: „0,71“ */
export const sigmaText = (varianz: Bruch): string => Math.sqrt(varianz[0] / varianz[1]).toFixed(2).replace(".", ",");
export const genauGenug = (b: ZitterwaageBrett, s: Schaetzung | null): boolean => { if (!s) return false; const v = vergleiche(s.varianz, bruch(...b.grenze)); return b.echt ? v < 0 : v <= 0; };
export const grenzeText = (b: ZitterwaageBrett): string => (b.echt ? `weniger als ${sigmaText(b.grenze).replace(/,00$/, "")} g` : `höchstens ${sigmaText(b.grenze)} g`);
const seiteText = (z: readonly Seite[], s: Seite) => z.flatMap((x, i) => (x === s ? [DING[i]] : [])).join(", ") || "nichts";
export const waegungText = (z: readonly Seite[]): string => `links ${seiteText(z, 1)}, rechts ${seiteText(z, -1)}`;

knobelArt("zitterwaage", {
  leer: (b) => ({ art: "zitterwaage", lage: Array.from({ length: b.waegungen * b.gegenstaende }, (_, k) => b.fest.find(([w, g]) => w * b.gegenstaende + g === k)?.[2] ?? 0) }),
  istStand: (w) => Array.isArray(w.lage) && w.lage.length >= 1 && w.lage.length <= 16 && w.lage.every((x) => x === 1 || x === 0 || x === -1),
  passt: (b, s) => s.lage.length === b.waegungen * b.gegenstaende && b.fest.every(([w, g, x]) => s.lage[w * b.gegenstaende + g] === x),
  fehlt: (b, s) => { const w = Array.from({ length: b.waegungen }, (_, i) => i).find((i) => zeileVon(b, s.lage, i).every((x) => x === 0)); return w === undefined ? null : `Bei Wägung ${ROEMISCH[w]} liegt noch nichts auf der Waage.`; },
  brettText: (b) => `${b.gegenstaende} Gegenstände, ${b.waegungen} Wägungen, je Wägung links, rechts oder weg. Vorgegeben: ${b.fest.map(([w, g, x]) => `Wägung ${ROEMISCH[w]} ${DING[g]} ${x > 0 ? "links" : x < 0 ? "rechts" : "weg"}`).join(", ")}.`,
  standText: (b, s) => Array.from({ length: b.waegungen }, (_, w) => `${ROEMISCH[w]}: ${waegungText(zeileVon(b, s.lage, w))}`).join("; "),
  nachbarn: (b, l) => l.lage.flatMap((x, k) => (b.fest.some(([w, g]) => w * b.gegenstaende + g === k) ? [] : ([1, 0, -1] as Seite[]).filter((y) => y !== x).map((y) => ({ art: "zitterwaage" as const, lage: l.lage.map((q, j) => (j === k ? y : q)) })))),
  teile: (s) => s.lage.map((x, k) => `${k}: ${x}`),
  maengel: (b) => (b.gegenstaende <= 4 && b.waegungen <= 4 ? [] : ["Zitterwaage: höchstens vier Gegenstände und vier Wägungen."]),
});

/** jedes Gewicht genau genug; gemeldet wird zuerst, was sich gar nicht berechnen lässt, dann das ungenaueste */
knobelRegel("zitterwaage.genau", (v) => {
  const b = v.brett as Brett as ZitterwaageBrett, alle = schaetzungen(b, v.stand.art === "zitterwaage" ? v.stand.lage : []), schlecht = alle.flatMap((s, i) => (genauGenug(b, s) ? [] : [i]));
  if (!schlecht.length) return null;
  const stellen = schlecht.map((i) => [i]), offen = alle.findIndex((s) => !s);
  if (offen >= 0) return { text: `${DING[offen]} lässt sich aus diesen Wägungen nicht berechnen.`, stellen };
  const i = schlecht.reduce((a, c) => (vergleiche(alle[c]!.varianz, alle[a]!.varianz) > 0 ? c : a));
  return { text: `${DING[i]} kennst du auf ${sigmaText(alle[i]!.varianz)} g genau, gesucht ${b.echt ? "ist" : "sind"} ${grenzeText(b)}.`, stellen };
});
