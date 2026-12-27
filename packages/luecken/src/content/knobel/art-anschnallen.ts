// Brettart „anschnallen“: eine Bahn aus Parabelstücken über Stützen im Abstand 2, ohne Knick. Am Start ist sie waagerecht, danach ergibt sich jede
// Steigung aus der vorigen: Steigung vorn und Steigung hinten ergeben zusammen den Höhenunterschied. Wenige Stützen ändern, bis die Bahn sanft ist.
import { knobelArt } from "./arten";
import { type Fest, hoehenDaneben, istHoehen, passenHoehen, zahl } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface AnschnallenBrett { art: "anschnallen"; /** so steht die Bahn am Anfang */ hoehen: number[]; /** Stützen mit Schloss, Nummern ab 1 */ fest: number[]; hoechstens: number; /** höchste erlaubte Steigung */ steil: number; /** so wenige Änderungen reichen */ bestes: number }
export interface AnschnallenStand { art: "anschnallen"; hoehen: number[] }
declare module "./typen" {
  interface BrettArten { anschnallen: AnschnallenBrett }
  interface StandArten { anschnallen: AnschnallenStand }
}

/** Steigung an jeder Stütze */
export function steigungen(h: readonly number[]): number[] { const s = [0]; for (let i = 1; i < h.length; i++) s.push(h[i] - h[i - 1] - s[i - 1]); return s; }
export const festeStuetzen = (b: AnschnallenBrett): Fest[] => b.fest.map((n) => [n - 1, b.hoehen[n - 1]] as const);
export const geaendert = (b: AnschnallenBrett, h: readonly number[]): number[] => h.flatMap((x, i) => (x === b.hoehen[i] ? [] : [i]));
/** Höhe der Bahn an der Stelle x (0 bis Zahl der Stücke, je Stück 1) */
export function bahnHoehe(h: readonly number[], s: readonly number[], x: number): number { const i = Math.min(h.length - 2, Math.max(0, Math.floor(x))), u = 2 * (x - i); return h[i] + s[i] * u + ((s[i + 1] - s[i]) / 4) * u * u; }

knobelArt("anschnallen", {
  leer: (b) => ({ art: "anschnallen", hoehen: [...b.hoehen] }),
  istStand: (w) => istHoehen(w.hoehen),
  passt: (b, s) => passenHoehen(s.hoehen, b.hoehen.length, 0, b.hoechstens, festeStuetzen(b)),
  fehlt: () => null,
  brettText: (b) => `Bahn über ${b.hoehen.length} Stützen im Abstand 2 mit den Höhen ${b.hoehen.join(", ")}. Steigungen an den Stützen: ${steigungen(b.hoehen).map(zahl).join(", ")}. Erlaubt sind Steigungen von ${zahl(-b.steil)} bis ${b.steil}.${b.fest.length ? ` Fest: Stütze ${b.fest.join(", ")}.` : ""}`,
  standText: (b, s) => geaendert(b, s.hoehen).map((i) => `Stütze ${i + 1}: ${b.hoehen[i]} → ${s.hoehen[i]}`).join(", ") || "leer",
  nachbarn: (b, l) => hoehenDaneben(l.hoehen, 0, b.hoechstens, festeStuetzen(b)).map((hoehen) => ({ art: "anschnallen", hoehen })),
  teile: (s) => s.hoehen.map((h, i) => `${i}: ${h}`),
  maengel: (b) => (b.fest.includes(1) && b.hoehen.every((h) => h >= 0 && h <= b.hoechstens) ? [] : ["Anschnallen: Stütze 1 ist nicht fest oder eine Stütze zu hoch."]),
});

const hoehenVon = (v: Versuch) => (v.stand as AnschnallenStand).hoehen;
/** Nirgends zu steil, am Ende waagerecht */
knobelRegel("anschnallen.sanft", (v) => {
  const b = v.brett as Brett as AnschnallenBrett, s = steigungen(hoehenVon(v)), i = s.findIndex((x) => Math.abs(x) > b.steil);
  if (i >= 0) return { text: `An Stütze ${i + 1} ist die Steigung ${zahl(s[i])}. Erlaubt ist höchstens ${b.steil}, bergauf wie bergab.`, stellen: [[i]] };
  return s.at(-1) === 0 ? null : { text: `Am Ende ist die Steigung ${zahl(s.at(-1)!)}. Dort soll die Bahn waagerecht sein.`, stellen: [[s.length - 1]] };
});
/** So wenige Stützen wie möglich (nach „sanft“, mit weiter: true) */
knobelRegel("anschnallen.wenige", (v) => { const b = v.brett as Brett as AnschnallenBrett, n = geaendert(b, hoehenVon(v)).length; return n <= b.bestes ? null : `Die Bahn ist sanft. Du hast ${n} Stützen geändert, es geht mit weniger.`; });

/** alle sanften Bahnen mit höchstens k geänderten Stützen */
export function sanfteBahnen(b: AnschnallenBrett, k: number): number[][] {
  const out: number[][] = [], h = [...b.hoehen], n = h.length;
  const rec = (i: number, m: number, noch: number) => {
    if (i === n) { if (m === 0) out.push([...h]); return; }
    const alt = b.hoehen[i], frei = noch > 0 && !b.fest.includes(i + 1);
    for (let y = Math.max(0, h[i - 1] + m - b.steil); y <= Math.min(b.hoechstens, h[i - 1] + m + b.steil); y++) if (y === alt || frei) { h[i] = y; rec(i + 1, y - h[i - 1] - m, noch - (y === alt ? 0 : 1)); }
    h[i] = alt;
  };
  rec(1, 0, k);
  return out;
}
