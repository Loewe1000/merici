// Brettart „rutsche“: Jede Karte ist eine Funktion f. Von der Stelle a auf der x-Achse geht es hoch bis zum Graphen und auf der Tangente hinunter zur Achse,
// also zu a − f(a) : f′(a). e-Karten verschieben dabei immer um dasselbe Stück, Potenzkarten nehmen die Stelle mal. Gerechnet wird genau, mit Brüchen.
import { knobelArt } from "./arten";
import { bruch, gleich, kommaText, mal, plus, type Bruch } from "./bruch";
import { formatNumber } from "../check";
import { knobelRegel, type Versuch } from "./regeln";
import { plaetzeFrei } from "./plaetze";
import { faecherPassen, istFaecher } from "./verteilen";
import type { Brett } from "./typen";

/** karten = Schlüssel aus RUTSCHEN; start und ziel je Kind; alle nehmen dieselben Karten */
export interface RutscheBrett { art: "rutsche"; karten: string[]; plaetze: number; namen: string[]; start: number[]; ziel: [zaehler: number, nenner: number][] }
/** ein Fach: die Karten der Reihe nach */
export interface RutscheStand { art: "rutsche"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { rutsche: RutscheBrett }
  interface StandArten { rutsche: RutscheStand }
}

interface Rutsche { tex: string; f: (x: number) => number; /** verschiebt um so viel */ schub?: Bruch; /** nimmt mal so viel */ faktor?: Bruch; /** nur dort liegt der Graph über der Achse */ nur?: "rechts" | "nicht0" }
const e = (tex: string, k: number, schub: Bruch): Rutsche => ({ tex: `e^{${tex}}`, f: (x) => Math.exp(k * x), schub });
export const RUTSCHEN: Readonly<Record<string, Rutsche>> = {
  "e^x": e("x", 1, [-1, 1]), "e^(2x)": e("2x", 2, [-1, 2]), "e^(x/2)": e("x/2", 1 / 2, [-2, 1]), "e^(x/3)": e("x/3", 1 / 3, [-3, 1]),
  "e^(−x)": e("-x", -1, [1, 1]), "e^(−2x)": e("-2x", -2, [1, 2]), "e^(−x/2)": e("-x/2", -1 / 2, [2, 1]), "e^(−x/3)": e("-x/3", -1 / 3, [3, 1]),
  "x²": { tex: "x^2", f: (x) => x * x, faktor: [1, 2], nur: "nicht0" }, "x³": { tex: "x^3", f: (x) => x ** 3, faktor: [2, 3], nur: "rechts" }, "√x": { tex: "\\sqrt{x}", f: Math.sqrt, faktor: [-1, 1], nur: "rechts" },
  "1/x": { tex: "\\frac{1}{x}", f: (x) => 1 / x, faktor: [2, 1], nur: "rechts" }, "1/x²": { tex: "\\frac{1}{x^2}", f: (x) => 1 / (x * x), faktor: [3, 2], nur: "nicht0" },
};
/** Landestelle; null = dort gibt es keine Rutsche */
export function rutsche(karte: string, a: Bruch): Bruch | null {
  const r = RUTSCHEN[karte];
  if ((r.nur === "rechts" && a[0] <= 0) || (r.nur === "nicht0" && a[0] === 0)) return null;
  return r.schub ? plus(a, r.schub) : mal(a, r.faktor!);
}
/** Stellen eines Kindes, vorn der Start; kürzer als die Reihe, wenn eine Rutsche nicht geht */
export function stellen(b: Pick<RutscheBrett, "karten">, start: number, folge: readonly number[]): Bruch[] {
  const lauf: Bruch[] = [bruch(start)];
  for (const k of folge) { const neu = rutsche(b.karten[k], lauf[lauf.length - 1]); if (!neu) break; lauf.push(neu); }
  return lauf;
}
/** „10,5“, sonst auf zwei Stellen gerundet */
export function stelleText(b: Bruch): string { const t = kommaText(b); return t.includes("/") || (t.split(",")[1]?.length ?? 0) > 2 ? formatNumber(Math.round((b[0] / b[1]) * 100) / 100) : t; }
/** für $…$ */
export const zahlTex = (text: string): string => text.replace(/−/g, "-").replace(/,/g, "{,}");
const und = (l: readonly string[]) => l.join(" und ");

knobelArt("rutsche", {
  leer: () => ({ art: "rutsche", faecher: [[]] }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, 1, b.karten.length, b.plaetze),
  fehlt: (b, s) => plaetzeFrei({ plaetze: Array.from({ length: b.plaetze }, (_, i) => s.faecher[0][i] ?? null) }),
  brettText: (b) => `Karten ${b.karten.join("; ")} für eine Reihe mit ${b.plaetze} Plätzen. ${b.namen.map((n, i) => `${n} startet auf der x-Achse bei ${b.start[i]}, Ziel ist ${stelleText(b.ziel[i])}.`).join(" ")}`,
  standText: (b, s) => `${s.faecher[0].map((k) => b.karten[k]).join(" → ") || "leer"} (${b.namen.map((n, i) => `${n}: ${stellen(b, b.start[i], s.faecher[0]).map(stelleText).join(" → ")}`).join("; ")})`,
  nachbarn: (b, l) => {
    const f = l.faecher[0], frei = b.karten.map((_, k) => k).filter((k) => !f.includes(k)), als = (neu: number[]): RutscheStand => ({ art: "rutsche", faecher: [neu] });
    return f.flatMap((k, i) => [...f.slice(i + 1).map((q, j) => als(f.map((x, m) => (m === i ? q : m === i + 1 + j ? k : x)))), ...frei.map((q) => als(f.map((x, m) => (m === i ? q : x))))]);
  },
  teile: (s) => s.faecher[0].map((k, i) => `${i}:${k}`),
  maengel: (b) => b.karten.filter((k) => !RUTSCHEN[k]).map((k) => `Karte „${k}“ ist unbekannt`),
});

/** Jede Rutsche geht, und alle landen am Ziel */
knobelRegel("rutsche.ziel", (v: Versuch) => {
  const b = v.brett as Brett as RutscheBrett, folge = (v.stand as RutscheStand).faecher[0], laeufe = b.start.map((a) => stellen(b, a, folge)), stopp = Math.min(...laeufe.map((l) => l.length - 1));
  if (stopp < folge.length) {
    const a = laeufe.find((l) => l.length - 1 === stopp)![stopp], tex = `$${RUTSCHEN[b.karten[folge[stopp]]].tex}$`;
    return { text: a[0] === 0 ? `Bei $x = 0$ gibt es mit ${tex} keine Rutsche.` : `Bei $x = ${zahlTex(stelleText(a))}$ liegt der Graph von ${tex} nicht über der Achse.`, stellen: [[stopp]] };
  }
  const ende = laeufe.map((l) => l[l.length - 1]), ziel = b.ziel.map(([z, n]) => bruch(z, n));
  if (ende.every((x, i) => gleich(x, ziel[i]))) return null;
  return ende.length === 1 ? `${b.namen[0]} landet bei ${stelleText(ende[0])}. Sie soll bei ${stelleText(ziel[0])} landen.` : `${b.namen.map((n, i) => (i ? `${n} bei ${stelleText(ende[i])}` : `${n} landet bei ${stelleText(ende[i])}`)).join(", ")}. Sie sollen bei ${und(ziel.map(stelleText))} landen.`;
});
