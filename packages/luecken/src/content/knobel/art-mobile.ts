// Brettart „mobile“: Gewichte an Stäbe hängen, bis alle waagerecht sind. Ein Stab ist eine Liste aus [Kerbe, was dort hängt]: eine Zahl ist die Nummer
// des Hakens, eine Liste wieder ein Stab. Kerben links zählen negativ. Gezählt werden die Stäbe von oben, erst der ganze linke Ast, dann der rechte.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export type Stab = [number, number | Stab][];
export interface MobileBrett { art: "mobile"; mobile: Stab; gewichte: number[] }
/** je Haken die Nummer des Gewichts oder null */
export interface MobileStand { art: "mobile"; haken: (number | null)[] }
declare module "./typen" {
  interface BrettArten { mobile: MobileBrett }
  interface StandArten { mobile: MobileStand }
}
/** Kurzform „-2[-2 1] 1“: je Kerbe ein Haken, in Klammern dahinter ein ganzer Stab; Haken zählen von links nach rechts durch */
export function mobileLesen(text: string): Stab {
  const stuecke = text.match(/-?\d+|\[|\]/g) ?? [];
  let i = 0, haken = 0;
  const lies = (): Stab => { const stab: Stab = []; while (i < stuecke.length && stuecke[i] !== "]") { const kerbe = Number(stuecke[i++]); if (stuecke[i] === "[") { i++; stab.push([kerbe, lies()]); i++; } else stab.push([kerbe, haken++]); } return stab; };
  return lies();
}
/** alle Stäbe in ihrer Reihenfolge */
export const staebe = (stab: Stab): Stab[] => [stab, ...stab.flatMap(([, w]) => (typeof w === "number" ? [] : staebe(w)))];
export const hakenVon = (stab: Stab): number[] => stab.flatMap(([, w]) => (typeof w === "number" ? [w] : hakenVon(w)));
/** Gewicht eines Hakens oder Stabs; null = darunter ist noch ein Haken frei */
export function schwer(was: number | Stab, an: readonly (number | null)[]): number | null {
  if (typeof was === "number") return an[was] ?? null;
  let summe = 0;
  for (const [, w] of was) { const g = schwer(w, an); if (g === null) return null; summe += g; }
  return summe;
}
/** Neigung: negativ = kippt nach links, 0 = waagerecht, positiv = nach rechts; null = noch offen */
export function neigung(stab: Stab, an: readonly (number | null)[]): number | null {
  let summe = 0;
  for (const [kerbe, w] of stab) { const g = schwer(w, an); if (g === null) return null; summe += kerbe * g; }
  return summe;
}
export const angehaengt = (brett: MobileBrett, s: MobileStand): (number | null)[] => s.haken.map((k) => (k === null ? null : brett.gewichte[k]));
const kurz = (stab: Stab): string => stab.map(([k, w]) => `${Math.abs(k)} ${k < 0 ? "links" : "rechts"}: ${typeof w === "number" ? `Haken ${w + 1}` : `Stab (${kurz(w)})`}`).join(", ");

knobelArt("mobile", {
  leer: (brett) => ({ art: "mobile", haken: hakenVon(brett.mobile).map(() => null) }),
  istStand: (w) => Array.isArray(w.haken) && w.haken.length <= 10 && w.haken.every((k) => k === null || (typeof k === "number" && Number.isInteger(k) && k >= 0 && k < 12)),
  passt: (brett, s) => { const da = s.haken.filter((k) => k !== null); return s.haken.length === hakenVon(brett.mobile).length && da.every((k) => k < brett.gewichte.length) && new Set(da).size === da.length; },
  fehlt: (_, s) => { const n = s.haken.filter((k) => k === null).length; return n ? `${n === 1 ? "Ein Haken ist" : `${n} Haken sind`} noch frei.` : null; },
  brettText: (brett) => `Mobile, oberster Stab mit Kerben ${kurz(brett.mobile)}. Gewichte: ${brett.gewichte.join(", ")}.`,
  standText: (brett, s) => `an den Haken von links: ${angehaengt(brett, s).map((g) => g ?? "frei").join(", ")}`,
  nachbarn: (brett, l) => [
    ...l.haken.slice(1).map((_, i) => ({ ...l, haken: l.haken.map((k, j) => (j === i ? l.haken[i + 1] : j === i + 1 ? l.haken[i] : k)) })),
    ...brett.gewichte.flatMap((_, g) => (l.haken.includes(g) ? [] : l.haken.map((_, i) => ({ ...l, haken: l.haken.map((k, j) => (j === i ? g : k)) })))),
  ],
  teile: (s) => s.haken.map((k, i) => `${i}:${k}`),
  verraet: (brett, l, tipp) => tipp.includes(angehaengt(brett, l).join(", ")),
  maengel: (brett) => (new Set(brett.gewichte).size !== brett.gewichte.length ? ["Mobile: Ein Gewicht kommt doppelt vor."] : staebe(brett.mobile).some((s) => !s.some(([k]) => k < 0) || !s.some(([k]) => k > 0)) ? ["Mobile: Ein Stab hat nur auf einer Seite etwas."] : []),
});
const lagen = (v: Versuch): (number | null)[] | null => { if (v.brett.art !== "mobile" || v.stand.art !== "mobile") return null; const an = angehaengt(v.brett, v.stand); return staebe(v.brett.mobile).map((s) => neigung(s, an)); };
/** Zahl der Stäbe, die kippen */
knobelMessung("mobile.kippt", (v) => lagen(v)?.filter((n) => n !== 0).length ?? null);
/** Alle Stäbe hängen waagerecht */
knobelRegel("mobile.ruht", (v) => {
  const l = lagen(v);
  if (!l) return "Das Mobile fehlt.";
  const kippt = l.flatMap((n, i) => (n ? [i] : []));
  if (!kippt.length) return null;
  if (kippt.length === 1) return `Stab ${kippt[0] + 1} kippt nach ${l[kippt[0]]! < 0 ? "links" : "rechts"}. Alle Stäbe sollen waagerecht hängen.`;
  return kippt.length === l.length ? `${l.length === 2 ? "Beide" : "Alle drei"} Stäbe kippen. Sie sollen waagerecht hängen.` : "Zwei Stäbe kippen. Alle sollen waagerecht hängen.";
});
