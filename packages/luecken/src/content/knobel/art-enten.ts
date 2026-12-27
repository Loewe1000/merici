// Brettart „enten“: Links und rechts stehen Gefäße auf je einem Verbindungsrohr, aus beiden Hähnen fließt gleich viel. Die Enten steigen gleich hoch, wenn die
// Wasserflächen auf jeder Höhe zusammen gleich groß sind. Jede Fläche ist (a + b·t + c·t²) · 25π cm², t = 0 unten bis 1 oben.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import { faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";

export type Gefaess = "KU1" | "KU2" | "KO1" | "KO2" | "HS" | "HK" | "B" | "SU" | "S12" | "S21" | "Z1" | "Z2";
type Drei = [a: number, b: number, c: number];
export const GEFAESSE: Record<Gefaess, { name: string; /** mit Artikel */ der: string; r: string; flaeche: Drei; /** Radius auf der Höhe t in Einheiten von 5 cm */ radius: (t: number) => number }> = {
  KU1: { name: "Kegel", der: "der schmale Kegel mit der Spitze nach unten", r: "r = 5 cm", flaeche: [0, 0, 1], radius: (t) => t },
  KU2: { name: "Kegel", der: "der breite Kegel mit der Spitze nach unten", r: "r = 10 cm", flaeche: [0, 0, 4], radius: (t) => 2 * t },
  KO1: { name: "Kegel", der: "der schmale Kegel mit der Spitze nach oben", r: "r = 5 cm", flaeche: [1, -2, 1], radius: (t) => 1 - t },
  KO2: { name: "Kegel", der: "der breite Kegel mit der Spitze nach oben", r: "r = 10 cm", flaeche: [4, -8, 4], radius: (t) => 2 - 2 * t },
  HS: { name: "Schale", der: "die Schale", r: "r = 10 cm", flaeche: [0, 8, -4], radius: (t) => 2 * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)) },
  HK: { name: "Kuppel", der: "die Kuppel", r: "r = 10 cm", flaeche: [4, 0, -4], radius: (t) => 2 * Math.sqrt(Math.max(0, 1 - t * t)) },
  B: { name: "Kugel", der: "die Kugel", r: "r = 5 cm", flaeche: [0, 4, -4], radius: (t) => 2 * Math.sqrt(Math.max(0, t * (1 - t))) },
  SU: { name: "Sanduhr", der: "die Sanduhr", r: "r = 5 cm", flaeche: [1, -4, 4], radius: (t) => Math.abs(1 - 2 * t) },
  S12: { name: "Eimer", der: "der Eimer", r: "5 und 10 cm", flaeche: [1, 2, 1], radius: (t) => 1 + t },
  S21: { name: "Eimer", der: "der umgedrehte Eimer", r: "10 und 5 cm", flaeche: [4, -4, 1], radius: (t) => 2 - t },
  Z1: { name: "Zylinder", der: "der schmale Zylinder", r: "r = 5 cm", flaeche: [1, 0, 0], radius: () => 1 },
  Z2: { name: "Zylinder", der: "der breite Zylinder", r: "r = 10 cm", flaeche: [4, 0, 0], radius: () => 2 },
};
export interface EntenBrett {
  art: "enten";
  /** steht links fest; fehlt = beide Seiten bauen und alle Gefäße aufstellen */
  links?: Gefaess[];
  vorrat: Gefaess[];
}
/** faecher = [links, rechts]; links bleibt leer, wenn dort Gefäße fest stehen */
export interface EntenStand { art: "enten"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { enten: EntenBrett }
  interface StandArten { enten: EntenStand }
}

