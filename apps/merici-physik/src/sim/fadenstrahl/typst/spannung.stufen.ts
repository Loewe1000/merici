// Stufen für spannung.typ: Beschleunigungsspannung 25 bis 300 V in Schritten von 25 V bei festem Spulenstrom 1,5 A.
import { helmholtzB, radiusTheorie } from "../physik";
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const SPANNUNG_I = 1.5;
export const SPANNUNG_U = Array.from({ length: 12 }, (_, i) => 25 * (i + 1));
export const stufen: Stufe[] = SPANNUNG_U.map((U) => {
  const rcm = radiusTheorie(U, helmholtzB(SPANNUNG_I)) * 100;
  return { schluessel: String(U), inputs: { U: String(U), rtext: rcm.toFixed(1).replace(".", ","), r2text: (rcm * rcm).toFixed(1).replace(".", ",") } };
});
