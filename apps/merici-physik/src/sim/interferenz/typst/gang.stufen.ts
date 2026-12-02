// Stufen der Abbildung „Gangunterschied am Doppelspalt“: Winkel α von 0° bis 50°. Schematisch ist der Spaltabstand g = 3 · λ
// (in Wirklichkeit tausendmal so groß); der Gangunterschied ist Δs = g · sin(α), also Δs/λ = 3 · sin(α).
// Die Rechnung steht hier, damit Bild und Widget dieselben Werte nutzen.
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

const RAD = Math.PI / 180;
export const GANG_MIN = 0;
export const GANG_MAX = 50;
/** Spaltabstand in Vielfachen der Wellenlänge (nur im Bild) */
export const GANG_G_IN_LAMBDA = 3;
/** Abstand zum nächsten ganzen oder halben Vielfachen von λ, bis zu dem das Bild „Maximum“ oder „Minimum“ sagt */
export const GANG_TOLERANZ = 0.035;

/** Gangunterschied in Vielfachen von λ */
export const gangInLambda = (alphaGrad: number): number => GANG_G_IN_LAMBDA * Math.sin(alphaGrad * RAD);

export type GangModus = "verstaerkt" | "aus" | "teil";

/** Ordnung k des Maximums (0, 1, 2, …), wenn der Gangunterschied bis auf die Toleranz ein ganzes Vielfaches von λ ist, sonst −1 */
export const maximumOrdnung = (dsl: number): number => {
  const k = Math.round(dsl);
  return Math.abs(dsl - k) <= GANG_TOLERANZ ? k : -1;
};

/** Ordnung k des Minimums (Δs = (k + ½) · λ; k = 0 ist das erste Minimum neben der Mitte), sonst −1 */
export const minimumOrdnung = (dsl: number): number => {
  const k = Math.round(dsl - 0.5);
  return k >= 0 && Math.abs(dsl - (k + 0.5)) <= GANG_TOLERANZ ? k : -1;
};

export const gangModus = (dsl: number): GangModus => (maximumOrdnung(dsl) >= 0 ? "verstaerkt" : minimumOrdnung(dsl) >= 0 ? "aus" : "teil");

export const stufen: Stufe[] = Array.from({ length: GANG_MAX - GANG_MIN + 1 }, (_, i) => {
  const alpha = GANG_MIN + i;
  const dsl = gangInLambda(alpha);
  return { schluessel: String(alpha), inputs: { alpha: String(alpha), dsl: dsl.toFixed(4), modus: gangModus(dsl), dsltext: dsl.toFixed(2).replace(".", ",") } };
});
