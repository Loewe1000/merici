// TEST: die vier Varianten. Jede liegt in eigener tsx- und css-Datei.
import type { EinheitVariante, VariantenId } from "./typen";
import { VARIANTE_A } from "./VarianteA";
import { VARIANTE_B } from "./VarianteB";
import { VARIANTE_C } from "./VarianteC";
import { VARIANTE_D } from "./VarianteD";

export const VARIANTEN: Record<VariantenId, EinheitVariante> = { A: VARIANTE_A, B: VARIANTE_B, C: VARIANTE_C, D: VARIANTE_D };
