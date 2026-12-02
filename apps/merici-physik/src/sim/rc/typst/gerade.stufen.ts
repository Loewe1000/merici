// Stufen für gerade.typ: Widerstand 10 bis 40 kΩ in Schritten von 5 kΩ bei C = 100 µF (7 Stufen), Quelle 6 V; Entladen, Messzeiten 0 bis 6 s.
// dln = Änderung von ln(I) auf 3 s Zeitunterschied, also −3 s / τ.
import { normalisiere, strom0, tau } from "../physik";
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const GERADE_R = [10, 15, 20, 25, 30, 35, 40];

export const stufen: Stufe[] = GERADE_R.map((r): Stufe => {
  const z = normalisiere({ R: r * 1e3, C: 1e-4, U0: 6, entladen: true });
  return { schluessel: String(r), inputs: { tau: String(tau(z)), i0: String(strom0(z) * 1e6), dln: (-3 / tau(z)).toFixed(2).replace(".", ",").replace("-", "−") } };
});
