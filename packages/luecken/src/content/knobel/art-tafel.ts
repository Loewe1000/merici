// Brettart „tafel“: fortlaufende Zahlen Zeile für Zeile, die man in Rechtecke zerlegt. Verglichen werden die zwei Eckprodukte jedes Rechtecks.
// Rechteck = [Spalte, Zeile, Breite, Höhe] ab 0, Zeile 0 liegt OBEN.
import { knobelArt } from "./arten";
import { ueberlappt, type Rechteck } from "./art-rechtecke";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface TafelBrett {
  art: "tafel"; spalten: number; zeilen: number;
  /** Schilder auf Feldern: in jedem Rechteck genau eins, darauf sein Unterschied */
  schilder?: [spalte: number, zeile: number, wert: number][];
  /** Schilder neben der Tafel: genau diese Unterschiede kommen vor */
  soll?: number[];
  /** diese Felder bleiben frei */
  grau?: Zelle[];
}
export interface TafelStand { art: "tafel"; rechtecke: Rechteck[] }
declare module "./typen" {
  interface BrettArten { tafel: TafelBrett }
  interface StandArten { tafel: TafelStand }
}

/** Zahl im Feld */
export const zahlIn = (b: Pick<TafelBrett, "spalten">, x: number, y: number): number => y * b.spalten + x + 1;
/** Ecken [oben links, oben rechts, unten links, unten rechts] */
export const eckzahlen = (b: Pick<TafelBrett, "spalten">, [x, y, w, h]: Rechteck): [number, number, number, number] => [zahlIn(b, x, y), zahlIn(b, x + w - 1, y), zahlIn(b, x, y + h - 1), zahlIn(b, x + w - 1, y + h - 1)];
export const eckUnterschied = (b: Pick<TafelBrett, "spalten">, r: Rechteck): number => { const [ol, or, ul, ur] = eckzahlen(b, r); return or * ul - ol * ur; };
export const liegtIn = ([x, y, w, h]: Rechteck, [u, v]: readonly number[]): boolean => u >= x && u < x + w && v >= y && v < y + h;
/** Warum darf dieses Rechteck nicht hierhin? null = es darf. ohne = Nummer, die nicht zählt (beim Verschieben) */
export function tafelHindernis(b: TafelBrett, liste: readonly Rechteck[], r: Rechteck, ohne = -1): string | null {
  if (r[2] < 2 || r[3] < 2) return "Ein Rechteck braucht vier verschiedene Ecken.";
  if (r[0] < 0 || r[1] < 0 || r[0] + r[2] > b.spalten || r[1] + r[3] > b.zeilen) return "Das Rechteck ragt über die Tafel hinaus.";
  if (b.grau?.some((g) => liegtIn(r, g))) return "Die grauen Felder bleiben frei.";
  return liste.some((q, i) => i !== ohne && ueberlappt(q, r)) ? "Dort liegt schon ein Rechteck." : null;
}
export const freieFelder = (b: TafelBrett, s: TafelStand): number => b.spalten * b.zeilen - (b.grau?.length ?? 0) - s.rechtecke.reduce((n, [, , w, h]) => n + w * h, 0);

const ganz = (n: unknown): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 20;
const orte = (liste: readonly (readonly number[])[]) => liste.map(([x, y]) => `Spalte ${x + 1}, Zeile ${y + 1}`).join("; ");

