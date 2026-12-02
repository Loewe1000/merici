// Stufen für laden.typ: Zeit 0 bis 5 s in Viertelsekunden bei R = 10 kΩ und C = 100 µF (τ = 1 s, also gilt t in s = t/τ)
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const stufen: Stufe[] = Array.from({ length: 21 }, (_, i) => i * 0.25).map((t) => ({ schluessel: String(t), inputs: { t: String(t) } }));
