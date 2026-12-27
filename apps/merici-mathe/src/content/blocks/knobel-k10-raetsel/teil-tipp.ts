// Tipp 3 nennt ein Stück der Lösung. Gibt es ein Stück, das in jeder Lösung steckt, heißt es „Bei jeder Lösung …“ und steht fest. Sonst heißt es
// „Bei einer Lösung …“ und gehört zu der Lösung, die dem Brett am nächsten ist.
import type { KnobelVorlage } from "@schule/luecken/src/content/knobel";
import type { Stand } from "@schule/luecken/src/content/knobel/typen";
import type { Rng } from "../../types";
import { pick } from "../util-knobel5";

export function teilTipp<L>(rng: Rng, alle: readonly L[], eigen: L, stand: (l: L) => Stand, teile: (l: L) => string[], davor = ""): { tipp: string; mehr: Pick<KnobelVorlage, "tippJeLoesung"> } {
  const immer = teile(eigen).filter((t) => alle.every((l) => teile(l).includes(t)));
  if (immer.length) return { tipp: `${davor}Bei jeder Lösung ${pick(rng, immer)}.`, mehr: {} };
  const eins = (l: L) => `${davor}Bei einer Lösung ${teile(l)[0]}.`;
  return { tipp: eins(eigen), mehr: { tippJeLoesung: alle.map((l) => ({ loesung: stand(l), tipp: eins(l) })) } };
}
/** alle Auswahlen von n Stücken aus 0 bis m − 1 */
export function auswahlen(m: number, n: number, ab = 0): number[][] {
  return n === 0 ? [[]] : Array.from({ length: Math.max(0, m - ab) }, (_, i) => ab + i).flatMap((i) => auswahlen(m, n - 1, i + 1).map((r) => [i, ...r]));
}
/** alle Reihenfolgen */
export const reihenfolgen = <T>(l: readonly T[]): T[][] => (l.length < 2 ? [[...l]] : l.flatMap((x, i) => reihenfolgen([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
