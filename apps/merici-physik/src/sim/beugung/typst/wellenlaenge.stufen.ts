// Stufen für wellenlaenge.typ: Beschleunigungsspannung 2000 bis 10000 V, λ aus physik.ts
import { wellenlaenge } from "../physik";
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const stufen: Stufe[] = [2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000].map((U) => {
  const pm = wellenlaenge({ U, rel: false }) * 1e12;
  return { schluessel: String(U), inputs: { pm: pm.toFixed(4), lam: pm.toFixed(1).replace(".", ",") } };
});
