// Brettart „muenzdieb“: Goldstücke liegen nach Gewicht auf einem Zahlenstrahl, einige werden gestohlen. Der Alarm vergleicht zwei Kennwerte des Rests
// mit denen von vorher: Mittelwert und Median oder Mittelwert und Varianz (durch die Anzahl geteilt). Verglichen wird mit ganzen Zahlen.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface MuenzdiebBrett { art: "muenzdieb"; /** Gewichte in g, der Größe nach */ stuecke: number[]; zweiter: "median" | "varianz"; /** genau so viele stehlen; fehlt = so viele wie möglich */ nimm?: number }
export interface MuenzdiebStand { art: "muenzdieb"; /** je Stück 1 = gestohlen */ weg: number[] }
declare module "./typen" {
  interface BrettArten { muenzdieb: MuenzdiebBrett }
  interface StandArten { muenzdieb: MuenzdiebStand }
}

/** Kennwerte einer nicht leeren, geordneten Liste als Zähler (Nenner: n, 2, n²) */
export interface Kennwerte { n: number; summe: number; median2: number; varianzN2: number }
export function kennwerte(liste: readonly number[]): Kennwerte {
  const n = liste.length, summe = liste.reduce((a, b) => a + b, 0), quadrate = liste.reduce((a, b) => a + b * b, 0);
  return { n, summe, median2: liste[(n - 1) >> 1] + liste[n >> 1], varianzN2: n * quadrate - summe * summe };
}
export const mittelGleich = (a: Kennwerte, b: Kennwerte): boolean => a.summe * b.n === b.summe * a.n;
export const zweiterGleich = (zweiter: MuenzdiebBrett["zweiter"], a: Kennwerte, b: Kennwerte): boolean => (zweiter === "median" ? a.median2 === b.median2 : a.varianzN2 * b.n ** 2 === b.varianzN2 * a.n ** 2);
export const mittelVon = (k: Kennwerte): number => k.summe / k.n;
export const zweiterVon = (zweiter: MuenzdiebBrett["zweiter"], k: Kennwerte): number => (zweiter === "median" ? k.median2 / 2 : k.varianzN2 / k.n ** 2);
/** auf zwei Stellen, mit Komma */
export const komma2 = (x: number): string => String(Math.round(x * 100) / 100).replace(".", ",").replace("-", "−");
export const restVon = (b: MuenzdiebBrett, s: MuenzdiebStand): number[] => b.stuecke.filter((_, i) => !s.weg[i]);

const brett = (v: Versuch) => v.brett as Brett as MuenzdiebBrett, stand = (v: Versuch) => v.stand as MuenzdiebStand, zahl = (s: MuenzdiebStand) => s.weg.filter(Boolean).length;
knobelArt("muenzdieb", {
  leer: (b) => ({ art: "muenzdieb", weg: b.stuecke.map(() => 0) }),
  istStand: (w) => Array.isArray(w.weg) && w.weg.length <= 20 && w.weg.every((f) => f === 0 || f === 1),
  passt: (b, s) => s.weg.length === b.stuecke.length,
  fehlt: (b, s) => {
    const n = zahl(s);
    if (!n) return "Du hast noch nichts genommen.";
    if (b.nimm !== undefined && n !== b.nimm) return `Du hast ${n} ${n === 1 ? "Stück" : "Stücke"} genommen. Es sollen genau ${b.nimm} sein.`;
    return n === b.stuecke.length ? "Es ist kein Stück mehr da. Dann gibt es keinen Mittelwert." : null;
  },
  brettText: (b) => { const k = kennwerte(b.stuecke); return `Goldstücke in g: ${b.stuecke.join(", ")}. Mittelwert ${komma2(mittelVon(k))} g, ${b.zweiter === "median" ? `Median ${komma2(k.median2 / 2)} g` : `Varianz ${komma2(zweiterVon("varianz", k))}`}. ${b.nimm ? `Genau ${b.nimm} stehlen` : "So viele wie möglich stehlen"}, beide Kennwerte bleiben.`; },
  standText: (b, s) => (zahl(s) ? `gestohlen: ${b.stuecke.filter((_, i) => s.weg[i]).join(", ")}` : "nichts gestohlen"),
  // ein Stück zurück, ein anderes nehmen
  nachbarn: (b, l) => l.weg.flatMap((f, i): MuenzdiebStand[] => (f ? l.weg.flatMap((g, j) => (g || b.stuecke[i] === b.stuecke[j] ? [] : [{ art: "muenzdieb" as const, weg: l.weg.map((h, k) => (k === i ? 0 : k === j ? 1 : h)) }])) : [])).slice(0, 24),
  teile: (s) => s.weg.map((f, i) => `${i}.${f}`),
  maengel: (b) => (b.stuecke.some((x, i) => !Number.isInteger(x) || x < 1 || x > 18 || (i > 0 && x < b.stuecke[i - 1])) ? ["Goldstücke: ganze Gewichte von 1 bis 18 g, der Größe nach."] : []),
});
knobelMessung("muenzdieb.beute", (v) => zahl(stand(v)));
/** beide Kennwerte wie vorher */
knobelRegel("muenzdieb.still", (v) => {
  const b = brett(v), alt = kennwerte(b.stuecke), neu = kennwerte(restVon(b, stand(v)));
  if (!mittelGleich(alt, neu)) return `Der Mittelwert ist jetzt ${komma2(mittelVon(neu))} g. Er soll ${komma2(mittelVon(alt))} g sein.`;
  if (zweiterGleich(b.zweiter, alt, neu)) return null;
  const [ist, soll] = [neu, alt].map((k) => komma2(zweiterVon(b.zweiter, k)));
  return b.zweiter === "median" ? `Der Mittelwert stimmt. Der Median ist jetzt ${ist} g, er soll ${soll} g sein.` : `Der Mittelwert stimmt. Die Varianz ist jetzt ${ist}, sie soll ${soll} sein.`;
});
/** so viele wie möglich; mit weiter: true gelb. Daten: beste */
knobelRegel("muenzdieb.beste", (v, d) => { const n = zahl(stand(v)); return n >= Number(d.beste) ? null : `Der Alarm bleibt still. Deine Beute: ${n} ${n === 1 ? "Stück" : "Stücke"}. Es geht noch mehr.`; });
