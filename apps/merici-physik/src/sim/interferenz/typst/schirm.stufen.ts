// Stufen der Abbildung „Winkel und Schirm“: Winkel α_k von 2° bis 30° (stark vergrößert, die echten Winkel am Doppelspalt sind kleiner als 1°).
// sin(α) = d/r und tan(α) = d/a unterscheiden sich bei kleinen Winkeln kaum. Die Rechnung steht hier, damit Bild und Widget dieselben Werte nutzen.
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

const RAD = Math.PI / 180;
export const SCHIRM_MIN = 2;
export const SCHIRM_MAX = 30;

/** Unterschied zwischen tan(α) und sin(α), bezogen auf tan(α), in Prozent */
export const kleinwinkelAbweichung = (alphaGrad: number): number => (1 - Math.sin(alphaGrad * RAD) / Math.tan(alphaGrad * RAD)) * 100;

export const stufen: Stufe[] = Array.from({ length: SCHIRM_MAX - SCHIRM_MIN + 1 }, (_, i) => {
  const alpha = SCHIRM_MIN + i;
  return { schluessel: String(alpha), inputs: { alpha: String(alpha) } };
});
