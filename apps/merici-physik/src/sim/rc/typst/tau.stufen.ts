// Stufen für tau.typ: Widerstand 10 bis 40 kΩ und Kapazität 50 bis 200 µF in Schritten von 10 kΩ und 50 µF (16 Stufen), Quelle 6 V. Schlüssel „R-C“ (kΩ, µF).
import { normalisiere, strom0, tau } from "../physik";
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const TAU_R = [10, 20, 30, 40];
export const TAU_C = [50, 100, 150, 200];

export const stufen: Stufe[] = TAU_R.flatMap((r) => TAU_C.map((c): Stufe => {
  const z = normalisiere({ R: r * 1e3, C: c * 1e-6, U0: 6, entladen: false });
  return { schluessel: `${r}-${c}`, inputs: { tau: String(tau(z)), i0: String(strom0(z) * 1e6), tautext: tau(z).toFixed(1).replace(".", ",") } };
}));
