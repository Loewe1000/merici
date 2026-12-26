// Zeilen und Spalten eines gefärbten Feldes: Summen, Anteile und die losen Schilder, die sich an passende Reihen hängen.
import { istFrei } from "./brett";
import { zahlAus } from "./rechnen";
import type { FaerbenBrett } from "./typen";
import { istGefaerbt } from "./zellen";

export interface Reihe { art: "zeile" | "spalte"; /** ab 0 */ nr: number; /** Nummern der Kästchen, zeilenweise */ felder: number[] }

/** erst alle Zeilen von oben, dann alle Spalten von links */
export function reihenVon(brett: FaerbenBrett): Reihe[] {
  const { spalten, zeilen } = brett, da = (i: number) => !istFrei(brett, i % spalten, Math.floor(i / spalten));
  return [
    ...Array.from({ length: zeilen }, (_, y): Reihe => ({ art: "zeile", nr: y, felder: Array.from({ length: spalten }, (_, x) => y * spalten + x).filter(da) })),
    ...Array.from({ length: spalten }, (_, x): Reihe => ({ art: "spalte", nr: x, felder: Array.from({ length: zeilen }, (_, y) => y * spalten + x).filter(da) })),
  ];
}
export const reihenName = (reihe: Reihe): string => `${reihe.art === "zeile" ? "Zeile" : "Spalte"} ${reihe.nr + 1}`;

const trifft = (farbe: number, gesucht?: number) => istGefaerbt(farbe) && (gesucht === undefined || farbe === gesucht);
export const reihenAnzahl = (farben: readonly number[], reihe: Reihe, farbe?: number): number => reihe.felder.filter((i) => trifft(farben[i], farbe)).length;
/** Summe der Zahlen auf den gefärbten Kästchen */
export const reihenSumme = (brett: FaerbenBrett, farben: readonly number[], reihe: Reihe, farbe?: number): number =>
  reihe.felder.reduce((s, i) => s + (trifft(farben[i], farbe) ? zahlAus(brett.texte?.[i] ?? "") ?? 0 : 0), 0);

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
/** gekürzter Bruch als Text: „1/3“, „ganz“, „nichts“ */
export const anteilText = (teil: number, von: number): string => { if (teil === 0) return "nichts"; if (teil === von) return "ganz"; const t = ggt(teil, von); return `${teil / t}/${von / t}`; };
export const reihenAnteil = (farben: readonly number[], reihe: Reihe): string => anteilText(reihenAnzahl(farben, reihe), reihe.felder.length);

export interface SchilderStand {
  /** hängt an dieser Reihe ein Schild? Reihenfolge wie reihenVon */
  reihen: boolean[];
  haufen: { name: "Zeilen" | "Spalten" | null; schilder: { text: string; haengt: boolean }[] }[];
  haengen: number;
  alle: number;
}

/** Jedes Schild hängt an höchstens einer Reihe mit seinem Anteil; gleiche Schilder sind austauschbar, darum genügt es, der Reihe nach zu verteilen. */
export function schilderStand(brett: FaerbenBrett, farben: readonly number[]): SchilderStand {
  const s = brett.schilder;
  const haufen: SchilderStand["haufen"] = !s ? [] : ("alle" in s ? [{ name: null, texte: s.alle }] : [{ name: "Zeilen" as const, texte: s.zeilen }, { name: "Spalten" as const, texte: s.spalten }])
    .map((h) => ({ name: h.name, schilder: h.texte.map((text) => ({ text, haengt: false })) }));
  const reihen = reihenVon(brett).map((reihe) => {
    const anteil = reihenAnteil(farben, reihe), aus = haufen[haufen.length === 2 && reihe.art === "spalte" ? 1 : 0];
    const schild = aus?.schilder.find((q) => !q.haengt && q.text === anteil);
    if (schild) schild.haengt = true;
    return !!schild;
  });
  return { reihen, haufen, haengen: reihen.filter(Boolean).length, alle: haufen.reduce((n, h) => n + h.schilder.length, 0) };
}

/** Kästchen als kleines Bild im Text eines Tipps: [1, 0, 0, 1] → „■ □ □ ■“ */
export const reiheBild = (farben: readonly number[]): string => farben.map((f) => (istGefaerbt(f) ? "■" : "□")).join("\u202f");

/** ein Schild zum Vorlesen */
export const haengtText = (schild: { text: string; haengt: boolean }): string => `${schild.text}${schild.haengt ? ", hängt schon" : ""}`;
