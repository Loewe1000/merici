// Brettart „lenken“: Vier Knöpfe ändern b oder c in f(x) = x² + bx + c. Der Scheitel (−b/2 | c − b²/4) soll Zug für Zug über alle Münzen, kein Dorn
// darf nach einem Zug auf der Parabel liegen. Feld: x von −4 bis 4, y von −6 bis 6.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

/** < und > = b − 2 und b + 2, - und + = c − 1 und c + 1 */
export type Knopf = "<" | ">" | "-" | "+";
export interface LenkenBrett { art: "lenken"; start: [b: number, c: number]; muenzen: Zelle[]; dornen?: Zelle[]; zuege: number }
export interface LenkenStand { art: "lenken"; /** gedrückte Knöpfe der Reihe nach, z. B. "<<+>" */ zuege: string }
declare module "./typen" {
  interface BrettArten { lenken: LenkenBrett }
  interface StandArten { lenken: LenkenStand }
}

export const KNOEPFE: readonly Knopf[] = ["<", ">", "-", "+"];
const UM: Record<Knopf, [number, number]> = { "<": [-2, 0], ">": [2, 0], "-": [0, -1], "+": [0, 1] };
export const nachKnopf = ([b, c]: readonly number[], k: Knopf): [number, number] => [b + UM[k][0], c + UM[k][1]];
export const scheitel = ([b, c]: readonly number[]): Zelle => [-b / 2, c - (b * b) / 4];
/** „(−1 | 4)“ */
export const ortText = (p: readonly number[]): string => `(${formatNumber(p[0])} | ${formatNumber(p[1])})`;
/** „x² − 4x + 9“ */
export function parabelTerm([b, c]: readonly number[]): string {
  const dazu = (n: number, x: string) => (n === 0 ? "" : ` ${n < 0 ? "−" : "+"} ${x && Math.abs(n) === 1 ? "" : formatNumber(Math.abs(n))}${x}`);
  return `x²${dazu(b, "x")}${dazu(c, "")}`;
}
/** Warum diese Lage nicht geht; null = sie geht */
export function lenkEinwand(b: Pick<LenkenBrett, "dornen">, lage: readonly number[]): string | null {
  const s = scheitel(lage);
  if (Math.abs(s[0]) > 4 || Math.abs(s[1]) > 6) return `Dann wäre der Scheitel bei ${ortText(s)}. Das ist außerhalb des Bildes.`;
  const dorn = b.dornen?.find(([u, v]) => u * u + lage[0] * u + lage[1] === v);
  return dorn ? `Der Dorn ${ortText(dorn)} läge dann auf der Parabel. Dieser Zug geht nicht.` : null;
}
/** Start und die Lage [b, c] nach jedem Zug; null = ein Zug ging nicht */
export function lenkWeg(b: LenkenBrett, zuege: string): [number, number][] | null {
  const weg: [number, number][] = [b.start];
  for (const k of zuege) { const neu = nachKnopf(weg.at(-1)!, k as Knopf); if (lenkEinwand(b, neu)) return null; weg.push(neu); }
  return weg;
}
/** je Münze: nach welchem Zug der Scheitel zum ersten Mal darauf lag; −1 = noch nicht */
export const muenzenZug = (b: LenkenBrett, weg: readonly (readonly number[])[]): number[] => b.muenzen.map(([u, v]) => weg.findIndex((l) => { const s = scheitel(l); return s[0] === u && s[1] === v; }));
const offen = (b: LenkenBrett, s: LenkenStand): number => muenzenZug(b, lenkWeg(b, s.zuege) ?? []).filter((z) => z < 0).length;
const FEHLT = ["", "eine Münze fehlt", "zwei Münzen fehlen", "drei Münzen fehlen", "vier Münzen fehlen"];

knobelArt("lenken", {
  leer: () => ({ art: "lenken", zuege: "" }),
  istStand: (w) => typeof w.zuege === "string" && /^[<>+-]{0,24}$/.test(w.zuege),
  passt: (b, s) => s.zuege.length <= b.zuege && lenkWeg(b, s.zuege) !== null,
  fehlt: (b, s) => {
    const n = offen(b, s), noch = b.zuege - s.zuege.length;
    if (!n || !noch) return null;
    return `${FEHLT[n][0].toUpperCase()}${FEHLT[n].slice(1)} noch. Du hast noch ${noch === 1 ? "einen Zug" : `${noch} Züge`}.`;
  },
  brettText: (b) => `Parabel f(x) = ${parabelTerm(b.start)} mit Scheitel ${ortText(scheitel(b.start))} in einem Achsenkreuz mit x von −4 bis 4 und y von −6 bis 6. Knöpfe: b − 2, b + 2, c − 1, c + 1. Münzen: ${b.muenzen.map(ortText).join(", ")}.${b.dornen ? ` Dornen: ${b.dornen.map(ortText).join(", ")}.` : ""} Höchstens ${b.zuege} Züge.`,
  standText: (_, s) => [...s.zuege].map((k) => `${UM[k as Knopf][0] ? "b" : "c"} ${k === "<" || k === "-" ? "−" : "+"} ${UM[k as Knopf][0] ? 2 : 1}`).join(", ") || "leer",
  // früher aufhören und die übrigen Züge hin und her fahren
  nachbarn: (b, l) => Array.from({ length: l.zuege.length }, (_, i) => l.zuege.slice(0, l.zuege.length - 1 - i)).flatMap((anfang) => (["+-", "-+", "<>", "><"].map((paar) => ({ ...l, zuege: anfang + paar.repeat(13).slice(0, b.zuege - anfang.length) })))).filter((s) => lenkWeg(b, s.zuege) !== null),
  teile: (s) => [...s.zuege].map((k, i) => `${s.zuege.slice(0, i)}${k}`),
});

/** Alle Münzen eingesammelt */
knobelRegel("lenken.muenzen", (v: Versuch) => {
  const b = v.brett as Brett as LenkenBrett, s = v.stand as LenkenStand, n = offen(b, s);
  return n ? `${s.zuege.length} Züge sind verbraucht, ${FEHLT[n]} noch.` : null;
});
