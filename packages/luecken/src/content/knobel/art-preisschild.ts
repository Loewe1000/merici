// Brettart „preisschild“: Preisänderungen in Prozent hintereinander an ein oder zwei Preisschilder hängen. Gerechnet wird genau mit Brüchen,
// angezeigt auf den Cent, mit „rund“, wenn es nicht aufgeht.
import { formatNumber } from "../check";
import { type Bruch, bruch, gleich, mal } from "./bruch";
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import { draussen, faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";

export interface PreisschildBrett {
  art: "preisschild";
  /** Änderungen in Prozent, −20 = 20 % weniger */
  karten: number[];
  schilder: { was: string; preis: number }[];
  /** Zielpreis bei einem Schild; bei zwei Schildern sollen beide gleich viel kosten und alle Karten liegen */
  ziel?: number;
  /** so viele Karten kommen ans Schild; fehlt = beliebig viele */
  genau?: number;
}
export interface PreisschildStand { art: "preisschild"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { preisschild: PreisschildBrett }
  interface StandArten { preisschild: PreisschildStand }
}

export const prozentText = (p: number): string => `${p < 0 ? "−" : "+"}${Math.abs(p)} %`;
/** Preis vor der ersten Karte und nach jeder Karte */
export const preise = (b: PreisschildBrett, schild: number, fach: readonly number[]): Bruch[] => fach.reduce<Bruch[]>((l, k) => [...l, mal(l[l.length - 1], bruch(100 + b.karten[k], 100))], [[b.schilder[schild].preis, 1]]);
/** auf den Cent; genau = es blieb nichts zu runden */
export function euro(p: Bruch): { text: string; genau: boolean } {
  const cent = (p[0] / p[1]) * 100, rund = Math.round(cent + 1e-7), ganz = Math.floor(rund / 100), rest = rund % 100;
  return { text: `${formatNumber(ganz)}${rest ? `,${String(rest).padStart(2, "0")}` : ""} €`, genau: (100 * p[0]) % p[1] === 0 };
}
export const euroText = (p: Bruch): string => { const e = euro(p); return e.genau ? e.text : `rund ${e.text}`; };
const voll = (b: PreisschildBrett): number => b.genau ?? 99;

knobelArt("preisschild", {
  leer: (b) => ({ art: "preisschild", faecher: b.schilder.map(() => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, b.schilder.length, b.karten.length, voll(b)),
  fehlt: (b, s) => {
    const rest = draussen(s, b.karten.length).length, liegt = b.karten.length - rest;
    if (b.schilder.length > 1) return !rest ? null : rest === 1 ? "Es ist noch 1 Karte übrig." : `Es sind noch ${rest} Karten übrig.`;
    if (!liegt) return "Leg zuerst eine Preisänderung.";
    return b.genau && liegt < b.genau ? `Es ${liegt === 1 ? "liegt" : "liegen"} erst ${liegt} von ${b.genau} Karten.` : null;
  },
  brettText: (b) => `Preisänderungen ${b.karten.map(prozentText).join(", ")}. ${b.schilder.map((s) => `${s.was}: ${s.preis} €`).join(", ")}${b.ziel === undefined ? "; am Ende sollen beide gleich viel kosten, alle Karten liegen" : `, Zielpreis ${b.ziel} €`}`,
  standText: (b, s) => s.faecher.map((f, i) => `${b.schilder[i].was}: ${f.map((k) => prozentText(b.karten[k])).join(", ") || "keine Karte"}`).join(" / "),
  nachbarn: (b, l) => faecherNachbarn(l, b.karten.length, voll(b)),
  teile: faecherTeile,
  maengel: (b) => (new Set(b.karten).size === b.karten.length && b.karten.every((k) => k > -100 && k !== 0) ? [] : ["Preisschild: Eine Karte kommt doppelt vor oder macht den Preis zu 0."]),
});

const ende = (v: Versuch): Bruch[] => { const b = v.brett as PreisschildBrett; return (v.stand as PreisschildStand).faecher.map((f, i) => preise(b, i, f).at(-1)!); };
/** Zahl der gelegten Karten */
knobelMessung("preisschild.karten", (v) => (v.stand as PreisschildStand).faecher.flat().length);
/** Ein Schild: genau der Zielpreis. Zwei Schilder: beide gleich viel */
knobelRegel("preisschild.passt", (v) => {
  const b = v.brett as PreisschildBrett, [p, q] = ende(v), [was] = b.schilder;
  if (b.ziel !== undefined) return gleich(p, [b.ziel, 1]) ? null : `Am Ende kostet der ${was.was} ${euroText(p)}. Gesucht sind genau ${b.ziel} €.`;
  return gleich(p, q) ? null : `${was.was} ${euroText(p)}, ${b.schilder[1].was} ${euroText(q)}. Beide sollen gleich viel kosten.`;
});
