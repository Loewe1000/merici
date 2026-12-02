// Stufen für thomson.typ: drei Spulen (7,5 mH, 30 mH, 60 mH mit Eisenkern) und sechs Kapazitäten, T nach Thomson (gerundete Gerätedaten)
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const SPULEN_MH = [7.5, 30, 60] as const;
export const KAPAZITAETEN_UF = [1, 2, 3, 4, 6, 8] as const;
export const VERGLEICH = { l: 0, c: 1 };

const T_MS = (lMh: number, cUf: number): number => 2 * Math.PI * Math.sqrt(lMh * 1e-3 * cUf * 1e-6) * 1000;
const de = (v: number, n: number) => v.toFixed(n).replace(".", ",");

export const stufen: Stufe[] = SPULEN_MH.flatMap((l, li) => KAPAZITAETEN_UF.map((c) => ({
  schluessel: `${li}-${c}`,
  inputs: {
    T: T_MS(l, c).toFixed(4), T0: T_MS(SPULEN_MH[0], 2).toFixed(4), Ttext: de(T_MS(l, c), 2), Ltext: de(l, l % 1 ? 1 : 0), Ctext: String(c),
  },
})));
