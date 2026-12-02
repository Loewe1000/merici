// Alle Generatoren für Jahrgang 12 (Kapitel 1 bis 3), eine Zeile in blocks/index.ts.
import type { BlockDef } from "../types";
import { elfeldABlocks } from "./jg12-elfeld";
import { kondensatorBlocks } from "./jg12-kondensator";
import { differenzBlocks } from "./jg12-differenz";
import { magfeldABlocks } from "./jg12-magfeld";
import { magfeldBBlocks } from "./jg12-magfeld2";
import { induktionBlocks } from "./jg12-induktion";

export const phy12Blocks: BlockDef[] = [
  ...elfeldABlocks,
  ...kondensatorBlocks,
  ...differenzBlocks,
  ...magfeldABlocks,
  ...magfeldBBlocks,
  ...induktionBlocks,
];
