// Jahrgang 12/13 · Kapitel 2 (2.1–2.4, Streifzüge ln und Umkehrfunktion)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP2.md.
// Generatoren: util-k12-k2a-b1.ts (2.1) … -b5.ts; gemeinsame Bausteine util-k12-k2.ts (Terme, Ableitung, Fenster) und util-k12-k2a.ts.

import type { BlockDef } from "../types";
import { deepMinus } from "./util-k12-k2a";
import { k12Efkt } from "./util-k12-k2a-b1";
import { k12Verkett } from "./util-k12-k2a-b2";
import { k12VerkettB } from "./util-k12-k2a-b2b";
import { k12Verknuepf } from "./util-k12-k2a-b3";
import { k12Kette } from "./util-k12-k2a-b4";
import { k12Streifzug, withCardGuidance } from "./util-k12-k2a-b5";

/** Lesetexte: Bindestrich vor Zahlen wird zum Minuszeichen (außerhalb von Formeln); Fehlerkarten um Regel/Weiter/Kurztext ergänzt */
const withMinus = (b: BlockDef): BlockDef => ({ ...b, generate: (level, rng) => withCardGuidance(deepMinus(b.generate(level, rng))) });

export const k12AbleitenBlocks: BlockDef[] = [...k12Efkt, ...k12Verkett, ...k12VerkettB, ...k12Verknuepf, ...k12Kette, ...k12Streifzug].map(withMinus);
