// Stufen der Abbildung „Zeiger am Doppelspalt“: Gangunterschied Δs/λ von 0 bis 2 in Schritten von 0,1.
// Der zweite Zeiger ist um den Phasenwinkel φ = 360° · Δs/λ gedreht, die Intensität folgt I/I_max = cos²(π · Δs/λ) (sehr schmale Spalte).
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const ZEIGER_MAX_ZEHNTEL = 20;

/** Intensität bezogen auf das Maximum bei zwei sehr schmalen Spalten: cos²(π · Δs/λ) */
export const zeigerIntensitaet = (dsl: number): number => Math.cos(Math.PI * dsl) ** 2;
/** Betrag der Summe der beiden Zeiger, bezogen auf die Länge der Summe im Maximum (0 bis 1) */
export const zeigerSumme = (dsl: number): number => Math.abs(Math.cos(Math.PI * dsl));
export const phasenwinkelGrad = (dsl: number): number => Math.round(360 * dsl);

export const stufen: Stufe[] = Array.from({ length: ZEIGER_MAX_ZEHNTEL + 1 }, (_, i) => {
  const dsl = i / 10;
  return { schluessel: String(i), inputs: { dsl: dsl.toFixed(1), dsltext: dsl.toFixed(1).replace(".", ","), grad: String(Math.round(360 * dsl)) } };
});
