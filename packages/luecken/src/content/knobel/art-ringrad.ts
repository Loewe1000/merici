// Brettart „ringrad“: ein Rad aus zwei Ringen. Außen sind Felder fest rot oder weiß, innen malt man Felder blau. Der innere Ring lässt sich drehen;
// gesucht ist ein Muster, bei dem Rot in keiner Stellung etwas über Blau verrät: der Anteil von Blau ist hinter Rot so groß wie im ganzen Ring.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface RingradBrett {
  art: "ringrad";
  /** je Feld im Uhrzeigersinn ab oben: 1 = rot, 0 = weiß */
  aussen: string;
  /** je Innenfeld „.“ = frei, 1 = fest blau, 0 = fest weiß */
  fest: string;
  /** so viele Innenfelder sollen blau sein; fehlt: egal */
  blau?: number;
}
export interface RingradStand { art: "ringrad"; /** je Innenfeld 1 = blau, 0 = weiß */ innen: string }
declare module "./typen" { interface BrettArten { ringrad: RingradBrett } interface StandArten { ringrad: RingradStand } }

const eins = (s: string): number => [...s].filter((z) => z === "1").length;
/** blaue Felder hinter Rot, wenn der innere Ring um k Felder im Uhrzeigersinn gedreht ist: hinter dem Außenfeld i liegt Innenfeld i − k */
export const hinterRot = (aussen: string, innen: string, k: number): number => { const n = aussen.length; return [...aussen].filter((z, i) => z === "1" && innen[(i - k + n) % n] === "1").length; };
/** Stellungen (ab 0), in denen Rot etwas verrät */
export const verraterisch = (aussen: string, innen: string): number[] => { const n = aussen.length, r = eins(aussen), b = eins(innen); return [...aussen].flatMap((_, k) => (hinterRot(aussen, innen, k) * n === r * b ? [] : [k])); };
/** alle Innenringe, die zum Brett passen */
export function ringradLoesungen(brett: RingradBrett): string[] {
  const n = brett.aussen.length, frei = [...brett.fest].flatMap((z, i) => (z === "." ? [i] : [])), out: string[] = [];
  for (let m = 0; m < 1 << frei.length; m++) {
    const innen = [...brett.fest];
    frei.forEach((i, k) => { innen[i] = String((m >> k) & 1); });
    const s = innen.join(""), b = eins(s);
    if (b > 0 && b < n && (brett.blau === undefined || b === brett.blau) && (eins(brett.aussen) * b) % n === 0 && !verraterisch(brett.aussen, s).length) out.push(s);
  }
  return out;
}
/** Nummern der blauen Felder ab 1 */
export const blaueFelder = (innen: string): number[] => [...innen].flatMap((z, i) => (z === "1" ? [i + 1] : []));

const von = (v: Versuch): [RingradBrett, string] => [v.brett as Brett as RingradBrett, (v.stand as RingradStand).innen];
const felder = (n: number) => (n === 1 ? "ist 1 Feld" : `sind ${n} Felder`);
knobelArt("ringrad", {
  leer: (b) => ({ art: "ringrad", innen: b.fest.replaceAll(".", "0") }),
  istStand: (w) => typeof w.innen === "string" && /^[01]{4,16}$/.test(w.innen),
  passt: (b, s) => s.innen.length === b.aussen.length && [...s.innen].every((z, i) => b.fest[i] === "." || z === b.fest[i]),
  fehlt: (b, s) => {
    const n = eins(s.innen);
    if (b.blau !== undefined) return n === b.blau ? null : `Innen ${felder(n)} blau, es sollen ${b.blau} sein.`;
    return s.innen === b.fest.replaceAll(".", "0") ? (n ? "Bis jetzt sind nur die festen Felder blau." : "Innen ist noch nichts blau.") : null;
  },
  brettText: (b) => `Rad aus zwei Ringen mit je ${b.aussen.length} Feldern. Außen rot: Feld ${blaueFelder(b.aussen).join(", ")}.${b.fest.includes("1") ? ` Innen fest blau: ${blaueFelder(b.fest).join(", ")}.` : ""}${b.fest.includes("0") ? ` Innen fest weiß: ${[...b.fest].flatMap((z, i) => (z === "0" ? [i + 1] : [])).join(", ")}.` : ""}${b.blau === undefined ? "" : ` Innen genau ${b.blau} blau.`}`,
  standText: (_, s) => `innen blau: ${blaueFelder(s.innen).join(", ") || "nichts"}`,
  nachbarn: (b, l) => [...l.innen].flatMap((z, i) => (b.fest[i] === "." ? [{ ...l, innen: l.innen.slice(0, i) + (z === "1" ? "0" : "1") + l.innen.slice(i + 1) }] : [])),
  teile: (s) => [...s.innen].map((z, i) => `${i}${z}`),
  verraet: (b, l, tipp) => blaueFelder(l.innen).every((i) => b.fest[i - 1] === "1" || new RegExp(`\\b${i}\\b`).test(tipp.replace(/Insgesamt.*/, ""))),
  maengel: (b) => (b.fest.length !== b.aussen.length || !/^[01]+$/.test(b.aussen) || !/^[01.]+$/.test(b.fest) ? ["Ringrad: Außen und innen brauchen gleich viele Felder."] : []),
});
knobelMessung("ringrad.blau", (v) => eins(von(v)[1]));
/** in keiner Stellung verrät Rot etwas; stellen = [[Stellung]] der ersten verräterischen */
knobelRegel("ringrad.schweigt", (v) => {
  const [b, innen] = von(v), n = b.aussen.length, blau = eins(innen);
  if (!blau || blau === n) return `Innen ist ${blau ? "alles" : "nichts"} blau. Es sollen einige Felder blau sein, aber nicht alle.`;
  const schlecht = verraterisch(b.aussen, innen);
  if (!schlecht.length) return null;
  const k = schlecht[0];
  return { text: `${schlecht.length === n ? `In allen ${n}` : `In ${schlecht.length} von ${n}`} Stellungen verrät Rot etwas. Im ganzen Ring sind ${blau} von ${n} blau.`, stellen: [[k]] };
});
