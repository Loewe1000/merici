// Brettart „histogramm“: Punkte je Stunde werden durch Grenzen zu Säulen zusammengefasst. Höhe einer Säule = Punkte : Stunden, verglichen wird exakt.
// Ein oder zwei Bilder derselben Daten, jedes mit eigenen Grenzen und eigenem Ziel (steigend, fallend, alle gleich hoch).
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export type Richtung = "auf" | "ab" | "gleich";
export interface HistogrammBrett { art: "histogramm"; /** Punkte je Stunde */ daten: number[]; /** saeulen = genau so viele; fehlt = so viele wie möglich */ bilder: { richtung: Richtung; saeulen?: number }[] }
/** Grenzen je Bild, der Größe nach, ohne die festen Ränder */
export interface HistogrammStand { art: "histogramm"; grenzen: number[][] }
declare module "./typen" {
  interface BrettArten { histogramm: HistogrammBrett }
  interface StandArten { histogramm: HistogrammStand }
}

export interface Saeule { von: number; bis: number; punkte: number }
export function saeulenVon(daten: readonly number[], grenzen: readonly number[]): Saeule[] {
  const rand = [0, ...grenzen, daten.length];
  return rand.slice(1).map((bis, i) => ({ von: rand[i], bis, punkte: daten.slice(rand[i], bis).reduce((a, b) => a + b, 0) }));
}
/** < 0: a ist niedriger als b */
const gegen = (a: Saeule, b: Saeule): number => a.punkte * (b.bis - b.von) - b.punkte * (a.bis - a.von);
export const hoehe = (s: Saeule): number => s.punkte / (s.bis - s.von);
/** erste Säule, die nicht passt (Nummer ab 0), -1 = alle passen. gleich: die erste, die anders hoch ist als Säule 1 */
export const ersteFalsche = (richtung: Richtung, s: readonly Saeule[]): number => s.findIndex((x, i) => !x.punkte || (i > 0 && (richtung === "gleich" ? gegen(x, s[0]) !== 0 : richtung === "auf" ? gegen(x, s[i - 1]) <= 0 : gegen(x, s[i - 1]) >= 0)));
const komma = (x: number, stellen: number) => String(Math.round(x * 10 ** stellen) / 10 ** stellen).replace(".", ",");
/** zwei Höhen so genau, dass man verschiedene unterscheidet */
export const hoehenText = (a: Saeule, b: Saeule): [string, string] => { const st = gegen(a, b) !== 0 && komma(hoehe(a), 2) === komma(hoehe(b), 2) ? 3 : 2; return [komma(hoehe(a), st), komma(hoehe(b), st)]; };
export const hoeheText = (s: Saeule): string => komma(hoehe(s), 2);
export const WO = ["Oben", "Unten"] as const;

/** Grenze setzen, wegnehmen, verschieben; auf eine besetzte Stelle geht es nicht */
export const mitGrenze = (g: readonly number[], x: number): number[] => (g.includes(x) ? [...g] : [...g, x].sort((a, b) => a - b));
export const ohneGrenze = (g: readonly number[], x: number): number[] => g.filter((y) => y !== x);

