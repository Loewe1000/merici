// Brettart „wurzelreihen“: Stäbe der Länge √n auf Reihen verteilen, bis alle Reihen genau gleich lang sind. Verglichen wird exakt über Sorten:
// √18 = 3√2 sind drei Stücke der Sorte √2. Kommazahlen kommen nur in Meldungen vor.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import { draussen, faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";

export interface WurzelreihenBrett {
  art: "wurzelreihen";
  /** n für die Länge √n */
  staebe: number[];
  reihen: number;
  /** so viele Stäbe bleiben übrig */
  uebrig: 0 | 1;
  /** so viel passt höchstens in eine Reihe (Länge) */
  platz: number;
}
export interface WurzelreihenStand { art: "wurzelreihen"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { wurzelreihen: WurzelreihenBrett }
  interface StandArten { wurzelreihen: WurzelreihenStand }
}

/** √n = mal · √kern mit quadratfreiem kern */
export function sorte(n: number): { mal: number; kern: number } { let mal = 1; for (let k = 2; k * k <= n; k++) while (n % (k * k) === 0) { n /= k * k; mal *= k; } return { mal, kern: n }; }
/** Stücke je Sorte, nach Sorte geordnet */
export function sorten(zahlen: readonly number[]): [kern: number, mal: number][] { const m = new Map<number, number>(); for (const n of zahlen) { const s = sorte(n); m.set(s.kern, (m.get(s.kern) ?? 0) + s.mal); } return [...m].sort((a, b) => a[0] - b[0]); }
/** „3√2 + √6“ */
export const sortenText = (s: readonly (readonly [number, number])[]): string => s.map(([kern, mal]) => `${mal === 1 ? "" : mal}√${kern}`).join(" + ");
export const laenge = (zahlen: readonly number[]): number => zahlen.reduce((a, n) => a + Math.sqrt(n), 0);
export const reihenZahlen = (b: WurzelreihenBrett, s: WurzelreihenStand): number[][] => s.faecher.map((f) => f.map((k) => b.staebe[k]));
export const alleGleich = (reihen: readonly number[][]): boolean => reihen.every((r) => JSON.stringify(sorten(r)) === JSON.stringify(sorten(reihen[0])));
/** kleine Unterschiede mit zwei geltenden Ziffern: 0,027 */
export const kleinText = (x: number): string => formatNumber(Number(x.toPrecision(2)));
/** längste und kürzeste Reihe */
export function spanne(reihen: readonly number[][]): { lang: number; kurz: number; um: number } {
  const l = reihen.map(laenge); let lang = 0, kurz = 0;
  l.forEach((x, i) => { if (x > l[lang] + 1e-9) lang = i; if (x < l[kurz] - 1e-9) kurz = i; });
  return { lang, kurz, um: l[lang] - l[kurz] };
}
/** bis hierhin heißt es „Fast“ */
export const FAST = 0.3;

knobelArt("wurzelreihen", {
  leer: (b) => ({ art: "wurzelreihen", faecher: Array.from({ length: b.reihen }, () => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, b.reihen, b.staebe.length),
  fehlt: (b, s) => {
    const rest = draussen(s, b.staebe.length).length, leer = s.faecher.findIndex((f) => !f.length);
    if (rest === b.staebe.length) return "Leg zuerst einen Stab in eine Reihe.";
    if (rest !== b.uebrig) return b.uebrig ? (rest ? `Es sind ${rest} Stäbe übrig, es soll genau 1 sein.` : "Es ist kein Stab übrig, es soll genau 1 sein.") : rest === 1 ? "Es ist noch 1 Stab übrig." : `Es sind noch ${rest} Stäbe übrig.`;
    return leer < 0 ? null : `Reihe ${leer + 1} ist noch leer.`;
  },
  brettText: (b) => `Stäbe ${b.staebe.map((n) => `√${n}`).join(", ")}, ${b.reihen} Reihen, ${b.uebrig ? "ein Stab bleibt übrig" : "alle Stäbe werden gebraucht"}`,
  standText: (b, s) => reihenZahlen(b, s).map((r) => r.map((n) => `√${n}`).join(" ") || "leer").join(" / "),
  nachbarn: (b, l) => [
    ...faecherNachbarn(l, b.staebe.length),
    ...l.faecher.flatMap((f, i) => l.faecher.slice(i + 1).flatMap((g, j) => f.flatMap((a) => g.map((c) => ({ ...l, faecher: l.faecher.map((q, k) => (k === i ? q.map((x) => (x === a ? c : x)) : k === i + 1 + j ? q.map((x) => (x === c ? a : x)) : q)) }))))),
  ],
  teile: faecherTeile,
  maengel: (b, l) => (reihenZahlen(b, l).some((r) => laenge(r) > b.platz) ? ["Wurzelreihen: Eine Reihe der Lösung hat keinen Platz."] : []),
});

/** Alle Reihen sind genau gleich lang */
knobelRegel("wurzelreihen.gleich", (v: Versuch) => {
  const b = v.brett as WurzelreihenBrett, reihen = reihenZahlen(b, v.stand as WurzelreihenStand);
  if (alleGleich(reihen)) return null;
  const { lang, kurz, um } = spanne(reihen);
  if (um < FAST) return `Fast. Reihe ${lang + 1} ist um etwa ${kleinText(um)} länger als Reihe ${kurz + 1}.`;
  const [a, c] = [lang, kurz].sort((x, y) => x - y), rund = (r: number) => formatNumber(Math.round(laenge(reihen[r]) * 100) / 100);
  return `Reihe ${a + 1} ist etwa ${rund(a)} lang, Reihe ${c + 1} etwa ${rund(c)}. ${b.reihen > 2 ? "Alle" : "Beide"} sollen gleich lang sein.`;
});
