// Klasse 11 · Kapitel 1 Beschreibende Statistik (1.1–1.3)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP1.md.
// Die Blöcke liegen nach Abschnitten getrennt in util-k11-k1a-*.ts.

import type { BlockDef } from "../types";
import { erhebungBlocks } from "./util-k11-k1a-erhebung";
import { lageBlocks } from "./util-k11-k1a-lage";
import { streuBlocks } from "./util-k11-k1a-streu";
import { texFixBlocks } from "./util-texfix";

export const k11StatistikBlocks: BlockDef[] = texFixBlocks([...erhebungBlocks, ...lageBlocks, ...streuBlocks]);