const brett = (v: Versuch) => v.brett as Brett as HistogrammBrett, stand = (v: Versuch) => v.stand as HistogrammStand, ZAHL = ["", "eine", "zwei", "drei", "vier", "fünf"];
knobelArt("histogramm", {
  leer: (b) => ({ art: "histogramm", grenzen: b.bilder.map(() => []) }),
  istStand: (w) => Array.isArray(w.grenzen) && w.grenzen.length <= 2 && w.grenzen.every((g) => Array.isArray(g) && g.length <= 23 && g.every((x, i) => Number.isInteger(x) && x > 0 && x < 24 && (i === 0 || x > g[i - 1]))),
  passt: (b, s) => s.grenzen.length === b.bilder.length && s.grenzen.every((g, i) => g.every((x) => x < b.daten.length) && g.length < (b.bilder[i].saeulen ?? 99)),
  fehlt: (b, s) => {
    if (s.grenzen.every((g, i) => (b.bilder[i].saeulen ? g.length === b.bilder[i].saeulen! - 1 : g.length > 0))) return null;
    const n = b.bilder[0].saeulen;
    return !n ? "Setz mindestens eine Grenze." : b.bilder.length > 1 ? `Oben und unten braucht es je ${ZAHL[n - 1]} Grenzen.` : `Für ${ZAHL[n]} Säulen braucht es ${ZAHL[n - 1]} Grenzen.`;
  },
  brettText: (b) => `Punkte je Stunde, von links nach rechts: ${b.daten.join(", ")}. ${b.bilder.map((x, i) => `${b.bilder.length > 1 ? `${WO[i]}: ` : ""}${x.saeulen ? `${x.saeulen} Säulen` : "möglichst viele Säulen"}, ${x.richtung === "gleich" ? "alle gleich hoch" : x.richtung === "auf" ? "jede höher als die davor" : "jede niedriger als die davor"}`).join("; ")}. Höhe = Punkte : Stunden.`,
  standText: (b, s) => s.grenzen.map((g, i) => `${b.bilder.length > 1 ? `${WO[i]}: ` : ""}${g.length ? `Grenzen bei ${g.join(", ")}` : "keine Grenze"}`).join("; "),
  nachbarn: (b, l) => l.grenzen.flatMap((g, i) => g.flatMap((x) => [x - 1, x + 1].filter((y) => y > 0 && y < b.daten.length && !g.includes(y)).map((y): HistogrammStand => ({ art: "histogramm", grenzen: l.grenzen.map((h, j) => (j === i ? mitGrenze(ohneGrenze(g, x), y) : h)) })))),
  teile: (s) => s.grenzen.flatMap((g, i) => g.map((x) => `${i}.${x}`)),
  maengel: (b) => (b.daten.length < 4 || b.daten.length > 24 || b.daten.some((x) => !Number.isInteger(x) || x < 0 || x > 6) ? ["Histogramm: 4 bis 24 Stunden mit 0 bis 6 Punkten."] : []),
});
knobelMessung("histogramm.saeulen", (v, d) => stand(v).grenzen[Number(d.bild ?? 0)].length + 1);
/** jedes Bild hält sein Ziel ein */
knobelRegel("histogramm.ziel", (v) => {
  const b = brett(v);
  for (const [i, bild] of b.bilder.entries()) {
    const s = saeulenVon(b.daten, stand(v).grenzen[i]), k = ersteFalsche(bild.richtung, s), wo = b.bilder.length > 1 ? `${WO[i]}: ` : "";
    if (k < 0) continue;
    if (bild.richtung === "gleich") {
      const [klein, gross] = [Math.min, Math.max].map((f) => s.findIndex((x) => hoehe(x) === f(...s.map(hoehe)))), [g, l] = hoehenText(s[gross], s[klein]);
      return `Säule ${gross + 1} ist ${g} hoch, Säule ${klein + 1} nur ${l}. Alle sollen gleich hoch sein.`;
    }
    if (!s[k].punkte) return `${wo}In Säule ${k + 1} liegt kein Punkt.`;
    const [ist, davor] = hoehenText(s[k], s[k - 1]);
    return `${wo}Säule ${k + 1} ist ${ist} hoch, Säule ${k} ist ${davor} hoch. Säule ${k + 1} soll ${bild.richtung === "auf" ? "höher" : "niedriger"} sein.`;
  }
  return null;
});
/** so viele Säulen wie möglich; mit weiter: true gelb. Daten: beste */
knobelRegel("histogramm.beste", (v, d) => { const n = stand(v).grenzen[0].length + 1; return n >= Number(d.beste) ? null : `${n} Säulen, jede ${brett(v).bilder[0].richtung === "auf" ? "höher" : "niedriger"} als die davor. Es gehen noch mehr.`; });
