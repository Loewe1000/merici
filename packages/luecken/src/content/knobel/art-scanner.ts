// Brettart „scanner“: Kugeln in einem Koffer, Strahlen zählen sie entlang der Zeilen, Spalten und Schrägen. Die roten Fächer sollen leer werden, ohne dass eine
// Zählung sich ändert. Antippen legt eine Kugel in ein Fach oder nimmt sie heraus.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export interface ScannerBrett {
  art: "scanner"; spalten: number;
  /** Fächer zeilenweise, 1 = Kugel */
  kugeln: number[];
  /** Nummern der Fächer, die leer werden sollen */
  rot: number[];
  /** z = Zeilen, s = Spalten, d = schräg nach rechts unten, e = schräg nach rechts oben */
  richtungen: string;
}
export interface ScannerStand { art: "scanner"; kugeln: number[] }
declare module "./typen" {
  interface BrettArten { scanner: ScannerBrett }
  interface StandArten { scanner: ScannerStand }
}

export interface Strahl { r: string; /** Fächer der Reihe nach, von oben bzw. links */ faecher: number[] }
export function strahlen(b: Pick<ScannerBrett, "spalten" | "kugeln" | "richtungen">): Strahl[] {
  return [...b.richtungen].flatMap((r) => {
    const linien = new Map<number, number[]>();
    b.kugeln.forEach((_, i) => { const x = i % b.spalten, y = Math.floor(i / b.spalten), k = r === "z" ? y : r === "s" ? x : r === "d" ? x - y : x + y; linien.set(k, [...(linien.get(k) ?? []), i]); });
    return [...linien].sort((p, q) => p[0] - q[0]).map(([, faecher]) => ({ r, faecher }));
  });
}
const summe = (kugeln: readonly number[], faecher: readonly number[]) => faecher.reduce((s, i) => s + kugeln[i], 0);
export const zaehlung = (b: ScannerBrett, s: Strahl): number => summe(b.kugeln, s.faecher);
/** Strahl für Strahl: so viele Kugeln mehr oder weniger als vorher */
export const stoerung = (b: ScannerBrett, s: ScannerStand): number[] => strahlen(b).map((q) => summe(s.kugeln, q.faecher) - summe(b.kugeln, q.faecher));
export const geaendert = (b: ScannerBrett, s: ScannerStand): number => s.kugeln.filter((k, i) => k !== b.kugeln[i]).length;
export const fachText = (b: Pick<ScannerBrett, "spalten">, i: number): string => `Zeile ${Math.floor(i / b.spalten) + 1}, Spalte ${(i % b.spalten) + 1}`;
const zeilen = (b: ScannerBrett, kugeln: readonly number[]) => Array.from({ length: kugeln.length / b.spalten }, (_, y) => kugeln.slice(y * b.spalten, (y + 1) * b.spalten).join("")).join(" ");
const RICHTUNG: Record<string, string> = { z: "Zeilen", s: "Spalten", d: "schräg nach rechts unten", e: "schräg nach rechts oben" };

knobelArt("scanner", {
  leer: (b) => ({ art: "scanner", kugeln: b.kugeln }),
  istStand: (w) => Array.isArray(w.kugeln) && w.kugeln.length <= 64 && w.kugeln.every((k) => k === 0 || k === 1),
  passt: (b, s) => s.kugeln.length === b.kugeln.length,
  fehlt: (b, s) => (geaendert(b, s) ? null : "Räum erst eine Kugel um."),
  brettText: (b) => `Koffer zeilenweise (1 = Kugel): ${zeilen(b, b.kugeln)}. Rot: ${b.rot.map((i) => fachText(b, i)).join("; ")}. Strahlen: ${[...b.richtungen].map((r) => RICHTUNG[r]).join(", ")}.`,
  standText: (b, s) => zeilen(b, s.kugeln),
  nachbarn: (_, l) => l.kugeln.map((__, i) => ({ art: "scanner" as const, kugeln: l.kugeln.map((k, j) => (j === i ? 1 - k : k)) })),
  teile: (s) => s.kugeln.map((k, i) => `${i}:${k}`),
});

/** Die roten Fächer sind leer */
knobelRegel("scanner.rot", (v) => {
  const b = v.brett as Brett as ScannerBrett, s = v.stand as ScannerStand;
  return b.rot.every((i) => !s.kugeln[i]) ? null : b.rot.length > 1 ? "In einem roten Fach liegt noch eine Kugel. Beide sollen leer sein." : "Im roten Fach liegt noch eine Kugel. Es soll leer sein.";
});
/** Kein Strahl zählt etwas anderes */
knobelRegel("scanner.still", (v) => {
  const n = stoerung(v.brett as Brett as ScannerBrett, v.stand as ScannerStand).filter((d) => d !== 0).length;
  return n ? `${n === 1 ? "1 Strahl zählt" : `${n} Strahlen zählen`} etwas anderes als vorher. Keiner soll etwas merken.` : null;
});
