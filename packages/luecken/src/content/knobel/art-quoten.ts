// Brettart „quoten“: Spiele auslegen, in denen zwei Leute verschieden oft werfen. Verglichen wird die Gesamtquote (alle Treffer durch alle Würfe).
// auswahl = einige Spiele aussuchen, die zweite Person soll vorn liegen; folge = alle in eine Reihe legen, die Führung wechselt nach jedem Spiel;
// monate = auf drei Monate zu je drei Spielen verteilen, in jedem liegt die zweite Person vorn.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { freiePlaetze, istPlaetze, leerePlaetze, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";

/** Treffer und Würfe der ersten, dann der zweiten Person */
export type Spiel = [t1: number, w1: number, t2: number, w2: number];
export interface QuotenBrett {
  art: "quoten";
  form: "auswahl" | "folge" | "monate";
  spiele: Spiel[];
  plaetze: 3 | 5 | 9;
  namen: [string, string];
}
export interface QuotenStand { art: "quoten"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { quoten: QuotenBrett }
  interface StandArten { quoten: QuotenStand }
}

export const BUCHSTABEN = "ABCDEFGHI";
export const summe = (spiele: readonly Spiel[]): Spiel => spiele.reduce<Spiel>((s, g) => [s[0] + g[0], s[1] + g[1], s[2] + g[2], s[3] + g[3]], [0, 0, 0, 0]);
/** 0 = die erste Person führt, 1 = die zweite, −1 = gleich */
export const fuehrt = (s: Spiel): number => { const d = s[0] * s[3] - s[2] * s[1]; return d > 0 ? 0 : d < 0 ? 1 : -1; };
/** „44,8 %“ */
export const quote = (t: number, w: number): string => `${formatNumber(Math.round((1000 * t) / w) / 10)} %`;
/** Summen, auf die es ankommt: auswahl = eine, folge = nach jedem Spiel, monate = je Monat. Nur gelegte Spiele zählen; null = noch keins */
export function staende(b: QuotenBrett, s: QuotenStand): (Spiel | null)[] {
  const da = (von: number, bis: number): Spiel | null => { const l = s.plaetze.slice(von, bis).flatMap((k) => (k === null ? [] : [b.spiele[k]])); return l.length ? summe(l) : null; };
  if (b.form === "auswahl") return [da(0, b.plaetze)];
  if (b.form === "monate") return [0, 1, 2].map((m) => da(3 * m, 3 * m + 3));
  const luecke = s.plaetze.indexOf(null), bis = luecke < 0 ? b.plaetze : luecke;
  return Array.from({ length: b.plaetze }, (_, i) => (i < bis ? da(0, i + 1) : null));
}
/** wer soll bei Stand i führen? */
export const soll = (b: QuotenBrett, i: number): 0 | 1 => (b.form === "folge" && i % 2 === 0 ? 0 : 1);

knobelArt("quoten", {
  leer: (b) => ({ art: "quoten", plaetze: leerePlaetze(b.plaetze) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, b.plaetze, b.spiele.length),
  fehlt: (b, s) => { const da = b.plaetze - freiePlaetze(s); return da === b.plaetze ? null : da === 0 ? "Es liegt noch kein Spiel." : `Es ${da === 1 ? "liegt" : "liegen"} erst ${da} von ${b.plaetze} Spielen.`; },
  brettText: (b) => `Spiele: ${b.spiele.map((g, i) => `${BUCHSTABEN[i]} (${b.namen[0]} ${g[0]} von ${g[1]}, ${b.namen[1]} ${g[2]} von ${g[3]})`).join("; ")}. ${b.form === "auswahl" ? `${b.plaetze} Plätze` : b.form === "folge" ? "Eine Reihe mit 5 Plätzen" : "Drei Monate mit je 3 Plätzen"}`,
  standText: (b, s) => { const l = s.plaetze.map((k) => (k === null ? "_" : BUCHSTABEN[k])); return b.form === "monate" ? [0, 1, 2].map((m) => l.slice(3 * m, 3 * m + 3).join(" ")).join(" / ") : l.join(b.form === "folge" ? " → " : " "); },
  nachbarn: (b, l) => (b.form === "auswahl" ? plaetzeNachbarn(l, b.spiele.length).filter((s) => l.plaetze.some((k) => !s.plaetze.includes(k))) : b.form === "monate" ? plaetzeNachbarn(l, b.spiele.length).filter((s) => [0, 1, 2].some((m) => l.plaetze.slice(3 * m, 3 * m + 3).some((k) => !s.plaetze.slice(3 * m, 3 * m + 3).includes(k)))) : plaetzeNachbarn(l, b.spiele.length)),
  teile: (s) => (s.plaetze.length === 9 ? [0, 1, 2].flatMap((m) => { const l = s.plaetze.slice(3 * m, 3 * m + 3).filter((k) => k !== null).sort((a, b) => a - b); return l.flatMap((a, i) => l.slice(i + 1).map((b) => `${a}+${b}`)); }) : s.plaetze.length === 3 ? s.plaetze.filter((k) => k !== null) : plaetzeTeile(s)),
  maengel: (b) => (b.spiele.every((g) => fuehrt(g) === 0) ? [] : ["Quoten: In einem Spiel ist die erste Person nicht besser."]),
});

/** An jedem Stand führt, wer führen soll; stellen = [Nummer des Stands] */
knobelRegel("quoten.fuehrung", (v: Versuch) => {
  const b = v.brett as QuotenBrett, alle = staende(b, v.stand as QuotenStand) as Spiel[], i = alle.findIndex((s, nr) => fuehrt(s) !== soll(b, nr));
  if (i < 0) return null;
  const s = alle[i], wer = fuehrt(s), stand = `${b.namen[0]} ${quote(s[0], s[1])}, ${b.namen[1]} ${quote(s[2], s[3])}`, stellen = [[i]];
  if (b.form === "folge") return { text: `Nach ${i + 1} ${i ? "Spielen" : "Spiel"} ${wer < 0 ? "liegen beide gleichauf" : `führt ${b.namen[wer]}`}. Dort soll ${b.namen[soll(b, i)]} führen.`, stellen };
  if (b.form === "monate") return { text: wer < 0 ? `Monat ${i + 1}: Beide treffen gleich gut. ${b.namen[1]} soll in jedem Monat vorn liegen.` : `Monat ${i + 1}: ${stand}. ${b.namen[1]} soll in jedem Monat vorn liegen.`, stellen };
  return { text: wer < 0 ? `Beide treffen gleich gut: ${quote(s[0], s[1])}. ${b.namen[1]} soll vorn liegen.` : `${stand}. ${b.namen[1]} soll vorn liegen.`, stellen };
});