export const seiten = (b: EntenBrett, s: EntenStand): [Gefaess[], Gefaess[]] => [b.links ?? s.faecher[0].map((k) => b.vorrat[k]), s.faecher[1].map((k) => b.vorrat[k])];
export const flaecheVon = (g: readonly Gefaess[]): Drei => g.reduce<Drei>((s, k) => s.map((x, i) => x + GEFAESSE[k].flaeche[i]) as Drei, [0, 0, 0]);
/** Wasser bis zur Höhe t */
export const menge = ([a, b, c]: Drei, t: number): number => a * t + (b * t * t) / 2 + (c * t ** 3) / 3;
/** Höhe bei der Wassermenge v, 0 bis 1 */
export function pegel(f: Drei, v: number): number {
  let [u, o] = [0, 1];
  if (v >= menge(f, 1) - 1e-12) return 1;
  for (let i = 0; i < 48; i++) { const m = (u + o) / 2; if (menge(f, m) < v) u = m; else o = m; }
  return (u + o) / 2;
}
/** größter Abstand der Enten beim Füllen, bis eine Seite voll ist: Wassermenge und beide Höhen */
export function groessterAbstand(l: Drei, r: Drei): { v: number; links: number; rechts: number } {
  const bis = Math.min(menge(l, 1), menge(r, 1));
  let best = { v: 0, links: 0, rechts: 0 };
  for (let i = 1; i <= 240; i++) { const v = (bis * i) / 240, links = pegel(l, v), rechts = pegel(r, v); if (Math.abs(links - rechts) > Math.abs(best.links - best.rechts) + 1e-9) best = { v, links, rechts }; }
  return best;
}
export const gleichHoch = (l: Drei, r: Drei): boolean => l.every((x, i) => x === r[i]);
const ZAHL = ["", "Ein Gefäß steht", "Zwei Gefäße stehen", "Drei Gefäße stehen", "Vier Gefäße stehen", "Fünf Gefäße stehen", "Sechs Gefäße stehen", "Sieben Gefäße stehen"];
const liste = (g: readonly Gefaess[]) => g.map((k) => `${GEFAESSE[k].der.replace(/^(der|die|das) /, "")} (${GEFAESSE[k].r})`).join(", ");

knobelArt("enten", {
  leer: () => ({ art: "enten", faecher: [[], []] }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, 2, b.vorrat.length) && (!b.links || !s.faecher[0].length),
  fehlt: (b, s) => { if (b.links) return s.faecher[1].length ? null : "Stelle rechts mindestens ein Gefäß auf."; const n = b.vorrat.length - s.faecher.flat().length; return n ? `${ZAHL[n]} noch nicht.` : s.faecher.some((f) => !f.length) ? "Auf jeder Seite muss etwas stehen." : null; },
  brettText: (b) => `Zwei Seiten mit Gefäßen auf Verbindungsrohren, alle 10 cm hoch. ${b.links ? `Links fest: ${liste(b.links)}. ` : "Beide Seiten sind leer. "}Vorrat: ${liste(b.vorrat)}.`,
  standText: (b, s) => (b.links ? `rechts: ${liste(seiten(b, s)[1]) || "leer"}` : `links: ${liste(seiten(b, s)[0]) || "leer"}; rechts: ${liste(seiten(b, s)[1]) || "leer"}`),
  nachbarn: (b, l) => faecherNachbarn(l, b.vorrat.length).filter((s) => !b.links || !s.faecher[0].length),
  teile: faecherTeile,
});

knobelRegel("enten.gleich", (v: Versuch) => {
  if (v.brett.art !== "enten" || v.stand.art !== "enten") return "Die Gefäße fehlen.";
  const [l, r] = seiten(v.brett, v.stand).map(flaecheVon) as [Drei, Drei];
  if (gleichHoch(l, r)) return null;
  const e = groessterAbstand(l, r), cm = Math.max(1, Math.round(Math.abs(e.links - e.rechts) * 100)) / 10;
  return `Die ${e.links > e.rechts ? "linke" : "rechte"} Ente ist zwischendurch ${String(cm).replace(".", ",")} cm höher. Sie sollen gleich hoch sein.`;
});