knobelArt("tafel", {
  leer: () => ({ art: "tafel", rechtecke: [] }),
  istStand: (w) => Array.isArray(w.rechtecke) && w.rechtecke.length <= 40 && w.rechtecke.every((r) => Array.isArray(r) && r.length === 4 && r.every(ganz)),
  passt: (b, s) => s.rechtecke.every((r, i) => tafelHindernis(b, s.rechtecke.slice(0, i), r) === null),
  fehlt: (b, s) => { const frei = freieFelder(b, s); return frei === 0 ? null : frei === 1 ? "1 Feld der Tafel ist noch frei." : `${frei} Felder der Tafel sind noch frei.`; },
  brettText: (b) => `Tafel mit den Zahlen 1 bis ${b.spalten * b.zeilen}, ${b.spalten} in jeder Zeile, ${b.zeilen} Zeilen.${b.schilder ? ` Schilder: ${b.schilder.map(([x, y, w]) => `${w} auf der ${zahlIn(b, x, y)}`).join(", ")}.` : ""}${b.soll ? ` Verlangte Unterschiede: ${b.soll.join(", ")}.` : ""}${b.grau?.length ? ` Graue Felder: ${orte(b.grau)}.` : ""}`,
  standText: (b, s) => s.rechtecke.map((r) => `${r[2]} breit und ${r[3]} hoch ab der ${zahlIn(b, r[0], r[1])} (Unterschied ${eckUnterschied(b, r)})`).join("; ") || "leer",
  // ein Rechteck in zwei teilen: die Tafel bleibt voll
  nachbarn: (_, l) => l.rechtecke.flatMap(([x, y, w, h], i) => {
    const teile: Rechteck[] | null = w >= 4 ? [[x, y, 2, h], [x + 2, y, w - 2, h]] : h >= 4 ? [[x, y, w, 2], [x, y + 2, w, h - 2]] : null, rest = l.rechtecke.filter((_, j) => j !== i);
    return [{ art: "tafel" as const, rechtecke: teile ? [...rest, ...teile] : rest }];
  }),
  teile: (s) => s.rechtecke.map(String),
  maengel: (b) => (b.schilder?.some(([x, y]) => x >= b.spalten || y >= b.zeilen) ? ["Tafel: Ein Schild liegt daneben."] : []),
});

/** Unterschied des ersten Rechtecks (für „überall dieselbe Zahl“) */
knobelMessung("tafel.unterschied", (v) => { const r = (v.stand as TafelStand).rechtecke[0]; return r ? eckUnterschied(v.brett as Brett as TafelBrett, r) : null; });
/** Schilder darin, Schilder daneben oder überall dieselbe Zahl, je nach Brett */
knobelRegel("tafel.passt", (v) => {
  const b = v.brett as Brett as TafelBrett, liste = (v.stand as TafelStand).rechtecke, unterschied = (r: Rechteck) => eckUnterschied(b, r);
  if (b.schilder) {
    for (const r of liste) { const n = b.schilder.filter((s) => liegtIn(r, s)).length; if (n !== 1) return { text: n ? `In einem Rechteck liegen ${n} Schilder, gesucht ist genau eins.` : "In einem Rechteck liegt kein Schild, gesucht ist genau eins.", stellen: [r] }; }
    for (const r of liste) { const soll = b.schilder.find((s) => liegtIn(r, s))![2]; if (soll !== unterschied(r)) return { text: `Ein Rechteck hat den Unterschied ${unterschied(r)}, auf seinem Schild steht ${soll}.`, stellen: [r] }; }
    return null;
  }
  if (b.soll) {
    const fremd = liste.find((r) => !b.soll!.includes(unterschied(r)));
    if (fremd) return { text: `Ein Rechteck hat den Unterschied ${unterschied(fremd)}. Diese Zahl ist nicht dabei.`, stellen: [fremd] };
    const zahl = (w: number) => ({ ist: liste.filter((r) => unterschied(r) === w).length, soll: b.soll!.filter((x) => x === w).length });
    const oft = b.soll.find((w) => zahl(w).ist > zahl(w).soll);
    if (oft !== undefined) return { text: `Die ${oft} kommt ${zahl(oft).ist}-mal vor, gesucht ist sie nur ${zahl(oft).soll}-mal.`, stellen: liste.filter((r) => unterschied(r) === oft) };
    const fehlt = b.soll.find((w) => zahl(w).ist < zahl(w).soll);
    return fehlt === undefined ? null : `Ein Rechteck mit ${fehlt} fehlt noch.`;
  }
  const [a] = liste, anders = liste.find((r) => unterschied(r) !== unterschied(a));
  return anders ? { text: `Ein Rechteck hat den Unterschied ${unterschied(a)}, ein anderes ${unterschied(anders)}. Es soll überall dieselbe Zahl sein.`, stellen: [a, anders] } : null;
});
