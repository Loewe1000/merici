// Zwei Bilder für Würfel, die man mit Karten beschriftet: „duellwuerfel“ (Feld hinter den drei Plätzen, mit Würfel, Farbe und Zeichen) und
// „duelltafel“ (3 mal 3 Paare, jedes Feld trägt Farbe und Zeichen des Gewinners). Jede Zahl steht auf zwei Seiten, alle neun Paare sind gleich wahrscheinlich.
import { knobelKartenBild } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export type Wuerfelfarbe = "rot" | "blau" | "gruen";
export const WUERFELNAME: Record<Wuerfelfarbe, string> = { rot: "Rot", blau: "Blau", gruen: "Grün" };
export interface Wuerfelplaetze { farbe: Wuerfelfarbe; plaetze: number[] }
declare module "./typen" {
  interface KartenBilder {
    duellwuerfel: { farbe: Wuerfelfarbe };
    duelltafel: { a: Wuerfelplaetze; b: Wuerfelplaetze; /** füllt sich erst nach „Prüfen“; fehlt = sobald beide Würfel voll sind */ erst?: "geprueft" };
  }
}

/** Zahlen eines Würfels von klein nach groß; null = ein Platz ist noch frei */
export const seiten = (v: Versuch, plaetze: readonly number[]): number[] | null => { const z = plaetze.map((p) => v.wert(p)); return z.every((x): x is number => x !== null) ? z.sort((a, b) => a - b) : null; };
/** So viele der neun Paare gewinnt der erste Würfel */
export const siege = (a: readonly number[], b: readonly number[]): number => a.reduce((s, x) => s + b.filter((y) => x > y).length, 0);

knobelKartenBild("duellwuerfel", (b) => `Würfel ${WUERFELNAME[b.farbe]}`);
knobelKartenBild("duelltafel", (b) => `Tafel ${WUERFELNAME[b.a.farbe]} gegen ${WUERFELNAME[b.b.farbe]}, neun Paare`);

const lies = (x: unknown): number[] => (Array.isArray(x) ? x.filter((n): n is number => typeof n === "number") : []);
const summe = (v: Versuch, p: number[]) => p.reduce<number | null>((s, i) => { const w = v.wert(i); return s === null || w === null ? null : s + w; }, 0);
/** Summe der Zahlen eines Würfels. Daten: plaetze */
knobelMessung("duell.summe", (v, d) => summe(v, lies(d.plaetze)));
/** Daten: klein, gross (Plätze), namen */
knobelRegel("duell.kleiner", (v, d) => {
  const a = summe(v, lies(d.klein)) ?? 0, b = summe(v, lies(d.gross)) ?? 0, [x, y] = d.namen as [string, string];
  return a < b ? null : a === b ? `${x} und ${y} haben zusammen beide ${a}. ${x} soll kleiner sein.` : `${x} hat zusammen ${a}, ${y} nur ${b}. ${x} soll kleiner sein.`;
});
/** Der erste Würfel gewinnt öfter. Daten: a, b (Wuerfelplaetze), mitGegner: true = „Rot 5“ dazu */
knobelRegel("duell.oefter", (v, d) => {
  const a = d.a as Wuerfelplaetze, b = d.b as Wuerfelplaetze, x = seiten(v, a.plaetze), y = seiten(v, b.plaetze), A = WUERFELNAME[a.farbe], B = WUERFELNAME[b.farbe];
  if (!x || !y) return "Ein Platz ist noch frei.";
  const n = siege(x, y);
  return n >= 5 ? null : d.mitGegner ? `${A} gewinnt ${n} von 9 Paaren, ${B} ${9 - n}. ${A} soll öfter gewinnen.` : `${A} gewinnt ${n} von 9 gegen ${B}. ${A} soll öfter gewinnen.`;
});
