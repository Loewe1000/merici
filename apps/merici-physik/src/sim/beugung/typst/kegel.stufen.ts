// Stufen für kegel.typ: Winkel θ von 1,0° bis 7,0° in Schritten von 0,2° (Schlüssel mit Punkt, eine Nachkommastelle)
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const stufen: Stufe[] = Array.from({ length: 31 }, (_, i) => {
  const theta = (10 + 2 * i) / 10;
  return { schluessel: theta.toFixed(1), inputs: { theta: theta.toFixed(1) } };
});
