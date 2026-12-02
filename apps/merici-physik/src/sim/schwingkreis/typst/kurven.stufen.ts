// Stufen für kurven.typ: Zeitmarke in Achteln der Periodendauer über zwei Perioden (0 bis 16)
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const stufen: Stufe[] = Array.from({ length: 17 }, (_, k) => ({ schluessel: String(k), inputs: { k } }));
