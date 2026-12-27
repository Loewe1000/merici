// Brettart „seiten“: Karten mit Termen auf die Seiten einer oder zweier Gleichungen verteilen. Die Karten einer Seite werden addiert. Darüber eine
// Reihe Kinder, jedes mit einer Zahl für x: Es steht auf, wenn für seine Zahl beide Seiten gleich viel ergeben.
import { knobelArt } from "./arten";
import { bruch, rechneGenau } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";
import { faecherNachbarn, faecherPassen, istFaecher } from "./verteilen";

export interface SeitenBrett { art: "seiten"; /** Terme ax + b */ karten: string[]; gleichungen: 1 | 2; /** Zahlen der Kinder */ von: number; bis: number }
/** Fächer: Gleichung 1 links, rechts, Gleichung 2 links, rechts */
export interface SeitenStand { art: "seiten"; faecher: number[][] }
declare module "./typen" { interface BrettArten { seiten: SeitenBrett } interface StandArten { seiten: SeitenStand } }

/** „3x − 4“ → [3, −4] */
export function linear(term: string): [number, number] {
  const b = rechneGenau(term, { x: bruch(0) }), s = rechneGenau(term, { x: bruch(1) });
  if (!b || !s) throw new Error(`Term ${term}`);
  return [s[0] - b[0], b[0]];
}
export const linearText = (a: number, b: number): string => (a === 0 ? String(b).replace("-", "−") : `${a === 1 ? "" : a === -1 ? "−" : String(a).replace("-", "−")}x${b === 0 ? "" : ` ${b < 0 ? "−" : "+"} ${Math.abs(b)}`}`);
export const seitenSumme = (karten: readonly string[], fach: readonly number[]): [number, number] => fach.reduce<[number, number]>((s, k) => { const [a, b] = linear(karten[k]); return [s[0] + a, s[1] + b]; }, [0, 0]);
export const seitenVoll = (b: SeitenBrett, s: SeitenStand): boolean => s.faecher.flat().length === b.karten.length && s.faecher.every((f) => f.length > 0);
/** je Kind −1 (links kleiner), 0 (gleich) oder 1 */
export function vergleicheSeiten(b: SeitenBrett, s: SeitenStand, gleichung: number): { x: number; zeichen: -1 | 0 | 1 }[] {
  const l = seitenSumme(b.karten, s.faecher[2 * gleichung]), r = seitenSumme(b.karten, s.faecher[2 * gleichung + 1]);
  return Array.from({ length: b.bis - b.von + 1 }, (_, i) => { const x = b.von + i; return { x, zeichen: Math.sign((l[0] - r[0]) * x + l[1] - r[1]) as -1 | 0 | 1 }; });
}
const text = (n: number): string => String(n).replace("-", "−");
const WO = ["links", "rechts"];

knobelArt("seiten", {
  leer: (b) => ({ art: "seiten", faecher: Array.from({ length: 2 * b.gleichungen }, () => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, 2 * b.gleichungen, b.karten.length),
  fehlt: (b, s) => (seitenVoll(b, s) ? null : "Es sollen alle Karten liegen, auf jeder Seite mindestens eine."),
  brettText: (b) => `Karten ${b.karten.join("; ")}. ${b.gleichungen === 1 ? "Eine Gleichung" : "Zwei Gleichungen, oben und unten,"} mit linker und rechter Seite. Kinder mit den Zahlen ${text(b.von)} bis ${b.bis}.`,
  standText: (b, s) => s.faecher.map((f, i) => `${b.gleichungen === 2 ? (i < 2 ? "oben " : "unten ") : ""}${WO[i % 2]}: ${f.map((k) => b.karten[k]).join(" und ") || "leer"}`).join("; "),
  nachbarn: (b, l) => faecherNachbarn(l, b.karten.length),
  // welche Karten zusammenliegen: links und rechts dürfen vertauscht sein; bei zwei Gleichungen dazu, ob eine Karte oben oder unten liegt
  teile: (s) => s.faecher.flatMap((f, i) => [...f.flatMap((p) => f.filter((q) => q > p).map((q) => `${p}~${q}`)), ...(s.faecher.length > 2 ? f.map((k) => `${i < 2 ? "o" : "u"}${k}`) : [])]),
});

/** Wer steht auf? Daten: soll = "alle", "keins" oder "nur" (dann kind), gleichung (0 oder 1) */
knobelRegel("seiten.steht", (v: Versuch, d) => {
  const b = v.brett as Brett as SeitenBrett, s = v.stand as SeitenStand, g = Number(d.gleichung ?? 0), alle = b.bis - b.von + 1;
  const l = seitenSumme(b.karten, s.faecher[2 * g]), r = seitenSumme(b.karten, s.faecher[2 * g + 1]), dx = l[0] - r[0], dc = r[1] - l[1], ort = b.gleichungen === 1 ? "" : g === 0 ? "Oben " : "Unten ", es = ort || "Es ";
  // 0 = 0: für alle; sonst eine Zahl oder keine
  const immer = dx === 0 && dc === 0, eine = dx !== 0 ? bruch(dc, dx) : null, kind = eine && eine[1] === 1 && eine[0] >= b.von && eine[0] <= b.bis ? eine[0] : null, zahl = immer ? alle : kind === null ? 0 : 1;
  if (d.soll === "alle") return immer ? null : `${zahl ? `${es}steht nur 1 Kind auf.` : `${es}steht kein Kind auf.`} Es sollen alle ${alle} sein.`;
  if (d.soll === "keins") return !immer && !eine ? null : immer ? `${es}stehen alle Kinder auf. Es soll keins aufstehen.` : `Unten stimmt die Gleichung für x = ${eine![1] === 1 ? text(eine![0]) : `${eine![0] < 0 ? "−" : ""}${Math.abs(eine![0])}/${eine![1]}`}. Sie soll für keine Zahl stimmen.`;
  if (kind === d.kind) return null;
  return `${zahl === 0 ? `${es}steht kein Kind auf.` : immer ? `${es}stehen alle Kinder auf.` : `${es}steht das Kind mit der ${text(kind!)} auf.`} Aufstehen soll nur das Kind mit der ${text(Number(d.kind))}.`;
});
/** Unterschied der beiden Seiten, wenn das x sich weghebt. Daten: gleichung */
knobelMessung("seiten.abstand", (v, d) => { const b = v.brett as Brett as SeitenBrett, f = (v.stand as SeitenStand).faecher, g = Number(d.gleichung ?? 0), l = seitenSumme(b.karten, f[2 * g]), r = seitenSumme(b.karten, f[2 * g + 1]); return l[0] === r[0] ? Math.abs(l[1] - r[1]) : null; });
