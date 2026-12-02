// Stufen für lenz.typ: Richtung des äußeren Feldes (hinein oder heraus) und Änderung des Feldbetrags k von −3 (schnell schwächer) bis 3 (schnell stärker), 0 = konstant.
// Schlüssel: „ein“ oder „aus“ mit k + 3 dahinter („ein0“ … „aus6“), 14 Stufen. Die Regel steht hier einmal, Bild und Widget lesen sie.
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export type LenzFeld = "ein" | "aus";
export const LENZ_K_MIN = -3;
export const LENZ_K_MAX = 3;
export const lenzSchluessel = (feld: LenzFeld, k: number): string => `${feld}${k + 3}`;

/** Lenzsche Regel: wird das Feld stärker, zeigt das Gegenfeld entgegengesetzt, wird es schwächer, in dieselbe Richtung. Strom: Gegenfeld heraus = gegen den Uhrzeigersinn */
export function lenzRegel(feld: LenzFeld, k: number): { gegenfeld: "hinein" | "heraus" | "keins"; strom: "gegenUhr" | "uhr" | "keiner" } {
  if (k === 0) return { gegenfeld: "keins", strom: "keiner" };
  const feldHinein = feld === "ein";
  const gegenHinein = k > 0 ? !feldHinein : feldHinein;
  return { gegenfeld: gegenHinein ? "hinein" : "heraus", strom: gegenHinein ? "uhr" : "gegenUhr" };
}

export const stufen: Stufe[] = (["ein", "aus"] as const).flatMap((feld) =>
  Array.from({ length: LENZ_K_MAX - LENZ_K_MIN + 1 }, (_, i) => {
    const k = LENZ_K_MIN + i;
    return { schluessel: lenzSchluessel(feld, k), inputs: { feld, k } };
  }));
