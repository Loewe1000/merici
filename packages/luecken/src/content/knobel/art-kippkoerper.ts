// Brettart „kippkoerper“: ein Körper kippt, bis der eingestellte Pfeil senkrecht nach oben zeigt. Gesucht ist ein Pfeil, bei dem alle Ecken verschieden
// hoch liegen und jede um dasselbe Stück höher als die vorige, also wie auf einer Treppe.
import { knobelArt } from "./arten";
import { istNull, vektorDaneben } from "./art-sonden";
import { istOrt, ortText, skalar, type V, type V3 } from "./raum";
import { knobelRegel, type Versuch } from "./regeln";

export interface KippkoerperBrett { art: "kippkoerper"; ecken: V3[]; /** ein Buchstabe je Ecke */ namen: string; /** Zahlen des Pfeils von −bis bis bis */ bis: number }
export interface KippkoerperStand { art: "kippkoerper"; pfeil: V3 }
declare module "./typen" {
  interface BrettArten { kippkoerper: KippkoerperBrett }
  interface StandArten { kippkoerper: KippkoerperStand }
}

export interface Stufe { /** Höhe über der tiefsten Ecke, n · P ohne gemeinsamen Faktor zu kürzen */ hoehe: number; /** Nummern der Ecken */ ecken: number[] }
/** Ecken von unten nach oben, gleich hohe zusammen */
export function treppe(ecken: readonly V3[], pfeil: V): Stufe[] {
  const h = ecken.map((p) => skalar(p, pfeil)), unten = Math.min(...h), out: Stufe[] = [];
  [...new Set(h)].sort((a, b) => a - b).forEach((x) => out.push({ hoehe: x - unten, ecken: h.flatMap((y, i) => (y === x ? [i] : [])) }));
  return out;
}
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
/** Höhenunterschiede von Stufe zu Stufe, gekürzt */
export const stufenhoehen = (t: readonly Stufe[]): number[] => { const d = t.slice(1).map((s, i) => s.hoehe - t[i].hoehe), g = d.reduce(ggt, 0) || 1; return d.map((x) => x / g); };
/** lauter einzelne Ecken auf gleich hohen Stufen? */
export const istTreppe = (ecken: readonly V3[], pfeil: V): boolean => { const t = treppe(ecken, pfeil); return t.length === ecken.length && stufenhoehen(t).every((d) => d === 1); };

knobelArt("kippkoerper", {
  leer: () => ({ art: "kippkoerper", pfeil: [0, 0, 0] }),
  istStand: (w) => istOrt(w.pfeil, -20, 20),
  passt: (b, s) => istOrt(s.pfeil, -b.bis, b.bis),
  fehlt: (_, s) => (istNull(s.pfeil) ? "Der Pfeil hat keine Richtung. Mindestens eine Zahl darf nicht 0 sein." : null),
  brettText: (b) => `Körper mit den Ecken ${b.ecken.map((p, i) => b.namen[i] + ortText(p)).join(", ")}. Einzustellen ist ein Pfeil mit drei Zahlen von −${b.bis} bis ${b.bis}, der nach dem Kippen senkrecht nach oben zeigt.`,
  standText: (_, s) => `Pfeil ${ortText(s.pfeil)}`,
  nachbarn: (b, l) => vektorDaneben(l.pfeil, b.bis).filter((v) => !istNull(v)).map((pfeil) => ({ ...l, pfeil })),
  maengel: (b) => (b.ecken.length >= 4 && b.ecken.length <= 10 && b.namen.length === b.ecken.length ? [] : ["Kippkörper: vier bis zehn Ecken, je Ecke ein Buchstabe"]),
});

const reihung = (teile: readonly string[]): string => (teile.length < 2 ? teile.join("") : `${teile.slice(0, -1).join(", ")} und ${teile.at(-1)}`);
/** Alle Ecken verschieden hoch und gleichmäßig verteilt */
knobelRegel("kippkoerper.treppe", (v: Versuch) => {
  const b = v.brett as unknown as KippkoerperBrett, t = treppe(b.ecken, (v.stand as unknown as KippkoerperStand).pfeil), gleich = t.find((s) => s.ecken.length > 1);
  if (gleich) return `Die Ecken ${reihung(gleich.ecken.map((i) => b.namen[i]))} liegen gleich hoch. Alle sollen verschieden hoch liegen.`;
  const d = stufenhoehen(t);
  return d.every((x) => x === 1) ? null : `Die Stufen sind nicht alle gleich hoch:\n${d.join(" : ")}`;
});
