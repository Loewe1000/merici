// Stufen der Bragg-Abbildung: Winkel θ von 4° bis 50°. Schematische Wellenlänge: Die erste Verstärkung liegt bei 22°
// (λ = 2·d·sin(22°)), die zweite bei etwa 48,5°. Die Rechnung steht hier, damit Bild und Widget dieselben Werte nutzen.
const RAD = Math.PI / 180;
export const BRAGG_THETA_VERSTAERKT = 22;
export const BRAGG_MIN = 4;
export const BRAGG_MAX = 50;
/** Verstärkung, wenn der Gangunterschied bis auf diese Toleranz ein ganzes Vielfaches (n ≥ 1) von λ ist (trifft 22°, 48°, 49°) */
export const BRAGG_TOLERANZ = 0.03;

/** Gangunterschied in Vielfachen von λ: Δs/λ = 2·d·sin(θ) / (2·d·sin(22°)) */
export const gangunterschiedInLambda = (thetaGrad: number): number => Math.sin(thetaGrad * RAD) / Math.sin(BRAGG_THETA_VERSTAERKT * RAD);

/** Nächste ganze Zahl n ≥ 1, falls der Gangunterschied nahe genug dran ist, sonst 0 */
export const verstaerkungOrdnung = (dsl: number): number => {
  const n = Math.round(dsl);
  return n >= 1 && Math.abs(dsl - n) <= BRAGG_TOLERANZ ? n : 0;
};

export type BraggModus = "verstaerkt" | "aus" | "teil";

/** Zustand der Summenwelle: Verstärkung, fast vollständige Auslöschung (Δs/λ mod 1 zwischen 0,4 und 0,6) oder teilweise */
export const braggModus = (dsl: number): BraggModus => {
  if (verstaerkungOrdnung(dsl) > 0) return "verstaerkt";
  const rest = dsl - Math.floor(dsl);
  return rest >= 0.4 && rest <= 0.6 ? "aus" : "teil";
};

export const stufen = Array.from({ length: BRAGG_MAX - BRAGG_MIN + 1 }, (_, i) => {
  const theta = BRAGG_MIN + i;
  const dsl = gangunterschiedInLambda(theta);
  return {
    schluessel: String(theta),
    inputs: { theta: String(theta), dsl: dsl.toFixed(4), modus: braggModus(dsl), dsltext: dsl.toFixed(2).replace(".", ",") },
  };
});
