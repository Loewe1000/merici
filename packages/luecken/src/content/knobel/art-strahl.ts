// Brettart „strahl“: Eine Lampe schickt Licht über drehbare Spiegel. Alles liegt auf Gitterpunkten, das Licht läuft waagerecht, senkrecht oder
// diagonal. Richtung k = 0 bis 7 (mal 45° gegen den Uhrzeiger, 0 = nach rechts), Spiegel o = 0 bis 7 (mal 22,5°, 0 = waagerecht). Nach dem
// Spiegel gilt k′ = o − k (mod 8). Steht der Spiegel genau in Strahlrichtung (o = 2k), läuft das Licht an ihm entlang.
import { knobelArt } from "./arten";
import type { Punkt } from "./ebene";
import { knobelRegel } from "./regeln";

type P = [x: number, y: number];
export interface StrahlBrett { art: "strahl"; spalten: number; zeilen: number; lampe: P; richtung: number; ziel: P; /** in der Reihenfolge ihrer Nummern */ spiegel: P[]; saeulen: P[] }
export interface StrahlStand { art: "strahl"; stellungen: number[] }
declare module "./typen" {
  interface BrettArten { strahl: StrahlBrett }
  interface StandArten { strahl: StrahlStand }
}
export const SCHRITTE: readonly P[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
export interface Lauf { /** Knicke von der Lampe bis zum Ende, am Rand ein halbes Kästchen weiter */ weg: Punkt[]; ende: "ziel" | "saeule" | "lampe" | "rand" | "kreis"; /** getroffene Spiegel der Reihe nach */ folge: number[] }
const da = (l: readonly P[], x: number, y: number) => l.findIndex((p) => p[0] === x && p[1] === y);
/** Das Licht laufen lassen; bis = nur so viele Spiegel weit */
export function leuchte(b: StrahlBrett, stellungen: readonly number[], bis = Infinity): Lauf {
  let [x, y] = b.lampe, k = b.richtung;
  const weg: Punkt[] = [[x, y]], folge: number[] = [];
  for (let stueck = 0; stueck < 64;) {
    x += SCHRITTE[k][0]; y += SCHRITTE[k][1];
    if (x < 0 || y < 0 || x >= b.spalten || y >= b.zeilen) return { weg: [...weg, [x - SCHRITTE[k][0] / 2, y - SCHRITTE[k][1] / 2]], ende: "rand", folge };
    if (x === b.ziel[0] && y === b.ziel[1]) return { weg: [...weg, [x, y]], ende: "ziel", folge };
    if (x === b.lampe[0] && y === b.lampe[1]) return { weg: [...weg, [x, y]], ende: "lampe", folge };
    if (da(b.saeulen, x, y) >= 0) return { weg: [...weg, [x, y]], ende: "saeule", folge };
    const i = da(b.spiegel, x, y);
    if (i < 0) continue;
    if (folge.length + 1 > bis) return { weg: [...weg, [x, y]], ende: "kreis", folge };
    if (stellungen[i] === (2 * k) % 8) continue;
    k = (stellungen[i] - k + 8) % 8;
    folge.push(i); weg.push([x, y]); stueck++;
  }
  return { weg, ende: "kreis", folge };
}
/** Stück bis zum ersten Spiegel: hängt von keiner Stellung ab */
export const erstesStueck = (b: StrahlBrett): Punkt[] => leuchte(b, b.spiegel.map(() => 0), 0).weg;

const ort = ([x, y]: Punkt) => `(${x}|${y})`;
const RICHTUNG = ["rechts", "rechts oben", "oben", "links oben", "links", "links unten", "unten", "rechts unten"];
export const richtungsWort = (k: number): string => `nach ${RICHTUNG[k]}`;
const grad = (o: number) => `${String(o * 22.5).replace(".", ",")}°`;
knobelArt("strahl", {
  leer: (b) => ({ art: "strahl", stellungen: b.spiegel.map(() => 0) }),
  istStand: (w) => Array.isArray(w.stellungen) && w.stellungen.length <= 9 && w.stellungen.every((o) => Number.isInteger(o) && o >= 0 && o < 8),
  passt: (b, s) => s.stellungen.length === b.spiegel.length,
  fehlt: (_, s) => (s.stellungen.some(Boolean) ? null : "Drehe zuerst einen Spiegel."),
  brettText: (b) => `Gitter mit ${b.spalten} mal ${b.zeilen} Punkten. Lampe bei ${ort(b.lampe)}, leuchtet ${richtungsWort(b.richtung)}. Ziel bei ${ort(b.ziel)}. Spiegel ${b.spiegel.map((p, i) => `${i + 1} bei ${ort(p)}`).join(", ")}.${b.saeulen.length ? ` Säulen bei ${b.saeulen.map(ort).join(", ")}.` : ""}`,
  standText: (_, s) => s.stellungen.map((o, i) => `Spiegel ${i + 1}: ${grad(o)}`).join(", "),
  nachbarn: (_, l) => l.stellungen.flatMap((o, i) => [1, 7].map((um) => ({ ...l, stellungen: l.stellungen.map((q, k) => (k === i ? (o + um) % 8 : q)) }))),
  teile: (s) => s.stellungen.map((o, i) => `${i}:${o}`),
});
/** Das Licht kommt über alle Spiegel ins Ziel */
knobelRegel("strahl.ziel", (v) => {
  const b = v.brett as StrahlBrett, l = leuchte(b, (v.stand as StrahlStand).stellungen), offen = b.spiegel.flatMap((_, i) => (l.folge.includes(i) ? [] : [i + 1]));
  if (l.ende !== "ziel") return { rand: "Das Licht endet am Rand.", saeule: "Das Licht endet an einer Säule.", lampe: "Das Licht läuft zurück in die Lampe.", kreis: "Das Licht läuft im Kreis." }[l.ende];
  return offen.length ? `Das Licht ist im Ziel. ${offen.length === 1 ? `Spiegel ${offen[0]} wurde` : `Die Spiegel ${offen.slice(0, -1).join(", ")} und ${offen.at(-1)} wurden`} nicht getroffen.` : null;
});
