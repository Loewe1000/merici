// Brettart „kuchen“: ein Blechkuchen mit senkrechten und waagerechten Schnitten, die an Randmarken einrasten. Bestellt sind Stücke als Anteil am ganzen Kuchen.
// Schnitte sind Zahlen von 0 (links bzw. unten) bis breite bzw. hoehe, der Größe nach.
import { knobelArt } from "./arten";
import { bruch, bruchText, bruchLesen, type Bruch } from "./bruch";
import { knobelRegel } from "./regeln";

export interface KuchenSchnitte { laengs: number[]; quer: number[] }
export interface KuchenBrett { art: "kuchen"; breite: number; hoehe: number; bestellt: string[]; /** wo die Schnitte am Anfang liegen; ihre Zahl ist fest */ start: KuchenSchnitte }
export interface KuchenStand extends KuchenSchnitte { art: "kuchen" }
declare module "./typen" {
  interface BrettArten { kuchen: KuchenBrett }
  interface StandArten { kuchen: KuchenStand }
}

/** so viele Marken liegen mindestens zwischen zwei Schnitten */
export const KUCHEN_ABSTAND = 2;
/** Marken, auf die der Schnitt i darf, ohne einen anderen zu überholen */
export const kuchenMarken = (schnitte: readonly number[], i: number, laenge: number): number[] => {
  const von = (schnitte[i - 1] ?? 0) + KUCHEN_ABSTAND, bis = (schnitte[i + 1] ?? laenge) - KUCHEN_ABSTAND;
  return Array.from({ length: Math.max(0, bis - von + 1) }, (_, k) => von + k);
};
export const abschnitte = (schnitte: readonly number[], laenge: number): number[] => [...schnitte, laenge].map((x, i) => x - (schnitte[i - 1] ?? 0));
export interface Kuchenstueck { x: number; y: number; b: number; h: number; anteil: Bruch }
export function kuchenStuecke(brett: Pick<KuchenBrett, "breite" | "hoehe">, s: KuchenSchnitte): Kuchenstueck[] {
  const xs = abschnitte(s.laengs, brett.breite), ys = abschnitte(s.quer, brett.hoehe);
  return ys.flatMap((h, j) => xs.map((b, i) => ({ x: s.laengs[i - 1] ?? 0, y: s.quer[j - 1] ?? 0, b, h, anteil: bruch(b * h, brett.breite * brett.hoehe) })));
}
/** Je Bestellung die Nummer des Stücks, das sie bekommt; null = keins übrig */
export function kuchenZuordnung(brett: KuchenBrett, s: KuchenSchnitte): (number | null)[] {
  const stuecke = kuchenStuecke(brett, s).map((q) => bruchText(q.anteil)), weg = new Set<number>();
  return brett.bestellt.map((b) => { const soll = bruchText(bruchLesen(b)!), i = stuecke.findIndex((q, k) => q === soll && !weg.has(k)); if (i < 0) return null; weg.add(i); return i; });
}

const reihe = (w: unknown): boolean => Array.isArray(w) && w.length <= 6 && w.every((n) => typeof n === "number" && Number.isInteger(n) && n > 0 && n < 100);
const erlaubt = (schnitte: readonly number[], laenge: number, zahl: number) => schnitte.length === zahl && abschnitte(schnitte, laenge).every((a) => a >= KUCHEN_ABSTAND);
const anteile = (schnitte: readonly number[], laenge: number) => abschnitte(schnitte, laenge).map((a) => bruchText(bruch(a, laenge))).join(", ");

knobelArt("kuchen", {
  leer: (brett) => ({ art: "kuchen", ...brett.start }),
  istStand: (w) => reihe(w.laengs) && reihe(w.quer),
  passt: (brett, s) => erlaubt(s.laengs, brett.breite, brett.start.laengs.length) && erlaubt(s.quer, brett.hoehe, brett.start.quer.length),
  fehlt: () => null,
  brettText: (brett) => `Rechteckiger Kuchen mit ${brett.start.laengs.length} senkrechten und ${brett.start.quer.length} waagerechten Schnitten, Rand mit ${brett.breite} mal ${brett.hoehe} Marken. Bestellt: ${brett.bestellt.join(", ")}.`,
  standText: (brett, s) => `Breite geteilt in ${anteile(s.laengs, brett.breite)}; Höhe geteilt in ${anteile(s.quer, brett.hoehe)}`,
  nachbarn: (_, l) => [...l.laengs.flatMap((_, i) => [1, -1].map((um) => ({ ...l, laengs: l.laengs.map((x, k) => (k === i ? x + um : x)) }))), ...l.quer.flatMap((_, i) => [1, -1].map((um) => ({ ...l, quer: l.quer.map((x, k) => (k === i ? x + um : x)) })))],
  teile: (s) => [...s.laengs.map((x) => `l${x}`), ...s.quer.map((x) => `q${x}`)],
  maengel: (brett) => (erlaubt(brett.start.laengs, brett.breite, brett.start.laengs.length) && erlaubt(brett.start.quer, brett.hoehe, brett.start.quer.length) ? [] : ["Kuchen: die Schnitte liegen am Anfang zu eng."]),
});

const undListe = (liste: readonly string[]) => (liste.length < 2 ? liste.join("") : `${liste.slice(0, -1).join(", ")} und ${liste.at(-1)}`);
/** Jede Bestellung bekommt ein eigenes Stück mit genau diesem Anteil */
knobelRegel("kuchen.bestellungen", (v) => {
  const brett = v.brett as unknown as KuchenBrett, da = kuchenZuordnung(brett, v.stand as unknown as KuchenStand), offen = brett.bestellt.filter((_, i) => da[i] === null);
  if (!offen.length) return null;
  return offen.length === da.length ? "Für keine Bestellung ist das passende Stück dabei." : offen.length > 3 ? da.length - offen.length === 1 ? `Erst eine von ${da.length} Bestellungen hat ein Stück.` : `Erst ${da.length - offen.length} von ${da.length} Bestellungen haben ein Stück.` : `Für ${undListe(offen)} gibt es noch kein Stück.`;
});
